import { TeachingMaterial, FlipbookPage, MaterialMediaItem } from '../../types';
import { PRESET_TEACHING_MATERIALS } from './MaterialPresets';
import { db, auth, storage } from '../../firebase';
import { collection, doc, getDocs, getDoc, setDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { ref as storageRef, uploadBytes, uploadString, getDownloadURL, deleteObject, listAll } from 'firebase/storage';

const DB_NAME = 'tutorflow_materials_db';
const STORE_NAME = 'teaching_materials';
const DB_VERSION = 1;
const DELETED_MATERIALS_KEY = 'tutorflow_deleted_material_ids';

// Chunk size for fallback base64 storage if offline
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
 * Helper to prevent async storage operations from hanging indefinitely
 */
function withTimeout<T>(promise: Promise<T>, timeoutMs: number, fallbackValue: T): Promise<T> {
  let timeoutId: any;
  const timeoutPromise = new Promise<T>((resolve) => {
    timeoutId = setTimeout(() => {
      console.warn(`Storage upload operation timed out after ${timeoutMs}ms, using fallback.`);
      resolve(fallbackValue);
    }, timeoutMs);
  });

  return Promise.race([
    promise.then(res => {
      clearTimeout(timeoutId);
      return res;
    }).catch(err => {
      clearTimeout(timeoutId);
      console.warn('Storage operation failed with error:', err);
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
      // 1. If we have a direct Blob (fastest and lowest memory)
      if (page.blob) {
        await uploadBytes(fileRef, page.blob, { contentType: 'image/jpeg' });
        return await getDownloadURL(fileRef);
      }

      // 2. If we have base64 Data URL (e.g. data:image/jpeg;base64,...)
      if (page.imageUrl && page.imageUrl.startsWith('data:')) {
        await uploadString(fileRef, page.imageUrl, 'data_url', { contentType: 'image/jpeg' });
        return await getDownloadURL(fileRef);
      }

      return page.imageUrl || '';
    })(),
    15000, // 15s timeout per page image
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
    30000, // 30s timeout for media
    media.url || ''
  );
}

/**
 * Upload Raw PDF Data to Firebase Storage CDN
 */
async function uploadPdfToStorage(
  userId: string,
  materialId: string,
  pdfData: string | Blob,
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
      const isPdfBlob = pdfData && typeof pdfData === 'object' && 'size' in pdfData;
      if (pdfData instanceof Blob || pdfData instanceof File || isPdfBlob) {
        await uploadBytes(fileRef, pdfData as Blob, { contentType: 'application/pdf' });
        return await getDownloadURL(fileRef);
      }

      if (typeof pdfData === 'string' && pdfData.startsWith('data:application/pdf;base64,')) {
        await uploadString(fileRef, pdfData, 'data_url', { contentType: 'application/pdf' });
        return await getDownloadURL(fileRef);
      }
      
      return (typeof pdfData === 'string' ? pdfData : '');
    })(),
    45000, // 45s timeout for full raw PDF file
    typeof pdfData === 'string' ? pdfData : ''
  );
}

/**
 * Ensure full high-res page images are hydrated for a material across all devices / Vercel.
 * 1. If pages already have valid HTTP Storage CDN URLs, it returns immediately (zero latency).
 * 2. If local IndexedDB has hydrated images, uses them.
 * 3. Backward compatibility: if pages are missing in main doc, queries legacy chunks subcollection.
 *    Once loaded from legacy chunks, triggers auto-migration to Storage in the background!
 */
