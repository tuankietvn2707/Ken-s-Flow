import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Calendar,
  Clock,
  Clock3,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  RefreshCw,
  X,
  Sparkles,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  ChevronRight,
  Filter,
  Info,
  SunMedium,
  Sunset,
  MoonStar,
  Search,
  Check,
  ShieldCheck,
  Lock,
  Layers,
  Star,
  Timer,
  FileText,
  CalendarClock,
  BookmarkCheck,
  Columns,
  ArrowRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  TimeSlot,
  BookingSystemConfig,
  DEFAULT_BOOKING_SYSTEM_CONFIG,
} from '../../types/booking';
import {
  subscribeTimeSlotsByTutor,
  subscribeBookingSystemConfig,
  fetchBookingConfigFromServer,
  fetchTimeSlotsFromServer,
  bookSlot,
  cancelSlotBooking,
  isSlotOwnedByStudent,
  formatVietnameseDate,
} from '../../services/bookingService';
import {
  getStudentBookingWindow,
  getWeekBookingStatus,
  WeekBookingStatus,
  getWeekInfoFromDate,
  getNextWeekInfo,
  WeekInfo,
  pad2,
} from '../../utils/bookingScheduleUtils';
import { soundEffects } from '../../utils/soundEffects';
import {
  getMaskedStudentLabel,
  CuteAnimalAvatar,
  CuteAnimalSvgIcon,
} from '../../utils/cuteAnimalMask';
import { getStudentPastelColor } from '../StudentManagementUtils';

interface StudentBookingProps {
  tutorId: string;
  studentId: string;
  studentName: string;
  studentAliases?: string[];
  studentColor?: string;
  isTutorPreview?: boolean;
  onClose?: () => void;
}

