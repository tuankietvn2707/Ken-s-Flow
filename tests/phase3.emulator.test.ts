import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import type { Firestore } from 'firebase/firestore';
import { watchPortalClasses, type PortalPage } from '../src/services/portalClassPages';
import { calculateSessionFee } from '../src/utils/financialCalculations';

const env = await initializeTestEnvironment({
  projectId: 'demo-kensflow', firestore: {host:'127.0.0.1',port:8186,rules:readFileSync('firestore.rules','utf8')},
});
let watcher: ReturnType<typeof watchPortalClasses> | undefined;
try {
  await env.clearFirestore();
  const tutor = env.authenticatedContext('tutor').firestore();
  const pupil = env.authenticatedContext('one').firestore();
  const db = (pupil as any)._delegate as Firestore;
  const classes = tutor.collection('users/tutor/classes');
  const batch = tutor.batch();
  const session = {uid:'one',tutorId:'tutor',studentId:'s1',access:'a'.repeat(64)};
  batch.set(tutor.doc('users/tutor/students/s1'), {id:'s1'});
  batch.set(tutor.doc('users/tutor/portal_grants/s1'), {access:session.access});
  const base = {studentId:'s1',date:'2026-08-01',isPaid:true,duration:1,unitFee:80,topic:'English'};
  for (let i=0;i<45;i++) batch.set(classes.doc('paid'+i),base);
  batch.set(classes.doc('unpaid'), {...base,date:'2021-01-01',isPaid:false,duration:2});
  batch.set(classes.doc('other'), {...base,studentId:'s2'});
  await batch.commit();
  await pupil.doc('portal_sessions/one').set(session);
  let state: PortalPage | undefined;
  let failure: unknown;
  let events = 0;
  function start() {
    state = undefined;
    watcher = watchPortalClasses(db, 'tutor','s1', next => {
      state = next;
      events++;
    }, err => {failure = err;});
  }
  async function until(test: (page:PortalPage)=>boolean) {
    for (let i=0;i<200;i++) {
      if (failure) throw failure;
      if (state && !state.loadingMore && test(state)) {
        assert.equal(new Set(state.classes.map(c => c.id)).size,state.classes.length);
        assert.ok(state.classes.every(c=>c.studentId==='s1'));
        return state;
      }
      await new Promise(resolve=>setTimeout(resolve,30));
    }
    throw Error('Page timeout, count '+state?.classes.length);
  }
  const amount = (page:PortalPage) => page.classes.filter(c=>!c.isPaid).reduce((s,c)=>s+calculateSessionFee(c),0);
  start();
  const first = await until(p=>p.classes.length===21 && p.hasMore);
  assert.equal(amount(first),160);
  watcher!.more();
  watcher!.more();
  await until(p=>p.classes.length===41 && p.hasMore);
  watcher!.more();
  const full = await until(p=>p.classes.length===46 && !p.hasMore);
  assert.equal(amount(full),160);
  console.log('PASS same-day cursor, no duplicates, old unpaid fee, privacy, double-click');
  await classes.doc('latest').set({...base,date:'2026-12-01'});
  await until(p=>p.classes.length===47 && p.classes[0].id==='latest');
  await classes.doc('paid2').delete();
  await until(p=>p.classes.length===46 && !p.classes.some(c=>c.id==='paid2'));
  await classes.doc('unpaid').update({isPaid:true});
  await until(p=>p.classes.length===46 && amount(p)===0);
  await classes.doc('paid1').update({isPaid:false});
  await until(p=>p.classes.length===46 && amount(p)===80);
  watcher!.stop();
  const stopped = events;
  await classes.doc('legacy').set({studentId:'s1',topic:'legacy',unitFee:50});
  await new Promise(resolve=>setTimeout(resolve,120));
  assert.equal(events,stopped);
  console.log('PASS realtime insertion, removal, payment changes and cleanup');
  start();
  const legacy = await until(p=>p.classes.length===47 && !p.hasMore);
  assert.equal(amount(legacy),130);
  watcher!.stop();
  console.log('PASS missing fields fall back to complete student history');
} finally {
  watcher?.stop();
  await env.cleanup();
}
