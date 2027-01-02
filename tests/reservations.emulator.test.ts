import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing';
import { type Firestore } from 'firebase/firestore';
import {
  assignReservation,
  cancelOwnReservation,
  createSlotsForDay,
  removeSlot,
  watchReservations,
  watchOccupiedTimes,
  visibleWeekSlots,
  mergeSlots,
  canReserve,
} from '../src/services/booking/privateBookings';
import { isSlotOwnedByStudent } from '../src/services/booking/identityHelpers';
import { getCuteAnimal } from '../src/utils/cuteAnimalMask';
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
const weekly = 'users/tutor/settings/reserved_times_2099-01-05';
const occupied = () => new Promise<TimeSlot[]>((resolve, reject) => {
  const stop = watchOccupiedTimes(db(bob), 'tutor', day.date, slots => {
    stop();
    resolve(slots);
  }, reject);
});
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
  const { date, startTime, endTime } = day;
  const animalId = getCuteAnimal('a').id;
  assert.deepEqual((await bob.doc(weekly).get()).data(), { [id]: { date, startTime, endTime, animalId } });
  await assertFails(bob.doc(weekly).delete());
  await assertFails(alice.doc(weekly).update({ [id]: {} }));
  const times = await occupied();
  assert.equal(times.length, 1);
  assert.equal(times[0].status, 'booked');
  assert.equal(times[0].bookedBy, null);
  assert.equal(times[0].studentName, null);
  assert.equal(times[0].animalId, animalId);
  assert.equal(times[0].notes, undefined);
  assert.equal(isSlotOwnedByStudent(times[0], 'b', 'Minh'), false);
  assert.deepEqual(visibleWeekSlots([], times, false), []);
  assert.deepEqual(visibleWeekSlots([slot], times, true), times);
  assert.deepEqual(visibleWeekSlots([mine], times, true), [mine]);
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
  await assertFails(cancelOwnReservation(db(alice), mine, 'a'));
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
  assert.deepEqual((await bob.doc(weekly).get()).data(), {});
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
  assert.deepEqual((await bob.doc(weekly).get()).data(), { [privateId]: { date, startTime, endTime, animalId } });
  await removeSlot(db(tutor), direct);
  assert.deepEqual((await bob.doc(weekly).get()).data(), {});
  // Simulate a reservation created before weekly occupied times existed.
  const legacy = { ...direct, id: 'legacy', studentId: 'a', occupiedTimeIndexed: true };
  await tutor.doc(weekly).set({ legacy: { date, startTime, endTime } });
  await tutor.doc(priv('legacy')).set(legacy);
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => { stop(); reject(new Error('Missing legacy reservation')); }, 8000);
    const stop = watchReservations(db(tutor), 'tutor', null, slots => {
      if (slots.some(s => s.id === 'legacy' && 'occupiedTimeIndexed' in s && s.occupiedTimeIndexed === 'animal')) {
        stop();
        clearTimeout(timer);
        resolve();
      }
    }, reject);
  });
  assert.deepEqual((await bob.doc(weekly).get()).data(), { legacy: { date, startTime, endTime, animalId } });
  await removeSlot(db(tutor), legacy);
  console.log('PASS weekly anonymous times, owner priority, stale cache, read-only access and legacy migration');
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
  assert.equal(Object.keys((await bob.doc(weekly).get()).data()!).length, 2);
  const [staleId] = await createSlotsForDay(db(tutor), [{ ...day, date: '2099-01-07' }]);
  const stale = (await tutor.doc(pub(staleId)).get()).data() as TimeSlot;
  await tutor.doc(pub(staleId)).update({ status: 'booked', bookedBy: 'b', studentName: 'Minh' });
  await assert.rejects(assignReservation(db(tutor), 'tutor', stale, 'a'), /đã thay đổi/);
  assert.equal((await tutor.doc(pub(staleId)).get()).data()?.bookedBy, 'b');
  await assertFails(bob.doc('users/tutor/schedules/booking_day_' + day.date).get());
  assert.equal(canReserve({ ...day, date: '2026-12-31' }, Date.parse('2026-12-31T11:00:00Z')), false);
  console.log('PASS private direct creation, deletion, concurrent creation and double assignment');

  const config = tutor.doc('users/tutor/settings/booking_config');
  const [cancelId] = await createSlotsForDay(db(tutor), [{ ...day, date: '2099-01-08' }], 'a');
  const booked = (await alice.doc(priv(cancelId)).get()).data() as TimeSlot;
  for (const mode of ['manual_closed', 'manual_finalized', 'manual_open_next']) {
    await config.set({ mode, manualTargetWeekStartDate: '2099-01-12' });
    await assertFails(cancelOwnReservation(db(alice), booked, 'a'));
  }
  await config.set({ mode: 'manual_open_next', manualTargetWeekStartDate: date });
  await assertFails(cancelOwnReservation(db(bob), booked, 'a'));
  await assertFails(alice.doc(priv(cancelId)).delete());
  await assertFails(alice.doc(pub(cancelId)).set({ ...slot, id: cancelId }));
  const before = (await bob.doc(weekly).get()).data()!;
  await cancelOwnReservation(db(alice), booked, 'a');
  const freed = (await bob.doc(pub(cancelId)).get()).data()!;
  assert.equal(freed.status, 'available');
  assert.equal(freed.notes, '');
  assert.equal(freed.studentName, null);
  assert.equal(freed.bookedBy, null);
  assert.equal(freed.date, booked.date);
  assert(!('studentId' in freed));
  assert(!(await tutor.doc(priv(cancelId)).get()).exists);
  delete before[cancelId];
  assert.deepEqual((await bob.doc(weekly).get()).data(), { ...before, _released: cancelId });
  await bob.doc(pub(cancelId)).update({ status: 'booked', bookedBy: 'b', studentName: 'Minh' });
  await assert.rejects(cancelOwnReservation(db(alice), booked, 'a'));
  assert.equal((await bob.doc(pub(cancelId)).get()).data()?.bookedBy, 'b');
  // An old reservation without a weekly mask is still cancellable inside its actual server window.
  await config.set({ mode: 'auto' });
  const now = Date.now();
  const auto = { ...booked, id: 'auto', studentId: 'a', bookingOpensAtMs: now - 60_000,
    bookingClosesAtMs: now + 60_000 };
  await tutor.doc(priv('auto')).set(auto);
  await cancelOwnReservation(db(alice), auto, 'a');
  assert.equal((await bob.doc(pub('auto')).get()).data()?.status, 'available');
  console.log('PASS only the assigned learner may release an open reservation; another student can book once');
} finally {
  await env.cleanup();
}
