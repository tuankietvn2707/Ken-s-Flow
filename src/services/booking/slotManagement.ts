import {createSlotsForDay,removeSlot} from './privateBookings';
import {
  collection,
  query,
  where,
  deleteDoc,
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
import { TIME_SLOTS_COLLECTION, ensureBookingAuthReady } from './constants';
import { filterSlotsByDateRange, isMissingIndexError } from '../../utils/tutorQueryHelpers';

export async function createTimeSlot(slotData: CreateTimeSlotDTO, studentId?: string): Promise<string> {
  const [id] = await createSlotsForDay(db, [slotData], studentId);
  return id;
}

export async function batchCreateTimeSlots(tutorId: string, { dates, timeRanges }: BatchCreateSlotsInput) {
  if (!tutorId || !dates.length || !timeRanges.length) throw new Error('Vui lòng chọn ngày và khung giờ.');
  return batchCreateDirectSlots(
    tutorId,
    dates.flatMap((date) => timeRanges.map((range) => ({ ...range, date })))
  );
}

export function deleteTimeSlot(slot:TimeSlot) {
  return removeSlot(db,slot);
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

  const days = new Map<string, CreateTimeSlotDTO[]>();
  for (const item of slotsToCreate) {
    if (!item.date) continue;
    const day = days.get(item.date) || [];
    day.push({ ...item, tutorId: cleanTutorId });
    days.set(item.date, day);
  }
  const created = await Promise.all(
    [...days.values()].map((day) => createSlotsForDay(db, day, undefined, true))
  );
  return created.flat().length;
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
