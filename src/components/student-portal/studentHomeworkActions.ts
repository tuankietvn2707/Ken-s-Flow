import { readParts } from '../../lib/homeworkStorage';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { ClassSession } from '../../types';
import { downloadBase64File } from '../../lib/utils';
import { toast } from 'sonner';

export async function downloadStudentHomeworkFile(
  tutorId: string,
  cls: ClassSession,
  onProgress: (progress: number | null) => void,
  onDownloadingId: (id: string | null) => void
) {
  if (!cls.homeworkFile) return;

  onDownloadingId(cls.id);
  onProgress(0);

  if (cls.homeworkFile.data === 'chunked') {
    const toastId = toast.loading('Đang chuẩn bị tải tệp về: 0%');
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.floor(Math.random() * 15) + 5;
      if (progress > 95) progress = 95;
      onProgress(progress);
      toast.loading(`Đang tải tệp về: ${progress}%`, { id: toastId });
    }, 150);

    try {
      const fullBase64 = await readParts(db,tutorId,cls.id,'chunks',cls.homeworkFile);
      clearInterval(interval);
      onProgress(100);
      downloadBase64File(fullBase64, cls.homeworkFile.name);

      toast.dismiss(toastId);
      toast.success('Tải tệp xuống thành công!');
    } catch (error) {
      clearInterval(interval);
      console.error('Error downloading chunked file:', error);
      toast.dismiss(toastId);
      toast.error('Lỗi khi tải tệp. Vui lòng thử lại.');
    } finally {
      clearInterval(interval);
      setTimeout(() => {
        onDownloadingId(null);
        onProgress(0);
      }, 500);
    }
  } else {
    const toastId = toast.loading('Đang chuẩn bị tải tệp về...');
    try {
      downloadBase64File(cls.homeworkFile.data, cls.homeworkFile.name);
      toast.dismiss(toastId);
      toast.success('Tải tệp xuống thành công!');
    } catch (error) {
      console.error('Error doing direct download:', error);
      toast.dismiss(toastId);
      toast.error('Lỗi khi tải tệp.');
    } finally {
      onDownloadingId(null);
      onProgress(0);
    }
  }
}

export async function createStudentTutorNotification(
  tutorId: string,
  studentId: string,
  studentName: string,
  cls: ClassSession,
  type: 'homework_submit' | 'homework_draft',
  hasFile?: boolean
) {
  try {
    const notificationData = {
      studentId,
      studentName: studentName || 'Học sinh',
      type,
      message: `${studentName || 'Học sinh'} đã ${
        type === 'homework_submit' ? 'nộp bài tập' : 'lưu nháp bài tập'
      } cho chủ đề: ${cls.topic || 'Chưa rõ'}.`,
      timestamp: new Date().toISOString(),
      status: 'pending',
      read: false,
      classId: cls.id,
      topic: cls.topic,
      hasFile: !!hasFile,
    };
    const notificationsRef = collection(db, `users/${tutorId}/notifications`);
    await addDoc(notificationsRef, notificationData);
  } catch (err) {
    console.error('Error creating tutor notification:', err);
  }
}
