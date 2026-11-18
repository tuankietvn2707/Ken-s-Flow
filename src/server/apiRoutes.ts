import type { Express } from "express";
import { registerUtilityRoutes } from "./routes/utilityRoutes";
import { registerQuizRoutes } from "./routes/quizRoutes";
import { registerCurriculumRoutes } from "./routes/curriculumRoutes";

export { createRateLimiter } from "./utils/rateLimiter";
export { sanitizeChunkFileId, resolveSafeTempFilePath } from "./utils/uploadSecurity";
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
} from "./utils/quizVault";

/**
 * Registers all shared API routes onto an Express app instance.
 * Shared by both `/server.ts` (local/Cloud Run) and `/api/index.ts` (Vercel Serverless) — ISS-07.
 */
export function registerApiRoutes(app: Express): void {
  registerUtilityRoutes(app);
  registerQuizRoutes(app);
  registerCurriculumRoutes(app);
}
