import { BookingSystemConfig } from '../../types/booking';
import {
  getWeekInfoFromDate,
  getWeekBookingStatus,
  parseYYYYMMDD,
} from '../../utils/bookingScheduleUtils';

// ==========================================
// ĐỒNG BỘ ĐỒNG HỒ SERVER ĐÁNG TIN CẬY (ISS-08)
// Ngăn chặn học viên chỉnh giờ thiết bị để vượt rào cổng 20:00 Thứ 7
// ==========================================
let serverTimeOffsetMs = 0;
let lastServerTimeSyncAt = 0;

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
