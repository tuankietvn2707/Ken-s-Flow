import {
  runTransaction,
  doc,
  collection,
  addDoc,
} from 'firebase/firestore';
import { cancelOwnReservation } from './privateBookings';
import { db } from '../../firebase';
import {
  TimeSlot,
  BookingResult,
  BookingSystemConfig,
  DEFAULT_BOOKING_SYSTEM_CONFIG,
} from '../../types/booking';
import {
  getWeekInfoFromDate,
  getWeekBookingStatus,
  parseYYYYMMDD,
  getSlotBookingWindowBoundsMs,
} from '../../utils/bookingScheduleUtils';
import { TIME_SLOTS_COLLECTION, ensureBookingAuthReady } from './constants';
import {
  syncTrustedServerTime,
  getTrustedNow,
  verifyBookingWindowViaServer,
} from './timeSync';
import {
  SlotOwnershipOptions,
  isSlotOwnedByStudent,
  formatVietnameseDate,
} from './identityHelpers';

export type ChangeSlotOptions = SlotOwnershipOptions;

/**
 * Đặt lịch học với cơ chế chống tranh chấp bằng Firebase runTransaction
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
      const slotSnapshot = await transaction.get(slotDocRef);

      if (!slotSnapshot.exists()) {
        throw new Error('Khung giờ học này không tồn tại hoặc đã bị giáo viên gỡ bỏ.');
      }

      const slotData = slotSnapshot.data() as TimeSlot;

      if (slotData.status === 'booked') {
        const holderText = slotData.studentName
          ? `học viên "${slotData.studentName}"`
          : 'một học viên khác';
        throw new Error(`Rất tiếc! Khung giờ ${slotData.startTime} - ${slotData.endTime} (${slotData.date}) vừa mới được ${holderText} nhanh tay đăng ký. Vui lòng chọn khung giờ trống khác.`);
      }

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
    throw error;
  }
}

/**
 * Hủy đăng ký slot học bằng Firebase runTransaction
 */
export async function cancelSlotBooking(
  slotId: string,
  requesterId?: string,
  isTutor: boolean = false,
  options?: { studentName?: string; aliases?: string[]; reservation?: TimeSlot }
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
    const reservation = options?.reservation;
    if (reservation && reservation.id !== cleanSlotId) throw new Error('Ca học không khớp.');
    const result = reservation
      ? {
          success: true,
          message: 'Đã hủy đăng ký ca học. Khung giờ đã được mở lại.',
          cancelledSlot: await cancelOwnReservation(db, reservation, cleanRequesterId),
        }
      : await runTransaction(db, async (transaction) => {
          const slotSnapshot = await transaction.get(slotDocRef);

          if (!slotSnapshot.exists()) {
            throw new Error('Khung giờ học này không tồn tại.');
          }

          const slotData = slotSnapshot.data() as TimeSlot;

          if (slotData.status !== 'booked') {
            throw new Error('Khung giờ này hiện đang trống hoặc chưa được đặt.');
          }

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

/**
 * Đổi ca học (chuyển từ ca cũ sang ca mới) bằng Firestore runTransaction nguyên tử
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

      const isAuthorized = isSlotOwnedByStudent(
        oldData,
        cleanStudentId,
        cleanStudentName,
        options
      );

      if (!isAuthorized) {
        throw new Error('Bạn không có quyền chuyển đổi lịch của học viên khác.');
      }

      if (newData.status === 'booked') {
        const holderText = newData.studentName ? `học viên "${newData.studentName}"` : 'học viên khác';
        throw new Error(`Rất tiếc! Ca mới (${newData.startTime} - ${newData.endTime} ngày ${newData.date}) vừa được ${holderText} nhanh tay đăng ký. Vui lòng chọn ca trống khác.`);
      }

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

      transaction.update(oldDocRef, {
        status: 'available',
        bookedBy: null,
        studentName: null,
        cancelledAt: now,
      });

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
