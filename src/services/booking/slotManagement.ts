import {
  runTransaction,
  doc,
  collection,
  query,
  where,
  deleteDoc,
  setDoc,
  getCountFromServer,
  getDocs,
  getDocsFromServer,
} from 'firebase/firestore';
import { db } from '../../firebase';
import {
  TimeSlot,
  CreateTimeSlotDTO,
  BatchCreateSlotsInput,
} from '../../types/booking';
import {
  doTimeIntervalsOverlap,
  getSlotBookingWindowBoundsMs,
} from '../../utils/bookingScheduleUtils';
import { TIME_SLOTS_COLLECTION, ensureBookingAuthReady } from './constants';
import { filterSlotsByDateRange, isMissingIndexError } from '../../utils/tutorQueryHelpers';

const tutorDateSlotLocks = new Map<string, Promise<any>>();

async function withTutorDateSlotLock<T>(lockKey: string, task: () => Promise<T>): Promise<T> {
  const prev = tutorDateSlotLocks.get(lockKey) || Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = prev.then(() => current);
  tutorDateSlotLocks.set(lockKey, chained);

  await prev;
  try {
    return await task();
  } finally {
    release();
    if (tutorDateSlotLocks.get(lockKey) === chained) {
      tutorDateSlotLocks.delete(lockKey);
    }
  }
}

function findOverlappingSlot(
  existingSlots: Array<Pick<TimeSlot, 'date' | 'startTime' | 'endTime'>>,
  date: string,
  startTime: string,
  endTime: string
): Pick<TimeSlot, 'date' | 'startTime' | 'endTime'> | undefined {
  return existingSlots.find(
    (s) =>
      s.date === date &&
      doTimeIntervalsOverlap(startTime, endTime, s.startTime, s.endTime)
  );
}

/**
 * Tạo một khung giờ học mới (Dành cho Giáo viên) - Chống tuyệt đối 2 yêu cầu đồng thời
 */
export async function createTimeSlot(slotData: CreateTimeSlotDTO): Promise<string> {
  if (!slotData.tutorId || !slotData.date || !slotData.startTime || !slotData.endTime) {
    throw new Error('Vui lòng điền đầy đủ thông tin: ngày dạy, giờ bắt đầu và giờ kết thúc.');
  }

  if (slotData.startTime >= slotData.endTime) {
    throw new Error('Giờ bắt đầu phải sớm hơn giờ kết thúc.');
  }

  const lockKey = `${slotData.tutorId}__${slotData.date}`;
  return withTutorDateSlotLock(lockKey, async () => {
    const existingDayQuery = query(
      collection(db, TIME_SLOTS_COLLECTION),
      where('tutorId', '==', slotData.tutorId),
      where('date', '==', slotData.date)
    );
    const existingSnap = await getDocs(existingDayQuery);
    const existingSlots: TimeSlot[] = [];
    existingSnap.forEach((d) => existingSlots.push(d.data() as TimeSlot));

    const conflict = findOverlappingSlot(
      existingSlots,
      slotData.date,
      slotData.startTime,
      slotData.endTime
    );
    if (conflict) {
      throw new Error(
        `Khung giờ ${slotData.startTime} - ${slotData.endTime} ngày ${slotData.date} bị trùng hoặc giao nhau với ca dạy đã có (${conflict.startTime} - ${conflict.endTime}).`
      );
    }

    const newDocRef = doc(collection(db, TIME_SLOTS_COLLECTION));
    const dayLockRef = doc(db, `users/${slotData.tutorId}/settings/slot_lock_${slotData.date}`);
    const windowBounds = getSlotBookingWindowBoundsMs(slotData.date);

    const newSlot: TimeSlot = {
      id: newDocRef.id,
      tutorId: slotData.tutorId,
      date: slotData.date,
      startTime: slotData.startTime,
      endTime: slotData.endTime,
      status: 'available',
      bookedBy: null,
      studentName: null,
      createdAt: Date.now(),
      notes: slotData.notes || '',
      weekStartDateStr: windowBounds.weekStartDateStr,
      bookingOpensAtMs: windowBounds.bookingOpensAtMs,
      bookingClosesAtMs: windowBounds.bookingClosesAtMs,
    };

    await runTransaction(db, async (transaction) => {
      const dayLockSnap = await transaction.get(dayLockRef);
      const lockedIntervals: Array<{ id: string; date: string; startTime: string; endTime: string }> =
        dayLockSnap.exists() && Array.isArray(dayLockSnap.data()?.intervals)
          ? dayLockSnap.data()!.intervals
          : [];

      const mergedCheckList = [
        ...existingSlots.map((s) => ({ date: s.date, startTime: s.startTime, endTime: s.endTime })),
        ...lockedIntervals.map((s) => ({ date: slotData.date, startTime: s.startTime, endTime: s.endTime })),
      ];

      const txConflict = findOverlappingSlot(
        mergedCheckList,
        slotData.date,
        slotData.startTime,
        slotData.endTime
      );
      if (txConflict) {
        throw new Error(
          `Khung giờ ${slotData.startTime} - ${slotData.endTime} ngày ${slotData.date} bị trùng hoặc giao nhau với ca dạy đã có (${txConflict.startTime} - ${txConflict.endTime}).`
        );
      }

      const nextIntervals = [
        ...lockedIntervals.filter((item) =>
          existingSlots.some((es) => es.id === item.id) || item.id !== newDocRef.id
        ),
        {
          id: newDocRef.id,
          date: slotData.date,
          startTime: slotData.startTime,
          endTime: slotData.endTime,
        },
      ];

      transaction.set(dayLockRef, {
        tutorId: slotData.tutorId,
        date: slotData.date,
        intervals: nextIntervals,
        updatedAt: Date.now(),
      });
      transaction.set(newDocRef, newSlot);
    });

    return newDocRef.id;
  });
}

