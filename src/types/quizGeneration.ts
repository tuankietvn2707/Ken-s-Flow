import type { QuizQuestion } from '../types.js';

export const MAX_AI_QUIZ_QUESTIONS = 50;
export const AI_QUIZ_BATCH_SIZE = 8;
export const MAX_AI_SOURCE_BYTES = 2 * 1024 * 1024;
export const MAX_AI_SOURCE_TEXT_LENGTH = 60_000;

export type QuizAgentMode = 'reviewed' | 'quick';
export interface QuizAgentReport {
  mode: QuizAgentMode;
  reviewStatus: 'reviewed' | 'unavailable' | 'skipped';
  warnings: string[];
  repaired: boolean;
}
export interface GeneratedQuizResponse {
  questions: QuizQuestion[];
  agent: QuizAgentReport;
  requestId: string;
}
