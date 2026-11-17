import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { QuizGenerationError, parseQuizJson, runQuizAgent, validateGeneratedQuiz, validateQuestionCount, type QuizModelTask } from '../src/server/ai/quizAgent';
import { cleanSourceText, prepareQuizSource } from '../src/server/ai/quizSource';
import { generateQuizModelContent } from '../src/server/ai/quizProvider';
import { generateQuizInBatches, readQuizResponse, readQuizSourceFile } from '../src/services/quizGenerationService';
import { MAX_AI_SOURCE_BYTES } from '../src/types/quizGeneration';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QuizAgentControls } from '../src/components/homework/QuizAgentControls';

const mc = (n = 1) => ({ type: 'multiple-choice' as const, questionText: `Question ${n}: choose the correct word.`, options: ['am', 'is', 'are', 'be'], correctOptionIndex: 1, explanation: 'Chủ ngữ số ít dùng is.' });
const json = (n = 1) => JSON.stringify({ questions: [mc(n)] });
const signal = () => new AbortController().signal;
const modelTask = (): QuizModelTask => ({ role: 'author', prompt: 'Return JSON', systemInstruction: 'JSON', source: { text: 'SOURCE' }, schema: {}, signal: signal() });

test('counts accept the advertised 50, and reject fractions, overflow and invalid values', () => {
  assert.equal(validateQuestionCount(50), 50);
  assert.equal(validateQuestionCount('8'), 8);
  for (const value of [0, 51, -1, 1.2, '5x', null, true, NaN]) assert.throws(() => validateQuestionCount(value));
});

test('parses fenced JSON, wrapped questions and legacy array without eval', () => {
  assert.equal(validateGeneratedQuiz(parseQuizJson('```json\n' + json() + '\n```'), 1).length, 1);
  assert.equal(validateGeneratedQuiz(parseQuizJson('Here is the result: ' + JSON.stringify([mc()])), 1).length, 1);
  assert.throws(() => parseQuizJson('{"questions":['));
});

test('rejects wrong counts, bad answer indices, duplicate/blank choices, missing explanations and types', () => {
  for (const value of [
    [], [{ ...mc(), correctOptionIndex: 4 }], [{ ...mc(), options: ['a', 'a', 'c', 'd'] }],
    [{ ...mc(), options: ['', 'b', 'c', 'd'] }], [{ ...mc(), explanation: '' }], [{ ...mc(), type: 'unknown' }],
  ]) assert.throws(() => validateGeneratedQuiz(value, 1));
  assert.throws(() => validateGeneratedQuiz([mc(), mc()], 2));
});

test('grammatical choices preserve meaningful apostrophes', () => {
  const q = { ...mc(), options: ['its', "it's", 'their', "they're"] };
  assert.equal(validateGeneratedQuiz([q], 1)[0].options?.length, 4);
});

test('validates all seven question types and drops untrusted extra fields', () => {
  const qs = [mc(),
    { type: 'fill-blank', questionText: 'She ... a student.', correctText: 'is', explanation: 'Chủ ngữ số ít.' },
    { type: 'cloze', questionText: 'I [1] English [2].', options: ['study', 'daily', 'eat'], clozeAnswers: ['study', 'daily'], explanation: 'Động từ và trạng từ.' },
    { type: 'ordering', questionText: 'Tôi học tiếng Anh.', options: ['I', 'study', 'English'], correctText: 'I study English', explanation: 'Trật tự SVO.' },
    { type: 'listen-fill', questionText: 'Listen and write.', correctText: 'Nice to meet you', explanation: 'Câu chào.' },
    { type: 'essay', questionText: 'Describe your home.', explanation: 'Nêu vị trí, số phòng, cảm nhận.' },
    { type: 'audio', questionText: 'Read: Hello, how are you?', explanation: 'Chú ý nối âm.' },
  ].map(q => ({ ...q, audioData: 'malicious-url', id: '__proto__', extra: 'ignored' }));
  const validated = validateGeneratedQuiz(qs, 7);
  assert.equal(validated.length, 7);
  assert.notEqual(validated[3].options?.join(' '), 'I study English');
  assert.equal('audioData' in validated[0], false);
  assert.equal('extra' in validated[0], false);
});

test('rejects mismatching cloze markers and impossible ordering tokens', () => {
  assert.throws(() => validateGeneratedQuiz([{ type: 'cloze', questionText: 'I [2] English.', options: ['study'], clozeAnswers: ['study'], explanation: 'Test' }], 1));
  assert.throws(() => validateGeneratedQuiz([{ type: 'ordering', questionText: 'Sắp xếp', options: ['I', 'swim'], correctText: 'I study', explanation: 'Test' }], 1));
});

test('uses pasted text and TXT content as real source, including Vietnamese', async () => {
  const text = 'Bài học: I enjoy reading books.';
  const source = await prepareQuizSource({ sourceText: '<p>Gợi ý bổ sung</p>', fileData: 'data:text/plain;charset=utf-8;base64,' + Buffer.from(text).toString('base64'), fileType: 'text/plain' });
  assert.match(source.text, /Gợi ý bổ sung/);
  assert.match(source.text, /Bài học: I enjoy reading books/);
  assert.equal(source.attachment, undefined);
  assert.equal(cleanSourceText('a < b and c > d'), 'a < b and c > d');
});

