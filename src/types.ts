export interface Student {
  id: string;
  name: string;
  learningAuthUid?: string;
  learningAccessUrl?: string;
  learningAccessExpiresAt?: number;
  firstName?: string;
  lastName?: string;
  order?: number;
  birthYear: number | '';
  gender?: 'Nam' | 'Nữ' | string;
  occupation: string;
  currentLevel: string;
  goal: string;
  fee: number;
  feeCycle: number; // 8 or 12
  schedule: string;
  notes: string;
  targetColor?: string;
  customColor?: string;
  color?: string;
  status?: 'active' | 'inactive';
  role?: 'student' | 'client'; // student = Học viên, client = Khách giải đề
  classCode?: string;
  courseBatch?: string;
  educationLevel?: string;
  birthPlace?: string;
  major?: string;
  avatar?: string;
  profileAvatar?: string;
  // Client portal specific optional fields
  targetOutput?: string;
  fixedSchedule?: string;
  email?: string;
  phone?: string;
  address?: string;
  reminderSettings?: {
    enabled: boolean;
    timeBeforeMinutes: number;
    methods: { zalo: boolean; email: boolean; sms: boolean };
  };
  syncedEvents?: SyncedEvent[];
  // Gamification properties (Duolingo style)
  xp?: number;
  gems?: number;
  streak?: number;
  selectedMascot?: 'owl' | 'dolphin' | 'parrot';
  unlockedAccessories?: string[];
  activeAccessory?: string;
  claimedQuests?: string[];
  // Curriculum / Textbook progress tracking
  curriculums?: StudentCurriculum[];
  // Legacy fields for backward compatibility
  background?: string;
}

export interface CurriculumSubUnit {
  id: string;
  subNumber?: string; // e.g. "1.1", "1.2", "1A", "1B"
  title: string; // e.g. "1.1 Vocabulary: Family & Friends"
  description?: string;
  completed: boolean;
  completedAt?: string;
}

export interface CurriculumUnit {
  id: string;
  unitNumber?: number;
  title: string; // e.g. "Unit 1: Introductions & Daily Routine"
  description?: string;
  completed: boolean;
  completedAt?: string;
  notes?: string;
  subUnits?: CurriculumSubUnit[]; // Sub-units / Lessons (1.1, 1.2, 1.3...)
}

export interface StudentCurriculum {
  id: string;
  title: string; // e.g. "English File Elementary 4th Edition"
  levelOrCategory?: string; // e.g. "A1-A2", "IELTS", "Giao tiếp", "Ngữ pháp"
  coverColor?: string; // e.g. "#38bdf8", "#34d399", etc.
  coverImage?: string; // Base64 or Image URL of the book cover
  totalUnits: number;
  completedUnits: number;
  units: CurriculumUnit[];
  file?: {
    name: string;
    type?: string;
    size?: number;
    data?: string; // Base64 data URL
  };
  linkUrl?: string; // Google Drive or online reference URL
  notes?: string;
  createdAt: string;
  updatedAt?: string;
  status?: 'in_progress' | 'completed' | 'paused';
}

export interface SyncedEvent {
  id: string;
  summary: string;
  startDateTime: string;
  endDateTime: string;
  confirmed?: boolean;
  confirmedAt?: string;
  weekStart: string; // YYYY-MM-DD of the Monday of that week
}

