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
  setDoc,
  getDocs,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  TimeSlot,
  CreateTimeSlotDTO,
  BatchCreateSlotsInput,
  BookingResult,
  BookingSystemConfig,
  DEFAULT_BOOKING_SYSTEM_CONFIG,
} from '../types/booking';

const TIME_SLOTS_COLLECTION = 'time_slots';
const BOOKING_CONFIGS_COLLECTION = 'booking_configs';

const LOCAL_STORAGE_CONFIG_PREFIX = 'tutorflow_booking_config_';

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

      // 3. Nếu còn trống (available) -> Cập nhật thành 'booked' với thông tin học viên
      const now = Date.now();
      transaction.update(slotDocRef, {
        status: 'booked',
        bookedBy: cleanStudentId,
        studentName: cleanStudentName,
        bookedAt: now,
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

    return result;
  } catch (error: any) {
    console.error(`[BookingService] Lỗi khi bookSlot (${cleanSlotId}):`, error);
    // Ném lại error để caller hiển thị toast / alert
    throw error;
  }
}

/**
 * Hủy đăng ký slot học bằng Firebase runTransaction
 * Cho phép chính học viên đã đặt hoặc Giáo viên (tutor) hủy lịch
 * @param slotId ID của khung giờ học
 * @param requesterId ID của người gửi yêu cầu (studentId hoặc tutorId)
 * @param isTutor true nếu là giáo viên hủy thay mặt học viên
 */
export async function cancelSlotBooking(
  slotId: string,
  requesterId?: string,
  isTutor: boolean = false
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
        const matchesBookedBy =
          slotData.bookedBy &&
          cleanRequesterId &&
          slotData.bookedBy.trim().toLowerCase() === cleanRequesterId.toLowerCase();
        const matchesStudentName =
          slotData.studentName &&
          cleanRequesterId &&
          slotData.studentName.trim().toLowerCase() === cleanRequesterId.toLowerCase();

        if (!matchesBookedBy && !matchesStudentName) {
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
      };
    });

    return result;
  } catch (error: any) {
    console.error(`[BookingService] Lỗi khi cancelSlotBooking (${cleanSlotId}):`, error);
    throw error;
  }
}

/**
 * Tạo một khung giờ học mới (Dành cho Giáo viên)
 */
export async function createTimeSlot(slotData: CreateTimeSlotDTO): Promise<string> {
  if (!slotData.tutorId || !slotData.date || !slotData.startTime || !slotData.endTime) {
    throw new Error('Vui lòng điền đầy đủ thông tin: ngày dạy, giờ bắt đầu và giờ kết thúc.');
  }

  if (slotData.startTime >= slotData.endTime) {
    throw new Error('Giờ bắt đầu phải sớm hơn giờ kết thúc.');
  }

  const newDocRef = doc(collection(db, TIME_SLOTS_COLLECTION));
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
  };

  await setDoc(newDocRef, newSlot);
  return newDocRef.id;
}

/**
 * Tạo hàng loạt khung giờ học cho nhiều ngày (Batch Creator cho Giáo viên)
 */
export async function batchCreateTimeSlots(
  tutorId: string,
  batchInput: BatchCreateSlotsInput
): Promise<number> {
  const { dates, timeRanges } = batchInput;

  if (!tutorId || dates.length === 0 || timeRanges.length === 0) {
    throw new Error('Vui lòng chọn ít nhất 1 ngày và 1 khung giờ.');
  }

  let count = 0;
  const promises: Promise<void>[] = [];

  for (const date of dates) {
    for (const tr of timeRanges) {
      if (tr.startTime >= tr.endTime) continue;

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
      };

      promises.push(setDoc(newDocRef, slot));
      count++;
    }
  }

  await Promise.all(promises);
  return count;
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
 * Lắng nghe toàn bộ danh sách slot của giáo viên theo thời gian thực (Real-time onSnapshot)
 */
