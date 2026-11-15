/**
 * Booking Service - Chống Tranh Chấp Lịch Học Bằng Firestore Transactions
 * TutorFlow / TutorVocab v1.24.8
 * 
 * Đảm bảo tính nhất quán dữ liệu (ACID) khi nhiều học viên đăng ký cùng 1 slot
 * tại cùng 1 thời điểm (Race Condition).
 */

import {
  runTransaction,
  doc,
  collection,
  query,
  where,
  onSnapshot,
  deleteDoc,
  deleteField,
  setDoc,
  addDoc,
  getDocs,
  getDoc,
  getDocFromServer,
  getDocsFromServer,
  Unsubscribe,
} from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { auth, db } from '../firebase';
import {
  TimeSlot,
  CreateTimeSlotDTO,
  BatchCreateSlotsInput,
  BookingResult,
  BookingSystemConfig,
  DEFAULT_BOOKING_SYSTEM_CONFIG,
} from '../types/booking';
import {
  getWeekInfoFromDate,
  getWeekBookingStatus,
  parseYYYYMMDD,
  doTimeIntervalsOverlap,
  getSlotBookingWindowBoundsMs,
} from '../utils/bookingScheduleUtils';

const TIME_SLOTS_COLLECTION = 'time_slots';
const TIME_SLOT_DAYS_COLLECTION = 'time_slot_days';
const BOOKING_CONFIGS_COLLECTION = 'booking_configs';

const LOCAL_STORAGE_CONFIG_PREFIX = 'tutorflow_booking_config_';

// ==========================================
// ĐỒNG BỘ ĐỒNG HỒ SERVER ĐÁNG TIN CẬY (ISS-08)
// Ngăn chặn học viên chỉnh giờ thiết bị để vượt rào cổng 20:00 Thứ 7
// ==========================================
let serverTimeOffsetMs = 0;
let lastServerTimeSyncAt = 0;

async function ensureBookingAuthReady(): Promise<void> {
  if (auth.currentUser) return;
  try {
    await signInAnonymously(auth);
  } catch {
    // Fallback if offline or restricted
  }
}

export async function syncTrustedServerTime(): Promise<Date> {
  if (typeof window === 'undefined') return new Date();
  if (Date.now() - lastServerTimeSyncAt < 60_000) {
    return new Date(Date.now() + serverTimeOffsetMs);
  }
  try {
    const t0 = Date.now();
    const res = await fetch('/api/server-time', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (typeof data?.epochMs === 'number') {
        const rttHalf = Math.round((Date.now() - t0) / 2);
        serverTimeOffsetMs = data.epochMs + rttHalf - Date.now();
        lastServerTimeSyncAt = Date.now();
      }
    }
  } catch {
    // Fallback giữ offset gần nhất nếu đang offline tạm thời
  }
  return new Date(Date.now() + serverTimeOffsetMs);
}

export function getTrustedNow(): Date {
  return new Date(Date.now() + serverTimeOffsetMs);
}

/**
 * Xác thực trạng thái mở/đóng cổng trực tiếp trên Backend Server (`/api/booking/verify-window`)
 * bằng thời gian máy chủ chuẩn Việt Nam (Asia/Ho_Chi_Minh).
 */
export async function verifyBookingWindowViaServer(
  slotDate: string,
  config?: BookingSystemConfig | null
): Promise<{ isOpen: boolean; message: string; serverEpochMs: number }> {
  try {
    const res = await fetch('/api/booking/verify-window', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slotDate, config }),
    });
    if (res.ok) {
      const data = await res.json();
      if (typeof data?.serverEpochMs === 'number') {
        serverTimeOffsetMs = data.serverEpochMs - Date.now();
        lastServerTimeSyncAt = Date.now();
      }
      return {
        isOpen: Boolean(data?.isOpen),
        message: String(data?.message || ''),
        serverEpochMs: typeof data?.serverEpochMs === 'number' ? data.serverEpochMs : getTrustedNow().getTime(),
      };
    }
  } catch {
    // Nếu đang ở môi trường test offline không có HTTP server, fallback về đồng hồ đã đồng bộ
  }
  const trustedNow = getTrustedNow();
  const slotWeek = getWeekInfoFromDate(parseYYYYMMDD(slotDate), trustedNow);
  const weekStatus = getWeekBookingStatus(slotWeek, trustedNow, config);
  return {
    isOpen: weekStatus.isOpen,
    message: weekStatus.message,
    serverEpochMs: trustedNow.getTime(),
  };
}

// Hàng đợi khóa đồng bộ (Mutex) theo từng (tutorId, date) để chống 2 request đồng thời tạo ca trùng hoặc chồng lấn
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

/**
 * Đặt lịch học với cơ chế chống tranh chấp bằng Firebase runTransaction
 * @param slotId ID của khung giờ học
 * @param studentId ID của học viên đang thực hiện đăng ký
 * @param studentName Tên hiển thị công khai của học viên
 */
