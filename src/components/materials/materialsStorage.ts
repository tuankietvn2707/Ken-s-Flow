import { TeachingMaterial, FlipbookPage } from '../../types';
import { PRESET_TEACHING_MATERIALS } from './MaterialPresets';
import { db, auth } from '../../firebase';
import { collection, doc, getDocs, getDoc, setDoc, deleteDoc, writeBatch, query, orderBy } from 'firebase/firestore';

const DB_NAME = 'tutorflow_materials_db';
const STORE_NAME = 'teaching_materials';
const DB_VERSION = 1;
const DELETED_MATERIALS_KEY = 'tutorflow_deleted_material_ids';

// Chunk size for storing high-res page images in Firestore subcollection (4 pages per doc ensures <500KB per doc)
const PAGES_PER_CHUNK = 4;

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

/**
 * Ensure full high-res page images are hydrated for a material across all devices / Vercel.
 * If local pages lack imageUrl (e.g. newly loaded on another device from Firestore),
 * it queries the Firestore chunks subcollection, merges page images, and caches them in IndexedDB.
 */
export async function ensureMaterialPagesLoaded(material: TeachingMaterial): Promise<TeachingMaterial> {
  if (!material || !material.pages || material.pages.length === 0) return material;

  // Check if at least one page has an image or if all pages are already hydrated
  const hasImagesLocally = material.pages.some(p => p.imageUrl && p.imageUrl.length > 50);
  if (hasImagesLocally) {
    return material;
  }

  const currentUser = auth.currentUser;
  if (!currentUser) return material;

  try {
    const chunksColRef = collection(db, `users/${currentUser.uid}/materials/${material.id}/chunks`);
    const chunkSnapshots = await getDocs(chunksColRef);

    if (!chunkSnapshots.empty) {
      const pageImageMap = new Map<number, string>();
      chunkSnapshots.forEach(cDoc => {
        const cData = cDoc.data();
        if (cData && Array.isArray(cData.pages)) {
          cData.pages.forEach((item: any) => {
            if (item.pageNumber && item.imageUrl) {
              pageImageMap.set(item.pageNumber, item.imageUrl);
            }
          });
        }
      });

      if (pageImageMap.size > 0) {
        const fullyHydratedPages = material.pages.map(p => ({
          ...p,
          imageUrl: pageImageMap.get(p.pageNumber) || p.imageUrl || ''
        }));

        const updatedMaterial: TeachingMaterial = {
          ...material,
          coverImage: fullyHydratedPages[0]?.imageUrl || material.coverImage || '',
          pages: fullyHydratedPages
        };

        // Cache fully hydrated material into local IndexedDB
        try {
          const idb = await openDB();
          const tx = idb.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(updatedMaterial);
        } catch (err) {
          console.warn('IDB cache hydrated material note:', err);
        }

        return updatedMaterial;
      }
    }
  } catch (e) {
    console.warn('Error hydrating material page chunks from Firestore:', e);
  }

  return material;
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

  // 3. Sync from Firestore if authenticated (cross-device synchronization)
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const matColRef = collection(db, `users/${currentUser.uid}/materials`);
      const snapshot = await getDocs(matColRef);
      
      snapshot.forEach(docSnap => {
        const data = docSnap.data() as TeachingMaterial;
        if (data && data.id && !deletedIds.has(data.id)) {
          const existing = map.get(data.id);
          // Preserve local high-res page images if already in IndexedDB
          let finalPages = data.pages || [];
          if (existing && existing.pages && existing.pages.length > 0) {
            finalPages = (data.pages || []).map((dp, idx) => {
              const existingPage = existing.pages[idx] || existing.pages.find(p => p.pageNumber === dp.pageNumber);
              return {
                ...dp,
                imageUrl: (existingPage?.imageUrl && existingPage.imageUrl.length > 50) ? existingPage.imageUrl : (dp.imageUrl || '')
              };
            });
          }

          const coverImage = (finalPages[0]?.imageUrl && finalPages[0].imageUrl.length > 50) 
            ? finalPages[0].imageUrl 
            : (data.coverImage || existing?.coverImage || '');

          map.set(data.id, {
            ...(existing || {}),
            ...data,
            coverImage,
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

// Get single material by ID with full page hydration
export async function getTeachingMaterialById(id: string): Promise<TeachingMaterial | null> {
  const deletedIds = getDeletedMaterialIds();
  if (deletedIds.has(id)) return null;
  const all = await getAllTeachingMaterials();
  const found = all.find(m => m.id === id) || null;
  if (!found) return null;
  return await ensureMaterialPagesLoaded(found);
}

// Save or Update material with cross-device Cloud chunking
export async function saveTeachingMaterial(material: TeachingMaterial): Promise<void> {
  // If previously deleted, unmark it so it's active again
  unmarkMaterialAsDeleted(material.id);

  const coverImage = material.coverImage || material.pages[0]?.imageUrl || '';
  const cleanMaterial: TeachingMaterial = {
    ...material,
    coverImage
  };

  // 1. Save complete material (with images) to local IndexedDB
  try {
    const idb = await openDB();
    const tx = idb.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(cleanMaterial);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    console.warn('IndexedDB save note:', e);
  }

  // 2. Save to Firestore for multi-device sync (Vercel / Mobile / Web)
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const docRef = doc(db, `users/${currentUser.uid}/materials`, material.id);
      
      // Store metadata + lightweight text content in main doc
      const safeFirestoreData = {
        ...cleanMaterial,
        pages: (cleanMaterial.pages || []).map(p => ({
          pageNumber: p.pageNumber,
          title: p.title || '',
          textContent: p.textContent || '',
          summary: p.summary || '',
          notes: p.notes || '',
          width: p.width || 800,
          height: p.height || 1130,
          aspectRatio: p.aspectRatio || 0.707,
          imageUrl: p.imageUrl && p.imageUrl.startsWith('http') ? p.imageUrl : '' // Keep external URLs directly
        })),
        pdfData: undefined
      };

      await setDoc(docRef, safeFirestoreData, { merge: true });

      // Clean up any existing chunks first to prevent stale leftover chunk documents
      const chunksColRef = collection(db, `users/${currentUser.uid}/materials/${material.id}/chunks`);
      const existingChunksSnap = await getDocs(chunksColRef);
      if (!existingChunksSnap.empty) {
        const cleanupBatch = writeBatch(db);
        existingChunksSnap.docs.forEach(cDoc => cleanupBatch.delete(cDoc.ref));
        await cleanupBatch.commit();
      }

      // Save page images in fresh chunks to subcollection so any device can load the full book
      if (cleanMaterial.pages && cleanMaterial.pages.length > 0) {
        const pagesWithImages = cleanMaterial.pages.filter(p => p.imageUrl && p.imageUrl.length > 50);
        
        if (pagesWithImages.length > 0) {
          const totalChunks = Math.ceil(pagesWithImages.length / PAGES_PER_CHUNK);
          
          for (let c = 0; c < totalChunks; c++) {
            const chunkPages = pagesWithImages.slice(c * PAGES_PER_CHUNK, (c + 1) * PAGES_PER_CHUNK);
            const chunkDocRef = doc(db, `users/${currentUser.uid}/materials/${cleanMaterial.id}/chunks`, `chunk_${c}`);
            
            await setDoc(chunkDocRef, {
              chunkIndex: c,
              pages: chunkPages.map(p => ({
                pageNumber: p.pageNumber,
                imageUrl: p.imageUrl
              }))
            });
          }
        }
      }
    } catch (e) {
      console.warn('Firestore material cloud save note:', e);
    }
  }
}

// Delete material across local and Cloud Firestore atomically
export async function deleteTeachingMaterial(id: string): Promise<void> {
  // Mark as deleted in persistent blacklist
  markMaterialAsDeleted(id);

  // Clear all localStorage state related to this material ID
  try {
    localStorage.removeItem(`flipbook_annotations_${id}`);
    localStorage.removeItem(`flipbook_bookmarks_${id}`);
    localStorage.removeItem(`flipbook_answers_${id}`);
    localStorage.removeItem(`flipbook_progress_${id}`);
    localStorage.removeItem(`flipbook_custom_blanks_${id}`);
  } catch (e) {
    // ignore
  }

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

  // 2. Remove from Firestore atomically (main doc + chunks subcollection)
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const docRef = doc(db, `users/${currentUser.uid}/materials`, id);
      const chunksColRef = collection(db, `users/${currentUser.uid}/materials/${id}/chunks`);
      const chunkSnapshots = await getDocs(chunksColRef);

      const batch = writeBatch(db);
      batch.delete(docRef);
      chunkSnapshots.docs.forEach((cDoc) => {
        batch.delete(cDoc.ref);
      });
      await batch.commit();
    } catch (e) {
      console.warn('Firestore material delete note:', e);
    }
  }
}

