import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, getDocs, updateDoc, doc, type Firestore } from 'firebase/firestore';
import { assembleParts, splitParts, stageQuiz, readParts, partsPath } from '../src/lib/homeworkStorage';
import { resolveChunkedQuizzes } from '../src/lib/utils';
import { toLightweightClassSummary } from '../src/utils/tutorQueryHelpers';
import { prepareSubmission, createAttachmentCache, commitSubmission, hydrateRecordings } from '../src/lib/homeworkSubmissions';

const port = Number(process.env.KENS_EMULATOR_PORT || '8186');
const env = await initializeTestEnvironment({
  projectId:'demo-kensflow', firestore:{host:'127.0.0.1',port,rules:readFileSync('firestore.rules','utf8')},
});
try {
  await env.clearFirestore();
  const tutor = env.authenticatedContext('tutor').firestore();
  const pupil = env.authenticatedContext('one').firestore();
  const other = env.authenticatedContext('two').firestore();
  const guest = env.unauthenticatedContext().firestore();
  const modular = (db:typeof tutor) => (db as any)._delegate as Firestore;
  const ref = 'users/tutor/classes/test';
  const base = {id:'test', studentId:'s1',topic:'English', duration:1,date:'2026-12-01',isPaid:false};
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    for (const [uid,studentId] of [['one','s1'],['two','s2']]) {
      await db.doc('users/tutor/students/'+studentId).set({id:studentId});
      await db.doc('users/tutor/portal_grants/'+studentId).set({access:(uid === 'one' ? 'a':'b').repeat(64)});
    }
    await db.doc(ref).set(base);
    await db.doc(ref+'/chunks/chunk_0').set({chunkIndex:0,data:'old'});
  });
  const session = {uid:'one',tutorId:'tutor',studentId:'s1',access:'a'.repeat(64)};
  await assertFails(guest.doc(ref).get());
  await assertFails(pupil.doc(ref).get());
  await assertFails(pupil.doc('users/tutor/portal_grants/s1').get());
  await assertFails(pupil.doc('portal_sessions/one').set({...session,access:'c'.repeat(64)}));
  await assertSucceeds(pupil.doc('portal_sessions/one').set(session));
  await assertFails(pupil.doc('portal_sessions/one').set({...session,studentId:'s2'}));
  await assertSucceeds(other.doc('portal_sessions/two').set({uid:'two',tutorId:'tutor',studentId:'s2',access:'b'.repeat(64)}));
  await assertSucceeds(pupil.doc('users/tutor/students/s1').get());
  await assertFails(pupil.doc('users/tutor/students/s2').get());
  await assertFails(other.doc(ref).get());
  await assertSucceeds(pupil.doc(ref).get());
  await assertSucceeds(pupil.collection('users/tutor/classes').where('studentId','==','s1').get());
  await assertFails(pupil.doc(ref).update({isPaid:true}));
  await assertFails(pupil.doc(ref).update({teacherFeedback:{grade:'100'}}));
  await assertFails(pupil.doc(ref).update({homeworkQuiz:[]}));
  await assertFails(pupil.doc(ref+'/chunks/chunk_0').update({data:'other'}));
  assert.equal(await readParts(modular(pupil),'tutor','test','chunks',{}),'old');
  console.log('PASS class access and legacy files');

  const unicode = 'Ví dụ 🐳'.repeat(130000);
  const quiz = [{id:'q',type:'essay',questionText:unicode}];
  const parts = splitParts(unicode);
  assert.equal(parts.join(''),unicode);
  assert.ok(parts.every(x => Buffer.byteLength(x) <= 800000));
  const marker = await stageQuiz(modular(tutor),'tutor','test',quiz);
  assert.equal(marker[0].id,'chunked_quiz');
  await tutor.doc(ref).update({homeworkQuiz:marker,isHomeworkArchived:true});
  await assert.rejects(stageQuiz(modular(tutor),'tutor','test',toLightweightClassSummary({...base,homeworkQuiz:marker}).homeworkQuiz!));
  await updateDoc(doc(modular(tutor),ref),{isHomeworkArchived:false,isHomeworkActive:true});
  const raw = (await pupil.doc(ref).get()).data()!;
  assert.deepEqual(raw.homeworkQuiz,marker);
  const resolved = await resolveChunkedQuizzes([raw],'tutor',modular(pupil),getDocs,collection);
  assert.deepEqual(resolved[0].homeworkQuiz,quiz);
  await assert.rejects(assembleParts([{chunkIndex:0,data:'part'}],{totalChunks:2}));
  await assert.rejects(assembleParts([{chunkIndex:0,data:'part'}],{totalChunks:1,checksum:'wrong'}));
  console.log('PASS archived quiz, missing part, checksum, Unicode');

  const db=modular(pupil), cache=createAttachmentCache();
  const file={name:'a.pdf',type:'application/pdf',size:1200000,data:'data:application/pdf;base64,'+'A'.repeat(1600000)};
  const draft=await prepareSubmission(db,'tutor','test','file',{text:'draft',file,submittedAt:'t1',isDraft:true},cache);
  assert.equal(draft.file.totalChunks,3);
  const v1=await commitSubmission(db,'tutor',base,'file',draft);
  const path=partsPath('tutor','test','studentChunks',draft.file);
  await assertFails(other.collection(path).get());
  await assertFails(pupil.doc(path+'/part_0').update({data:'new'}));
  await assertFails(pupil.doc(path+'/part_0').delete());
  await assert.rejects(prepareSubmission(db,'tutor','test','file',
    {...draft,file:{...file,data:file.data+'BBBB'}},cache,()=>{throw Error('offline');}),/offline/);
  const after=(await tutor.doc(ref).get()).get('studentSubmission');
  assert.deepEqual(after,v1);
  assert.equal(await readParts(modular(tutor),'tutor','test','studentChunks',after.file),file.data);
  console.log('PASS interrupted replacement keeps original file, immutable uploads');

  const recording='data:audio/webm;base64,'+'B'.repeat(280000);
  const answers=Object.fromEntries([1,2,3,4].map(i=>['a'+i,recording]));
  const input=await prepareSubmission(db,'tutor','test','quiz',{answers,score:'Bản nháp',isDraft:true,submittedAt:'t2'},cache);
  assert.ok(JSON.stringify(input).length < 2000);
  const saved=await commitSubmission(db,'tutor',base,'quiz',input);
  const check=await hydrateRecordings(modular(tutor),'tutor',(await tutor.doc(ref).get()).data() as any);
  assert.deepEqual(check.studentQuizSubmission?.answers,answers);
  assert.deepEqual(check.studentSubmission,v1);
  const expected={...base,studentQuizSubmission:saved as any};
  const final={...input,score:'4/4',isDraft:false,submittedAt:'t3',serverGradingSignature:'a'.repeat(64)};
  await assertFails(pupil.doc(ref).update({studentQuizSubmission:{...final,revision:2,serverGradingSignature:''}}));
  const published=await commitSubmission(db,'tutor',expected,'quiz',final);
  await assert.rejects(commitSubmission(db,'tutor',expected,'quiz',input));
  await assertFails(pupil.doc(ref).update({studentQuizSubmission:{...input,revision:3,answers:{}}}));
  assert.deepEqual((await tutor.doc(ref).get()).get('studentQuizSubmission'),published);
  const withdrawn=await commitSubmission(db,'tutor',{...base,studentQuizSubmission:published as any},'quiz',{},true);
  assert.equal(withdrawn.isDraft,true);
  assert.deepEqual((await tutor.doc(ref).get()).get('studentQuizSubmission.audioFiles'),input.audioFiles);
  console.log('PASS mixed homework, audio, final submission, stale drafts, withdrawal');
  const assessment = {mode:'test' as const,version:'v2',minutes:15,scale:10,sections:[]};
  await tutor.doc(ref).update({assessment,studentQuizSubmission:published});
  await assert.rejects(commitSubmission(db,'tutor',{...base,studentQuizSubmission:published as any},'quiz',{},true),/cập nhật đề/);
  await assert.rejects(commitSubmission(db,'tutor',{...base,assessment,studentQuizSubmission:published as any},'quiz',{},true),/thi lại/);
  await assertFails(pupil.doc(ref).update({studentQuizSubmission:{...published,isDraft:true,revision:3}}));
  console.log('PASS timed submission locked and earlier version refused');
  await tutor.doc('users/tutor/portal_grants/s1').delete();
  await assertFails(pupil.doc(ref).get({source:'server'}));
  console.log('PASS invitation binding and revocation');
} finally { await env.cleanup(); }
