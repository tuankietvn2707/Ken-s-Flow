import type { Express } from "express";
import { registerUtilityRoutes } from "./routes/utilityRoutes.js";
import { registerQuizRoutes } from "./routes/quizRoutes.js";
import { registerCurriculumRoutes } from "./routes/curriculumRoutes.js";
import { registerCalendarRoutes } from "./routes/calendarRoutes.js";

export { createRateLimiter } from "./utils/rateLimiter.js";
export { sanitizeChunkFileId, resolveSafeTempFilePath } from "./utils/uploadSecurity.js";
export {
  normalizeServerQuizText,
  encryptServerVaultPayload,
  decryptServerVaultPayload,
  sealQuizQuestionOnServer,
  sealQuizArrayOnServer,
  unsealQuizQuestionOnServer,
  unsealQuizArrayOnServer,
  checkSingleQuizQuestionOnServer,
  gradeQuizSubmissionOnServer,
  verifyBookingWindowOnServer,
} from "./utils/quizVault.js";

/**
 * Registers all shared API routes onto an Express app instance.
 * Shared by both `/server.ts` (local/Cloud Run) and `/api/index.ts` (Vercel Serverless) — ISS-07.
 */
export function registerApiRoutes(app: Express): void {
  registerUtilityRoutes(app);
  registerQuizRoutes(app);
  registerCurriculumRoutes(app);
  registerCalendarRoutes(app);
}
