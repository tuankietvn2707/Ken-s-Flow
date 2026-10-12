/**
 * Contract dữ liệu an toàn cho Học viên (Student-Safe Contracts)
 * Áp dụng nguyên tắc EXPLICIT ALLOWLIST PROJECTION:
 * Không bao giờ clone nguyên object rồi delete. Từng trường và từng nested object
 * đều được trích xuất theo allowlist tường minh.
 */

export interface StudentSafeProfile {
  id: string;
  name: string;
  status: 'active' | 'archived';
  avatar?: string;
  selectedMascot?: string;
  activeAccessory?: string;
  unlockedAccessories: string[];
  gems: number;
  xp?: number;
}

export interface StudentSafeQuestion {
  id: string;
  question: string;
  options: string[];
  // TUYỆT ĐỐI KHÔNG CÓ correctOption KHI HỌC VIÊN CHƯA NỘP HOẶC GIÁO VIÊN CHƯA CÔNG BỐ
}

export interface StudentSafeQuiz {
  title: string;
  description?: string;
  questions: StudentSafeQuestion[];
}

export interface StudentSafeFileMetadata {
  name: string;
  type: string;
  size: number;
  chunkCount: number;
  totalSize?: number;
}

export interface StudentSafeSubmission {
  text?: string;
  submittedAt?: string;
  isDraft?: boolean;
  revision?: number;
  file?: StudentSafeFileMetadata;
}

export interface StudentSafeQuizSubmission {
  submittedAt?: string;
  isDraft?: boolean;
  answers?: Record<string, number>;
  score?: string; // Chỉ xuất hiện khi đã chấm
}

export interface StudentSafeTeacherFeedback {
  comment?: string;
  grade?: string;
  reviewedAt?: string;
}

export interface StudentSafeClassSession {
  id: string;
  studentId: string;
  date: string;
  topic: string;
  duration?: number;
  homework?: string;
  homeworkFile?: StudentSafeFileMetadata | null;
  homeworkQuiz?: StudentSafeQuiz | null;
  homeworkDownloaded: boolean;
  homeworkDownloadedAt?: string;
  studentSubmission?: StudentSafeSubmission | null;
  studentQuizSubmission?: StudentSafeQuizSubmission | null;
  teacherFeedback?: StudentSafeTeacherFeedback | null;
}

/**
 * EXPLICIT ALLOWLIST PROJECTION: Hồ sơ học viên
 * Loại bỏ: fee, feeCycle, notes, portalTokenHash, sessionVersion, bankInfo, paymentBatchId
 */
export function projectStudentSafeProfile(rawDoc: Record<string, any> | null | undefined): StudentSafeProfile | null {
  if (!rawDoc || typeof rawDoc !== 'object') return null;

  return {
    id: String(rawDoc.id || ''),
    name: String(rawDoc.name || 'Học viên'),
    status: rawDoc.status === 'archived' ? 'archived' : 'active',
    avatar: typeof rawDoc.avatar === 'string' ? rawDoc.avatar : undefined,
    selectedMascot: typeof rawDoc.selectedMascot === 'string' ? rawDoc.selectedMascot : undefined,
    activeAccessory: typeof rawDoc.activeAccessory === 'string' ? rawDoc.activeAccessory : undefined,
    unlockedAccessories: Array.isArray(rawDoc.unlockedAccessories)
      ? rawDoc.unlockedAccessories.map(String)
      : [],
    gems: typeof rawDoc.gems === 'number' ? rawDoc.gems : 0,
    xp: typeof rawDoc.xp === 'number' ? rawDoc.xp : undefined,
  };
}

export const toStudentSafeProfile = projectStudentSafeProfile;

/**
 * EXPLICIT ALLOWLIST PROJECTION: File Metadata
 */
