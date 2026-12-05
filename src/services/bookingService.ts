/**
 * Booking Service - Chống Tranh Chấp Lịch Học Bằng Firestore Transactions
 *
 * Đảm bảo tính nhất quán dữ liệu (ACID) khi nhiều học viên đăng ký cùng 1 slot
 * tại cùng 1 thời điểm (Race Condition).
 */

export {
  syncTrustedServerTime,
  getTrustedNow,
  verifyBookingWindowViaServer,
} from './booking/timeSync';

export {
  normalizeIdentityString,
  removeVietnameseDiacritics,
  matchesIdentity,
  isSlotOwnedByStudent,
  formatVietnameseDate,
  type SlotOwnershipOptions,
} from './booking/identityHelpers';

export {
  bookSlot,
  cancelSlotBooking,
  changeSlotBooking,
  type ChangeSlotOptions,
} from './booking/slotTransactions';

export {
  createTimeSlot,
  batchCreateTimeSlots,
  deleteTimeSlot,
  fetchTimeSlotsFromServer,
  fetchBookingSummaryCounts,
  type BookingSummaryCounts,
  batchCreateDirectSlots,
  cleanupPastClosedSlots,
  cleanupWeekSlots,
} from './booking/slotManagement';

export {
  subscribeTimeSlotsByTutor,
  subscribeTimeSlotsByDateRange,
} from './booking/slotSubscriptionHub';

export {
  fetchBookingConfigFromServer,
  subscribeBookingSystemConfig,
  updateBookingSystemConfig,
} from './booking/configService';
