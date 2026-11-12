import { QuizQuestion, ClassSession } from '../types';

/**
 * Chuẩn hóa chuỗi câu trả lời để chấm điểm nhất quán cho các dạng điền từ / sắp xếp câu / nghe chép
 */
export function normalizeQuizAnswerText(str: string | number | undefined | null): string {
  if (str === undefined || str === null) return '';
  return String(str)
    .toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_~()?'"’]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Cấu trúc câu hỏi đã được niêm phong (Sealed) bằng khóa bí mật AES-256-GCM trên Backend Server.
 * Tuyệt đối KHÔNG chứa đáp án dạng văn bản thuần (correctOptionIndex, correctText, clozeAnswers, explanation)
 * và KHÔNG sử dụng mã băm FNV-1a có thể tính lại trên trình duyệt.
 */
export interface ProtectedQuizQuestion extends QuizQuestion {
  /** Số lượng ô trống cho dạng bài cloze khi đã ẩn mảng clozeAnswers */
  clozeBlankCount?: number;
  /** Token mã hóa AES-256-GCM chỉ máy chủ Backend mới giải mã được */
  serverVaultToken?: string;
}

export interface ServerSingleQuestionCheckResult {
  isCorrect: boolean;
  details: string;
  explanation?: string;
  correctOptionIndex?: number;
  correctText?: string;
  clozeAnswers?: string[];
}

export interface ServerGradeSubmissionResult {
  correctCount: number;
  gradableCount: number;
  hasEssay: boolean;
  score: number;
  scoreStr: string;
  commentStr: string;
  questionResults: Record<string, boolean>;
  revealedQuestions: QuizQuestion[];
  gradedAt: number;
  serverGradingSignature: string;
}

/**
 * Trộn ngẫu nhiên có tính tất định (seeded shuffle) cho các từ của câu hỏi ordering
 * để học viên có sẵn danh sách từ xáo trộn mà không cần đọc trường correctText.
 */
function deterministicShuffleWords(words: string[], seedStr: string): string[] {
  const arr = [...words];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.length > 1 && arr.join(' ') === words.join(' ')) {
    [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
  }
  return arr;
}

/**
 * Loại bỏ hoàn toàn mọi trường đáp án nhạy cảm (correctOptionIndex, correctText, clozeAnswers, explanation)
 * khỏi payload gửi tới Học viên trước khi nộp bài.
 * Chỉ giữ lại `serverVaultToken` (mã hóa AES-256-GCM bởi Server) và siêu dữ liệu hiển thị câu hỏi.
 */
export function redactQuizQuestionForUnfinishedStudent(q: QuizQuestion): ProtectedQuizQuestion {
  const qType = q.type || 'multiple-choice';
  const protectedQ = q as ProtectedQuizQuestion;

  let clozeBlankCount = protectedQ.clozeBlankCount;
  if (qType === 'cloze') {
    if (Array.isArray(q.clozeAnswers) && q.clozeAnswers.length > 0) {
      clozeBlankCount = q.clozeAnswers.length;
    } else if (typeof clozeBlankCount !== 'number') {
      const matches = (q.questionText || '').match(/\[\d+\]|___+/g);
      clozeBlankCount = matches ? matches.length : 0;
    }
  }

  let safeOptions = q.options ? [...q.options] : [];
  if (qType === 'ordering') {
    if (safeOptions.length === 0 && q.correctText) {
      const words = q.correctText
        .split(/\s+/)
        .map((w) => w.trim().replace(/^[.,/#!$%^&*;:{}=\-_`~()?]+|[.,/#!$%^&*;:{}=\-_`~()?]+$/g, ''))
        .filter(Boolean);
      safeOptions = deterministicShuffleWords(words, q.id);
    } else if (safeOptions.length > 1 && q.correctText) {
      safeOptions = deterministicShuffleWords(safeOptions, q.id);
    }
  }

  // Không bao giờ tạo `tts_prompt:` dạng base64 có thể giải mã trên trình duyệt.
  // Chỉ giữ lại audioData hợp lệ hoặc `tts_vault:...` do máy chủ mã hóa AES-256-GCM.
  let safeAudioData = q.audioData;
  if (safeAudioData && safeAudioData.startsWith('tts_prompt:')) {
    safeAudioData = undefined;
  }

  const redacted: ProtectedQuizQuestion = {
    id: q.id,
    type: qType,
    questionText: q.questionText,
    options: safeOptions,
    audioData: safeAudioData,
    clozeBlankCount,
    ...(protectedQ.serverVaultToken ? { serverVaultToken: protectedQ.serverVaultToken } : {}),
  };

  return redacted;
}

/**
 * Làm sạch danh sách buổi học trên Cổng Học Viên trước khi lưu vào state & localStorage:
 * - Nếu học viên CHƯA nộp bài tập đó (chưa có studentQuizSubmission hoặc isDraft === true):
 *   Xóa sạch toàn bộ correctOptionIndex, correctText, clozeAnswers, explanation.
 * - Nếu học viên ĐÃ nộp bài chính thức (isDraft === false):
 *   Giữ nguyên dữ liệu đã được mở khóa sau khi nộp để học viên xem lại bài sửa.
 */
export function sanitizeClassesForStudentPortal(classes: ClassSession[]): ClassSession[] {
  return classes.map((cls) => {
    if (!cls.homeworkQuiz || cls.homeworkQuiz.length === 0) {
      return cls;
    }
    const isSubmittedFinal = Boolean(
      cls.studentQuizSubmission && cls.studentQuizSubmission.isDraft === false
    );
    if (isSubmittedFinal) {
      return cls;
    }
    return {
      ...cls,
      homeworkQuiz: cls.homeworkQuiz.map((q) => redactQuizQuestionForUnfinishedStudent(q)),
    };
  });
}

/**
 * Gọi Backend Server (`POST /api/quiz/seal`) để mã hóa AES-256-GCM đáp án và ẩn toàn bộ plaintext.
 * Hỗ trợ tự động chuyển đổi cả dữ liệu Quiz cũ (legacy) chưa có `serverVaultToken`.
 */
export async function sealQuizQuestionsViaServer(
  questions: QuizQuestion[]
): Promise<ProtectedQuizQuestion[]> {
  if (!Array.isArray(questions) || questions.length === 0) return [];
  try {
    const res = await fetch('/api/quiz/seal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questions }),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.questions)) {
        return data.questions;
      }
    }
  } catch (err) {
    console.warn('[QuizSecurity] Failed to seal quiz questions via server:', err);
  }
  return questions.map((q) => redactQuizQuestionForUnfinishedStudent(q));
}

/**
 * Tự động niêm phong các câu hỏi Quiz cũ (legacy) trong danh sách buổi học của Học viên
 * thông qua Backend Server trước khi ẩn toàn bộ đáp án văn bản thuần.
 */
export async function sealClassesForStudentPortalAsync(
  classes: ClassSession[]
): Promise<ClassSession[]> {
  const results = await Promise.all(
    classes.map(async (cls) => {
      if (!cls.homeworkQuiz || cls.homeworkQuiz.length === 0) return cls;
      const isSubmittedFinal = Boolean(
        cls.studentQuizSubmission && cls.studentQuizSubmission.isDraft === false
      );
      if (isSubmittedFinal) return cls;

      const needsServerSeal = cls.homeworkQuiz.some((q) => {
        const pq = q as ProtectedQuizQuestion;
        const hasPlaintext =
          typeof q.correctOptionIndex === 'number' ||
          Boolean(q.correctText) ||
          (Array.isArray(q.clozeAnswers) && q.clozeAnswers.length > 0);
        return hasPlaintext && !pq.serverVaultToken;
      });

      if (needsServerSeal) {
        const sealed = await sealQuizQuestionsViaServer(cls.homeworkQuiz);
        return {
          ...cls,
          homeworkQuiz: sealed.map((q) => redactQuizQuestionForUnfinishedStudent(q)),
        };
      }

      return {
        ...cls,
        homeworkQuiz: cls.homeworkQuiz.map((q) => redactQuizQuestionForUnfinishedStudent(q)),
      };
    })
  );
  return results;
}

/**
 * Khôi phục đáp án gốc từ `serverVaultToken` thông qua Backend Server (`POST /api/quiz/unseal`)
 * phục vụ giao diện chỉnh sửa của Giáo viên hoặc xem lại sau khi nộp.
 */
export async function unsealQuizQuestionsViaServer(
  questions: QuizQuestion[]
): Promise<QuizQuestion[]> {
  if (!Array.isArray(questions) || questions.length === 0) return [];
  const needsUnseal = questions.some((q) => {
    const pq = q as ProtectedQuizQuestion;
    return (
      Boolean(pq.serverVaultToken) &&
      typeof q.correctOptionIndex !== 'number' &&
      !q.correctText &&
      (!Array.isArray(q.clozeAnswers) || q.clozeAnswers.length === 0)
    );
  });
  if (!needsUnseal) return questions;

  try {
    const res = await fetch('/api/quiz/unseal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questions }),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.questions)) {
        return data.questions;
      }
    }
  } catch (err) {
    console.warn('[QuizSecurity] Failed to unseal quiz questions via server:', err);
  }
  return questions;
}

/**
 * Kiểm tra một câu trả lời đơn lẻ thông qua Backend Server (`POST /api/quiz/check-question`).
 */
export async function checkSingleQuestionViaServer(
  question: ProtectedQuizQuestion,
  studentAnswer: any
): Promise<ServerSingleQuestionCheckResult> {
  try {
    const res = await fetch('/api/quiz/check-question', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, studentAnswer }),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('[QuizSecurity] Server check-question fallback:', err);
  }

  // Fallback chỉ áp dụng cho câu hỏi legacy đã có sẵn trường đáp án (hoặc tự luận/ghi âm)
  const isCorrect = isStudentQuestionAnswerCorrect(question, studentAnswer);
  return {
    isCorrect,
    details: isCorrect
      ? 'Chính xác tuyệt vời!'
      : 'Câu trả lời chưa chính xác, hãy kiểm tra lại nhé!',
    explanation: question.explanation,
    correctOptionIndex: question.correctOptionIndex,
    correctText: question.correctText,
    clozeAnswers: question.clozeAnswers,
  };
}

/**
 * Chấm điểm toàn bộ bài nộp Quiz thông qua Backend Server (`POST /api/quiz/grade-submission`)
 * và nhận chữ ký xác thực `serverGradingSignature` từ máy chủ.
 */
export async function gradeQuizSubmissionViaServer(
  questions: ProtectedQuizQuestion[],
  quizAnswers: Record<string, number | string>,
  classId?: string,
  studentId?: string
): Promise<ServerGradeSubmissionResult> {
  try {
    const res = await fetch('/api/quiz/grade-submission', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questions, quizAnswers, classId, studentId }),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('[QuizSecurity] Server grade-submission error:', err);
  }

  // Fallback tương thích dữ liệu cũ khi chạy offline test không qua HTTP
  const localEval = evaluateQuizSubmission(questions, quizAnswers);
  const score =
    localEval.gradableCount > 0
      ? Number(((localEval.correctCount / localEval.gradableCount) * 10).toFixed(1))
      : 10;
  return {
    ...localEval,
    score,
    questionResults: {},
    revealedQuestions: questions,
    gradedAt: Date.now(),
    serverGradingSignature: 'offline_legacy_fallback_signature_00000000',
  };
}