export function projectStudentSafeFile(file: any): StudentSafeFileMetadata | null {
  if (!file || typeof file !== 'object') return null;
  return {
    name: String(file.name || 'file'),
    type: String(file.type || 'application/octet-stream'),
    size: typeof file.size === 'number' ? file.size : 0,
    chunkCount: typeof file.chunkCount === 'number' ? file.chunkCount : 1,
    totalSize: typeof file.totalSize === 'number' ? file.totalSize : undefined,
  };
}

/**
 * EXPLICIT ALLOWLIST PROJECTION: Quiz đề thi
 * Tuyệt đối không để lộ trường correctOption hoặc explanation bí mật của giáo viên
 */
export function projectStudentSafeQuiz(quiz: any): StudentSafeQuiz | null {
  if (!quiz || typeof quiz !== 'object' || !Array.isArray(quiz.questions)) return null;

  return {
    title: String(quiz.title || 'Bài tập trắc nghiệm'),
    description: typeof quiz.description === 'string' ? quiz.description : undefined,
    questions: quiz.questions.map((q: any) => ({
      id: String(q.id || ''),
      question: String(q.question || ''),
      options: Array.isArray(q.options) ? q.options.map(String) : [],
      // Bỏ hoàn toàn correctOption, correctAnswers, explanation nội bộ
    })),
  };
}

/**
 * EXPLICIT ALLOWLIST PROJECTION: Bài nộp của học viên
 */
export function projectStudentSafeSubmission(sub: any): StudentSafeSubmission | null {
  if (!sub || typeof sub !== 'object') return null;
  return {
    text: typeof sub.text === 'string' ? sub.text : undefined,
    submittedAt: typeof sub.submittedAt === 'string' ? sub.submittedAt : undefined,
    isDraft: typeof sub.isDraft === 'boolean' ? sub.isDraft : undefined,
    revision: typeof sub.revision === 'number' ? sub.revision : undefined,
    file: projectStudentSafeFile(sub.file) || undefined,
  };
}

/**
 * EXPLICIT ALLOWLIST PROJECTION: Bài nộp trắc nghiệm
 */
export function projectStudentSafeQuizSubmission(sub: any): StudentSafeQuizSubmission | null {
  if (!sub || typeof sub !== 'object') return null;
  return {
    submittedAt: typeof sub.submittedAt === 'string' ? sub.submittedAt : undefined,
    isDraft: typeof sub.isDraft === 'boolean' ? sub.isDraft : undefined,
    answers: sub.answers && typeof sub.answers === 'object' ? { ...sub.answers } : undefined,
    score: typeof sub.score === 'string' ? sub.score : undefined,
  };
}

/**
 * EXPLICIT ALLOWLIST PROJECTION: Nhận xét của giáo viên (chỉ phần công khai)
 */
export function projectStudentSafeTeacherFeedback(fb: any): StudentSafeTeacherFeedback | null {
  if (!fb || typeof fb !== 'object') return null;
  return {
    comment: typeof fb.comment === 'string' ? fb.comment : undefined,
    grade: typeof fb.grade === 'string' ? fb.grade : undefined,
    reviewedAt: typeof fb.reviewedAt === 'string' ? fb.reviewedAt : undefined,
    // Không trả teacherPrivateNotes
  };
}

/**
 * EXPLICIT ALLOWLIST PROJECTION: Buổi học (ClassSession)
 * Loại bỏ toàn bộ: fee, isPaid, teacherPrivateNotes, paymentBatchId, bankTransactionRef
 */
export function projectStudentSafeClassSession(rawDoc: Record<string, any> | null | undefined): StudentSafeClassSession | null {
  if (!rawDoc || typeof rawDoc !== 'object') return null;

  return {
    id: String(rawDoc.id || ''),
    studentId: String(rawDoc.studentId || ''),
    date: String(rawDoc.date || ''),
    topic: String(rawDoc.topic || ''),
    duration: typeof rawDoc.duration === 'number' ? rawDoc.duration : undefined,
    homework: typeof rawDoc.homework === 'string' ? rawDoc.homework : undefined,
    homeworkFile: projectStudentSafeFile(rawDoc.homeworkFile),
    homeworkQuiz: projectStudentSafeQuiz(rawDoc.homeworkQuiz),
    homeworkDownloaded: Boolean(rawDoc.homeworkDownloaded),
    homeworkDownloadedAt: typeof rawDoc.homeworkDownloadedAt === 'string' ? rawDoc.homeworkDownloadedAt : undefined,
    studentSubmission: projectStudentSafeSubmission(rawDoc.studentSubmission),
    studentQuizSubmission: projectStudentSafeQuizSubmission(rawDoc.studentQuizSubmission),
    teacherFeedback: projectStudentSafeTeacherFeedback(rawDoc.teacherFeedback),
  };
}

