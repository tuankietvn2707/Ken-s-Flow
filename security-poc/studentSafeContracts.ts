/**
 * Contract dữ liệu an toàn cho Học viên (Student-Safe Contracts)
 * Giải quyết hạn chế: Firestore Security Rules không che field trong document đã đọc được.
 * 
 * TUYỆT ĐỐI KHÔNG TRẢ các trường riêng tư sau cho client học viên:
 * - Student Profile: fee, feeCycle, notes (ghi chú bí mật của gia sư), portalTokenHash, tokenExpiresAt, bankInfo.
 * - Class Session: fee, isPaid, teacherPrivateNotes.
 */

export interface StudentSafeProfile {
  id: string;
  name: string;
  status: 'active' | 'archived';
  avatar?: string;
  selectedMascot?: string;
  activeAccessory?: string;
  unlockedAccessories?: string[];
  gems?: number;
  // Metadata phiên làm việc an toàn
  sessionVersion: number;
}

export interface StudentSafeClassSession {
  id: string;
  studentId: string;
  date: string;
  topic: string;
  duration?: number;
  homework?: string;
  homeworkFile?: {
    name: string;
    type: string;
    size: number;
    chunkCount: number;
    totalSize?: number;
  } | null;
  homeworkQuiz?: {
    title: string;
    description?: string;
    questions: Array<{
      id: string;
      question: string;
      options: string[];
      // ĐIỂM QUAN TRỌNG: correctOption KHÔNG ĐƯỢC CÓ TRONG ĐỀ GỬI CHO HỌC VIÊN
    }>;
  } | null;
  homeworkDownloaded?: boolean;
  homeworkDownloadedAt?: string;
  studentSubmission?: {
    text?: string;
    submittedAt?: string;
    isDraft?: boolean;
    revision?: number;
    file?: {
      name: string;
      type: string;
      size: number;
      chunkCount: number;
    };
  } | null;
  studentQuizSubmission?: {
    score?: string; // Chỉ đọc sau khi nộp
    submittedAt?: string;
    isDraft?: boolean;
    answers?: Record<string, number>;
  } | null;
  teacherFeedback?: {
    comment?: string;
    grade?: string;
    reviewedAt?: string;
  } | null;
}

/**
 * Filter chuyển đổi hồ sơ học viên thành safe-profile
 */
export function toStudentSafeProfile(rawDoc: Record<string, any>): StudentSafeProfile {
  return {
    id: String(rawDoc.id || ''),
    name: String(rawDoc.name || 'Học viên'),
    status: rawDoc.status === 'archived' ? 'archived' : 'active',
    avatar: rawDoc.avatar,
    selectedMascot: rawDoc.selectedMascot,
    activeAccessory: rawDoc.activeAccessory,
    unlockedAccessories: Array.isArray(rawDoc.unlockedAccessories) ? rawDoc.unlockedAccessories : [],
    gems: typeof rawDoc.gems === 'number' ? rawDoc.gems : 0,
    sessionVersion: typeof rawDoc.sessionVersion === 'number' ? rawDoc.sessionVersion : 1,
  };
}

/**
 * Filter an toàn cho buổi học (loại bỏ fee, isPaid, đáp án trắc nghiệm)
 */
export function toStudentSafeClassSession(rawDoc: Record<string, any>): StudentSafeClassSession {
  let safeQuiz = null;
  if (rawDoc.homeworkQuiz && Array.isArray(rawDoc.homeworkQuiz.questions)) {
    safeQuiz = {
      title: String(rawDoc.homeworkQuiz.title || 'Bài tập trắc nghiệm'),
      description: rawDoc.homeworkQuiz.description,
      questions: rawDoc.homeworkQuiz.questions.map((q: any) => ({
        id: String(q.id || ''),
        question: String(q.question || ''),
        options: Array.isArray(q.options) ? q.options.map(String) : [],
        // Không truyền q.correctOption cho học viên
      })),
    };
  }

  return {
    id: String(rawDoc.id || ''),
    studentId: String(rawDoc.studentId || ''),
    date: String(rawDoc.date || ''),
    topic: String(rawDoc.topic || ''),
    duration: rawDoc.duration,
    homework: rawDoc.homework,
    homeworkFile: rawDoc.homeworkFile,
    homeworkQuiz: safeQuiz,
    homeworkDownloaded: !!rawDoc.homeworkDownloaded,
    homeworkDownloadedAt: rawDoc.homeworkDownloadedAt,
    studentSubmission: rawDoc.studentSubmission,
    studentQuizSubmission: rawDoc.studentQuizSubmission,
    teacherFeedback: rawDoc.teacherFeedback,
  };
}
