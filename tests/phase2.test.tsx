import React from 'react';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { DashboardHomeworkPreview } from '../src/components/student-portal/dashboard/DashboardHomeworkPreview';
import { createClassIndex, toLightweightClassSummary } from '../src/utils/tutorQueryHelpers';
import { createDetailLoader, needsDetail, portalLoader, quizLabel } from '../src/lib/portalHomework';
import type { ClassSession } from '../src/types';

const row = (id: string, type = 'added') => ({
  type, doc: {id, data: () => ({
    topic:'DemoLesson'+id, studentId:'demo', date:'2026-01-05', duration:1, isPaid:false,
    homeworkQuiz:[{id:'chunked_quiz',originalLength:27}],
  })},
});
const changes = Array.from({length:1000}, (_, i) => row(String(i)));
let projections = 0;
const index = createClassIndex(cls => { projections++; return toLightweightClassSummary(cls); });
const initial = index(changes);
assert.equal(projections, 1000);
const next = index([row('3','modified'),row('7','removed')]);
assert.equal(projections,1001);
assert.equal(next.length,999);
assert.equal(next[0],initial[0]);
assert.notEqual(next[3],initial[3]);
assert.ok(!next.some(c => c.id === '7'));
assert.equal(index([row('7')]).length,1000);
console.log('PASS 1000 classes, 1 modified record projected once, removal and re-entry');

const classes = createClassIndex()(changes);
const cls = classes[0];
const html = renderToStaticMarkup(<DashboardHomeworkPreview
  isNationalDayTheme={false} pendingHomeworkCount={1000} formattedDeadline=""
  totalSessionsCount={1000} homeworkSessions={classes} expandedQuizClassIds={{}}
  setExpandedQuizClassIds={()=>{}} setCurrentPage={()=>{}} setActivePortalTab={()=>{}}
  onDownloadHomework={()=>{}}
/>);
assert.equal(html.match(/DemoLesson/g)?.length,5);
assert.ok(html.includes('995 bài còn lại'));
assert.ok(html.includes('1000 bài cần làm'));
assert.equal(quizLabel(cls),'27 câu hỏi');
console.log('PASS 1000 assignments, 5 visible cards, full pending count');

let reads = 0;
const load = createDetailLoader(async source => {
  reads++;
  if (reads === 1) throw new Error('interrupted');
  return {...source, homeworkQuiz:[]};
});
await load(cls,'file');
assert.equal(reads,0);
const first = load(cls,'questions');
assert.equal(load(cls,'questions'),first);
await assert.rejects(first,/interrupted/);
const [a,b] = await Promise.all([load(cls,'questions'),load(cls,'questions')]);
assert.equal(a,b);
assert.equal(reads,2);
await load({...cls},'questions');
assert.equal(reads,3);
const audio = {studentQuizSubmission:{answers:{q:'chunked'},audioFiles:{q:{}}}} as unknown as ClassSession;
assert.equal(needsDetail(audio,'quiz'),true);
assert.equal(needsDetail(audio,'questions'),false);
assert.equal(needsDetail(audio,'file'),false);
const summary = toLightweightClassSummary({...cls,homeworkQuiz:[{id:'q',questionText:'Example'}]});
await assert.rejects(portalLoader(null as never,'demo')(summary,'quiz'),/Đề chưa tải đủ/);
console.log('PASS deferred media, concurrent reads, retry, version changes and incomplete quizzes');

const partial = renderToStaticMarkup(<DashboardHomeworkPreview
  partial isNationalDayTheme={false} pendingHomeworkCount={0} formattedDeadline=""
  totalSessionsCount={20} homeworkSessions={[]} expandedQuizClassIds={{}}
  setExpandedQuizClassIds={()=>{}} setCurrentPage={()=>{}} setActivePortalTab={()=>{}}
  onDownloadHomework={()=>{}}
/>);
assert.ok(partial.includes('buổi đã tải'));
assert.ok(!partial.includes('Hoàn tất 100%'));
assert.ok(!partial.includes('đã hoàn thành tất cả'));
console.log('PASS partial history does not claim all assignments are complete');
