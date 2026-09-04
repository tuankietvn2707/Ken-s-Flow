import React, { useState } from 'react';
import {
  Settings,
  Clock,
  Play,
  Pause,
  Lock,
  Unlock,
  CheckCircle2,
  AlertTriangle,
  Send,
  MessageSquare,
  FlaskConical,
  RotateCcw,
  Sparkles,
  Eye,
  Calendar,
  CalendarCheck,
  CalendarDays,
  Info,
  Check,
  Zap,
  Timer,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookingSystemConfig,
  BookingSystemMode,
} from '../../types/booking';
import {
  getStudentBookingWindow,
  getWeekInfoFromDate,
  getNextWeekInfo,
  formatDateToYYYYMMDD,
  pad2,
} from '../../utils/bookingScheduleUtils';
import { soundEffects } from '../../utils/soundEffects';

interface BookingControlPanelProps {
  tutorId: string;
  bookingConfig: BookingSystemConfig;
  onUpdateConfig: (configUpdate: Partial<BookingSystemConfig>) => Promise<void>;
  onOpenStudentPreview?: () => void;
}

export const BookingControlPanel: React.FC<BookingControlPanelProps> = ({
  tutorId,
  bookingConfig,
  onUpdateConfig,
  onOpenStudentPreview,
}) => {
  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const [announcementText, setAnnouncementText] = useState<string>(bookingConfig.announcement || '');
  const [isAnnouncementSaved, setIsAnnouncementSaved] = useState<boolean>(false);
  const [showTestBench, setShowTestBench] = useState<boolean>(bookingConfig.isTestMode || false);

  // Tính toán thời gian hiệu dụng và thông tin tuần hiện tại
  const now = new Date();
  const simulatedTime = bookingConfig.isTestMode && bookingConfig.simulatedDate
    ? new Date(bookingConfig.simulatedDate)
    : now;

  const currentWeek = getWeekInfoFromDate(simulatedTime);
  const nextWeek = getNextWeekInfo(currentWeek);
  const bookingWindow = getStudentBookingWindow(now, bookingConfig);

  // Datetime-local string format cho input picker: YYYY-MM-DDTHH:mm
  const formatDatetimeLocal = (d: Date): string => {
    const year = d.getFullYear();
    const month = pad2(d.getMonth() + 1);
    const day = pad2(d.getDate());
    const hours = pad2(d.getHours());
    const minutes = pad2(d.getMinutes());
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const [customDatetime, setCustomDatetime] = useState<string>(
    formatDatetimeLocal(simulatedTime)
  );

  // Xử lý chuyển đổi chế độ hệ thống (Mở, Khóa, Chốt, Tự động)
  const handleSetMode = async (mode: BookingSystemMode) => {
    soundEffects.playClick();
    try {
      setIsUpdating(true);
      await onUpdateConfig({ mode });
      soundEffects.playSuccess();
    } catch (err) {
      soundEffects.playError();
      console.error('Error changing booking mode:', err);
    } finally {
      setIsUpdating(false);
    }
  };

  // Lưu lời nhắn/thông báo
  const handleSaveAnnouncement = async () => {
    soundEffects.playClick();
    try {
      setIsUpdating(true);
      await onUpdateConfig({ announcement: announcementText.trim() });
      soundEffects.playSuccess();
      setIsAnnouncementSaved(true);
      setTimeout(() => setIsAnnouncementSaved(false), 3000);
    } catch (err) {
      soundEffects.playError();
      console.error('Error saving announcement:', err);
    } finally {
      setIsUpdating(false);
    }
  };

  // Xóa lời nhắn
  const handleClearAnnouncement = async () => {
    soundEffects.playClick();
    setAnnouncementText('');
    try {
      setIsUpdating(true);
      await onUpdateConfig({ announcement: '' });
      soundEffects.playSuccess();
    } catch (err) {
      soundEffects.playError();
    } finally {
      setIsUpdating(false);
    }
  };

  // Áp dụng kịch bản kiểm thử giả lập thời gian
  const handleApplySimulationScenario = async (
    scenarioName: string,
    simulatedDateObj: Date
  ) => {
    soundEffects.playClick();
    try {
      setIsUpdating(true);
      const isoStr = simulatedDateObj.toISOString();
      setCustomDatetime(formatDatetimeLocal(simulatedDateObj));
      await onUpdateConfig({
        isTestMode: true,
        simulatedDate: isoStr,
      });
      setShowTestBench(true);
      soundEffects.playSuccess();
    } catch (err) {
      soundEffects.playError();
      console.error('Error setting simulation scenario:', err);
    } finally {
      setIsUpdating(false);
    }
  };

  // Bật/Tắt Test Mode
  const handleToggleTestMode = async (enable: boolean) => {
    soundEffects.playClick();
    try {
      setIsUpdating(true);
      if (enable) {
        const defaultSimDate = new Date().toISOString();
        await onUpdateConfig({
          isTestMode: true,
          simulatedDate: defaultSimDate,
        });
        setShowTestBench(true);
      } else {
        await onUpdateConfig({
          isTestMode: false,
          simulatedDate: null,
        });
      }
      soundEffects.playSuccess();
    } catch (err) {
      soundEffects.playError();
    } finally {
      setIsUpdating(false);
    }
  };

  // Áp dụng ngày giờ tùy chỉnh từ datetime picker
  const handleApplyCustomDatetime = async () => {
    soundEffects.playClick();
    if (!customDatetime) return;
    try {
      setIsUpdating(true);
      const d = new Date(customDatetime);
      if (!isNaN(d.getTime())) {
        await onUpdateConfig({
          isTestMode: true,
          simulatedDate: d.toISOString(),
        });
        soundEffects.playSuccess();
      }
    } catch (err) {
      soundEffects.playError();
    } finally {
      setIsUpdating(false);
    }
  };

  // Các mốc thời gian chuẩn để tạo các kịch bản test nhanh
  // Tìm Thứ Bảy của tuần hiện tại
  const currentMonday = new Date(currentWeek.startDate);
  const saturdayThisWeek = new Date(
    currentMonday.getFullYear(),
    currentMonday.getMonth(),
    currentMonday.getDate() + 5
  );

  // Kịch bản 1: Trước 19:30 Thứ 7 (VD: Thứ Năm lúc 10:00 sáng)
  const scenario1BeforeSaturday = new Date(
    currentMonday.getFullYear(),
    currentMonday.getMonth(),
    currentMonday.getDate() + 3,
    10,
    0,
    0
  );

  // Kịch bản 2: Giai đoạn 19:30 - 20:00 Thứ 7 (VD: Thứ 7 lúc 19:45)
  const scenario2Transition = new Date(
    saturdayThisWeek.getFullYear(),
    saturdayThisWeek.getMonth(),
    saturdayThisWeek.getDate(),
    19,
    45,
    0
  );

  // Kịch bản 3: Vừa chạm mốc 20:00 Thứ 7 (VD: Thứ 7 lúc 20:01)
  const scenario3OpenedNextWeek = new Date(
    saturdayThisWeek.getFullYear(),
    saturdayThisWeek.getMonth(),
    saturdayThisWeek.getDate(),
    20,
    1,
    0
  );

  // Kịch bản 4: Tuần tiếp theo (VD: Thứ Tư tuần sau lúc 14:00)
  const scenario4NextWeekWed = new Date(
    currentMonday.getFullYear(),
    currentMonday.getMonth(),
    currentMonday.getDate() + 9,
    14,
    0,
    0
  );

  return (
    <div className="bg-white rounded-3xl border-2 border-slate-200/90 shadow-sm overflow-hidden mb-6">
      {/* HEADER BẢNG ĐIỀU KHIỂN */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base sm:text-lg font-black tracking-tight">
                Bộ Điều Khiển Cổng Đăng Ký Lịch Học
              </h3>
              {bookingConfig.isTestMode ? (
                <span className="px-2.5 py-0.5 rounded-full bg-purple-500/30 border border-purple-400/40 text-purple-200 text-[11px] font-black uppercase">
                  🧪 Chế độ Thử Nghiệm
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-[11px] font-black uppercase">
                  ⚡ Thời Gian Thực
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 font-medium mt-0.5">
              Quản lý trạng thái mở, chốt, khóa và kiểm thử chu kỳ đăng ký Thứ 7 (19:30 & 20:00)
            </p>
          </div>
        </div>

        {/* Nút Xem Thử Giao Diện Học Viên */}
        {onOpenStudentPreview && (
          <button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              onOpenStudentPreview();
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black shadow-md shadow-emerald-950/30 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
          >
            <Eye className="w-4 h-4" />
            <span>👁️ Xem Thử Giao Diện Học Viên</span>
          </button>
        )}
      </div>

      <div className="p-4 sm:p-6 space-y-6">
        {/* PHẦN 1: TRẠNG THÁI HIỆN TẠI CỦA HỆ THỐNG */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Card 1: Chế độ hoạt động */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 block">
              Chế Độ Vận Hành
            </span>
            <div className="flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  bookingConfig.mode === 'auto'
                    ? 'bg-blue-500 animate-pulse'
                    : bookingConfig.mode === 'manual_open_next' || bookingConfig.mode === 'manual_open_current'
                    ? 'bg-emerald-500'
                    : 'bg-rose-500'
                }`}
              />
              <span className="text-sm font-black text-slate-800">
                {bookingConfig.mode === 'auto'
                  ? 'Tự động theo chu kỳ Thứ 7'
                  : bookingConfig.mode === 'manual_open_next'
                  ? 'Mở Tuần Kế Tiếp (Thủ công)'
                  : bookingConfig.mode === 'manual_open_current'
                  ? 'Mở Tuần Hiện Tại (Thủ công)'
                  : bookingConfig.mode === 'manual_closed'
                  ? 'Tạm Khóa Đăng Ký'
                  : 'Đã Chốt Đăng Ký'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              {bookingConfig.mode === 'auto'
                ? 'Tự động: 19:30 T7 chốt tuần cũ ➔ 20:00 T7 mở tuần mới'
                : 'Đang ghi đè bằng thao tác điều khiển thủ công của giáo viên'}
            </p>
          </div>

          {/* Card 2: Tuần đăng ký học viên thấy */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 block">
              Tuần Học Viên Đang Thấy
            </span>
            <div className="text-sm font-black text-slate-800 flex items-center gap-1.5">
              <CalendarCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{bookingWindow.targetWeek.label}</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Trạng thái: <strong className={bookingWindow.isOpen ? 'text-emerald-700' : 'text-amber-700'}>{bookingWindow.statusBadge}</strong>
            </p>
          </div>

          {/* Card 3: Đồng hồ đếm ngược */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 block">
              Đồng Hồ Đếm Ngược Cổng
            </span>
            <div className="text-sm font-black font-mono text-slate-800 flex items-center gap-1.5">
              <Timer className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>{bookingWindow.formattedCountdown}</span>
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              {bookingWindow.message}
            </p>
          </div>
        </div>

        {/* PHẦN 2: CÁC NÚT ĐIỀU KHIỂN NHANH (QUICK MANUAL OVERRIDES) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <Settings className="w-4 h-4 text-slate-500" />
              <span>Thao Tác Điều Khiển Nhanh</span>
            </h4>
            <span className="text-xs text-slate-400 italic">
              Thay đổi có hiệu lực ngay lập tức cho tất cả học viên
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {/* Nút 1: Mở Tuần Kế Tiếp Ngay */}
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => handleSetMode('manual_open_next')}
              className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                bookingConfig.mode === 'manual_open_next'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-sm ring-2 ring-emerald-500/20'
                  : 'bg-white hover:bg-emerald-50/50 border-slate-200 hover:border-emerald-300 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Unlock className="w-4 h-4" />
                </span>
                {bookingConfig.mode === 'manual_open_next' && (
                  <Check className="w-4 h-4 text-emerald-600 font-black" />
                )}
              </div>
              <div>
                <div className="text-xs font-black">Mở Tuần Kế Tiếp Ngay</div>
                <div className="text-[10px] text-slate-500 leading-tight mt-0.5">
                  Mở sớm {nextWeek.label} cho học viên đăng ký
                </div>
              </div>
            </button>

            {/* Nút 2: Mở Tuần Hiện Tại */}
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => handleSetMode('manual_open_current')}
              className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                bookingConfig.mode === 'manual_open_current'
                  ? 'bg-teal-50 border-teal-500 text-teal-950 shadow-sm ring-2 ring-teal-500/20'
                  : 'bg-white hover:bg-teal-50/50 border-slate-200 hover:border-teal-300 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="w-7 h-7 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </span>
                {bookingConfig.mode === 'manual_open_current' && (
                  <Check className="w-4 h-4 text-teal-600 font-black" />
                )}
              </div>
              <div>
                <div className="text-xs font-black">Mở Tuần Hiện Tại</div>
                <div className="text-[10px] text-slate-500 leading-tight mt-0.5">
                  Mở đăng ký {currentWeek.label}
                </div>
              </div>
            </button>

            {/* Nút 3: Tạm Khóa Cổng */}
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => handleSetMode('manual_closed')}
              className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                bookingConfig.mode === 'manual_closed'
                  ? 'bg-rose-50 border-rose-500 text-rose-950 shadow-sm ring-2 ring-rose-500/20'
                  : 'bg-white hover:bg-rose-50/50 border-slate-200 hover:border-rose-300 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="w-7 h-7 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
                  <Lock className="w-4 h-4" />
                </span>
                {bookingConfig.mode === 'manual_closed' && (
                  <Check className="w-4 h-4 text-rose-600 font-black" />
                )}
              </div>
              <div>
                <div className="text-xs font-black">Tạm Đóng / Khóa Cổng</div>
                <div className="text-[10px] text-slate-500 leading-tight mt-0.5">
                  Tạm dừng nhận đăng ký để bảo trì lịch
                </div>
              </div>
            </button>

            {/* Nút 4: Chốt Lịch Đăng Ký */}
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => handleSetMode('manual_finalized')}
              className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                bookingConfig.mode === 'manual_finalized'
                  ? 'bg-amber-50 border-amber-500 text-amber-950 shadow-sm ring-2 ring-amber-500/20'
                  : 'bg-white hover:bg-amber-50/50 border-slate-200 hover:border-amber-300 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="w-7 h-7 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Pause className="w-4 h-4" />
                </span>
                {bookingConfig.mode === 'manual_finalized' && (
                  <Check className="w-4 h-4 text-amber-600 font-black" />
                )}
              </div>
              <div>
                <div className="text-xs font-black">Chốt Lịch Đăng Ký</div>
                <div className="text-[10px] text-slate-500 leading-tight mt-0.5">
                  Khóa nhận và tổng hợp danh sách
                </div>
              </div>
            </button>

            {/* Nút 5: Chế Độ Tự Động (Chu kỳ Thứ 7) */}
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => handleSetMode('auto')}
              className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                bookingConfig.mode === 'auto'
                  ? 'bg-indigo-50 border-indigo-500 text-indigo-950 shadow-sm ring-2 ring-indigo-500/20'
                  : 'bg-white hover:bg-indigo-50/50 border-slate-200 hover:border-indigo-300 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="w-7 h-7 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <Play className="w-4 h-4" />
                </span>
                {bookingConfig.mode === 'auto' && (
                  <Check className="w-4 h-4 text-indigo-600 font-black" />
                )}
              </div>
              <div>
                <div className="text-xs font-black">Chế Độ Tự Động 2026</div>
                <div className="text-[10px] text-slate-500 leading-tight mt-0.5">
                  19:30 T7 chốt ➔ 20:00 T7 mở tuần mới
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* PHẦN 3: LỜI NHẮN / THÔNG BÁO GỬI HỌC VIÊN */}
        <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-amber-900 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-amber-700" />
              <span>Lời Nhắn / Thông Báo Của Giáo Viên (Gửi Trực Tiếp Tới Học Viên)</span>
            </span>
            {isAnnouncementSaved && (
              <span className="text-xs font-black text-emerald-700 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> Đã lưu thông báo
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              placeholder="VD: Tuần này thầy có lịch bận Thứ 4, các em ưu tiên chọn các ca Thứ 5 và cuối tuần nhé!"
              className="flex-1 px-3.5 py-2.5 bg-white rounded-xl border border-amber-300 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isUpdating}
                onClick={handleSaveAnnouncement}
                className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Gửi Thông Báo</span>
              </button>
              {bookingConfig.announcement && (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={handleClearAnnouncement}
                  className="px-3 py-2.5 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold transition-colors cursor-pointer shrink-0"
                >
                  Xóa
                </button>
              )}
            </div>
          </div>
        </div>

        {/* PHẦN 4: PHÒNG THỬ NGHIỆM GIẢ LẬP THỜI GIAN (TEST SIMULATION BENCH) */}
        <div className="rounded-2xl border-2 border-purple-200 bg-purple-50/40 overflow-hidden">
          <div
            onClick={() => setShowTestBench(!showTestBench)}
            className="p-4 bg-purple-100/70 flex items-center justify-between cursor-pointer hover:bg-purple-100 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-purple-600 text-white flex items-center justify-center">
                <FlaskConical className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-black text-purple-950 flex items-center gap-2">
                  <span>🧪 Phòng Thử Nghiệm: Giả Lập Mở / Đóng Hệ Thống Theo Chu Kỳ 2026</span>
                  {bookingConfig.isTestMode && (
                    <span className="px-2 py-0.5 rounded-full bg-purple-600 text-white text-[10px] font-black animate-pulse">
                      ĐANG BẬT TEST
                    </span>
                  )}
                </h4>
                <p className="text-[11px] text-purple-800 font-medium">
                  Kiểm thử khả năng tự động mở/đóng lịch lúc 19:30 & 20:00 Thứ 7 hoặc bất kỳ thời điểm nào
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                className="p-1 rounded-lg text-purple-800 hover:bg-purple-200/50 transition-colors"
              >
                {showTestBench ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {showTestBench && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="p-4 sm:p-5 space-y-4 border-t border-purple-200"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-purple-200">
                  <div className="space-y-0.5">
                    <span className="text-xs font-black text-purple-950 block">
                      Thời Gian Giả Lập Hiệu Lực:
                    </span>
                    <span className="text-xs font-mono font-bold text-purple-800">
                      {simulatedTime.toLocaleString('vi-VN', {
                        weekday: 'long',
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {bookingConfig.isTestMode && (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => handleToggleTestMode(false)}
                        className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Khôi Phục Thời Gian Thực</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Các kịch bản 1-click test scenarios */}
                <div className="space-y-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-purple-900 block">
                    Bấm 1 Chạm Để Thử Nghiệm Các Mốc Thời Gian Chu Kỳ:
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {/* Scenario 1: Trước 19:30 Thứ 7 */}
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() =>
                        handleApplySimulationScenario(
                          'Trước 19:30 T7',
                          scenario1BeforeSaturday
                        )
                      }
                      className="p-3 rounded-2xl bg-white hover:bg-emerald-50 border-2 border-emerald-300 text-left transition-all cursor-pointer flex flex-col justify-between gap-1 shadow-xs hover:scale-[1.01]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                          Kịch bản 1: Trước 19:30 T7
                        </span>
                      </div>
                      <div className="text-xs font-black text-slate-800 mt-1">
                        10:00 Sáng Thứ Năm
                      </div>
                      <div className="text-[10px] text-slate-500 leading-tight">
                        • Mở {currentWeek.label}
                        <br />• Tuần {nextWeek.weekNumber} vẫn ẩn chưa mở
                      </div>
                    </button>

                    {/* Scenario 2: Chuyển giao 19:30 - 20:00 Thứ 7 */}
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() =>
                        handleApplySimulationScenario(
                          '19:45 T7 (Chuyển giao)',
                          scenario2Transition
                        )
                      }
                      className="p-3 rounded-2xl bg-white hover:bg-amber-50 border-2 border-amber-300 text-left transition-all cursor-pointer flex flex-col justify-between gap-1 shadow-xs hover:scale-[1.01]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                          Kịch bản 2: 19:30 - 20:00 T7
                        </span>
                      </div>
                      <div className="text-xs font-black text-slate-800 mt-1">
                        19:45 Tối Thứ Bảy
                      </div>
                      <div className="text-[10px] text-slate-500 leading-tight">
                        • Khóa chốt tuần cũ lúc 19:30
                        <br />• Đếm ngược 15 phút mở tuần mới
                      </div>
                    </button>

                    {/* Scenario 3: Đúng 20:00 Thứ 7 Mở Tuần Kế Tiếp */}
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() =>
                        handleApplySimulationScenario(
                          '20:01 T7 (Vừa mở)',
                          scenario3OpenedNextWeek
                        )
                      }
                      className="p-3 rounded-2xl bg-white hover:bg-indigo-50 border-2 border-indigo-300 text-left transition-all cursor-pointer flex flex-col justify-between gap-1 shadow-xs hover:scale-[1.01]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-indigo-800 bg-indigo-100 px-2 py-0.5 rounded-full">
                          Kịch bản 3: Đúng 20:00 T7
                        </span>
                      </div>
                      <div className="text-xs font-black text-slate-800 mt-1">
                        20:01 Tối Thứ Bảy
                      </div>
                      <div className="text-[10px] text-slate-500 leading-tight">
                        • Cổng tự động mở {nextWeek.label}
                        <br />• Học viên đặt lịch tuần kế tiếp
                      </div>
                    </button>

                    {/* Scenario 4: Tuần Kế Tiếp */}
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() =>
                        handleApplySimulationScenario(
                          'Thứ Tư Tuần Sau',
                          scenario4NextWeekWed
                        )
                      }
                      className="p-3 rounded-2xl bg-white hover:bg-purple-50 border-2 border-purple-300 text-left transition-all cursor-pointer flex flex-col justify-between gap-1 shadow-xs hover:scale-[1.01]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-purple-800 bg-purple-100 px-2 py-0.5 rounded-full">
                          Kịch bản 4: Tuần Sau
                        </span>
                      </div>
                      <div className="text-xs font-black text-slate-800 mt-1">
                        14:00 Thứ Tư Tuần Sau
                      </div>
                      <div className="text-[10px] text-slate-500 leading-tight">
                        • Hệ thống vận hành tuần mới
                        <br />• Lịch cũ đã được dọn sạch
                      </div>
                    </button>
                  </div>
                </div>

                {/* Chọn ngày giờ tùy chỉnh */}
                <div className="p-3.5 bg-white rounded-2xl border border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-slate-800 block">
                      Hoặc Chọn Ngày & Giờ Giả Lập Tùy Ý (Năm 2026):
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Chọn bất kỳ mốc thời gian nào để kiểm tra phản ứng của hệ thống
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="datetime-local"
                      value={customDatetime}
                      onChange={(e) => setCustomDatetime(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                    />
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={handleApplyCustomDatetime}
                      className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black transition-colors cursor-pointer shrink-0"
                    >
                      Áp Dụng
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
