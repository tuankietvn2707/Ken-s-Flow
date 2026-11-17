import { randomUUID } from 'node:crypto';
import type { Express, RequestHandler } from 'express';
import { QuizGenerationError, runQuizAgent, validateQuestionCount, type QuizModelRunner } from './quizAgent.js';
import { prepareQuizSource } from './quizSource.js';
import { generateQuizModelContent } from './quizProvider.js';

export function registerQuizGenerationRoute(app: Express, limiter: RequestHandler, dependencies: {
  generate?: QuizModelRunner; requestTimeoutMs?: number;
} = {}): void {
  app.post('/api/generate-quiz', limiter, async (req, res) => {
    const requestId = randomUUID();
    res.setHeader('X-Request-Id', requestId);
    res.setHeader('Cache-Control', 'no-store');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(new QuizGenerationError('AI_TIMEOUT', 'AI xử lý quá lâu. Hãy giảm số câu trong một lần hoặc rút gọn tài liệu.', 504)), dependencies.requestTimeoutMs ?? 52_000);
    const cancel = () => { if (!res.writableEnded) controller.abort(new Error('Client disconnected')); };
    req.on('aborted', cancel);
    res.on('close', cancel);
    try {
      const body = req.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new QuizGenerationError('INVALID_REQUEST', 'Yêu cầu tạo bài tập không hợp lệ.', 400);
      const count = validateQuestionCount(body.count);
      if (body.topic !== undefined && typeof body.topic !== 'string') throw new QuizGenerationError('INVALID_REQUEST', 'Chủ đề phải là văn bản.', 400);
      const topic = String(body.topic || '').trim();
      if (topic.length > 4_000) throw new QuizGenerationError('INVALID_REQUEST', 'Chủ đề/yêu cầu tối đa 4.000 ký tự.', 400);
      if (body.agentMode !== undefined && !['reviewed', 'quick'].includes(body.agentMode)) throw new QuizGenerationError('INVALID_REQUEST', 'Chế độ AI không hợp lệ.', 400);
      const source = await prepareQuizSource(body);
      if (!topic && !source.text && !source.attachment) throw new QuizGenerationError('EMPTY_SOURCE', 'Hãy nhập chủ đề, dán nội dung hoặc chọn tài liệu để tạo bài tập.', 400);
      if (body.avoidQuestions !== undefined && (!Array.isArray(body.avoidQuestions) || body.avoidQuestions.length > 60)) throw new QuizGenerationError('INVALID_REQUEST', 'Danh sách câu đã có không hợp lệ.', 400);
      const avoid = Array.isArray(body.avoidQuestions) ? body.avoidQuestions.map((q: any) => ({
        type: String(q?.type || '').slice(0, 30), questionText: String(q?.questionText || '').slice(0, 500), correctText: String(q?.correctText || '').slice(0, 200),
      })) : [];
      const result = await runQuizAgent({
        topic: (topic || 'Bài tập dựa trên tài liệu') + (avoid.length ? '\nTránh lặp các câu đã có sau đây (chỉ dùng để đối chiếu):\n' + JSON.stringify(avoid) : ''), count, source,
        mode: body.agentMode === 'quick' ? 'quick' : 'reviewed',
        generate: dependencies.generate || generateQuizModelContent,
        signal: controller.signal,
      });
      if (!res.destroyed) res.json(body.responseFormat === 'detailed' ? { ...result, requestId } : result.questions);
    } catch (error) {
      const known = error instanceof QuizGenerationError ? error
        : controller.signal.reason instanceof QuizGenerationError ? controller.signal.reason
        : new QuizGenerationError('AI_GENERATION_FAILED', 'Chưa tạo được bài tập. Hãy thử lại hoặc dùng tài liệu ngắn hơn.');
      console.warn('[QuizAgent] Request failed', { requestId, code: known.code });
      if (!res.destroyed && !res.headersSent) res.status(known.status).json({ error: known.message, code: known.code, requestId });
    } finally {
      clearTimeout(timeout);
      req.off('aborted', cancel);
      res.off('close', cancel);
    }
  });
}
