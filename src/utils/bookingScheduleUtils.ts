/**
 * Booking Schedule Utilities - Quản Lý Lịch Học Theo Tuần & Đăng Ký Chu Kỳ Thứ 7
 * TutorFlow v1.25.4
 * 
 * Quy tắc nghiệp vụ:
 * 1. Đếm tuần chính xác theo lịch năm 2026 (Chuẩn ISO-8601).
 * 2. Cổng đăng ký mở vào đúng 20:00 tối Thứ 7 hằng tuần cho tuần tiếp theo.
 * 3. Tự động chốt và reset vào lúc 19:30 tối Thứ 7 tuần kế tiếp.
 * 4. Luân phiên tuần hoàn mỗi tuần.
 * 5. Giáo viên chuẩn bị và sắp xếp trước ca dạy cho tuần kế tiếp.
 * 6. Tự động dọn dẹp các lịch tuần cũ sau khi đã chốt để đón tuần mới.
 */

import { BookingSystemConfig, BookingSystemMode } from '../types/booking';

export interface WeekDayInfo {
  dateStr: string; // YYYY-MM-DD
  dayIndex: number; // 0 = CN, 1 = T2, ..., 6 = T7
  dayName: string; // "Thứ Hai", "Thứ Ba", ...
  shortName: string; // "T2", "T3", ..., "CN"
  isWeekend: boolean;
  label: string; // "T2, 07/09"
}

export interface WeekInfo {
  year: number;
  weekNumber: number;
  startDateStr: string; // Thứ Hai: YYYY-MM-DD
  endDateStr: string; // Chủ Nhật: YYYY-MM-DD
  startDate: Date;
  endDate: Date;
  days: WeekDayInfo[];
  label: string; // "Tuần 37 (07/09 - 13/09/2026)"
  isCurrentWeek: boolean;
}

export type BookingWindowStatus = 'open' | 'upcoming' | 'transition' | 'closed';

export interface BookingWindowInfo {
  status: BookingWindowStatus;
  statusBadge: string;
  isOpen: boolean;
  targetWeek: WeekInfo;
  previousWeek: WeekInfo;
  openTime: Date; // 20:00 Thứ 7 mở đăng ký
  closeTime: Date; // 19:30 Thứ 7 chốt/reset
  secondsRemaining: number;
  formattedCountdown: string;
  message: string;
  mode?: BookingSystemMode;
  isManualOverride?: boolean;
  isSimulated?: boolean;
  announcement?: string;
}

/**
 * Định dạng số có 2 chữ số
 */
export const pad2 = (n: number) => String(n).padStart(2, '0');

/**
 * Format Date object thành YYYY-MM-DD (theo giờ địa phương)
 */
export function formatDateToYYYYMMDD(d: Date): string {
  const year = d.getFullYear();
  const month = pad2(d.getMonth() + 1);
  const day = pad2(d.getDate());
  return `${year}-${month}-${day}`;
}

/**
 * Parse YYYY-MM-DD thành Date object (00:00:00 giờ địa phương)
 */
export function parseYYYYMMDD(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

/**
 * Tính số tuần ISO-8601 chính xác cho một ngày bất kỳ trong năm 2026
 */
export function getISOWeekNumber(d: Date): number {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  // Ngày 4 tháng 1 luôn nằm trong tuần 1
  // Thứ trong tuần: 0=CN => đổi thành 7 cho chuẩn ISO
  const dayNr = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - dayNr + 3);
  const firstThursday = date.getTime();
  date.setMonth(0, 1);
  if (date.getDay() !== 4) {
    date.setMonth(0, 1 + ((4 - date.getDay() + 7) % 7));
  }
  return 1 + Math.ceil((firstThursday - date.getTime()) / 604800000);
}

/**
 * Lấy Thứ Hai của tuần chứa ngày d
 */
