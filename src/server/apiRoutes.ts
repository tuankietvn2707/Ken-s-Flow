import type { Express, Request, Response, NextFunction } from "express";
import path from "path";
import crypto from "crypto";
import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import multer from "multer";
import fs from "fs";
import mammoth from "mammoth";
import {
  getWeekInfoFromDate,
  getWeekBookingStatus,
  parseYYYYMMDD,
  toHoChiMinhTime,
} from "../utils/bookingScheduleUtils";
import { DEFAULT_BOOKING_SYSTEM_CONFIG, type BookingSystemConfig } from "../types/booking";

const upload = multer({
  dest: "/tmp/",
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB max per chunk
  },
});

/**
 * In-memory sliding window rate limiter compatible with both Express & Vercel Serverless.
 * Protects AI/TTS/Upload endpoints against quota exhaustion and abuse (ISS-02).
 */
interface RateLimitEntry {
  count: number;
  resetAt: number;
}
const rateLimitStore = new Map<string, RateLimitEntry>();

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || "unknown";
}

export function createRateLimiter(options: { windowMs: number; maxRequests: number; bucket: string }) {
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    // Periodic cleanup of expired entries
    if (rateLimitStore.size > 2000) {
      for (const [k, v] of rateLimitStore.entries()) {
        if (v.resetAt <= now) rateLimitStore.delete(k);
      }
    }

    const clientIp = getClientIp(req);
    const key = `${options.bucket}:${clientIp}`;
    const existing = rateLimitStore.get(key);

    if (!existing || existing.resetAt <= now) {
      rateLimitStore.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }

    if (existing.count >= options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        error: `Bạn đang thao tác quá nhanh. Vui lòng thử lại sau ${retryAfterSec} giây.`,
      });
    }

    existing.count += 1;
    return next();
  };
}

/**
 * Sanitize fileId / path tokens to prevent directory traversal outside /tmp/chunk_uploads (ISS-02).
 */
export function sanitizeChunkFileId(rawFileId: unknown): string {
  const cleaned = String(rawFileId || "").replace(/[^a-zA-Z0-9_-]/g, "");
  return cleaned.slice(0, 120);
}

/**
 * Resolve and verify that a file path is strictly inside /tmp (ISS-02).
 */
export function resolveSafeTempFilePath(rawFilePath: unknown): string | null {
  if (!rawFilePath || typeof rawFilePath !== "string") return null;
  const resolved = path.resolve(rawFilePath);
  const allowedTmpRoot = path.resolve("/tmp");
  if (!resolved.startsWith(allowedTmpRoot + path.sep)) {
    return null;
  }
  return resolved;
}

// ============================================================================
// SERVER-ONLY AES-256-GCM QUIZ VAULT & AUTHORITATIVE GRADING ENGINE
// Replaces any client-recomputable hash (FNV-1a) with authenticated server encryption.
// ============================================================================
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

  // If already sealed and has no plaintext answers, return clean copy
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

function pcmToWav(
  pcmBuffer: Buffer,
  sampleRate: number = 24000,
  numChannels: number = 1,
  bitsPerSample: number = 16
): Buffer {
  const header = Buffer.alloc(44);
  const dataSize = pcmBuffer.length;
  const fileSize = dataSize + 36;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;

  header.write("RIFF", 0);
  header.writeUInt32LE(fileSize, 4);
  header.write("WAVE", 8);

  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);

  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

const invalidGeminiKeys = new Set<string>();
const invalidOpenAIKeys = new Set<string>();

function isFatalAuthKeyError(err: any): boolean {
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    msg.includes("401") ||
    msg.includes("unauthenticated") ||
    msg.includes("account_state_invalid") ||
    msg.includes("deleted or disabled") ||
    msg.includes("api_key_invalid") ||
    msg.includes("api key not valid") ||
    msg.includes("invalid_api_key") ||
    msg.includes("incorrect api key")
  );
}

function isTransientOverloadError(err: any): boolean {
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    msg.includes("503") ||
    msg.includes("429") ||
    msg.includes("unavailable") ||
    msg.includes("overloaded") ||
    msg.includes("resource_exhausted") ||
    msg.includes("quota") ||
    msg.includes("high demand")
  );
}

function summarizeError(err: any): string {
  const raw = String(err?.message || err || "Unknown error");
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) {
      return `${parsed.error.code || ""} ${parsed.error.status || ""}: ${parsed.error.message}`.trim();
    }
  } catch {}
  return raw.length > 180 ? raw.slice(0, 180) + "..." : raw;
}

function getGeminiKeys(): string[] {
  const keys = [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_BACKUP,
    process.env.GEMINI_BACKUP_API_KEY,
    process.env.USER_GEMINI_API_KEY,
  ].filter((k): k is string => !!k && k.trim() !== "" && !invalidGeminiKeys.has(k.trim()));

  return Array.from(new Set(keys.map((k) => k.trim())));
}

function getOpenAIKeys(): string[] {
  const keys = [process.env.OPENAI_API_KEY, process.env.CHATGPT_API_KEY].filter(
    (k): k is string => !!k && k.trim() !== "" && !invalidOpenAIKeys.has(k.trim())
  );

  return Array.from(new Set(keys.map((k) => k.trim())));
}

const ACTIVE_GEMINI_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.1-flash-lite",
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
  "gemini-3.8-pro",
];

interface GenerateOptions {
  prompt: string;
  systemInstruction?: string;
  fileData?: string;
  fileType?: string;
  responseJson?: boolean;
}