test('preserves PDF and image bytes for the model; infers absent browser MIME types', async () => {
  const pdf = Buffer.from('%PDF-1.7\nfixture').toString('base64');
  const source = await prepareQuizSource({ fileData: pdf, fileName: 'lesson.pdf', fileType: '' });
  assert.equal(source.attachment?.mimeType, 'application/pdf');
  assert.equal(source.attachment?.data, pdf);
  await assert.rejects(() => prepareQuizSource({ fileData: Buffer.from('not pdf').toString('base64'), fileName: 'bad.pdf' }));
});

test('DOCX content is extracted and actually included in the source prompt', async () => {
  const bytes = readFileSync(new URL('./fixtures/quiz-source.docx', import.meta.url));
  const source = await prepareQuizSource({ fileData: bytes.toString('base64'), fileName: 'lesson.docx' });
  assert.match(source.text, /Bài học Word: I enjoy reading books/);
  assert.equal(source.attachment, undefined);
});

test('invalid, unsupported, empty Word and oversized sources fail before any AI call', async () => {
  await assert.rejects(() => prepareQuizSource({ fileData: '%%%%', fileType: 'text/plain' }));
  await assert.rejects(() => prepareQuizSource({ sourceText: 'x'.repeat(60_001) }), (e: any) => e.status === 413);
  await assert.rejects(() => prepareQuizSource({ fileData: Buffer.from('word').toString('base64'), fileName: 'bad.docx' }));
  await assert.rejects(() => prepareQuizSource({ fileData: 'YQ==', fileName: 'bad.exe' }));
  await assert.rejects(() => readQuizSourceFile({ size: MAX_AI_SOURCE_BYTES + 1, name: 'large.pdf' } as File));
});

test('agent runs author then independent reviewer with the original source', async () => {
  const calls: QuizModelTask[] = [];
  const result = await runQuizAgent({ topic: 'A1', count: 1, source: { text: 'ONLY SOURCE' }, mode: 'reviewed', signal: signal(),
    generate: async task => { calls.push(task); return json(); } });
  assert.deepEqual(calls.map(c => c.role), ['author', 'reviewer']);
  assert.match(calls[1].prompt, /ONLY SOURCE/);
  assert.equal(result.agent.reviewStatus, 'reviewed');
});

test('agent repairs a malformed draft once before reviewing', async () => {
  const roles: string[] = [];
  const result = await runQuizAgent({ topic: 'A1', count: 1, source: { text: '' }, mode: 'reviewed', signal: signal(),
    generate: async task => { roles.push(task.role); return task.role === 'author' ? '{bad JSON' : json(); } });
  assert.deepEqual(roles, ['author', 'repair', 'reviewer']);
  assert.equal(result.agent.repaired, true);
});

test('invalid repair never returns incomplete exercises as a successful result', async () => {
  let calls = 0;
  await assert.rejects(() => runQuizAgent({ topic: 'A1', count: 1, source: { text: '' }, mode: 'reviewed', signal: signal(),
    generate: async () => { calls++; return '{bad'; } }));
  assert.equal(calls, 2);
});

test('unavailable reviewer preserves a valid draft and clearly marks it unreviewed', async () => {
  const result = await runQuizAgent({ topic: 'A1', count: 1, source: { text: '' }, mode: 'reviewed', signal: signal(),
    generate: async task => { if (task.role === 'reviewer') throw new Error('429'); return json(); } });
  assert.equal(result.questions.length, 1);
  assert.equal(result.agent.reviewStatus, 'unavailable');
  assert.ok(result.agent.warnings.length);
});

test('quick mode avoids the additional review call and cancellation stops work', async () => {
  let calls = 0;
  await runQuizAgent({ topic: 'A1', count: 1, source: { text: '' }, mode: 'quick', signal: signal(), generate: async () => { calls++; return json(); } });
  assert.equal(calls, 1);
  const c = new AbortController(); c.abort();
  await assert.rejects(() => runQuizAgent({ topic: 'A1', count: 1, source: { text: '' }, mode: 'quick', signal: c.signal, generate: async () => { calls++; return json(); } }));
  assert.equal(calls, 1);
});

test('provider switches models after 404 and keys after 403 without losing source', async () => {
  const old = { ...process.env };
  try {
    process.env.GEMINI_API_KEY = 'local-test-a'; process.env.USER_GEMINI_API_KEY = 'local-test-b';
    const calls: string[] = [];
    const result = await generateQuizModelContent(modelTask(), { gemini: async (task, key, model) => {
      assert.equal(task.source.text, 'SOURCE'); calls.push(`${key}:${model}`);
      if (calls.length === 1) throw { status: 404 };
      if (key === 'local-test-a') throw { status: 403 };
      return json();
    } });
    assert.ok(result); assert.equal(calls.length, 3);
  } finally { for (const k of Object.keys(process.env)) if (!(k in old)) delete process.env[k]; Object.assign(process.env, old); }
});

