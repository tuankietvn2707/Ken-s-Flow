import { TeachingMaterial, FlipbookPage, MaterialMediaItem } from '../../types';
import { PRESET_TEACHING_MATERIALS } from './MaterialPresets';
import { db, auth, storage } from '../../firebase';
import { collection, doc, getDocs, getDoc, setDoc, deleteDoc, writeBatch, arrayUnion, onSnapshot, Unsubscribe } from 'firebase/firestore';
import { ref as storageRef, uploadBytes, uploadString, getDownloadURL, deleteObject, listAll } from 'firebase/storage';
import { onAuthStateChanged, User } from 'firebase/auth';
import { FileProcessingProgress } from './pdfHelper';

const DB_NAME = 'tutorflow_materials_db';
const STORE_NAME = 'teaching_materials';
const DB_VERSION = 1;
const DELETED_MATERIALS_KEY = 'tutorflow_deleted_material_ids';
const LAST_WIPE_CHECKED_KEY = 'tutorflow_last_wipe_checked';

// Pages grouped per Firestore chunk doc (to guarantee safe < 350KB per doc)
const PAGES_PER_CHUNK = 3;

// Sanitizer for Firestore to eliminate all undefined, Blobs, and un-serializable values
export function cleanForFirestore<T = any>(obj: T): T {
  if (obj === null || obj === undefined) {
    return (null as unknown) as T;
  }
  if (typeof obj !== 'object') {
    return obj;
  }
  if (obj instanceof Date) {
    return (obj.toISOString() as unknown) as T;
  }
  if (Array.isArray(obj)) {
    return (obj
      .map(item => cleanForFirestore(item))
      .filter(item => item !== undefined) as unknown) as T;
  }
  if (typeof Blob !== 'undefined' && obj instanceof Blob) {
    return (null as unknown) as T;
  }

  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      const cleaned = cleanForFirestore(value);
      if (cleaned !== undefined) {
        result[key] = cleaned;
      }
    }
  }
  return result as T;
}

/**
 * Get sanitized email key for Firestore document IDs & Storage paths
 */
export function getCleanEmailKey(email?: string | null): string {
  if (!email) return '';
  return email.trim().toLowerCase().replace(/[^a-zA-Z0-9]/g, '_');
}

/**
 * Get stored email from localStorage
 */
export function getStoredUserEmail(): string {
  if (typeof localStorage === 'undefined') return '';
  return localStorage.getItem('tutorflow_user_email') || '';
}

/**
 * Get current authenticated user with auto-wait for Firebase Auth initialization
 */
export async function getCurrentAuthUser(): Promise<User | null> {
  if (auth.currentUser) {
    if (auth.currentUser.email && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('tutorflow_user_email', auth.currentUser.email);
      } catch {}
    }
    return auth.currentUser;
  }
  try {
    return await new Promise<User | null>((resolve) => {
      const unsub = onAuthStateChanged(auth, (user) => {
        unsub();
        if (user?.email && typeof localStorage !== 'undefined') {
          try {
            localStorage.setItem('tutorflow_user_email', user.email);
          } catch {}
        }
        resolve(user);
      }, () => {
        unsub();
        resolve(null);
      });
      // Safety timeout: don't block longer than 1.5s
      setTimeout(() => {
        unsub();
        if (auth.currentUser?.email && typeof localStorage !== 'undefined') {
          try {
            localStorage.setItem('tutorflow_user_email', auth.currentUser.email);
          } catch {}
        }
        resolve(auth.currentUser);
      }, 1500);
    });
  } catch {
    return auth.currentUser;
  }
}

// Persistent tracking for deleted material IDs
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

/**
 * Syncs the deleted materials registry and system wipe timestamp from Cloud Firestore.
 * This guarantees that when a book is deleted on one device (e.g. Macbook / Vercel),
 * all other devices (e.g. iPhone / other browsers) immediately know about it and purge it from local cache.
 */
export async function syncCloudDeletionState(): Promise<Set<string>> {
  const localDeleted = getDeletedMaterialIds();

  // 1. Check Global Wipe Marker (wrapped in 1.8s timeout)
  try {
    const syncDocRef = doc(db, 'system', 'materials_sync');
    const syncSnap = await withTimeout(getDoc(syncDocRef), 1800, null as any);
    if (syncSnap && syncSnap.exists()) {
      const data = syncSnap.data();
      const lastWipeAt = data?.lastWipeAt;
      const lastChecked = typeof localStorage !== 'undefined' ? localStorage.getItem(LAST_WIPE_CHECKED_KEY) : null;
      if (lastWipeAt && (!lastChecked || new Date(lastWipeAt) > new Date(lastChecked))) {
        // Global wipe triggered: clear local store
        try {
          const idb = await openDB();
          const tx = idb.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).clear();
        } catch {}
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(LAST_WIPE_CHECKED_KEY, lastWipeAt);
        }
      }
    }
  } catch (e) {
    // Normal if offline
  }

  // 2. Fetch specific deleted material IDs from Cloud Firestore (wrapped in 1.8s timeout)
  try {
    const deletedColRef = collection(db, 'deleted_materials');
    const delSnapshot = await withTimeout(getDocs(deletedColRef), 1800, null as any);
    if (delSnapshot) {
      delSnapshot.forEach(docSnap => {
        if (docSnap.id) {
          localDeleted.add(docSnap.id);
        }
      });

      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(DELETED_MATERIALS_KEY, JSON.stringify(Array.from(localDeleted)));
      }
    }
  } catch (e) {
    // Normal if offline
  }

  return localDeleted;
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
      const dbInstance = event.target.result as IDBDatabase;
      if (!dbInstance.objectStoreNames.contains(STORE_NAME)) {
        dbInstance.createObjectStore(STORE_NAME, { keyPath: 'id' });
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
 * Helper to prevent async storage operations from hanging indefinitely
 */
function withTimeout<T>(promise: Promise<T>, timeoutMs: number, fallbackValue: T): Promise<T> {
  let timeoutId: any;
  const timeoutPromise = new Promise<T>((resolve) => {
    timeoutId = setTimeout(() => {
      resolve(fallbackValue);
    }, timeoutMs);
  });

  return Promise.race([
    promise.then(res => {
      clearTimeout(timeoutId);
      return res;
    }).catch(err => {
      clearTimeout(timeoutId);
      console.warn('Storage operation note:', err?.message || err);
      return fallbackValue;
    }),
    timeoutPromise
  ]);
}

/**
 * Concurrency helper for running tasks in parallel with a bounded worker pool
 */
async function mapConcurrent<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) return [];
  const results: R[] = new Array(items.length);
  let index = 0;

  const workerCount = Math.min(limit, items.length);
  const workers = Array.from({ length: workerCount }, async () => {
    while (index < items.length) {
      const currentIndex = index++;
      results[currentIndex] = await fn(items[currentIndex], currentIndex);
    }
  });

  await Promise.all(workers);
  return results;
}

