import {
  collection,
  deleteField,
  doc,
  getDocsFromServer,
  onSnapshot,
  query,
  runTransaction,
  where,
  type Firestore,
  type Transaction,
} from 'firebase/firestore';
import { getCuteAnimal } from '../../utils/cuteAnimalMask';
import type { TimeSlot, CreateTimeSlotDTO } from '../../types/booking';
import { doTimeIntervalsOverlap, getSlotBookingWindowBoundsMs } from '../../utils/bookingScheduleUtils';

// /schedules has owner-only writes and studentId-scoped reads, unlike the shared slot feed.
// Never put a private record in time_slots, even temporarily, or in the tutor-wide slot cache.
const schedules = (db: Firestore, tutor: string) => collection(db, 'users', tutor, 'schedules');
const privateSlot = (db: Firestore, tutor: string, id: string) =>
  doc(schedules(db, tutor), 'reserved_' + id);
const sharedSlot = (db: Firestore, id: string) => doc(db, 'time_slots', id);
const guard = (db: Firestore, tutor: string, date: string) =>
  doc(schedules(db, tutor), 'booking_day_' + date);

// Write a fresh value even on the first two consecutive edits of a day.
// A random Firestore ID is generated locally and does not create another document.
const newRevision = (db: Firestore, tutor: string) => ({ revision: doc(schedules(db, tutor)).id });

// One teacher-writable document per week. Never spread a reservation into
// this document: the student portal may read it, including from the SDK cache.
function occupiedWeek(db: Firestore, tutor: string, monday: string) {
  return doc(db, 'users', tutor, 'settings', 'reserved_times_' + monday);
}

function writeOccupiedTime(db: Firestore, tx: Transaction, slot: TimeSlot, remove = false) {
  const { id, tutorId, date, startTime, endTime } = slot;
  const { weekStartDateStr } = getSlotBookingWindowBoundsMs(date);
  if (!remove && !slot.bookedBy) throw new Error('Thiếu học viên đặt trước.');
  tx.set(occupiedWeek(db, tutorId, weekStartDateStr), {
    [id]: remove ? deleteField() : { date, startTime, endTime, animalId: getCuteAnimal(slot.bookedBy!).id },
  }, { merge: true });
}

export function watchOccupiedTimes(
  db: Firestore, tutor: string, monday: string,
  onChange: (slots: TimeSlot[]) => void, onError: (error: Error) => void,
) {
  return onSnapshot(occupiedWeek(db, tutor, monday), (snapshot) => {
    const slots: TimeSlot[] = [];
    for (const [id, time] of Object.entries(snapshot.data() ?? {})) {
      if (id === '_released' || !time?.date || !time.startTime || !time.endTime) continue;
      const { date, startTime, endTime, animalId } = time;
      slots.push({
        id, tutorId: tutor, date, startTime, endTime, animalId, status: 'booked',
        bookedBy: null, studentName: null, reservedByTutor: true, createdAt: 0,
      });
    }
    onChange(slots);
  }, onError);
}

// Upgrade pre-existing reservations from an authenticated teacher snapshot.
// Re-read inside the transaction so reopening/deleting a slot wins over stale data.
async function indexLegacyReservations(db: Firestore, tutor: string, slots: TimeSlot[]) {
  for (let offset = 0; offset < slots.length; offset += 40) {
    const batch = slots.slice(offset, offset + 40);
    await runTransaction(db, async (tx) => {
      const docs = await Promise.all(batch.map(s => tx.get(privateSlot(db, tutor, s.id))));
      for (const snapshot of docs) {
        const data = snapshot.data();
        if (!data?.reservedByTutor || data.occupiedTimeIndexed === 'animal' || data.tutorId !== tutor ||
            data.status !== 'booked' || data.bookedBy !== data.studentId ||
            snapshot.id !== 'reserved_' + data.id) continue;
        writeOccupiedTime(db, tx, data as TimeSlot);
        tx.update(snapshot.ref, { occupiedTimeIndexed: 'animal' });
      }
    });
  }
}

export function watchReservations(
  db: Firestore,
  tutor: string,
  studentId: string | null,
  onChange: (slots: TimeSlot[]) => void,
  onError: (error: Error) => void,
) {
  let indexing = false;
  const source = schedules(db, tutor);
  const scope =
    studentId === null ? where('reservedByTutor', '==', true) : where('studentId', '==', studentId);
  return onSnapshot(
    query(source, scope),
    { includeMetadataChanges: true },
    (snapshot) => {
      if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
      const slots: TimeSlot[] = [];
      const legacy: TimeSlot[] = [];
      for (const entry of snapshot.docs) {
        const s = entry.data();
        if (
          s.reservedByTutor === true &&
          s.tutorId === tutor &&
          s.status === 'booked' &&
          s.bookedBy === s.studentId &&
          (studentId === null || s.studentId === studentId)
        ) {
          slots.push(s as TimeSlot);
          if (studentId === null && s.occupiedTimeIndexed !== 'animal' &&
              (canReserve(s as TimeSlot) || getSlotBookingWindowBoundsMs(s.date).bookingClosesAtMs >= Date.now())) {
            legacy.push(s as TimeSlot);
          }
        }
      }
      onChange(slots);
      if (legacy.length && !indexing) {
        indexing = true;
        void indexLegacyReservations(db, tutor, legacy)
          .catch(onError)
          .finally(() => { indexing = false; });
      }
    },
    (error) => {
      onChange([]);
      onError(error);
    },
  );
}