/**
 * Hàm chấm điểm đồng bộ phục vụ tương thích ngược với dữ liệu Quiz cũ (legacy) đã mở khóa đáp án
 */
export function evaluateQuizSubmission(
  questions: ProtectedQuizQuestion[],
  quizAnswers: Record<string, number | string>
): {
  correctCount: number;
  gradableCount: number;
  hasEssay: boolean;
  scoreStr: string;
  commentStr: string;
} {
  let correctCount = 0;
  let gradableCount = 0;
  let hasEssay = false;

  questions.forEach((q) => {
    const qType = q.type || 'multiple-choice';

    if (qType === 'multiple-choice') {
      gradableCount++;
      const studentOpt = quizAnswers[q.id];
      if (typeof q.correctOptionIndex === 'number' && Number(studentOpt) === q.correctOptionIndex) {
        correctCount++;
      }
    } else if (qType === 'fill-blank' || qType === 'ordering' || qType === 'listen-fill') {
      gradableCount++;
      const normalizedStudent = normalizeQuizAnswerText(quizAnswers[q.id]);
      if (q.correctText !== undefined && q.correctText !== '') {
        const normC = normalizeQuizAnswerText(q.correctText);
        if (normalizedStudent === normC && normC.length > 0) {
          correctCount++;
        } else if (qType === 'fill-blank' && normC.length > 0 && normalizedStudent.includes(normC)) {
          const regex = new RegExp(`(^|\\s)${normC}(\\s|$)`, 'i');
          if (regex.test(normalizedStudent)) {
            correctCount++;
          }
        }
      }
    } else if (qType === 'cloze') {
      const val = quizAnswers[q.id];
      let obj: Record<string, string> = {};
      try {
        obj = JSON.parse(String(val || '{}'));
      } catch {
        obj = {};
      }

      if (Array.isArray(q.clozeAnswers) && q.clozeAnswers.length > 0) {
        q.clozeAnswers.forEach((correctAns, idx) => {
          gradableCount++;
          const studentWord = normalizeQuizAnswerText(obj[idx]);
          const correctWord = normalizeQuizAnswerText(correctAns);
          if (studentWord && studentWord === correctWord) {
            correctCount++;
          }
        });
      } else {
        const blanks = getClozeBlankCount(q);
        gradableCount += blanks;
      }
    } else if (qType === 'essay' || qType === 'audio') {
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

  return {
    correctCount,
    gradableCount,
    hasEssay,
    scoreStr,
    commentStr,
  };
}

/**
 * Lấy số lượng ô trống của câu hỏi Cloze (tương thích với cả câu hỏi gốc và câu hỏi đã ẩn đáp án)
 */
export function getClozeBlankCount(q: ProtectedQuizQuestion): number {
  if (Array.isArray(q.clozeAnswers) && q.clozeAnswers.length > 0) {
    return q.clozeAnswers.length;
  }
  if (typeof q.clozeBlankCount === 'number' && q.clozeBlankCount > 0) {
    return q.clozeBlankCount;
  }
  const matches = (q.questionText || '').match(/\[\d+\]|___+/g);
  return matches ? matches.length : 0;
}

/**
 * Kiểm tra xem một lựa chọn (oIndex) của câu hỏi trắc nghiệm có phải là đáp án đúng hay không
 * (dựa trên kết quả xác thực từ Server hoặc dữ liệu đã mở khóa sau khi nộp)
 */
export function isMultipleChoiceOptionCorrect(
  q: ProtectedQuizQuestion,
  oIndex: number,
  verifiedCorrectOptionIndex?: number
): boolean {
  if (typeof verifiedCorrectOptionIndex === 'number') {
    return verifiedCorrectOptionIndex === oIndex;
  }
  if (typeof q.correctOptionIndex === 'number') {
    return q.correctOptionIndex === oIndex;
  }
  return false;
}

/**
 * Kiểm tra đồng bộ câu trả lời cho câu hỏi đã mở khóa hoặc câu hỏi tự luận/ghi âm
 */
export function isStudentQuestionAnswerCorrect(
  q: ProtectedQuizQuestion,
  studentAns: any
): boolean {
  const qType = q.type || 'multiple-choice';
  if (studentAns === undefined || studentAns === null || studentAns === '') {
    return false;
  }

  if (qType === 'multiple-choice') {
    return isMultipleChoiceOptionCorrect(q, Number(studentAns));
  }

  if (qType === 'fill-blank' || qType === 'ordering' || qType === 'listen-fill') {
    const normS = normalizeQuizAnswerText(studentAns);
    if (!normS) return false;
    if (q.correctText !== undefined && q.correctText !== '') {
      const normC = normalizeQuizAnswerText(q.correctText);
      if (normS === normC && normC.length > 0) return true;
      if (qType === 'fill-blank' && normC.length > 0 && normS.includes(normC)) {
        const regex = new RegExp(`(^|\\s)${normC}(\\s|$)`, 'i');
        return regex.test(normS);
      }
    }
    return false;
  }

  if (qType === 'cloze') {
    let obj: Record<string, string> = {};
    try {
      obj = JSON.parse(String(studentAns || '{}'));
    } catch {
      return false;
    }
    if (Array.isArray(q.clozeAnswers) && q.clozeAnswers.length > 0) {
      for (let i = 0; i < q.clozeAnswers.length; i++) {
        if (normalizeQuizAnswerText(obj[i]) !== normalizeQuizAnswerText(q.clozeAnswers[i])) {
          return false;
        }
      }
      return true;
    }
    return false;
  }

  // essay or audio
  return String(studentAns).trim() !== '';
}
