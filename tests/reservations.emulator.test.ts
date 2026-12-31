import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing';
import { type Firestore } from 'firebase/firestore';
import {
  assignReservation,
  createSlotsForDay,
  removeSlot,
  watchReservations,
  mergeSlots,
  canReserve,
} from '../src/services/booking/privateBookings';
import { isSlotOwnedByStudent } from '../src/services/booking/identityHelpers';
import type { TimeSlot } from '../src/types/booking';

const env = await initializeTestEnvironment({
  projectId: 'demo-reservations',
  firestore: {
    host: '127.0.0.1',
    port: Number(process.env.KENS_EMULATOR_PORT || 8186),
    rules: readFileSync('firestore.rules', 'utf8'),
  },
});
const tutor = env.authenticatedContext('tutor').firestore();
const alice = env.authenticatedContext('alice').firestore();
const bob = env.authenticatedContext('bob').firestore();
const db = (client: typeof tutor) => (client as any)._delegate as Firestore;
const day = {
  tutorId: 'tutor',
  date: '2099-01-05',
  startTime: '18:00',
  endTime: '19:30',
  notes: 'Private note',
};
const pub = (id: string) => 'time_slots/' + id;
const priv = (id: string) => 'users/tutor/schedules/reserved_' + id;
const list = (client: typeof tutor, student: string | null) =>
  new Promise<TimeSlot[]>((resolve, reject) => {
    const stop = watchReservations(
      db(client),
      'tutor',
      student,
      (slots) => {
        stop();
        resolve(slots);
      },
      reject,
    );
  });
try {
  await env.clearFirestore();
  for (const [uid, studentId, client] of [
    ['alice', 'a', alice],
    ['bob', 'b', bob],
  ] as const) {
    const access = studentId.repeat(64);
    await tutor
      .doc('users/tutor/students/' + studentId)
      .set({ id: studentId, name: 'Minh', role: 'student' });
    await tutor.doc('users/tutor/portal_grants/' + studentId).set({ access });
    await client.doc('portal_sessions/' + uid).set({ uid, tutorId: 'tutor', studentId, access });
  }
  const [id] = await createSlotsForDay(db(tutor), [day]);
  const slot = (await tutor.doc(pub(id)).get()).data() as TimeSlot;
  const shared = bob.collection('time_slots').where('tutorId', '==', 'tutor');
  assert.equal((await shared.get()).size, 1);
  await assertFails(alice.doc(pub(id)).update({ status: 'booked', bookedBy: 'a', studentName: 'Minh' }));
  await assignReservation(db(tutor), 'tutor', slot, 'a');
  assert.equal((await shared.get()).size, 0);
  const [mine] = await list(alice, 'a');
  assert.equal(mine.id, id);
  assert.equal(mine.bookedBy, 'a');
  assert.equal((await list(tutor, null)).length, 1);
  assert.equal((await list(bob, 'b')).length, 0);
  assert.equal(isSlotOwnedByStudent(mine, 'b', 'Minh'), false);
  assert.deepEqual(mergeSlots([slot], [mine]), [mine]);
  await assertFails(bob.doc(priv(id)).get());
  await assertFails(bob.collection('users/tutor/schedules').where('studentId', '==', 'a').get());
  await assertFails(bob.collection('users/tutor/schedules').get());
  await assertFails(alice.doc(priv(id)).delete());
  await assertFails(alice.doc(priv(id)).update({ studentId: 'b' }));
  await assertFails(alice.doc(priv('other')).set({ ...mine, id: 'other' }));
  console.log(
    'PASS closed gate, private teacher booking, matching names, no other-student reads or edits',
  );
  const clash = { ...day, startTime: '18:30', endTime: '20:00' };
  await assert.rejects(createSlotsForDay(db(tutor), [clash]), /Trùng/);
  const adjacent = { ...day, startTime: '19:30', endTime: '21:00' };
  assert.equal((await createSlotsForDay(db(tutor), [clash, adjacent], undefined, true)).length, 1);
  await removeSlot(db(tutor), mine, true);
  const reopened = (await bob.doc(pub(id)).get()).data() as TimeSlot;
  assert.equal(reopened.status, 'available');
  assert.equal(reopened.notes, '');
  assert.equal(reopened.studentName, null);
  assert.equal(reopened.bookedBy, null);
  assert(!('studentId' in reopened));
  assert.equal((await list(alice, 'a')).length, 0);
  await removeSlot(db(tutor), reopened);
  assert.equal((await shared.get()).size, 1);
  console.log('PASS interval overlap, batch, reopening clears private fields and releases slot');
  await assert.rejects(createSlotsForDay(db(tutor), [day], 'missing'), /học viên/);
  const [privateId] = await createSlotsForDay(db(tutor), [day], 'a');
  assert.equal((await shared.get()).size, 1);
  const [direct] = await list(alice, 'a');
  assert.equal(direct.id, privateId);
  await removeSlot(db(tutor), direct);
  assert.equal((await list(alice, 'a')).length, 0);
  const attempts = await Promise.allSettled([
    createSlotsForDay(db(tutor), [day], 'a'),
    createSlotsForDay(db(tutor), [day], 'b'),
  ]);
  assert.equal(attempts.filter((r) => r.status === 'fulfilled').length, 1);
  assert.equal((await list(tutor, null)).length, 1);
  const [raceId] = await createSlotsForDay(db(tutor), [{ ...day, date: '2099-01-06' }]);
  const race = (await tutor.doc(pub(raceId)).get()).data() as TimeSlot;
  const raceResults = await Promise.allSettled(
    ['a', 'b'].map((id) => assignReservation(db(tutor), 'tutor', race, id)),
  );
  assert.equal(raceResults.filter((r) => r.status === 'fulfilled').length, 1);
  assert.equal((await list(tutor, null)).filter((s) => s.id === raceId).length, 1);
  const [staleId] = await createSlotsForDay(db(tutor), [{ ...day, date: '2099-01-07' }]);
  const stale = (await tutor.doc(pub(staleId)).get()).data() as TimeSlot;
  await tutor.doc(pub(staleId)).update({ status: 'booked', bookedBy: 'b', studentName: 'Minh' });
  await assert.rejects(assignReservation(db(tutor), 'tutor', stale, 'a'), /đã thay đổi/);
  assert.equal((await tutor.doc(pub(staleId)).get()).data()?.bookedBy, 'b');
  await assertFails(bob.doc('users/tutor/schedules/booking_day_' + day.date).get());
  assert.equal(canReserve({ ...day, date: '2026-12-31' }, Date.parse('2026-12-31T11:00:00Z')), false);
  console.log('PASS private direct creation, deletion, concurrent creation and double assignment');
} finally {
  await env.cleanup();
}