export function subscribeTimeSlotsByTutor(
  tutorId: string,
  onData: (slots: TimeSlot[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  if (!tutorId) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, TIME_SLOTS_COLLECTION),
    where('tutorId', '==', tutorId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const slots: TimeSlot[] = [];
      snapshot.forEach((docSnap) => {
        slots.push({ id: docSnap.id, ...(docSnap.data() as Omit<TimeSlot, 'id'>) });
      });

      // Sắp xếp tăng dần theo Ngày (date) rồi tới Giờ bắt đầu (startTime)
      slots.sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.startTime.localeCompare(b.startTime);
      });

      onData(slots);
    },
    (err) => {
      console.error('[BookingService] Lỗi onSnapshot danh sách slots:', err);
      if (onError) onError(err);
    }
  );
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

  let count = 0;
  const promises: Promise<void>[] = [];

  for (const s of slotsToCreate) {
    if (!s.date || !s.startTime || !s.endTime) continue;
    if (s.startTime >= s.endTime) continue;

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
    };

    promises.push(setDoc(newDocRef, slot));
    count++;
  }

  await Promise.all(promises);
  return count;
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
      // Nếu ngày của ca học trước ngày cutoff (hoặc tuần cũ đã qua)
      if (data.date && data.date < cutoffDateStr) {
        toDelete.push(deleteDoc(docSnap.ref));
      }
    });

    if (toDelete.length > 0) {
      await Promise.all(toDelete);
      console.log(`[BookingService] Đã tự động dọn dẹp ${toDelete.length} ca học tuần cũ trước ${cutoffDateStr}`);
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
 * Lắng nghe cấu hình hệ thống đăng ký của giáo viên theo thời gian thực (Real-time onSnapshot + Cross-tab sync)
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

  let latestTimestamp = 0;

  const emitConfig = (cfg: BookingSystemConfig) => {
    const ts = cfg.updatedAt || 0;
    if (ts >= latestTimestamp) {
      latestTimestamp = ts;
      onData(cfg);
    }
  };

  // 1. Khởi tạo từ LocalStorage trước để phản hồi tức thì trong ms đầu tiên
  try {
    const cached = localStorage.getItem(`${LOCAL_STORAGE_CONFIG_PREFIX}${cleanTutorId}`);
    if (cached) {
      const parsed = JSON.parse(cached);
      emitConfig({ ...DEFAULT_BOOKING_SYSTEM_CONFIG, ...parsed, tutorId: cleanTutorId });
    }
  } catch (e) {
    console.warn('[BookingService] Error reading cached booking config:', e);
  }

  // 2. Lắng nghe CustomEvent và Storage event cùng tab / khác tab ngay lập tức
  const handleCustomEvent = (e: Event) => {
    try {
      const detail = (e as CustomEvent).detail;
      if (detail && detail.tutorId === cleanTutorId) {
        emitConfig({ ...DEFAULT_BOOKING_SYSTEM_CONFIG, ...detail, tutorId: cleanTutorId });
      }
    } catch {}
  };

  const handleStorageEvent = (e: StorageEvent) => {
    try {
      if (e.key === `${LOCAL_STORAGE_CONFIG_PREFIX}${cleanTutorId}` && e.newValue) {
        const parsed = JSON.parse(e.newValue);
        emitConfig({ ...DEFAULT_BOOKING_SYSTEM_CONFIG, ...parsed, tutorId: cleanTutorId });
      }
    } catch {}
  };

  window.addEventListener('tutorflow_booking_config_update', handleCustomEvent);
  window.addEventListener('storage', handleStorageEvent);

  // BroadcastChannel cho giao tiếp giữa các tab / iframe siêu tốc
  let broadcastChannel: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      broadcastChannel = new BroadcastChannel('tutorflow_booking_channel');
      broadcastChannel.onmessage = (event) => {
        if (event.data && event.data.tutorId === cleanTutorId) {
          emitConfig({ ...DEFAULT_BOOKING_SYSTEM_CONFIG, ...event.data, tutorId: cleanTutorId });
        }
      };
    }
  } catch {}

  // 3. Lắng nghe Firestore Real-time trên collection chính: booking_configs
  const docRef1 = doc(db, BOOKING_CONFIGS_COLLECTION, cleanTutorId);
  const unsub1 = onSnapshot(
    docRef1,
    (docSnap) => {
      if (docSnap.exists()) {
        const remoteData = docSnap.data() as BookingSystemConfig;
        const merged: BookingSystemConfig = {
          ...DEFAULT_BOOKING_SYSTEM_CONFIG,
          ...remoteData,
          tutorId: cleanTutorId,
        };
        try {
          localStorage.setItem(`${LOCAL_STORAGE_CONFIG_PREFIX}${cleanTutorId}`, JSON.stringify(merged));
        } catch {}
        emitConfig(merged);
      } else {
        // Fallback sang doc phụ nếu doc chính chưa khởi tạo
      }
    },
    (err) => {
      console.warn('[BookingService] onSnapshot booking_configs warning:', err);
      if (onError) onError(err);
    }
  );

  // 4. Lắng nghe Firestore Real-time trên đường dẫn cài đặt phụ: users/{tutorId}/settings/booking_config
  const docRef2 = doc(db, `users/${cleanTutorId}/settings/booking_config`);
  const unsub2 = onSnapshot(
    docRef2,
    (docSnap) => {
      if (docSnap.exists()) {
        const remoteData = docSnap.data() as BookingSystemConfig;
        const merged: BookingSystemConfig = {
          ...DEFAULT_BOOKING_SYSTEM_CONFIG,
          ...remoteData,
          tutorId: cleanTutorId,
        };
        try {
          localStorage.setItem(`${LOCAL_STORAGE_CONFIG_PREFIX}${cleanTutorId}`, JSON.stringify(merged));
        } catch {}
        emitConfig(merged);
      }
    },
    (err) => {
      // Bỏ qua nếu có lỗi quyền
    }
  );

  return () => {
    window.removeEventListener('tutorflow_booking_config_update', handleCustomEvent);
    window.removeEventListener('storage', handleStorageEvent);
    if (broadcastChannel) {
      try {
        broadcastChannel.close();
      } catch {}
    }
    unsub1();
    unsub2();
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

  try {
    const docRef1 = doc(db, BOOKING_CONFIGS_COLLECTION, cleanTutorId);
    savePromises.push(setDoc(docRef1, updatedConfig, { merge: true }));
  } catch (err) {
    console.warn('[BookingService] Lưu booking_configs lỗi:', err);
  }

  try {
    const docRef2 = doc(db, `users/${cleanTutorId}/settings/booking_config`);
    savePromises.push(setDoc(docRef2, updatedConfig, { merge: true }));
  } catch (err) {
    console.warn('[BookingService] Lưu users/settings/booking_config lỗi:', err);
  }

  try {
    await Promise.allSettled(savePromises);
  } catch (err) {
    console.warn('[BookingService] Lưu Firestore config gặp lỗi, đã lưu cục bộ:', err);
  }

  return updatedConfig;
}