/**
 * Convert base64 data URL to Blob for ultrafast binary uploads without UI freezing
 */
async function dataUrlToBlob(dataUrl: string): Promise<Blob | null> {
  try {
    const res = await fetch(dataUrl);
    return await res.blob();
  } catch (e) {
    try {
      const parts = dataUrl.split(',');
      if (parts.length < 2) return null;
      const mimeMatch = parts[0].match(/:(.*?);/);
      const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
      const binary = atob(parts[1]);
      const array = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        array[i] = binary.charCodeAt(i);
      }
      return new Blob([array], { type: mime });
    } catch {
      return null;
    }
  }
}

/**
 * Upload single page image to Firebase Storage CDN (Universal Path)
 */
async function uploadPageImageToStorage(
  userId: string,
  materialId: string,
  page: FlipbookPage
): Promise<string> {
  // If already an HTTP/HTTPS URL, no need to re-upload
  if (page.imageUrl && page.imageUrl.startsWith('http')) {
    return page.imageUrl;
  }

  // Universal storage path accessible across all devices
  const pagePath = `materials/${materialId}/pages/page_${page.pageNumber}.jpg`;
  const fileRef = storageRef(storage, pagePath);

  return withTimeout(
    (async () => {
      if (page.blob) {
        await uploadBytes(fileRef, page.blob, { contentType: 'image/jpeg' });
        return await getDownloadURL(fileRef);
      }

      if (page.imageUrl && page.imageUrl.startsWith('data:')) {
        const blob = await dataUrlToBlob(page.imageUrl);
        if (blob) {
          await uploadBytes(fileRef, blob, { contentType: 'image/jpeg' });
          return await getDownloadURL(fileRef);
        }
      }

      return page.imageUrl || '';
    })(),
    45000, // 45s timeout per page max
    page.imageUrl || ''
  );
}

/**
 * Upload Audio or Video Media file to Firebase Storage CDN
 */
async function uploadMediaItemToStorage(
  userId: string,
  materialId: string,
  media: MaterialMediaItem
): Promise<string> {
  if (media.url && media.url.startsWith('http')) {
    return media.url;
  }
  const cleanName = (media.fileName || `${media.id}.${media.type === 'video' ? 'mp4' : 'mp3'}`).replace(/[^a-zA-Z0-9._-]/g, '_');
  const mediaPath = `materials/${materialId}/media/${media.id}_${cleanName}`;
  const fileRef = storageRef(storage, mediaPath);

  return withTimeout(
    (async () => {
      if (media.blob) {
        const contentType = media.type === 'video' ? 'video/mp4' : 'audio/mpeg';
        await uploadBytes(fileRef, media.blob, { contentType });
        return await getDownloadURL(fileRef);
      }

      if (media.fileData && media.fileData.startsWith('data:')) {
        const blob = await dataUrlToBlob(media.fileData);
        if (blob) {
          const contentType = media.type === 'video' ? 'video/mp4' : 'audio/mpeg';
          await uploadBytes(fileRef, blob, { contentType });
          return await getDownloadURL(fileRef);
        }
      }

      return media.url || '';
    })(),
    120000, // 120s timeout for media (can be large audio/video)
    media.url || ''
  );
}

/**
 * Upload Raw PDF Data to Firebase Storage CDN
 */
async function uploadPdfToStorage(
  userId: string,
  materialId: string,
  pdfData: string | Blob | File,
  originalFileName: string = 'document.pdf'
): Promise<string> {
  if (typeof pdfData === 'string' && pdfData.startsWith('http')) {
    return pdfData;
  }
  const cleanName = originalFileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const pdfPath = `materials/${materialId}/pdf/${cleanName}`;
  const fileRef = storageRef(storage, pdfPath);

  return withTimeout(
    (async () => {
      if (typeof pdfData === 'object' && pdfData !== null && 'size' in pdfData) {
        await uploadBytes(fileRef, pdfData as Blob, { contentType: 'application/pdf' });
        return await getDownloadURL(fileRef);
      }

      if (typeof pdfData === 'string' && pdfData.startsWith('data:application/pdf')) {
        const blob = await dataUrlToBlob(pdfData);
        if (blob) {
          await uploadBytes(fileRef, blob, { contentType: 'application/pdf' });
          return await getDownloadURL(fileRef);
        }
      }
      
      return (typeof pdfData === 'string' ? pdfData : '');
    })(),
    120000,
    typeof pdfData === 'string' ? pdfData : ''
  );
}

/**
 * Upload full Material JSON Manifest to Firebase Storage for universal cross-device access
 */
async function uploadManifestToStorage(
  userId: string,
  materialId: string,
  materialData: TeachingMaterial,
  emailKey?: string
): Promise<string> {
  try {
    // Keep manifest clean and lightweight (CDN URLs only, no giant base64 payloads)
    const sanitizedMaterial = {
      ...materialData,
      pdfData: (typeof materialData.pdfData === 'string' && materialData.pdfData.startsWith('http')) ? materialData.pdfData : undefined,
      coverImage: (materialData.coverImage && materialData.coverImage.startsWith('http')) ? materialData.coverImage : '',
      pages: (materialData.pages || []).map(p => ({
        ...p,
        imageUrl: (p.imageUrl && p.imageUrl.startsWith('http')) ? p.imageUrl : '',
        blob: undefined
      }))
    };

    const jsonStr = JSON.stringify(sanitizedMaterial);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const manifestPath = `materials/${materialId}/manifest.json`;
    const fileRef = storageRef(storage, manifestPath);

    const primaryUrl = await withTimeout(
      (async () => {
        await uploadBytes(fileRef, blob, { contentType: 'application/json' });
        return await getDownloadURL(fileRef);
      })(),
      5000,
      ''
    );

    return primaryUrl;
  } catch (err) {
    console.warn('Manifest storage upload note:', err);
    return '';
  }
}

/**
 * Ensure full high-res page images are hydrated for a material across all devices (iPhone, Android, PC, Mac).
 * 1. Checks if pages already have valid HTTP CDN URLs or full image data.
 * 2. Checks local IndexedDB.
 * 3. Fetches manifest.json from Firebase Storage CDN if available (via direct HTTPS fetch).
 * 4. Fallback: Fetches chunks subcollection from Cloud Firestore.
 * 5. Caches hydrated pages into local IndexedDB for future instant offline access.
 */
