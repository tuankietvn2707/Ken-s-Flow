import type { QuizQuestion } from '../types';
import { AI_QUIZ_BATCH_SIZE, MAX_AI_QUIZ_QUESTIONS, MAX_AI_SOURCE_BYTES, type GeneratedQuizResponse, type QuizAgentMode } from '../types/quizGeneration';

export interface QuizGenerationProgress { completed: number; total: number; }
export interface QuizGenerationInput {
  topic: string;
  sourceText: string;
  file?: { name: string; type: string; data: string } | null;
  count: number;
  mode: QuizAgentMode;
  existingQuestions: QuizQuestion[];
  signal: AbortSignal;
  onBatch: (questions: QuizQuestion[], response: GeneratedQuizResponse) => void;
  onProgress: (progress: QuizGenerationProgress) => void;
}

export function quizQuestionFingerprint(q: QuizQuestion): string {
  return `${q.type}:${q.questionText}:${q.correctText || ''}`.normalize('NFKC').toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
}

export async function readQuizResponse(response: Response): Promise<any> {
  const text = await response.text();
  let data: any;
  try { data = JSON.parse(text); } catch {
    if (response.status === 413) throw new Error('File quá lớn. Hãy dùng tài liệu tối đa 2 MB hoặc dán phần văn bản cần tạo bài.');
    if ([502, 503, 504].includes(response.status)) throw new Error('Máy chủ AI đang bận hoặc xử lý quá lâu. Hãy thử lại với ít câu hơn.');
    throw new Error('Máy chủ chưa trả được dữ liệu bài tập. Hãy thử lại sau; bài đang soạn vẫn được giữ.');
  }
  if (!response.ok) {
    if (response.status === 429) throw new Error('Bạn đã gửi nhiều yêu cầu trong thời gian ngắn. Hãy chờ một phút rồi thử lại.');
    throw new Error(typeof data?.error === 'string' ? data.error : 'Chưa tạo được bài tập. Hãy thử lại.');
  }
  return data;
}

export async function generateQuizInBatches(input: QuizGenerationInput, fetcher: typeof fetch = fetch): Promise<void> {
  if (!Number.isInteger(input.count) || input.count < 1 || input.count > MAX_AI_QUIZ_QUESTIONS) {
    throw new Error(`Số câu hỏi phải từ 1 đến ${MAX_AI_QUIZ_QUESTIONS}.`);
  }
  if (!input.topic.trim() && !input.sourceText.trim() && !input.file) throw new Error('Hãy nhập chủ đề, dán nội dung hoặc chọn file.');
  const fingerprints = new Set(input.existingQuestions.map(quizQuestionFingerprint));
  const avoid = [...input.existingQuestions];
  let completed = 0;
  input.onProgress({ completed, total: input.count });
  while (completed < input.count) {
    input.signal.throwIfAborted();
    const count = Math.min(AI_QUIZ_BATCH_SIZE, input.count - completed);
    const controller = new AbortController();
    let timedOut = false;
    const abort = () => controller.abort(input.signal.reason);
    input.signal.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, 65_000);
    try {
      const response = await fetcher('/api/generate-quiz', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify({
          topic: input.topic.trim(), sourceText: input.sourceText,
          fileData: input.file?.data, fileType: input.file?.type, fileName: input.file?.name,
          count, agentMode: input.mode, responseFormat: 'detailed',
          avoidQuestions: avoid.slice(-60).map(q => ({ type: q.type, questionText: q.questionText.slice(0, 500), correctText: q.correctText?.slice(0, 200) })),
        }),
      });
      const data = await readQuizResponse(response);
      input.signal.throwIfAborted();
      if (!data || !Array.isArray(data.questions) || data.questions.length !== count
        || !data.agent || !Array.isArray(data.agent.warnings)
        || !['reviewed', 'unavailable', 'skipped'].includes(data.agent.reviewStatus)) {
        throw new Error('Kết quả AI chưa đủ câu hoặc sai định dạng. Bài đang soạn vẫn được giữ.');
      }
      const batchFingerprints = new Set<string>();
      const batch = data.questions.map((q: QuizQuestion) => {
        if (!q || !q.questionText?.trim() || !q.type) throw new Error('AI trả về câu hỏi chưa có nội dung. Hãy thử lại.');
        const fingerprint = quizQuestionFingerprint(q);
        if (fingerprints.has(fingerprint) || batchFingerprints.has(fingerprint)) throw new Error('AI tạo câu hỏi trùng với bài đang soạn. Hãy đổi yêu cầu hoặc bổ sung nội dung nguồn.');
        batchFingerprints.add(fingerprint);
        return { ...q, id: crypto.randomUUID() };
      });
      input.signal.throwIfAborted();
      input.onBatch(batch, data);
      batch.forEach(q => { fingerprints.add(quizQuestionFingerprint(q)); avoid.push(q); });
      completed += batch.length;
      input.onProgress({ completed, total: input.count });
    } catch (error) {
      if (input.signal.aborted) throw error;
      if (timedOut) throw new Error('AI xử lý quá lâu. Các câu đã tạo được giữ lại; hãy chọn số câu còn thiếu để bổ sung.');
      throw error;
    } finally {
      clearTimeout(timer);
      input.signal.removeEventListener('abort', abort);
    }
  }
}

export async function readQuizSourceFile(file: File): Promise<{ name: string; type: string; data: string }> {
  if (!file.size || file.size > MAX_AI_SOURCE_BYTES) throw new Error('File dùng tạo bài AI tối đa 2 MB và không được rỗng.');
  const types: Record<string, string> = {
    pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', txt: 'text/plain',
    png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif',
  };
  const extension = file.name.split('.').pop()?.toLowerCase() || '';
  if (!types[extension]) throw new Error('Hãy chọn PDF, DOCX, TXT, JPG, PNG, WebP hoặc HEIC.');
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Không đọc được file.'));
    reader.onerror = reader.onabort = () => reject(new Error('Không đọc được file. Hãy chọn lại file gốc.'));
    reader.readAsDataURL(file);
  });
  return { name: file.name, type: types[extension], data };
}
