import { createMockDatabase } from './mockAuthData.js';
import { IBackendDataProvider } from './studentSafeApiController.js';

export function createRichMockBackendData(): {
  dataProvider: IBackendDataProvider;
  rawDatabase: Record<string, any>;
  validStudentAToken: string;
} {
  const { store, validToken } = createMockDatabase();

  const classA1 = {
    id: 'class_001',
    studentId: 'student_001',
    date: '2026-10-15',
    topic: 'Unit 5 Review & Vocabulary',
    duration: 90,
    fee: 250000, // DỮ LIỆU RIÊNG TƯ GIA SƯ
    isPaid: false, // DỮ LIỆU RIÊNG TƯ GIA SƯ
    paymentBatchId: 'batch_oct_2026_01', // DỮ LIỆU RIÊNG TƯ GIA SƯ
    teacherPrivateNotes: 'Học viên A chưa đóng học phí tháng trước', // BÍ MẬT GIA SƯ
    homework: 'Do exercises 1-5 on page 42',
    homeworkDownloaded: true,
    homeworkDownloadedAt: '2026-10-15T08:00:00Z',
    homeworkFile: {
      name: 'unit_5_exercises.pdf',
      type: 'application/pdf',
      size: 1048576,
      chunkCount: 2,
      secretAuditId: 'audit_do_not_leak', // Trường bí mật ngoài allowlist
    },
    homeworkQuiz: {
      title: 'Kiểm tra trắc nghiệm Từ vựng Unit 5',
      description: 'Làm bài trong 15 phút',
      questions: [
        {
          id: 'q1',
          question: 'What is the synonym of "commence"?',
          options: ['Begin', 'Stop', 'Delay', 'Cancel'],
          correctOption: 0, // ĐÁP ÁN BÍ MẬT - TUYỆT ĐỐI KHÔNG LỘ CHO HỌC VIÊN
          teacherExplanation: 'Commence means begin', // LỜI GIẢI NỘI BỘ
        },
      ],
    },
    studentSubmission: {
      text: 'Em nộp bài tập trang 42 ạ',
      submittedAt: '2026-10-15T10:00:00Z',
      isDraft: false,
      revision: 1,
      internalTeacherTag: 'graded_auto', // Trường bí mật
    },
    studentQuizSubmission: {
      submittedAt: '2026-10-15T10:15:00Z',
      isDraft: false,
      answers: { q1: 0 },
      score: '10/10',
    },
    teacherFeedback: {
      comment: 'Em làm bài rất cẩn thận, phát huy nhé!',
      grade: 'A',
      reviewedAt: '2026-10-15T14:00:00Z',
      teacherPrivateGradeNote: 'Cho điểm khuyến khích', // BÍ MẬT
    },
    unreleasedFutureField: 'future_secret_value', // TRƯỜNG MỚI NGOÀI ALLOWLIST
  };

  const classB1 = {
    id: 'class_002',
    studentId: 'student_002',
    date: '2026-10-16',
    topic: 'Unit 6 Advanced Grammar',
    duration: 90,
    fee: 300000,
    isPaid: true,
    homework: 'Bài tập của học viên B',
    homeworkDownloaded: false,
  };

  const rawClasses: Record<string, Record<string, any>> = {
    tutor_001: {
      class_001: classA1,
      class_002: classB1,
    },
  };

  const dataProvider: IBackendDataProvider = {
    async getStudent(tutorId: string, studentId: string) {
      return store[tutorId]?.[studentId] || null;
    },
    async getClasses(tutorId: string, studentId: string) {
      const tutorClasses = rawClasses[tutorId] || {};
      return Object.values(tutorClasses).filter(c => c.studentId === studentId);
    },
    async getClassById(tutorId: string, classId: string) {
      return rawClasses[tutorId]?.[classId] || null;
    },
  };

  return {
    dataProvider,
    rawDatabase: { store, rawClasses },
    validStudentAToken: validToken,
  };
}
