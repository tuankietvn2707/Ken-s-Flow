import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing';
import type { Firestore } from 'firebase/firestore';
import type { Student } from '../src/types';
import { planPortraits, portraitFor } from '../src/lib/learnerAvatars';
import { assignMissingAvatars } from '../src/services/studentAvatars';

const students = Array.from({length:100}, (_, i) => ({
  id:'s'+i, birthYear:2012, gender:'female', status:'active', xp:123, curriculums:['English']
} as unknown as Student));
const plan = planPortraits([...students, {...students[0], id:'old', profileAvatar:'ken-1'},
  {...students[0], id:'inactive',status:'inactive'}]);
const rows = plan.map(({student,portrait}) => ({id:student.id,profileAvatar:portrait.id}));
assert.equal(rows.length,100);
assert.equal(new Set(rows.map(r=>r.profileAvatar)).size,100);
assert(!rows.some(r=>r.profileAvatar==='ken-1'));
assert.equal(portraitFor(students[1]).id,portraitFor({...students[1]}).id);

const env = await initializeTestEnvironment({
  projectId:'demo-kensflow',firestore:{host:'127.0.0.1',port:8186,rules:readFileSync('firestore.rules','utf8')},
});
let stop: (()=>void) | undefined;
try {
  await env.clearFirestore();
  const tutor = env.authenticatedContext('tutor').firestore();
  const pupil = env.authenticatedContext('one').firestore();
  const db = (tutor as any)._delegate as Firestore;
  const path = 'users/tutor/students/';
  const batch = tutor.batch();
  for (const student of students) batch.set(tutor.doc(path+student.id), student);
  const access = 'a'.repeat(64);
  batch.set(tutor.doc('users/tutor/portal_grants/s1'),{access});
  await batch.commit();
  await pupil.doc('portal_sessions/one').set({uid:'one',tutorId:'tutor',studentId:'s1',access});
  await tutor.doc(path+'s2').update({profileAvatar:'ken-1'});
  const assigned = await assignMissingAvatars(db,'tutor',rows);
  assert.equal(assigned.length,99);
  assert(!assigned.includes('s2'));
  const ref = pupil.doc(path+'s1');
  const events:string[] = [];
  let failure:unknown;
  stop = ref.onSnapshot(s => events.push(portraitFor(s.data() as Student).id), e=>{ failure=e; });
  async function until(id:string) {
    for(let i=0;i<200 && events.at(-1)!==id;i++) {
      if(failure) throw failure;
      await new Promise(resolve=>setTimeout(resolve,25));
    }
    assert.equal(events.at(-1),id);
  }
  const first = rows.find(r=>r.id==='s1')!.profileAvatar;
  await until(first);
  const next = first==='ken-26-2' ? 'ken-27-2' : 'ken-26-2';
  await tutor.doc(path+'s1').update({profileAvatar:next});
  await until(next);
  assert.deepEqual((await ref.get()).data(),{...students[1],profileAvatar:next});
  await assertFails(ref.update({profileAvatar:'ken-2'}));
  await assertFails(pupil.doc(path+'s2').get());
  console.log('PASS avatar assignment, concurrent edit, live portal sync, progress and access controls');
} finally {
  stop?.();
  await env.cleanup();
}