export const StudentBooking: React.FC<StudentBookingProps> = ({
  tutorId,
  studentId,
  studentName,
  studentAliases = [],
  studentColor,
  isTutorPreview = false,
  onClose,
}) => {
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [actionSlotId, setActionSlotId] = useState<string | null>(null);

  // Chế độ xem: Từng Ngày (day-grouped) hoặc Bảng Tuần 7 Cột (week-board)
  const [calendarViewMode, setCalendarViewMode] = useState<'day-grouped' | 'week-board'>('day-grouped');

  // Thông báo phản hồi
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Bộ lọc
  const [filterMode, setFilterMode] = useState<'all' | 'available' | 'my_slots'>('all');
  const [selectedDate, setSelectedDate] = useState<string>('all');
  const [timeOfDayFilter, setTimeOfDayFilter] = useState<'all' | 'morning' | 'afternoon' | 'evening'>('all');

  // Modal xác nhận hủy lịch
  const [confirmCancelSlot, setConfirmCancelSlot] = useState<TimeSlot | null>(null);

  // Xác minh quyền sở hữu ca học linh hoạt, an toàn & đồng bộ
  const checkIsMyBooking = useCallback(
    (slot: TimeSlot) => {
      return isSlotOwnedByStudent(slot, studentId, studentName, {
        aliases: studentAliases,
      });
    },
    [studentId, studentName, studentAliases]
  );

  // Màu sắc cá nhân của học viên hiện tại (Đồng bộ tuyệt đối với Google Calendar trên Dashboard)
  const myPastelColor = useMemo(
    () => getStudentPastelColor(studentId, studentColor),
    [studentId, studentColor]
  );

  // Lấy màu Google Calendar cho học viên bất kỳ
  const getSlotStudentPastelColor = (slot: TimeSlot) => {
    const isMe = checkIsMyBooking(slot);
    if (isMe) return myPastelColor;
    return getStudentPastelColor(slot.bookedBy || slot.studentName || 'student_guest');
  };

  // Chu kỳ tuần 2026 & Đếm ngược mở đăng ký Thứ 7 (20:00) - Chốt Thứ 7 (19:30)
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  useEffect(() => {
    const handleTick = () => {
      if (!document.hidden) {
        setCurrentTime(new Date());
      }
    };
    const timer = setInterval(handleTick, 1000);
    const handleVisibility = () => {
      if (!document.hidden) {
        setCurrentTime(new Date());
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Cấu hình điều khiển mở/đóng/chốt hệ thống từ giáo viên (Real-time Sync)
  const [bookingConfig, setBookingConfig] = useState<BookingSystemConfig>(DEFAULT_BOOKING_SYSTEM_CONFIG);
  useEffect(() => {
    if (!tutorId) return;
    const unsub = subscribeBookingSystemConfig(
      tutorId,
      (cfg) => {
        setBookingConfig(cfg);
      },
      (err) => {
        console.warn('[StudentBooking] Config subscription warning:', err);
      }
    );
    return () => unsub();
  }, [tutorId]);

  const bookingWindow = useMemo(
    () => getStudentBookingWindow(currentTime, bookingConfig),
    [currentTime, bookingConfig]
  );

  // 1. Lắng nghe Real-time Firestore với onSnapshot
  useEffect(() => {
    if (!tutorId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const unsubscribe = subscribeTimeSlotsByTutor(
      tutorId,
      (updatedSlots) => {
        setSlots(updatedSlots);
        setIsLoading(false);
      },
      (err) => {
        setErrorMessage('Không thể kết nối danh sách lịch: ' + err.message);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [tutorId]);

  // Tự động đóng thông báo sau 4 giây
  useEffect(() => {
    if (successMessage) {
      const t = setTimeout(() => setSuccessMessage(null), 4000);
      return () => clearTimeout(t);
    }
  }, [successMessage]);

  useEffect(() => {
    if (errorMessage) {
      const t = setTimeout(() => setErrorMessage(null), 6000);
      return () => clearTimeout(t);
    }
  }, [errorMessage]);

  // 1. Tính toán 2 tuần liền kề: Tuần Hiện Tại & Tuần Kế Tiếp
  const currentWeekInfo = useMemo(() => getWeekInfoFromDate(currentTime), [currentTime]);
  const nextWeekInfo = useMemo(() => getNextWeekInfo(currentWeekInfo), [currentWeekInfo]);

  // Thống kê số ca học thực tế trong từng tuần để tự động nhận diện tuần mở ca
  const currentWeekSlots = useMemo(() => {
    return slots.filter((s) => s.date >= currentWeekInfo.startDateStr && s.date <= currentWeekInfo.endDateStr);
  }, [slots, currentWeekInfo]);

  const nextWeekSlots = useMemo(() => {
    return slots.filter((s) => s.date >= nextWeekInfo.startDateStr && s.date <= nextWeekInfo.endDateStr);
  }, [slots, nextWeekInfo]);

  const currentWeekAvailableCount = useMemo(() => {
    return currentWeekSlots.filter((s) => s.status === 'available').length;
  }, [currentWeekSlots]);

  const nextWeekAvailableCount = useMemo(() => {
    return nextWeekSlots.filter((s) => s.status === 'available').length;
  }, [nextWeekSlots]);

  // Tab tuần học viên đang chọn xem: 'auto' | 'current' | 'next'
  const [selectedWeekTab, setSelectedWeekTab] = useState<'auto' | 'current' | 'next'>('auto');

  // Xác định trạng thái đăng ký của từng tuần riêng biệt
  const currentWeekStatus: WeekBookingStatus = useMemo(() => {
    return getWeekBookingStatus(currentWeekInfo, currentTime, bookingConfig);
  }, [currentWeekInfo, currentTime, bookingConfig]);

  const nextWeekStatus: WeekBookingStatus = useMemo(() => {
    return getWeekBookingStatus(nextWeekInfo, currentTime, bookingConfig);
  }, [nextWeekInfo, currentTime, bookingConfig]);

  // Xác định tuần mục tiêu hiển thị (Đồng bộ tuyệt đối với cài đặt của giáo viên và chu kỳ hệ thống)
  const activeTargetWeek: WeekInfo = useMemo(() => {
    if (selectedWeekTab === 'next') return nextWeekInfo;
    if (selectedWeekTab === 'current') return currentWeekInfo;

    // Chế độ 'auto' (hoặc theo cấu hình giáo viên):
    // Tuân thủ chính xác tuần mục tiêu mà bookingWindow đã xác định từ cấu hình giáo viên.
    // Khi đang ở chế độ tự động trước 20:00 Thứ 7, bookingWindow.targetWeek luôn là tuần hiện tại.
    return bookingWindow.targetWeek;
  }, [
    selectedWeekTab,
    nextWeekInfo,
    currentWeekInfo,
    bookingWindow.targetWeek,
  ]);

  // Trạng thái mở/khóa chi tiết của tuần mục tiêu đang hiển thị
  const activeWeekStatus: WeekBookingStatus = useMemo(() => {
    return getWeekBookingStatus(activeTargetWeek, currentTime, bookingConfig);
  }, [activeTargetWeek, currentTime, bookingConfig]);

  // Trạng thái làm mới thủ công từ máy chủ
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleManualRefresh = async () => {
    if (!tutorId || isRefreshing) return;
    setIsRefreshing(true);
    soundEffects.playClick();
    try {
      const [freshCfg, freshSlots] = await Promise.all([
        fetchBookingConfigFromServer(tutorId),
        fetchTimeSlotsFromServer(tutorId),
      ]);
      if (freshCfg) {
        setBookingConfig(freshCfg);
      }
      if (freshSlots && freshSlots.length >= 0) {
        setSlots(freshSlots);
      }
      soundEffects.playSuccess();
      setSuccessMessage('Đã đồng bộ dữ liệu lịch học mới nhất từ máy chủ!');
    } catch (e) {
      console.warn('Lỗi khi làm mới dữ liệu:', e);
      setErrorMessage('Không thể tải lại lịch từ máy chủ. Vui lòng kiểm tra kết nối mạng!');
    } finally {
      setIsRefreshing(false);
    }
  };

  // Lọc danh sách slots theo tuần đăng ký mục tiêu
  const targetWeekSlots = useMemo(() => {
    // Nếu giáo viên đóng thủ công toàn bộ hệ thống
    if (bookingConfig.mode === 'manual_closed') {
      return [];
    }

    return slots.filter((slot) => {
      return (
        slot.date >= activeTargetWeek.startDateStr &&
        slot.date <= activeTargetWeek.endDateStr
      );
    });
  }, [
    slots,
    bookingConfig.mode,
    activeTargetWeek.startDateStr,
    activeTargetWeek.endDateStr,
  ]);

  // Thống kê cá nhân trong tuần mục tiêu
  const stats = useMemo(() => {
    const total = targetWeekSlots.length;
    const mySlots = targetWeekSlots.filter(
      (s) => s.status === 'booked' && checkIsMyBooking(s)
    );
    const available = targetWeekSlots.filter((s) => s.status === 'available');
    return {
      total,
      myCount: mySlots.length,
      availableCount: available.length,
    };
  }, [targetWeekSlots, checkIsMyBooking]);

  // Toàn bộ các ca đã đặt của học viên trên mọi tuần (đảm bảo hiển thị đầy đủ, không bao giờ lo bị xoá)
  const allMyBookedSlots = useMemo(() => {
    return slots.filter((s) => s.status === 'booked' && checkIsMyBooking(s));
  }, [slots, checkIsMyBooking]);

  // Ca đã đặt ở các tuần khác ngoài tuần đang xem
  const otherWeeksMySlots = useMemo(() => {
    return allMyBookedSlots.filter(
      (s) => s.date < activeTargetWeek.startDateStr || s.date > activeTargetWeek.endDateStr
    );
  }, [allMyBookedSlots, activeTargetWeek]);

  // Danh sách các ngày duy nhất có slot trong tuần mục tiêu
  const uniqueDates = useMemo(() => {
    const dates = Array.from(new Set(targetWeekSlots.map((s) => s.date))).sort();
    return dates;
  }, [targetWeekSlots]);

  // Phân loại buổi trong ngày
  const getTimeOfDay = (timeStr: string): 'morning' | 'afternoon' | 'evening' => {
    const hour = parseInt(timeStr.split(':')[0], 10) || 0;
    if (hour < 12) return 'morning';
    if (hour < 18) return 'afternoon';
    return 'evening';
  };

  // Lọc danh sách slots hiển thị
  const filteredSlots = useMemo(() => {
    return targetWeekSlots.filter((slot) => {
      // Lọc theo ngày
      if (selectedDate !== 'all' && slot.date !== selectedDate) return false;

      // Lọc theo chế độ
      if (filterMode === 'available' && slot.status !== 'available') return false;
      if (filterMode === 'my_slots') {
        if (slot.status !== 'booked') return false;
        if (!checkIsMyBooking(slot)) return false;
      }

      // Lọc theo buổi trong ngày
      if (timeOfDayFilter !== 'all') {
        const slotTimeOfDay = getTimeOfDay(slot.startTime);
        if (slotTimeOfDay !== timeOfDayFilter) return false;
      }

      return true;
    });
  }, [targetWeekSlots, selectedDate, filterMode, timeOfDayFilter, checkIsMyBooking]);

  // Nhóm slots theo ngày để giao diện dễ theo dõi
  const groupedSlots = useMemo(() => {
    const groups: { [date: string]: TimeSlot[] } = {};
    filteredSlots.forEach((slot) => {
      if (!groups[slot.date]) groups[slot.date] = [];
      groups[slot.date].push(slot);
    });

    // Sắp xếp các slot trong mỗi ngày theo giờ bắt đầu
    Object.keys(groups).forEach((date) => {
      groups[date].sort((a, b) => a.startTime.localeCompare(b.startTime));
    });

    return groups;
  }, [filteredSlots]);

  // 2. Xử lý ĐĂNG KÝ LỊCH (Gọi Firebase runTransaction)
  const handleBook = async (slot: TimeSlot) => {
    if (actionSlotId) return;

    // Kiểm tra trạng thái mở cổng của tuần chứa ca học này
    const slotWeek = getWeekInfoFromDate(new Date(slot.date), currentTime);
    const slotWeekStatus = getWeekBookingStatus(slotWeek, currentTime, bookingConfig);

    if (!slotWeekStatus.isOpen) {
      soundEffects.playWrong();
      setErrorMessage(
        slotWeekStatus.message ||
          `Cổng đăng ký cho Tuần ${slotWeek.weekNumber} hiện chưa mở! Hệ thống sẽ chính thức mở vào lúc 20:00 tối Thứ 7.`
      );
      return;
    }

    // Kiểm tra ca học có đúng trong tuần mục tiêu đang hiển thị hay không
    if (
      slot.date < activeTargetWeek.startDateStr ||
      slot.date > activeTargetWeek.endDateStr
    ) {
      soundEffects.playWrong();
      setErrorMessage(
        `Ca học ngày ${formatVietnameseDate(slot.date)} không nằm trong ${activeTargetWeek.label}. Vui lòng chuyển tab sang tuần tương ứng để đăng ký!`
      );
      return;
    }

    try {
      setActionSlotId(slot.id);
      setErrorMessage(null);
      soundEffects.playClick();

      const res = await bookSlot(slot.id, studentId, studentName);
      soundEffects.playSuccess();

      try {
        confetti({
          particleCount: 60,
          spread: 70,
          origin: { y: 0.7 },
        });
      } catch (e) {}

      setSuccessMessage(res.message);
    } catch (err: any) {
      console.error('[StudentBooking] Lỗi khi đăng ký:', err);
      soundEffects.playWrong();
      setErrorMessage(
        err.message || 'Đã có lỗi xảy ra trong quá trình đặt lịch. Vui lòng thử lại!'
      );
    } finally {
      setActionSlotId(null);
    }
  };

  // 3. Xử lý HỦY ĐĂNG KÝ LỊCH CỦA CHÍNH MÌNH
  const handleConfirmCancel = async () => {
    if (!confirmCancelSlot) return;

    try {
      setActionSlotId(confirmCancelSlot.id);
      setErrorMessage(null);
      soundEffects.playClick();

      const res = await cancelSlotBooking(
        confirmCancelSlot.id,
        studentId || studentName,
        isTutorPreview || studentId === 'test_student_preview_mode',
        {
          studentName,
          aliases: studentAliases,
        }
      );
      soundEffects.playSuccess();
      setSuccessMessage(res.message);
      setConfirmCancelSlot(null);
    } catch (err: any) {
      console.error('[StudentBooking] Lỗi khi hủy đăng ký:', err);
      soundEffects.playWrong();
      setErrorMessage(err.message || 'Không thể hủy lịch học. Vui lòng thử lại!');
    } finally {
      setActionSlotId(null);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-8">
      {/* Header Banner thân thiện, hiện đại */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 rounded-2xl sm:rounded-3xl p-4 sm:p-7 text-white shadow-xl relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-bold uppercase tracking-wider mb-0.5 backdrop-blur-xs">
              <Sparkles className="w-3 h-3 text-emerald-200" />
              <span>Lựa chọn buổi học</span>
            </div>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight">
              Lựa Chọn Buổi Học
            </h2>
            <p className="hidden sm:block text-emerald-100 text-xs sm:text-sm max-w-xl leading-relaxed">
              Chào <span className="font-bold text-white underline decoration-emerald-300 decoration-2">{studentName}</span>! Chọn ca học màu xanh lá bên dưới để tham gia.
            </p>
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="self-end sm:self-center p-2 rounded-xl bg-white/20 hover:bg-white/30 text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          )}
        </div>

        {/* Thanh thống kê nhanh */}
        <div className="mt-3.5 sm:mt-6 pt-3 sm:pt-4 border-t border-white/20 grid grid-cols-3 gap-2 sm:gap-3">
          <div className="bg-white/10 rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 backdrop-blur-xs border border-white/10 flex items-center sm:items-start gap-2 sm:gap-3">
            <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-emerald-500/30 flex items-center justify-center shrink-0 text-emerald-200">
              <CalendarClock className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <div className="text-[10px] sm:text-[11px] font-bold text-emerald-200 uppercase tracking-wide truncate">Còn trống</div>
              <div className="text-base sm:text-2xl font-black text-white">{stats.availableCount} ca</div>
            </div>
          </div>

          <div className="bg-white/10 rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 backdrop-blur-xs border border-white/10 flex items-center sm:items-start gap-2 sm:gap-3">
            <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-indigo-500/30 flex items-center justify-center shrink-0 text-indigo-200">
              <BookmarkCheck className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <div className="text-[10px] sm:text-[11px] font-bold text-indigo-200 uppercase tracking-wide truncate">Đã chọn</div>
              <div className="text-base sm:text-2xl font-black text-white">{stats.myCount} ca</div>
              {otherWeeksMySlots.length > 0 && (
                <div className="text-[10px] font-bold text-indigo-200/90 truncate">
                  (Tổng {allMyBookedSlots.length} ca các tuần)
                </div>
              )}
            </div>
          </div>

          <div className="bg-white/10 rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 backdrop-blur-xs border border-white/10 flex items-center sm:items-start gap-2 sm:gap-3">
            <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-white/20 flex items-center justify-center shrink-0 text-white">
              <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-300" />
            </div>
            <div>
              <div className="text-[10px] sm:text-[11px] font-bold text-emerald-200 uppercase tracking-wide truncate">Bảo mật</div>
              <div className="text-xs sm:text-sm font-black text-white truncate">Ẩn danh</div>
            </div>
          </div>
        </div>
      </div>

      {/* Alert Thông báo Thành công / Thất bại */}
      <AnimatePresence>
        {successMessage && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-emerald-900 flex items-center justify-between gap-3 shadow-sm"
          >
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Check className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="text-xs sm:text-sm font-bold">{successMessage}</span>
            </div>
            <button
              onClick={() => setSuccessMessage(null)}
              className="text-emerald-700 hover:text-emerald-900 p-1.5 rounded-lg hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}

        {errorMessage && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-900 flex items-center justify-between gap-3 shadow-sm"
          >
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="text-xs sm:text-sm font-bold">{errorMessage}</span>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-rose-700 hover:text-rose-900 p-1.5 rounded-lg hover:bg-rose-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Banner Chu Kỳ Đăng Ký Theo Tuần 2026 & Đếm Ngược Thời Gian Thực */}
      <div
        className={`p-3.5 sm:p-6 rounded-2xl sm:rounded-[28px] border-2 shadow-sm transition-all relative overflow-hidden ${
          activeWeekStatus.isOpen
            ? 'bg-gradient-to-br from-emerald-50/80 via-teal-50/50 to-emerald-100/40 border-emerald-300 border-b-[4px] sm:border-b-[6px] border-b-emerald-400'
            : activeWeekStatus.isLockedPreview
            ? 'bg-gradient-to-br from-indigo-50/90 via-sky-50/60 to-purple-50/40 border-indigo-300 border-b-[4px] sm:border-b-[6px] border-b-indigo-400'
            : activeWeekStatus.statusType === 'transition'
            ? 'bg-gradient-to-br from-amber-50/80 via-orange-50/50 to-amber-100/40 border-amber-300 border-b-[4px] sm:border-b-[6px] border-b-amber-400'
            : 'bg-gradient-to-br from-slate-50/90 via-slate-100/60 to-slate-200/40 border-slate-300 border-b-[4px] sm:border-b-[6px] border-b-slate-400'
        }`}
      >
        {bookingWindow.isSimulated && (
          <div className="mb-2.5 px-2.5 py-1 rounded-lg bg-purple-100 border border-purple-300 text-purple-900 text-[11px] font-bold flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-purple-600 animate-ping" />
            <span>🧪 Chế độ thử nghiệm của giáo viên</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider ${
                  activeWeekStatus.isOpen
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : activeWeekStatus.isLockedPreview
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : activeWeekStatus.statusType === 'transition'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'bg-slate-600 text-white shadow-xs'
                }`}
              >
                {activeWeekStatus.isOpen ? (
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white"></span>
                  </span>
                ) : activeWeekStatus.isLockedPreview ? (
                  <Lock className="w-3 h-3 text-indigo-200" />
                ) : (
                  <Clock3 className="w-3 h-3 text-slate-200" />
                )}
                <span>
                  {activeWeekStatus.isLockedPreview
                    ? 'Lịch Xem Trước - Chưa Mở'
                    : activeWeekStatus.statusBadge}
                </span>
              </span>

              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/90 border border-slate-200 text-slate-700 text-[11px] font-bold shadow-xs">
                <CalendarRange className="w-3 h-3 text-slate-500" />
                <span>{activeTargetWeek.label}</span>
              </span>
            </div>

            <h3 className="text-base sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-1.5">
              {activeWeekStatus.isOpen ? (
                <CalendarCheck className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 shrink-0" />
              ) : activeWeekStatus.isLockedPreview ? (
                <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600 shrink-0" />
              ) : (
                <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-slate-500 shrink-0" />
              )}
              <span>Tuần {activeTargetWeek.weekNumber}</span>
              {activeWeekStatus.isLockedPreview && (
                <span className="text-xs font-bold text-indigo-600 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-lg">
                  (Mở 20:00 Thứ 7)
                </span>
              )}
            </h3>

            <p className="text-xs sm:text-sm text-slate-600 font-medium max-w-xl leading-relaxed">
              {activeWeekStatus.message}
            </p>

            {bookingConfig.announcement && (
              <div className="p-2.5 bg-white/80 rounded-xl border border-amber-200/80 text-xs font-bold text-amber-900 flex items-start gap-1.5 shadow-xs">
                <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] font-black uppercase text-amber-800 block">Thông báo:</span>
                  <span>{bookingConfig.announcement}</span>
                </div>
              </div>
            )}
          </div>

          {/* Đồng hồ đếm ngược sinh động */}
          <div className="bg-white/95 backdrop-blur-xs rounded-xl sm:rounded-2xl p-2.5 sm:p-4 border border-slate-200/90 shadow-xs flex flex-row sm:flex-col items-center justify-between sm:justify-center min-w-0 sm:min-w-[200px] shrink-0 text-center gap-2">
            <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <Timer className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${activeWeekStatus.isOpen ? 'text-emerald-600' : 'text-indigo-600'}`} />
              <span>{activeWeekStatus.isOpen ? 'Chốt sau:' : 'Mở sau:'}</span>
            </span>
            <div className="font-mono text-base sm:text-2xl font-black tracking-tight text-slate-900">
              {activeWeekStatus.formattedCountdown || '00:00:00'}
            </div>
            <span className="hidden sm:inline text-[10px] text-slate-400 font-semibold mt-0.5">
              {activeWeekStatus.isOpen ? 'Chốt 19:30 Thứ 7' : 'Mở 20:00 Thứ 7'}
            </span>
          </div>
        </div>
      </div>

      {/* THANH CHỌN TUẦN ĐĂNG KÝ VÀ NÚT LÀM MỚI DỮ LIỆU TRỰC TIẾP TỪ SERVER */}
      <div className="bg-white/95 backdrop-blur-xs rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-black uppercase tracking-wider text-slate-500 mr-1 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            <span>Chọn Tuần:</span>
          </span>

          {/* Nút Tuần Này */}
          <button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              setSelectedWeekTab('current');
            }}
            className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer border ${
              activeTargetWeek.weekNumber === currentWeekInfo.weekNumber
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            <span>Tuần {currentWeekInfo.weekNumber} (Hiện tại)</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                activeTargetWeek.weekNumber === currentWeekInfo.weekNumber
                  ? 'bg-white/20 text-white'
                  : currentWeekStatus.isOpen
                  ? 'bg-slate-200 text-slate-600'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {currentWeekStatus.isOpen ? `${currentWeekAvailableCount} ca trống` : 'Đã chốt'}
            </span>
          </button>

          {/* Nút Tuần Sau */}
          <button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              setSelectedWeekTab('next');
            }}
            className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer border relative ${
              activeTargetWeek.weekNumber === nextWeekInfo.weekNumber
                ? nextWeekStatus.isOpen
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            {!nextWeekStatus.isOpen && (
              <Lock className="w-3 h-3 text-slate-400 group-hover:text-slate-600" />
            )}
            <span>Tuần {nextWeekInfo.weekNumber} ({nextWeekStatus.isOpen ? 'Tuần sau' : 'Xem trước'})</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                activeTargetWeek.weekNumber === nextWeekInfo.weekNumber
                  ? 'bg-white/20 text-white'
                  : nextWeekStatus.isOpen && nextWeekAvailableCount > 0
                  ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
                  : 'bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              {nextWeekStatus.isOpen
                ? `${nextWeekAvailableCount} ca trống`
                : `${nextWeekAvailableCount} ca (Mở 20:00 T7)`}
            </span>
            {nextWeekStatus.isOpen && nextWeekAvailableCount > 0 && activeTargetWeek.weekNumber !== nextWeekInfo.weekNumber && (
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
            )}
          </button>
        </div>

        {/* Nút Làm Mới Trực Tiếp Từ Máy Chủ */}
        <button
          type="button"
          disabled={isRefreshing}
          onClick={handleManualRefresh}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer border border-slate-200 shrink-0 self-stretch sm:self-auto active:scale-95 disabled:opacity-60"
          title="Tải lại dữ liệu mới nhất trực tiếp từ máy chủ (bỏ qua bộ nhớ đệm WebView Zalo)"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-indigo-600' : 'text-slate-600'}`} />
          <span>{isRefreshing ? 'Đang tải lại...' : 'Làm mới lịch từ máy chủ'}</span>
        </button>
      </div>

      {/* Bảng Hướng Dẫn & Chú Giải Màu Sắc Đồng Bộ Google Calendar */}
      <div className="bg-white/95 backdrop-blur-xs rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-2 font-bold text-slate-800 text-[11px] sm:text-xs shrink-0">
          <div className="w-5 h-5 rounded-md bg-emerald-100 flex items-center justify-center text-emerald-700">
            <Info className="w-3.5 h-3.5" />
          </div>
          <span>Đồng bộ màu sắc Google Calendar:</span>
        </div>

        <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
          {/* Màu sắc cá nhân của học viên */}
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border shadow-2xs"
            style={{
              backgroundColor: myPastelColor.lightHex,
              borderColor: myPastelColor.borderHex,
            }}
          >
            <span
              className="w-3 h-3 rounded-full shrink-0 ring-2 ring-white shadow-2xs"
              style={{ backgroundColor: myPastelColor.hex }}
            />
            <span className="font-extrabold text-[11px] sm:text-xs" style={{ color: myPastelColor.hex }}>
              Màu của bạn ({myPastelColor.name})
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200 shrink-0"></span>
            <span className="font-bold text-slate-800 text-[11px] sm:text-xs">Trống (Đặt được)</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400 ring-2 ring-slate-200 shrink-0"></span>
            <span className="font-bold text-slate-700 text-[11px] sm:text-xs">Đã có học viên giữ chỗ</span>
          </div>
        </div>
      </div>

      {/* Thanh Bộ Lọc & Lựa chọn Ngày Trực Quan */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-slate-200/80 shadow-xs space-y-3 sm:space-y-4">
        {/* Hàng 1: Bộ lọc chính + Chế độ xem Google Calendar + Buổi trong ngày */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 sm:gap-3">
          {/* Tabs chính */}
          <div className="grid grid-cols-3 sm:flex items-center bg-slate-100/90 p-1 sm:p-1.5 rounded-xl sm:rounded-2xl gap-1 w-full xl:w-auto">
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setFilterMode('all');
              }}
              className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap flex items-center justify-center gap-1 cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-slate-500" />
              <span>Tất cả ({targetWeekSlots.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setFilterMode('available');
              }}
              className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap flex items-center justify-center gap-1 cursor-pointer ${
                filterMode === 'available'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-emerald-200" />
              <span>Trống ({stats.availableCount})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setFilterMode('my_slots');
              }}
              className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap flex items-center justify-center gap-1 cursor-pointer ${
                filterMode === 'my_slots'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Star className="w-3 sm:w-3.5 h-3 sm:h-3.5 fill-amber-300 text-amber-300" />
              <span>Của bạn ({stats.myCount})</span>
            </button>
          </div>

          <div className="flex items-center justify-between sm:justify-start gap-2 flex-wrap">
            {/* Chế độ xem: Từng Ngày hoặc Bảng Tuần */}
            <div className="flex items-center bg-teal-50/90 p-1 rounded-xl sm:rounded-2xl border border-teal-200">
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setCalendarViewMode('day-grouped');
                }}
                className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-black transition-all flex items-center gap-1 cursor-pointer ${
                  calendarViewMode === 'day-grouped'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-teal-800 hover:bg-teal-100/70'
                }`}
              >
                <CalendarDays className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
                <span>Theo Ngày</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setCalendarViewMode('week-board');
                }}
                className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-black transition-all flex items-center gap-1 cursor-pointer ${
                  calendarViewMode === 'week-board'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-teal-800 hover:bg-teal-100/70'
                }`}
              >
                <Columns className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
                <span>Lịch Tuần</span>
              </button>
            </div>

            {/* Lọc buổi trong ngày */}
            <div className="flex items-center gap-0.5 sm:gap-1 bg-slate-50 p-1 rounded-xl sm:rounded-2xl border border-slate-200/60">
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setTimeOfDayFilter('all');
                }}
                className={`px-2 sm:px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  timeOfDayFilter === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Tất cả</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setTimeOfDayFilter('morning');
                }}
                className={`px-2 sm:px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  timeOfDayFilter === 'morning'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <SunMedium className="w-3 h-3 text-amber-500" />
                <span>Sáng</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setTimeOfDayFilter('afternoon');
                }}
                className={`px-2 sm:px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  timeOfDayFilter === 'afternoon'
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sunset className="w-3 h-3 text-orange-500" />
                <span>Chiều</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setTimeOfDayFilter('evening');
                }}
                className={`px-2 sm:px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  timeOfDayFilter === 'evening'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MoonStar className="w-3 h-3 text-indigo-500" />
                <span>Tối</span>
              </button>
            </div>
          </div>
        </div>

        {/* Hàng 2: Thanh chọn Ngày Cuộn Ngang Dễ Nhìn */}
        {uniqueDates.length > 0 && (
          <div className="pt-2 border-t border-slate-100">
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1.5 pt-0.5 scrollbar-none">
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setSelectedDate('all');
                }}
                className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-bold shrink-0 border transition-all flex items-center gap-1.5 cursor-pointer ${
                  selectedDate === 'all'
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                <span>Cả tuần ({uniqueDates.length})</span>
              </button>

              {uniqueDates.map((dateStr) => {
                const isSelected = selectedDate === dateStr;
                const dayFreeCount = targetWeekSlots.filter(
                  (s) => s.date === dateStr && s.status === 'available'
                ).length;
                const formatted = formatVietnameseDate(dateStr);

                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => {
                      soundEffects.playClick();
                      setSelectedDate(dateStr);
                    }}
                    className={`px-4 py-2 rounded-2xl text-xs font-bold shrink-0 border transition-all flex flex-col items-center gap-0.5 cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span className="font-extrabold">{formatted}</span>
                    <div className="flex items-center gap-1 mt-0.5">
                      {dayFreeCount > 0 ? (
                        <>
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isSelected ? 'bg-white' : 'bg-emerald-500 animate-pulse'
                            }`}
                          ></span>
                          <span
                            className={`text-[10px] font-bold ${
                              isSelected ? 'text-emerald-100' : 'text-emerald-700'
                            }`}
                          >
                            {dayFreeCount} ca trống
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                          <span
                            className={`text-[10px] font-semibold ${
                              isSelected ? 'text-emerald-200' : 'text-slate-400'
                            }`}
                          >
                            Hết ca
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* DANH SÁCH KHUNG GIỜ THEO NGÀY */}
      {isLoading ? (
        <div className="py-20 text-center text-slate-400 space-y-3 bg-white rounded-3xl border border-slate-200">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-emerald-600" />
          <p className="text-sm font-bold text-slate-600">Đang tải danh sách lịch học...</p>
        </div>
      ) : (activeWeekStatus.statusType === 'closed' || activeWeekStatus.statusType === 'transition') ? (
        <div className="py-16 px-6 text-center bg-gradient-to-b from-amber-50/90 via-white to-orange-50/40 rounded-3xl border-2 border-amber-300 border-b-[6px] border-b-amber-400 space-y-4 shadow-sm">
          <div className="w-16 h-16 rounded-3xl bg-amber-500 text-white flex items-center justify-center mx-auto shadow-md shadow-amber-500/20">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-1.5 max-w-lg mx-auto">
            <h3 className="text-lg sm:text-xl font-black text-slate-900">
              {bookingConfig.mode === 'manual_closed'
                ? 'Cổng Đăng Ký Đang Tạm Khóa'
                : bookingConfig.mode === 'manual_finalized'
                ? 'Lịch Đăng Ký Đã Được Chốt'
                : activeWeekStatus.statusBadge || 'Cổng Đang Tạm Khóa Để Chốt & Reset Lịch'}
            </h3>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
              {activeWeekStatus.message}
            </p>
          </div>
          {activeWeekStatus.statusType === 'transition' && (activeWeekStatus.secondsRemaining ?? 0) > 0 && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-100 text-amber-900 border border-amber-300 text-xs font-black shadow-xs">
              <Timer className="w-4 h-4 text-amber-700 animate-spin" />
              <span>
                Chính thức mở sau:{' '}
                <span className="font-mono text-sm font-black">
                  {activeWeekStatus.formattedCountdown}
                </span>
              </span>
            </div>
          )}
        </div>
      ) : filteredSlots.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-3xl border border-dashed border-slate-200 p-6 space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Calendar className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800">
            {targetWeekSlots.length === 0
              ? `Chưa có ca học nào trong ${activeTargetWeek.label}`
              : 'Không tìm thấy khung giờ nào phù hợp'}
          </h3>
          <div className="text-slate-500 text-xs sm:text-sm max-w-md mx-auto leading-relaxed">
            {targetWeekSlots.length === 0 && activeTargetWeek.weekNumber === currentWeekInfo.weekNumber ? (
              <div className="space-y-3">
                <p>
                  Tuần {currentWeekInfo.weekNumber} hiện chưa có ca học nào mở thêm. Cổng đăng ký cho{' '}
                  <strong className="text-slate-900">Tuần {nextWeekInfo.weekNumber}</strong> sẽ chính thức mở vào lúc 20:00 tối Thứ 7.
                </p>
                {nextWeekSlots.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEffects.playClick();
                      setSelectedWeekTab('next');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black transition-all shadow-xs cursor-pointer"
                  >
                    <span>Xem trước {nextWeekSlots.length} ca Tuần {nextWeekInfo.weekNumber} (Mở 20:00 T7)</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ) : filterMode === 'my_slots' ? (
              otherWeeksMySlots.length > 0 ? (
                <div className="space-y-3">
                  <p className="text-slate-700 font-medium">
                    Bạn chưa có ca học nào trong <strong className="text-slate-900">Tuần {activeTargetWeek.weekNumber}</strong>, nhưng bạn đang có{' '}
                    <strong className="text-indigo-600 font-black">{otherWeeksMySlots.length} ca học đã đăng ký</strong> an toàn ở tuần khác!
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      soundEffects.playClick();
                      setSelectedWeekTab(activeTargetWeek.weekNumber === currentWeekInfo.weekNumber ? 'next' : 'current');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black transition-all shadow-xs cursor-pointer"
                  >
                    <span>Xem {otherWeeksMySlots.length} ca ở Tuần {activeTargetWeek.weekNumber === currentWeekInfo.weekNumber ? nextWeekInfo.weekNumber : currentWeekInfo.weekNumber} ngay</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                'Bạn chưa đăng ký ca học nào trong tuần này. Hãy chuyển sang mục "Trống" để chọn khung giờ phù hợp nhé!'
              )
            ) : (
              'Hiện chưa có ca học nào theo bộ lọc này. Bạn hãy thử chọn ngày khác hoặc xem tất cả các ca nhé!'
            )}
          </div>
          {(filterMode !== 'all' || selectedDate !== 'all' || timeOfDayFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setFilterMode('all');
                setSelectedDate('all');
                setTimeOfDayFilter('all');
              }}
              className="mt-2 px-4 py-2.5 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              Xem tất cả các ca trong tuần
            </button>
          )}
        </div>
      ) : calendarViewMode === 'week-board' ? (
        /* CHẾ ĐỘ BẢNG LỊCH TUẦN GOOGLE CALENDAR (T2 -> CN) - TỰ ĐỘNG XUỐNG DÒNG THÔNG MINH */
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase text-teal-800 bg-teal-100 px-3 py-1 rounded-full border border-teal-200">
                Bảng Lịch Tuần (Thứ 2 ➔ Chủ Nhật)
              </span>
              <span className="text-xs font-bold text-slate-500">
                {activeTargetWeek.label}
              </span>
            </div>
            <span className="text-xs font-medium text-slate-400 italic">
              Các ngày sẽ tự động xuống hàng linh hoạt theo kích thước màn hình
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 min-[1850px]:grid-cols-7 gap-4 items-start">
            {activeTargetWeek.days.map((day) => {
              const daySlots = filteredSlots
                .filter((s) => s.date === day.dateStr)
                .sort((a, b) => a.startTime.localeCompare(b.startTime));
              const todayStr = new Date().toISOString().split('T')[0];
              const isToday = day.dateStr === todayStr;
              const freeCount = daySlots.filter((s) => s.status === 'available').length;

              return (
                <div
                  key={day.dateStr}
                  className={`rounded-2xl border-2 flex flex-col transition-all min-h-[360px] ${
                    isToday
                      ? 'bg-gradient-to-b from-teal-50/70 to-white border-teal-400 border-b-[5px] border-b-teal-500 shadow-md ring-2 ring-teal-300/40'
                      : day.isWeekend
                      ? 'bg-amber-50/30 border-amber-200/90 border-b-[4px] border-b-amber-300'
                      : 'bg-slate-50/50 border-slate-200 border-b-[4px] border-b-slate-300'
                  }`}
                >
                  {/* Header Cột */}
                  <div
                    className={`p-3.5 border-b rounded-t-2xl flex flex-col justify-between gap-2 ${
                      isToday
                        ? 'bg-teal-700 text-white border-teal-800'
                        : day.isWeekend
                        ? 'bg-amber-100 text-amber-950 border-amber-200'
                        : 'bg-slate-100 text-slate-800 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase tracking-wider">
                        {day.shortName} - {day.dayName}
                      </span>
                      {isToday && (
                        <span className="text-[9px] font-black bg-white text-teal-800 px-2 py-0.5 rounded-md shadow-xs whitespace-nowrap">
                          HÔM NAY
                        </span>
                      )}
                      {!isToday && (
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap ${
                            day.isWeekend
                              ? 'bg-amber-200/80 text-amber-900'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {day.isWeekend ? 'Cuối tuần' : 'Ngày thường'}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <span
                        className={`text-base font-black ${
                          isToday ? 'text-teal-100' : 'text-slate-900'
                        }`}
                      >
                        {day.dateStr.split('-').slice(1).reverse().join('/')}
                      </span>
                      <span className="text-[11px] font-bold opacity-90">
                        {freeCount > 0 ? (
                          <span className={isToday ? 'text-teal-200 font-black' : 'text-emerald-700 font-black'}>
                            {freeCount} trống
                          </span>
                        ) : (
                          <span className="opacity-60">0 trống</span>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Danh sách các ca trong ngày (dọc) */}
                  <div className="p-2.5 space-y-2.5 flex-1 overflow-y-auto max-h-[520px]">
                    {daySlots.length === 0 ? (
                      <div className="py-8 text-center text-slate-400 space-y-1">
                        <p className="text-xs font-medium italic">Không có ca</p>
                      </div>
                    ) : (
                      daySlots.map((slot) => {
                        const isAvailable = slot.status === 'available';
                        const isMyBooking = slot.status === 'booked' && checkIsMyBooking(slot);
                        const isBookedByOther = slot.status === 'booked' && !isMyBooking;
                        const isBusy = actionSlotId === slot.id;
                        const maskInfo = getMaskedStudentLabel(slot, studentId, studentName);

                        return (
                          <div
                            key={slot.id}
                            style={
                              isMyBooking
                                ? {
                                    backgroundColor: myPastelColor.lightHex,
                                    borderColor: myPastelColor.borderHex,
                                  }
                                : undefined
                            }
                            className={`p-3 rounded-xl border-2 transition-all duration-200 flex flex-col justify-between gap-2.5 ${
                              isMyBooking
                                ? 'border-b-[4px] shadow-xs ring-1 ring-black/5'
                                : isAvailable
                                ? 'bg-white border-emerald-200 border-b-[4px] border-b-emerald-300 hover:border-emerald-300 hover:scale-[1.01] shadow-xs'
                                : 'bg-slate-50 border-slate-200 border-b-[3px] border-b-slate-300 opacity-95'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5 flex-wrap">
                              {isMyBooking ? (
                                <span
                                  className="text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wide whitespace-nowrap text-white shadow-2xs"
                                  style={{ backgroundColor: myPastelColor.hex }}
                                >
                                  Lịch của bạn
                                </span>
                              ) : isAvailable ? (
                                <span className="text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wide whitespace-nowrap bg-emerald-100 text-emerald-800">
                                  Trống
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wide whitespace-nowrap bg-slate-200 text-slate-700">
                                  Đã giữ chỗ
                                </span>
                              )}

                              <span className="text-xs font-black text-slate-800 flex items-center gap-1 whitespace-nowrap">
                                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>{slot.startTime} - {slot.endTime}</span>
                              </span>
                            </div>

                            {/* ẨN DANH THÚ CƯNG & MÀU GOOGLE CALENDAR NẾU ĐÃ GIỮ CHỖ */}
                            {isBookedByOther && (() => {
                              const otherColor = getSlotStudentPastelColor(slot);
                              return (
                                <div
                                  className="p-2 rounded-lg border flex items-center justify-between gap-1.5 shadow-2xs"
                                  style={{
                                    backgroundColor: otherColor.lightHex,
                                    borderColor: otherColor.borderHex,
                                  }}
                                  title={`Đã được đăng ký bởi ${maskInfo.animal.title}`}
                                >
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <CuteAnimalAvatar animal={maskInfo.animal} size="sm" />
                                    <span
                                      className="text-xs font-black truncate"
                                      style={{ color: otherColor.hex }}
                                    >
                                      {maskInfo.animal.name}
                                    </span>
                                  </div>
                                  <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white shadow-2xs"
                                    style={{ backgroundColor: otherColor.hex }}
                                    title="Màu Google Calendar"
                                  />
                                </div>
                              );
                            })()}

                            {/* Button Hành Động Đặt / Hủy */}
                            <div>
                              {isAvailable && (
                                activeWeekStatus.isOpen ? (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleBook(slot)}
                                    className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer active:scale-95 disabled:opacity-50"
                                  >
                                    {isBusy ? (
                                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
                                    )}
                                    <span>Đặt Ca Này</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      soundEffects.playClick();
                                      setErrorMessage(
                                        activeWeekStatus.message ||
                                          `Cổng đăng ký sẽ chính thức mở vào lúc 20:00 tối Thứ 7 để đăng ký cho ${activeTargetWeek.label}. Bạn hãy quay lại vào đúng 20:00 nhé!`
                                      );
                                    }}
                                    className="w-full py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                                    title="Chế độ xem trước - Cổng đăng ký sẽ mở vào lúc 20:00 Thứ 7"
                                  >
                                    <Lock className="w-3 h-3 text-slate-500" />
                                    <span>Mở 20:00 T7</span>
                                  </button>
                                )
                              )}

                              {isMyBooking && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    soundEffects.playClick();
                                    setConfirmCancelSlot(slot);
                                  }}
                                  className="w-full py-1.5 px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 disabled:opacity-50"
                                >
                                  {isBusy ? (
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <X className="w-3.5 h-3.5" />
                                  )}
                                  <span>Hủy Ca Này</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* CHẾ ĐỘ XEM TÁCH TỪNG THỨ NGÀY KIỂU GOOGLE CALENDAR (DAY-GROUPED BLOCKS) */
        <div className="space-y-6">
          {Object.entries(groupedSlots).map(([dateStr, daySlots]) => {
            const [y, m, d] = dateStr.split('-').map(Number);
            const dateObj = new Date(y, m - 1, d);
            const dayIndex = dateObj.getDay();
            const isWeekend = dayIndex === 0 || dayIndex === 6;
            const todayStr = new Date().toISOString().split('T')[0];
            const isToday = dateStr === todayStr;

            const freeSlotsCount = daySlots.filter((s) => s.status === 'available').length;
            const mySlotsCount = daySlots.filter(
              (s) => s.status === 'booked' && checkIsMyBooking(s)
            ).length;

            return (
              <div
                key={dateStr}
                className={`rounded-2xl sm:rounded-[28px] border-2 transition-all p-3.5 sm:p-6 space-y-3 sm:space-y-4 ${
                  isToday
                    ? 'bg-gradient-to-br from-teal-50/60 via-white to-slate-50/40 border-teal-300 border-b-[4px] sm:border-b-[6px] border-b-teal-400 shadow-sm ring-1 ring-teal-200/50'
                    : isWeekend
                    ? 'bg-gradient-to-br from-amber-50/40 via-white to-slate-50/30 border-amber-200 border-b-[4px] sm:border-b-[6px] border-b-amber-300 shadow-xs'
                    : 'bg-white border-slate-200 border-b-[4px] sm:border-b-[6px] border-b-slate-300 shadow-xs'
                }`}
              >
                {/* Tiêu đề Ngày Rõ Ràng & Bắt Mắt */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 sm:pb-3.5 gap-2">
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <div
                      className={`w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center font-black shadow-xs border-2 ${
                        isToday
                          ? 'bg-teal-700 text-white border-teal-800'
                          : isWeekend
                          ? 'bg-amber-500 text-white border-amber-600'
                          : 'bg-indigo-600 text-white border-indigo-700'
                      }`}
                    >
                      <span className="text-[9px] sm:text-[10px] uppercase font-bold tracking-wider leading-none">
                        {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][dayIndex]}
                      </span>
                      <span className="text-xs sm:text-base font-black leading-tight">
                        {pad2(d)}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        <h3 className="text-sm sm:text-lg font-black text-slate-900">
                          {formatVietnameseDate(dateStr)}
                        </h3>
                        {isToday && (
                          <span className="px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black bg-teal-100 text-teal-800 border border-teal-300">
                            Hôm nay
                          </span>
                        )}
                        <span
                          className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black ${
                            isWeekend
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}
                        >
                          {isWeekend ? 'Cuối tuần' : 'Ngày thường'}
                        </span>
                      </div>

                      <p className="hidden sm:block text-xs text-slate-500 font-medium mt-0.5">
                        Tổng cộng {daySlots.length} ca học trong ngày
                      </p>
                    </div>
                  </div>

                  {/* Badge số lượng ca trống / ca của bạn */}
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
                    {freeSlotsCount > 0 ? (
                      <span className="inline-flex items-center gap-1 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        <span>{freeSlotsCount} trống</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold bg-slate-100 text-slate-500">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                        <span>Hết ca</span>
                      </span>
                    )}

                    {mySlotsCount > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        <Star className="w-3 h-3 fill-indigo-500 text-indigo-500" />
                        <span>{mySlotsCount} của bạn</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Lưới Slots trong ngày */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
                  {daySlots.map((slot) => {
                    const isAvailable = slot.status === 'available';
                    const isMyBooking = slot.status === 'booked' && checkIsMyBooking(slot);
                    const isBookedByOther = slot.status === 'booked' && !isMyBooking;
                    const isBusy = actionSlotId === slot.id;

                    // Lấy thông tin ẩn danh thú cưng với SVG vector avatar cao cấp
                    const maskInfo = getMaskedStudentLabel(slot, studentId, studentName);
                    const otherColor = getSlotStudentPastelColor(slot);

                    return (
                      <div
                        key={slot.id}
                        style={
                          isMyBooking
                            ? {
                                backgroundColor: myPastelColor.lightHex,
                                borderColor: myPastelColor.borderHex,
                                borderBottomColor: myPastelColor.hex,
                              }
                            : undefined
                        }
                        className={`p-3.5 sm:p-4 rounded-xl sm:rounded-[22px] border-2 transition-all duration-300 flex flex-col justify-between gap-2.5 sm:gap-3.5 relative ${
                          isMyBooking
                            ? 'border-b-[5px] shadow-sm hover:-translate-y-0.5 ring-1 ring-black/5'
                            : isAvailable
                            ? 'bg-white border-emerald-200 border-b-[4px] sm:border-b-[5px] border-b-emerald-300/90 hover:border-emerald-300 hover:border-b-emerald-400 hover:-translate-y-0.5 shadow-xs'
                            : 'bg-slate-50/90 border-slate-200 border-b-[3px] sm:border-b-[4px] border-b-slate-300/80 opacity-95'
                        }`}
                      >
                        <div>
                          {/* Giờ học & Huy hiệu trạng thái */}
                          <div className="flex items-center justify-between gap-2 mb-2 sm:mb-2.5">
                            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black text-slate-800 bg-white/90 px-2.5 py-1 rounded-lg sm:rounded-xl border border-slate-200/80 shadow-2xs">
                              <Clock3 className="w-3.5 h-3.5 text-slate-500" />
                              <span>
                                {slot.startTime} - {slot.endTime}
                              </span>
                            </div>

                            {/* Huy hiệu trạng thái tinh gọn */}
                            {isMyBooking && (
                              <span
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider text-white shadow-2xs"
                                style={{ backgroundColor: myPastelColor.hex }}
                              >
                                <Check className="w-3 h-3 stroke-[3]" /> Của bạn
                              </span>
                            )}

                            {isAvailable && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-300">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                <span>Trống</span>
                              </span>
                            )}

                            {isBookedByOther && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
                                <Lock className="w-3 h-3 text-slate-400" /> Đã đặt
                              </span>
                            )}
                          </div>

                          {/* Thẻ ẩn danh học viên đồng bộ MÀU GOOGLE CALENDAR & AVATAR THÚ CƯNG */}
                          {isBookedByOther && (
                            <div
                              className="p-2 sm:p-2.5 rounded-xl border mb-2 flex items-center justify-between gap-2 shadow-2xs"
                              style={{
                                backgroundColor: otherColor.lightHex,
                                borderColor: otherColor.borderHex,
                              }}
                              title={`Khung giờ này đã được đăng ký bởi ${maskInfo.animal.title}`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <CuteAnimalAvatar animal={maskInfo.animal} size="sm" />
                                <div className="min-w-0">
                                  <div className="text-[9px] uppercase font-bold text-slate-500 leading-tight">
                                    Học viên giữ chỗ
                                  </div>
                                  <div
                                    className="text-xs font-black truncate"
                                    style={{ color: otherColor.hex }}
                                  >
                                    {maskInfo.animal.title}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0 px-2 py-0.5 rounded-md bg-white/90 border border-slate-200 shadow-2xs">
                                <span
                                  className="w-2.5 h-2.5 rounded-full ring-1 ring-white"
                                  style={{ backgroundColor: otherColor.hex }}
                                />
                                <span className="text-[10px] font-bold text-slate-600">G-Cal</span>
                              </div>
                            </div>
                          )}

                          {/* Nếu là lịch của chính học viên hiện tại */}
                          {isMyBooking && (
                            <div
                              className="p-2.5 sm:p-3 rounded-xl border mb-2 flex items-center justify-between gap-2 shadow-2xs bg-white/90"
                              style={{ borderColor: myPastelColor.borderHex }}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg text-white shadow-2xs flex items-center justify-center shrink-0"
                                  style={{ backgroundColor: myPastelColor.hex }}
                                >
                                  <Star className="w-4 h-4 fill-white text-white" />
                                </div>
                                <div className="min-w-0">
                                  <div
                                    className="text-[9px] uppercase font-black tracking-wider leading-tight"
                                    style={{ color: myPastelColor.hex }}
                                  >
                                    Lịch của bạn • Google Calendar
                                  </div>
                                  <div className="text-xs font-black text-slate-900 truncate">
                                    {studentName} (Chính bạn)
                                  </div>
                                </div>
                              </div>
                              <span
                                className="w-3 h-3 rounded-full shrink-0 ring-2 ring-white shadow-2xs"
                                style={{ backgroundColor: myPastelColor.hex }}
                              />
                            </div>
                          )}

                          {/* Ghi chú slot nếu có */}
                          {slot.notes && (
                            <div className="flex items-start gap-1.5 text-xs text-slate-600 bg-slate-50/80 p-2 rounded-xl border border-slate-100 mb-2 font-medium">
                              <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                              <span className="line-clamp-2 italic">{slot.notes}</span>
                            </div>
                          )}
                        </div>

                        {/* NÚT THAO TÁC RÕ RÀNG VÀ TRẺ TRUNG */}
                        <div>
                          {/* 1. Slot trống (Trạng thái available) -> Đặt */}
                          {isAvailable && (
                            activeWeekStatus.isOpen ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleBook(slot)}
                                className="w-full py-2 sm:py-2.5 px-3 sm:px-4 rounded-xl text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 active:translate-y-0.5 transition-all shadow-xs border-2 border-emerald-500 border-b-4 border-b-emerald-800 flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <>
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                    <span>Đang đặt...</span>
                                  </>
                                ) : (
                                  <>
                                    <Sparkles className="w-4 h-4 text-emerald-200" />
                                    <span>Chọn ca này</span>
                                  </>
                                )}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  soundEffects.playClick();
                                  setErrorMessage(
                                    activeWeekStatus.message ||
                                      `Cổng đăng ký sẽ chính thức mở vào lúc 20:00 tối Thứ 7 để đăng ký cho ${activeTargetWeek.label}. Bạn hãy quay lại vào đúng 20:00 nhé!`
                                  );
                                }}
                                className="w-full py-2.5 px-4 rounded-xl text-xs font-black text-indigo-900 bg-indigo-50 hover:bg-indigo-100 active:translate-y-0.5 transition-all border-2 border-indigo-200 border-b-4 border-b-indigo-400 flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                                title="Chế độ xem trước - Cổng đăng ký sẽ mở vào lúc 20:00 Thứ 7"
                              >
                                <Lock className="w-3.5 h-3.5 text-indigo-600" />
                                <span>Mở đăng ký 20:00 T7 (Xem trước)</span>
                              </button>
                            )
                          )}

                          {/* 2. Slot do chính học viên hiện tại đặt -> Nút Hủy ca */}
                          {isMyBooking && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                soundEffects.playClick();
                                setConfirmCancelSlot(slot);
                              }}
                              className="w-full py-2 sm:py-2.5 px-3 sm:px-4 rounded-xl text-xs font-black text-rose-700 bg-rose-50 hover:bg-rose-100 active:translate-y-0.5 transition-all border-2 border-rose-200 border-b-4 border-b-rose-300 flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer disabled:opacity-50"
                            >
                              {isBusy ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <X className="w-4 h-4 stroke-[2.5]" />
                              )}
                              <span>Hủy ca này</span>
                            </button>
                          )}

                          {/* 3. Slot bị người khác đặt -> Hiển thị avatar & mã màu Google Calendar */}
                          {isBookedByOther && (
                            <button
                              type="button"
                              disabled
                              className="w-full py-2 px-3 rounded-xl text-xs font-bold text-slate-600 bg-slate-100/90 border border-slate-200/80 cursor-not-allowed text-center truncate select-none flex items-center justify-center gap-2"
                              title={`Đã được đăng ký bởi ${maskInfo.animal.title}`}
                            >
                              <CuteAnimalSvgIcon type={maskInfo.animal.iconType} className="w-4 h-4 shrink-0" />
                              <span className="text-slate-500 font-medium">Đã đăng ký:</span>
                              <span className="text-slate-800 font-bold truncate">{maskInfo.animal.name}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Xác nhận Hủy Đăng Ký Thân Thiện */}
      <AnimatePresence>
        {confirmCancelSlot && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.15 }}
              className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-100"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-xs">
                <AlertCircle className="w-6 h-6" />
              </div>

              <div className="text-center space-y-1.5">
                <h4 className="text-lg font-black text-slate-900">Xác Nhận Hủy Đăng Ký</h4>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Bạn có chắc chắn muốn hủy đăng ký ca học{' '}
                  <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md">
                    {confirmCancelSlot.startTime} - {confirmCancelSlot.endTime}
                  </span>{' '}
                  ngày{' '}
                  <span className="font-bold text-slate-900">
                    {formatVietnameseDate(confirmCancelSlot.date)}
                  </span>
                  ?
                </p>
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-left text-[11px] font-bold text-amber-900 leading-relaxed mt-2">
                  💡 Sau khi hủy, khung giờ sẽ mở lại ngay để các bạn học viên khác có thể đăng ký.
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmCancelSlot(null)}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  Giữ Lại Ca Này
                </button>
                <button
                  type="button"
                  disabled={actionSlotId === confirmCancelSlot.id}
                  onClick={handleConfirmCancel}
                  className="flex-1 py-2.5 rounded-xl text-xs font-black text-white bg-rose-600 hover:bg-rose-700 transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-rose-600/20 disabled:opacity-50 cursor-pointer"
                >
                  {actionSlotId === confirmCancelSlot.id ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <X className="w-3.5 h-3.5" />
                  )}
                  <span>Xác Nhận Hủy</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Helper so khớp tên học viên an toàn
function slotStudentMatches(slot: TimeSlot, targetName?: string, targetId?: string): boolean {
  return isSlotOwnedByStudent(slot, targetId || null, targetName || null);
}

export default StudentBooking;