export interface StudentSafeNotification {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  readAt?: string;
  type?: string;
}

export interface StudentSafeTimeSlot {
  id: string;
  tutorId: string;
  startTime: string;
  endTime: string;
  status: 'available' | 'booked';
  bookedByStudentId?: string;
  bookedAt?: string;
}

export interface StudentSafeGamificationState {
  gems: number;
  xp: number;
  selectedMascot?: string;
  activeAccessory?: string;
  unlockedAccessories: string[];
  claimedQuests: string[];
}

/**
 * EXPLICIT ALLOWLIST PROJECTION: Thông báo học viên
 */
export function projectStudentSafeNotification(rawDoc: Record<string, any> | null | undefined): StudentSafeNotification | null {
  if (!rawDoc || typeof rawDoc !== 'object') return null;
  return {
    id: String(rawDoc.id || ''),
    title: String(rawDoc.title || 'Thông báo'),
    message: String(rawDoc.message || ''),
    createdAt: String(rawDoc.createdAt || new Date().toISOString()),
    read: Boolean(rawDoc.read),
    readAt: typeof rawDoc.readAt === 'string' ? rawDoc.readAt : undefined,
    type: typeof rawDoc.type === 'string' ? rawDoc.type : undefined,
  };
}

/**
 * EXPLICIT ALLOWLIST PROJECTION: Khung giờ đăng ký (TimeSlot)
 * Lọc bỏ thông tin người đặt khác nếu slot do người khác đặt
 */
export function projectStudentSafeTimeSlot(rawDoc: Record<string, any> | null | undefined, currentStudentId: string): StudentSafeTimeSlot | null {
  if (!rawDoc || typeof rawDoc !== 'object') return null;
  const isMine = rawDoc.bookedByStudentId === currentStudentId;
  const isBooked = rawDoc.status === 'booked';

  return {
    id: String(rawDoc.id || ''),
    tutorId: String(rawDoc.tutorId || ''),
    startTime: String(rawDoc.startTime || ''),
    endTime: String(rawDoc.endTime || ''),
    status: isBooked ? 'booked' : 'available',
    bookedByStudentId: isMine ? currentStudentId : undefined, // Bật cho chính chủ, ẩ‌n với học viên khác
    bookedAt: isMine && typeof rawDoc.bookedAt === 'string' ? rawDoc.bookedAt : undefined,
  };
}

/**
 * EXPLICIT ALLOWLIST PROJECTION: Trạng thái Gamification
 */
export function projectStudentSafeGamification(rawDoc: Record<string, any> | null | undefined): StudentSafeGamificationState | null {
  if (!rawDoc || typeof rawDoc !== 'object') return null;
  return {
    gems: typeof rawDoc.gems === 'number' ? rawDoc.gems : 0,
    xp: typeof rawDoc.xp === 'number' ? rawDoc.xp : 0,
    selectedMascot: typeof rawDoc.selectedMascot === 'string' ? rawDoc.selectedMascot : undefined,
    activeAccessory: typeof rawDoc.activeAccessory === 'string' ? rawDoc.activeAccessory : undefined,
    unlockedAccessories: Array.isArray(rawDoc.unlockedAccessories) ? rawDoc.unlockedAccessories.map(String) : [],
    claimedQuests: Array.isArray(rawDoc.claimedQuests) ? rawDoc.claimedQuests.map(String) : [],
  };
}