export function mergeSlots(shared: TimeSlot[], privateSlots: TimeSlot[]) {
  const byId = new Map(shared.map((s) => [s.id, s]));
  for (const slot of privateSlots) byId.set(slot.id, slot);
  return [...byId.values()].sort(
    (a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime),
  );
}

// A stale cached opening must not replace an occupied time. The learner's
// own private record, however, takes precedence over the anonymous one.
export function visibleWeekSlots(scheduled: TimeSlot[], occupied: TimeSlot[], open: boolean) {
  if (!open || !occupied.length) return scheduled;
  return mergeSlots(scheduled, [...occupied, ...scheduled.filter(slot => slot.reservedByTutor)]);
}

export function canReserve(slot: Pick<TimeSlot, 'date' | 'startTime'>, now = Date.now()) {
  return Date.parse(slot.date + 'T' + slot.startTime + ':00+07:00') > now;
}

async function reserve(db: Firestore, tx: Transaction, slot: TimeSlot, studentId: string) {
  if (!canReserve(slot)) throw new Error('Chỉ có thể đặt trước ca chưa bắt đầu.');
  const profile = await tx.get(doc(db, 'users', slot.tutorId, 'students', studentId));
  const student = profile.data();
  if (!student || student.role === 'client' || student.status === 'inactive')
    throw new Error('Vui lòng chọn học viên đang học.');
  const studentName =
    student.name?.trim() || [student.lastName, student.firstName].filter(Boolean).join(' ');
  if (!studentName) throw new Error('Học viên chưa có tên.');
  writeOccupiedTime(db, tx, { ...slot, bookedBy: studentId });
  tx.set(privateSlot(db, slot.tutorId, slot.id), {
    ...slot,
    occupiedTimeIndexed: 'animal',
    status: 'booked',
    reservedByTutor: true,
    studentId,
    bookedBy: studentId,
    studentName,
    bookedAt: Date.now(),
  });
}

function checkSlot(expected: TimeSlot, current?: TimeSlot) {
  if (
    !current ||
    current.id !== expected.id ||
    current.tutorId !== expected.tutorId ||
    current.date !== expected.date ||
    current.startTime !== expected.startTime ||
    current.endTime !== expected.endTime ||
    current.status !== expected.status ||
    current.bookedBy !== expected.bookedBy ||
    current.bookedAt !== expected.bookedAt
  )
    throw new Error('Ca học đã thay đổi. Vui lòng kiểm tra lại lịch.');
}

export async function assignReservation(
  db: Firestore,
  tutor: string,
  slot: TimeSlot,
  studentId: string,
) {
  if (!studentId || slot.tutorId !== tutor || slot.status !== 'available' || slot.bookedBy)
    throw new Error('Chỉ có thể gán ca còn trống.');
  return runTransaction(db, async (tx) => {
    const ref = sharedSlot(db, slot.id);
    const current = (await tx.get(ref)).data() as TimeSlot;
    checkSlot(slot, current);
    const destination = privateSlot(db, tutor, slot.id);
    if ((await tx.get(destination)).exists()) throw new Error('Ca này đã được đặt trước.');
    // Remove any earlier single-slot lock from the shared settings collection.
    const oldLock = doc(db, 'users', tutor, 'settings', 'slot_lock_' + slot.date);
    const intervals = (await tx.get(oldLock)).data()?.intervals;
    await reserve(db, tx, current, studentId);
    if (Array.isArray(intervals) && intervals.some((s) => s.id === slot.id))
      tx.update(oldLock, { intervals: intervals.filter((s) => s.id !== slot.id) });
    tx.delete(ref);
    tx.set(guard(db, tutor, slot.date), newRevision(db, tutor));
  });
}

function available(input: CreateTimeSlotDTO, id: string): TimeSlot {
  const { date, startTime, endTime, tutorId } = input;
  return {
    id,
    tutorId,
    date,
    startTime,
    endTime,
    notes: input.notes || '',
    status: 'available',
    bookedBy: null,
    studentName: null,
    createdAt: Date.now(),
    ...getSlotBookingWindowBoundsMs(date),
  };
}