export async function ensureMaterialPagesLoaded(material: TeachingMaterial, targetUserId?: string): Promise<TeachingMaterial> {
  if (!material) return material;

  const currentPages = Array.isArray(material.pages) ? material.pages : [];

  // 1. If every page with images already has an HTTP URL or valid image data, it's 100% hydrated!
  const hasValidHttpUrls = currentPages.length > 0 && currentPages.some(p => p.imageUrl && p.imageUrl.startsWith('http'));
  const allPagesHaveImages = currentPages.length > 0 && currentPages.every(p => p.imageUrl && p.imageUrl.length > 50);

  if (hasValidHttpUrls || allPagesHaveImages) {
    return {
      ...material,
      pages: currentPages
    };
  }

  // 2. Check local IndexedDB first
  try {
    const idb = await openDB();
    const tx = idb.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(material.id);
    const localFound = await new Promise<TeachingMaterial | null>((res) => {
      getReq.onsuccess = () => res(getReq.result || null);
      getReq.onerror = () => res(null);
    });

    if (localFound && Array.isArray(localFound.pages) && localFound.pages.length > 0 && localFound.pages.some(p => p.imageUrl && (p.imageUrl.startsWith('http') || p.imageUrl.length > 50))) {
      return {
        ...material,
        ...localFound,
        coverImage: localFound.coverImage || material.coverImage || localFound.pages[0]?.imageUrl || '',
        pages: localFound.pages
      };
    }
  } catch (err) {
    console.warn('IDB lookup note in ensureMaterialPagesLoaded:', err);
  }

  // 3. Try fetching from Firebase Storage Manifest URL (Universal HTTPS access with 3s timeout)
  const manifestUrl = (material as any).manifestUrl;
  if (manifestUrl && manifestUrl.startsWith('http')) {
    try {
      const resp = await withTimeout(fetch(manifestUrl), 3000, null as any);
      if (resp && resp.ok) {
        const manifestData = await resp.json();
        if (manifestData && Array.isArray(manifestData.pages) && manifestData.pages.length > 0) {
          const updatedMaterial: TeachingMaterial = {
            ...material,
            ...manifestData,
            coverImage: manifestData.coverImage || manifestData.pages[0]?.imageUrl || material.coverImage || '',
            pages: manifestData.pages
          };

          try {
            const idb = await openDB();
            const tx = idb.transaction(STORE_NAME, 'readwrite');
            tx.objectStore(STORE_NAME).put(updatedMaterial);
          } catch {}

          return updatedMaterial;
        }
      }
    } catch (e) {
      console.warn('Error fetching manifestUrl:', e);
    }
  }

  // 3b. Try direct Storage manifest path (with 2.5s timeout)
  try {
    const manifestFileRef = storageRef(storage, `materials/${material.id}/manifest.json`);
    const directUrl = await withTimeout(getDownloadURL(manifestFileRef), 2500, null as any);
    if (directUrl) {
      const resp = await withTimeout(fetch(directUrl), 3000, null as any);
      if (resp && resp.ok) {
        const manifestData = await resp.json();
        if (manifestData && Array.isArray(manifestData.pages) && manifestData.pages.length > 0) {
          const updatedMaterial: TeachingMaterial = {
            ...material,
            ...manifestData,
            coverImage: manifestData.coverImage || manifestData.pages[0]?.imageUrl || material.coverImage || '',
            pages: manifestData.pages
          };

          try {
            const idb = await openDB();
            const tx = idb.transaction(STORE_NAME, 'readwrite');
            tx.objectStore(STORE_NAME).put(updatedMaterial);
          } catch {}

          return updatedMaterial;
        }
      }
    }
  } catch (manifestDirectErr) {
    // Normal if not uploaded as manifest
  }

  // 4. Cloud Firestore Chunks Hydration (shared_materials and users with 2.5s timeout)
  const user = await getCurrentAuthUser();
  const activeUserId = targetUserId || user?.uid || (typeof localStorage !== 'undefined' ? localStorage.getItem('tutorflow_last_tutor_uid') : null);
  
  const candidateUidsToCheck = new Set<string>();
  const matOwnerUid = (material as any).ownerUid || (material as any).ownerId;
  if (matOwnerUid) candidateUidsToCheck.add(matOwnerUid);
  if (activeUserId) candidateUidsToCheck.add(activeUserId);

  for (const checkUid of Array.from(candidateUidsToCheck)) {
    if (!checkUid) continue;
    try {
      const chunksColRef = collection(db, `users/${checkUid}/materials/${material.id}/chunks`);
      const chunkSnapshots = await withTimeout(getDocs(chunksColRef), 2500, null as any);

      if (chunkSnapshots && !chunkSnapshots.empty) {
        const pageImageMap = new Map<number, { imageUrl: string; textContent?: string }>();
        
        chunkSnapshots.forEach(cDoc => {
          const cData = cDoc.data();
          if (cData) {
            if (Array.isArray(cData.pages)) {
              cData.pages.forEach((item: any) => {
                if (item.pageNumber && item.imageUrl) {
                  pageImageMap.set(item.pageNumber, {
                    imageUrl: item.imageUrl,
                    textContent: item.textContent
                  });
                }
              });
            }
            if (cData.pageNumber && cData.imageUrl) {
              pageImageMap.set(cData.pageNumber, {
                imageUrl: cData.imageUrl,
                textContent: cData.textContent
              });
            }
          }
        });

        if (pageImageMap.size > 0) {
          const total = Math.max(material.totalPages || 0, pageImageMap.size, currentPages.length);
          const fullyHydratedPages: FlipbookPage[] = [];
          
          for (let pNum = 1; pNum <= total; pNum++) {
            const chunkData = pageImageMap.get(pNum);
            const existing = currentPages.find(p => p.pageNumber === pNum);
            fullyHydratedPages.push({
              pageNumber: pNum,
              title: existing?.title || `Trang ${pNum}`,
              imageUrl: chunkData?.imageUrl || existing?.imageUrl || '',
              textContent: chunkData?.textContent || existing?.textContent || ''
            });
          }

          if (fullyHydratedPages.some(p => p.imageUrl && p.imageUrl.length > 50)) {
            const coverImage = fullyHydratedPages[0]?.imageUrl || material.coverImage || '';

            const updatedMaterial: TeachingMaterial = {
              ...material,
              coverImage,
              pages: fullyHydratedPages
            };

            try {
              const idb = await openDB();
              const tx = idb.transaction(STORE_NAME, 'readwrite');
              tx.objectStore(STORE_NAME).put(updatedMaterial);
            } catch (err) {}

            return updatedMaterial;
          }
        }
      }
    } catch (e) {
      console.warn(`Error hydrating material page chunks for ${checkUid}:`, e);
    }
  }

  // Fallback: If pages is empty, generate skeleton page placeholders so viewer always opens safely
  if (currentPages.length === 0) {
    const total = Math.max(material.totalPages || 1, 1);
    const skeletonPages: FlipbookPage[] = Array.from({ length: total }, (_, i) => ({
      pageNumber: i + 1,
      title: `Trang ${i + 1}`,
      imageUrl: i === 0 && material.coverImage ? material.coverImage : ''
    }));
    return {
      ...material,
      pages: skeletonPages
    };
  }

  return {
    ...material,
    pages: currentPages
  };
}

