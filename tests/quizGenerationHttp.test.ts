import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { registerQuizGenerationRoute } from '../src/server/ai/quizRoute';
import { QuizGenerationError, type QuizModelRunner } from '../src/server/ai/quizAgent';

const output = JSON.stringify({ questions: [{ type: 'fill-blank', questionText: 'She ... a student.', correctText: 'is', explanation: 'Chủ ngữ số ít dùng is.' }] });

async function withApi(generate: QuizModelRunner, run: (base: string) => Promise<void>, timeout = 1000) {
  const app = express(); app.use(express.json());
  registerQuizGenerationRoute(app, (_req, _res, next) => next(), { generate, requestTimeoutMs: timeout });
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
  try { await run(`http://127.0.0.1:${(server.address() as any).port}`); }
  finally { await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
}
const post = (base: string, body: unknown) => fetch(base + '/api/generate-quiz', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('HTTP returns typed agent metadata and passes pasted source through both model roles', async () => {
  const roles: string[] = [];
  await withApi(async task => { roles.push(task.role); assert.match(task.prompt, /My source lesson/); return output; }, async base => {
    const res = await post(base, { sourceText: 'My source lesson', count: 1, responseFormat: 'detailed' });
    assert.equal(res.status, 200); const data = await res.json();
    assert.equal(data.questions.length, 1); assert.equal(data.agent.reviewStatus, 'reviewed');
    assert.equal(data.requestId, res.headers.get('x-request-id'));
    assert.equal(res.headers.get('cache-control'), 'no-store');
  });
  assert.deepEqual(roles, ['author', 'reviewer']);
});

test('HTTP retains legacy array response compatibility', async () => {
  await withApi(async () => output, async base => {
    const res = await post(base, { topic: 'A1', count: 1, agentMode: 'quick' });
    assert.equal(res.status, 200); assert.ok(Array.isArray(await res.json()));
  });
});

test('HTTP rejects empty source and invalid count without spending model calls', async () => {
  let calls = 0;
  await withApi(async () => { calls++; return output; }, async base => {
    for (const body of [{}, { topic: 'A1', count: 51 }, { topic: 'A1', agentMode: 'invalid' }]) {
      const res = await post(base, body); assert.equal(res.status, 400); assert.ok((await res.json()).code);
    }
  });
  assert.equal(calls, 0);
});

test('HTTP provider configuration failure returns a clear JSON error and request ID', async () => {
  await withApi(async () => { throw new QuizGenerationError('AI_NOT_CONFIGURED', 'Chưa có API key.', 503); }, async base => {
    const res = await post(base, { topic: 'A1', count: 1 });
    assert.equal(res.status, 503); const data = await res.json();
    assert.equal(data.code, 'AI_NOT_CONFIGURED'); assert.equal(typeof data.requestId, 'string');
  });
});

test('HTTP deadline aborts model work and returns JSON 504 instead of hanging', async () => {
  await withApi(task => new Promise((_resolve, reject) => task.signal.addEventListener('abort', () => reject(task.signal.reason), { once: true })), async base => {
    const res = await post(base, { topic: 'A1', count: 1 }); assert.equal(res.status, 504);
    assert.equal((await res.json()).code, 'AI_TIMEOUT');
  }, 20);
});