/**
 * Tạo hàng loạt khung giờ học cho nhiều ngày (Batch Creator cho Giáo viên) - Bỏ qua các ca bị trùng/giao nhau
 */
export async function batchCreateTimeSlots(
  tutorId: string,
  batchInput: BatchCreateSlotsInput
): Promise<number> {
  const { dates, timeRanges } = batchInput;

  if (!tutorId || dates.length === 0 || timeRanges.length === 0) {
    throw new Error('Vui lòng chọn ít nhất 1 ngày và 1 khung giờ.');
  }

  return withTutorDateSlotLock(`${tutorId}__batch`, async () => {
    const existingQuery = query(
      collection(db, TIME_SLOTS_COLLECTION),
      where('tutorId', '==', tutorId)
    );
    const existingSnap = await getDocs(existingQuery);
    const trackedSlots: Array<Pick<TimeSlot, 'date' | 'startTime' | 'endTime'>> = [];
    existingSnap.forEach((d) => {
      const data = d.data() as TimeSlot;
      trackedSlots.push({ date: data.date, startTime: data.startTime, endTime: data.endTime });
    });

    let count = 0;
    const promises: Promise<void>[] = [];

    for (const date of dates) {
      const windowBounds = getSlotBookingWindowBoundsMs(date);
      for (const tr of timeRanges) {
        if (tr.startTime >= tr.endTime) continue;
        if (findOverlappingSlot(trackedSlots, date, tr.startTime, tr.endTime)) {
          continue;
        }

        const newDocRef = doc(collection(db, TIME_SLOTS_COLLECTION));
        const slot: TimeSlot = {
          id: newDocRef.id,
          tutorId,
          date,
          startTime: tr.startTime,
          endTime: tr.endTime,
          status: 'available',
          bookedBy: null,
          studentName: null,
          createdAt: Date.now(),
          weekStartDateStr: windowBounds.weekStartDateStr,
          bookingOpensAtMs: windowBounds.bookingOpensAtMs,
          bookingClosesAtMs: windowBounds.bookingClosesAtMs,
        };

        trackedSlots.push({ date, startTime: tr.startTime, endTime: tr.endTime });
        promises.push(setDoc(newDocRef, slot));
        count++;
      }
    }

    await Promise.all(promises);
    return count;
  });
}

/**
 * Xóa một khung giờ học (Dành cho Giáo viên)
 */
export async function deleteTimeSlot(slotId: string): Promise<void> {
  if (!slotId) throw new Error('Mã khung giờ không hợp lệ.');
  const slotDocRef = doc(db, TIME_SLOTS_COLLECTION, slotId);
  await deleteDoc(slotDocRef);
}

let knownMissingTimeSlotsDateIndex = false;

export function isTimeSlotsDateIndexKnownMissing(): boolean {
  return knownMissingTimeSlotsDateIndex;
}

export function markTimeSlotsDateIndexMissing(): void {
  knownMissingTimeSlotsDateIndex = true;
}

/**
 * Tải danh sách ca học từ Firestore Server qua HTTP (hỗ trợ giới hạn theo khoảng ngày).
 */