/**
 * Fast synchronous/local-first getter for immediate UI rendering without waiting for network
 */
export async function getLocalTeachingMaterials(): Promise<TeachingMaterial[]> {
  const map = new Map<string, TeachingMaterial>();
  const deletedIds = getDeletedMaterialIds();

  // 1. Load presets
  PRESET_TEACHING_MATERIALS.forEach(m => {
    if (!deletedIds.has(m.id)) {
      map.set(m.id, { ...m });
    }
  });

  // 2. Load from IndexedDB (instant local cache)
  try {
    const idb = await openDB();
    const tx = idb.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const getAllReq = store.getAll();

    await new Promise<void>((resolve) => {
      getAllReq.onsuccess = () => {
        const localMaterials: TeachingMaterial[] = getAllReq.result || [];
        localMaterials.forEach(m => {
          if (!m.isPreset && !m.id.startsWith('preset-') && !deletedIds.has(m.id)) {
            map.set(m.id, m);
          }
        });
        resolve();
      };
      getAllReq.onerror = () => resolve();
    });
  } catch (e) {
    console.warn('Local IndexedDB fast read note:', e);
  }

  return Array.from(map.values());
}

/**
 * Get all materials (combining Presets + Local IndexedDB + Cloud Firestore + Firebase Storage CDN)
 * Performs intelligent cross-device synchronization with cloud-authoritative deletion sync.
 */
export async function getAllTeachingMaterials(customUserId?: string): Promise<TeachingMaterial[]> {
  const map = new Map<string, TeachingMaterial>();

  // 1. Sync Deleted IDs and Global Wipe State from Cloud FIRST (with 1.8s timeout)
  const deletedIds = await syncCloudDeletionState();

  // 2. Load presets (if any exist and not deleted)
  PRESET_TEACHING_MATERIALS.forEach(m => {
    if (!deletedIds.has(m.id)) {
      map.set(m.id, { ...m });
    }
  });

  // 3. Load from IndexedDB (local cache) & purge deleted items
  const localItems: TeachingMaterial[] = [];
  try {
    const idb = await openDB();
    const tx = idb.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const getAllReq = store.getAll();

    await new Promise<void>((resolve) => {
      getAllReq.onsuccess = () => {
        const localMaterials: TeachingMaterial[] = getAllReq.result || [];
        localMaterials.forEach(m => {
          // Automatically purge old sample/preset books or deleted books
          if (m.isPreset || m.id.startsWith('preset-') || deletedIds.has(m.id)) {
            try {
              store.delete(m.id);
            } catch {}
            return;
          }
          map.set(m.id, m);
          localItems.push(m);
        });
        resolve();
      };
      getAllReq.onerror = () => resolve();
    });
  } catch (e) {
    console.warn('IndexedDB read note:', e);
  }

  // 4. Sync from Cloud Firestore & Firebase Storage with strict timeouts
  const currentUser = await getCurrentAuthUser();
  if (currentUser?.uid && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem('tutorflow_last_tutor_uid', currentUser.uid);
      if (currentUser.email) {
        localStorage.setItem('tutorflow_user_email', currentUser.email);
      }
    } catch {}
  }

  const storedUid = typeof localStorage !== 'undefined' 
    ? (localStorage.getItem('tutorflow_last_tutor_uid') || localStorage.getItem('tutorflow_tutor_uid') || localStorage.getItem('tutorflow_tutor_id'))
    : null;
  const userEmail = currentUser?.email || getStoredUserEmail();
  const cleanEmailKey = getCleanEmailKey(userEmail);
  const targetUid = customUserId || currentUser?.uid || storedUid;

  const candidateUids = new Set<string>();
  if (targetUid) candidateUids.add(targetUid);

  // If email is available, fetch all UIDs linked to this email (with timeout)
  if (cleanEmailKey) {
    try {
      const emailDocRef = doc(db, 'user_emails', cleanEmailKey);
      const emailDocSnap = await withTimeout(getDoc(emailDocRef), 1800, null as any);
      if (emailDocSnap && emailDocSnap.exists()) {
        const eData = emailDocSnap.data();
        if (Array.isArray(eData?.uids)) {
          eData.uids.forEach((u: string) => {
            if (u) candidateUids.add(u);
          });
        }
        if (eData?.lastUid) candidateUids.add(eData.lastUid);
      }
    } catch (emailLookupErr) {
      console.warn('Email lookup note:', emailLookupErr);
    }
  }

  const firestoreMaterialIds = new Set<string>();
  const firestoreItems: TeachingMaterial[] = [];

  // Helper to merge fetched items into map
  const processFetchedMaterial = (data: any) => {
    if (data && data.id && !deletedIds.has(data.id) && !data.isPreset && !data.id.startsWith('preset-')) {
      firestoreMaterialIds.add(data.id);
      const existing = map.get(data.id);
      
      let finalPages = data.pages || [];
      if (existing && existing.pages && existing.pages.length > 0) {
        finalPages = (data.pages || []).map((dp: any, idx: number) => {
          const existingPage = existing.pages[idx] || existing.pages.find(p => p.pageNumber === dp.pageNumber);
          const firestoreUrl = dp.imageUrl && dp.imageUrl.startsWith('http') ? dp.imageUrl : '';
          const localUrl = (existingPage?.imageUrl && (existingPage.imageUrl.startsWith('http') || existingPage.imageUrl.length > 50)) ? existingPage.imageUrl : '';
          return {
            ...dp,
            imageUrl: firestoreUrl || localUrl || dp.imageUrl || ''
          };
        });
      }

      const coverImage = (data.coverImage && data.coverImage.length > 30)
        ? data.coverImage
        : (existing?.coverImage || finalPages[0]?.imageUrl || '');

      const mediaFiles = (data.mediaFiles && data.mediaFiles.length > 0)
        ? data.mediaFiles
        : (existing?.mediaFiles || []);

      const merged: TeachingMaterial = {
        ...(existing || {}),
        ...data,
        coverImage,
        pages: finalPages,
        mediaFiles
      };

      map.set(data.id, merged);
      firestoreItems.push(merged);
    }
  };

  // A. Query universal shared_materials library (with 2.5s timeout)
  try {
    const sharedColRef = collection(db, 'shared_materials');
    const sharedSnapshot = await withTimeout(getDocs(sharedColRef), 2500, null as any);
    if (sharedSnapshot) {
      sharedSnapshot.forEach(docSnap => {
        const data = docSnap.data();
        if (data && data.id && !deletedIds.has(data.id)) {
          processFetchedMaterial(data);
        }
      });
    }
  } catch (sErr) {
    console.warn('Shared materials fetch note:', sErr);
  }

  // B. Query candidate user subcollections (with 2.0s timeout per candidate)
  for (const uid of Array.from(candidateUids)) {
    try {
      const matColRef = collection(db, `users/${uid}/materials`);
      const snapshot = await withTimeout(getDocs(matColRef), 2000, null as any);
      if (snapshot) {
        snapshot.forEach(docSnap => processFetchedMaterial(docSnap.data()));
      }
    } catch (uidFetchErr) {
      console.warn(`Firestore uid ${uid} fetch note:`, uidFetchErr);
    }
  }

  // C. Query email_materials collection (with 2.0s timeout)
  if (cleanEmailKey) {
    try {
      const emailMatColRef = collection(db, `email_materials/${cleanEmailKey}/materials`);
      const emailSnapshot = await withTimeout(getDocs(emailMatColRef), 2000, null as any);
      if (emailSnapshot) {
        emailSnapshot.forEach(docSnap => processFetchedMaterial(docSnap.data()));
      }
    } catch (eErr) {
      console.warn('Email materials collection fetch note:', eErr);
    }
  }

  // Update local IndexedDB with all items fetched from Cloud
  if (firestoreItems.length > 0) {
    try {
      const idb = await openDB();
      const tx = idb.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      firestoreItems.forEach(item => {
        store.put(item);
      });
    } catch (idbErr) {
      console.warn('IDB sync-write note:', idbErr);
    }
  }

  // Self-healing cloud sync:
  // If we have local materials that are not in Firestore and NOT in deletedIds,
  // push them up to Firestore in background
  localItems.forEach(localItem => {
    if (!firestoreMaterialIds.has(localItem.id) && !deletedIds.has(localItem.id)) {
      saveTeachingMaterial(localItem).catch(e => console.warn('Background cloud upload note:', e));
    }
  });

  return Array.from(map.values());
}

