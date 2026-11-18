import { doc, collection, addDoc, updateDoc, getDocs, writeBatch } from 'firebase/firestore';
import { db } from '../../firebase';
import { ClassSession } from '../../types';
import { downloadBase64File } from '../../lib/utils';
import { toast } from 'sonner';
import { sanitizeForFirestore } from './StudentPortalUtils';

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
      const chunksRef = collection(db, `users/${tutorId}/classes/${cls.id}/chunks`);
      const snapshot = await getDocs(chunksRef);
      clearInterval(interval);

      onProgress(98);
      toast.loading(`Đang xử lý tệp: 98%`, { id: toastId });

      const sortedChunks = snapshot.docs.map((d) => d.data());
      sortedChunks.sort((a, b) => a.chunkIndex - b.chunkIndex);

      const fullBase64 = sortedChunks.map((c) => c.data).join('');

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

export async function uploadStudentChunkedAnswerFile(
  tutorId: string,
  clsId: string,
  answerFile: { name: string; type: string; size: number; data: string } | null,
  onProgress: (progress: number | null) => void
) {
  let toastId: any = null;
  let savedFile: any = answerFile;

  if (answerFile) {
    if (answerFile.data && answerFile.data.startsWith('data:')) {
      const dataStr = answerFile.data;
      const chunkSize = 800000;
      const totalChunks = Math.ceil(dataStr.length / chunkSize);

      toastId = toast.loading(`Bắt đầu xử lý tải lên... (0/${totalChunks} phần)`);
      onProgress(0);

      try {
        const chunksRef = collection(db, `users/${tutorId}/classes/${clsId}/studentChunks`);
        const snapshot = await getDocs(chunksRef);
        if (!snapshot.empty) {
          const batch = writeBatch(db);
          snapshot.docs.forEach((d) => batch.delete(d.ref));
          await batch.commit();
        }
      } catch (e) {
        console.warn('Could not clear previous student chunks:', e);
      }

      const CHUNKS_PER_BATCH = 1;
      const tasks = [];
      for (let i = 0; i < totalChunks; i++) {
        tasks.push({ index: i, data: dataStr.slice(i * chunkSize, (i + 1) * chunkSize) });
      }

      for (let i = 0; i < tasks.length; i += CHUNKS_PER_BATCH) {
        const batchTasks = tasks.slice(i, i + CHUNKS_PER_BATCH);
        const batch = writeBatch(db);

        batchTasks.forEach((task) => {
          const docRef = doc(db, `users/${tutorId}/classes/${clsId}/studentChunks`, `chunk_${task.index}`);
          batch.set(docRef, {
            chunkIndex: task.index,
            data: task.data,
          });
        });

        await batch.commit();

        const processedChunks = Math.min(tasks.length, i + batchTasks.length);
        const progress = Math.min(100, Math.round((processedChunks / totalChunks) * 100));
        toast.loading(`Đang tải lên... ${progress}% (${processedChunks}/${totalChunks} phần)`, { id: toastId });
        if (i + CHUNKS_PER_BATCH < tasks.length) {
          await new Promise((resolve) => setTimeout(resolve, 150));
        }
        onProgress(progress);
      }

      savedFile = { ...answerFile, data: 'chunked' };
    }
  } else {
    try {
      const chunksRef = collection(db, `users/${tutorId}/classes/${clsId}/studentChunks`);
      const snapshot = await getDocs(chunksRef);
      if (!snapshot.empty) {
        const batch = writeBatch(db);
        snapshot.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    } catch {}
  }

  return { savedFile, toastId };
}

export function gradeStudentQuizSubmission(
  cls: ClassSession,
  quizAnswers: Record<string, number | string>
) {
  const safeAnswers = Object.fromEntries(
    Object.entries(quizAnswers).filter(([_, v]) => v !== undefined)
  );

  let correctCount = 0;
  let gradableCount = 0;
  let hasEssay = false;
  const normalize = (str: string) =>
    str
      .toLowerCase()
      .replace(/[.,/#!$%^&*;:{}=\-_~()?]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  (cls.homeworkQuiz || []).forEach((q) => {
    const qType = q.type || 'multiple-choice';
    if (qType === 'multiple-choice') {
      gradableCount++;
      if (quizAnswers[q.id] === q.correctOptionIndex) {
        correctCount++;
      }
    } else if (qType === 'fill-blank' || qType === 'ordering' || qType === 'listen-fill') {
      gradableCount++;
      const studentAns = String(quizAnswers[q.id] || '').trim();
      const correctAns = String(q.correctText || '').trim();
      if (normalize(studentAns) === normalize(correctAns)) {
        correctCount++;
      }
    } else if (qType === 'cloze') {
      const val = quizAnswers[q.id];
      try {
        const obj = JSON.parse(String(val || '{}'));
        const answers = q.clozeAnswers || [];
        answers.forEach((correctAns, idx) => {
          gradableCount++;
          const studentWord = String(obj[idx] || '').trim();
          const correctWord = String(correctAns || '').trim();
          if (normalize(studentWord) === normalize(correctWord)) {
            correctCount++;
          }
        });
      } catch {
        gradableCount += (q.clozeAnswers || []).length;
      }
    } else if (qType === 'essay') {
      hasEssay = true;
    }
  });

  let scoreStr = '';
  let commentStr = '';

  if (gradableCount > 0) {
    scoreStr = `${correctCount}/${gradableCount}`;
    commentStr = hasEssay
      ? `Hệ thống tự động chấm: Đúng ${correctCount}/${gradableCount} câu (trắc nghiệm & điền từ). Phần tự luận đang chờ giáo viên chấm.`
      : `Hệ thống tự động chấm: Đúng ${correctCount}/${gradableCount} câu.`;
  } else {
    scoreStr = 'Đã nộp tự luận';
    commentStr = 'Bài làm tự luận đã được ghi nhận và đang chờ giáo viên đánh giá.';
  }

  const quizSubmission = {
    answers: safeAnswers,
    submittedAt: new Date().toISOString(),
    score: scoreStr,
    isDraft: false,
  };

  const autoFeedback = {
    comment: commentStr,
    grade: scoreStr,
    feedbackAt: new Date().toISOString(),
    isAutoGraded: true,
  };

  return { quizSubmission, autoFeedback };
}

export async function saveAutoDraftSubmission(
  tutorId: string,
  cls: ClassSession,
  currentText: string,
  currentQuizAnswers: Record<string, number | string>,
  answerFile: { name: string; type: string; size: number; data: string } | null,
  answerAudio: { name: string; size: number; data: string } | null
) {
  const classRef = doc(db, `users/${tutorId}/classes`, cls.id);

  if (cls.homeworkQuiz && cls.homeworkQuiz.length > 0) {
    const quizSubmission = {
      answers: currentQuizAnswers,
      submittedAt: new Date().toISOString(),
      score: 'Bản nháp',
      isDraft: true,
    };
    await updateDoc(classRef, sanitizeForFirestore({ studentQuizSubmission: quizSubmission }));
    return { type: 'quiz' as const, quizSubmission };
  } else {
    const submission = {
      text: currentText.trim(),
      submittedAt: new Date().toISOString(),
      isDraft: true,
      file: answerFile,
      audio: answerAudio,
    };
    await updateDoc(classRef, sanitizeForFirestore({ studentSubmission: submission }));
    return { type: 'file' as const, submission };
  }
}