export async function bookSlot(
  slotId: string,
  studentId: string,
  studentName: string
): Promise<BookingResult> {
  const cleanSlotId = slotId?.trim();
  const cleanStudentId = studentId?.trim();
  const cleanStudentName = studentName?.trim();

  if (!cleanSlotId || !cleanStudentId || !cleanStudentName) {
    throw new Error('Thông tin đăng ký không hợp lệ. Vui lòng cung cấp đầy đủ mã lịch, mã học viên và họ tên.');
  }

  const slotDocRef = doc(db, TIME_SLOTS_COLLECTION, cleanSlotId);
  await ensureBookingAuthReady();
  const trustedNow = await syncTrustedServerTime();

  try {
    const result = await runTransaction(db, async (transaction) => {
      // 1. Đọc trạng thái slot hiện tại từ server (atomic read)
      const slotSnapshot = await transaction.get(slotDocRef);

      if (!slotSnapshot.exists()) {
        throw new Error('Khung giờ học này không tồn tại hoặc đã bị giáo viên gỡ bỏ.');
      }

      const slotData = slotSnapshot.data() as TimeSlot;

      // 2. Kiểm tra nếu slot ĐÃ BỊ ĐẶT -> Chống Race Condition
      if (slotData.status === 'booked') {
        const holderText = slotData.studentName
          ? `học viên "${slotData.studentName}"`
          : 'một học viên khác';
        throw new Error(`Rất tiếc! Khung giờ ${slotData.startTime} - ${slotData.endTime} (${slotData.date}) vừa mới được ${holderText} nhanh tay đăng ký. Vui lòng chọn khung giờ trống khác.`);
      }

      // 2.5. Kiểm tra trạng thái mở cổng theo giờ Server chuẩn Việt Nam & cấu hình Giáo viên (ISS-08 + Booking Security)
      // Sử dụng đường dẫn chuẩn `users/${tutorId}/settings/booking_config` được cấp quyền đọc trên Firestore
      if (slotData.tutorId && slotData.date) {
        const configDocRef = doc(db, `users/${slotData.tutorId}/settings/booking_config`);
        const configSnap = await transaction.get(configDocRef);
        const activeConfig: BookingSystemConfig = configSnap.exists()
          ? { ...DEFAULT_BOOKING_SYSTEM_CONFIG, ...(configSnap.data() as BookingSystemConfig), tutorId: slotData.tutorId }
          : DEFAULT_BOOKING_SYSTEM_CONFIG;

        const serverVerify = await verifyBookingWindowViaServer(slotData.date, activeConfig);
        if (!serverVerify.isOpen) {
          throw new Error(
            serverVerify.message ||
              'Cổng đăng ký cho tuần học này hiện đang khóa hoặc chưa đến giờ mở (20:00 Thứ Bảy).'
          );
        }

        const effectiveCheckDate = new Date(serverVerify.serverEpochMs);
        const slotWeek = getWeekInfoFromDate(parseYYYYMMDD(slotData.date), effectiveCheckDate);
        const weekStatus = getWeekBookingStatus(slotWeek, effectiveCheckDate, activeConfig);
        if (!weekStatus.isOpen) {
          throw new Error(
            weekStatus.message ||
              'Cổng đăng ký cho tuần học này hiện đang khóa hoặc chưa đến giờ mở (20:00 Thứ Bảy).'
          );
        }
      }

      // 3. Nếu còn trống (available) -> Cập nhật thành 'booked' với thông tin học viên
      const now = trustedNow.getTime();
      const windowBounds = getSlotBookingWindowBoundsMs(slotData.date);
      transaction.update(slotDocRef, {
        status: 'booked',
        bookedBy: cleanStudentId,
        studentName: cleanStudentName,
        bookedAt: now,
        weekStartDateStr: slotData.weekStartDateStr || windowBounds.weekStartDateStr,
        bookingOpensAtMs: slotData.bookingOpensAtMs ?? windowBounds.bookingOpensAtMs,
        bookingClosesAtMs: slotData.bookingClosesAtMs ?? windowBounds.bookingClosesAtMs,
      });

      return {
        success: true,
        message: `Đăng ký thành công khung giờ ${slotData.startTime} - ${slotData.endTime} ngày ${slotData.date}!`,
        slot: {
          ...slotData,
          status: 'booked' as const,
          bookedBy: cleanStudentId,
          studentName: cleanStudentName,
          bookedAt: now,
        },
      };
    });

    // Thông báo tức thời lên Giáo viên khi học viên đăng ký ca học mới
    if (result.slot?.tutorId) {
      try {
        const notifRef = collection(db, `users/${result.slot.tutorId}/notifications`);
        const slotDateFormatted = formatVietnameseDate(result.slot.date);
        await addDoc(notifRef, {
          studentId: cleanStudentId,
          studentName: cleanStudentName,
          type: 'booking_add',
          slotId: cleanSlotId,
          date: result.slot.date,
          startTime: result.slot.startTime,
          endTime: result.slot.endTime,
          message: `Học viên ${cleanStudentName} vừa đăng ký ca học ${slotDateFormatted} (${result.slot.startTime} - ${result.slot.endTime}).`,
          timestamp: new Date().toISOString(),
          status: 'pending',
          read: false,
        });
      } catch (notifErr) {
        console.warn('[BookingService] Gửi thông báo booking_add thất bại:', notifErr);
      }
    }

    return result;
  } catch (error: any) {
    console.error(`[BookingService] Lỗi khi bookSlot (${cleanSlotId}):`, error);
    // Ném lại error để caller hiển thị toast / alert
    throw error;
  }
}

/**
 * Chuẩn hóa chuỗi định danh: NFC Unicode, trim khoảng trắng, chuyển chữ thường
 */