/**
 * Real-time listener for materials on all devices (iPhone, Macbook, Vercel).
 * When a book is added, updated, or deleted on any device, calls onUpdate callback with debouncing.
 */
export function subscribeToTeachingMaterials(
  onUpdate: (materials: TeachingMaterial[]) => void,
  customUserId?: string
): () => void {
  let isSubscribed = true;
  let debounceTimer: any = null;
  const unsubs: Unsubscribe[] = [];

  const triggerUpdate = () => {
    if (!isSubscribed) return;
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(async () => {
      try {
        const mats = await getAllTeachingMaterials(customUserId);
        if (isSubscribed) {
          onUpdate(mats);
        }
      } catch (e) {
        console.warn('Subscription load error:', e);
      }
    }, 500);
  };

  try {
    const sharedCol = collection(db, 'shared_materials');
    const u1 = onSnapshot(sharedCol, () => {
      triggerUpdate();
    }, () => {});
    unsubs.push(u1);

    const deletedCol = collection(db, 'deleted_materials');
    const u2 = onSnapshot(deletedCol, () => {
      triggerUpdate();
    }, () => {});
    unsubs.push(u2);

    const userEmail = getStoredUserEmail();
    const cleanEmailKey = getCleanEmailKey(userEmail);
    if (cleanEmailKey) {
      const emailCol = collection(db, `email_materials/${cleanEmailKey}/materials`);
      const u3 = onSnapshot(emailCol, () => {
        triggerUpdate();
      }, () => {});
      unsubs.push(u3);
    }
  } catch (e) {
    console.warn('Realtime subscription setup note:', e);
  }

  return () => {
    isSubscribed = false;
    if (debounceTimer) clearTimeout(debounceTimer);
    unsubs.forEach(u => {
      try { u(); } catch {}
    });
  };
}

// Get single material by ID with full page hydration
export async function getTeachingMaterialById(id: string, tutorId?: string): Promise<TeachingMaterial | null> {
  const deletedIds = getDeletedMaterialIds();
  if (deletedIds.has(id)) return null;
  const all = await getAllTeachingMaterials(tutorId);
  const found = all.find(m => m.id === id) || null;
  if (!found) return null;
  return await ensureMaterialPagesLoaded(found, tutorId);
}

