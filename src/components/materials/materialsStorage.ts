import { TeachingMaterial } from '../../types';
import { PRESET_TEACHING_MATERIALS } from './MaterialPresets';
import { db, auth } from '../../firebase';
import { collection, doc, getDocs, setDoc, deleteDoc, updateDoc } from 'firebase/firestore';

const DB_NAME = 'tutorflow_materials_db';
const STORE_NAME = 'teaching_materials';
const DB_VERSION = 1;
const DELETED_MATERIALS_KEY = 'tutorflow_deleted_material_ids';

// Persistent tracking for deleted material IDs (including presets)
export function getDeletedMaterialIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DELETED_MATERIALS_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

export function markMaterialAsDeleted(id: string): void {
  try {
    const ids = getDeletedMaterialIds();
    ids.add(id);
    localStorage.setItem(DELETED_MATERIALS_KEY, JSON.stringify(Array.from(ids)));
  } catch (e) {
    console.warn('Error saving deleted material id:', e);
  }
}

export function unmarkMaterialAsDeleted(id: string): void {
  try {
    const ids = getDeletedMaterialIds();
    if (ids.has(id)) {
      ids.delete(id);
      localStorage.setItem(DELETED_MATERIALS_KEY, JSON.stringify(Array.from(ids)));
    }
  } catch (e) {
    console.warn('Error unmarking deleted material id:', e);
  }
}

// Open IndexedDB
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB không được hỗ trợ trên trình duyệt này'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event: any) => {
      const db = event.target.result as IDBDatabase;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = (event: any) => {
      resolve(event.target.result);
    };

    request.onerror = (event: any) => {
      reject(event.target.error);
    };
  });
}

// Get all materials (combining Presets + Local IndexedDB + Firestore, filtering deleted)
export async function getAllTeachingMaterials(): Promise<TeachingMaterial[]> {
  const map = new Map<string, TeachingMaterial>();
  const deletedIds = getDeletedMaterialIds();

  // 1. Load presets first (only if not explicitly deleted by user)
  PRESET_TEACHING_MATERIALS.forEach(m => {
    if (!deletedIds.has(m.id)) {
      map.set(m.id, { ...m });
    }
  });

  // 2. Load from IndexedDB
  try {
    const idb = await openDB();
    const tx = idb.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const getAllReq = store.getAll();

    await new Promise<void>((resolve) => {
      getAllReq.onsuccess = () => {
        const localMaterials: TeachingMaterial[] = getAllReq.result || [];
        localMaterials.forEach(m => {
          if (!deletedIds.has(m.id)) {
            map.set(m.id, m);
          }
        });
        resolve();
      };
      getAllReq.onerror = () => resolve();
    });
  } catch (e) {
    console.warn('IndexedDB read note:', e);
  }

  // 3. Sync from Firestore if authenticated
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const matColRef = collection(db, `users/${currentUser.uid}/materials`);
      const snapshot = await getDocs(matColRef);
      snapshot.forEach(docSnap => {
        const data = docSnap.data() as TeachingMaterial;
        if (data && data.id && !deletedIds.has(data.id)) {
          const existing = map.get(data.id);
          // Preserve heavy local canvas page images if remote Firestore stripped them
          let finalPages = existing?.pages || [];
          if (data.pages && data.pages.length > 0) {
            finalPages = data.pages.map((dp, idx) => {
              const existingPage = existing?.pages?.[idx] || existing?.pages?.find(p => p.pageNumber === dp.pageNumber);
              return {
                ...dp,
                imageUrl: (existingPage?.imageUrl && existingPage.imageUrl.length > 0) ? existingPage.imageUrl : (dp.imageUrl || '')
              };
            });
          }
          map.set(data.id, {
            ...(existing || {}),
            ...data,
            pages: finalPages
          });
        }
      });
    } catch (e) {
      console.warn('Firestore materials fetch note:', e);
    }
  }

  return Array.from(map.values());
}

// Get single material by ID
export async function getTeachingMaterialById(id: string): Promise<TeachingMaterial | null> {
  const deletedIds = getDeletedMaterialIds();
  if (deletedIds.has(id)) return null;
  const all = await getAllTeachingMaterials();
  return all.find(m => m.id === id) || null;
}

// Save or Update material
export async function saveTeachingMaterial(material: TeachingMaterial): Promise<void> {
  // If previously deleted, unmark it so it's active again
  unmarkMaterialAsDeleted(material.id);

  // 1. Save to IndexedDB
  try {
    const idb = await openDB();
    const tx = idb.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(material);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    console.warn('IndexedDB save note:', e);
  }

  // 2. Save metadata & content to Firestore if logged in
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const docRef = doc(db, `users/${currentUser.uid}/materials`, material.id);
      
      // If material pages are too large, Firestore doc max is 1MB. We can store metadata + text pages
      const safeFirestoreData = {
        ...material,
        // If image data is very heavy, we store page text/summary in Firestore and keep full canvas images in local IndexedDB
        pages: (material.pages || []).map(p => ({
          pageNumber: p.pageNumber,
          title: p.title || '',
          textContent: p.textContent || '',
          summary: p.summary || '',
          notes: p.notes || '',
          // Include image URL only if it's a web url or not gigantic
          imageUrl: p.imageUrl && p.imageUrl.startsWith('data:') && p.imageUrl.length > 150000 ? '' : (p.imageUrl || '')
        })),
        pdfData: undefined // Do not put full raw multi-megabyte PDF in single Firestore document
      };

      await setDoc(docRef, safeFirestoreData, { merge: true });
    } catch (e) {
      console.warn('Firestore material save note:', e);
    }
  }
}

// Delete material
export async function deleteTeachingMaterial(id: string): Promise<void> {
  // Mark as deleted in persistent blacklist
  markMaterialAsDeleted(id);

  // 1. Remove from IndexedDB
  try {
    const idb = await openDB();
    const tx = idb.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(id);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    console.warn('IndexedDB delete note:', e);
  }

  // 2. Remove from Firestore
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const docRef = doc(db, `users/${currentUser.uid}/materials`, id);
      await deleteDoc(docRef);
    } catch (e) {
      console.warn('Firestore material delete note:', e);
    }
  }
}