test('provider uses OpenAI fallback for text but never discards PDF input', async () => {
  const old = { ...process.env };
  try {
    for (const key of ['GEMINI_API_KEY','USER_GEMINI_API_KEY','GEMINI_API_KEY_2','GEMINI_API_KEY_BACKUP','GEMINI_BACKUP_API_KEY']) delete process.env[key];
    process.env.OPENAI_API_KEY = 'local-test';
    let calls = 0;
    const adapters = { openai: async () => { calls++; return json(); } };
    assert.ok(await generateQuizModelContent(modelTask(), adapters));
    const task = modelTask(); task.source.attachment = { mimeType: 'application/pdf', data: 'JVBERi0=' };
    await assert.rejects(() => generateQuizModelContent(task, adapters), (e: any) => e.code === 'SOURCE_PROVIDER_REQUIRED');
    assert.equal(calls, 1);
  } finally { for (const k of Object.keys(process.env)) if (!(k in old)) delete process.env[k]; Object.assign(process.env, old); }
});

test('HTML timeout responses become actionable messages rather than JSON parse errors', async () => {
  await assert.rejects(() => readQuizResponse(new Response('<html>timeout</html>', { status: 504 })), /xử lý quá lâu/);
  await assert.rejects(() => readQuizResponse(new Response('too large', { status: 413 })), /2 MB/);
});

test('50-question generation is split into exact batches and preserves source in each request', async () => {
  const sizes: number[] = [], saved: any[] = [], progress: number[] = [];
  let index = 0;
  await generateQuizInBatches({ topic: 'A1', sourceText: 'ONLY SOURCE', count: 50, mode: 'reviewed', existingQuestions: [], signal: signal(),
    onBatch: qs => saved.push(...qs), onProgress: p => progress.push(p.completed),
  }, async (_url, options) => {
    const body = JSON.parse(String(options?.body)); sizes.push(body.count); assert.equal(body.sourceText, 'ONLY SOURCE');
    return Response.json({ questions: Array.from({ length: body.count }, () => mc(++index)), agent: { reviewStatus: 'reviewed', warnings: [] } });
  });
  assert.deepEqual(sizes, [8,8,8,8,8,8,2]);
  assert.equal(saved.length, 50); assert.equal(new Set(saved.map(q => q.id)).size, 50);
  assert.equal(progress.at(-1), 50);
});

test('later batch failure keeps earlier questions and duplicate results are not appended', async () => {
  let calls = 0; const saved: any[] = [];
  await assert.rejects(() => generateQuizInBatches({ topic: 'A1', sourceText: '', count: 9, mode: 'quick', existingQuestions: [], signal: signal(),
    onBatch: qs => saved.push(...qs), onProgress: () => {},
  }, async (_url, options) => {
    calls++; if (calls === 2) return Response.json({ error: 'AI quota' }, { status: 503 });
    const body = JSON.parse(String(options?.body));
    return Response.json({ questions: Array.from({ length: body.count }, (_, i) => mc(i + 1)), agent: { reviewStatus: 'skipped', warnings: [] } });
  }));
  assert.equal(saved.length, 8);
  await assert.rejects(() => generateQuizInBatches({ topic: 'A1', sourceText: '', count: 1, mode: 'quick', existingQuestions: [saved[0]], signal: signal(),
    onBatch: () => assert.fail('duplicate appended'), onProgress: () => {},
  }, async () => Response.json({ questions: [mc(1)], agent: { reviewStatus: 'skipped', warnings: [] } })), /trùng/);
});

test('cancelling between batches prevents further requests or late state changes', async () => {
  const c = new AbortController(); let calls = 0, saved = 0;
  await assert.rejects(() => generateQuizInBatches({ topic: 'A1', sourceText: '', count: 9, mode: 'quick', existingQuestions: [], signal: c.signal,
    onBatch: qs => { saved += qs.length; c.abort(); }, onProgress: () => {},
  }, async (_url, options) => {
    calls++; const body = JSON.parse(String(options?.body));
    return Response.json({ questions: Array.from({ length: body.count }, (_, i) => mc(i)), agent: { reviewStatus: 'skipped', warnings: [] } });
  }));
  assert.equal(calls, 1); assert.equal(saved, 8);
});

test('agent controls expose true progress, cancellation and fallback warnings', () => {
  const html = renderToStaticMarkup(createElement(QuizAgentControls, {
    mode: 'reviewed', busy: true, readingFile: false, progress: { completed: 8, total: 50 },
    notes: ['Agent rà soát chưa hoàn tất.'], onModeChange: () => {}, onCancel: () => {},
  }));
  assert.match(html, /Đã tạo 8\/50/);
  assert.match(html, /Dừng tạo/);
  assert.match(html, /Agent rà soát chưa hoàn tất/);
  assert.match(html, /disabled/);
});