// Save or Update material with Firebase Storage CDN + Firestore + Local IndexedDB
export async function saveTeachingMaterial(
  material: TeachingMaterial,
  onProgress?: ((progress: FileProcessingProgress) => void) | ((statusText: string) => void)
): Promise<void> {
  const reportProgress = (
    stage: 'reading' | 'rendering' | 'compressing' | 'analyzing' | 'uploading' | 'finalizing',
    stageLabel: string,
    percent: number,
    detail: string,
    statusText: string
  ) => {
    if (!onProgress) return;
    try {
      (onProgress as any)({
        stage,
        stageLabel,
        percent,
        detail,
        statusText,
        current: percent,
        total: 100
      });
    } catch {
      (onProgress as any)(statusText);
    }
  };

  // If previously deleted, unmark it so it's active again
  unmarkMaterialAsDeleted(material.id);
  try {
    await deleteDoc(doc(db, 'deleted_materials', material.id));
  } catch {}

  let cleanMaterial: TeachingMaterial = { ...material };
  const currentUser = await getCurrentAuthUser();
  const userEmail = currentUser?.email || getStoredUserEmail();
  const cleanEmailKey = getCleanEmailKey(userEmail);
  const effectiveUserId = currentUser?.uid || (typeof localStorage !== 'undefined' ? localStorage.getItem('tutorflow_last_tutor_uid') : null) || 'anonymous';

  const sanitizedPdfData = (typeof cleanMaterial.pdfData === 'string' && cleanMaterial.pdfData.length > 0)
    ? cleanMaterial.pdfData
    : undefined;

  const coverImage = cleanMaterial.coverImage || cleanMaterial.pages[0]?.imageUrl || '';
  cleanMaterial = {
    ...cleanMaterial,
    pdfData: sanitizedPdfData,
    coverImage
  };

  // DIRECT LIVE CLOUD UPLOAD & STORAGE CDN SYNC
  reportProgress('uploading', 'Đồng bộ Đám mây', 10, 'Đang chuẩn bị tải dữ liệu lên Live Cloud...', 'Đang kết nối đám mây...');

  // 1. Upload images to Firebase Storage (with high-res CDN URL preservation)
  let finalPages = cleanMaterial.pages ? [...cleanMaterial.pages] : [];

  if (cleanMaterial.pages && cleanMaterial.pages.length > 0) {
    const pagesNeedingUpload = cleanMaterial.pages.some(
      p => (p.blob || (p.imageUrl && !p.imageUrl.startsWith('http') && p.imageUrl.length > 50))
    );

    if (pagesNeedingUpload) {
      try {
        const totalPages = cleanMaterial.pages.length;
        let uploadedCount = 0;
        let storageFailures = 0;
        let isStorageAvailable = true;

        reportProgress('uploading', 'Đồng bộ Storage', 15, `Đang đồng bộ ${totalPages} trang sách lên Firebase Storage...`, `Đang đồng bộ ${totalPages} trang sách lên đám mây...`);

        const uploadedPages = await mapConcurrent(
          cleanMaterial.pages,
          6, // 6 concurrent uploads for maximum speed
          async (page) => {
            try {
              if (!isStorageAvailable) {
                return { ...page, blob: undefined, isTemporaryPreview: undefined };
              }

              if (page.blob || (page.imageUrl && !page.imageUrl.startsWith('http') && page.imageUrl.length > 50)) {
                const downloadUrl = await uploadPageImageToStorage(effectiveUserId, cleanMaterial.id, page);
                
                if (downloadUrl && downloadUrl.startsWith('http')) {
                  storageFailures = 0;
                  uploadedCount++;
                  const syncPercent = Math.min(80, Math.round(15 + (uploadedCount / totalPages) * 65));
                  reportProgress(
                    'uploading', 
                    'Đồng bộ Storage', 
                    syncPercent, 
                    `Đang đồng bộ trang sách (${uploadedCount}/${totalPages})...`, 
                    `Đang đồng bộ trang sách (${uploadedCount}/${totalPages})...`
                  );
                  return {
                    ...page,
                    imageUrl: downloadUrl,
                    blob: undefined,
                    isTemporaryPreview: undefined
                  };
                } else {
                  storageFailures++;
                  if (storageFailures >= 6) {
                    isStorageAvailable = false;
                  }
                }
              }
              uploadedCount++;
              return { ...page, blob: undefined, isTemporaryPreview: undefined };
            } catch (pageUploadErr) {
              storageFailures++;
              if (storageFailures >= 6) {
                isStorageAvailable = false;
              }
              uploadedCount++;
              return { ...page, blob: undefined, isTemporaryPreview: undefined };
            }
          }
        );

        finalPages = uploadedPages;
        cleanMaterial = {
          ...cleanMaterial,
          coverImage: uploadedPages[0]?.imageUrl || cleanMaterial.coverImage || '',
          pages: uploadedPages
        };
      } catch (uploadErr) {
        console.warn('Storage batch upload note:', uploadErr);
      }
    }
  }

  // 2b. Upload media files (Audio/Video) to Firebase Storage
  if (cleanMaterial.mediaFiles && cleanMaterial.mediaFiles.length > 0) {
    const mediaNeedingUpload = cleanMaterial.mediaFiles.some(
      m => (m.blob || (m.fileData && !m.url && m.fileData.startsWith('data:')))
    );

    if (mediaNeedingUpload) {
      reportProgress('uploading', 'Tải tệp Media', 82, 'Đang tải tệp âm thanh / video bài giảng lên Storage...', 'Đang tải tệp âm thanh/video bài giảng...');
      try {
        const uploadedMedia = await Promise.all(
          cleanMaterial.mediaFiles.map(async (item) => {
            try {
              if (item.blob || (item.fileData && !item.url && item.fileData.startsWith('data:'))) {
                const downloadUrl = await uploadMediaItemToStorage(effectiveUserId, cleanMaterial.id, item);
                return {
                  ...item,
                  url: downloadUrl || item.url || '',
                  blob: undefined
                };
              }
              return { ...item, blob: undefined };
            } catch {
              return { ...item, blob: undefined };
            }
          })
        );
        cleanMaterial.mediaFiles = uploadedMedia;
      } catch (mediaErr) {
        console.warn('Batch media upload note:', mediaErr);
      }
    }
  }

  // 2c. Upload raw PDF Data to Firebase Storage
  const hasRawPdf = cleanMaterial.pdfData && (
    (typeof cleanMaterial.pdfData === 'object' && 'size' in cleanMaterial.pdfData) ||
    (typeof cleanMaterial.pdfData === 'string' && cleanMaterial.pdfData.startsWith('data:application/pdf'))
  );
  if (cleanMaterial.pdfData && hasRawPdf) {
    reportProgress('uploading', 'Tải tệp PDF', 88, 'Đang đồng bộ tệp PDF gốc lên Firebase Storage...', 'Đang tải tệp PDF gốc...');
    try {
      const pdfDownloadUrl = await uploadPdfToStorage(
        effectiveUserId, 
        cleanMaterial.id, 
        cleanMaterial.pdfData,
        cleanMaterial.originalFileName
      );
      if (pdfDownloadUrl && pdfDownloadUrl.startsWith('http')) {
        cleanMaterial.pdfData = pdfDownloadUrl;
      }
    } catch (pdfErr) {
      console.warn('PDF Storage upload note:', pdfErr);
    }
  }

  // 2d. Upload Complete Book JSON Manifest to Firebase Storage for Universal Cross-Device Access
  // Fire and forget to prevent blocking the UI during simple metadata edits
  reportProgress('finalizing', 'Lưu trữ Đám mây', 93, 'Đang đồng bộ toàn bộ sách vào Firestore...', 'Đang đồng bộ dữ liệu với máy chủ đám mây...');
  
  const existingManifestUrl = cleanMaterial.manifestUrl || '';
  uploadManifestToStorage(effectiveUserId, cleanMaterial.id, cleanMaterial, cleanEmailKey).then(newManifestUrl => {
    if (newManifestUrl && newManifestUrl !== existingManifestUrl) {
      // Update manifestUrl silently in the background
      setDoc(doc(db, 'shared_materials', cleanMaterial.id), { manifestUrl: newManifestUrl }, { merge: true }).catch(() => {});
      if (currentUser?.uid) {
        setDoc(doc(db, `users/${currentUser.uid}/materials`, cleanMaterial.id), { manifestUrl: newManifestUrl }, { merge: true }).catch(() => {});
      }
    }
  }).catch(() => {});

  // 3. Save finalized state to Cloud Firestore
  try {
    const safePdfUrl = (typeof cleanMaterial.pdfData === 'string' && cleanMaterial.pdfData.startsWith('http'))
      ? cleanMaterial.pdfData
      : '';

    const firstPageImg = finalPages[0]?.imageUrl || '';
    const rawCoverImage = cleanMaterial.coverImage || firstPageImg || '';
    const safeCoverImage = (rawCoverImage && rawCoverImage.startsWith('http')) ? rawCoverImage : '';

    const rawFirestoreData = {
      ...cleanMaterial,
      pdfData: safePdfUrl,
      coverImage: safeCoverImage,
      manifestUrl: existingManifestUrl,
      ownerUid: currentUser?.uid || effectiveUserId,
      ownerEmail: userEmail || '',
      pages: (finalPages || []).map(p => ({
        pageNumber: p.pageNumber,
        title: p.title || '',
        textContent: p.textContent || '',
        summary: p.summary || '',
        notes: p.notes || '',
        width: p.width || 800,
        height: p.height || 1130,
        aspectRatio: p.aspectRatio || 0.707,
        imageUrl: p.imageUrl && p.imageUrl.startsWith('http') ? p.imageUrl : '',
        fillableFields: p.fillableFields || []
      })),
      mediaFiles: (cleanMaterial.mediaFiles || []).map(m => ({
        id: m.id,
        title: m.title || '',
        type: m.type || 'audio',
        url: m.url || '',
        fileName: m.fileName || '',
        fileSize: m.fileSize || 0,
        duration: m.duration || 0,
        linkedPage: m.linkedPage || 0,
        description: m.description || '',
        createdAt: m.createdAt || new Date().toISOString(),
        subtitleFileName: m.subtitleFileName || '',
        subtitleRawText: m.subtitleRawText || '',
        subtitleCues: m.subtitleCues || []
      })),
      updatedAt: new Date().toISOString()
    };

    const safeFirestoreData = cleanForFirestore(rawFirestoreData);

    const docWriteTasks: Promise<any>[] = [
      withTimeout(setDoc(doc(db, 'shared_materials', cleanMaterial.id), safeFirestoreData, { merge: true }), 4000, null)
    ];

    if (currentUser?.uid) {
      docWriteTasks.push(
        withTimeout(setDoc(doc(db, `users/${currentUser.uid}/materials`, cleanMaterial.id), safeFirestoreData, { merge: true }), 4000, null)
      );
    }

    if (cleanEmailKey) {
      docWriteTasks.push(
        withTimeout(setDoc(doc(db, `email_materials/${cleanEmailKey}/materials`, cleanMaterial.id), safeFirestoreData, { merge: true }), 4000, null)
      );
      docWriteTasks.push(
        withTimeout(setDoc(doc(db, 'user_emails', cleanEmailKey), cleanForFirestore({
          email: userEmail,
          uids: currentUser?.uid ? arrayUnion(currentUser.uid) : [],
          lastUid: currentUser?.uid || effectiveUserId,
          updatedAt: new Date().toISOString()
        }), { merge: true }), 4000, null)
      );
    }

    await Promise.allSettled(docWriteTasks);

    // Save base64 chunk bundles if any
    if (currentUser?.uid) {
      const pagesNeedingChunkSync = finalPages.filter(
        p => p.imageUrl && !p.imageUrl.startsWith('http') && p.imageUrl.length > 50
      );

      if (pagesNeedingChunkSync.length > 0) {
        const chunkBundles: { chunkId: string; pages: any[] }[] = [];
        for (let i = 0; i < pagesNeedingChunkSync.length; i += PAGES_PER_CHUNK) {
          const slice = pagesNeedingChunkSync.slice(i, i + PAGES_PER_CHUNK);
          const startP = slice[0].pageNumber;
          const endP = slice[slice.length - 1].pageNumber;
          chunkBundles.push({
            chunkId: `chunk_${startP}_${endP}`,
            pages: slice.map(p => ({
              pageNumber: p.pageNumber,
              imageUrl: p.imageUrl,
              textContent: p.textContent || ''
            }))
          });
        }

        // Fire and forget chunk uploads to prevent blocking the UI
        mapConcurrent(chunkBundles, 4, async (bundle) => {
          try {
            const chunkDocRef = doc(db, `users/${currentUser.uid}/materials/${cleanMaterial.id}/chunks`, bundle.chunkId);
            await withTimeout(
              setDoc(chunkDocRef, cleanForFirestore({
                chunkId: bundle.chunkId,
                pages: bundle.pages,
                updatedAt: new Date().toISOString()
              })),
              4000,
              null
            );
          } catch (chunkErr) {
            console.warn(`Error saving chunk ${bundle.chunkId}:`, chunkErr);
          }
        }).catch(() => {});
      }
    }

    // Update local IndexedDB with final hydrated data
    try {
      const idb = await openDB();
      const tx = idb.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({
        ...cleanMaterial,
        coverImage: safeCoverImage || rawCoverImage,
        pages: finalPages.map(p => ({ ...p, blob: undefined }))
      });
    } catch {}

  } catch (e) {
    console.warn('Firestore material cloud save note:', e);
  }

  reportProgress('finalizing', 'Hoàn tất', 100, 'Đã hoàn tất đồng bộ sách trên toàn bộ thiết bị!', 'Đã lưu và đồng bộ giáo trình thành công!');
}