export interface StudentGroup {
  id: string;
  name: string;
  studentIds: string[];
  color?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ClassSession {
  id: string;
  studentId: string;
  groupId?: string;
  groupName?: string;
  groupSessionId?: string;
  type?: 'class' | 'exam_solve'; // class = Buổi học, exam_solve = Giải đề
  date: string;
  time?: string;
  topic: string; // Môn học / Tên buổi học
  duration: number; // For exam_solve, this can be 1 (quantity)
  unitFee?: number; // Đơn giá học phí chốt tại thời điểm ghi nhận buổi học
  examPrice?: number; // Đơn giá giải đề
  isPaid: boolean;
  paymentBatchId?: number;
  strengths?: string;
  weaknesses?: string;
  mistakes?: string;
  remedies?: string;
  nextLessonPrep?: string;
  notes?: string;
  homework?: string;
  homeworkDone?: boolean;
  homeworkFile?: {
    name: string;
    type: string;
    size: number;
    data: string; // Base64 Data URL, 'chunked', or versioned reference
    formatVersion?: number;
    provider?: 'inline' | 'chunked' | 'storage' | 'external_url';
    storagePath?: string;
    url?: string;
    checksum?: string;
    uploadId?: string;
    totalChunks?: number;
  };
  homeworkDownloaded?: boolean;
  homeworkDownloadedAt?: string;
  homeworkQuiz?: QuizQuestion[];
  assessment?: Assessment;
  studentQuizSubmission?: {
    answers: { [questionId: string]: number | string };
    audioFiles?: Record<string, import("./lib/homeworkStorage").Manifest>;
    serverGradingSignature?: string;
    submittedAt: string;
    score: string;
    isDraft?: boolean;
    isForceSubmitted?: boolean;
    revision?: number;
    essayGrades?: {
      [questionId: string]: {
        isCorrect: boolean;
        isCorrectPlus?: boolean;
        rubric?:number[];
        comment?: string;
      }
    };
  };
  studentSubmission?: {
    text?: string;
    file?: {
      name: string;
      type: string;
      size: number;
      data: string; // Base64 Data URL, 'chunked', or versioned reference
      // Giai đoạn 2C.2B: Versioned Storage Ready Fields
      formatVersion?: number;
      provider?: 'inline' | 'chunked' | 'storage' | 'external_url';
      storagePath?: string;
      url?: string;
      checksum?: string;
      uploadId?: string;
    totalChunks?: number;
    };
    audio?: {
      name: string;
      size: number;
      data: string; // Base64 Data URL or versioned recording
      uploadId?: string;
      totalChunks?: number;
      checksum?: string;
    };
    submittedAt?: string;
    isDraft?: boolean;
    isForceSubmitted?: boolean;
    revision?: number;
  };
  teacherFeedback?: {
    comment?: string;
    grade?: string;
    feedbackAt?: string;
    isAutoGraded?: boolean;
  };
  isHomeworkDraft?: boolean;
  isSupplementary?: boolean;
  isHomeworkArchived?: boolean;
  isHomeworkActive?: boolean;
  homeworkArchivedAt?: string;
  createdAt?: string;
}

export interface QuizQuestion {
  sectionId?: string;
  // Lightweight quiz markers keep the original counts without loading the body.
  originalLength?: number;
  originalBytes?: number;
  needsReview?: boolean;
  id: string;
  questionText: string;
  type?: 'multiple-choice' | 'fill-blank' | 'essay' | 'cloze' | 'audio' | 'ordering' | 'listen-fill';
  options?: string[];
  correctOptionIndex?: number; // 0, 1, 2, 3
  correctText?: string;
  clozeAnswers?: string[]; // Answers for cloze paragraph blanks in order
  explanation?: string; // Explanation for the correct answer
  audioData?: string; // Base64 WAV audio for listen-fill questions
  audioPrompt?: string; // Custom instruction for audio questions
}

export const formatVND = (amount: number | string | undefined | null) => {
  const parsed = Number(amount);
  const safeAmount = isNaN(parsed) ? 0 : parsed;
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(safeAmount);
};

export const parseDateSafe = (dateStr?: string): Date => {
  if (!dateStr) return new Date(NaN);
  
  // Handle DD/MM/YYYY format
  if (dateStr.includes('/')) {
    const parts = dateStr.split('/');
    if (parts.length === 3) {
      const [day, month, year] = parts;
      return new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10));
    }
  }
  
  // Handle standard YYYY-MM-DD
  if (dateStr.includes('-')) {
    const cleanDate = dateStr.split('T')[0];
    const parts = cleanDate.split('-');
    if (parts.length === 3) {
      const [year, month, day] = parts;
      return new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10));
    }
  }
  
  return new Date(dateStr);
};

export const getClassTimestamp = (cls: { date?: string; time?: string; createdAt?: string }): number => {
  if (!cls || !cls.date) return 0;
  
  let year = 1970;
  let month = 1;
  let day = 1;

  const dateStr = cls.date.trim();

  if (dateStr.includes('/')) {
    const parts = dateStr.split('/');
    if (parts.length === 3) {
      if (parseInt(parts[0], 10) > 1000) {
        year = parseInt(parts[0], 10) || 1970;
        month = parseInt(parts[1], 10) || 1;
        day = parseInt(parts[2], 10) || 1;
      } else {
        day = parseInt(parts[0], 10) || 1;
        month = parseInt(parts[1], 10) || 1;
        year = parseInt(parts[2], 10) || 1970;
      }
    }
  } else if (dateStr.includes('-')) {
    const cleanDate = dateStr.split('T')[0];
    const parts = cleanDate.split('-');
    if (parts.length === 3) {
      if (parseInt(parts[0], 10) > 1000) {
        year = parseInt(parts[0], 10) || 1970;
        month = parseInt(parts[1], 10) || 1;
        day = parseInt(parts[2], 10) || 1;
      } else {
        day = parseInt(parts[0], 10) || 1;
        month = parseInt(parts[1], 10) || 1;
        year = parseInt(parts[2], 10) || 1970;
      }
    }
  } else {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      year = d.getFullYear();
      month = d.getMonth() + 1;
      day = d.getDate();
    }
  }

  let hours = 0;
  let minutes = 0;
  let seconds = 0;

  if (cls.time && typeof cls.time === 'string') {
    const rawTime = cls.time.trim();
    const isPM = /pm|ch/i.test(rawTime);
    const isAM = /am|sa/i.test(rawTime);
    
    // Extract first time pattern e.g. "14:30" or "14h30" or "2:30 PM" or "18:00 - 19:30"
    const match = rawTime.match(/(\d{1,2})(?:[:hH](\d{1,2}))?/);
    if (match) {
      let h = parseInt(match[1], 10);
      const m = match[2] ? parseInt(match[2], 10) : 0;
      if (isPM && h < 12) h += 12;
      if (isAM && h === 12) h = 0;
      hours = Math.min(23, Math.max(0, h));
      minutes = Math.min(59, Math.max(0, m));
    }
  } else if (dateStr.includes('T')) {
    const timePart = dateStr.split('T')[1];
    if (timePart) {
      const parts = timePart.split(':');
      hours = parseInt(parts[0], 10) || 0;
      minutes = parseInt(parts[1], 10) || 0;
    }
  }

  return new Date(year, month - 1, day, hours, minutes, seconds).getTime();
};

