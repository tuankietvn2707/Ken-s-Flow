import assert from 'node:assert/strict';
import test from 'node:test';
import {
  answered,
  attempt,
  attemptKey,
  checked,
  clockAt,
  defaultAssessment,
  homeworkState,
  isCorrect,
  result,
  sectionsFor,
  uniqueQuestions,
  updateAttempt,
  validate,
} from '../src/lib/assessment';
import {
  checkSingleQuizQuestionOnServer,
  gradeQuizSubmissionOnServer,
  sealQuizArrayOnServer,
  unsealQuizArrayOnServer,
} from '../src/server/utils/quizVault';
import { evaluateQuizSubmission } from '../src/utils/quizSecurityUtils';
import { toLightweightClassSummary } from '../src/utils/tutorQueryHelpers';
import type { ClassSession, QuizQuestion, Assessment } from '../src/types';

const mc: QuizQuestion = {
  id: 'm',
  questionText: 'Pick one',
  options: ['one', 'two'],
  correctOptionIndex: 0,
};
const fill: QuizQuestion = {
  id: 'f',
  questionText: 'I ___ here.',
  type: 'fill-blank',
  correctText: 'am',
};
const cloze: QuizQuestion = {
  id: 'c',
  type: 'cloze',
  questionText: '[1] am [2]',
  clozeAnswers: ['I', 'ready'],
  options: ['I', 'we', 'ready'],
};
const listen: QuizQuestion = {
  id: 'l',
  type: 'listen-fill',
  questionText: 'Listen',
  correctText: "I'm here.",
};
const essay: QuizQuestion = { id: 'e', type: 'essay', questionText: 'Write.' };
const audio: QuizQuestion = { ...essay, type: 'audio', id: 'a' };
const order: QuizQuestion = { ...fill, type: 'ordering', id: 'o', correctText: 'I am ready.' };
const base: ClassSession = {
  id: 'c',
  studentId: 's',
  topic: 'Test',
  date: '2026-12-15',
  isPaid: true,
  duration: 0,
  homeworkQuiz: [mc],
};
const sub = { answers: { m: 0 }, isDraft: false, score: '1/1', submittedAt: '2026-12-15' };
test('validation rejects malformed questions and repairs imported IDs before assigning', () => {
  for (const invalid of [
    { ...mc, questionText: '' },
    { ...mc, options: ['A', ' a '] },
    { ...mc, correctOptionIndex: 3 },
    { ...mc, options: ['A', ''] },
    { ...listen, correctText: '' },
    { ...cloze, questionText: '[1] am [3]' },
    { ...cloze, clozeAnswers: ['I', 'I'] },
  ]) {
    assert.ok(validate([invalid]));
  }
  assert.match(validate([{ ...cloze, options: ['I', 'we'] }]), /\[2\].*ready/);
  assert.ok(validate([mc, mc]));
  const fixed = uniqueQuestions([mc, mc, { ...mc, id: attemptKey }]);
  assert.equal(validate(fixed), '');
  assert.equal(fixed[0].id, mc.id);
  assert.equal(new Set(fixed.map((q) => q.id)).size, 3);
});
test('single answer, practice, teacher and server agree across seven formats', () => {
  const questions = [mc, fill, order, listen, cloze, audio, essay];
  const answers = {
    m: 0,
    f: ' AM ',
    o: 'I am ready',
    l: 'I’m here',
    c: '{"0":"I","1":"ready"}',
    e: 'Yes',
    a: 'chunked',
  };
  const sealed = sealQuizArrayOnServer(questions);
  for (const q of sealed)
    assert.equal(checkSingleQuizQuestionOnServer(q, answers[q.id]).isCorrect, true);
  assert.equal(gradeQuizSubmissionOnServer(sealed, answers).scoreStr, '6/6');
  assert.equal(evaluateQuizSubmission(questions, answers).scoreStr, '6/6');
  assert.equal(
    result(questions, answers, { e: { isCorrect: true }, a: { isCorrect: false } }).scoreStr,
    '7/8',
  );
  for (const [q, value] of [
    [fill, 'am not'],
    [listen, 'Im here'],
    [mc, ''],
    [essay, '<p>&nbsp;<br></p>'],
  ] as const) {
    assert.equal(isCorrect(q, value), false);
    assert.equal(checkSingleQuizQuestionOnServer(q, value).isCorrect, false);
    assert.equal(gradeQuizSubmissionOnServer([q], { [q.id]: value }).correctCount, 0);
  }
  assert.equal(result([essay, audio], answers).scoreStr, 'Chờ giáo viên chấm');
});
test('complete cloze before checking and retain first scores across draft restores', () => {
  const partial = '{"0":"I"}';
  assert.equal(answered(cloze, partial), false);
  assert.equal(result([cloze], { c: partial }).scoreStr, '1/2');
  const wrong = checked({ f: 'am not' }, fill, false);
  const solved = checked({ ...wrong, f: 'am' }, fill, true);
  const stats = result([fill], JSON.parse(JSON.stringify(solved)));
  assert.deepEqual([stats.first, stats.tries, stats.scoreStr], [0, 2, '1/1']);
  const flagged = updateAttempt({}, { issues: ['c'] });
  assert.equal(result([cloze], flagged).pending, 1);
  assert.equal(attempt(flagged).issues?.[0], 'c');
});
test('both required submissions and manual reviews have consistent status', () => {
  const both = {
    ...base,
    homeworkFile: { name: 'a.pdf', type: 'application/pdf', size: 1, data: 'x' },
    studentQuizSubmission: sub,
  };
  assert.equal(homeworkState(both), 'missingFile');
  const full = {
    ...both,
    studentSubmission: { submittedAt: sub.submittedAt, isDraft: false, text: 'ok' },
  };
  assert.equal(homeworkState(full), 'pending');
  assert.equal(
    homeworkState({ ...full, teacherFeedback: { grade: 'A', feedbackAt: sub.submittedAt } }),
    'reviewed',
  );
  assert.equal(
    homeworkState({ ...full, studentQuizSubmission: { ...sub, isDraft: true } }),
    'missingQuiz',
  );
  for (const q of [audio, essay]) {
    const sent = { ...base, homeworkQuiz: [q], studentQuizSubmission: sub };
    assert.equal(homeworkState(sent), 'pending');
    assert.equal(homeworkState(toLightweightClassSummary(sent)), 'pending');
  }
  assert.equal(homeworkState({ ...base, studentQuizSubmission: sub }), 'reviewed');
});
test('exam section boundaries, hidden solutions, scale and clock after sleep', () => {
  const cfg: Assessment = {
    ...defaultAssessment(),
    mode: 'exam',
    scale: 100,
    sections: [
      { id: 'a', skill: 'reading', minutes: 1 },
      { id: 'b', skill: 'listening', minutes: 2 },
    ],
  };
  const questions = [mc, { ...listen, sectionId: 'b' }];
  assert.equal(validate(questions, cfg), '');
  assert.ok(validate([mc], cfg));
  assert.ok(validate([mc], { ...cfg, mode: 'test', minutes: 0 }));
  const sealed = sealQuizArrayOnServer(questions);
  assert.equal(sealed[1].correctText, undefined);
  assert.equal(sealed[0].correctOptionIndex, undefined);
  assert.equal(unsealQuizArrayOnServer(sealed)[1].correctText, listen.correctText);
  assert.deepEqual(
    sectionsFor(sealed, cfg).map((s) => s.questions.length),
    [1, 1],
  );
  assert.equal(gradeQuizSubmissionOnServer(sealed, { m: 0 }, 'c', 's', 100).scoreStr, '50/100');
  assert.deepEqual(clockAt([1, 2], 1000, 61000), { index: 1, seconds: 120 });
  assert.deepEqual(clockAt([1, 2], 1000, 200000), { index: 1, seconds: 0 });
});