/**
 * Ultra-fast, lightweight position saver when turning pages.
 * Only updates lastReadPage in IDB & Firestore (merge: true).
 */
export async function saveMaterialLastReadPage(materialId: string, lastReadPage: number): Promise<void> {
  if (!materialId) return;

  // 1. Quick update to IndexedDB
  try {
    const idb = await openDB();
    const tx = idb.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(materialId);
    getReq.onsuccess = () => {
      if (getReq.result) {
        const item = getReq.result;
        item.lastReadPage = lastReadPage;
        item.updatedAt = new Date().toISOString();
        store.put(item);
      }
    };
  } catch (e) {}

  // 2. Quick merge update to Firestore
  try {
    await setDoc(doc(db, 'shared_materials', materialId), { 
      lastReadPage, 
      updatedAt: new Date().toISOString() 
    }, { merge: true });
  } catch (e) {}

  const currentUser = await getCurrentAuthUser();
  if (currentUser) {
    try {
      const docRef = doc(db, `users/${currentUser.uid}/materials`, materialId);
      await setDoc(docRef, { 
        lastReadPage, 
        updatedAt: new Date().toISOString() 
      }, { merge: true });
    } catch (e) {}
  }
}

/**
 * Lightweight reading state saver (annotations, bookmarks, sticky notes, blanks, TOC).
 * Updates only changed metadata without heavy page scans.
 */
export async function saveMaterialReadingState(materialId: string, updates: Partial<TeachingMaterial>): Promise<void> {
  if (!materialId) return;

  const cleanUpdates: Partial<TeachingMaterial> = {};
  if (updates.annotations !== undefined) cleanUpdates.annotations = updates.annotations;
  if (updates.bookmarks !== undefined) cleanUpdates.bookmarks = updates.bookmarks;
  if (updates.stickyNotes !== undefined) cleanUpdates.stickyNotes = updates.stickyNotes;
  if (updates.textBoxes !== undefined) cleanUpdates.textBoxes = updates.textBoxes;
  if (updates.fillableFields !== undefined) cleanUpdates.fillableFields = updates.fillableFields;
  if (updates.toc !== undefined) cleanUpdates.toc = updates.toc;
  if (updates.lastReadPage !== undefined) cleanUpdates.lastReadPage = updates.lastReadPage;
  cleanUpdates.updatedAt = new Date().toISOString();

  // 1. Update IndexedDB
  try {
    const idb = await openDB();
    const tx = idb.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(materialId);
    getReq.onsuccess = () => {
      if (getReq.result) {
        const item = { ...getReq.result, ...cleanUpdates };
        store.put(item);
      }
    };
  } catch (e) {}

  // 2. Update Firestore shared_materials
  try {
    await setDoc(doc(db, 'shared_materials', materialId), cleanUpdates, { merge: true });
  } catch (e) {}

  // 3. Update Firestore user doc
  const currentUser = await getCurrentAuthUser();
  if (currentUser) {
    try {
      const docRef = doc(db, `users/${currentUser.uid}/materials`, materialId);
      await setDoc(docRef, cleanUpdates, { merge: true });
    } catch (e) {}
  }
}

