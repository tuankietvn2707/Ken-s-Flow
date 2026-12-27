import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocFromCache,
  getDocs,
  getDocsFromCache,
  updateDoc,
} from 'firebase/firestore';

import { auth, db } from '../firebase';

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

export async function setHomeworkArchive(id: string, archived: boolean) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Cần đăng nhập để cập nhật bài tập.');
  await updateDoc(doc(db,'users',uid,'classes',id),{
    isHomeworkArchived: archived,
    isHomeworkActive: !archived,
  });
}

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
