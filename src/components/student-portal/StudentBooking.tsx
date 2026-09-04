import React, { useState, useEffect, useMemo } from 'react';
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
  bookSlot,
  cancelSlotBooking,
  formatVietnameseDate,
  cleanupPastClosedSlots,
} from '../../services/bookingService';
import {
  getStudentBookingWindow,
  WeekInfo,
  pad2,
} from '../../utils/bookingScheduleUtils';
import { soundEffects } from '../../utils/soundEffects';
import {
  getMaskedStudentLabel,
  CuteAnimalAvatar,
  CuteAnimalSvgIcon,
} from '../../utils/cuteAnimalMask';

interface StudentBookingProps {
  tutorId: string;
  studentId: string;
  studentName: string;
  onClose?: () => void;
}

export const StudentBooking: React.FC<StudentBookingProps> = ({
  tutorId,
  studentId,
  studentName,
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

  // Chu kỳ tuần 2026 & Đếm ngược mở đăng ký Thứ 7 (20:00) - Chốt Thứ 7 (19:30)
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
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

  // Tự động dọn dẹp các ca học thuộc tuần cũ đã chốt theo yêu cầu
  useEffect(() => {
    if (tutorId && bookingWindow.targetWeek.startDateStr) {
      cleanupPastClosedSlots(tutorId, bookingWindow.targetWeek.startDateStr).catch((e) => {
        console.warn('[StudentBooking] Auto cleanup notice:', e);
      });
    }
  }, [tutorId, bookingWindow.targetWeek.startDateStr]);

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

  // Lọc danh sách slots theo tuần đăng ký mục tiêu của năm 2026
  // QUY TẮC BẮT BUỘC:
  // - Nếu chưa tới 20:00 Thứ 7: Học viên CHỈ được xem và đăng ký ca học của tuần hiện tại (bookingWindow.targetWeek: từ startDateStr đến endDateStr).
  //   Tuyệt đối KHÔNG hiển thị ca học của tuần kế tiếp (slot.date > endDateStr) trước 20:00 Thứ 7!
  // - Nếu đang trong khoảng 19:30 - 20:00 Thứ 7 (transition): Cổng chốt lịch cũ và chưa mở tuần mới -> bookingWindow.isOpen = false, không hiển thị ca để đăng ký.
  // - Khi đúng 20:00 Thứ 7: bookingWindow.targetWeek chuyển sang tuần tiếp theo, lúc này mới chính thức mở và hiển thị các ca của tuần tiếp theo.
  const targetWeekSlots = useMemo(() => {
    // Nếu cổng đang đóng / trong giai đoạn chuyển giao chốt lịch (19:30 - 20:00 Thứ 7)
    if (!bookingWindow.isOpen) {
      return [];
    }

    return slots.filter((slot) => {
      // Chỉ hiển thị ca học CHÍNH XÁC trong tuần mục tiêu đang mở:
      return (
        slot.date >= bookingWindow.targetWeek.startDateStr &&
        slot.date <= bookingWindow.targetWeek.endDateStr
      );
    });
  }, [
    slots,
    bookingWindow.isOpen,
    bookingWindow.targetWeek.startDateStr,
    bookingWindow.targetWeek.endDateStr,
  ]);

  // Thống kê cá nhân trong tuần mục tiêu
  const stats = useMemo(() => {
    const total = targetWeekSlots.length;
    const mySlots = targetWeekSlots.filter(
      (s) =>
        s.status === 'booked' &&
        (s.bookedBy === studentId ||
          (Boolean(s.studentName) &&
            Boolean(studentName) &&
            s.studentName?.trim().toLowerCase() === studentName.trim().toLowerCase()))
    );
    const available = targetWeekSlots.filter((s) => s.status === 'available');
    return {
      total,
      myCount: mySlots.length,
      availableCount: available.length,
    };
  }, [targetWeekSlots, studentId, studentName]);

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
        const matchesMe =
          slot.bookedBy === studentId ||
          (Boolean(slot.studentName) &&
            Boolean(studentName) &&
            slot.studentName?.trim().toLowerCase() === studentName.trim().toLowerCase());
        if (!matchesMe) return false;
      }

      // Lọc theo buổi trong ngày
      if (timeOfDayFilter !== 'all') {
        const slotTimeOfDay = getTimeOfDay(slot.startTime);
        if (slotTimeOfDay !== timeOfDayFilter) return false;
      }

      return true;
    });
  }, [targetWeekSlots, selectedDate, filterMode, timeOfDayFilter, studentId, studentName]);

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

    // Kiểm tra tính hợp lệ của thời gian mở đăng ký
    if (!bookingWindow.isOpen) {
      soundEffects.playWrong();
      setErrorMessage(
        'Cổng đăng ký đang tạm đóng để chốt và tổng hợp lịch. Lịch tuần tiếp theo sẽ chính thức mở vào lúc 20:00 Thứ 7!'
      );
      return;
    }

    // Kiểm tra ca học có đúng trong tuần mục tiêu đang mở hay không
    if (
      slot.date < bookingWindow.targetWeek.startDateStr ||
      slot.date > bookingWindow.targetWeek.endDateStr
    ) {
      soundEffects.playWrong();
      setErrorMessage(
        `Ca học ngày ${formatVietnameseDate(slot.date)} chưa tới thời gian đăng ký. Lịch tuần này chỉ mở đăng ký từ 20:00 Thứ 7!`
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

      const res = await cancelSlotBooking(confirmCancelSlot.id, studentId || studentName, false);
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
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold uppercase tracking-wider mb-1 backdrop-blur-xs">
              <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
              <span>Đăng Ký Lịch Học Linh Hoạt</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              Chọn Khung Giờ Học Dành Cho Bạn
            </h2>
            <p className="text-emerald-100 text-xs sm:text-sm max-w-xl leading-relaxed">
              Chào <span className="font-bold text-white underline decoration-emerald-300 decoration-2">{studentName}</span>! Bạn có thể chọn bất kỳ ca học màu xanh lá nào bên dưới. Hệ thống sẽ tự động xác nhận và cập nhật lịch cho bạn ngay tức thì.
            </p>
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="self-start sm:self-center p-2.5 rounded-2xl bg-white/20 hover:bg-white/30 text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Thanh thống kê nhanh */}
        <div className="mt-6 pt-4 border-t border-white/20 grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="bg-white/10 rounded-2xl p-3.5 backdrop-blur-xs border border-white/10 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/30 flex items-center justify-center shrink-0 text-emerald-200">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-emerald-200 uppercase tracking-wide">Khung giờ trống</div>
              <div className="text-2xl font-black text-white">{stats.availableCount} ca</div>
            </div>
          </div>

          <div className="bg-white/10 rounded-2xl p-3.5 backdrop-blur-xs border border-white/10 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/30 flex items-center justify-center shrink-0 text-indigo-200">
              <BookmarkCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-indigo-200 uppercase tracking-wide">Ca bạn đã đặt</div>
              <div className="text-2xl font-black text-white">{stats.myCount} ca</div>
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 bg-white/10 rounded-2xl p-3.5 backdrop-blur-xs border border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0 text-white">
              <ShieldCheck className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-emerald-200 uppercase tracking-wide">Quyền riêng tư</div>
              <div className="text-xs font-black text-white">Ẩn danh thú cưng thông minh</div>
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
            className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-emerald-900 flex items-center justify-between gap-3 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Check className="w-5 h-5" />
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
            className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-900 flex items-center justify-between gap-3 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <AlertCircle className="w-5 h-5" />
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
        className={`p-5 sm:p-6 rounded-[28px] border-2 shadow-sm transition-all relative overflow-hidden ${
          bookingWindow.isOpen
            ? 'bg-gradient-to-br from-emerald-50/80 via-teal-50/50 to-emerald-100/40 border-emerald-300 border-b-[6px] border-b-emerald-400'
            : bookingWindow.status === 'transition'
            ? 'bg-gradient-to-br from-amber-50/80 via-orange-50/50 to-amber-100/40 border-amber-300 border-b-[6px] border-b-amber-400'
            : 'bg-gradient-to-br from-indigo-50/80 via-sky-50/50 to-indigo-100/40 border-indigo-300 border-b-[6px] border-b-indigo-400'
        }`}
      >
        {bookingWindow.isSimulated && (
          <div className="mb-3 px-3 py-1.5 rounded-xl bg-purple-100 border border-purple-300 text-purple-900 text-xs font-bold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-purple-600 animate-ping" />
            <span>🧪 Đang trong chế độ Giả Lập Thời Gian Thử Nghiệm của Giáo viên</span>
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                  bookingWindow.isOpen
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : bookingWindow.status === 'transition'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'bg-indigo-600 text-white shadow-xs'
                }`}
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
                </span>
                <span>{bookingWindow.statusBadge}</span>
              </span>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-slate-200 text-slate-700 text-xs font-bold shadow-xs">
                <CalendarRange className="w-3.5 h-3.5 text-slate-500" />
                <span>{bookingWindow.targetWeek.label}</span>
              </span>

              {bookingConfig.mode !== 'auto' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-black">
                  Điều khiển thủ công
                </span>
              )}
            </div>

            <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <CalendarCheck className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>Lịch Học Tuần {bookingWindow.targetWeek.weekNumber} (Năm 2026)</span>
            </h3>

            <p className="text-xs sm:text-sm text-slate-600 font-medium max-w-xl leading-relaxed">
              {bookingWindow.message}
            </p>

            {bookingConfig.announcement && (
              <div className="p-3 bg-white/80 rounded-2xl border border-amber-200/80 text-xs font-bold text-amber-900 flex items-start gap-2 shadow-xs">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[11px] font-black uppercase text-amber-800 block">Lời nhắn từ Giáo viên:</span>
                  <span>{bookingConfig.announcement}</span>
                </div>
              </div>
            )}
          </div>

          {/* Đồng hồ đếm ngược sinh động */}
          <div className="bg-white/95 backdrop-blur-xs rounded-2xl p-4 border border-slate-200/90 shadow-xs flex flex-col items-center justify-center min-w-[210px] shrink-0 text-center">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-1">
              <Timer className="w-3.5 h-3.5 text-emerald-600" />
              <span>{bookingWindow.isOpen ? 'Tự động chốt sau:' : 'Cổng mở sau:'}</span>
            </span>
            <div className="font-mono text-xl sm:text-2xl font-black tracking-tight text-slate-900">
              {bookingWindow.formattedCountdown}
            </div>
            <span className="text-[10px] text-slate-400 font-semibold mt-0.5">
              {bookingWindow.isOpen ? 'Chốt & Reset 19:30 Thứ 7' : 'Mở 20:00 Thứ 7'}
            </span>
          </div>
        </div>
      </div>

      {/* Bảng Hướng Dẫn & Chú Giải Màu Sắc Dễ Tiếp Cận */}
      <div className="bg-white/90 backdrop-blur-xs rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-2 font-bold text-slate-800">
          <Info className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Chú giải trạng thái:</span>
        </div>
        <div className="flex items-center flex-wrap gap-3 sm:gap-5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200"></span>
            <span className="font-bold text-slate-800">Khung giờ trống</span>
            <span className="text-slate-400 font-normal">(Bấm để đăng ký)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 ring-2 ring-indigo-200"></span>
            <span className="font-bold text-slate-800">Lịch của bạn</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400 ring-2 ring-slate-200"></span>
            <span className="font-bold text-slate-800">Đã giữ chỗ</span>
            <span className="text-slate-400 font-normal">(Ẩn danh thú cưng)</span>
          </div>
        </div>
      </div>

      {/* Thanh Bộ Lọc & Lựa chọn Ngày Trực Quan */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
        {/* Hàng 1: Bộ lọc chính + Chế độ xem Google Calendar + Buổi trong ngày */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Tabs chính */}
          <div className="flex items-center bg-slate-100/90 p-1.5 rounded-2xl gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setFilterMode('all');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              <span>Tất cả các ca ({targetWeekSlots.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setFilterMode('available');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                filterMode === 'available'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
              <span>Chỉ ca còn trống ({stats.availableCount})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setFilterMode('my_slots');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                filterMode === 'my_slots'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
              <span>Lịch của bạn ({stats.myCount})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Chế độ xem: Từng Ngày hoặc Bảng Tuần 7 Cột */}
            <div className="flex items-center bg-teal-50/90 p-1 rounded-2xl border border-teal-200">
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setCalendarViewMode('day-grouped');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                  calendarViewMode === 'day-grouped'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-teal-800 hover:bg-teal-100/70'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>Xem Từng Ngày</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setCalendarViewMode('week-board');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                  calendarViewMode === 'week-board'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-teal-800 hover:bg-teal-100/70'
                }`}
              >
                <Columns className="w-3.5 h-3.5" />
                <span>Bảng Lịch Tuần (T2-CN)</span>
              </button>
            </div>

            {/* Lọc buổi trong ngày */}
            <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-2xl border border-slate-200/60">
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setTimeOfDayFilter('all');
                }}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  timeOfDayFilter === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Mọi buổi</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setTimeOfDayFilter('morning');
                }}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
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
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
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
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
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
            <div className="flex items-center gap-2 overflow-x-auto pb-2 pt-1 scrollbar-none">
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setSelectedDate('all');
                }}
                className={`px-4 py-2.5 rounded-2xl text-xs font-bold shrink-0 border transition-all flex items-center gap-2 cursor-pointer ${
                  selectedDate === 'all'
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <CalendarDays className="w-4 h-4 text-slate-400" />
                <span>Mọi ngày trong tuần ({uniqueDates.length} ngày)</span>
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
      ) : !bookingWindow.isOpen ? (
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
                : 'Cổng Đang Tạm Khóa Để Chốt & Reset Lịch'}
            </h3>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
              {bookingWindow.message}
            </p>
          </div>
          {bookingWindow.status === 'transition' && bookingWindow.secondsRemaining > 0 && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-100 text-amber-900 border border-amber-300 text-xs font-black shadow-xs">
              <Timer className="w-4 h-4 text-amber-700 animate-spin" />
              <span>
                Chính thức mở sau:{' '}
                <span className="font-mono text-sm font-black">
                  {bookingWindow.formattedCountdown}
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
          <h3 className="text-base font-bold text-slate-800">Không tìm thấy khung giờ nào phù hợp</h3>
          <p className="text-slate-500 text-xs sm:text-sm max-w-md mx-auto leading-relaxed">
            {filterMode === 'my_slots'
              ? 'Bạn chưa đăng ký ca học nào trong tuần này. Hãy chuyển sang mục "Chỉ ca còn trống" để chọn khung giờ phù hợp nhé!'
              : 'Hiện chưa có ca học nào theo bộ lọc này. Bạn hãy thử chọn ngày khác hoặc xem tất cả các ca nhé!'}
          </p>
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
                {bookingWindow.targetWeek.label}
              </span>
            </div>
            <span className="text-xs font-medium text-slate-400 italic">
              Các ngày sẽ tự động xuống hàng linh hoạt theo kích thước màn hình
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 min-[1850px]:grid-cols-7 gap-4 items-start">
            {bookingWindow.targetWeek.days.map((day) => {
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
                        const isMyBooking =
                          slot.status === 'booked' &&
                          (slot.bookedBy === studentId ||
                            Boolean(slotStudentMatches(slot, studentName)));
                        const isBookedByOther = slot.status === 'booked' && !isMyBooking;
                        const isBusy = actionSlotId === slot.id;
                        const maskInfo = getMaskedStudentLabel(slot, studentId, studentName);

                        return (
                          <div
                            key={slot.id}
                            className={`p-3 rounded-xl border-2 transition-all flex flex-col justify-between gap-2.5 ${
                              isMyBooking
                                ? 'bg-gradient-to-br from-indigo-50/90 to-white border-indigo-300 border-b-[4px] border-b-indigo-400 shadow-xs'
                                : isAvailable
                                ? 'bg-white border-emerald-200 border-b-[4px] border-b-emerald-300 hover:border-emerald-300 shadow-xs'
                                : 'bg-slate-50 border-slate-200 border-b-[3px] border-b-slate-300 opacity-90'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5 flex-wrap">
                              <span
                                className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wide whitespace-nowrap ${
                                  isMyBooking
                                    ? 'bg-indigo-600 text-white'
                                    : isAvailable
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-slate-200 text-slate-700'
                                }`}
                              >
                                {isMyBooking ? 'Lịch Bạn' : isAvailable ? 'Trống' : 'Đã Giữ'}
                              </span>

                              <span className="text-xs font-black text-slate-800 flex items-center gap-1 whitespace-nowrap">
                                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>{slot.startTime} - {slot.endTime}</span>
                              </span>
                            </div>

                            {/* ẨN DANH THÚ CƯNG NẾU ĐÃ GIỮ CHỖ */}
                            {isBookedByOther && (
                              <div
                                className={`p-2 rounded-lg border flex items-center gap-2 ${maskInfo.animal.badgeBg} ${maskInfo.animal.badgeBorder}`}
                                title={`Đã được đăng ký bởi ${maskInfo.animal.title}`}
                              >
                                <CuteAnimalAvatar animal={maskInfo.animal} size="sm" />
                                <span className={`text-xs font-black truncate ${maskInfo.animal.badgeText}`}>
                                  {maskInfo.animal.name}
                                </span>
                              </div>
                            )}

                            {/* Button Hành Động Đặt / Hủy */}
                            <div>
                              {isAvailable && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleBook(slot)}
                                  className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer active:scale-95 disabled:opacity-50"
                                >
                                  {isBusy ? (
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Sparkles className="w-3.5 h-3.5" />
                                  )}
                                  <span>Đặt Ca Này</span>
                                </button>
                              )}

                              {isMyBooking && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmCancelSlot(slot)}
                                  className="w-full py-1.5 px-3 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Hủy Đặt</span>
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
              (s) =>
                s.status === 'booked' &&
                (s.bookedBy === studentId ||
                  (Boolean(slotStudentMatches(s, studentName))))
            ).length;

            return (
              <div
                key={dateStr}
                className={`rounded-[28px] border-2 transition-all p-5 sm:p-6 space-y-4 ${
                  isToday
                    ? 'bg-gradient-to-br from-teal-50/60 via-white to-slate-50/40 border-teal-300 border-b-[6px] border-b-teal-400 shadow-sm ring-2 ring-teal-200/50'
                    : isWeekend
                    ? 'bg-gradient-to-br from-amber-50/40 via-white to-slate-50/30 border-amber-200 border-b-[6px] border-b-amber-300 shadow-xs'
                    : 'bg-white border-slate-200 border-b-[6px] border-b-slate-300 shadow-xs'
                }`}
              >
                {/* Tiêu đề Ngày Chuẩn Google Calendar Rõ Ràng & Bắt Mắt */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3.5 gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center font-black shadow-xs border-2 ${
                        isToday
                          ? 'bg-teal-700 text-white border-teal-800'
                          : isWeekend
                          ? 'bg-amber-500 text-white border-amber-600'
                          : 'bg-indigo-600 text-white border-indigo-700'
                      }`}
                    >
                      <span className="text-[10px] uppercase font-bold tracking-wider leading-none">
                        {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][dayIndex]}
                      </span>
                      <span className="text-base font-black leading-tight">
                        {pad2(d)}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base sm:text-lg font-black text-slate-900">
                          {formatVietnameseDate(dateStr)}
                        </h3>
                        {isToday && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-teal-100 text-teal-800 border border-teal-300">
                            HÔM NAY
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            isWeekend
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}
                        >
                          {isWeekend ? 'Cuối tuần' : 'Ngày thường'}
                        </span>
                      </div>

                      <p className="text-xs text-slate-500 font-medium mt-0.5">
                        Tổng cộng {daySlots.length} ca học trong ngày
                      </p>
                    </div>
                  </div>

                  {/* Badge số lượng ca trống / ca của bạn */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {freeSlotsCount > 0 ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        <span>{freeSlotsCount} ca còn trống</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-500">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                        <span>Đã kín ca trống</span>
                      </span>
                    )}

                    {mySlotsCount > 0 && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        <Star className="w-3 h-3 fill-indigo-500 text-indigo-500" />
                        <span>Bạn đã đặt {mySlotsCount} ca</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Lưới Slots trong ngày */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {daySlots.map((slot) => {
                    const isAvailable = slot.status === 'available';
                    const isMyBooking =
                      slot.status === 'booked' &&
                      (slot.bookedBy === studentId ||
                        Boolean(slotStudentMatches(slot, studentName)));
                    const isBookedByOther = slot.status === 'booked' && !isMyBooking;
                    const isBusy = actionSlotId === slot.id;

                    // Lấy thông tin ẩn danh thú cưng với SVG vector avatar cao cấp
                    const maskInfo = getMaskedStudentLabel(slot, studentId, studentName);

                    return (
                      <div
                        key={slot.id}
                        className={`p-4.5 rounded-[22px] border-2 transition-all duration-300 flex flex-col justify-between gap-3 relative ${
                          isMyBooking
                            ? 'bg-gradient-to-br from-indigo-50/90 via-white to-purple-50/50 border-indigo-300 border-b-[6px] border-b-indigo-400 shadow-xs hover:-translate-y-0.5'
                            : isAvailable
                            ? 'bg-white border-emerald-200 border-b-[6px] border-b-emerald-300/80 hover:border-emerald-300 hover:border-b-emerald-400 hover:-translate-y-0.5 shadow-xs'
                            : 'bg-slate-50/90 border-slate-200 border-b-[4px] border-b-slate-300/80 opacity-90'
                        }`}
                      >
                        <div>
                          {/* Giờ học & Huy hiệu trạng thái */}
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black text-slate-800 bg-slate-100/90 px-2.5 py-1 rounded-xl border border-slate-200/60 shadow-2xs">
                              <Clock3 className="w-3.5 h-3.5 text-slate-500" />
                              <span>
                                {slot.startTime} - {slot.endTime}
                              </span>
                            </div>

                            {/* Huy hiệu trạng thái tinh gọn */}
                            {isMyBooking && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-600 text-white shadow-xs">
                                <Check className="w-3 h-3 stroke-[3]" /> Lịch Của Bạn
                              </span>
                            )}

                            {isAvailable && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-300">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                <span>Còn Trống</span>
                              </span>
                            )}

                            {isBookedByOther && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
                                <Lock className="w-3 h-3 text-slate-400" /> Đã Giữ Chỗ
                              </span>
                            )}
                          </div>

                          {/* Thẻ ẩn danh học viên bằng AVATAR VECTOR THÚ CƯNG DỄ THƯƠNG */}
                          {isBookedByOther && (
                            <div
                              className={`p-2.5 rounded-xl border mb-2 flex items-center gap-2.5 ${maskInfo.animal.badgeBg} ${maskInfo.animal.badgeBorder}`}
                              title={`Khung giờ này đã được đăng ký bởi ${maskInfo.animal.title}`}
                            >
                              <CuteAnimalAvatar animal={maskInfo.animal} size="sm" />
                              <div className="min-w-0">
                                <div className="text-[10px] uppercase font-bold text-slate-400 leading-tight">
                                  Học viên giữ chỗ
                                </div>
                                <div className={`text-xs font-black truncate ${maskInfo.animal.badgeText}`}>
                                  {maskInfo.animal.title}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Nếu là lịch của chính học viên hiện tại */}
                          {isMyBooking && (
                            <div className="p-2.5 rounded-xl border border-indigo-200/80 bg-indigo-50/70 mb-2 flex items-center gap-2">
                              <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white shadow-2xs flex items-center justify-center shrink-0">
                                <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-[10px] uppercase font-bold text-indigo-500 leading-tight">
                                  Học viên đã đăng ký
                                </div>
                                <div className="text-xs font-black text-indigo-900 truncate">
                                  {studentName} (Chính bạn)
                                </div>
                              </div>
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

                        {/* NÚT THAO TÁC RÕ RÀNG */}
                        <div>
                          {/* 1. Slot trống (Trạng thái available) -> Bấm vào gọi bookSlot */}
                          {isAvailable && (
                            bookingWindow.isOpen ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleBook(slot)}
                                className="w-full py-2.5 px-4 rounded-xl text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 active:translate-y-0.5 transition-all shadow-xs border-2 border-emerald-500 border-b-4 border-b-emerald-800 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <>
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                    <span>Đang giữ chỗ...</span>
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                                    <span>Đăng ký ca này</span>
                                  </>
                                )}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  soundEffects.playClick();
                                  setErrorMessage(
                                    `Cổng đăng ký sẽ chính thức mở vào đúng 20:00 tối Thứ 7 để đăng ký cho ${bookingWindow.targetWeek.label}. Hãy quay lại đúng giờ bạn nhé!`
                                  );
                                }}
                                className="w-full py-2.5 px-4 rounded-xl text-xs font-black text-amber-900 bg-amber-100 hover:bg-amber-200 active:translate-y-0.5 transition-all border-2 border-amber-300 border-b-4 border-b-amber-500 flex items-center justify-center gap-2 cursor-pointer"
                              >
                                <Clock className="w-3.5 h-3.5 text-amber-700" />
                                <span>Mở đăng ký 20:00 T7</span>
                              </button>
                            )
                          )}

                          {/* 2. Slot do chính học viên hiện tại đặt -> Nút Hủy đăng ký */}
                          {isMyBooking && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                soundEffects.playClick();
                                setConfirmCancelSlot(slot);
                              }}
                              className="w-full py-2 px-3 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 active:translate-y-0.5 transition-all border-2 border-rose-200 border-b-4 border-b-rose-300 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              {isBusy ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <X className="w-3.5 h-3.5" />
                              )}
                              <span>Hủy đăng ký (Đổi ca)</span>
                            </button>
                          )}

                          {/* 3. Slot bị người khác đặt -> Text Vector Avatar Thú cưng ẩn danh */}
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
function slotStudentMatches(slot: TimeSlot, targetName?: string): boolean {
  if (!slot.studentName || !targetName) return false;
  return slot.studentName.trim().toLowerCase() === targetName.trim().toLowerCase();
}

export default StudentBooking;
