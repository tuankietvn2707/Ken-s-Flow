import { TeachingMaterial, FlipbookPage, MaterialMediaItem } from '../../types';
import { PRESET_TEACHING_MATERIALS } from './MaterialPresets';
import { db, auth, storage } from '../../firebase';
import { collection, doc, getDocs, getDoc, setDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { ref as storageRef, uploadBytes, uploadString, getDownloadURL, deleteObject, listAll } from 'firebase/storage';
import { onAuthStateChanged, User } from 'firebase/auth';
import { FileProcessingProgress } from './pdfHelper';

const DB_NAME = 'tutorflow_materials_db';
const STORE_NAME = 'teaching_materials';
const DB_VERSION = 1;
const DELETED_MATERIALS_KEY = 'tutorflow_deleted_material_ids';

// Pages grouped per Firestore chunk doc (to guarantee safe < 350KB per doc)
const PAGES_PER_CHUNK = 3;

/**
 * Get current authenticated user with auto-wait for Firebase Auth initialization
 */
export async function getCurrentAuthUser(): Promise<User | null> {
  if (auth.currentUser) return auth.currentUser;
  try {
    return await new Promise<User | null>((resolve) => {
      const unsub = onAuthStateChanged(auth, (user) => {
        unsub();
        resolve(user);
      }, () => {
        unsub();
        resolve(null);
      });
      // Safety timeout: don't block longer than 1.5s
      setTimeout(() => {
        unsub();
        resolve(auth.currentUser);
      }, 1500);
    });
  } catch {
    return auth.currentUser;
  }
}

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
 * Upload single page image to Firebase Storage CDN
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

  const pagePath = `materials/${userId}/${materialId}/page_${page.pageNumber}.jpg`;
  const fileRef = storageRef(storage, pagePath);

  return withTimeout(
    (async () => {
      if (page.blob) {
        await uploadBytes(fileRef, page.blob, { contentType: 'image/jpeg' });
        return await getDownloadURL(fileRef);
      }

      if (page.imageUrl && page.imageUrl.startsWith('data:')) {
        await uploadString(fileRef, page.imageUrl, 'data_url', { contentType: 'image/jpeg' });
        return await getDownloadURL(fileRef);
      }

      return page.imageUrl || '';
    })(),
    12000, // 12s generous timeout per page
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
  const mediaPath = `materials/${userId}/${materialId}/media/${media.id}_${cleanName}`;
  const fileRef = storageRef(storage, mediaPath);

  return withTimeout(
    (async () => {
      if (media.blob) {
        const contentType = media.type === 'video' ? 'video/mp4' : 'audio/mpeg';
        await uploadBytes(fileRef, media.blob, { contentType });
        return await getDownloadURL(fileRef);
      }

      if (media.fileData && media.fileData.startsWith('data:')) {
        await uploadString(fileRef, media.fileData, 'data_url');
        return await getDownloadURL(fileRef);
      }

      return media.url || '';
    })(),
    15000, // 15s timeout for media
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
  const pdfPath = `materials/${userId}/${materialId}/pdf/${cleanName}`;
  const fileRef = storageRef(storage, pdfPath);

  return withTimeout(
    (async () => {
      if (typeof pdfData === 'object' && pdfData !== null && 'size' in pdfData) {
        await uploadBytes(fileRef, pdfData as Blob, { contentType: 'application/pdf' });
        return await getDownloadURL(fileRef);
      }

      if (typeof pdfData === 'string' && pdfData.startsWith('data:application/pdf;base64,')) {
        await uploadString(fileRef, pdfData, 'data_url', { contentType: 'application/pdf' });
        return await getDownloadURL(fileRef);
      }
      
      return (typeof pdfData === 'string' ? pdfData : '');
    })(),
    15000,
    typeof pdfData === 'string' ? pdfData : ''
  );
}

/**
 * Ensure full high-res page images are hydrated for a material across all devices.
 * 1. If pages already have valid HTTP Storage CDN URLs or in-memory image data, returns immediately.
 * 2. Checks local IndexedDB.
 * 3. Fallback: Fetches chunks subcollection from Cloud Firestore (users/${userId}/materials/${materialId}/chunks).
 * 4. Caches hydrated pages into local IndexedDB for future instant offline access.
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

    if (localFound && localFound.pages && localFound.pages.some(p => p.imageUrl && p.imageUrl.length > 50)) {
      return {
        ...material,
        coverImage: localFound.coverImage || material.coverImage || localFound.pages[0]?.imageUrl || '',
        pages: localFound.pages
      };
    }
  } catch (err) {
    console.warn('IDB lookup note in ensureMaterialPagesLoaded:', err);
  }

  // 3. Cloud Firestore Chunks Hydration
  const user = await getCurrentAuthUser();
  const activeUserId = targetUserId || user?.uid;
  if (!activeUserId) return material;

  try {
    const chunksColRef = collection(db, `users/${activeUserId}/materials/${material.id}/chunks`);
    const chunkSnapshots = await getDocs(chunksColRef);

    if (!chunkSnapshots.empty) {
      const pageImageMap = new Map<number, { imageUrl: string; textContent?: string }>();
      
      chunkSnapshots.forEach(cDoc => {
        const cData = cDoc.data();
        if (cData) {
          // Format 1: Multi-page array chunk { pages: [{ pageNumber, imageUrl, ... }] }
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
          // Format 2: Single page chunk { pageNumber, imageUrl }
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

        const coverImage = fullyHydratedPages[0]?.imageUrl || material.coverImage || '';

        const updatedMaterial: TeachingMaterial = {
          ...material,
          coverImage,
          pages: fullyHydratedPages
        };

        // Cache into local IndexedDB for future instant loads
        try {
          const idb = await openDB();
          const tx = idb.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(updatedMaterial);
        } catch (err) {
          console.warn('IDB cache note on hydrate:', err);
        }

        return updatedMaterial;
      }
    }
  } catch (e) {
    console.warn('Error hydrating material page chunks from Firestore:', e);
  }

  return material;
}

/**
 * Get all materials (combining Presets + Local IndexedDB + Cloud Firestore, filtering deleted)
 * Performs intelligent two-way synchronization between Cloud Firestore & IndexedDB
 */
export async function getAllTeachingMaterials(customUserId?: string): Promise<TeachingMaterial[]> {
  const map = new Map<string, TeachingMaterial>();
  const deletedIds = getDeletedMaterialIds();

  // 1. Load presets first (only if not explicitly deleted by user)
  PRESET_TEACHING_MATERIALS.forEach(m => {
    if (!deletedIds.has(m.id)) {
      map.set(m.id, { ...m });
    }
  });

  // 2. Load from IndexedDB (local cache)
  const localItems: TeachingMaterial[] = [];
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
            localItems.push(m);
          }
        });
        resolve();
      };
      getAllReq.onerror = () => resolve();
    });
  } catch (e) {
    console.warn('IndexedDB read note:', e);
  }

  // 3. Sync from Cloud Firestore if authenticated (cross-device synchronization)
  const currentUser = await getCurrentAuthUser();
  if (currentUser?.uid && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem('tutorflow_last_tutor_uid', currentUser.uid);
    } catch {}
  }
  const storedUid = typeof localStorage !== 'undefined' 
    ? (localStorage.getItem('tutorflow_last_tutor_uid') || localStorage.getItem('tutorflow_tutor_uid') || localStorage.getItem('tutorflow_tutor_id'))
    : null;
  const targetUid = customUserId || currentUser?.uid || storedUid;

  if (targetUid) {
    try {
      const matColRef = collection(db, `users/${targetUid}/materials`);
      const snapshot = await getDocs(matColRef);
      const firestoreMaterialIds = new Set<string>();

      const firestoreItems: TeachingMaterial[] = [];

      snapshot.forEach(docSnap => {
        const data = docSnap.data() as TeachingMaterial;
        if (data && data.id && !deletedIds.has(data.id)) {
          firestoreMaterialIds.add(data.id);
          const existing = map.get(data.id);
          
          let finalPages = data.pages || [];
          if (existing && existing.pages && existing.pages.length > 0) {
            finalPages = (data.pages || []).map((dp, idx) => {
              const existingPage = existing.pages[idx] || existing.pages.find(p => p.pageNumber === dp.pageNumber);
              const firestoreUrl = dp.imageUrl && dp.imageUrl.startsWith('http') ? dp.imageUrl : '';
              const localUrl = (existingPage?.imageUrl && existingPage.imageUrl.length > 50) ? existingPage.imageUrl : '';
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
      });

      // Update local IndexedDB with all items fetched from Firestore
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

      // Background Auto-Sync: If user uploaded custom books while offline or in local IndexedDB
      // that are NOT in Firestore yet, push them to Firestore automatically!
      const unSyncedLocalItems = localItems.filter(
        item => !item.isPreset && !firestoreMaterialIds.has(item.id) && !deletedIds.has(item.id)
      );

      if (unSyncedLocalItems.length > 0) {
        setTimeout(() => {
          unSyncedLocalItems.forEach(item => {
            saveTeachingMaterial(item).catch(syncErr => {
              console.warn('Auto-sync un-synced material note:', syncErr);
            });
          });
        }, 1000);
      }

    } catch (e) {
      console.warn('Firestore materials fetch note:', e);
    }
  }

  return Array.from(map.values());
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
  // Helper to safely report progress whether caller expects string or FileProcessingProgress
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

  let cleanMaterial: TeachingMaterial = { ...material };
  const currentUser = await getCurrentAuthUser();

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

  // 2. Upload images to Firebase Storage (with high-res CDN URL preservation)
  let finalPages = cleanMaterial.pages ? [...cleanMaterial.pages] : [];

  if (currentUser && cleanMaterial.pages && cleanMaterial.pages.length > 0) {
    const pagesNeedingUpload = cleanMaterial.pages.some(
      p => (p.blob || (p.imageUrl && !p.imageUrl.startsWith('http') && p.imageUrl.length > 50))
    );

    if (pagesNeedingUpload) {
      try {
        const totalPages = cleanMaterial.pages.length;
        let uploadedCount = 0;
        let storageFailures = 0;
        let isStorageAvailable = true;

        reportProgress('uploading', 'Đồng bộ Đám mây', 30, `Đang đồng bộ ${totalPages} trang sách lên máy chủ...`, `Đang kiểm tra & đồng bộ ${totalPages} trang sách lên đám mây...`);

        const uploadedPages = await mapConcurrent(
          cleanMaterial.pages,
          4, // 4 concurrent uploads
          async (page) => {
            try {
              if (!isStorageAvailable) {
                return { ...page, blob: undefined, isTemporaryPreview: undefined };
              }

              if (page.blob || (page.imageUrl && !page.imageUrl.startsWith('http') && page.imageUrl.length > 50)) {
                const downloadUrl = await uploadPageImageToStorage(currentUser.uid, cleanMaterial.id, page);
                
                // If returned valid HTTP URL
                if (downloadUrl && downloadUrl.startsWith('http')) {
                  storageFailures = 0;
                  uploadedCount++;
                  const syncPercent = Math.min(80, Math.round(30 + (uploadedCount / totalPages) * 50));
                  reportProgress(
                    'uploading', 
                    'Đồng bộ Đám mây', 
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
                  if (storageFailures >= 3) {
                    isStorageAvailable = false;
                  }
                }
              }
              uploadedCount++;
              return { ...page, blob: undefined, isTemporaryPreview: undefined };
            } catch (pageUploadErr) {
              storageFailures++;
              if (storageFailures >= 3) {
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

  // 2b. Upload media files (Audio/Video) to Firebase Storage if needed
  if (currentUser && cleanMaterial.mediaFiles && cleanMaterial.mediaFiles.length > 0) {
    const mediaNeedingUpload = cleanMaterial.mediaFiles.some(
      m => (m.blob || (m.fileData && !m.url && m.fileData.startsWith('data:')))
    );

    if (mediaNeedingUpload) {
      reportProgress('uploading', 'Tải tệp Media', 82, 'Đang tải tệp âm thanh / video bài giảng...', 'Đang tải tệp âm thanh/video bài giảng...');
      try {
        const uploadedMedia = await Promise.all(
          cleanMaterial.mediaFiles.map(async (item) => {
            try {
              if (item.blob || (item.fileData && !item.url && item.fileData.startsWith('data:'))) {
                const downloadUrl = await uploadMediaItemToStorage(currentUser.uid, cleanMaterial.id, item);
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

  // 2c. Upload raw PDF Data to Firebase Storage if needed
  const hasRawPdf = cleanMaterial.pdfData && (
    (typeof cleanMaterial.pdfData === 'object' && 'size' in cleanMaterial.pdfData) ||
    (typeof cleanMaterial.pdfData === 'string' && cleanMaterial.pdfData.startsWith('data:application/pdf'))
  );
  if (currentUser && cleanMaterial.pdfData && hasRawPdf) {
    reportProgress('uploading', 'Tải tệp PDF', 88, 'Đang đồng bộ tệp PDF gốc...', 'Đang tải tệp PDF gốc...');
    try {
      const pdfDownloadUrl = await uploadPdfToStorage(
        currentUser.uid, 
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

  // 3. Save to Cloud Firestore for permanent cross-device synchronization
  if (currentUser) {
    reportProgress('finalizing', 'Lưu trữ Đám mây', 92, 'Đang đồng bộ toàn bộ sách và các trang vào Firestore...', 'Đang đồng bộ dữ liệu với máy chủ đám mây...');
    try {
      const docRef = doc(db, `users/${currentUser.uid}/materials`, cleanMaterial.id);

      const safePdfUrl = (typeof cleanMaterial.pdfData === 'string' && cleanMaterial.pdfData.startsWith('http'))
        ? cleanMaterial.pdfData
        : undefined;

      // Ensure coverImage is preserved (either HTTP CDN url or clean thumbnail)
      const firstPageImg = finalPages[0]?.imageUrl || '';
      const finalCoverImage = cleanMaterial.coverImage || firstPageImg || '';

      // Main doc stores complete metadata, media files, and page metadata
      const safeFirestoreData = {
        ...cleanMaterial,
        pdfData: safePdfUrl,
        coverImage: finalCoverImage,
        pages: (finalPages || []).map(p => ({
          pageNumber: p.pageNumber,
          title: p.title || '',
          textContent: p.textContent || '',
          summary: p.summary || '',
          notes: p.notes || '',
          width: p.width || 800,
          height: p.height || 1130,
          aspectRatio: p.aspectRatio || 0.707,
          imageUrl: p.imageUrl && p.imageUrl.startsWith('http') ? p.imageUrl : '', // Direct CDN URL if available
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
          linkedPage: m.linkedPage || undefined,
          description: m.description || '',
          createdAt: m.createdAt || new Date().toISOString(),
          subtitleFileName: m.subtitleFileName || undefined,
          subtitleRawText: m.subtitleRawText || undefined,
          subtitleCues: m.subtitleCues || []
        })),
        updatedAt: new Date().toISOString()
      };

      await setDoc(docRef, safeFirestoreData, { merge: true });

      // 3b. Store ALL pages with base64 / offline images into Firestore chunks
      // Chunks are grouped into bundles of PAGES_PER_CHUNK (3 pages) to stay well under 300KB
      const pagesNeedingChunkSync = finalPages.filter(
        p => p.imageUrl && !p.imageUrl.startsWith('http') && p.imageUrl.length > 50
      );

      if (pagesNeedingChunkSync.length > 0) {
        reportProgress('finalizing', 'Lưu mảnh trang', 95, `Đang đồng bộ ${pagesNeedingChunkSync.length} trang sách vào bộ nhớ đám mây dự phòng...`, 'Đang lưu các trang sách vào cơ sở dữ liệu đám mây...');
        
        // Group pages into bundles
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

        // Save ALL chunks in parallel with concurrency 4
        await mapConcurrent(chunkBundles, 4, async (bundle) => {
          try {
            const chunkDocRef = doc(db, `users/${currentUser.uid}/materials/${cleanMaterial.id}/chunks`, bundle.chunkId);
            await setDoc(chunkDocRef, {
              chunkId: bundle.chunkId,
              pages: bundle.pages,
              updatedAt: new Date().toISOString()
            });
          } catch (chunkErr) {
            console.warn(`Error saving chunk ${bundle.chunkId}:`, chunkErr);
          }
        });
      }

      // Update local IndexedDB with final hydrated data
      try {
        const idb = await openDB();
        const tx = idb.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({
          ...cleanMaterial,
          coverImage: finalCoverImage,
          pages: finalPages.map(p => ({ ...p, blob: undefined }))
        });
      } catch {
        // ignore IDB post-save warning
      }

    } catch (e) {
      console.warn('Firestore material cloud save note:', e);
    }
  }

  reportProgress('finalizing', 'Hoàn tất', 100, 'Đã hoàn tất đồng bộ sách!', 'Đã lưu giáo trình thành công!');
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
  } catch (e) {
    // Ignore offline/idb warnings
  }

  // 2. Quick merge update to Firestore
  const currentUser = await getCurrentAuthUser();
  if (currentUser) {
    try {
      const docRef = doc(db, `users/${currentUser.uid}/materials`, materialId);
      await setDoc(docRef, { 
        lastReadPage, 
        updatedAt: new Date().toISOString() 
      }, { merge: true });
    } catch (e) {
      // Ignore background sync error
    }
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
  } catch (e) {
    // Ignore offline/idb warnings
  }

  // 2. Update Firestore document (merge: true)
  const currentUser = await getCurrentAuthUser();
  if (currentUser) {
    try {
      const docRef = doc(db, `users/${currentUser.uid}/materials`, materialId);
      await setDoc(docRef, cleanUpdates, { merge: true });
    } catch (e) {
      // Ignore background sync error
    }
  }
}

// Delete material across local IndexedDB, Cloud Firestore, and Firebase Storage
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

  // 2. Remove from Firestore (main doc + chunks subcollection) and Firebase Storage
  const currentUser = await getCurrentAuthUser();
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

    // 3. Clean up Firebase Storage files for this material
    try {
      const materialFolderRef = storageRef(storage, `materials/${currentUser.uid}/${id}`);
      const fileList = await listAll(materialFolderRef);
      await Promise.all(fileList.items.map(itemRef => deleteObject(itemRef).catch(() => {})));
    } catch (storageErr) {
      console.warn('Storage cleanup note on delete:', storageErr);
    }
  }
}
