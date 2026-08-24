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

  // 1. Check Global Wipe Marker
  try {
    const syncDocRef = doc(db, 'system', 'materials_sync');
    const syncSnap = await getDoc(syncDocRef);
    if (syncSnap.exists()) {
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

  // 2. Fetch specific deleted material IDs from Cloud Firestore
  try {
    const deletedColRef = collection(db, 'deleted_materials');
    const delSnapshot = await getDocs(deletedColRef);
    delSnapshot.forEach(docSnap => {
      if (docSnap.id) {
        localDeleted.add(docSnap.id);
      }
    });

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DELETED_MATERIALS_KEY, JSON.stringify(Array.from(localDeleted)));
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
function dataUrlToBlob(dataUrl: string): Blob | null {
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
        const blob = dataUrlToBlob(page.imageUrl);
        if (blob) {
          await uploadBytes(fileRef, blob, { contentType: 'image/jpeg' });
          return await getDownloadURL(fileRef);
        }
      }

      return page.imageUrl || '';
    })(),
    8000, // 8s timeout per page max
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
        const blob = dataUrlToBlob(media.fileData);
        if (blob) {
          const contentType = media.type === 'video' ? 'video/mp4' : 'audio/mpeg';
          await uploadBytes(fileRef, blob, { contentType });
          return await getDownloadURL(fileRef);
        }
      }

      return media.url || '';
    })(),
    12000, // 12s timeout for media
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
        const blob = dataUrlToBlob(pdfData);
        if (blob) {
          await uploadBytes(fileRef, blob, { contentType: 'application/pdf' });
          return await getDownloadURL(fileRef);
        }
      }
      
      return (typeof pdfData === 'string' ? pdfData : '');
    })(),
    12000,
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
  if (!material || !material.pages || material.pages.length === 0) return material;

  // 1. If every page with images already has an HTTP URL or valid image data, it's 100% hydrated!
  const hasValidHttpUrls = material.pages.some(p => p.imageUrl && p.imageUrl.startsWith('http'));
  const allPagesHaveImages = material.pages.every(p => p.imageUrl && p.imageUrl.length > 50);

  if (hasValidHttpUrls || allPagesHaveImages) {
    return material;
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

    if (localFound && localFound.pages && localFound.pages.some(p => p.imageUrl && (p.imageUrl.startsWith('http') || p.imageUrl.length > 50))) {
      return {
        ...material,
        coverImage: localFound.coverImage || material.coverImage || localFound.pages[0]?.imageUrl || '',
        pages: localFound.pages
      };
    }
  } catch (err) {
    console.warn('IDB lookup note in ensureMaterialPagesLoaded:', err);
  }

  // 3. Try fetching from Firebase Storage Manifest URL (Universal HTTPS access)
  const manifestUrl = (material as any).manifestUrl;
  if (manifestUrl && manifestUrl.startsWith('http')) {
    try {
      const resp = await fetch(manifestUrl);
      if (resp.ok) {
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

  // 3b. Try direct Storage manifest path
  try {
    const manifestFileRef = storageRef(storage, `materials/${material.id}/manifest.json`);
    const directUrl = await getDownloadURL(manifestFileRef);
    if (directUrl) {
      const resp = await fetch(directUrl);
      if (resp.ok) {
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

  // 4. Cloud Firestore Chunks Hydration (shared_materials and users)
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
      const chunkSnapshots = await getDocs(chunksColRef);

      if (!chunkSnapshots.empty) {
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
          const fullyHydratedPages = material.pages.map(p => {
            const chunkData = pageImageMap.get(p.pageNumber);
            return {
              ...p,
              imageUrl: chunkData?.imageUrl || p.imageUrl || '',
              textContent: chunkData?.textContent || p.textContent || ''
            };
          });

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

  return material;
}

/**
 * Get all materials (combining Presets + Local IndexedDB + Cloud Firestore + Firebase Storage CDN)
 * Performs intelligent cross-device synchronization with cloud-authoritative deletion sync.
 */
export async function getAllTeachingMaterials(customUserId?: string): Promise<TeachingMaterial[]> {
  const map = new Map<string, TeachingMaterial>();

  // 1. Sync Deleted IDs and Global Wipe State from Cloud FIRST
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

  // 4. Sync from Cloud Firestore & Firebase Storage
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

  // If email is available, fetch all UIDs linked to this email
  if (cleanEmailKey) {
    try {
      const emailDocRef = doc(db, 'user_emails', cleanEmailKey);
      const emailDocSnap = await getDoc(emailDocRef);
      if (emailDocSnap.exists()) {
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

  // A. Query universal shared_materials library
  try {
    const sharedColRef = collection(db, 'shared_materials');
    const sharedSnapshot = await getDocs(sharedColRef);
    sharedSnapshot.forEach(docSnap => {
      const data = docSnap.data();
      if (data && data.id && !deletedIds.has(data.id)) {
        processFetchedMaterial(data);
      }
    });
  } catch (sErr) {
    console.warn('Shared materials fetch note:', sErr);
  }

  // B. Query candidate user subcollections
  for (const uid of Array.from(candidateUids)) {
    try {
      const matColRef = collection(db, `users/${uid}/materials`);
      const snapshot = await getDocs(matColRef);
      snapshot.forEach(docSnap => processFetchedMaterial(docSnap.data()));
    } catch (uidFetchErr) {
      console.warn(`Firestore uid ${uid} fetch note:`, uidFetchErr);
    }
  }

  // C. Query email_materials collection
  if (cleanEmailKey) {
    try {
      const emailMatColRef = collection(db, `email_materials/${cleanEmailKey}/materials`);
      const emailSnapshot = await getDocs(emailMatColRef);
      emailSnapshot.forEach(docSnap => processFetchedMaterial(docSnap.data()));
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
  // push them up to Firestore so other devices (iPhone/Safari/Vercel) receive them!
  localItems.forEach(localItem => {
    if (!firestoreMaterialIds.has(localItem.id) && !deletedIds.has(localItem.id)) {
      // Async upload in background
      saveTeachingMaterial(localItem).catch(e => console.warn('Background cloud upload note:', e));
    }
  });

  return Array.from(map.values());
}

/**
 * Force two-way cloud synchronization:
 * 1. Uploads all local non-deleted books from IndexedDB to Cloud Firestore & Storage
 * 2. Fetches all remote books from Cloud Firestore
 * 3. Updates local cache and returns full book list
 */
export async function forceTwoWayCloudSync(customUserId?: string): Promise<TeachingMaterial[]> {
  const deletedIds = await syncCloudDeletionState();

  // 1. Gather all local materials from IndexedDB
  const localItems: TeachingMaterial[] = [];
  try {
    const idb = await openDB();
    const tx = idb.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const getAllReq = store.getAll();
    await new Promise<void>((resolve) => {
      getAllReq.onsuccess = () => {
        const res: TeachingMaterial[] = getAllReq.result || [];
        res.forEach(m => {
          if (m && m.id && !m.isPreset && !m.id.startsWith('preset-') && !deletedIds.has(m.id)) {
            localItems.push(m);
          }
        });
        resolve();
      };
      getAllReq.onerror = () => resolve();
    });
  } catch (e) {
    console.warn('IDB read in forceTwoWayCloudSync note:', e);
  }

  // 2. Upload any local materials to Cloud Firestore
  for (const localMat of localItems) {
    try {
      await saveTeachingMaterial(localMat);
    } catch (err) {
      console.warn(`Error uploading local material ${localMat.id}:`, err);
    }
  }

  // 3. Perform full fetch
  return await getAllTeachingMaterials(customUserId);
}

/**
 * Real-time listener for materials on all devices (iPhone, Macbook, Vercel).
 * When a book is added, updated, or deleted on any device, calls onUpdate callback instantly.
 */
export function subscribeToTeachingMaterials(
  onUpdate: (materials: TeachingMaterial[]) => void,
  customUserId?: string
): () => void {
  let isSubscribed = true;
  const unsubs: Unsubscribe[] = [];

  const triggerUpdate = async () => {
    if (!isSubscribed) return;
    try {
      const mats = await getAllTeachingMaterials(customUserId);
      if (isSubscribed) {
        onUpdate(mats);
      }
    } catch (e) {
      console.warn('Subscription load error:', e);
    }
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

  // 1. SAVE TO LOCAL IndexedDB FIRST (Instant, durable & offline-ready)
  reportProgress('reading', 'Lưu bộ nhớ', 20, 'Đang lưu nhanh dữ liệu sách vào bộ nhớ cục bộ...', 'Đang lưu thông tin sách vào bộ nhớ thiết bị...');
  try {
    const idb = await openDB();
    const tx = idb.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const idbPayload = {
      ...cleanMaterial,
      pages: (cleanMaterial.pages || []).map(p => ({
        ...p,
        blob: undefined // Free memory in IDB
      })),
      mediaFiles: (cleanMaterial.mediaFiles || []).map(m => ({
        ...m,
        blob: undefined
      }))
    };
    store.put(idbPayload);
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch (e) {
    console.warn('IndexedDB save note:', e);
  }

  // 1b. Write Immediate Skeleton to Firestore so other devices see the book immediately
  try {
    const rawInitialCloudData = {
      ...cleanMaterial,
      coverImage: cleanMaterial.coverImage || '',
      ownerUid: currentUser?.uid || effectiveUserId,
      ownerEmail: userEmail || '',
      pages: (cleanMaterial.pages || []).map(p => ({
        pageNumber: p.pageNumber,
        title: p.title || '',
        textContent: p.textContent || '',
        summary: p.summary || '',
        notes: p.notes || '',
        width: p.width || 800,
        height: p.height || 1130,
        aspectRatio: p.aspectRatio || 0.707,
        imageUrl: (p.imageUrl && p.imageUrl.startsWith('http')) ? p.imageUrl : '',
        fillableFields: p.fillableFields || []
      })),
      updatedAt: new Date().toISOString()
    };
    const initialCloudData = cleanForFirestore(rawInitialCloudData);

    await setDoc(doc(db, 'shared_materials', cleanMaterial.id), initialCloudData, { merge: true });
    if (currentUser?.uid) {
      await setDoc(doc(db, `users/${currentUser.uid}/materials`, cleanMaterial.id), initialCloudData, { merge: true });
    }
    if (cleanEmailKey) {
      await setDoc(doc(db, `email_materials/${cleanEmailKey}/materials`, cleanMaterial.id), initialCloudData, { merge: true });
    }
  } catch (initialWriteErr) {
    console.warn('Initial skeleton write note:', initialWriteErr);
  }

  // 2. Upload images to Firebase Storage (with high-res CDN URL preservation)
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

        reportProgress('uploading', 'Đồng bộ Storage', 30, `Đang đồng bộ ${totalPages} trang sách lên Firebase Storage...`, `Đang kiểm tra & đồng bộ ${totalPages} trang sách lên đám mây...`);

        const uploadedPages = await mapConcurrent(
          cleanMaterial.pages,
          4, // 4 concurrent uploads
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
                  const syncPercent = Math.min(80, Math.round(30 + (uploadedCount / totalPages) * 50));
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
                  if (storageFailures >= 4) {
                    isStorageAvailable = false;
                  }
                }
              }
              uploadedCount++;
              return { ...page, blob: undefined, isTemporaryPreview: undefined };
            } catch (pageUploadErr) {
              storageFailures++;
              if (storageFailures >= 4) {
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
  reportProgress('finalizing', 'Sao lưu Manifest', 90, 'Đang tạo bản sao lưu dữ liệu sách trên Firebase Storage...', 'Đang lưu bản sao lưu sách...');
  const manifestUrl = await uploadManifestToStorage(effectiveUserId, cleanMaterial.id, cleanMaterial, cleanEmailKey);

  // 3. Save finalized state to Cloud Firestore
  reportProgress('finalizing', 'Lưu trữ Đám mây', 93, 'Đang đồng bộ toàn bộ sách vào Firestore...', 'Đang đồng bộ dữ liệu với máy chủ đám mây...');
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
      manifestUrl: manifestUrl || '',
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

        await mapConcurrent(chunkBundles, 4, async (bundle) => {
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
        });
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

export interface CloudBackupMetadata {
  backupId: string;
  timestamp: string;
  formattedTime?: string;
  deviceId: string;
  deviceName: string;
  bookCount: number;
  totalPages: number;
  books: Array<{
    id: string;
    title: string;
    subject: string;
    pageCount: number;
    coverImage?: string;
  }>;
  authorUid?: string;
  authorEmail?: string;
}

export interface CloudBackupProgress {
  status: 'idle' | 'scanning' | 'uploading_pages' | 'uploading_media' | 'saving_manifest' | 'completed' | 'error';
  percent: number;
  message: string;
  currentBookIndex: number;
  totalBooks: number;
  currentBookTitle: string;
  processedPages: number;
  totalAllPages: number;
  uploadedBytes?: number;
  error?: string;
}

export interface CloudRestoreProgress {
  status: 'idle' | 'fetching' | 'caching_books' | 'caching_pages' | 'completed' | 'error';
  percent: number;
  message: string;
  currentBookIndex: number;
  totalBooks: number;
  currentBookTitle: string;
  processedPages: number;
  totalAllPages: number;
  error?: string;
}

/**
 * Perform a full, robust Cloud Backup of all materials to Firebase Storage & Firestore.
 * Provides real-time percentage progress callback for UI.
 */
export async function performFullCloudBackup(
  onProgress: (progress: CloudBackupProgress) => void,
  customUserId?: string
): Promise<CloudBackupMetadata> {
  const deviceId = getDeviceId();
  const deviceName = getDeviceName();
  const deletedIds = await syncCloudDeletionState();
  const currentUser = auth.currentUser;
  const effectiveUserId = customUserId || currentUser?.uid || (typeof localStorage !== 'undefined' ? localStorage.getItem('tutorflow_last_tutor_uid') : null) || 'local_tutor';
  const userEmail = currentUser?.email || getStoredUserEmail() || '';
  const cleanEmailKey = getCleanEmailKey(userEmail);

  // 1. Read all local materials from IndexedDB
  onProgress({
    status: 'scanning',
    percent: 5,
    message: 'Đang quét toàn bộ sách và tài liệu trong bộ nhớ thiết bị...',
    currentBookIndex: 0,
    totalBooks: 0,
    currentBookTitle: '',
    processedPages: 0,
    totalAllPages: 0
  });

  const localMaterials: TeachingMaterial[] = [];
  try {
    const idb = await openDB();
    const tx = idb.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    await new Promise<void>((resolve) => {
      req.onsuccess = () => {
        const res: TeachingMaterial[] = req.result || [];
        res.forEach(m => {
          if (m && m.id && !m.isPreset && !m.id.startsWith('preset-') && !deletedIds.has(m.id)) {
            localMaterials.push(m);
          }
        });
        resolve();
      };
      req.onerror = () => resolve();
    });
  } catch (e) {
    console.warn('IDB scan in full backup note:', e);
  }

  if (localMaterials.length === 0) {
    // If no local materials, check if any exist in cloud
    const cloudMaterials = await getAllTeachingMaterials(customUserId);
    if (cloudMaterials.length === 0) {
      throw new Error('Hiện không có quyển sách nào để sao lưu. Hãy tải lên ít nhất một tài liệu hoặc sách PDF!');
    }
    localMaterials.push(...cloudMaterials);
  }

  // Calculate total pages across all books
  let totalAllPages = 0;
  for (const mat of localMaterials) {
    totalAllPages += (mat.totalPages || mat.pages?.length || 0);
  }
  if (totalAllPages === 0) totalAllPages = 1;

  let totalProcessedPages = 0;
  const backedUpBooks: Array<{ id: string; title: string; subject: string; pageCount: number; coverImage?: string }> = [];

  // 2. Process and upload each book with granular progress
  for (let i = 0; i < localMaterials.length; i++) {
    const material = localMaterials[i];
    const bookTitle = material.title || `Giáo trình #${i + 1}`;
    const bookIndex = i + 1;

    // Load full pages if not present in skeleton
    const fullMat = await ensureMaterialPagesLoaded(material);
    const pages = fullMat.pages || [];
    const bookPageCount = pages.length || fullMat.totalPages || 1;

    onProgress({
      status: 'uploading_pages',
      percent: Math.min(90, Math.round(10 + (totalProcessedPages / totalAllPages) * 75)),
      message: `Đang tải lên và sao lưu sách "${bookTitle}" (${bookIndex}/${localMaterials.length})...`,
      currentBookIndex: bookIndex,
      totalBooks: localMaterials.length,
      currentBookTitle: bookTitle,
      processedPages: totalProcessedPages,
      totalAllPages: totalAllPages
    });

    // Save material with Storage uploads and Firestore chunks
    await saveTeachingMaterial(fullMat, (step: any, progressPercent?: number) => {
      const pPercent = typeof progressPercent === 'number' ? progressPercent : (step?.percent || 50);
      const stepMsg = step?.statusText || step?.message || (typeof step === 'string' ? step : 'Đang xử lý');
      const globalPercent = Math.min(92, Math.round(
        10 + ((totalProcessedPages + (bookPageCount * (pPercent / 100))) / totalAllPages) * 75
      ));
      onProgress({
        status: 'uploading_pages',
        percent: globalPercent,
        message: `Đang tải ảnh sách "${bookTitle}" lên Firebase Storage (${stepMsg})...`,
        currentBookIndex: bookIndex,
        totalBooks: localMaterials.length,
        currentBookTitle: bookTitle,
        processedPages: totalProcessedPages,
        totalAllPages: totalAllPages
      });
    });

    totalProcessedPages += bookPageCount;
    const rawCover = fullMat.coverImage || fullMat.pages?.[0]?.imageUrl || '';
    const safeCover = (rawCover && rawCover.startsWith('http')) ? rawCover : '';

    backedUpBooks.push({
      id: fullMat.id,
      title: fullMat.title || bookTitle,
      subject: fullMat.subject || 'Chung',
      pageCount: bookPageCount,
      coverImage: safeCover
    });
  }

  // 3. Create and save Backup Metadata Manifest
  onProgress({
    status: 'saving_manifest',
    percent: 95,
    message: 'Đang tạo bản ghi sao lưu và phát thông báo đồng bộ đám mây...',
    currentBookIndex: localMaterials.length,
    totalBooks: localMaterials.length,
    currentBookTitle: '',
    processedPages: totalAllPages,
    totalAllPages: totalAllPages
  });

  const backupId = 'bk_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
  const nowIso = new Date().toISOString();
  const nowFormatted = new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    day: '2-digit', month: '2-digit', year: 'numeric'
  }).format(new Date());

  const backupMetadata: CloudBackupMetadata = {
    backupId,
    timestamp: nowIso,
    formattedTime: nowFormatted,
    deviceId,
    deviceName,
    bookCount: localMaterials.length,
    totalPages: totalAllPages,
    books: backedUpBooks,
    authorUid: currentUser?.uid || effectiveUserId,
    authorEmail: userEmail || ''
  };

  const cleanMeta = cleanForFirestore(backupMetadata);

  // Write backup records to Firestore with parallel execution & hard 4s timeout (never hangs)
  const backupWriteTasks: Promise<any>[] = [
    withTimeout(setDoc(doc(db, 'system', 'materials_backup_metadata'), cleanMeta, { merge: true }), 4000, null),
    withTimeout(setDoc(doc(db, 'materials_backups', 'latest'), cleanMeta, { merge: true }), 4000, null),
    withTimeout(setDoc(doc(db, 'materials_backups', backupId), cleanMeta, { merge: true }), 4000, null)
  ];

  if (cleanEmailKey) {
    backupWriteTasks.push(
      withTimeout(setDoc(doc(db, 'user_backups', cleanEmailKey), cleanMeta, { merge: true }), 4000, null)
    );
  }

  if (currentUser?.uid) {
    backupWriteTasks.push(
      withTimeout(setDoc(doc(db, 'user_backups', currentUser.uid), cleanMeta, { merge: true }), 4000, null)
    );
  }

  await Promise.allSettled(backupWriteTasks);

  // Store locally that this device created this backup
  try {
    localStorage.setItem('TF_LAST_BACKUP_TIMESTAMP', nowIso);
    localStorage.setItem('TF_LAST_SYNCED_BACKUP_ID', backupId);
  } catch {}

  onProgress({
    status: 'completed',
    percent: 100,
    message: `Sao lưu thành công ${localMaterials.length} giáo trình (${totalAllPages} trang) lên Đám mây!`,
    currentBookIndex: localMaterials.length,
    totalBooks: localMaterials.length,
    currentBookTitle: '',
    processedPages: totalAllPages,
    totalAllPages: totalAllPages
  });

  return backupMetadata;
}

/**
 * Perform a full Cloud Restore / Sync into the current device (e.g. Device B receiving Device A's backup)
 */
export async function performFullCloudRestore(
  onProgress: (progress: CloudRestoreProgress) => void,
  customUserId?: string
): Promise<TeachingMaterial[]> {
  onProgress({
    status: 'fetching',
    percent: 10,
    message: 'Đang kết nối đám mây và tải danh mục giáo trình mới nhất...',
    currentBookIndex: 0,
    totalBooks: 0,
    currentBookTitle: '',
    processedPages: 0,
    totalAllPages: 0
  });

  const materials = await getAllTeachingMaterials(customUserId);

  if (materials.length === 0) {
    onProgress({
      status: 'completed',
      percent: 100,
      message: 'Không tìm thấy giáo trình nào trên đám mây.',
      currentBookIndex: 0,
      totalBooks: 0,
      currentBookTitle: '',
      processedPages: 0,
      totalAllPages: 0
    });
    return [];
  }

  let totalAllPages = 0;
  for (const m of materials) {
    totalAllPages += (m.totalPages || m.pages?.length || 0);
  }
  if (totalAllPages === 0) totalAllPages = 1;

  let totalProcessed = 0;

  for (let i = 0; i < materials.length; i++) {
    const mat = materials[i];
    const bookTitle = mat.title || `Giáo trình #${i + 1}`;
    const bookIndex = i + 1;

    onProgress({
      status: 'caching_books',
      percent: Math.min(95, Math.round(15 + (totalProcessed / totalAllPages) * 80)),
      message: `Đang tải & lưu vào bộ nhớ: "${bookTitle}" (${bookIndex}/${materials.length})...`,
      currentBookIndex: bookIndex,
      totalBooks: materials.length,
      currentBookTitle: bookTitle,
      processedPages: totalProcessed,
      totalAllPages: totalAllPages
    });

    // Ensure full high-res pages are loaded from chunks/storage and cached in local IndexedDB
    try {
      const full = await ensureMaterialPagesLoaded(mat);
      totalProcessed += (full.pages?.length || full.totalPages || 1);
    } catch (e) {
      console.warn(`Error loading pages for ${mat.id}:`, e);
      totalProcessed += (mat.totalPages || 1);
    }
  }

  // Update last synced backup ID
  try {
    const latestMeta = await getLatestBackupMetadata(customUserId);
    if (latestMeta?.backupId) {
      localStorage.setItem('TF_LAST_SYNCED_BACKUP_ID', latestMeta.backupId);
    }
  } catch {}

  onProgress({
    status: 'completed',
    percent: 100,
    message: `Đã đồng bộ thành công ${materials.length} giáo trình vào thiết bị!`,
    currentBookIndex: materials.length,
    totalBooks: materials.length,
    currentBookTitle: '',
    processedPages: totalAllPages,
    totalAllPages: totalAllPages
  });

  return materials;
}

/**
 * Fetch the latest backup metadata from Cloud Firestore
 */
export async function getLatestBackupMetadata(customUserId?: string): Promise<CloudBackupMetadata | null> {
  const currentUser = auth.currentUser;
  const userEmail = currentUser?.email || getStoredUserEmail() || '';
  const cleanEmailKey = getCleanEmailKey(userEmail);

  // 1. Try email-scoped backup
  if (cleanEmailKey) {
    try {
      const eSnap = await getDoc(doc(db, 'user_backups', cleanEmailKey));
      if (eSnap.exists()) {
        return eSnap.data() as CloudBackupMetadata;
      }
    } catch {}
  }

  // 2. Try user UID backup
  if (currentUser?.uid) {
    try {
      const uSnap = await getDoc(doc(db, 'user_backups', currentUser.uid));
      if (uSnap.exists()) {
        return uSnap.data() as CloudBackupMetadata;
      }
    } catch {}
  }

  // 3. Fallback to latest global backup
  try {
    const sSnap = await getDoc(doc(db, 'system', 'materials_backup_metadata'));
    if (sSnap.exists()) {
      return sSnap.data() as CloudBackupMetadata;
    }
    const bSnap = await getDoc(doc(db, 'materials_backups', 'latest'));
    if (bSnap.exists()) {
      return bSnap.data() as CloudBackupMetadata;
    }
  } catch {}

  return null;
}

/**
 * Real-time listener for Backup updates across all devices (Device A -> Device B)
 */
export function subscribeToCloudBackupNotifications(
  onNewBackup: (meta: CloudBackupMetadata | null) => void,
  customUserId?: string
): () => void {
  const unsubs: Array<() => void> = [];
  const currentDeviceId = getDeviceId();

  const handleDocSnap = (snap: any) => {
    if (!snap || !snap.exists()) return;
    const data = snap.data() as CloudBackupMetadata;
    if (!data || !data.backupId) return;

    // Check if this backup was created by ANOTHER device
    const isOtherDevice = data.deviceId && data.deviceId !== currentDeviceId;
    const lastSyncedId = localStorage.getItem('TF_LAST_SYNCED_BACKUP_ID');
    const isNew = data.backupId !== lastSyncedId;

    if (isOtherDevice && isNew) {
      onNewBackup(data);
    } else {
      onNewBackup(null);
    }
  };

  try {
    // 1. Global system backup listener
    const u1 = onSnapshot(doc(db, 'system', 'materials_backup_metadata'), handleDocSnap, () => {});
    unsubs.push(u1);

    // 2. User email backup listener
    const userEmail = getStoredUserEmail();
    const cleanEmailKey = getCleanEmailKey(userEmail);
    if (cleanEmailKey) {
      const u2 = onSnapshot(doc(db, 'user_backups', cleanEmailKey), handleDocSnap, () => {});
      unsubs.push(u2);
    }

    // 3. Auth user backup listener
    if (auth.currentUser?.uid) {
      const u3 = onSnapshot(doc(db, 'user_backups', auth.currentUser.uid), handleDocSnap, () => {});
      unsubs.push(u3);
    }
  } catch (e) {
    console.warn('Backup notification subscription note:', e);
  }

  return () => {
    unsubs.forEach(u => {
      try { u(); } catch {}
    });
  };
}


