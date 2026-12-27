import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing';
import { collection, getDocsFromServer, type Firestore } from 'firebase/firestore';
import { stageParts, stageQuiz, partsPath, readParts, INLINE_QUIZ_BYTES } from '../src/lib/homeworkStorage';
import { createAttachmentCache, hydrateRecordings, prepareSubmission } from '../src/lib/homeworkSubmissions';
import { resolveChunkedQuizzes } from '../src/lib/utils';
import { toLightweightClassSummary } from '../src/utils/tutorQueryHelpers';
import { quizLabel } from '../src/lib/portalHomework';
import type { ClassSession } from '../src/types';

const env = await initializeTestEnvironment({
  projectId:'demo-kensflow', firestore:{host:'127.0.0.1',port:Number(process.env.KENS_EMULATOR_PORT || 8186),
    rules:readFileSync('firestore.rules','utf8')},
});
try {
  await env.clearFirestore();
  const tutor = env.authenticatedContext('tutor').firestore();
  const pupil = env.authenticatedContext('pupil').firestore();
  const tdb = (tutor as any)._delegate as Firestore;
  const db = (pupil as any)._delegate as Firestore;
  const base = {id:'lesson', studentId:'s', date:'2026-10-01', topic:'Test', duration:1, isPaid:false};
  const access = 'b'.repeat(64);
  const ref = tutor.doc('users/tutor/classes/lesson');
  await ref.set(base);
  await tutor.doc('users/tutor/classes/second').set({...base,id:'second',studentId:'other'});
  await tutor.doc('users/tutor/students/s').set({id:'s'});
  await tutor.doc('users/tutor/portal_grants/s').set({access});
  await pupil.doc('portal_sessions/pupil').set({uid:'pupil',tutorId:'tutor',studentId:'s',access});

  const payload = 'data:application/pdf;base64,' + 'B'.repeat(1600000);
  const upload = (progress?: (percent:number) => void) =>
    stageParts(db,'tutor','lesson','studentChunks',payload,progress);
  await assert.rejects(upload(() => {throw new Error('paused');}), /paused/);
  const progress: number[] = [];
  const file = await upload(n=>progress.push(n));
  const [same, concurrent] = await Promise.all([upload(), upload()]);
  assert.deepEqual(concurrent,file);
  assert.deepEqual(file,same);
  assert.equal(file.totalChunks,3);
  assert.deepEqual(progress,[66,100]);
  assert.equal(progress.at(-1),100);
  const path = partsPath('tutor','lesson','studentChunks',file);
  assert.equal((await pupil.collection(path).get()).size,3);
  assert.deepEqual(await upload(),file);
  assert.equal(await readParts(tdb,'tutor','lesson','studentChunks',file),payload);
  const changed = await stageParts(db,'tutor','lesson','studentChunks',payload+'AAAA');
  assert.notEqual(file.uploadId,changed.uploadId);
  assert.equal(await readParts(db,'tutor','lesson','studentChunks',file),payload);
  await assertFails(stageParts(db,'tutor','second','studentChunks',payload));
  await assertFails(stageParts(db,'tutor','lesson','chunks',payload));
  console.log('PASS resume after part 1, concurrent and repeated uploads, immutable changes, scope');

  const recording = 'data:audio/webm;base64,' + 'A'.repeat(80000);
  const answers = {a:recording,b:recording,c:recording,d:recording};
  const draft = await prepareSubmission(db,'tutor','lesson','quiz',
    {answers,submittedAt:'t1',isDraft:true,score:'Bản nháp'},createAttachmentCache());
  const ids = Object.values(draft.audioFiles).map((meta:any)=>meta.uploadId);
  assert.equal(new Set(ids).size,1);
  const hydrated = await hydrateRecordings(db,'tutor',{...base,studentQuizSubmission:draft} as ClassSession);
  assert.deepEqual(hydrated.studentQuizSubmission!.answers,answers);
  const reopened = await prepareSubmission(db,'tutor','lesson','quiz',{answers},
    createAttachmentCache({tutor:'tutor',cls:hydrated}));
  assert.deepEqual(reopened.audioFiles,draft.audioFiles);
  const revised = await prepareSubmission(db,'tutor','lesson','quiz',
    {answers:{...answers,d:recording+'CCCC'}},createAttachmentCache({tutor:'tutor',cls:hydrated}));
  assert.deepEqual(revised.audioFiles.a,draft.audioFiles.a);
  assert.notEqual(revised.audioFiles.d.uploadId,draft.audioFiles.d.uploadId);
  const legacy = {...draft.audioFiles.a, uploadId:'old-version-2026-12-01'};
  const legacyPath = partsPath('tutor','lesson','studentChunks',legacy);
  await tutor.doc(legacyPath+'/part_0').set({chunkIndex:0,data:recording});
  const old = await hydrateRecordings(db,'tutor',{...base,studentQuizSubmission:{
    ...draft,submittedAt:'t1',score:'Bản nháp',answers:{a:'chunked'},audioFiles:{a:legacy}}});
  const resumed = await prepareSubmission(db,'tutor','lesson','quiz',{answers:{a:recording}},
    createAttachmentCache({tutor:'tutor',cls:old}));
  assert.deepEqual(resumed.audioFiles.a,legacy);
  console.log('PASS four repeated audio answers share one part, edit one answer, reopen older recording');

  const small = [{id:'short',type:'essay',questionText:'Write.'}];
  assert.deepEqual(await stageQuiz(tdb,'tutor','lesson',small),small);
  const quiz = [...small,{id:'listen',type:'audio',questionText:'Tiếng Việt 🐳'.repeat(9000)}];
  const marker = await stageQuiz(tdb,'tutor','lesson',quiz);
  assert.equal(marker[0].id,'chunked_quiz');
  assert.equal(marker[0].originalBytes,Buffer.byteLength(JSON.stringify(quiz)));
  assert.ok(marker[0].originalBytes > INLINE_QUIZ_BYTES);
  assert.deepEqual(await stageQuiz(tdb,'tutor','lesson',quiz), marker);
  const summary = toLightweightClassSummary({...base,homeworkQuiz:marker});
  assert.equal(summary.homeworkQuiz![0].type,'essay');
  assert.equal(quizLabel(summary),'2 câu hỏi');
  const [full] = await resolveChunkedQuizzes([summary],'tutor',db,getDocsFromServer,collection);
  assert.deepEqual(full.homeworkQuiz,quiz);
  console.log('PASS small quiz inline, Unicode quiz roundtrip, review marker and count. Bytes:',
    Buffer.byteLength(JSON.stringify(quiz)), '->', Buffer.byteLength(JSON.stringify(marker)));

  const damaged = partsPath('tutor','lesson','studentChunks',changed);
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc(damaged+'/part_0').update({data:'damaged'});
  });
  await assert.rejects(stageParts(db,'tutor','lesson','studentChunks',payload+'AAAA'),/không khớp/);
  assert.equal((await tutor.doc(damaged+'/part_0').get()).get('data'),'damaged');
  console.log('PASS mismatched parts rejected without overwriting');
} finally {await env.cleanup();}