async function generateContentWithFallback(options: GenerateOptions): Promise<string> {
  const initialGeminiKeys = getGeminiKeys();
  const initialOpenaiKeys = getOpenAIKeys();

  if (initialGeminiKeys.length === 0 && initialOpenaiKeys.length === 0) {
    throw new Error(
      "Chưa tìm thấy API Key hợp lệ nào! Vui lòng kiểm tra GEMINI_API_KEY hoặc OPENAI_API_KEY trong Environment Variables."
    );
  }

  const errors: string[] = [];

  let contents: any[] = [];
  if (
    options.fileData &&
    options.fileType &&
    (options.fileType.startsWith("image/") || options.fileType === "application/pdf")
  ) {
    let cleanBase64 = options.fileData;
    if (cleanBase64.includes(",")) {
      cleanBase64 = cleanBase64.split(",")[1];
    }
    cleanBase64 = cleanBase64.replace(/\s/g, "").replace(/-/g, "+").replace(/_/g, "/");
    const padNeeded = (4 - (cleanBase64.length % 4)) % 4;
    if (padNeeded > 0) cleanBase64 += "=".repeat(padNeeded);

    contents = [
      {
        role: "user",
        parts: [
          { text: options.prompt },
          { inlineData: { mimeType: options.fileType, data: cleanBase64 } },
        ],
      },
    ];
  } else {
    contents = [
      {
        role: "user",
        parts: [{ text: options.prompt }],
      },
    ];
  }

  for (let pass = 0; pass < 2; pass++) {
    const activeGeminiKeys = getGeminiKeys();
    if (activeGeminiKeys.length === 0) break;

    if (pass > 0) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    let encounteredTransientOverload = false;

    for (let i = 0; i < activeGeminiKeys.length; i++) {
      const key = activeGeminiKeys[i];
      if (invalidGeminiKeys.has(key)) continue;

      try {
        const ai = new GoogleGenAI({
          apiKey: key,
          httpOptions: { headers: { "User-Agent": "aistudio-build" } },
        });

        for (const modelName of ACTIVE_GEMINI_MODELS) {
          try {
            const response = await ai.models.generateContent({
              model: modelName,
              contents,
              config: {
                systemInstruction: options.systemInstruction,
                responseMimeType: options.responseJson ? "application/json" : undefined,
              },
            });

            if (response.text) {
              console.log(`[AI Runner] Gemini Model ${modelName} (Key ${i + 1}) xử lý thành công!`);
              return response.text;
            }
          } catch (modelErr: any) {
            const shortErr = summarizeError(modelErr);
            if (isFatalAuthKeyError(modelErr)) {
              invalidGeminiKeys.add(key);
              console.log(
                `[AI Runner] Bỏ qua Gemini Key ${i + 1} do tài khoản/key không hợp lệ (${shortErr}). Chuyển sang Key tiếp theo...`
              );
              errors.push(`Gemini Key ${i + 1} (Invalid/Disabled): ${shortErr}`);
              break;
            }

            if (isTransientOverloadError(modelErr)) {
              encounteredTransientOverload = true;
            }

            console.log(`[AI Runner] Chuyển model dự phòng từ ${modelName} (Key ${i + 1}): ${shortErr}`);
            if (pass === 0) {
              errors.push(`Gemini ${modelName} (Key ${i + 1}): ${shortErr}`);
            }
          }
        }
      } catch (err: any) {
        const shortErr = summarizeError(err);
        if (isFatalAuthKeyError(err)) {
          invalidGeminiKeys.add(key);
        }
        console.log(`[AI Runner] Gemini Key ${i + 1} gặp lỗi khởi tạo: ${shortErr}`);
        errors.push(`Gemini Key ${i + 1}: ${shortErr}`);
      }
    }

    if (!encounteredTransientOverload) {
      break;
    }
  }

  const activeOpenaiKeys = getOpenAIKeys();
  for (let i = 0; i < activeOpenaiKeys.length; i++) {
    const key = activeOpenaiKeys[i];
    try {
      console.log(
        `[AI Runner] Chuyển hướng dự phòng sang ChatGPT / OpenAI API Key ${i + 1}/${activeOpenaiKeys.length}...`
      );
      const openai = new OpenAI({ apiKey: key });

      let userContent: any = options.prompt;

      if (options.fileData && options.fileType && options.fileType.startsWith("image/")) {
        let cleanBase64 = options.fileData;
        if (cleanBase64.includes(",")) {
          cleanBase64 = cleanBase64.split(",")[1];
        }
        userContent = [
          { type: "text", text: options.prompt },
          {
            type: "image_url",
            image_url: { url: `data:${options.fileType};base64,${cleanBase64}` },
          },
        ];
      }

      const messages: any[] = [];
      if (options.systemInstruction) {
        messages.push({ role: "system", content: options.systemInstruction });
      }
      messages.push({ role: "user", content: userContent });

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages,
        response_format: options.responseJson ? { type: "json_object" } : undefined,
      });

      const text = completion.choices[0]?.message?.content;
      if (text) {
        console.log(`[AI Runner] ChatGPT / OpenAI API xử lý thành công!`);
        return text;
      }
    } catch (err: any) {
      const shortErr = summarizeError(err);
      if (isFatalAuthKeyError(err)) {
        invalidOpenAIKeys.add(key);
      }
      console.log(`[AI Runner] OpenAI Key ${i + 1} không khả dụng: ${shortErr}`);
      errors.push(`OpenAI Key ${i + 1}: ${shortErr}`);
    }
  }

  throw new Error(
    `Hệ thống AI đang bận hoặc các API Key dự phòng đều không khả dụng. Chi tiết: ${errors.join("; ")}`
  );
}

async function generateTTSWithFallback(text: string, gender?: string): Promise<string> {
  const geminiKeys = getGeminiKeys();
  const openaiKeys = getOpenAIKeys();

  const voiceName = gender === "Male" ? "Charon" : "Aoede";
  const errors: string[] = [];

  for (let i = 0; i < geminiKeys.length; i++) {
    const key = geminiKeys[i];
    if (invalidGeminiKeys.has(key)) continue;
    try {
      const ai = new GoogleGenAI({
        apiKey: key,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } },
      });
      const ttsResp = await ai.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });
      const inlineData = ttsResp.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (inlineData?.data) {
        const pcmBuffer = Buffer.from(inlineData.data, "base64");
        const wavBuffer = pcmToWav(pcmBuffer, 24000, 1, 16);
        return wavBuffer.toString("base64");
      }
    } catch (err: any) {
      const shortErr = summarizeError(err);
      if (isFatalAuthKeyError(err)) {
        invalidGeminiKeys.add(key);
      }
      console.log(`[TTS Runner] Gemini TTS Key ${i + 1} chuyển dự phòng: ${shortErr}`);
      errors.push(`Gemini TTS Key ${i + 1}: ${shortErr}`);
    }
  }

  for (let i = 0; i < openaiKeys.length; i++) {
    const key = openaiKeys[i];
    if (invalidOpenAIKeys.has(key)) continue;
    try {
      console.log(`[TTS Runner] Chuyển hướng sang OpenAI TTS dự phòng...`);
      const openai = new OpenAI({ apiKey: key });
      const voice = gender === "Male" ? "onyx" : "alloy";
      const mp3Response = await openai.audio.speech.create({
        model: "tts-1",
        voice,
        input: text,
      });
      const buffer = Buffer.from(await mp3Response.arrayBuffer());
      return buffer.toString("base64");
    } catch (err: any) {
      const shortErr = summarizeError(err);
      if (isFatalAuthKeyError(err)) {
        invalidOpenAIKeys.add(key);
      }
      console.log(`[TTS Runner] OpenAI TTS Key ${i + 1} gặp lỗi: ${shortErr}`);
      errors.push(`OpenAI TTS Key ${i + 1}: ${shortErr}`);
    }
  }

  throw new Error(
    `Không thể khởi tạo âm thanh TTS (tất cả Gemini/ChatGPT API đều quá tải hoặc chưa cấu hình). Chi tiết: ${errors.join("; ")}`
  );
}

/**
 * Registers all shared API routes onto an Express app instance.
 * Shared by both `/server.ts` (local/Cloud Run) and `/api/index.ts` (Vercel Serverless) — ISS-07.
 */
