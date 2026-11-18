import crypto from "crypto";
import {
  getWeekInfoFromDate,
  getWeekBookingStatus,
  parseYYYYMMDD,
  toHoChiMinhTime,
} from "../../utils/bookingScheduleUtils.js";
import { DEFAULT_BOOKING_SYSTEM_CONFIG, type BookingSystemConfig } from "../../types/booking.js";

const QUIZ_SERVER_SECRET_MATERIAL =
  process.env.QUIZ_VAULT_SECRET ||
  process.env.GEMINI_API_KEY ||
  process.env.VITE_GEMINI_API_KEY ||
  "tutorflow_server_vault_secret_key_2026_v1340_protected";

const QUIZ_VAULT_KEY = crypto.scryptSync(
  QUIZ_SERVER_SECRET_MATERIAL,
  "tutorflow_quiz_vault_salt_v2",
  32
);

export function normalizeServerQuizText(str: unknown): string {
  if (str === undefined || str === null) return "";
  return String(str)
    .toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_~()?"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function encryptServerVaultPayload(payload: Record<string, any>): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", QUIZ_VAULT_KEY, iv);
  const plaintext = Buffer.from(JSON.stringify(payload), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${authTag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptServerVaultPayload(token: string): Record<string, any> | null {
  try {
    if (!token || typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const iv = Buffer.from(parts[0], "base64url");
    const authTag = Buffer.from(parts[1], "base64url");
    const ciphertext = Buffer.from(parts[2], "base64url");
    const decipher = crypto.createDecipheriv("aes-256-gcm", QUIZ_VAULT_KEY, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return JSON.parse(decrypted.toString("utf8"));
  } catch {
    return null;
  }
}

function deterministicShuffleWordsOnServer(words: string[], seedStr: string): string[] {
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
  if (arr.length > 1 && arr.join(" ") === words.join(" ")) {
    [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
  }
  return arr;
}

/**
 * Seals a single QuizQuestion on the backend:
 * - Encrypts correctOptionIndex, correctText, clozeAnswers, and explanation into an AES-256-GCM serverVaultToken.
 * - Completely removes plaintext answer fields from the returned student payload.
 * - Preserves all 7 question types (multiple-choice, fill-blank, ordering, listen-fill, cloze, essay, audio).
 */
export function sealQuizQuestionOnServer(q: any): any {
  if (!q || typeof q !== "object") return q;

  if (
    typeof q.serverVaultToken === "string" &&
    q.serverVaultToken.length > 0 &&
    q.correctOptionIndex === undefined &&
    q.correctText === undefined &&
    q.clozeAnswers === undefined &&
    q.explanation === undefined
  ) {
    const cleanCopy = { ...q };
    delete cleanCopy.answerVerifier;
    return cleanCopy;
  }

  const existingVault =
    typeof q.serverVaultToken === "string" ? decryptServerVaultPayload(q.serverVaultToken) : null;

  const qType = q.type || existingVault?.type || "multiple-choice";
  const rawCorrectOptionIndex =
    typeof q.correctOptionIndex === "number" ? q.correctOptionIndex : existingVault?.correctOptionIndex;
  const rawCorrectText =
    typeof q.correctText === "string" ? q.correctText : existingVault?.correctText;
  const rawClozeAnswers = Array.isArray(q.clozeAnswers)
    ? q.clozeAnswers
    : existingVault?.clozeAnswers;
  const rawExplanation =
    typeof q.explanation === "string" ? q.explanation : existingVault?.explanation;

  const vaultPayload = {
    qid: q.id,
    type: qType,
    correctOptionIndex: rawCorrectOptionIndex,
    correctText: rawCorrectText,
    clozeAnswers: rawClozeAnswers,
    explanation: rawExplanation,
  };

  const serverVaultToken = encryptServerVaultPayload(vaultPayload);

  let clozeBlankCount = q.clozeBlankCount;
  if (qType === "cloze") {
    if (Array.isArray(rawClozeAnswers) && rawClozeAnswers.length > 0) {
      clozeBlankCount = rawClozeAnswers.length;
    } else if (typeof clozeBlankCount !== "number") {
      const matches = String(q.questionText || "").match(/\[\d+\]|___+/g);
      clozeBlankCount = matches ? matches.length : 0;
    }
  }

  let safeOptions = Array.isArray(q.options) ? [...q.options] : [];
  if (qType === "ordering") {
    if (safeOptions.length === 0 && rawCorrectText) {
      const words = String(rawCorrectText)
        .split(/\s+/)
        .map((w) =>
          w.trim().replace(/^[.,/#!$%^&*;:{}=\-_`~()?]+|[.,/#!$%^&*;:{}=\-_`~()?]+$/g, "")
        )
        .filter(Boolean);
      safeOptions = deterministicShuffleWordsOnServer(words, String(q.id || "q"));
    } else if (safeOptions.length > 1 && rawCorrectText) {
      safeOptions = deterministicShuffleWordsOnServer(safeOptions, String(q.id || "q"));
    }
  }

  let safeAudioData = q.audioData;
  if ((qType === "listen-fill" || qType === "audio") && rawCorrectText) {
    if (!safeAudioData || String(safeAudioData).startsWith("tts_prompt:")) {
      safeAudioData = `tts_vault:${encryptServerVaultPayload({ text: rawCorrectText })}`;
    }
  } else if (typeof safeAudioData === "string" && safeAudioData.startsWith("tts_prompt:")) {
    try {
      const b64 = safeAudioData.slice("tts_prompt:".length);
      const decodedText = decodeURIComponent(Buffer.from(b64, "base64").toString("utf8"));
      safeAudioData = `tts_vault:${encryptServerVaultPayload({ text: decodedText })}`;
    } catch {}
  }

  const redacted: Record<string, any> = {
    id: q.id,
    type: qType,
    questionText: q.questionText,
    options: safeOptions,
    serverVaultToken,
  };

  if (safeAudioData !== undefined) redacted.audioData = safeAudioData;
  if (q.audioPrompt !== undefined) redacted.audioPrompt = q.audioPrompt;
  if (clozeBlankCount !== undefined) redacted.clozeBlankCount = clozeBlankCount;

  return redacted;
}

export function sealQuizArrayOnServer(questions: any[]): any[] {
  if (!Array.isArray(questions)) return [];
  return questions.map((q) => sealQuizQuestionOnServer(q));
}

export function unsealQuizQuestionOnServer(q: any): any {
  if (!q || typeof q !== "object") return q;
  if (typeof q.serverVaultToken !== "string" || !q.serverVaultToken) {
    return q;
  }
  const vault = decryptServerVaultPayload(q.serverVaultToken);
  if (!vault) return q;

  const restored: Record<string, any> = {
    ...q,
  };
  if (vault.correctOptionIndex !== undefined) restored.correctOptionIndex = vault.correctOptionIndex;
  if (vault.correctText !== undefined) restored.correctText = vault.correctText;
  if (vault.clozeAnswers !== undefined) restored.clozeAnswers = vault.clozeAnswers;
  if (vault.explanation !== undefined) restored.explanation = vault.explanation;
  return restored;
}

export function unsealQuizArrayOnServer(questions: any[]): any[] {
  if (!Array.isArray(questions)) return [];
  return questions.map((q) => unsealQuizQuestionOnServer(q));
}

/**
 * Evaluates a single student answer on the server (used by DuolingoQuiz "Check" button).
 */
export function checkSingleQuizQuestionOnServer(
  q: any,
  studentAns: any
): {
  isCorrect: boolean;
  details: string;
  correctOptionIndex?: number;
  correctText?: string;
  clozeAnswers?: string[];
  explanation?: string;
} {
  const unsealed = unsealQuizQuestionOnServer(q);
  const qType = unsealed?.type || "multiple-choice";

  let isCorrect = false;
  let details = "";

  if (studentAns !== undefined && studentAns !== null && studentAns !== "") {
    if (qType === "multiple-choice") {
      if (typeof unsealed.correctOptionIndex === "number") {
        isCorrect = Number(studentAns) === unsealed.correctOptionIndex;
        if (!isCorrect && Array.isArray(unsealed.options) && unsealed.options[unsealed.correctOptionIndex] !== undefined) {
          const idx = unsealed.correctOptionIndex;
          details = `Đáp án đúng là: ${String.fromCharCode(65 + idx)}. ${unsealed.options[idx]}`;
        }
      }
    } else if (qType === "fill-blank" || qType === "ordering" || qType === "listen-fill") {
      const normS = normalizeServerQuizText(studentAns);
      const normC = normalizeServerQuizText(unsealed.correctText);
      if (normS && normC) {
        if (normS === normC) {
          isCorrect = true;
        } else if (qType === "fill-blank" && normS.includes(normC)) {
          const escaped = normC.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const regex = new RegExp(`(^|\\s)${escaped}(\\s|$)`, "i");
          isCorrect = regex.test(normS);
        }
      }
      if (!isCorrect && unsealed.correctText) {
        details = `Đáp án đúng là: "${unsealed.correctText}"`;
      }
    } else if (qType === "cloze") {
      let obj: Record<string, string> = {};
      try {
        obj = typeof studentAns === "string" ? JSON.parse(studentAns || "{}") : studentAns || {};
      } catch {
        obj = {};
      }
      const answers: string[] = Array.isArray(unsealed.clozeAnswers) ? unsealed.clozeAnswers : [];
      if (answers.length > 0) {
        isCorrect = answers.every(
          (ans, idx) =>
            Boolean(normalizeServerQuizText(obj[idx])) &&
            normalizeServerQuizText(obj[idx]) === normalizeServerQuizText(ans)
        );
        if (!isCorrect) {
          details = `Đáp án đúng theo thứ tự là: ${answers.map((w, i) => `[${i + 1}] ${w}`).join(", ")}`;
        }
      }
    } else if (qType === "essay" || qType === "audio") {
      isCorrect = String(studentAns).trim().length > 0;
      details = "Bài làm tự luận của bạn đã được ghi nhận thành công!";
    }
  }

  return {
    isCorrect,
    details,
    correctOptionIndex: unsealed.correctOptionIndex,
    correctText: unsealed.correctText,
    clozeAnswers: unsealed.clozeAnswers,
    explanation: unsealed.explanation,
  };
}

/**
 * Grades an entire quiz submission on the backend and signs the result with HMAC-SHA256.
 */
export function gradeQuizSubmissionOnServer(
  questions: any[],
  quizAnswers: Record<string, any>,
  classId: string = "",
  studentId: string = ""
): {
  correctCount: number;
  gradableCount: number;
  hasEssay: boolean;
  score: number;
  scoreStr: string;
  commentStr: string;
  gradedAt: number;
  serverGradingSignature: string;
  revealedQuestions: any[];
} {
  let correctCount = 0;
  let gradableCount = 0;
  let hasEssay = false;
  const revealedQuestions: any[] = [];

  for (const rawQ of Array.isArray(questions) ? questions : []) {
    const q = unsealQuizQuestionOnServer(rawQ);
    revealedQuestions.push(q);
    const qType = q?.type || "multiple-choice";

    if (qType === "multiple-choice") {
      gradableCount++;
      const studentOpt = quizAnswers?.[q.id];
      if (
        typeof q.correctOptionIndex === "number" &&
        studentOpt !== undefined &&
        Number(studentOpt) === q.correctOptionIndex
      ) {
        correctCount++;
      }
    } else if (qType === "fill-blank" || qType === "ordering" || qType === "listen-fill") {
      gradableCount++;
      const normS = normalizeServerQuizText(quizAnswers?.[q.id]);
      const normC = normalizeServerQuizText(q.correctText);
      if (normS && normC) {
        if (normS === normC) {
          correctCount++;
        } else if (qType === "fill-blank" && normS.includes(normC)) {
          const escaped = normC.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const regex = new RegExp(`(^|\\s)${escaped}(\\s|$)`, "i");
          if (regex.test(normS)) {
            correctCount++;
          }
        }
      }
    } else if (qType === "cloze") {
      let obj: Record<string, string> = {};
      try {
        const val = quizAnswers?.[q.id];
        obj = typeof val === "string" ? JSON.parse(val || "{}") : val || {};
      } catch {
        obj = {};
      }
      const answers: string[] = Array.isArray(q.clozeAnswers) ? q.clozeAnswers : [];
      answers.forEach((correctAns, idx) => {
        gradableCount++;
        const sWord = normalizeServerQuizText(obj[idx]);
        const cWord = normalizeServerQuizText(correctAns);
        if (sWord && cWord && sWord === cWord) {
          correctCount++;
        }
      });
    } else if (qType === "essay" || qType === "audio") {
      hasEssay = true;
    }
  }

  let scoreStr = "";
  let commentStr = "";

  if (gradableCount > 0) {
    scoreStr = `${correctCount}/${gradableCount}`;
    commentStr = hasEssay
      ? `Hệ thống tự động chấm: Đúng ${correctCount}/${gradableCount} câu (trắc nghiệm & điền từ). Phần tự luận đang chờ giáo viên chấm.`
      : `Hệ thống tự động chấm: Đúng ${correctCount}/${gradableCount} câu.`;
  } else {
    scoreStr = "Đã nộp tự luận";
    commentStr = "Bài làm tự luận đã được ghi nhận và đang chờ giáo viên đánh giá.";
  }

  const score =
    gradableCount > 0 ? Number(((correctCount / gradableCount) * 10).toFixed(1)) : 10;
  const gradedAt = Date.now();
  const sigPayload = `${classId}:${studentId}:${scoreStr}:${score}:${correctCount}:${gradableCount}:${gradedAt}`;
  const serverGradingSignature = crypto
    .createHmac("sha256", QUIZ_VAULT_KEY)
    .update(sigPayload)
    .digest("hex");

  return {
    correctCount,
    gradableCount,
    hasEssay,
    score,
    scoreStr,
    commentStr,
    gradedAt,
    serverGradingSignature,
    revealedQuestions,
  };
}

/**
 * Evaluates booking window status on the backend using trusted server clock in Asia/Ho_Chi_Minh.
 */
export function verifyBookingWindowOnServer(
  slotDateStr: string,
  config?: Partial<BookingSystemConfig> | null,
  referenceDate: Date = new Date()
) {
  const activeConfig: BookingSystemConfig = {
    ...DEFAULT_BOOKING_SYSTEM_CONFIG,
    ...(config || {}),
    tutorId: config?.tutorId || "tutor",
  };
  const slotWeek = getWeekInfoFromDate(parseYYYYMMDD(slotDateStr), toHoChiMinhTime(referenceDate));
  const status = getWeekBookingStatus(slotWeek, referenceDate, activeConfig);
  const serverEpochMs = referenceDate.getTime();
  const serverPermitSignature = status.isOpen
    ? crypto
        .createHmac("sha256", QUIZ_VAULT_KEY)
        .update(`booking_open|${slotDateStr}|${activeConfig.mode}|${serverEpochMs}`)
        .digest("hex")
    : null;
  return {
    isOpen: status.isOpen,
    statusBadge: status.statusBadge,
    statusType: status.statusType,
    message: status.message,
    serverEpochMs,
    serverPermitSignature,
  };
}