export function getMondayOfWeek(d: Date): Date {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = date.getDay(); // 0 = CN, 1 = T2, ..., 6 = T7
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

/**
 * Lấy thông tin chi tiết một tuần dựa trên một ngày bất kỳ
 */
export function getWeekInfoFromDate(d: Date, currentWeekDate: Date = new Date()): WeekInfo {
  const monday = getMondayOfWeek(d);
  const year = monday.getFullYear();
  const weekNumber = getISOWeekNumber(monday);

  const dayNames = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const shortNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  const days: WeekDayInfo[] = [];
  for (let i = 0; i < 7; i++) {
    const dayDate = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    const dateStr = formatDateToYYYYMMDD(dayDate);
    const dayIndex = dayDate.getDay();
    const isWeekend = dayIndex === 0 || dayIndex === 6;
    const label = `${shortNames[dayIndex]}, ${pad2(dayDate.getDate())}/${pad2(dayDate.getMonth() + 1)}`;

    days.push({
      dateStr,
      dayIndex,
      dayName: dayNames[dayIndex],
      shortName: shortNames[dayIndex],
      isWeekend,
      label,
    });
  }

  const startDateStr = days[0].dateStr; // Thứ 2
  const endDateStr = days[6].dateStr; // Chủ Nhật

  const currentMonday = getMondayOfWeek(currentWeekDate);
  const isCurrentWeek = monday.getTime() === currentMonday.getTime();

  const [sy, sm, sd] = startDateStr.split('-').map(Number);
  const [ey, em, ed] = endDateStr.split('-').map(Number);

  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6, 23, 59, 59, 999);

  return {
    year,
    weekNumber,
    startDateStr,
    endDateStr,
    startDate: monday,
    endDate: sunday,
    days,
    label: `Tuần ${weekNumber} (${pad2(sd)}/${pad2(sm)} - ${pad2(ed)}/${pad2(em)}/${year})`,
    isCurrentWeek,
  };
}

/**
 * Lấy tuần kế tiếp
 */
export function getNextWeekInfo(weekInfo: WeekInfo): WeekInfo {
  const monday = parseYYYYMMDD(weekInfo.startDateStr);
  monday.setDate(monday.getDate() + 7);
  return getWeekInfoFromDate(monday);
}

/**
 * Lấy tuần trước đó
 */
export function getPreviousWeekInfo(weekInfo: WeekInfo): WeekInfo {
  const monday = parseYYYYMMDD(weekInfo.startDateStr);
  monday.setDate(monday.getDate() - 7);
  return getWeekInfoFromDate(monday);
}

/**
 * Tính toán chu kỳ mở cổng đăng ký cho học viên theo quy tắc:
 * - Mở lúc 20:00 tối Thứ Bảy hàng tuần cho tuần tiếp theo.
 * - Reset & chốt lúc 19:30 tối Thứ Bảy tuần tới.
 * - Luân phiên mỗi tuần.
 * - Số tuần đếm chính xác theo chuẩn lịch 2026.
 * - Hỗ trợ các chế độ điều khiển thủ công & chế độ thử nghiệm / giả lập thời gian từ Giáo viên.
 */