export async function fetchTimeSlotsFromServer(
  tutorId: string,
  startDateStr?: string,
  endDateStr?: string
): Promise<TimeSlot[]> {
  const cleanTutorId = tutorId?.trim();
  if (!cleanTutorId) return [];

  await ensureBookingAuthReady();
  const slotsCol = collection(db, TIME_SLOTS_COLLECTION);
  const ranged = Boolean(startDateStr && endDateStr) && !knownMissingTimeSlotsDateIndex;
  const q = ranged
    ? query(
        slotsCol,
        where('tutorId', '==', cleanTutorId),
        where('date', '>=', startDateStr),
        where('date', '<=', endDateStr)
      )
    : query(slotsCol, where('tutorId', '==', cleanTutorId));

  const mapAndSort = (snapshot: Awaited<ReturnType<typeof getDocs>>, applyClientRange: boolean) => {
    const slots: TimeSlot[] = [];
    snapshot.forEach((docSnap) => {
      slots.push({ id: docSnap.id, ...(docSnap.data() as Omit<TimeSlot, 'id'>) });
    });
    const scoped =
      applyClientRange && startDateStr && endDateStr
        ? filterSlotsByDateRange(slots, startDateStr, endDateStr)
        : slots;
    scoped.sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.startTime.localeCompare(b.startTime);
    });
    return scoped;
  };

  try {
    const snapshot = await getDocsFromServer(q).catch(() => getDocs(q));
    return mapAndSort(snapshot, Boolean(startDateStr && endDateStr) && knownMissingTimeSlotsDateIndex);
  } catch (err) {
    if (Boolean(startDateStr && endDateStr) && isMissingIndexError(err)) {
      knownMissingTimeSlotsDateIndex = true;
      const fallbackQ = query(slotsCol, where('tutorId', '==', cleanTutorId));
      const fallbackSnap = await getDocsFromServer(fallbackQ).catch(() => getDocs(fallbackQ));
      return mapAndSort(fallbackSnap, true);
    }
    console.warn('[BookingService] fetchTimeSlotsFromServer warning:', err);
    return [];
  }
}

export interface BookingSummaryCounts {
  currentWeekCount: number;
  nextWeekCount: number;
  totalSlotsCount: number;
  totalBookedCount: number;
}

/**
 * Đếm số ca cho Tuần hiện tại, Tuần sau và Tổng số ca bằng getCountFromServer
 * để giữ chính xác nút "Tuần này (Txx)" và "Tuần sau (Tyy)" khi xem tuần khác mà không cần tải toàn bộ slot.
 */
export async function fetchBookingSummaryCounts(
  tutorId: string,
  currentWeekStartStr: string,
  currentWeekEndStr: string,
  nextWeekStartStr: string,
  nextWeekEndStr: string
): Promise<BookingSummaryCounts> {
  const cleanTutorId = tutorId?.trim();
  if (!cleanTutorId) {
    return { currentWeekCount: 0, nextWeekCount: 0, totalSlotsCount: 0, totalBookedCount: 0 };
  }

  await ensureBookingAuthReady();
  const slotsCol = collection(db, TIME_SLOTS_COLLECTION);

  if (!knownMissingTimeSlotsDateIndex) {
    try {
      const [curAgg, nxtAgg, totalAgg, bookedAgg] = await Promise.all([
        getCountFromServer(
          query(
            slotsCol,
            where('tutorId', '==', cleanTutorId),
            where('date', '>=', currentWeekStartStr),
            where('date', '<=', currentWeekEndStr)
          )
        ),
        getCountFromServer(
          query(
            slotsCol,
            where('tutorId', '==', cleanTutorId),
            where('date', '>=', nextWeekStartStr),
            where('date', '<=', nextWeekEndStr)
          )
        ),
        getCountFromServer(query(slotsCol, where('tutorId', '==', cleanTutorId))),
        getCountFromServer(
          query(slotsCol, where('tutorId', '==', cleanTutorId), where('status', '==', 'booked'))
        ),
      ]);

      return {
        currentWeekCount: curAgg.data().count,
        nextWeekCount: nxtAgg.data().count,
        totalSlotsCount: totalAgg.data().count,
        totalBookedCount: bookedAgg.data().count,
      };
    } catch (err) {
      if (!isMissingIndexError(err)) throw err;
      knownMissingTimeSlotsDateIndex = true;
    }
  }

  const snap = await getDocs(query(slotsCol, where('tutorId', '==', cleanTutorId)));
  let currentWeekCount = 0;
  let nextWeekCount = 0;
  let totalBookedCount = 0;
  snap.forEach((docSnap) => {
    const s = docSnap.data() as TimeSlot;
    if (s.date >= currentWeekStartStr && s.date <= currentWeekEndStr) currentWeekCount++;
    if (s.date >= nextWeekStartStr && s.date <= nextWeekEndStr) nextWeekCount++;
    if (s.status === 'booked') totalBookedCount++;
  });
  return {
    currentWeekCount,
    nextWeekCount,
    totalSlotsCount: snap.size,
    totalBookedCount,
  };
}

/**
 * Tạo nhanh nhiều khung giờ học với thông tin ngày & giờ tùy biến cho từng ngày
 */
