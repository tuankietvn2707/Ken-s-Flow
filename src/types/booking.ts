/**
 * Types & Interfaces for Self-Service TimeSlot Booking System
 * TutorFlow / TutorVocab v1.24.8
 */

export type SlotStatus = 'available' | 'booked';

export interface TimeSlot {
  reservedByTutor?: boolean;
  animalId?: string; // Public mascot only, never the learner ID.
  id: string;
  tutorId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  status: SlotStatus;
  bookedBy: string | null; // studentId
  studentName: string | null; // Tên học viên để hiển thị minh bạch
  createdAt: number; // timestamp
  bookedAt?: number; // timestamp when booked
  notes?: string; // Ghi chú thêm nếu có (ví dụ: nội dung ôn tập)
  weekStartDateStr?: string; // Thứ Hai của tuần chứa ca học (YYYY-MM-DD)
  bookingOpensAtMs?: number; // Mốc UTC ms chính xác mở cổng (20:00 Thứ 7 tuần trước theo giờ VN)
  bookingClosesAtMs?: number; // Mốc UTC ms chính xác đóng cổng (19:30 Thứ 7 tuần đó theo giờ VN)
}

export type CreateTimeSlotDTO = Omit<
  TimeSlot,
  'id' | 'createdAt' | 'status' | 'bookedBy' | 'studentName' | 'reservedByTutor' | 'animalId'
>;

export interface BatchCreateSlotsInput {
  dates: string[]; // Danh sách các ngày cần tạo [YYYY-MM-DD]
  timeRanges: Array<{
    startTime: string;
    endTime: string;
  }>;
}

export interface BookingResult {
  success: boolean;
  message: string;
  slot?: TimeSlot;
}

export interface BookingFilter {
  date?: string;
  status?: 'all' | 'available' | 'booked';
  searchQuery?: string;
}

export interface SlotPreset {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  applicableFor: 'weekday' | 'weekend';
  enabled: boolean;
}

export const DEFAULT_WEEKDAY_PRESETS: SlotPreset[] = [
  { id: 'wd_1', name: 'Ca 1', startTime: '18:00', endTime: '19:30', applicableFor: 'weekday', enabled: true },
  { id: 'wd_2', name: 'Ca 2', startTime: '19:30', endTime: '21:00', applicableFor: 'weekday', enabled: true },
];

export const DEFAULT_WEEKEND_PRESETS: SlotPreset[] = [
  { id: 'we_1', name: 'Ca 1', startTime: '08:00', endTime: '09:30', applicableFor: 'weekend', enabled: true },
  { id: 'we_2', name: 'Ca 2', startTime: '09:30', endTime: '11:00', applicableFor: 'weekend', enabled: true },
  { id: 'we_3', name: 'Ca 3', startTime: '11:30', endTime: '13:00', applicableFor: 'weekend', enabled: true },
  { id: 'we_4', name: 'Ca 4', startTime: '13:30', endTime: '15:00', applicableFor: 'weekend', enabled: true },
  { id: 'we_5', name: 'Ca 5', startTime: '15:00', endTime: '16:30', applicableFor: 'weekend', enabled: true },
  { id: 'we_6', name: 'Ca 6', startTime: '18:00', endTime: '19:30', applicableFor: 'weekend', enabled: true },
  { id: 'we_7', name: 'Ca 7', startTime: '19:30', endTime: '21:00', applicableFor: 'weekend', enabled: true },
];

/**
 * Các chế độ điều khiển hệ thống đăng ký của Giáo viên
 */
export type BookingSystemMode =
  | 'auto' // Chế độ Tự Động theo chu kỳ Thứ 7 (19:30 chốt tuần cũ -> 20:00 mở tuần tiếp theo)
  | 'manual_open_next' // Mở đăng ký Tuần Kế Tiếp thủ công ngay lập tức
  | 'manual_open_current' // Mở đăng ký Tuần Hiện Tại thủ công
  | 'manual_closed' // Tạm khóa / đóng cổng đăng ký
  | 'manual_finalized'; // Đã chốt đăng ký & tổng hợp danh sách

export interface BookingSystemConfig {
  tutorId: string;
  mode: BookingSystemMode;
  lastOpenedWeek?: string;
  manualTargetWeekStartDate?: string; // Ngày Thứ 2 bắt đầu tuần cụ thể (YYYY-MM-DD) nếu muốn chỉ định
  announcement?: string; // Lời nhắn hoặc thông báo đặc biệt gửi tới học viên
  simulatedDate?: string | null; // Chuỗi ngày giờ giả lập để thử nghiệm (YYYY-MM-DDTHH:mm hoặc ISO)
  isTestMode?: boolean; // Bật chế độ giả lập thời gian để test
  updatedAt: number;
  updatedBy?: string;
}

export const DEFAULT_BOOKING_SYSTEM_CONFIG: BookingSystemConfig = {
  tutorId: '',
  mode: 'auto',
  announcement: '',
  simulatedDate: null,
  isTestMode: false,
  updatedAt: 0,
};