export const compareClassesDescending = (a: ClassSession, b: ClassSession): number => {
  const timeA = getClassTimestamp(a);
  const timeB = getClassTimestamp(b);
  if (timeB !== timeA) {
    return timeB - timeA;
  }
  // Tie-breaker 1: createdAt
  if (a.createdAt && b.createdAt) {
    const createdA = new Date(a.createdAt).getTime();
    const createdB = new Date(b.createdAt).getTime();
    if (!isNaN(createdA) && !isNaN(createdB) && createdB !== createdA) {
      return createdB - createdA;
    }
  }
  // Tie-breaker 2: id
  return (b.id || '').localeCompare(a.id || '');
};

export type TransactionType = 'income' | 'expense';
export type PaymentSource = 'cash' | 'banking';

export interface Transaction {
  id: string;
  type: TransactionType;
  source: PaymentSource;
  amount: number;
  description: string;
  category: string;
  date: string;
}

export interface FinanceHistoryRecord {
  id: string;
  timestamp: string; // ISO String
  studentId: string;
  studentName: string;
  amount: number;
  unpaidSessions: number;
  classIds: string[];
}

export interface SalarySlip {
  id: string;
  month: string;        // "2026-05"
  receivedDate: string; // "2026-05-15"
  paymentMethod: 'banking' | 'cash';
  status: 'received' | 'pending';
  companyName?: string;

  // Các khoản cộng
  baseSalary: number;
  allowances: { label: string; amount: number }[];  // phụ cấp linh hoạt
  bonus: number;        // thưởng tháng này (0 nếu không có)
  bonusNote?: string;   // ghi chú thưởng, vd "Thưởng Q1"

  // Các khoản khấu trừ
  bhxh: number;         // BHXH 8%
  bhyt: number;         // BHYT 1.5%
  bhtn: number;         // BHTN 1%
  incomeTax: number;    // Thuế TNCN
  otherDeductions: { label: string; amount: number }[];

  notes?: string;
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
}

export interface PaymentSettings {
  bankId: string;
  bankName: string;
  accountNo: string;
  accountName: string;
  qrTemplate: 'qr_only' | 'compact' | 'compact2';
  transferNoteTemplate?: string;
  enabled?: boolean;
}

export interface WorkCheckIn {
  id: string;
  date: string; // YYYY-MM-DD
  checkInTime: string; // HH:mm e.g. "08:00"
  checkOutTime: string; // HH:mm e.g. "17:30"
  hoursWorked: number; // e.g. 8 or 8.5
  shiftType?: 'morning' | 'afternoon' | 'full_day';
  workType: 'company' | 'ot' | 'remote' | 'teaching';
  notes?: string;
  createdAt?: string;
}

export interface CustomBillData {
  id?: string;
  payerName: string;
  amount: number;
  transferNote: string;
  billTitle?: string;
  category?: string;
  description?: string;
  quantity?: number;
  unitPrice?: number;
  date?: string;
  studentId?: string;
  createdAt?: string;
}

export interface DuplicateSessionCandidateGroup {
  sessionKey: string;
  groupSessionId: string;
  studentId: string;
  activeSession: ClassSession; // Document được dùng trong tính toán hiện tại
  hiddenSessions: ClassSession[]; // Document bị lọc khỏi React state
}

// Re-export self-service booking types
export * from './types/booking';

export type Skill = 'reading' | 'listening' | 'writing' | 'speaking';
export interface ExamSection {
  id: string;
  skill: Skill;
  minutes: number;
  passage?: string;
  audioUrl?: string;
}
export interface Assessment {
  retake?: number;
  mode: 'practice' | 'test' | 'exam';
  minutes: number;
  scale: number;
  sections: ExamSection[];
  version?: string;
}