// The lesson stays private until cancelled. Release the exact same interval
// and remove its weekly mask atomically, without publishing any private fields.
export async function cancelOwnReservation(db: Firestore, slot: TimeSlot, studentId: string) {
  const { id, tutorId } = slot;
  if (!studentId || !slot.reservedByTutor || slot.bookedBy !== studentId)
    throw new Error('Bạn chỉ có thể hủy ca của mình.');
  return runTransaction(db, async tx => {
    const ref = privateSlot(db, tutorId, id);
    const current = (await tx.get(ref)).data();
    checkSlot(slot, current as TimeSlot);
    if (!current?.reservedByTutor || current.studentId !== studentId || current.status !== 'booked')
      throw new Error('Ca học đã thay đổi. Vui lòng kiểm tra lại lịch.');
    const { date, startTime, endTime, createdAt } = current;
    const { weekStartDateStr, bookingOpensAtMs, bookingClosesAtMs } = current;
    const weekly = occupiedWeek(db, tutorId, weekStartDateStr);
    const times = await tx.get(weekly);
    if (times.data()?.[id]) {
      tx.set(weekly, { [id]: deleteField(), _released: id }, { merge: true });
    }
    tx.set(sharedSlot(db, id), {
      id, tutorId, date, startTime, endTime, createdAt, weekStartDateStr,
      bookingOpensAtMs, bookingClosesAtMs, status: 'available',
      bookedBy: null, studentName: null, notes: '',
    });
    tx.delete(ref);
    return slot;
  });
}

export async function removeSlot(db: Firestore, slot: TimeSlot, reopen = false) {
  const { id, tutorId, date } = slot;
  if (reopen && !slot.reservedByTutor) throw new Error('Không phải ca đặt trước.');
  return runTransaction(db, async (tx) => {
    const ref = slot.reservedByTutor ? privateSlot(db, tutorId, id) : sharedSlot(db, id);
    checkSlot(slot, (await tx.get(ref)).data() as TimeSlot);
    if (slot.reservedByTutor) writeOccupiedTime(db, tx, slot, true);
    if (reopen) {
      // Whitelist public fields. The private notes and identity must not follow a reopened slot.
      tx.set(sharedSlot(db, id), available({ ...slot, notes: '' }, id));
    }
    tx.delete(ref);
    tx.set(guard(db, tutorId, date), newRevision(db, tutorId));
  });
}

// Firestore's web transaction API reads documents, not queries. Read a day revision
// first and advance it for every create/move/delete, so concurrent range checks retry.
export function createSlotsForDay(
  db: Firestore,
  inputs: CreateTimeSlotDTO[],
  studentId?: string,
  skipConflicts = false,
) {
  if (!inputs.length) throw new Error('Vui lòng nhập khung giờ.');
  const { tutorId, date } = inputs[0];
  if (
    !tutorId ||
    !date ||
    inputs.some((s) => s.date !== date || s.tutorId !== tutorId) ||
    (studentId && inputs.length !== 1)
  )
    throw new Error('Ngày hoặc giáo viên không hợp lệ.');
  return runTransaction(db, async (tx) => {
    const lock = guard(db, tutorId, date);
    await tx.get(lock);
    // Learner cancellation moves a slot from private to shared without
    // modifying the teacher's day guard. Read in that order to avoid a gap.
    const own = await getDocsFromServer(
      query(schedules(db, tutorId), where('reservedByTutor', '==', true), where('date', '==', date)),
    );
    const shared = await getDocsFromServer(
      query(collection(db, 'time_slots'), where('tutorId', '==', tutorId), where('date', '==', date)),
    );
    const busy = [...shared.docs, ...own.docs].map((d) => d.data() as TimeSlot);
    const ids: string[] = [];
    for (const input of inputs) {
      const { startTime, endTime } = input;
      if (!startTime || !endTime || startTime >= endTime) {
        if (skipConflicts) continue;
        throw new Error('Giờ bắt đầu phải sớm hơn giờ kết thúc.');
      }
      const conflict = busy.find((s) =>
        doTimeIntervalsOverlap(startTime, endTime, s.startTime, s.endTime),
      );
      if (conflict) {
        if (skipConflicts) continue;
        throw new Error(
          'Trùng ca ' + conflict.startTime + ' – ' + conflict.endTime + ' ngày ' + date + '.',
        );
      }
      const ref = doc(collection(db, 'time_slots'));
      const slot = available(input, ref.id);
      if (studentId) await reserve(db, tx, slot, studentId);
      else tx.set(ref, slot);
      ids.push(slot.id);
      busy.push(slot);
    }
    if (ids.length) tx.set(lock, newRevision(db, tutorId));
    return ids;
  });
}