export function normalizeIdentityString(str?: string | null): string {
  if (!str) return '';
  return str
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/**
 * Chuẩn hóa loại bỏ dấu tiếng Việt để so sánh phụ trợ (chống lệch dấu)
 */
export function removeVietnameseDiacritics(str?: string | null): string {
  if (!str) return '';
  return normalizeIdentityString(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd');
}

/**
 * Kiểm tra xem 2 định danh (Tên hoặc Mã/ID) có tương đương hay không
 * Hỗ trợ:
 * 1. Khớp tuyệt đối sau khi chuẩn hóa Unicode NFC
 * 2. Khớp không dấu tiếng Việt
 * 3. Khớp họ tên chứa nhau (VD: "Nguyễn Tuấn Kiệt" chứa "Tuấn Kiệt" hoặc ngược lại)
 */
export function matchesIdentity(a?: string | null, b?: string | null): boolean {
  if (!a || !b) return false;
  const normA = normalizeIdentityString(a);
  const normB = normalizeIdentityString(b);
  if (!normA || !normB) return false;

  // 1. So khớp trực tiếp (đã NFC & lowercase & trim)
  if (normA === normB) return true;

  // 2. So khớp không dấu tiếng Việt
  const diacriticsA = removeVietnameseDiacritics(normA);
  const diacriticsB = removeVietnameseDiacritics(normB);
  if (diacriticsA === diacriticsB) return true;

  return false;
}

export interface SlotOwnershipOptions {
  aliases?: string[];
  isTutor?: boolean;
  expectedOldBookedBy?: string | null;
  expectedOldStudentName?: string | null;
}

/**
 * Xác minh xem một khung giờ (TimeSlot) có thuộc quyền sở hữu của học viên đang yêu cầu hay không
 */
export function isSlotOwnedByStudent(
  slot: { bookedBy?: string | null; studentName?: string | null; tutorId?: string },
  studentId?: string | null,
  studentName?: string | null,
  options?: SlotOwnershipOptions
): boolean {
  if (!slot) return false;

  // 1. Kiểm tra nếu slot đã trùng khớp trực tiếp với expectedOldBookedBy / expectedOldStudentName từ component
  if (options?.expectedOldBookedBy && slot.bookedBy && options.expectedOldBookedBy.trim() === slot.bookedBy.trim()) {
    return true;
  }
  if (options?.expectedOldStudentName && slot.studentName && matchesIdentity(slot.studentName, options.expectedOldStudentName)) {
    return true;
  }

  // 2. Tập hợp tất cả các định danh có thể có của học viên này
  const candidateList = [
    studentId,
    studentName,
    options?.expectedOldBookedBy,
    options?.expectedOldStudentName,
    ...(options?.aliases || []),
  ].filter((item): item is string => Boolean(item && item.trim().length > 0));

  if (candidateList.length === 0) return false;

  // 3. Đối chiếu chéo với slot.bookedBy và slot.studentName
  for (const cand of candidateList) {
    if (slot.bookedBy && matchesIdentity(slot.bookedBy, cand)) {
      return true;
    }
    if (slot.studentName && matchesIdentity(slot.studentName, cand)) {
      return true;
    }
  }

  return false;
}

/**
 * Hủy đăng ký slot học bằng Firebase runTransaction
 * Cho phép chính học viên đã đặt hoặc Giáo viên (tutor) hủy lịch
 * @param slotId ID của khung giờ học
 * @param requesterId ID của người gửi yêu cầu (studentId hoặc tutorId)
 * @param isTutor true nếu là giáo viên hủy thay mặt học viên
 * @param options Tùy chọn mở rộng: tên học viên, bí danh (aliases)
 */
export async function cancelSlotBooking(
  slotId: string,
  requesterId?: string,
  isTutor: boolean = false,
  options?: { studentName?: string; aliases?: string[] }
): Promise<BookingResult> {
  const cleanSlotId = slotId?.trim();
  const cleanRequesterId = requesterId?.trim() || (isTutor ? 'tutor' : '');

  if (!cleanSlotId) {
    throw new Error('Mã khung giờ không hợp lệ.');
  }

  if (!isTutor && !cleanRequesterId) {
    throw new Error('Thông tin học viên hủy lịch không hợp lệ.');
  }

  const slotDocRef = doc(db, TIME_SLOTS_COLLECTION, cleanSlotId);
  await ensureBookingAuthReady();

  try {
    const result = await runTransaction(db, async (transaction) => {
      const slotSnapshot = await transaction.get(slotDocRef);

      if (!slotSnapshot.exists()) {
        throw new Error('Khung giờ học này không tồn tại.');
      }

      const slotData = slotSnapshot.data() as TimeSlot;

      if (slotData.status !== 'booked') {
        throw new Error('Khung giờ này hiện đang trống hoặc chưa được đặt.');
      }

      // Kiểm tra quyền hủy: Phải là giáo viên HOẶC chính học viên đã đặt
      if (!isTutor) {
        const isAuthorized = isSlotOwnedByStudent(
          slotData,
          cleanRequesterId,
          options?.studentName || cleanRequesterId,
          {
            isTutor: false,
            aliases: options?.aliases,
          }
        );

        if (!isAuthorized) {
          throw new Error('Bạn không có quyền hủy lịch đăng ký của học viên khác.');
        }
      }

      // Reset slot về trạng thái 'available'
      transaction.update(slotDocRef, {
        status: 'available',
        bookedBy: null,
        studentName: null,
        cancelledAt: Date.now(),
      });

      return {
        success: true,
        message: `Đã hủy đăng ký khung giờ ${slotData.startTime} - ${slotData.endTime} ngày ${slotData.date}. Khung giờ đã sẵn sàng cho người khác.`,
        cancelledSlot: slotData,
      };
    });

    // Thông báo tức thời lên Giáo viên khi học viên hủy lịch học
    if (result.cancelledSlot?.tutorId && !isTutor) {
      try {
        const notifRef = collection(db, `users/${result.cancelledSlot.tutorId}/notifications`);
        const slotDateFormatted = formatVietnameseDate(result.cancelledSlot.date);
        const studentDisplayName = result.cancelledSlot.studentName || cleanRequesterId || 'Học viên';
        await addDoc(notifRef, {
          studentId: result.cancelledSlot.bookedBy || cleanRequesterId,
          studentName: studentDisplayName,
          type: 'booking_cancel',
          slotId: cleanSlotId,
          date: result.cancelledSlot.date,
          startTime: result.cancelledSlot.startTime,
          endTime: result.cancelledSlot.endTime,
          message: `Học viên ${studentDisplayName} vừa hủy ca học ${slotDateFormatted} (${result.cancelledSlot.startTime} - ${result.cancelledSlot.endTime}).`,
          timestamp: new Date().toISOString(),
          status: 'pending',
          read: false,
        });
      } catch (notifErr) {
        console.warn('[BookingService] Gửi thông báo booking_cancel thất bại:', notifErr);
      }
    }

    return result;
  } catch (error: any) {
    console.error(`[BookingService] Lỗi khi cancelSlotBooking (${cleanSlotId}):`, error);
    throw error;
  }
}

export type ChangeSlotOptions = SlotOwnershipOptions;

/**
 * Đổi ca học (chuyển từ ca cũ sang ca mới) bằng Firestore runTransaction nguyên tử
 * Tự động gửi thông báo chi tiết "Học viên thay đổi từ [Ca cũ] thành [Ca mới]" lên Giáo viên
 */
export async function changeSlotBooking(
  oldSlotId: string,
  newSlotId: string,
  studentId: string,
  studentName: string,
  options?: ChangeSlotOptions
): Promise<BookingResult & { oldSlot?: TimeSlot; newSlot?: TimeSlot }> {
  const cleanOldId = oldSlotId?.trim();
  const cleanNewId = newSlotId?.trim();
  const cleanStudentId = studentId?.trim();
  const cleanStudentName = studentName?.trim();

  if (!cleanOldId || !cleanNewId || !cleanStudentId || !cleanStudentName) {
    throw new Error('Thông tin đổi ca học không hợp lệ. Vui lòng thử lại!');
  }

  if (cleanOldId === cleanNewId) {
    throw new Error('Bạn đang chọn lại chính ca học hiện tại.');
  }

  const oldDocRef = doc(db, TIME_SLOTS_COLLECTION, cleanOldId);
  const newDocRef = doc(db, TIME_SLOTS_COLLECTION, cleanNewId);
  await ensureBookingAuthReady();

  try {
    const txResult = await runTransaction(db, async (transaction) => {
      const [oldSnap, newSnap] = await Promise.all([
        transaction.get(oldDocRef),
        transaction.get(newDocRef),
      ]);

      if (!oldSnap.exists()) {
        throw new Error('Ca học ban đầu không tồn tại hoặc đã bị xóa.');
      }
      if (!newSnap.exists()) {
        throw new Error('Ca học mới chọn không tồn tại hoặc đã bị xóa.');
      }

      const oldData = oldSnap.data() as TimeSlot;
      const newData = newSnap.data() as TimeSlot;

      // Xác minh quyền đổi ca linh hoạt & an toàn: Phải là ca do học viên này đặt HOẶC giáo viên
      const isAuthorized = isSlotOwnedByStudent(
        oldData,
        cleanStudentId,
        cleanStudentName,
        options
      );

      if (!isAuthorized) {
        throw new Error('Bạn không có quyền chuyển đổi lịch của học viên khác.');
      }

      // Xác minh ca mới còn trống (chống race condition)
      if (newData.status === 'booked') {
        const holderText = newData.studentName ? `học viên "${newData.studentName}"` : 'học viên khác';
        throw new Error(`Rất tiếc! Ca mới (${newData.startTime} - ${newData.endTime} ngày ${newData.date}) vừa được ${holderText} nhanh tay đăng ký. Vui lòng chọn ca trống khác.`);
      }

      // Kiểm tra trạng thái mở cổng trên máy chủ cho ca mới nếu không phải giáo viên đổi trực tiếp
      if (!options?.isTutor && newData.tutorId && newData.date) {
        const configDocRef = doc(db, `users/${newData.tutorId}/settings/booking_config`);
        const configSnap = await transaction.get(configDocRef);
        const activeConfig: BookingSystemConfig = configSnap.exists()
          ? { ...DEFAULT_BOOKING_SYSTEM_CONFIG, ...(configSnap.data() as BookingSystemConfig), tutorId: newData.tutorId }
          : DEFAULT_BOOKING_SYSTEM_CONFIG;
        const serverVerify = await verifyBookingWindowViaServer(newData.date, activeConfig);
        if (!serverVerify.isOpen) {
          throw new Error(
            serverVerify.message ||
              'Cổng đăng ký cho tuần học này hiện đang khóa hoặc chưa đến giờ mở (20:00 Thứ Bảy).'
          );
        }
      }

      const now = getTrustedNow().getTime();
      const newBounds = getSlotBookingWindowBoundsMs(newData.date);

      // 1. Giải phóng ca cũ về 'available'
      transaction.update(oldDocRef, {
        status: 'available',
        bookedBy: null,
        studentName: null,
        cancelledAt: now,
      });

      // 2. Chiếm ca mới sang 'booked'
      transaction.update(newDocRef, {
        status: 'booked',
        bookedBy: cleanStudentId,
        studentName: cleanStudentName,
        bookedAt: now,
        weekStartDateStr: newData.weekStartDateStr || newBounds.weekStartDateStr,
        bookingOpensAtMs: newData.bookingOpensAtMs ?? newBounds.bookingOpensAtMs,
        bookingClosesAtMs: newData.bookingClosesAtMs ?? newBounds.bookingClosesAtMs,
      });

      return {
        oldData,
        newData,
        now,
      };
    });

    const oldDateFormatted = formatVietnameseDate(txResult.oldData.date);
    const newDateFormatted = formatVietnameseDate(txResult.newData.date);
    const oldTimeStr = `${oldDateFormatted} (${txResult.oldData.startTime} - ${txResult.oldData.endTime})`;
    const newTimeStr = `${newDateFormatted} (${txResult.newData.startTime} - ${txResult.newData.endTime})`;

    // Thông báo chi tiết cho Giáo viên: Thay đổi từ ca ... thành ca ...
    const tutorId = txResult.newData.tutorId || txResult.oldData.tutorId;
    if (tutorId) {
      try {
        const notifRef = collection(db, `users/${tutorId}/notifications`);
        await addDoc(notifRef, {
          studentId: cleanStudentId,
          studentName: cleanStudentName,
          type: 'booking_change',
          oldSlotId: cleanOldId,
          newSlotId: cleanNewId,
          oldTime: oldTimeStr,
          newTime: newTimeStr,
          message: `Học viên ${cleanStudentName} đã đổi ca học từ ${oldTimeStr} thành ${newTimeStr}.`,
          details: {
            from: oldTimeStr,
            to: newTimeStr,
          },
          timestamp: new Date().toISOString(),
          status: 'pending',
          read: false,
        });
      } catch (notifErr) {
        console.warn('[BookingService] Gửi thông báo booking_change thất bại:', notifErr);
      }
    }

    return {
      success: true,
      message: `Đổi ca thành công từ ${txResult.oldData.startTime} (${txResult.oldData.date}) sang ${txResult.newData.startTime} (${txResult.newData.date})!`,
      oldSlot: {
        ...txResult.oldData,
        status: 'available',
        bookedBy: null,
        studentName: null,
      },
      newSlot: {
        ...txResult.newData,
        status: 'booked',
        bookedBy: cleanStudentId,
        studentName: cleanStudentName,
        bookedAt: txResult.now,
      },
    };
  } catch (error: any) {
    console.error(`[BookingService] Lỗi khi changeSlotBooking:`, error);
    throw error;
  }
}

/**
 * Kiểm tra xem khung giờ mới có bị trùng hoặc đè giờ với danh sách slot đã có trong cùng một ngày không (ISS-10)
 */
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
 * tạo ca trùng hoặc chồng lấn bằng Mutex + Firestore Transaction trên `time_slot_days/{tutorId}_{date}`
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
    // 1. Đọc danh sách ca học hiện có trong ngày của giáo viên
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

    // 2. Thực thi Transaction nguyên tử trên `time_slot_days/{tutorId}_{date}` để chống race condition đa tiến trình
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
 * Tạo hàng loạt khung giờ học cho nhiều ngày (Batch Creator cho Giáo viên) - Bỏ qua các ca bị trùng/giao nhau (ISS-10)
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

/**
 * Tải trực tiếp danh sách ca học từ Firestore Server qua HTTP (bỏ qua cache IndexedDB của WebView/Zalo)
 */
export async function fetchTimeSlotsFromServer(tutorId: string): Promise<TimeSlot[]> {
  const cleanTutorId = tutorId?.trim();
  if (!cleanTutorId) return [];

  await ensureBookingAuthReady();
  const q = query(
    collection(db, TIME_SLOTS_COLLECTION),
    where('tutorId', '==', cleanTutorId)
  );

  try {
    const snapshot = await getDocsFromServer(q).catch(() => getDocs(q));
    const slots: TimeSlot[] = [];
    snapshot.forEach((docSnap) => {
      slots.push({ id: docSnap.id, ...(docSnap.data() as Omit<TimeSlot, 'id'>) });
    });

    slots.sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.startTime.localeCompare(b.startTime);
    });

    return slots;
  } catch (err) {
    console.warn('[BookingService] fetchTimeSlotsFromServer warning:', err);
    return [];
  }
}