export function registerApiRoutes(app: Express): void {
  const aiRateLimit = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 25,
    bucket: "ai_gen",
  });
  const ttsRateLimit = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 60,
    bucket: "tts",
  });
  const qrRateLimit = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 60,
    bucket: "vietqr",
  });
  const uploadRateLimit = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 120,
    bucket: "upload_chunk",
  });

  // Trusted Server Time Endpoint for Booking Window Enforcement (ISS-08)
  app.get("/api/server-time", (_req: Request, res: Response) => {
    const now = Date.now();
    res.json({
      epochMs: now,
      serverTimeMs: now,
      isoTime: new Date(now).toISOString(),
      timezone: "Asia/Ho_Chi_Minh",
    });
  });

  // VietQR Proxy with strict URL validation & SSRF protection (ISS-02)
  app.get("/api/vietqr-data-url", qrRateLimit, async (req: Request, res: Response) => {
    try {
      const targetUrl = String(req.query.url || "").trim();
      if (!targetUrl) {
        return res.status(400).json({ error: "URL VietQR không hợp lệ" });
      }

      let parsedUrl: URL;
      try {
        parsedUrl = new URL(targetUrl);
      } catch {
        return res.status(400).json({ error: "Định dạng URL VietQR không hợp lệ" });
      }

      if (parsedUrl.protocol !== "https:" || parsedUrl.hostname !== "img.vietqr.io") {
        return res.status(400).json({ error: "Chỉ cho phép tên miền chính thức img.vietqr.io" });
      }

      try {
        const pathMatch = parsedUrl.pathname.match(/\/image\/([^-]+)-([^-]+)-([^.]+)\./i);
        if (pathMatch) {
          const rawBank = pathMatch[1].toLowerCase();
          const accountNo = pathMatch[2];
          const template = pathMatch[3] || "compact2";
          const amount = Number(parsedUrl.searchParams.get("amount") || 0);
          const addInfo = parsedUrl.searchParams.get("addInfo") || "";
          const accountName = parsedUrl.searchParams.get("accountName") || "";

          const binMap: Record<string, string> = {
            icb: "970415",
            vietinbank: "970415",
            vtb: "970415",
            vcb: "970436",
            vietcombank: "970436",
            bidv: "970418",
            vba: "970405",
            agribank: "970405",
            ocb: "970448",
            mb: "970422",
            mbbank: "970422",
            tcb: "970407",
            techcombank: "970407",
            acb: "970416",
            vpb: "970432",
            vpbank: "970432",
            tpb: "970423",
            tpbank: "970423",
            stb: "970403",
            sacombank: "970403",
            hdb: "970437",
            hdbank: "970437",
            vccb: "970454",
            vietcapitalbank: "970454",
            scb: "970429",
            vib: "970441",
            shb: "970443",
            eib: "970431",
            eximbank: "970431",
            msb: "970426",
            seab: "970440",
            seabank: "970440",
            lpb: "970449",
            lpbank: "970449",
            klb: "970452",
            kienlongbank: "970452",
            abb: "970425",
            abbank: "970425",
            nab: "970428",
            namabank: "970428",
            ncb: "970419",
            pvcb: "970412",
            pvcombank: "970412",
            bab: "970409",
            bacabank: "970409",
          };
          const acqId = /^\d{6}$/.test(rawBank) ? rawBank : binMap[rawBank];
          if (acqId) {
            const genRes = await fetch("https://api.vietqr.io/v2/generate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                accountNo,
                accountName: accountName || "CHU TAI KHOAN",
                acqId,
                amount: amount > 0 ? amount : 0,
                addInfo,
                format: "text",
                template,
              }),
            });
            if (genRes.ok) {
              const genData: any = await genRes.json();
              if (genData?.code === "00" && genData?.data?.qrDataURL) {
                return res.json({ dataUrl: genData.data.qrDataURL });
              }
            }
          }
        }
      } catch (genErr) {
        console.warn("VietQR v2/generate fallback to img.vietqr.io:", genErr);
      }

      const response = await fetch(parsedUrl.toString(), {
        redirect: "follow",
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
      });

      if (!response.ok) {
        return res.status(response.status).json({ error: `VietQR status ${response.status}` });
      }

      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("svg") || contentType.includes("xml")) {
        const svgText = await response.text();
        const base64Svg = Buffer.from(svgText).toString("base64");
        return res.json({ dataUrl: `data:image/svg+xml;base64,${base64Svg}` });
      } else {
        const arrayBuffer = await response.arrayBuffer();
        const base64 = Buffer.from(arrayBuffer).toString("base64");
        const mime = contentType.split(";")[0] || "image/png";
        return res.json({ dataUrl: `data:${mime};base64,${base64}` });
      }
    } catch (error: any) {
      console.error("VietQR proxy error:", error);
      res.status(500).json({ error: error.message || "Lỗi tải ảnh VietQR" });
    }
  });

  app.post("/api/generate-quiz", aiRateLimit, async (req: Request, res: Response) => {
    try {
      const { topic, fileData, fileType, count } = req.body || {};

      const parsedCount = count ? parseInt(String(count), 10) : 5;
      const questionCount = Number.isFinite(parsedCount)
        ? Math.min(Math.max(parsedCount, 1), 30)
        : 5;
      const safeTopic = String(topic || "Bài tập tổng hợp").slice(0, 500);

      const systemInstruction = `Bạn là một giáo viên chuyên nghiệp và cực kỳ cẩn thận. Nhiệm vụ của bạn là tạo các câu hỏi bài tập (quiz) chính xác cho học sinh. BẮT BUỘC MỖI CÂU HỎI TẠO RA ĐỀU PHẢI CÓ GIẢI THÍCH ĐÁP ÁN RÕ RÀNG (trường "explanation").
${fileData ? "BẮT BUỘC TUYỆT ĐỐI: Mọi câu hỏi, câu trả lời, từ vựng, ngữ pháp, các câu ví dụ tiếng Anh/tiếng Việt PHẢI được lấy TRỰC TIẾP từ tài liệu/hình ảnh được đính kèm. KHÔNG ĐƯỢC tự bịa ra kiến thức hoặc lấy các câu ví dụ chung chung nằm ngoài tài liệu đính kèm. Bạn phải đọc và phân tích tài liệu đính kèm thật kỹ trước khi tạo câu hỏi." : "Hãy tạo các câu hỏi bám sát theo chủ đề được yêu cầu."}`;

      const prompt = `Bạn là một giáo viên chuyên nghiệp. Hãy tạo đúng chính xác ${questionCount} câu hỏi bài tập (quiz) dựa trên nội dung tài liệu đính kèm hoặc chủ đề được chỉ định: "${safeTopic}".

${fileData ? "QUY TẮC CỰC KỲ QUAN TRỌNG: Hãy phân tích kỹ tài liệu đính kèm và TRỰC TIẾP trích xuất từ vựng, ngữ pháp, câu giao tiếp, hoặc kiến thức trong tài liệu đó để đặt câu hỏi. Không được sử dụng các câu ví dụ chung chung bên ngoài. Đề bài của bạn phải trực tiếp kiểm tra sự hiểu biết của học sinh đối với tài liệu đính kèm này." : ""}

Bạn bắt buộc phải tạo xen kẽ hoặc phân bổ đều giữa các dạng câu hỏi sau đây để học sinh luyện tập phong phú (nếu số câu hỏi ít hơn số dạng thì chọn một số dạng phù hợp):
1. Dạng trắc nghiệm (type: "multiple-choice"): câu hỏi có 4 lựa chọn trong mảng "options", chọn đáp án đúng "correctOptionIndex" theo số thứ tự 0, 1, 2, 3.
2. Dạng điền khuyết câu (type: "fill-blank"): câu hỏi điền từ hoặc cụm từ ngắn vào ô trống. Câu hỏi nên chứa ký tự "..." để biểu thị vị trí trống. Có trường "correctText" chứa đáp án chính xác bằng văn bản.
3. Dạng điền từ vào đoạn văn (type: "cloze"): Một đoạn văn có các chỗ trống được đánh số dạng [1], [2], [3],... Học sinh chọn từ trong hộp từ gợi ý (options) để điền vào. Có trường "clozeAnswers" là một mảng chuỗi chứa đáp án đúng cho từng vị trí theo thứ tự [1], [2], [3],... và trường "options" chứa danh sách tất cả các từ gợi ý để chọn (bao gồm đáp án đúng và một số từ gây nhiễu).
4. Dạng tự luận / ghi âm phát âm (type: "audio"): Câu hỏi yêu cầu học sinh luyện đọc một câu tiếng Anh/tiếng Việt hoặc trình bày phát âm và ghi âm giọng đọc lại.
5. Dạng sắp xếp câu (type: "ordering"): Yêu cầu học sinh sắp xếp các từ xáo trộn thành câu tiếng Anh hoàn chỉnh, đúng ngữ pháp. Đặt câu dịch tiếng Việt trong "questionText" (ví dụ: "Tôi muốn gọi một tách trà."). Đặt câu tiếng Anh hoàn chỉnh chính xác trong "correctText" (ví dụ: "I would like to order a cup of tea."). Đặt danh sách mảng chứa các từ tiếng Anh đơn lẻ của câu đó nhưng đã được xáo trộn ngẫu nhiên vào trường "options" (ví dụ: ["order", "tea.", "I", "like", "would", "a", "of", "to", "cup"]).
6. Dạng nghe và điền (type: "listen-fill"): Câu hỏi âm thanh nghe và điền từ. Học sinh sẽ lắng nghe đoạn âm thanh câu tiếng Anh và gõ lại câu hoàn chỉnh. Đặt câu tiếng Anh hoàn chỉnh trong "correctText" (ví dụ: "Nice to meet you"). Đặt "questionText" là "Lắng nghe và gõ lại câu:". Không cần mảng options.

Trả về KẾT QUẢ DUY NHẤT LÀ MỘT CHUỖI JSON HỢP LỆ (không có markdown formatting, không có backticks, không giải thích).
Bắt buộc trả về đúng cấu trúc mảng JSON gồm chính xác ${questionCount} phần tử câu hỏi. MỌI CÂU HỎI TRONG MẢNG BẮT BUỘC CÓ TRƯỜNG "explanation" chứa lời giải thích tiếng Việt ngắn gọn, dễ hiểu cho đáp án đúng (dùng markdown in đậm **từ khóa** để làm nổi bật). Tuyệt đối không để trống "explanation". Mỗi câu hỏi tuân theo một trong các định dạng mẫu sau:

[
  {
    "type": "multiple-choice",
    "questionText": "Câu hỏi trắc nghiệm...",
    "options": ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"],
    "correctOptionIndex": 0,
    "explanation": "Lý do vì sao **Đáp án A** là lựa chọn chính xác dựa trên ngữ cảnh..."
  },
  {
    "type": "fill-blank",
    "questionText": "The weather is very ... today.",
    "correctText": "hot",
    "explanation": "**hot** là tính từ chỉ thời tiết phù hợp trong câu này."
  },
  {
    "type": "cloze",
    "questionText": "I study English [1] because [2] is interesting.",
    "options": ["every day", "math", "it", "music"],
    "clozeAnswers": ["every day", "it"],
    "explanation": "Vị trí [1] cần trạng từ chỉ thời gian **every day**, vị trí [2] cần đại từ **it** thay thế cho English."
  },
  {
    "type": "audio",
    "questionText": "Hãy luyện đọc to câu sau: 'Learning English is fun and rewarding!'",
    "explanation": "Chú ý phát âm nối âm ở từ **is** và **fun**."
  },
  {
    "type": "ordering",
    "questionText": "Tôi học tiếng Anh mỗi ngày.",
    "correctText": "I study English every day",
    "options": ["English", "every", "study", "I", "day"],
    "explanation": "Cấu trúc Chủ ngữ + Động từ + Tân ngữ: **I study English** + trạng ngữ **every day**."
  },
  {
    "type": "listen-fill",
    "questionText": "Lắng nghe và sắp xếp các từ thành câu đúng:",
    "correctText": "Nice to meet you",
    "options": ["meet", "Nice", "you", "to"],
    "explanation": "Câu tiếng Anh đúng trong đoạn audio là **Nice to meet you**."
  }
]`;

      const rawText = await generateContentWithFallback({
        prompt,
        systemInstruction,
        fileData,
        fileType,
        responseJson: true,
      });

      let quizData;
      try {
        quizData = JSON.parse(rawText);
      } catch {
        const cleanedText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
        quizData = JSON.parse(cleanedText);
      }

      if (!Array.isArray(quizData) && quizData && Array.isArray((quizData as any).questions)) {
        quizData = (quizData as any).questions;
      }

      if (Array.isArray(quizData)) {
        for (const q of quizData) {
          if ((q.type === "listen-fill" || q.type === "audio") && q.correctText && !q.audioData) {
            try {
              q.audioData = await generateTTSWithFallback(q.correctText);
            } catch (e) {
              console.warn("TTS pre-generation failed for quiz question:", e);
            }
          }
        }
      }

      res.json(quizData);
    } catch (error: any) {
      console.error("AI Generation error:", error);
      res.status(500).json({ error: error.message || "Lỗi khi tạo quiz bằng AI" });
    }
  });

  app.post("/api/explain-question", aiRateLimit, async (req: Request, res: Response) => {
    try {
      const { question } = req.body || {};
      if (!question || typeof question !== "object") {
        return res.status(400).json({ error: "Dữ liệu câu hỏi không hợp lệ" });
      }

      const questionText = String(question.questionText || "").slice(0, 1000);
      let correctText = String(question.correctText || "").slice(0, 500);
      if (question.type === "multiple-choice") {
        correctText = question.options
          ? String(question.options[question.correctOptionIndex || 0] || "")
          : "";
      } else if (question.type === "cloze") {
        correctText = (question.clozeAnswers || []).join(", ");
      } else if (question.type === "ordering" || question.type === "listen-fill") {
        correctText = String(question.correctText || "");
      }

      const prompt = `Hãy giải thích ngắn gọn, dễ hiểu và cực kỳ chính xác tại sao đáp án "${correctText}" lại là đáp án đúng cho câu hỏi "${questionText}". 
Yêu cầu:
- Viết bằng tiếng Việt.
- Giải thích theo kiểu kiến thức chung thực tế, tự nhiên và mang tính ứng dụng cao thay vì trích dẫn tài liệu lý thuyết một cách cứng nhắc.
- Rất ngắn gọn (1-3 câu).
- Bạn có thể dùng markdown để in đậm (**text**) hoặc gạch chân (__text__) các từ khóa quan trọng để học sinh dễ nhớ.
- Tuyệt đối không sinh thêm câu hỏi hay đáp án khác, chỉ tập trung giải thích lý do.`;

      const explanation = await generateContentWithFallback({ prompt });

      res.json({ explanation });
    } catch (error: any) {
      console.error("AI Explain error:", error);
      res.status(500).json({ error: error.message || "Lỗi AI" });
    }
  });

  app.post("/api/generate-subtitles", aiRateLimit, async (req: Request, res: Response) => {
    try {
      const { title, context, duration, rawScript } = req.body || {};
      const approxDuration = duration && duration > 5 ? Math.round(Number(duration)) : 60;

      const systemInstruction = `Bạn là một trợ lý AI chuyên gia về phụ đề video bài giảng tiếng Anh (Captions & Subtitles Expert).
Nhiệm vụ của bạn là tạo các câu phụ đề song ngữ (Tiếng Anh + Dịch Tiếng Việt) chuẩn xác, tự nhiên và được canh mốc thời gian (start, end tính bằng giây) phù hợp với video bài giảng hoặc audio nghe.
Nếu người dùng cung cấp kịch bản hoặc tên bài giảng (ví dụ "nav a1 report unit1", "Unit 1: Meeting New Friends", "Daily Activities"), hãy tạo kịch bản đối thoại, bài thuyết trình, hoặc bài đọc tiếng Anh tương ứng chuẩn A1/A2/B1/B2 với ngữ điệu tự nhiên, từ vựng chuẩn xác và lời dịch tiếng Việt dễ hiểu.`;

      const prompt = `Hãy tạo danh sách các câu phụ đề song ngữ (tiếng Anh và dịch tiếng Việt) cho video/audio bài giảng sau:
Tên tệp/Bài giảng: "${String(title || "English Lesson Video").slice(0, 300)}"
${context ? `Bối cảnh / Tài liệu: "${String(context).slice(0, 1000)}"` : ""}
${duration ? `Thời lượng video ước tính: khoảng ${approxDuration} giây` : ""}
${rawScript ? `Nội dung kịch bản gốc của người dùng: """${String(rawScript).slice(0, 10000)}"""` : ""}

YÊU CẦU:
1. Chia thành từng câu hoặc cụm câu ngắn gọn (khoảng 3 - 6 giây mỗi câu).
2. Thời gian bắt đầu (start) và kết thúc (end) tính bằng giây (số thực hoặc số nguyên, ví dụ: 0.5, 4.0, 4.5, 9.0). Các mốc thời gian phải liên tục và tăng dần.
3. "text": Câu tiếng Anh chuẩn xác, tự nhiên.
4. "translation": Bản dịch tiếng Việt tự nhiên, phù hợp với ngữ cảnh bài học.
5. Tạo số lượng câu phù hợp để phủ kín nội dung bài giảng (từ 5 đến 15 câu).

BẮT BUỘC TRẢ VỀ KẾT QUẢ DUY NHẤT LÀ MỘT CHUỖI JSON HỢP LỆ (mảng các object không có markdown backticks, không giải thích bên ngoài):
[
  {
    "id": "cue-1",
    "start": 0.5,
    "end": 4.0,
    "text": "Hello and welcome to our English class!",
    "translation": "Xin chào và chào mừng các em đến với lớp học tiếng Anh!"
  },
  {
    "id": "cue-2",
    "start": 4.5,
    "end": 8.5,
    "text": "Today we are going to explore Unit 1 report.",
    "translation": "Hôm nay chúng ta sẽ cùng tìm hiểu bài báo cáo Unit 1."
  }
]`;

      const rawText = await generateContentWithFallback({
        prompt,
        systemInstruction,
        responseJson: true,
      });

      let cues;
      try {
        cues = JSON.parse(rawText);
      } catch {
        const cleaned = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
        cues = JSON.parse(cleaned);
      }

      if (!Array.isArray(cues) && cues && Array.isArray((cues as any).subtitles)) {
        cues = (cues as any).subtitles;
      } else if (!Array.isArray(cues) && cues && Array.isArray((cues as any).cues)) {
        cues = (cues as any).cues;
      }

      res.json({ cues });
    } catch (error: any) {
      console.error("Generate subtitles error:", error);
      res.status(500).json({ error: error.message || "Lỗi tạo phụ đề tự động bằng AI" });
    }
  });

  app.post("/api/tts", ttsRateLimit, async (req: Request, res: Response) => {
    try {
      const { text, gender } = req.body || {};
      if (!text || typeof text !== "string" || !text.trim()) {
        return res.status(400).json({ error: "Thiếu văn bản cần tạo âm thanh." });
      }
      let resolvedText = text.trim();
      if (resolvedText.startsWith("tts_vault:")) {
        const token = resolvedText.slice("tts_vault:".length);
        const decrypted = decryptServerVaultPayload(token);
        if (!decrypted || typeof decrypted.text !== "string" || !decrypted.text.trim()) {
          return res.status(400).json({ error: "Token âm thanh bảo mật không hợp lệ." });
        }
        resolvedText = decrypted.text.trim();
      } else if (resolvedText.startsWith("tts_prompt:")) {
        try {
          const b64 = resolvedText.slice("tts_prompt:".length);
          resolvedText = decodeURIComponent(Buffer.from(b64, "base64").toString("utf8")).trim();
        } catch {}
      }
      const safeText = resolvedText.slice(0, 1500);
      const audioData = await generateTTSWithFallback(safeText, gender);
      res.json({ audioData });
    } catch (error: any) {
      console.error("TTS error:", error);
      res.status(500).json({ error: error.message || "Lỗi tạo TTS" });
    }
  });

  // ==========================================================================
  // SERVER-SIDE QUIZ SECURITY & GRADING ENDPOINTS (Requirement 2)
  // ==========================================================================
  const quizCheckRateLimit = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 120,
    bucket: "quiz_security",
  });

  app.post("/api/quiz/seal", quizCheckRateLimit, (req: Request, res: Response) => {
    try {
      const { questions } = req.body || {};
      if (!Array.isArray(questions)) {
        return res.status(400).json({ error: "Danh sách câu hỏi không hợp lệ." });
      }
      const sealed = sealQuizArrayOnServer(questions);
      return res.json({ questions: sealed });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || "Lỗi mã hóa bảo mật câu hỏi." });
    }
  });

  app.post("/api/quiz/unseal", quizCheckRateLimit, (req: Request, res: Response) => {
    try {
      const { questions } = req.body || {};
      if (!Array.isArray(questions)) {
        return res.status(400).json({ error: "Danh sách câu hỏi không hợp lệ." });
      }
      const unsealed = unsealQuizArrayOnServer(questions);
      return res.json({ questions: unsealed });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || "Lỗi giải mã câu hỏi." });
    }
  });

  app.post("/api/quiz/check-question", quizCheckRateLimit, (req: Request, res: Response) => {
    try {
      const { question, studentAnswer } = req.body || {};
      if (!question || typeof question !== "object") {
        return res.status(400).json({ error: "Thiếu dữ liệu câu hỏi cần kiểm tra." });
      }
      const result = checkSingleQuizQuestionOnServer(question, studentAnswer);
      return res.json(result);
    } catch (error: any) {
      return res.status(500).json({ error: error.message || "Lỗi kiểm tra đáp án trên máy chủ." });
    }
  });

  app.post("/api/quiz/grade-submission", quizCheckRateLimit, (req: Request, res: Response) => {
    try {
      const { classId, studentId, questions, quizAnswers, answers } = req.body || {};
      const effectiveAnswers = quizAnswers || answers;
      if (!Array.isArray(questions) || !effectiveAnswers || typeof effectiveAnswers !== "object") {
        return res.status(400).json({ error: "Dữ liệu bài nộp không hợp lệ." });
      }
      const result = gradeQuizSubmissionOnServer(
        questions,
        effectiveAnswers,
        String(classId || ""),
        String(studentId || "")
      );
      return res.json(result);
    } catch (error: any) {
      return res.status(500).json({ error: error.message || "Lỗi chấm điểm bài tập trên máy chủ." });
    }
  });

  // ==========================================================================
  // SERVER-SIDE BOOKING WINDOW GATE ENDPOINT (Requirement 3)
  // ==========================================================================
  app.post("/api/booking/verify-window", quizCheckRateLimit, (req: Request, res: Response) => {
    try {
      const { slotDate, date, config } = req.body || {};
      const targetDate = String(slotDate || date || "").trim();
      if (!targetDate || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
        return res.status(400).json({ error: "Ngày đặt lịch không hợp lệ (YYYY-MM-DD)." });
      }
      const result = verifyBookingWindowOnServer(targetDate, config, new Date());
      return res.json(result);
    } catch (error: any) {
      return res.status(500).json({ error: error.message || "Lỗi kiểm tra thời gian mở cổng." });
    }
  });

  // Chunked file upload with path-traversal protection and guaranteed temp file cleanup (ISS-02)
  app.post(
    "/api/upload-chunk",
    uploadRateLimit,
    upload.single("chunk"),
    (req: Request, res: Response) => {
      const chunk = req.file;
      try {
        const { fileId, chunkIndex, totalChunks } = req.body || {};
        const safeFileId = sanitizeChunkFileId(fileId);

        if (!chunk || !safeFileId || chunkIndex === undefined || totalChunks === undefined) {
          return res.status(400).json({ error: "Thiếu dữ liệu chunk hoặc fileId không hợp lệ." });
        }

        const chunkDir = path.resolve("/tmp/chunk_uploads");
        if (!fs.existsSync(chunkDir)) {
          fs.mkdirSync(chunkDir, { recursive: true });
        }

        const targetFilePath = path.join(chunkDir, safeFileId);
        if (!targetFilePath.startsWith(chunkDir + path.sep)) {
          return res.status(400).json({ error: "Đường dẫn tệp tải lên không hợp lệ." });
        }

        const chunkData = fs.readFileSync(chunk.path);
        fs.appendFileSync(targetFilePath, chunkData);

        const isComplete = Number(chunkIndex) === Number(totalChunks) - 1;
        res.json({
          success: true,
          complete: isComplete,
          filePath: isComplete ? targetFilePath : undefined,
        });
      } catch (error: any) {
        console.error("Chunk upload error:", error);
        res.status(500).json({ error: error.message || "Lỗi khi upload chunk" });
      } finally {
        // Always clean up Multer's temporary file even on error (ISS-02)
        if (chunk?.path && fs.existsSync(chunk.path)) {
          try {
            fs.unlinkSync(chunk.path);
          } catch {}
        }
      }
    }
  );

  // Direct base64/text curriculum units extraction endpoint (used on both local & Vercel — ISS-07)
  app.post("/api/extract-curriculum-units", aiRateLimit, async (req: Request, res: Response) => {
    try {
      const { fileData, fileType, fileName, textContent } = req.body || {};

      if (!fileData && !textContent) {
        return res
          .status(400)
          .json({ error: "Không tìm thấy dữ liệu tệp hoặc nội dung văn bản." });
      }

      const isImage =
        (fileType && String(fileType).startsWith("image/")) ||
        (fileName && /\.(jpg|jpeg|png|webp|heic|gif)$/i.test(String(fileName)));

      const prompt = isImage
        ? `Phân tích bức ảnh chụp bìa sách / trang mục lục (Table of Contents) của cuốn sách / giáo trình này và trích xuất toàn bộ danh sách các bài học (units, bài, chương, topic) cùng các mục bài học con (1.1, 1.2, 1.3... hoặc 1A, 1B, 1C...) nếu có.
Nếu ảnh không liệt kê chi tiết mục con, hãy tự động phân tích và tạo từ 2 đến 4 mục bài học con (sub-units) logic, bài bản theo tiến trình sư phạm cho mỗi Unit.
Yêu cầu trả về DUY NHẤT một chuỗi JSON chuẩn chứa MẢNG CÁC ĐỐI TƯỢNG (không bọc trong markdown hay kí tự thừa):
[
  {
    "title": "Unit 1: Introductions & Family",
    "description": "Mô tả ngắn gọn chủ đề của Unit",
    "subUnits": [
      { "title": "1.1 Vocabulary: Family members", "description": "Từ vựng gia đình" },
      { "title": "1.2 Grammar: Present Simple", "description": "Ngữ pháp hiện tại đơn" }
    ]
  }
]
Trả về tối đa 35 bài học.`
        : `Phân tích tài liệu đính kèm (hoặc văn bản) sau đây và trích xuất danh sách các bài học (units, chương, module) kèm các mục bài học con (sub-units 1.1, 1.2, 1.3...):
${textContent ? `\n\nNỘI DUNG VĂN BẢN:\n${String(textContent).slice(0, 100000)}` : ""}

Yêu cầu trả về DUY NHẤT một chuỗi JSON chuẩn chứa MẢNG CÁC ĐỐI TƯỢNG (không bọc trong markdown hay kí tự thừa):
[
  {
    "title": "Unit 1: Getting Started",
    "description": "Mô tả ngắn gọn chủ đề của Unit",
    "subUnits": [
      { "title": "1.1 Vocabulary: Greetings", "description": "Từ vựng khởi động" },
      { "title": "1.2 Grammar: Basic Sentences", "description": "Mẫu câu cơ bản" }
    ]
  }
]
Trả về tối đa 35 bài học.`;

      const rawResult = await generateContentWithFallback({
        prompt,
        systemInstruction:
          "Bạn là chuyên gia sư phạm và trợ lý nhận diện tài liệu, sách giáo trình qua hình ảnh / tệp tin với AI. Hãy đọc kỹ các tiêu đề Unit, chương, mục lục và các bài học nhỏ 1.1, 1.2... và trả về JSON chuẩn xác.",
        fileData: fileData || undefined,
        fileType: fileType || (isImage ? "image/jpeg" : "application/pdf"),
        responseJson: true,
      });

      let cleanJson = rawResult.trim();
      if (cleanJson.startsWith("```json"))
        cleanJson = cleanJson.replace(/^```json/, "").replace(/```$/, "").trim();
      else if (cleanJson.startsWith("```"))
        cleanJson = cleanJson.replace(/^```/, "").replace(/```$/, "").trim();

      let units = JSON.parse(cleanJson);
      if (!Array.isArray(units) && units && Array.isArray((units as any).units)) {
        units = (units as any).units;
      }

      if (!Array.isArray(units) || units.length === 0) {
        return res
          .status(404)
          .json({ error: "Không tìm thấy danh sách bài học nào trong tài liệu/ảnh." });
      }

      return res.json(units);
    } catch (error: any) {
      console.error("Extract curriculum units error:", error);
      res.status(500).json({
        error: error.message || "Lỗi khi trích xuất danh sách bài học bằng AI",
      });
    }
  });

  app.post(
    "/api/extract-curriculum-units-process",
    aiRateLimit,
    async (req: Request, res: Response) => {
      const { filePath: rawFilePath, mimeType, originalname } = req.body || {};
      const safeFilePath = resolveSafeTempFilePath(rawFilePath);

      try {
        if (!safeFilePath || !fs.existsSync(safeFilePath)) {
          return res
            .status(400)
            .json({ error: "Không tìm thấy file tài liệu hợp lệ sau khi upload." });
        }

        const fileNameLower = String(originalname || safeFilePath).toLowerCase();
        const prompt = `Phân tích sách giáo trình/tài liệu đính kèm và trích xuất danh sách các bài học (units, chương) cùng các mục bài học con nhỏ hơn nếu có (ví dụ 1.1, 1.2, 1.3... hoặc 1A, 1B, 1C...).
Yêu cầu trả về DUY NHẤT một chuỗi JSON chuẩn chứa MẢNG CÁC ĐỐI TƯỢNG (không bọc trong markdown hay kí tự thừa).
Mỗi đối tượng Unit có cấu trúc:
{
  "title": "Unit 1: Introductions",
  "description": "Mô tả ngắn gọn chủ đề của Unit đó (1-2 câu)",
  "subUnits": [
    { "title": "1.1 Vocabulary: Daily Greetings", "description": "Từ vựng chào hỏi cơ bản" },
    { "title": "1.2 Grammar: Verb To Be", "description": "Ngữ pháp và cách đặt câu" }
  ]
}
Trả về tối đa 40 bài học.`;

        const isImage =
          (mimeType && String(mimeType).startsWith("image/")) ||
          fileNameLower.endsWith(".jpg") ||
          fileNameLower.endsWith(".jpeg") ||
          fileNameLower.endsWith(".png") ||
          fileNameLower.endsWith(".webp") ||
          fileNameLower.endsWith(".gif");

        if (isImage) {
          const imageBuffer = fs.readFileSync(safeFilePath);
          const base64Data = imageBuffer.toString("base64");
          let imageMime = mimeType || "image/jpeg";
          if (fileNameLower.endsWith(".png")) imageMime = "image/png";
          else if (fileNameLower.endsWith(".webp")) imageMime = "image/webp";
          else if (fileNameLower.endsWith(".gif")) imageMime = "image/gif";
          else if (fileNameLower.endsWith(".jpg") || fileNameLower.endsWith(".jpeg"))
            imageMime = "image/jpeg";

          const rawResult = await generateContentWithFallback({
            prompt,
            systemInstruction:
              "Bạn là chuyên gia sư phạm và trợ lý nhận diện tài liệu, sách giáo trình qua hình ảnh với thị giác AI (Vision). Hãy đọc kỹ các tiêu đề Unit, chương, mục lục và các bài học nhỏ 1.1, 1.2... từ ảnh và định dạng JSON chuẩn xác.",
            fileData: base64Data,
            fileType: imageMime,
            responseJson: true,
          });

          let cleanJson = rawResult.trim();
          if (cleanJson.startsWith("```json"))
            cleanJson = cleanJson.replace(/^```json/, "").replace(/```$/, "").trim();
          else if (cleanJson.startsWith("```"))
            cleanJson = cleanJson.replace(/^```/, "").replace(/```$/, "").trim();

          const units = JSON.parse(cleanJson);
          return res.json(Array.isArray(units) ? units : units.units || []);
        }

        if (fileNameLower.endsWith(".docx")) {
          try {
            const { value: extractedText } = await mammoth.extractRawText({ path: safeFilePath });
            if (extractedText && extractedText.trim().length > 20) {
              const rawResult = await generateContentWithFallback({
                prompt: `${prompt}\n\nNỘI DUNG TÀI LIỆU:\n${extractedText.slice(0, 150000)}`,
                systemInstruction:
                  "Bạn là chuyên gia sư phạm phân tích giáo trình và cấu trúc bài giảng.",
                responseJson: true,
              });

              let cleanJson = rawResult.trim();
              if (cleanJson.startsWith("```json"))
                cleanJson = cleanJson.replace(/^```json/, "").replace(/```$/, "").trim();
              else if (cleanJson.startsWith("```"))
                cleanJson = cleanJson.replace(/^```/, "").replace(/```$/, "").trim();

              const units = JSON.parse(cleanJson);
              return res.json(Array.isArray(units) ? units : units.units || []);
            }
          } catch (docxErr: any) {
            console.warn("[AI Extract] Mammoth error:", docxErr);
          }
        }

        if (
          fileNameLower.endsWith(".txt") ||
          fileNameLower.endsWith(".md") ||
          fileNameLower.endsWith(".csv") ||
          fileNameLower.endsWith(".json") ||
          fileNameLower.endsWith(".rtf")
        ) {
          const fileText = fs.readFileSync(safeFilePath, "utf-8");
          if (fileText && fileText.trim().length > 10) {
            const rawResult = await generateContentWithFallback({
              prompt: `${prompt}\n\nNỘI DUNG TÀI LIỆU:\n${fileText.slice(0, 150000)}`,
              systemInstruction:
                "Bạn là chuyên gia sư phạm phân tích giáo trình và cấu trúc bài giảng.",
              responseJson: true,
            });

            let cleanJson = rawResult.trim();
            if (cleanJson.startsWith("```json"))
              cleanJson = cleanJson.replace(/^```json/, "").replace(/```$/, "").trim();
            else if (cleanJson.startsWith("```"))
              cleanJson = cleanJson.replace(/^```/, "").replace(/```$/, "").trim();

            const units = JSON.parse(cleanJson);
            return res.json(Array.isArray(units) ? units : units.units || []);
          }
        }

        const geminiKeys = getGeminiKeys();
        if (geminiKeys.length === 0) {
          throw new Error("Không tìm thấy Gemini API Key.");
        }

        let lastError: any = null;
        for (let k = 0; k < geminiKeys.length; k++) {
          const currentKey = geminiKeys[k];
          const ai = new GoogleGenAI({
            apiKey: currentKey,
            httpOptions: { headers: { "User-Agent": "aistudio-build" } },
          });

          let remoteFileName = "";
          try {
            const uploadResult = await ai.files.upload({
              file: safeFilePath,
              config: {
                mimeType: "application/pdf",
              },
            });

            remoteFileName = uploadResult.name;
            const fileUri = uploadResult.uri;

            let uploadedFile = await ai.files.get({ name: remoteFileName });
            let attempts = 0;
            while (uploadedFile.state === "PROCESSING" && attempts < 30) {
              await new Promise((resolve) => setTimeout(resolve, 2000));
              uploadedFile = await ai.files.get({ name: remoteFileName });
              attempts++;
            }

            if (uploadedFile.state === "FAILED") {
              throw new Error("Xử lý file thất bại trên hệ thống Gemini.");
            }

            let response: any = null;
            for (const modelName of ACTIVE_GEMINI_MODELS) {
              try {
                response = await ai.models.generateContent({
                  model: modelName,
                  contents: [
                    {
                      role: "user",
                      parts: [
                        { fileData: { fileUri, mimeType: "application/pdf" } },
                        { text: prompt },
                      ],
                    },
                  ],
                  config: {
                    responseMimeType: "application/json",
                  },
                });
                if (response && response.text) break;
              } catch (modelErr: any) {
                if (isFatalAuthKeyError(modelErr)) {
                  invalidGeminiKeys.add(currentKey);
                  break;
                }
              }
            }

            try {
              if (remoteFileName) {
                await ai.files.delete({ name: remoteFileName });
              }
            } catch {}

            if (response && response.text) {
              let cleanText = response.text.trim();
              if (cleanText.startsWith("```json"))
                cleanText = cleanText.replace(/^```json/, "").replace(/```$/, "").trim();
              else if (cleanText.startsWith("```"))
                cleanText = cleanText.replace(/^```/, "").replace(/```$/, "").trim();

              const units = JSON.parse(cleanText);
              return res.json(Array.isArray(units) ? units : units.units || []);
            }
          } catch (keyErr: any) {
            lastError = keyErr;
            if (isFatalAuthKeyError(keyErr)) {
              invalidGeminiKeys.add(currentKey);
            }
            try {
              if (remoteFileName) {
                await ai.files.delete({ name: remoteFileName });
              }
            } catch {}
          }
        }

        throw lastError || new Error("Không thể phân tích tài liệu bằng các API Key khả dụng.");
      } catch (error: any) {
        console.error("Extract curriculum error:", error);
        let errorMsg = error.message || "Lỗi khi phân tích giáo trình";
        if (
          errorMsg.includes("invalid argument") ||
          errorMsg.includes("no pages") ||
          errorMsg.includes("Unsupported MIME type")
        ) {
          errorMsg =
            "AI không thể đọc định dạng file này (hoặc file PDF bị lỗi/không có nội dung). Vui lòng thử dùng file PDF chuẩn hoặc file Word (.docx), file Text (.txt).";
        }
        res.status(500).json({ error: errorMsg });
      } finally {
        if (safeFilePath && fs.existsSync(safeFilePath)) {
          try {
            fs.unlinkSync(safeFilePath);
          } catch {}
        }
      }
    }
  );

  app.post("/api/generate-unit-subunits", aiRateLimit, async (req: Request, res: Response) => {
    try {
      const { unitTitle, unitDescription, curriculumTitle, levelOrCategory, count } =
        req.body || {};
      if (!unitTitle) {
        return res.status(400).json({ error: "Tiêu đề Unit không được để trống" });
      }

      const numSubUnits = count ? Math.min(Math.max(parseInt(String(count), 10), 2), 8) : 4;
      const unitNumberMatch = String(unitTitle).match(/(?:Unit|Chương|Bài|Module)\s*(\d+)/i);
      const unitPrefix = unitNumberMatch ? unitNumberMatch[1] : "1";

      const prompt = `Bạn là một chuyên gia thiết kế giáo trình bài giảng chuẩn quốc tế.
Hãy phân tích bài học:
- Giáo trình: "${curriculumTitle || "Tiếng Anh tổng quát"}" (${levelOrCategory || "A1-B2"})
- Bài học / Unit chính: "${unitTitle}"
- Mô tả Unit: "${unitDescription || "Chưa có mô tả"}"

Hãy chia nhỏ Unit này thành đúng ${numSubUnits} mục bài học con (sub-units) logic, bài bản theo tiến trình sư phạm (ví dụ: Từ vựng & Khởi động, Ngữ pháp trọng tâm, Kỹ năng Nghe/Đọc, Thực hành Nói/Viết hoặc Luyện tập).

Định dạng đánh số tiêu đề các mục con bắt đầu bằng "${unitPrefix}.1", "${unitPrefix}.2", "${unitPrefix}.3", "${unitPrefix}.4"... (hoặc nếu là giáo trình Cambridge/Oxford thì "1A", "1B"...).

Yêu cầu trả về DUY NHẤT một chuỗi JSON chuẩn chứa MẢNG CÁC ĐỐI TƯỢNG (không có markdown hay ký tự thừa):
[
  {
    "title": "${unitPrefix}.1 Vocabulary & Warm-up: ...",
    "description": "Mô tả ngắn gọn nội dung trọng tâm của mục này (1 câu)"
  },
  {
    "title": "${unitPrefix}.2 Grammar Focus: ...",
    "description": "Mô tả ngắn cấu trúc ngữ pháp và điểm cần nhớ"
  }
]`;

      const rawResult = await generateContentWithFallback({
        prompt,
        systemInstruction:
          "Bạn là chuyên gia sư phạm phân tích và thiết kế khung chương trình bài giảng chi tiết.",
        responseJson: true,
      });

      let cleanJson = rawResult.trim();
      if (cleanJson.startsWith("```json"))
        cleanJson = cleanJson.replace(/^```json/, "").replace(/```$/, "").trim();
      else if (cleanJson.startsWith("```"))
        cleanJson = cleanJson.replace(/^```/, "").replace(/```$/, "").trim();

      const subUnits = JSON.parse(cleanJson);
      return res.json({
        subUnits: Array.isArray(subUnits) ? subUnits : subUnits.subUnits || [],
      });
    } catch (error: any) {
      console.error("Generate unit sub-units error:", error);
      res.status(500).json({ error: error.message || "Lỗi khi AI tạo mục con cho Unit" });
    }
  });

  app.post(
    "/api/generate-all-curriculum-subunits",
    aiRateLimit,
    async (req: Request, res: Response) => {
      try {
        const { curriculumTitle, levelOrCategory, units } = req.body || {};
        if (!Array.isArray(units) || units.length === 0) {
          return res.status(400).json({ error: "Danh sách units không hợp lệ" });
        }

        const prompt = `Bạn là chuyên gia thiết kế giáo trình sư phạm.
Giáo trình: "${curriculumTitle || "Tài liệu học tập"}" (${levelOrCategory || "Tổng quát"})
Danh sách ${units.length} Unit cần phân nhỏ thành các mục con (1.1, 1.2, 1.3...):
${units
  .slice(0, 40)
  .map((u: any, idx: number) => `${idx + 1}. ID: "${u.id}", Tiêu đề: "${u.title}", Mô tả: "${u.description || ""}"`)
  .join("\n")}

Hãy tạo từ 2 đến 4 mục bài học con (sub-units) logic, phù hợp cho MỖI Unit trên.
Định dạng đánh số: Với Unit n, các mục con là "n.1 Tên mục", "n.2 Tên mục"...

Yêu cầu trả về DUY NHẤT một chuỗi JSON chuẩn chứa MẢNG CÁC ĐỐI TƯỢNG tương ứng với từng Unit (không markdown hay ký tự thừa):
[
  {
    "id": "ID tương ứng của Unit",
    "subUnits": [
      { "title": "1.1 Từ vựng & Khởi động", "description": "Mô tả ngắn" },
      { "title": "1.2 Ngữ pháp trọng tâm", "description": "Mô tả ngắn" }
    ]
  }
]`;

        const rawResult = await generateContentWithFallback({
          prompt,
          systemInstruction: "Bạn là chuyên gia giáo dục và phân rã bài giảng sư phạm.",
          responseJson: true,
        });

        let cleanJson = rawResult.trim();
        if (cleanJson.startsWith("```json"))
          cleanJson = cleanJson.replace(/^```json/, "").replace(/```$/, "").trim();
        else if (cleanJson.startsWith("```"))
          cleanJson = cleanJson.replace(/^```/, "").replace(/```$/, "").trim();

        const result = JSON.parse(cleanJson);
        return res.json({
          unitsWithSubUnits: Array.isArray(result) ? result : result.unitsWithSubUnits || [],
        });
      } catch (error: any) {
        console.error("Generate all curriculum sub-units error:", error);
        res.status(500).json({ error: error.message || "Lỗi khi AI tạo mục con cho giáo trình" });
      }
    }
  );

  app.post("/api/generate-material-toc", aiRateLimit, async (req: Request, res: Response) => {
    try {
      const { materialTitle, pagesSample, totalPages } = req.body || {};
      if (!Array.isArray(pagesSample) || pagesSample.length === 0) {
        return res.status(400).json({ error: "Dữ liệu mẫu trang sách không hợp lệ" });
      }

      const prompt = `Bạn là chuyên gia phân tích cấu trúc sách giáo trình học thuật chuẩn quốc tế (như Oxford Navigate, English File, Cambridge, Family & Friends, SGK Tiếng Anh, Toán học...).
Giáo trình: "${materialTitle || "Tài liệu học tập"}" (Tổng cộng ${totalPages || pagesSample.length} trang).

Dưới đây là trích xuất văn bản tiêu đề và mở đầu từng trang trong sách:
${pagesSample
  .slice(0, 200)
  .map(
    (p: any) =>
      `[Trang ${p.pageNumber}]: ${String(p.textSample || "")
        .replace(/\s+/g, " ")
        .substring(0, 320)}`
  )
  .join("\n")}

QUY TẮC PHÂN CẤP & ĐỊNH DẠNG MỤC LỤC CHÍNH XÁC 100%:
1. LEVEL 1 (UNIT LỚN / CHƯƠNG LỚN / PHẦN CHÍNH):
   - BẮT BUỘC ĐỊNH DẠNG VIẾT HOA TOÀN BỘ (CAPSLOCK) TỰA ĐỀ LỚN.
   - Ví dụ: "UNIT 1: FRIENDS AND FAMILY", "STARTER UNIT: HELLO", "UNIT 2: PLACES AND BUILDINGS", "CHƯƠNG 1: ĐẠI SỐ TUYẾN TÍNH", "REVIEW 1-2", "GRAMMAR REFERENCE", "VOCABULARY BANK", "WRITING BANK", "AUDIOSCRIPTS".
   - Gán level = 1.

2. LEVEL 2 (TOPIC NHỎ / BÀI HỌC CON / BÀI GIẢNG CỤ THỂ):
   - Định dạng chuẩn bài học (Title Case): Ví dụ "1.1 On business or on holiday?", "1.2 Where are you from?", "6.1 In the city", "6.3 Has each flat got a kitchen?", "Lesson 1: Introduction", "Phần 1.2: Phương trình bậc hai".
   - Gán level = 2.

3. QUY TẮC LỌC BỎ RÁC (TUYỆT ĐỐI TUÂN THỦ):
   - TUYỆT ĐỐI KHÔNG LẤY các mã số bài tập nhỏ, câu hỏi hoặc yêu cầu làm bài như: "1a", "1b", "2a", "2b", "3c", "4d", "7a", "7b", "1/1)))", "1a 1/1))) Listen and read", "7a Complete the conversation...", "1a 1", "7a 1".
   - TUYỆT ĐỐI KHÔNG LẤY các câu lệnh thông thường: "Listen and read", "Work in pairs", "Complete the table", "Write sentences", "Check your answers", "Grammar focus box".
   - Mỗi trang bắt đầu của một bài học chỉ trích xuất duy nhất 1 tiêu đề chính (Unit hoặc Topic đại diện), KHÔNG lấy nhiều mục vụn vặt trên cùng một trang.

4. Gán chính xác số trang bắt đầu (pageNumber) theo số trang thực tế trong tài liệu.

Yêu cầu trả về DUY NHẤT một chuỗi JSON chuẩn chứa MẢNG CÁC ĐỐI TƯỢNG (không có giải thích, không có markdown):
[
  {
    "id": "toc-1",
    "title": "UNIT 1: FRIENDS AND FAMILY",
    "pageNumber": 4,
    "level": 1
  },
  {
    "id": "toc-2",
    "title": "1.1 On business or on holiday?",
    "pageNumber": 4,
    "level": 2
  }
]`;

      const rawResult = await generateContentWithFallback({
        prompt,
        systemInstruction:
          "Bạn là AI chuyên gia phân tích cấu trúc mục lục giáo trình sách giáo khoa (Table of Contents / Units / Lessons) với tiêu đề Level 1 viết hoa toàn bộ CAPSLOCK, phân cấp rõ ràng Unit lớn và Topic nhỏ, loại bỏ 100% các bài tập vụn vặt.",
        responseJson: true,
      });

      let cleanJson = rawResult.trim();
      if (cleanJson.startsWith("```json"))
        cleanJson = cleanJson.replace(/^```json/, "").replace(/```$/, "").trim();
      else if (cleanJson.startsWith("```"))
        cleanJson = cleanJson.replace(/^```/, "").replace(/```$/, "").trim();

      const result = JSON.parse(cleanJson);
      const rawTocItems: any[] = Array.isArray(result) ? result : result.toc || result.items || [];

      const bannedPrefixes =
        /^(?:\d+[a-z]|\d+\/\d+|\b(?:listen|complete|work\s+with|practise|read|match|tick|circle|choose|write|check)\b)/i;
      const sanitizedToc: any[] = [];
      const seenTitles = new Set<string>();

      for (let i = 0; i < rawTocItems.length; i++) {
        const item = rawTocItems[i];
        let title = String(item.title || "")
          .trim()
          .replace(/[\r\n]+/g, " ");
        if (!title || title.length < 3) continue;

        if (
          bannedPrefixes.test(title) &&
          !/^(?:unit|chapter|chương|lesson|bài\s+\d|\d+\.\d+)/i.test(title)
        ) {
          continue;
        }

        let level = parseInt(item.level, 10) || 2;
        const isUnit =
          /^(?:unit\s+\d+|starter\s+unit|chapter\s+|chương\s+|module\s+|review\s+|grammar\s+reference|vocabulary\s+bank|wordlist|audioscripts?)/i.test(
            title
          );
        if (isUnit) {
          level = 1;
          title = title.toUpperCase();
        }

        const dedupeKey = `${title.toLowerCase()}-${item.pageNumber}`;
        if (!seenTitles.has(dedupeKey)) {
          seenTitles.add(dedupeKey);
          sanitizedToc.push({
            id: item.id || `toc-${sanitizedToc.length + 1}-${item.pageNumber || 1}`,
            title,
            pageNumber: parseInt(item.pageNumber, 10) || 1,
            level,
          });
        }
      }

      return res.json({ toc: sanitizedToc });
    } catch (error: any) {
      console.error("Generate material TOC error:", error);
      res.status(500).json({ error: error.message || "Lỗi khi AI nhận diện mục lục sách" });
    }
  });
}