export async function ensureMaterialPagesLoaded(material: TeachingMaterial): Promise<TeachingMaterial> {
  if (!material || !material.pages || material.pages.length === 0) return material;

  // 1. If every page with images already has an HTTP URL, it's 100% hydrated!
  const hasValidHttpUrls = material.pages.some(p => p.imageUrl && p.imageUrl.startsWith('http'));
  const missingImages = material.pages.some(p => !p.imageUrl || p.imageUrl.length < 5);

  // If already has URLs and not missing images, return directly
  if (hasValidHttpUrls && !missingImages) {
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

  // 3. Fallback: Query legacy Firestore chunks subcollection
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

        // Cache into IndexedDB
        try {
          const idb = await openDB();
          const tx = idb.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(updatedMaterial);
        } catch (err) {
          console.warn('IDB cache note:', err);
        }

        // 🌟 Seamless Background Auto-Migration: Upload legacy base64 images to Firebase Storage & clean chunks!
        setTimeout(() => {
          saveTeachingMaterial(updatedMaterial).catch(migErr => {
            console.warn('Background material migration note:', migErr);
          });
        }, 500);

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

          const coverImage = (finalPages[0]?.imageUrl && finalPages[0].imageUrl.length > 50) 
            ? finalPages[0].imageUrl 
            : (data.coverImage || existing?.coverImage || '');

          const mediaFiles = (data.mediaFiles && data.mediaFiles.length > 0)
            ? data.mediaFiles
            : (existing?.mediaFiles || []);

          map.set(data.id, {
            ...(existing || {}),
            ...data,
            coverImage,
            pages: finalPages,
            mediaFiles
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

// Save or Update material with Firebase Storage CDN + Firestore + Local IndexedDB
export async function saveTeachingMaterial(
  material: TeachingMaterial,
  onProgress?: (statusText: string) => void
): Promise<void> {
  // If previously deleted, unmark it so it's active again
  unmarkMaterialAsDeleted(material.id);

  let cleanMaterial: TeachingMaterial = { ...material };
  const currentUser = auth.currentUser;

  // 1. Upload base64/blob page images to Firebase Storage in parallel (concurrency limit: 5)
  if (currentUser && cleanMaterial.pages && cleanMaterial.pages.length > 0) {
    const pagesNeedingUpload = cleanMaterial.pages.some(
      p => (p.blob || (p.imageUrl && !p.imageUrl.startsWith('http') && p.imageUrl.length > 50))
    );

    if (pagesNeedingUpload) {
      try {
        const totalPages = cleanMaterial.pages.length;
        let uploadedCount = 0;
        onProgress?.(`Đang đồng bộ ${totalPages} trang sách lên đám mây (0/${totalPages})...`);

        const uploadedPages = await mapConcurrent(
          cleanMaterial.pages,
          5, // 5 concurrent uploads
          async (page) => {
            try {
              if (page.blob || (page.imageUrl && !page.imageUrl.startsWith('http') && page.imageUrl.length > 50)) {
                const downloadUrl = await uploadPageImageToStorage(currentUser.uid, cleanMaterial.id, page);
                uploadedCount++;
                onProgress?.(`Đang đồng bộ trang sách lên đám mây (${uploadedCount}/${totalPages})...`);
                return {
                  ...page,
                  imageUrl: downloadUrl,
                  blob: undefined, // Free memory
                  isTemporaryPreview: undefined
                };
              }
              uploadedCount++;
              return { ...page, blob: undefined, isTemporaryPreview: undefined };
            } catch (pageUploadErr) {
              console.warn(`Storage upload note for page ${page.pageNumber}:`, pageUploadErr);
              uploadedCount++;
              return page;
            }
          }
        );

        cleanMaterial = {
          ...cleanMaterial,
          coverImage: uploadedPages[0]?.imageUrl || cleanMaterial.coverImage || '',
          pages: uploadedPages
        };
      } catch (uploadErr) {
        console.warn('Storage batch upload note, using safe fallback:', uploadErr);
      }
    }
  }

  // 1b. Upload media files (Audio/Video) to Firebase Storage if needed
  if (currentUser && cleanMaterial.mediaFiles && cleanMaterial.mediaFiles.length > 0) {
    const mediaNeedingUpload = cleanMaterial.mediaFiles.some(
      m => (m.blob || (m.fileData && !m.url && m.fileData.startsWith('data:')))
    );

    if (mediaNeedingUpload) {
      onProgress?.('Đang tải tệp âm thanh/video bài giảng lên đám mây...');
      try {
        const uploadedMedia = await Promise.all(
          cleanMaterial.mediaFiles.map(async (item) => {
            try {
              if (item.blob || (item.fileData && !item.url && item.fileData.startsWith('data:'))) {
                const downloadUrl = await uploadMediaItemToStorage(currentUser.uid, cleanMaterial.id, item);
                return {
                  ...item,
                  url: downloadUrl,
                  blob: undefined
                };
              }
              return { ...item, blob: undefined };
            } catch (err) {
              console.warn(`Media upload note for ${item.title}:`, err);
              return item;
            }
          })
        );
        cleanMaterial.mediaFiles = uploadedMedia;
      } catch (mediaErr) {
        console.warn('Batch media upload note:', mediaErr);
      }
    }
  }

  // 1c. Upload raw PDF Data to Firebase Storage if needed
  const isPdfBlob = cleanMaterial.pdfData && typeof cleanMaterial.pdfData === 'object' && 'size' in cleanMaterial.pdfData;
  if (currentUser && cleanMaterial.pdfData && (cleanMaterial.pdfData instanceof Blob || isPdfBlob || (typeof cleanMaterial.pdfData === 'string' && cleanMaterial.pdfData.startsWith('data:application/pdf')))) {
    onProgress?.('Đang tải tệp PDF gốc lên hệ thống lưu trữ...');
    try {
      const pdfDownloadUrl = await uploadPdfToStorage(
        currentUser.uid, 
        cleanMaterial.id, 
        cleanMaterial.pdfData,
        cleanMaterial.originalFileName
      );
      cleanMaterial.pdfData = pdfDownloadUrl;
    } catch (pdfErr) {
      console.warn('PDF Storage upload note:', pdfErr);
    }
  }

  // Ensure pdfData is clean (string URL or undefined if it was a raw File/Blob that failed upload)
  const sanitizedPdfData = (typeof cleanMaterial.pdfData === 'string' && cleanMaterial.pdfData.length > 0)
    ? cleanMaterial.pdfData
    : undefined;

  const coverImage = cleanMaterial.coverImage || cleanMaterial.pages[0]?.imageUrl || '';
  cleanMaterial = {
    ...cleanMaterial,
    pdfData: sanitizedPdfData,
    coverImage
  };

  onProgress?.('Đang lưu thông tin sách vào bộ nhớ...');

  // 2. Save complete material to local IndexedDB (fast, persistent & offline-ready)
  try {
    const idb = await openDB();
    const tx = idb.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const idbPayload = {
      ...cleanMaterial,
      pdfData: sanitizedPdfData,
      pages: (cleanMaterial.pages || []).map(p => ({
        ...p,
        blob: undefined
      })),
      mediaFiles: (cleanMaterial.mediaFiles || []).map(m => ({
        ...m,
        blob: undefined
      }))
    };
    store.put(idbPayload);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    console.warn('IndexedDB save note:', e);
  }

  // 3. Save to Firestore for multi-device sync
  if (currentUser) {
    onProgress?.('Đang đồng bộ dữ liệu với máy chủ đám mây...');
    try {
      const docRef = doc(db, `users/${currentUser.uid}/materials`, cleanMaterial.id);

      const hasBase64Remaining = (cleanMaterial.pages || []).some(
        p => p.imageUrl && !p.imageUrl.startsWith('http') && p.imageUrl.length > 100
      );

      const safePdfUrl = (typeof cleanMaterial.pdfData === 'string' && cleanMaterial.pdfData.startsWith('http'))
        ? cleanMaterial.pdfData
        : undefined;

      // Main doc stores complete metadata, media files, and pages with CDN URLs
      const safeFirestoreData = {
        ...cleanMaterial,
        pdfData: safePdfUrl,
        pages: (cleanMaterial.pages || []).map(p => ({
          pageNumber: p.pageNumber,
          title: p.title || '',
          textContent: p.textContent || '',
          summary: p.summary || '',
          notes: p.notes || '',
          width: p.width || 800,
          height: p.height || 1130,
          aspectRatio: p.aspectRatio || 0.707,
          imageUrl: p.imageUrl && p.imageUrl.startsWith('http') ? p.imageUrl : '', // Direct CDN URL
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
        }))
      };

      await setDoc(docRef, safeFirestoreData, { merge: true });

      // Clean up legacy chunks subcollection if all pages are successfully on Storage
      const chunksColRef = collection(db, `users/${currentUser.uid}/materials/${cleanMaterial.id}/chunks`);
      const existingChunksSnap = await getDocs(chunksColRef);

      if (!hasBase64Remaining) {
        if (!existingChunksSnap.empty) {
          const cleanupBatch = writeBatch(db);
          existingChunksSnap.docs.forEach(cDoc => cleanupBatch.delete(cDoc.ref));
          await cleanupBatch.commit();
        }
      } else {
        // Fallback for any remaining un-uploaded base64 pages
        if (!existingChunksSnap.empty) {
          const cleanupBatch = writeBatch(db);
          existingChunksSnap.docs.forEach(cDoc => cleanupBatch.delete(cDoc.ref));
          await cleanupBatch.commit();
        }

        const base64Pages = cleanMaterial.pages.filter(p => p.imageUrl && !p.imageUrl.startsWith('http') && p.imageUrl.length > 50);
        if (base64Pages.length > 0) {
          const totalChunks = Math.ceil(base64Pages.length / PAGES_PER_CHUNK);
          for (let c = 0; c < totalChunks; c++) {
            const chunkPages = base64Pages.slice(c * PAGES_PER_CHUNK, (c + 1) * PAGES_PER_CHUNK);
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

/**
 * Ultra-fast, lightweight position saver when turning pages.
 * Only updates lastReadPage in IDB & Firestore (merge: true).
 * NEVER touches pages, chunks, or Firebase Storage!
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
  const currentUser = auth.currentUser;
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
 * Updates only changed metadata without heavy page scans or chunks deletion.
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
  const currentUser = auth.currentUser;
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