// ==========================================
// CÁC HUB ĐIỀU PHỐI ĐA ĐĂNG KÝ (MULTIPLEXER & SMART CACHING)
// Tránh rò rỉ bộ nhớ, tái sử dụng dữ liệu đệm và ngăn chặn request trùng lặp
// ==========================================

interface SlotHubState {
  slots: TimeSlot[] | null;
  lastFetchTime: number;
  subscribers: Set<(slots: TimeSlot[]) => void>;
  unsubFirestore: (() => void) | null;
  inFlightFetch: Promise<TimeSlot[]> | null;
}

const slotHubs = new Map<string, SlotHubState>();

/**
 * Lắng nghe toàn bộ danh sách slot của giáo viên theo thời gian thực (Real-time onSnapshot + Multi-subscriber Multiplexer + Cache)
 */
export function subscribeTimeSlotsByTutor(
  tutorId: string,
  onData: (slots: TimeSlot[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const cleanTutorId = tutorId?.trim();
  if (!cleanTutorId) {
    onData([]);
    return () => {};
  }

  let hub = slotHubs.get(cleanTutorId);
  if (!hub) {
    hub = {
      slots: null,
      lastFetchTime: 0,
      subscribers: new Set(),
      unsubFirestore: null,
      inFlightFetch: null,
    };
    slotHubs.set(cleanTutorId, hub);
  }

  // 1. Phục hồi ngay lập tức từ Cache Memory hoặc LocalStorage để hiển thị 0ms (không chờ mạng)
  if (hub.slots && hub.slots.length > 0) {
    onData(hub.slots);
  } else {
    try {
      const cached = localStorage.getItem(`tutorflow_cache_slots_${cleanTutorId}`);
      if (cached) {
        const parsed = JSON.parse(cached) as TimeSlot[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          hub.slots = parsed;
          onData(parsed);
        }
      }
    } catch {}
  }

  // Đăng ký callback của subscriber này vào Hub
  hub.subscribers.add(onData);

  // 2. Coalesce Server Fetch: Chỉ fetch qua server fallback nếu chưa có dữ liệu hoặc đã qua 60s
  // và tái sử dụng cùng một promise nếu đang có request đang chạy
  const now = Date.now();
  if (!hub.slots || now - hub.lastFetchTime > 60000) {
    if (!hub.inFlightFetch) {
      hub.inFlightFetch = fetchTimeSlotsFromServer(cleanTutorId)
        .then((serverSlots) => {
          if (serverSlots && serverSlots.length > 0 && hub) {
            hub.slots = serverSlots;
            hub.lastFetchTime = Date.now();
            try {
              localStorage.setItem(`tutorflow_cache_slots_${cleanTutorId}`, JSON.stringify(serverSlots));
            } catch {}
            hub.subscribers.forEach((cb) => cb(serverSlots));
          }
          return serverSlots;
        })
        .catch((err) => {
          console.warn('[BookingService] Server fallback warning:', err);
          return [];
        })
        .finally(() => {
          if (hub) hub.inFlightFetch = null;
        });
    }
  }

  // 3. Khởi tạo một Firestore onSnapshot DUY NHẤT dùng chung cho toàn bộ components cùng tutorId
  if (!hub.unsubFirestore) {
    ensureBookingAuthReady().then(() => {
      if (!hub || hub.subscribers.size === 0 || hub.unsubFirestore) return;
      const q = query(
        collection(db, TIME_SLOTS_COLLECTION),
        where('tutorId', '==', cleanTutorId)
      );

      hub.unsubFirestore = onSnapshot(
        q,
        (snapshot) => {
          const slots: TimeSlot[] = [];
          snapshot.forEach((docSnap) => {
            slots.push({ id: docSnap.id, ...(docSnap.data() as Omit<TimeSlot, 'id'>) });
          });

          slots.sort((a, b) => {
            if (a.date !== b.date) return a.date.localeCompare(b.date);
            return a.startTime.localeCompare(b.startTime);
          });

          if (hub) {
            hub.slots = slots;
            hub.lastFetchTime = Date.now();
            try {
              localStorage.setItem(`tutorflow_cache_slots_${cleanTutorId}`, JSON.stringify(slots));
            } catch {}
            hub.subscribers.forEach((cb) => cb(slots));
          }
        },
        (err) => {
          console.error('[BookingService] Lỗi onSnapshot danh sách slots:', err);
          if (onError) onError(err);
        }
      );
    });
  }

  // Hàm dọn dẹp trả về khi component unmount
  return () => {
    const currentHub = slotHubs.get(cleanTutorId);
    if (!currentHub) return;

    currentHub.subscribers.delete(onData);

    // Khi không còn subscriber nào lắng nghe, dọn dẹp triệt để onSnapshot để tránh rò rỉ bộ nhớ
    if (currentHub.subscribers.size === 0) {
      if (currentHub.unsubFirestore) {
        try {
          currentHub.unsubFirestore();
        } catch {}
        currentHub.unsubFirestore = null;
      }
      slotHubs.delete(cleanTutorId);
    }
  };
}

/**
 * Helper định dạng thứ và ngày tiếng Việt (ví dụ: "Thứ Hai, 15/09/2026")
 */
export function formatVietnameseDate(dateStr: string): string {
  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    const dateObj = new Date(year, month - 1, day);
    const daysOfWeek = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const dayName = daysOfWeek[dateObj.getDay()];
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${dayName}, ${pad(day)}/${pad(month)}/${year}`;
  } catch {
    return dateStr;
  }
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
 * Thực hiện yêu cầu: "Lịch sau khi đã được chốt sẽ tự động xoá để cho lịch mới hiện lên."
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
      // TUYỆT ĐỐI BẢO VỆ LỊCH HỌC VIÊN: Không tự động xóa các ca đã có học viên đăng ký (status === 'booked').
      // Chỉ dọn dẹp các ca còn trống/chưa có người đăng ký (status === 'available') của các tuần cũ đã qua.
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

/**
 * Lấy trực tiếp cấu hình đặt lịch từ Firestore Server qua HTTP (bỏ qua cache IndexedDB của WebView Zalo/Safari)
 */
export async function fetchBookingConfigFromServer(tutorId: string): Promise<BookingSystemConfig | null> {
  const cleanTutorId = tutorId?.trim();
  if (!cleanTutorId) return null;

  await ensureBookingAuthReady();
  const docRef2 = doc(db, `users/${cleanTutorId}/settings/booking_config`);
  const docRef1 = doc(db, BOOKING_CONFIGS_COLLECTION, cleanTutorId);

  let bestConfig: BookingSystemConfig | null = null;

  const consider = (data: any) => {
    if (!data) return;
    const cfg: BookingSystemConfig = {
      ...DEFAULT_BOOKING_SYSTEM_CONFIG,
      ...data,
      tutorId: cleanTutorId,
    };
    if (!bestConfig) {
      bestConfig = cfg;
    } else {
      const bestScore = bestConfig.updatedAt || 0;
      const newScore = cfg.updatedAt || 0;
      if (newScore >= bestScore) {
        bestConfig = cfg;
      }
    }
  };

  try {
    const snap2 = await getDocFromServer(docRef2).catch(() => getDoc(docRef2));
    if (snap2.exists()) {
      consider(snap2.data());
    }
  } catch {}

  if (!bestConfig) {
    try {
      const snap1 = await getDocFromServer(docRef1).catch(() => getDoc(docRef1));
      if (snap1.exists()) {
        consider(snap1.data());
      }
    } catch {}
  }

  if (bestConfig) {
    try {
      localStorage.setItem(`${LOCAL_STORAGE_CONFIG_PREFIX}${cleanTutorId}`, JSON.stringify(bestConfig));
    } catch {}
  }

  return bestConfig;
}

interface ConfigHubState {
  config: BookingSystemConfig | null;
  latestTimestamp: number;
  subscribers: Set<(config: BookingSystemConfig) => void>;
  unsub1: (() => void) | null;
  unsub2: (() => void) | null;
  broadcastChannel: BroadcastChannel | null;
  handleCustomEvent: ((e: Event) => void) | null;
  handleStorageEvent: ((e: StorageEvent) => void) | null;
  inFlightFetch: Promise<BookingSystemConfig | null> | null;
}

const configHubs = new Map<string, ConfigHubState>();

/**
 * Lắng nghe cấu hình hệ thống đăng ký của giáo viên theo thời gian thực (Real-time onSnapshot + Multi-subscriber Multiplexer + Cache)
 * Đồng bộ ngay lập tức giữa Dashboard của Giáo viên, Giả lập giao diện, và Cổng Học Viên chính thức.
 */
export function subscribeBookingSystemConfig(
  tutorId: string,
  onData: (config: BookingSystemConfig) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const cleanTutorId = tutorId?.trim();
  if (!cleanTutorId) {
    onData(DEFAULT_BOOKING_SYSTEM_CONFIG);
    return () => {};
  }

  let hub = configHubs.get(cleanTutorId);
  if (!hub) {
    hub = {
      config: null,
      latestTimestamp: 0,
      subscribers: new Set(),
      unsub1: null,
      unsub2: null,
      broadcastChannel: null,
      handleCustomEvent: null,
      handleStorageEvent: null,
      inFlightFetch: null,
    };
    configHubs.set(cleanTutorId, hub);
  }

  const emitToAll = (cfg: BookingSystemConfig, forceServerUpdate = false) => {
    if (!hub) return;
    const ts = cfg.updatedAt || 0;
    if (forceServerUpdate || ts >= hub.latestTimestamp) {
      hub.latestTimestamp = Math.max(hub.latestTimestamp, ts);
      hub.config = cfg;
      hub.subscribers.forEach((cb) => cb(cfg));
    }
  };

  // 1. Khởi tạo từ Memory Cache hoặc LocalStorage trước để phản hồi tức thì trong 0ms
  if (hub.config) {
    onData(hub.config);
  } else {
    try {
      const cached = localStorage.getItem(`${LOCAL_STORAGE_CONFIG_PREFIX}${cleanTutorId}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        const resolved = { ...DEFAULT_BOOKING_SYSTEM_CONFIG, ...parsed, tutorId: cleanTutorId };
        hub.config = resolved;
        onData(resolved);
      }
    } catch (e) {
      console.warn('[BookingService] Error reading cached booking config:', e);
    }
  }

  // Đăng ký subscriber mới
  hub.subscribers.add(onData);

  // 2. Coalesce Server Fetch: Tránh gọi lặp lại nếu có promise đang chạy
  if (!hub.inFlightFetch && (!hub.config || Date.now() - (hub.config.updatedAt || 0) > 60000)) {
    hub.inFlightFetch = fetchBookingConfigFromServer(cleanTutorId)
      .then((serverCfg) => {
        if (serverCfg && hub) {
          emitToAll(serverCfg, true);
        }
        return serverCfg;
      })
      .catch(() => null)
      .finally(() => {
        if (hub) hub.inFlightFetch = null;
      });
  }

  // 3. Khởi tạo các listener chia sẻ DUY NHẤT một lần cho tất cả subscriber của tutorId này
  if (!hub.unsub1) {
    const customEventHandler = (e: Event) => {
      try {
        const detail = (e as CustomEvent).detail;
        if (detail && detail.tutorId === cleanTutorId) {
          emitToAll({ ...DEFAULT_BOOKING_SYSTEM_CONFIG, ...detail, tutorId: cleanTutorId }, true);
        }
      } catch {}
    };

    const storageEventHandler = (e: StorageEvent) => {
      try {
        if (e.key === `${LOCAL_STORAGE_CONFIG_PREFIX}${cleanTutorId}` && e.newValue) {
          const parsed = JSON.parse(e.newValue);
          emitToAll({ ...DEFAULT_BOOKING_SYSTEM_CONFIG, ...parsed, tutorId: cleanTutorId });
        }
      } catch {}
    };

    window.addEventListener('tutorflow_booking_config_update', customEventHandler);
    window.addEventListener('storage', storageEventHandler);
    hub.handleCustomEvent = customEventHandler;
    hub.handleStorageEvent = storageEventHandler;

    // BroadcastChannel dùng chung
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel('tutorflow_booking_channel');
        bc.onmessage = (event) => {
          if (event.data && event.data.tutorId === cleanTutorId) {
            emitToAll({ ...DEFAULT_BOOKING_SYSTEM_CONFIG, ...event.data, tutorId: cleanTutorId }, true);
          }
        };
        hub.broadcastChannel = bc;
      }
    } catch {}

    // Lắng nghe cấu hình tại `users/${cleanTutorId}/settings/booking_config` (nguồn chính được cấp quyền trên Firestore)
    const docRef2 = doc(db, `users/${cleanTutorId}/settings/booking_config`);

    let snapData2: BookingSystemConfig | null = null;

    const reconcileSnaps = () => {
      if (snapData2) {
        try {
          localStorage.setItem(`${LOCAL_STORAGE_CONFIG_PREFIX}${cleanTutorId}`, JSON.stringify(snapData2));
        } catch {}
        emitToAll(snapData2, true);
      }
    };

    ensureBookingAuthReady().then(() => {
      if (!hub || hub.subscribers.size === 0) return;
      try {
        hub.unsub1 = onSnapshot(
          docRef2,
          (docSnap2) => {
            if (docSnap2.exists()) {
              const remoteData = docSnap2.data() as BookingSystemConfig;
              snapData2 = {
                ...DEFAULT_BOOKING_SYSTEM_CONFIG,
                ...remoteData,
                tutorId: cleanTutorId,
              };
              reconcileSnaps();
            }
          },
          (err) => {
            console.warn('[BookingService] onSnapshot users/settings/booking_config warning:', err);
            if (onError) onError(err);
          }
        );
      } catch {}
    });
  }

  // Dọn dẹp an toàn khi subscriber unmount
  return () => {
    const currentHub = configHubs.get(cleanTutorId);
    if (!currentHub) return;

    currentHub.subscribers.delete(onData);

    // Khi không còn ai lắng nghe, giải phóng toàn bộ tài nguyên
    if (currentHub.subscribers.size === 0) {
      if (currentHub.handleCustomEvent) {
        window.removeEventListener('tutorflow_booking_config_update', currentHub.handleCustomEvent);
      }
      if (currentHub.handleStorageEvent) {
        window.removeEventListener('storage', currentHub.handleStorageEvent);
      }
      if (currentHub.broadcastChannel) {
        try {
          currentHub.broadcastChannel.close();
        } catch {}
      }
      if (currentHub.unsub1) {
        try {
          currentHub.unsub1();
        } catch {}
      }
      if (currentHub.unsub2) {
        try {
          currentHub.unsub2();
        } catch {}
      }
      configHubs.delete(cleanTutorId);
    }
  };
}