export async function batchCreateDirectSlots(
  tutorId: string,
  slotsToCreate: Array<{
    date: string;
    startTime: string;
    endTime: string;
    notes?: string;
  }>
): Promise<number> {
  const cleanTutorId = tutorId?.trim();
  if (!cleanTutorId || !slotsToCreate || slotsToCreate.length === 0) {
    return 0;
  }

  return withTutorDateSlotLock(`${cleanTutorId}__batch_direct`, async () => {
    const existingQuery = query(
      collection(db, TIME_SLOTS_COLLECTION),
      where('tutorId', '==', cleanTutorId)
    );
    const existingSnap = await getDocs(existingQuery);
    const trackedSlots: Array<Pick<TimeSlot, 'date' | 'startTime' | 'endTime'>> = [];
    existingSnap.forEach((d) => {
      const data = d.data() as TimeSlot;
      trackedSlots.push({ date: data.date, startTime: data.startTime, endTime: data.endTime });
    });

    let count = 0;
    const promises: Promise<void>[] = [];

    for (const s of slotsToCreate) {
      if (!s.date || !s.startTime || !s.endTime) continue;
      if (s.startTime >= s.endTime) continue;
      if (findOverlappingSlot(trackedSlots, s.date, s.startTime, s.endTime)) {
        continue;
      }

      const windowBounds = getSlotBookingWindowBoundsMs(s.date);
      const newDocRef = doc(collection(db, TIME_SLOTS_COLLECTION));
      const slot: TimeSlot = {
        id: newDocRef.id,
        tutorId: cleanTutorId,
        date: s.date,
        startTime: s.startTime,
        endTime: s.endTime,
        status: 'available',
        bookedBy: null,
        studentName: null,
        notes: s.notes || '',
        createdAt: Date.now(),
        weekStartDateStr: windowBounds.weekStartDateStr,
        bookingOpensAtMs: windowBounds.bookingOpensAtMs,
        bookingClosesAtMs: windowBounds.bookingClosesAtMs,
      };

      trackedSlots.push({ date: s.date, startTime: s.startTime, endTime: s.endTime });
      promises.push(setDoc(newDocRef, slot));
      count++;
    }

    await Promise.all(promises);
    return count;
  });
}

/**
 * Tự động dọn dẹp các lịch học của tuần cũ đã chốt (trước cutoffDate)
 */
export async function cleanupPastClosedSlots(
  tutorId: string,
  cutoffDateStr: string
): Promise<number> {
  const cleanTutorId = tutorId?.trim();
  if (!cleanTutorId || !cutoffDateStr) return 0;

  try {
    const q = query(
      collection(db, TIME_SLOTS_COLLECTION),
      where('tutorId', '==', cleanTutorId)
    );

    const snapshot = await getDocs(q);
    const toDelete: Promise<void>[] = [];

    snapshot.forEach((docSnap) => {
      const data = docSnap.data() as TimeSlot;
      if (data.date && data.date < cutoffDateStr && data.status !== 'booked') {
        toDelete.push(deleteDoc(docSnap.ref));
      }
    });

    if (toDelete.length > 0) {
      await Promise.all(toDelete);
      console.log(`[BookingService] Đã dọn dẹp ${toDelete.length} ca trống của tuần cũ trước ${cutoffDateStr} (giữ nguyên toàn bộ ca đã có học viên)`);
    }

    return toDelete.length;
  } catch (error) {
    console.error('[BookingService] Lỗi khi dọn dẹp lịch tuần cũ:', error);
    return 0;
  }
}

/**
 * Xóa toàn bộ các ca học trong một tuần cụ thể (Dành cho Giáo viên muốn làm mới tuần)
 */
export async function cleanupWeekSlots(
  tutorId: string,
  startDateStr: string,
  endDateStr: string
): Promise<number> {
  const cleanTutorId = tutorId?.trim();
  if (!cleanTutorId || !startDateStr || !endDateStr) return 0;

  try {
    const q = query(
      collection(db, TIME_SLOTS_COLLECTION),
      where('tutorId', '==', cleanTutorId)
    );

    const snapshot = await getDocs(q);
    const toDelete: Promise<void>[] = [];

    snapshot.forEach((docSnap) => {
      const data = docSnap.data() as TimeSlot;
      if (data.date && data.date >= startDateStr && data.date <= endDateStr) {
        toDelete.push(deleteDoc(docSnap.ref));
      }
    });

    if (toDelete.length > 0) {
      await Promise.all(toDelete);
    }

    return toDelete.length;
  } catch (error) {
    console.error('[BookingService] Lỗi khi xóa ca học theo tuần:', error);
    throw error;
  }
}
