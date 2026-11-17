import { GoogleGenAI } from '@google/genai';
import OpenAI from 'openai';
import { QuizGenerationError, type QuizModelTask } from './quizAgent.js';

const configured = (values: Array<string | undefined>) => [...new Set(values.map(v => v?.trim()).filter((v): v is string => !!v))];

function aborted(signal: AbortSignal): never {
  if (signal.reason instanceof QuizGenerationError) throw signal.reason;
  throw new QuizGenerationError('AI_TIMEOUT', 'AI xử lý quá lâu. Hãy thử lại với ít câu hoặc tài liệu ngắn hơn.', 504);
}

async function withAttemptTimeout<T>(parent: AbortSignal, operation: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  const relay = () => controller.abort(parent.reason);
  parent.addEventListener('abort', relay, { once: true });
  if (parent.aborted) relay();
  const timer = setTimeout(() => controller.abort(new Error('AI attempt timeout')), 18_000);
  try {
    return await new Promise<T>((resolve, reject) => {
      const onAbort = () => reject(new QuizGenerationError('AI_TIMEOUT', 'AI phản hồi chậm, đang cần thử lại.', 504));
      controller.signal.addEventListener('abort', onAbort, { once: true });
      if (controller.signal.aborted) { onAbort(); return; }
      operation(controller.signal).then(resolve, reject).finally(() => controller.signal.removeEventListener('abort', onAbort));
    });
  } finally {
    clearTimeout(timer);
    parent.removeEventListener('abort', relay);
  }
}

export interface QuizProviderAdapters {
  gemini?: (task: QuizModelTask, key: string, model: string, signal: AbortSignal) => Promise<string>;
  openai?: (task: QuizModelTask, key: string, signal: AbortSignal) => Promise<string>;
}

export async function generateQuizModelContent(task: QuizModelTask, adapters: QuizProviderAdapters = {}): Promise<string> {
  const geminiKeys = configured([process.env.GEMINI_API_KEY, process.env.USER_GEMINI_API_KEY, process.env.GEMINI_API_KEY_2, process.env.GEMINI_API_KEY_BACKUP, process.env.GEMINI_BACKUP_API_KEY]);
  const openaiKeys = configured([process.env.OPENAI_API_KEY, process.env.CHATGPT_API_KEY]);
  if (!geminiKeys.length && !openaiKeys.length) {
    throw new QuizGenerationError('AI_NOT_CONFIGURED', 'Chưa cấu hình API key trên máy chủ. Hãy thêm GEMINI_API_KEY hoặc OPENAI_API_KEY trong phần Secrets/Environment Variables.', 503);
  }
  const models = configured((process.env.AI_QUIZ_GEMINI_MODELS || 'gemini-3.8-flash,gemini-3.5-flash-lite').split(','));
  let lastStatus = 0;
  let attempts = 0;
  // Bound total attempts per role. One slow provider cannot keep the request alive indefinitely.
  for (const key of geminiKeys.slice(0, 2)) {
    for (const model of models.slice(0, 2)) {
      if (task.signal.aborted) aborted(task.signal);
      if (++attempts > 3) break;
      try {
        const text = await withAttemptTimeout(task.signal, async signal => {
          if (adapters.gemini) return adapters.gemini(task, key, model, signal);
          const ai = new GoogleGenAI({ apiKey: key, httpOptions: { timeout: 18_000 } });
          const parts: any[] = [{ text: task.prompt }];
          if (task.source.attachment) parts.push({ inlineData: task.source.attachment });
          const response = await ai.models.generateContent({
            model,
            contents: [{ role: 'user', parts }],
            config: {
              systemInstruction: task.systemInstruction,
              responseMimeType: 'application/json',
              responseJsonSchema: task.schema,
              maxOutputTokens: 12_000,
              abortSignal: signal,
            },
          });
          if (!response.text?.trim()) throw new QuizGenerationError('EMPTY_AI_OUTPUT', 'AI chưa trả được nội dung bài tập.');
          return response.text;
        });
        return text;
      } catch (error: any) {
        lastStatus = Number(error?.status || error?.code) || (error?.code === 'AI_TIMEOUT' ? 504 : 0);
        // Log metadata only: source text, API keys and provider error bodies must not leak.
        console.warn('[QuizAgent] Provider attempt failed', { provider: 'gemini', role: task.role, model, status: lastStatus });
        if (task.signal.aborted) aborted(task.signal);
        if (lastStatus === 401 || lastStatus === 403) break;
      }
    }
  }
  for (const key of openaiKeys.slice(0, 2)) {
    if (task.signal.aborted) aborted(task.signal);
    // ChatCompletions image input cannot preserve PDF/HEIC. Never silently drop the source.
    const attachment = task.source.attachment;
    if (attachment && !['image/jpeg', 'image/png', 'image/webp'].includes(attachment.mimeType)) continue;
    try {
      return await withAttemptTimeout(task.signal, async signal => {
        if (adapters.openai) return adapters.openai(task, key, signal);
        const client = new OpenAI({ apiKey: key, timeout: 18_000, maxRetries: 0 });
        const content: any = attachment ? [
          { type: 'text', text: task.prompt },
          { type: 'image_url', image_url: { url: `data:${attachment.mimeType};base64,${attachment.data}` } },
        ] : task.prompt;
        const completion = await client.chat.completions.create({
          model: process.env.AI_QUIZ_OPENAI_MODEL || 'gpt-4o-mini',
          messages: [{ role: 'system', content: task.systemInstruction }, { role: 'user', content }],
          response_format: { type: 'json_object' },
        }, { signal });
        const text = completion.choices[0]?.message?.content;
        if (!text?.trim()) throw new QuizGenerationError('EMPTY_AI_OUTPUT', 'AI chưa trả được nội dung bài tập.');
        return text;
      });
    } catch (error: any) {
      lastStatus = Number(error?.status) || (error?.code === 'AI_TIMEOUT' ? 504 : 0);
      console.warn('[QuizAgent] Provider attempt failed', { provider: 'openai', role: task.role, status: lastStatus });
      if (task.signal.aborted) aborted(task.signal);
    }
  }
  if (task.source.attachment && !geminiKeys.length) {
    throw new QuizGenerationError('SOURCE_PROVIDER_REQUIRED', 'Nguồn PDF/HEIC cần Gemini API. Hãy cấu hình GEMINI_API_KEY hoặc dán văn bản từ tài liệu.', 503);
  }
  if (lastStatus === 504) aborted(task.signal);
  throw new QuizGenerationError('AI_UNAVAILABLE', lastStatus === 429
    ? 'AI đang hết hạn mức hoặc quá tải. Hãy thử lại sau hoặc kiểm tra hạn mức API.'
    : 'Chưa kết nối được dịch vụ AI. Hãy kiểm tra API key, quyền truy cập model và thử lại.', 503);
}