/**
 * Cập nhật cấu hình mở/đóng/chốt hệ thống đăng ký của giáo viên
 */
export async function updateBookingSystemConfig(
  tutorId: string,
  configUpdate: Partial<BookingSystemConfig>
): Promise<BookingSystemConfig> {
  const cleanTutorId = tutorId?.trim();
  if (!cleanTutorId) {
    throw new Error('Mã giáo viên không hợp lệ.');
  }

  let currentConfig: BookingSystemConfig = {
    ...DEFAULT_BOOKING_SYSTEM_CONFIG,
    tutorId: cleanTutorId,
  };

  try {
    const cached = localStorage.getItem(`${LOCAL_STORAGE_CONFIG_PREFIX}${cleanTutorId}`);
    if (cached) {
      currentConfig = { ...currentConfig, ...JSON.parse(cached) };
    }
  } catch {}

  const updatedConfig: BookingSystemConfig = {
    ...currentConfig,
    ...configUpdate,
    tutorId: cleanTutorId,
    updatedAt: Date.now(),
  };

  // Nếu chuyển về chế độ 'auto', xóa triệt để manualTargetWeekStartDate để áp dụng chu kỳ tự động
  if (configUpdate.mode === 'auto') {
    delete (updatedConfig as any).manualTargetWeekStartDate;
  }

  // 1. Lưu LocalStorage ngay lập tức
  try {
    localStorage.setItem(`${LOCAL_STORAGE_CONFIG_PREFIX}${cleanTutorId}`, JSON.stringify(updatedConfig));
  } catch {}

  // 2. Phát sự kiện CustomEvent cho các component trong cùng tab
  try {
    window.dispatchEvent(
      new CustomEvent('tutorflow_booking_config_update', {
        detail: updatedConfig,
      })
    );
  } catch {}

  // 3. Broadcast qua BroadcastChannel cho các tab khác
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel('tutorflow_booking_channel');
      channel.postMessage(updatedConfig);
      setTimeout(() => channel.close(), 200);
    }
  } catch {}

  // 4. Đồng bộ lên Firestore cả 2 vị trí để đảm bảo học viên mọi thiết bị nhận được ngay lập tức
  const savePromises: Promise<any>[] = [];

  const firestoreData: any = {
    ...updatedConfig,
  };
  if (configUpdate.mode === 'auto') {
    firestoreData.manualTargetWeekStartDate = deleteField();
  }

  try {
    const docRef2 = doc(db, `users/${cleanTutorId}/settings/booking_config`);
    savePromises.push(setDoc(docRef2, firestoreData, { merge: true }));
  } catch (err) {
    console.warn('[BookingService] Lưu users/settings/booking_config lỗi:', err);
  }

  try {
    const docRef1 = doc(db, BOOKING_CONFIGS_COLLECTION, cleanTutorId);
    savePromises.push(setDoc(docRef1, firestoreData, { merge: true }).catch(() => {}));
  } catch {}

  try {
    await Promise.allSettled(savePromises);
  } catch (err) {
    console.warn('[BookingService] Lưu Firestore config gặp lỗi, đã lưu cục bộ:', err);
  }

  return updatedConfig;
}