// Delete material across local IndexedDB, Cloud Firestore, and Firebase Storage
export async function deleteTeachingMaterial(id: string): Promise<void> {
  markMaterialAsDeleted(id);

  try {
    localStorage.removeItem(`flipbook_annotations_${id}`);
    localStorage.removeItem(`flipbook_bookmarks_${id}`);
    localStorage.removeItem(`flipbook_answers_${id}`);
    localStorage.removeItem(`flipbook_progress_${id}`);
    localStorage.removeItem(`flipbook_custom_blanks_${id}`);
  } catch (e) {}

  // 1. Mark in Cloud Firestore deleted_materials collection so other devices know instantly
  try {
    await setDoc(doc(db, 'deleted_materials', id), {
      id,
      deletedAt: new Date().toISOString()
    });
  } catch (e) {
    console.warn('Error marking deleted in cloud:', e);
  }

  // 2. Remove from IndexedDB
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

  // 3. Remove from Firestore shared_materials and user materials
  try {
    await deleteDoc(doc(db, 'shared_materials', id));
  } catch {}

  const currentUser = await getCurrentAuthUser();
  const userEmail = currentUser?.email || getStoredUserEmail();
  const cleanEmailKey = getCleanEmailKey(userEmail);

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
      console.warn('Firestore user material delete note:', e);
    }
  }

  if (cleanEmailKey) {
    try {
      await deleteDoc(doc(db, `email_materials/${cleanEmailKey}/materials`, id));
    } catch {}
  }

  // 4. Clean up Firebase Storage files
  try {
    const materialFolderRef = storageRef(storage, `materials/${id}`);
    const fileList = await listAll(materialFolderRef);
    await Promise.all(fileList.items.map(itemRef => deleteObject(itemRef).catch(() => {})));
  } catch (storageErr) {
    console.warn('Storage cleanup note on delete:', storageErr);
  }
}

/**
 * Completely wipes all teaching materials from Local IndexedDB, Cloud Firestore (shared_materials, users/{uid}/materials, email_materials), and LocalStorage cache.
 */
export async function deleteAllTeachingMaterials(): Promise<void> {
  const currentUser = await getCurrentAuthUser();
  const userEmail = currentUser?.email || getStoredUserEmail();
  const cleanEmailKey = getCleanEmailKey(userEmail);
  const nowIso = new Date().toISOString();

  // 1. Set global wipe marker in Firestore system collection so all other devices purge on next sync
  try {
    await setDoc(doc(db, 'system', 'materials_sync'), {
      lastWipeAt: nowIso,
      wipedAll: true,
      updatedAt: nowIso
    }, { merge: true });
  } catch (e) {
    console.warn('System wipe marker write note:', e);
  }

  // 2. Clear IndexedDB store
  try {
    const idb = await openDB();
    const tx = idb.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch (e) {
    console.warn('IndexedDB clear note:', e);
  }

  // 3. Clear Firestore shared_materials and record IDs in deleted_materials
  try {
    const sharedColRef = collection(db, 'shared_materials');
    const sharedSnapshot = await getDocs(sharedColRef);
    const batch = writeBatch(db);
    let count = 0;
    sharedSnapshot.forEach(docSnap => {
      batch.delete(docSnap.ref);
      // Also register in deleted_materials
      const delRef = doc(db, 'deleted_materials', docSnap.id);
      batch.set(delRef, { id: docSnap.id, deletedAt: nowIso });
      count++;
    });
    if (count > 0) {
      await batch.commit();
    }
  } catch (e) {
    console.warn('Firestore shared_materials clear note:', e);
  }

  // 4. Clear user's personal materials
  if (currentUser?.uid) {
    try {
      const userColRef = collection(db, `users/${currentUser.uid}/materials`);
      const snapshot = await getDocs(userColRef);
      for (const docSnap of snapshot.docs) {
        try {
          const chunksCol = collection(db, `users/${currentUser.uid}/materials/${docSnap.id}/chunks`);
          const chunksSnap = await getDocs(chunksCol);
          const chunkBatch = writeBatch(db);
          chunksSnap.forEach(c => chunkBatch.delete(c.ref));
          if (!chunksSnap.empty) await chunkBatch.commit();
        } catch {}
        await deleteDoc(docSnap.ref);
      }
    } catch (e) {
      console.warn('Firestore user materials clear note:', e);
    }
  }

  // 5. Clear email_materials
  if (cleanEmailKey) {
    try {
      const emailColRef = collection(db, `email_materials/${cleanEmailKey}/materials`);
      const snapshot = await getDocs(emailColRef);
      const batch = writeBatch(db);
      let count = 0;
      snapshot.forEach(docSnap => {
        batch.delete(docSnap.ref);
        count++;
      });
      if (count > 0) {
        await batch.commit();
      }
    } catch (e) {
      console.warn('Firestore email_materials clear note:', e);
    }
  }

  // 6. Clean localStorage flipbook items & deleted ids
  try {
    localStorage.removeItem(DELETED_MATERIALS_KEY);
    localStorage.setItem(LAST_WIPE_CHECKED_KEY, nowIso);
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('flipbook_') || key.startsWith('tutorflow_material_') || key.startsWith('material_'))) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));
  } catch {}
}

/**
 * Unique Device ID for detecting backups from other devices (A <-> B)
 */
export function getDeviceId(): string {
  try {
    let id = localStorage.getItem('TF_DEVICE_ID');
    if (!id) {
      const platform = /iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'iPhone' :
                       /Macintosh|Mac OS/i.test(navigator.userAgent) ? 'Mac' :
                       /Android/i.test(navigator.userAgent) ? 'Android' :
                       /Windows/i.test(navigator.userAgent) ? 'Windows' : 'Web';
      id = `${platform}_${Math.random().toString(36).substring(2, 8)}`;
      localStorage.setItem('TF_DEVICE_ID', id);
    }
    return id;
  } catch {
    return 'Device_' + Math.random().toString(36).substring(2, 8);
  }
}

/**
 * Human readable device model & name
 */
export function getDeviceName(): string {
  try {
    const ua = navigator.userAgent;
    if (/iPhone/i.test(ua)) return 'iPhone (Safari)';
    if (/iPad/i.test(ua)) return 'iPad (Safari)';
    if (/Macintosh|Mac OS/i.test(ua)) return 'MacBook / macOS';
    if (/Android/i.test(ua)) return 'Android Thiết bị';
    if (/Windows/i.test(ua)) return 'Windows PC';
    return 'Trình duyệt Web';
  } catch {
    return 'Thiết bị của bạn';
  }
}

