export interface Student {
  id: string;
  name: string;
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
  status?: 'active' | 'inactive';
  role?: 'student' | 'client'; // student = Học viên, client = Khách giải đề
  classCode?: string;
  courseBatch?: string;
  educationLevel?: string;
  birthPlace?: string;
  major?: string;
  avatar?: string;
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

export interface FlipbookFillableField {
  id: string;
  pageNumber: number;
  x: number; // percentage (0 - 100) from left edge of page
  y: number; // percentage (0 - 100) from top edge of page
  width: number; // percentage width
  height: number; // percentage height
  placeholder?: string;
  label?: string;
  value?: string; // current student/teacher answer
  correctAnswer?: string; // optional answer key for auto-grading/hints
  fontSize?: number;
  detectedPattern?: string;
}

export interface FlipbookPage {
  pageNumber: number;
  title?: string;
  imageUrl?: string;
  blob?: Blob;
  isTemporaryPreview?: boolean;
  textContent?: string;
  summary?: string;
  notes?: string;
  aspectRatio?: number;
  width?: number;
  height?: number;
  fillableFields?: FlipbookFillableField[];
}

export interface PageTextBox {
  id: string;
  pageNumber: number;
  x: number; // percentage (0 - 100)
  y: number; // percentage (0 - 100)
  text: string;
  fontSize?: number; // 13, 16, 20, 26
  color?: string; // hex color e.g. '#0f172a', '#2563eb', '#dc2626'
  bgColor?: 'transparent' | 'white' | 'yellow' | 'blue' | 'dark' | 'red';
  isBold?: boolean;
  width?: number; // percentage width
}

export interface FlipbookAnnotation {
  id: string;
  pageNumber: number;
  type: 'pen' | 'highlighter' | 'text' | 'sticky';
  color: string;
  strokeWidth?: number;
  points?: number[]; // [x0, y0, x1, y1, ...] percentages or pixels
  x?: number;
  y?: number;
  text?: string;
}

export interface FlipbookBookmark {
  id: string;
  pageNumber: number;
  label: string;
  color?: string;
  createdAt: string;
}

export interface FlipbookTOCItem {
  id: string;
  title: string;
  pageNumber: number;
  level?: number;
}

export interface MediaSubtitleCue {
  id: string;
  start: number; // in seconds (e.g. 1.5)
  end: number; // in seconds (e.g. 4.2)
  text: string; // Original English text
  translation?: string; // Optional Vietnamese translation
}

export interface MaterialMediaItem {
  id: string;
  title: string;
  type: 'audio' | 'video';
  url?: string; // Direct HTTP URL / Firebase Storage CDN or external link (MP3, MP4, YouTube, Drive)
  fileData?: string; // Base64 data URL for offline storage
  blob?: Blob;
  fileName: string;
  fileSize?: number;
  duration?: number; // In seconds
  linkedPage?: number; // Optional page number (e.g. Page 12 Listening)
  description?: string;
  // Subtitles / Captions & Interactive Transcript
  subtitleUrl?: string; // URL / Blob data of .vtt or .srt file
  subtitleFileName?: string;
  subtitleRawText?: string; // Raw SRT or VTT content or pasted text
  subtitleCues?: MediaSubtitleCue[]; // Structured parsed cues for live sync
  createdAt: string;
}

export interface TeachingMaterial {
  id: string;
  title: string;
  subject: string;
  gradeLevel?: string;
  description?: string;
  author?: string;
  coverImage?: string;
  coverColor?: string;
  pageAspectRatio?: number;
  totalPages: number;
  pages: FlipbookPage[];
  toc: FlipbookTOCItem[];
  bookmarks?: FlipbookBookmark[];
  annotations?: FlipbookAnnotation[];
  stickyNotes?: any[];
  textBoxes?: PageTextBox[];
  fillableFields?: FlipbookFillableField[];
  mediaFiles?: MaterialMediaItem[];
  assignedStudentIds?: string[];
  assignedClassIds?: string[];
  tags?: string[];
  fileType?: 'pdf' | 'docx' | 'images' | 'custom';
  originalFileName?: string;
  originalFileSize?: number;
  pdfData?: string | Blob | File; // Base64 Data URL, remote CDN url, or raw file/blob
  manifestUrl?: string; // High-speed JSON manifest for device syncing
  createdAt: string;
  updatedAt?: string;
  lastReadPage?: number;
  isPreset?: boolean;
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

export interface ClassSession {
  id: string;
  studentId: string;
  type?: 'class' | 'exam_solve'; // class = Buổi học, exam_solve = Giải đề
  date: string;
  time?: string;
  topic: string; // Môn học / Tên buổi học
  duration: number; // For exam_solve, this can be 1 (quantity)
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
    data: string; // Base64 Data URL
  };
  homeworkDownloaded?: boolean;
  homeworkDownloadedAt?: string;
  homeworkQuiz?: QuizQuestion[];
  studentQuizSubmission?: {
    answers: { [questionId: string]: number | string };
    submittedAt: string;
    score: string;
    isDraft?: boolean;
    isForceSubmitted?: boolean;
    essayGrades?: {
      [questionId: string]: {
        isCorrect: boolean;
        isCorrectPlus?: boolean;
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
      data: string; // Base64 Data URL
    };
    audio?: {
      name: string;
      size: number;
      data: string; // Base64 Data URL
    };
    submittedAt?: string;
    isDraft?: boolean;
    isForceSubmitted?: boolean;
  };
  teacherFeedback?: {
    comment?: string;
    grade?: string;
    feedbackAt?: string;
    isAutoGraded?: boolean;
  };
  isHomeworkDraft?: boolean;
  isSupplementary?: boolean;
}

export interface QuizQuestion {
  id: string;
  questionText: string;
  type?: 'multiple-choice' | 'fill-blank' | 'essay' | 'cloze' | 'audio' | 'ordering' | 'listen-fill';
  options?: string[];
  correctOptionIndex?: number; // 0, 1, 2, 3
  correctText?: string;
  clozeAnswers?: string[]; // Answers for cloze paragraph blanks in order
  explanation?: string; // Explanation for the correct answer
  audioData?: string; // Base64 WAV audio for listen-fill questions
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
      // Convert to YYYY-MM-DD for standard parsing
      return new Date(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T00:00:00`);
    }
  }
  
  // Handle standard formats (YYYY-MM-DD, ISO, etc.)
  const parsed = new Date(dateStr);
  
  // If Safari fails to parse YYYY-MM-DD without time, try adding time
  if (isNaN(parsed.getTime()) && dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
    return new Date(`${dateStr}T00:00:00`);
  }
  
  return parsed;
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
