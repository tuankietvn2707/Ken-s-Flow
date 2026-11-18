import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocFromCache,
  getDocs,
  getDocsFromCache,
  writeBatch,
} from 'firebase/firestore';
import { toast } from 'sonner';
import { db } from '../firebase';

export const createStudentNotification = async (
  tutorId: string,
  studentId: string,
  title: string,
  message: string,
  type: 'payment' | 'homework' | 'grade',
  classId?: string
) => {
  try {
    const notificationsRef = collection(db, `users/${tutorId}/students/${studentId}/notifications`);
    await addDoc(notificationsRef, {
      title,
      message,
      type,
      timestamp: new Date().toISOString(),
      read: false,
      ...(classId ? { classId } : {}),
    });
  } catch (err) {
    console.error('Error creating student notification:', err);
  }
};

export const clearClassSubcollectionChunks = async (
  tutorId: string,
  classId: string,
  subcollection: 'chunks' | 'quizChunks' | 'studentChunks'
) => {
  try {
    const chunksRef = collection(db, `users/${tutorId}/classes/${classId}/${subcollection}`);
    const snapshot = await getDocs(chunksRef);
    if (!snapshot.empty) {
      const batch = writeBatch(db);
      snapshot.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  } catch (e) {
    console.warn(`Could not clear ${subcollection}:`, e);
  }
};

export const uploadChunkedHomeworkFile = async (
  tutorId: string,
  classId: string,
  dataStr: string,
  clearExisting: boolean,
  onUploadProgress?: (progress: number) => void
): Promise<string> => {
  const chunkSize = 800000;
  const totalChunks = Math.ceil(dataStr.length / chunkSize);

  const toastId = toast.loading(`Bắt đầu xử lý tải lên... (0/${totalChunks} phần)`);

  if (clearExisting) {
    await clearClassSubcollectionChunks(tutorId, classId, 'chunks');
  }

  const tasks: { index: number; data: string }[] = [];
  for (let i = 0; i < totalChunks; i++) {
    tasks.push({ index: i, data: dataStr.slice(i * chunkSize, (i + 1) * chunkSize) });
  }

  const CHUNKS_PER_BATCH = 1;
  for (let i = 0; i < tasks.length; i += CHUNKS_PER_BATCH) {
    const batchTasks = tasks.slice(i, i + CHUNKS_PER_BATCH);
    const batch = writeBatch(db);

    batchTasks.forEach((task) => {
      const docRef = doc(db, `users/${tutorId}/classes/${classId}/chunks`, `chunk_${task.index}`);
      batch.set(docRef, {
        chunkIndex: task.index,
        data: task.data,
      });
    });

    await batch.commit();

    const processedChunks = Math.min(tasks.length, i + batchTasks.length);
    const progress = Math.min(100, Math.round((processedChunks / totalChunks) * 100));
    toast.loading(`Đang tải lên... ${progress}% (${processedChunks}/${totalChunks} phần)`, {
      id: toastId,
    });
    if (onUploadProgress) {
      onUploadProgress(progress);
    }
    if (i + CHUNKS_PER_BATCH < tasks.length) {
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  }

  if (toastId) toast.dismiss(toastId);
  return 'chunked';
};

export const uploadChunkedQuiz = async (
  tutorId: string,
  classId: string,
  quiz: any[]
): Promise<any[]> => {
  const quizStr = JSON.stringify(quiz);
  if (quizStr.length <= 800000) {
    await clearClassSubcollectionChunks(tutorId, classId, 'quizChunks');
    return quiz;
  }

  const chunkSize = 800000;
  const totalChunks = Math.ceil(quizStr.length / chunkSize);
  const toastId = toast.loading(`Đang tải lên quiz trực tuyến... (0/${totalChunks} phần)`);

  await clearClassSubcollectionChunks(tutorId, classId, 'quizChunks');

  const tasks: { index: number; data: string }[] = [];
  for (let i = 0; i < totalChunks; i++) {
    tasks.push({ index: i, data: quizStr.slice(i * chunkSize, (i + 1) * chunkSize) });
  }

  for (let i = 0; i < tasks.length; i++) {
    const batch = writeBatch(db);
    const docRef = doc(
      db,
      `users/${tutorId}/classes/${classId}/quizChunks`,
      `chunk_${tasks[i].index}`
    );
    batch.set(docRef, { chunkIndex: tasks[i].index, data: tasks[i].data });
    await batch.commit();
    const progress = Math.min(100, Math.round(((i + 1) / totalChunks) * 100));
    toast.loading(`Đang tải lên quiz... ${progress}% (${i + 1}/${totalChunks} phần)`, {
      id: toastId,
    });
  }
  toast.dismiss(toastId);

  return [{ id: 'chunked_quiz', type: 'chunked', originalLength: quiz.length }];
};

export const fetchWithTimeout = <T,>(promise: Promise<T>, ms = 12000): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Network query timeout')), ms)),
  ]);
};

export const safeGetDocs = async (queryRef: any) => {
  try {
    return await fetchWithTimeout(getDocs(queryRef), 12000);
  } catch (err: any) {
    try {
      const cacheSnap = await getDocsFromCache(queryRef);
      if (cacheSnap && !cacheSnap.empty) return cacheSnap;
    } catch {}
    console.warn(
      'Could not get docs from network or cache, falling back to empty snapshot with error flag:',
      err?.message
    );
    return { docs: [], empty: true, size: 0, _isFallbackError: true } as any;
  }
};

export const safeGetDoc = async (docRef: any) => {
  try {
    return await fetchWithTimeout(getDoc(docRef), 12000);
  } catch (err: any) {
    try {
      const cacheSnap = await getDocFromCache(docRef);
      if (cacheSnap && cacheSnap.exists()) return cacheSnap;
    } catch {}
    console.warn(
      'Could not get doc from network or cache, falling back to empty doc with error flag:',
      err?.message
    );
    return { exists: () => false, data: () => undefined, _isFallbackError: true } as any;
  }
};