export function getStudentBookingWindow(
  now: Date = new Date(),
  config?: BookingSystemConfig | null
): BookingWindowInfo {
  // 1. Xác định mốc thời gian hiệu dụng (nếu đang ở Test Mode giả lập)
  let effectiveNow = now;
  let isSimulated = false;

  if (config?.isTestMode && config.simulatedDate) {
    const sim = new Date(config.simulatedDate);
    if (!isNaN(sim.getTime())) {
      effectiveNow = sim;
      isSimulated = true;
    }
  }

  const currentWeek = getWeekInfoFromDate(effectiveNow, effectiveNow);
  const nextWeek = getNextWeekInfo(currentWeek);

  // Tìm Thứ 7 của tuần hiệu dụng
  const currentMonday = getMondayOfWeek(effectiveNow);
  const saturdayCurrentWeek = new Date(
    currentMonday.getFullYear(),
    currentMonday.getMonth(),
    currentMonday.getDate() + 5
  ); // T7 = Monday + 5 days

  // Mốc 19:30 T7 tuần hiện tại (chốt lịch tuần hiện tại)
  const saturday1930 = new Date(
    saturdayCurrentWeek.getFullYear(),
    saturdayCurrentWeek.getMonth(),
    saturdayCurrentWeek.getDate(),
    19,
    30,
    0,
    0
  );

  // Mốc 20:00 T7 tuần hiện tại (mở đăng ký cho tuần tới)
  const saturday2000 = new Date(
    saturdayCurrentWeek.getFullYear(),
    saturdayCurrentWeek.getMonth(),
    saturdayCurrentWeek.getDate(),
    20,
    0,
    0,
    0
  );

  // Mốc 19:30 T7 tuần tiếp theo (chốt lịch tuần tới)
  const nextSaturday1930 = new Date(
    saturdayCurrentWeek.getFullYear(),
    saturdayCurrentWeek.getMonth(),
    saturdayCurrentWeek.getDate() + 7,
    19,
    30,
    0,
    0
  );

  // Mốc 20:00 T7 tuần trước (đã mở đăng ký cho tuần hiện tại)
  const prevSaturday2000 = new Date(
    saturdayCurrentWeek.getFullYear(),
    saturdayCurrentWeek.getMonth(),
    saturdayCurrentWeek.getDate() - 7,
    20,
    0,
    0,
    0
  );

  const mode = config?.mode || 'auto';
  const customMessage = config?.announcement?.trim();

  // 2. XỬ LÝ CÁC CHẾ ĐỘ THỦ CÔNG CỦA GIÁO VIÊN (MANUAL CONTROLS)

  // TH 1: Giáo viên bấm "Mở đăng ký Tuần Kế Tiếp thủ công"
  if (mode === 'manual_open_next') {
    let effectiveTargetWeek = nextWeek;
    if (config?.manualTargetWeekStartDate) {
      const parsed = parseYYYYMMDD(config.manualTargetWeekStartDate);
      const parsedWeek = getWeekInfoFromDate(parsed, effectiveNow);
      // Đảm bảo chỉ áp dụng ngày thủ công nếu ngày đó thực sự là tuần kế tiếp hoặc tương lai (không được là tuần hiện tại hoặc quá khứ)
      if (parsedWeek.startDateStr > currentWeek.startDateStr) {
        effectiveTargetWeek = parsedWeek;
      }
    }
    const secondsRemaining = Math.max(
      0,
      Math.floor((nextSaturday1930.getTime() - effectiveNow.getTime()) / 1000)
    );
    return {
      status: 'open',
      statusBadge: 'Đang mở (Thủ công)',
      isOpen: true,
      targetWeek: effectiveTargetWeek,
      previousWeek: currentWeek,
      openTime: saturday2000,
      closeTime: nextSaturday1930,
      secondsRemaining,
      formattedCountdown: formatSecondsToDHMS(secondsRemaining),
      message:
        customMessage ||
        `Lựa chọn buổi học đã mở sớm cho ${effectiveTargetWeek.label}.`,
      mode,
      isManualOverride: true,
      isSimulated,
      announcement: customMessage,
    };
  }

  // TH 2: Giáo viên bấm "Mở Tuần Hiện Tại thủ công"
  if (mode === 'manual_open_current') {
    const effectiveTargetWeek = config?.manualTargetWeekStartDate
      ? getWeekInfoFromDate(parseYYYYMMDD(config.manualTargetWeekStartDate), effectiveNow)
      : currentWeek;
    const secondsRemaining = Math.max(
      0,
      Math.floor((saturday1930.getTime() - effectiveNow.getTime()) / 1000)
    );
    return {
      status: 'open',
      statusBadge: 'Đang mở Tuần Này',
      isOpen: true,
      targetWeek: effectiveTargetWeek,
      previousWeek: getPreviousWeekInfo(effectiveTargetWeek),
      openTime: prevSaturday2000,
      closeTime: saturday1930,
      secondsRemaining,
      formattedCountdown: formatSecondsToDHMS(secondsRemaining),
      message:
        customMessage ||
        `Lựa chọn buổi học đang mở cho ${effectiveTargetWeek.label}.`,
      mode,
      isManualOverride: true,
      isSimulated,
      announcement: customMessage,
    };
  }

  // TH 3: Giáo viên bấm "Tạm Khóa Cổng"
  if (mode === 'manual_closed') {
    return {
      status: 'closed',
      statusBadge: 'Tạm Khóa',
      isOpen: false,
      targetWeek: currentWeek,
      previousWeek: getPreviousWeekInfo(currentWeek),
      openTime: saturday2000,
      closeTime: saturday1930,
      secondsRemaining: 0,
      formattedCountdown: '00:00:00',
      message:
        customMessage ||
        'Cổng lựa chọn buổi học đang tạm đóng để điều chỉnh lịch.',
      mode,
      isManualOverride: true,
      isSimulated,
      announcement: customMessage,
    };
  }

  // TH 4: Giáo viên bấm "Chốt Lịch"
  if (mode === 'manual_finalized') {
    return {
      status: 'transition',
      statusBadge: 'Đã Chốt Buổi Học',
      isOpen: false,
      targetWeek: nextWeek,
      previousWeek: currentWeek,
      openTime: saturday2000,
      closeTime: saturday1930,
      secondsRemaining: 0,
      formattedCountdown: '00:00:00',
      message:
        customMessage ||
        'Lựa chọn buổi học đã được chốt và phân bổ.',
      mode,
      isManualOverride: true,
      isSimulated,
      announcement: customMessage,
    };
  }

  // 3. CHẾ ĐỘ TỰ ĐỘNG CHUẨN NĂM 2026 (MODE === 'AUTO')
  const nowTime = effectiveNow.getTime();

  // Tự động - Giai đoạn 1: Trước 19:30 Thứ 7 của tuần hiện tại
  if (nowTime < saturday1930.getTime()) {
    const secondsRemaining = Math.max(0, Math.floor((saturday1930.getTime() - nowTime) / 1000));
    return {
      status: 'open',
      statusBadge: 'Đang mở',
      isOpen: true,
      targetWeek: currentWeek,
      previousWeek: getPreviousWeekInfo(currentWeek),
      openTime: prevSaturday2000,
      closeTime: saturday1930,
      secondsRemaining,
      formattedCountdown: formatSecondsToDHMS(secondsRemaining),
      message:
        customMessage ||
        `Lựa chọn buổi học ${currentWeek.label} đang mở. Chốt lúc 19:30 T7 (${pad2(
          saturday1930.getDate()
        )}/${pad2(saturday1930.getMonth() + 1)}).`,
      mode: 'auto',
      isManualOverride: false,
      isSimulated,
      announcement: customMessage,
    };
  }

  // Tự động - Giai đoạn 2: Giữa 19:30 và 20:00 Thứ 7 của tuần hiện tại
  if (nowTime >= saturday1930.getTime() && nowTime < saturday2000.getTime()) {
    const secondsRemaining = Math.max(0, Math.floor((saturday2000.getTime() - nowTime) / 1000));
    return {
      status: 'transition',
      statusBadge: 'Đang chốt lịch',
      isOpen: false,
      targetWeek: nextWeek,
      previousWeek: currentWeek,
      openTime: saturday2000,
      closeTime: nextSaturday1930,
      secondsRemaining,
      formattedCountdown: formatSecondsToDHMS(secondsRemaining),
      message:
        customMessage ||
        `Hệ thống chốt tuần cũ lúc 19:30. Cổng mở ${nextWeek.label} lúc 20:00 tối nay.`,
      mode: 'auto',
      isManualOverride: false,
      isSimulated,
      announcement: customMessage,
    };
  }

  // Tự động - Giai đoạn 3: Từ 20:00 Thứ 7 của tuần hiện tại trở đi (đến 19:30 Thứ 7 tuần sau)
  const secondsRemaining = Math.max(0, Math.floor((nextSaturday1930.getTime() - nowTime) / 1000));
  return {
    status: 'open',
    statusBadge: 'Đang mở',
    isOpen: true,
    targetWeek: nextWeek,
    previousWeek: currentWeek,
    openTime: saturday2000,
    closeTime: nextSaturday1930,
    secondsRemaining,
    formattedCountdown: formatSecondsToDHMS(secondsRemaining),
    message:
      customMessage ||
      `Lựa chọn buổi học ${nextWeek.label} đang mở. Chốt lúc 19:30 T7 tuần sau (${pad2(
        nextSaturday1930.getDate()
      )}/${pad2(nextSaturday1930.getMonth() + 1)}).`,
    mode: 'auto',
    isManualOverride: false,
    isSimulated,
    announcement: customMessage,
  };
}

/**
 * Format số giây thành dạng "X ngày Y giờ Z phút S giây" hoặc "HH:MM:SS"
 */
export function formatSecondsToDHMS(totalSeconds: number): string {
  if (totalSeconds <= 0) return '00:00:00';

  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) {
    return `${days} ngày ${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  }
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
}

/**
 * Kiểm tra xem một ngày YYYY-MM-DD có thuộc một tuần nhất định hay không
 */
export function isDateInWeek(dateStr: string, weekInfo: WeekInfo): boolean {
  return dateStr >= weekInfo.startDateStr && dateStr <= weekInfo.endDateStr;
}

export interface WeekBookingStatus {
  weekNumber: number;
  isOpen: boolean;            // Học viên có được phép đặt lịch tuần này hay không
  isLockedPreview: boolean;   // Đang ở chế độ xem trước (chưa tới giờ mở 20:00 Thứ 7)
  isExpired: boolean;         // Đã qua thời hạn hoặc đã chốt lịch
  isManualOverride: boolean;
  statusBadge: string;        // 'Đang mở' | 'Mở lúc 20:00 T7' | 'Đã chốt lịch' | 'Tạm khóa'
  statusType: 'open' | 'preview' | 'closed' | 'transition';
  message: string;
  secondsUntilOpen?: number;
  secondsRemaining?: number;
  formattedCountdown?: string;
  openDate?: Date;
  closeDate?: Date;
}

/**
 * Xác định chính xác trạng thái mở/khóa/xem trước của MỘT TUẦN CỤ THỂ đối với học viên
 * Đảm bảo tuần mới (ví dụ Tuần 40) TUYỆT ĐỐI KHÔNG mở trước 20:00 Thứ 7 khi đang ở chế độ Tự Động (auto).
 */
export function getWeekBookingStatus(
  week: WeekInfo,
  now: Date = new Date(),
  config?: BookingSystemConfig | null
): WeekBookingStatus {
  // 1. Xác định mốc thời gian hiệu dụng (nếu đang ở Test Mode giả lập)
  let effectiveNow = now;
  if (config?.isTestMode && config.simulatedDate) {
    const sim = new Date(config.simulatedDate);
    if (!isNaN(sim.getTime())) {
      effectiveNow = sim;
    }
  }

  const currentWeek = getWeekInfoFromDate(effectiveNow, effectiveNow);
  const nextWeek = getNextWeekInfo(currentWeek);

  const saturdayCurrentWeek = parseYYYYMMDD(currentWeek.startDateStr);
  saturdayCurrentWeek.setDate(saturdayCurrentWeek.getDate() + 5);

  const saturday1930 = new Date(
    saturdayCurrentWeek.getFullYear(),
    saturdayCurrentWeek.getMonth(),
    saturdayCurrentWeek.getDate(),
    19,
    30,
    0,
    0
  );

  const saturday2000 = new Date(
    saturdayCurrentWeek.getFullYear(),
    saturdayCurrentWeek.getMonth(),
    saturdayCurrentWeek.getDate(),
    20,
    0,
    0,
    0
  );

  const nextSaturday1930 = new Date(
    saturdayCurrentWeek.getFullYear(),
    saturdayCurrentWeek.getMonth(),
    saturdayCurrentWeek.getDate() + 7,
    19,
    30,
    0,
    0
  );

  const mode = config?.mode || 'auto';
  const customMessage = config?.announcement?.trim();
  const nowTime = effectiveNow.getTime();

  // TH 1: Giáo viên Tạm Khóa Cổng thủ công
  if (mode === 'manual_closed') {
    return {
      weekNumber: week.weekNumber,
      isOpen: false,
      isLockedPreview: false,
      isExpired: false,
      isManualOverride: true,
      statusBadge: 'Tạm Khóa',
      statusType: 'closed',
      message: customMessage || 'Cổng lựa chọn buổi học đang tạm đóng để điều chỉnh lịch.',
      formattedCountdown: '00:00:00',
    };
  }

  // TH 2: Giáo viên Chốt Lịch thủ công
  if (mode === 'manual_finalized') {
    return {
      weekNumber: week.weekNumber,
      isOpen: false,
      isLockedPreview: false,
      isExpired: true,
      isManualOverride: true,
      statusBadge: 'Đã Chốt Buổi Học',
      statusType: 'closed',
      message: customMessage || 'Lựa chọn buổi học đã được chốt và phân bổ.',
      formattedCountdown: '00:00:00',
    };
  }

  // TH 3: Giáo viên Mở Tuần Kế Tiếp thủ công
  if (mode === 'manual_open_next') {
    const isTargetWeek = config?.manualTargetWeekStartDate
      ? week.startDateStr === config.manualTargetWeekStartDate
      : week.weekNumber === nextWeek.weekNumber;

    if (isTargetWeek) {
      const remaining = Math.max(0, Math.floor((nextSaturday1930.getTime() - nowTime) / 1000));
      return {
        weekNumber: week.weekNumber,
        isOpen: true,
        isLockedPreview: false,
        isExpired: false,
        isManualOverride: true,
        statusBadge: 'Đang mở (Thủ công)',
        statusType: 'open',
        message: customMessage || `Lựa chọn buổi học đã mở sớm cho ${week.label}.`,
        secondsRemaining: remaining,
        formattedCountdown: formatSecondsToDHMS(remaining),
        closeDate: nextSaturday1930,
      };
    }
  }

  // TH 4: Giáo viên Mở Tuần Hiện Tại thủ công
  if (mode === 'manual_open_current') {
    const isTargetWeek = config?.manualTargetWeekStartDate
      ? week.startDateStr === config.manualTargetWeekStartDate
      : week.weekNumber === currentWeek.weekNumber;

    if (isTargetWeek) {
      const remaining = Math.max(0, Math.floor((saturday1930.getTime() - nowTime) / 1000));
      return {
        weekNumber: week.weekNumber,
        isOpen: true,
        isLockedPreview: false,
        isExpired: false,
        isManualOverride: true,
        statusBadge: 'Đang mở Tuần Này',
        statusType: 'open',
        message: customMessage || `Lựa chọn buổi học đang mở cho ${week.label}.`,
        secondsRemaining: remaining,
        formattedCountdown: formatSecondsToDHMS(remaining),
        closeDate: saturday1930,
      };
    }
  }

  // TH 5: CHẾ ĐỘ TỰ ĐỘNG CHUẨN NĂM 2026 (mode === 'auto')

  // A. Xét Tuần Hiện Tại (currentWeek)
  if (week.weekNumber === currentWeek.weekNumber) {
    if (nowTime < saturday1930.getTime()) {
      const remaining = Math.max(0, Math.floor((saturday1930.getTime() - nowTime) / 1000));
      return {
        weekNumber: week.weekNumber,
        isOpen: true,
        isLockedPreview: false,
        isExpired: false,
        isManualOverride: false,
        statusBadge: 'Đang mở',
        statusType: 'open',
        message: customMessage || `Lựa chọn buổi học ${week.label} đang mở. Chốt lúc 19:30 T7 (${pad2(saturday1930.getDate())}/${pad2(saturday1930.getMonth() + 1)}).`,
        secondsRemaining: remaining,
        formattedCountdown: formatSecondsToDHMS(remaining),
        closeDate: saturday1930,
      };
    } else {
      // Đã qua 19:30 Thứ 7 của tuần hiện tại -> Đã chốt
      return {
        weekNumber: week.weekNumber,
        isOpen: false,
        isLockedPreview: false,
        isExpired: true,
        isManualOverride: false,
        statusBadge: 'Đã chốt lịch',
        statusType: 'closed',
        message: customMessage || `Lịch học ${week.label} đã chốt lúc 19:30 Thứ 7.`,
        formattedCountdown: '00:00:00',
      };
    }
  }

  // B. Xét Tuần Kế Tiếp / Tuần Mới (nextWeek)
  if (week.weekNumber === nextWeek.weekNumber) {
    // CHƯA ĐẾN 20:00 THỨ 7 -> TUYỆT ĐỐI CHƯA MỞ ĐĂNG KÝ! CHỈ Ở CHẾ ĐỘ XEM TRƯỚC
    if (nowTime < saturday2000.getTime()) {
      const secondsUntilOpen = Math.max(0, Math.floor((saturday2000.getTime() - nowTime) / 1000));
      return {
        weekNumber: week.weekNumber,
        isOpen: false,
        isLockedPreview: true,
        isExpired: false,
        isManualOverride: false,
        statusBadge: 'Mở lúc 20:00 T7',
        statusType: 'preview',
        message: customMessage || `Cổng đăng ký ${week.label} sẽ chính thức mở vào lúc 20:00 tối Thứ 7 (${pad2(saturday2000.getDate())}/${pad2(saturday2000.getMonth() + 1)}). Hiện tại các ca học chỉ ở chế độ xem trước.`,
        secondsUntilOpen,
        secondsRemaining: secondsUntilOpen,
        formattedCountdown: formatSecondsToDHMS(secondsUntilOpen),
        openDate: saturday2000,
      };
    }

    // ĐÃ TỪ 20:00 THỨ 7 TRỞ ĐI (ĐẾN 19:30 THỨ 7 TUẦN SAU) -> ĐANG MỞ CHÍNH THỨC
    if (nowTime >= saturday2000.getTime() && nowTime < nextSaturday1930.getTime()) {
      const remaining = Math.max(0, Math.floor((nextSaturday1930.getTime() - nowTime) / 1000));
      return {
        weekNumber: week.weekNumber,
        isOpen: true,
        isLockedPreview: false,
        isExpired: false,
        isManualOverride: false,
        statusBadge: 'Đang mở',
        statusType: 'open',
        message: customMessage || `Lựa chọn buổi học ${week.label} đang mở. Chốt lúc 19:30 T7 tuần sau (${pad2(nextSaturday1930.getDate())}/${pad2(nextSaturday1930.getMonth() + 1)}).`,
        secondsRemaining: remaining,
        formattedCountdown: formatSecondsToDHMS(remaining),
        closeDate: nextSaturday1930,
      };
    }

    // Nếu đã qua cả 19:30 Thứ 7 tuần sau
    return {
      weekNumber: week.weekNumber,
      isOpen: false,
      isLockedPreview: false,
      isExpired: true,
      isManualOverride: false,
      statusBadge: 'Đã chốt lịch',
      statusType: 'closed',
      message: customMessage || `Lịch học ${week.label} đã chốt.`,
      formattedCountdown: '00:00:00',
    };
  }

  // C. Tuần quá khứ
  if (week.startDateStr < currentWeek.startDateStr) {
    return {
      weekNumber: week.weekNumber,
      isOpen: false,
      isLockedPreview: false,
      isExpired: true,
      isManualOverride: false,
      statusBadge: 'Đã qua hạn',
      statusType: 'closed',
      message: `Lịch học ${week.label} đã qua hạn đăng ký.`,
      formattedCountdown: '00:00:00',
    };
  }

  // D. Tuần tương lai xa hơn (Tuần sau nữa...)
  return {
    weekNumber: week.weekNumber,
    isOpen: false,
    isLockedPreview: true,
    isExpired: false,
    isManualOverride: false,
    statusBadge: 'Chưa mở',
    statusType: 'preview',
    message: `Cổng đăng ký ${week.label} chưa mở.`,
    formattedCountdown: '00:00:00',
  };
}

/**
 * Lấy danh sách N tuần hoàn chỉnh tính từ Thứ 2 của tuần baseDate
 * Đảm bảo mỗi tuần luôn bắt đầu từ Thứ Hai (Monday) và kết thúc vào Chủ Nhật (Sunday)
 */
export function getBatchWeeks(baseDate: Date = new Date(), count: number = 2): WeekInfo[] {
  const weeks: WeekInfo[] = [];
  const currentWeek = getWeekInfoFromDate(baseDate, baseDate);
  let currentMonday = parseYYYYMMDD(currentWeek.startDateStr);

  for (let i = 0; i < count; i++) {
    const week = getWeekInfoFromDate(currentMonday, baseDate);
    weeks.push(week);
    // Nhảy sang Thứ 2 của tuần tiếp theo
    const nextMon = new Date(currentMonday);
    nextMon.setDate(nextMon.getDate() + 7);
    currentMonday = nextMon;
  }

  return weeks;
}
