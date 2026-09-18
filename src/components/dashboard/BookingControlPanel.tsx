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
  SlidersHorizontal,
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
      await onUpdateConfig({ 
        mode,
        manualTargetWeekStartDate: mode === 'manual_open_next' 
          ? nextWeek.startDateStr 
          : (mode === 'manual_open_current' ? currentWeek.startDateStr : undefined)
      });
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
      {/* HEADER BẢNG ĐIỀU KHIỂN - HIỆN ĐẠI, TRẺ TRUNG */}
      <div className="p-4 sm:p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-purple-950 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative overflow-hidden">
        {/* Glow ambient background effects */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 left-1/3 w-40 h-40 bg-purple-500/15 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center gap-3 sm:gap-4 relative z-10">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/30 shrink-0 ring-2 ring-white/20">
            <Zap className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base sm:text-xl font-black tracking-tight bg-gradient-to-r from-white via-indigo-100 to-purple-200 bg-clip-text text-transparent">
                Lựa Chọn Buổi Học
              </h3>
              {bookingConfig.isTestMode ? (
                <span className="px-2.5 py-0.5 rounded-full bg-purple-500/30 border border-purple-400/40 text-purple-200 text-[10px] sm:text-[11px] font-black uppercase tracking-wider backdrop-blur-xs flex items-center gap-1 shadow-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-ping" />
                  🧪 Thử Nghiệm
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-[10px] sm:text-[11px] font-black uppercase tracking-wider backdrop-blur-xs flex items-center gap-1 shadow-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  ⚡ Trực Tuyến
                </span>
              )}
            </div>
            <p className="hidden sm:block text-xs text-indigo-200/80 font-medium mt-0.5">
              Hệ thống mở lịch thông minh, chốt ca tự động & đồng bộ màu sắc học viên.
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
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 hover:from-emerald-400 hover:to-cyan-500 text-white text-xs font-black shadow-lg shadow-teal-900/40 hover:shadow-teal-500/30 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer w-full sm:w-auto relative z-10 border border-white/20"
          >
            <Eye className="w-4 h-4" />
            <span>Xem Thử Học Viên</span>
          </button>
        )}
      </div>

      <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
        {/* PHẦN 1: TRẠNG THÁI HIỆN TẠI CỦA HỆ THỐNG - THIẾT KẾ CARD TRẺ TRUNG */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          {/* Card 1: Chế độ hoạt động */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-50/80 via-white to-blue-50/60 border-2 border-sky-100/90 shadow-xs hover:shadow-md transition-all space-y-2 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-sky-200/20 rounded-full blur-xl pointer-events-none group-hover:scale-125 transition-transform" />
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-sky-700 block">
                Chế Độ Vận Hành
              </span>
              <span className="p-1.5 rounded-xl bg-sky-100 text-sky-700">
                <Settings className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`w-3 h-3 rounded-full shrink-0 shadow-sm ${
                  bookingConfig.mode === 'auto'
                    ? 'bg-blue-500 animate-ping'
                    : bookingConfig.mode === 'manual_open_next' || bookingConfig.mode === 'manual_open_current'
                    ? 'bg-emerald-500'
                    : 'bg-rose-500'
                }`}
              />
              <span className="text-sm font-black text-slate-800 truncate">
                {bookingConfig.mode === 'auto'
                  ? 'Tự Động (Thứ 7)'
                  : bookingConfig.mode === 'manual_open_next'
                  ? 'Mở Tuần Sau'
                  : bookingConfig.mode === 'manual_open_current'
                  ? 'Mở Tuần Này'
                  : bookingConfig.mode === 'manual_closed'
                  ? 'Tạm Khóa'
                  : 'Đã Chốt'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              {bookingConfig.mode === 'auto'
                ? '19:30 T7 chốt ➔ 20:00 T7 mở tuần mới'
                : 'Đang điều khiển thủ công theo ý giáo viên'}
            </p>
          </div>

          {/* Card 2: Tuần đăng ký học viên thấy */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/60 border-2 border-emerald-100/90 shadow-xs hover:shadow-md transition-all space-y-2 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-200/20 rounded-full blur-xl pointer-events-none group-hover:scale-125 transition-transform" />
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-emerald-700 block">
                Tuần Áp Dụng
              </span>
              <span className="p-1.5 rounded-xl bg-emerald-100 text-emerald-700">
                <CalendarCheck className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="text-sm font-black text-slate-800 flex items-center gap-1.5 truncate">
              <span className="truncate">{bookingWindow.targetWeek.label}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-500 font-medium">Trạng thái:</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                bookingWindow.isOpen 
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                  : 'bg-amber-100 text-amber-800 border border-amber-300'
              }`}>
                {bookingWindow.statusBadge}
              </span>
            </div>
          </div>

          {/* Card 3: Đồng hồ đếm ngược */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-50/80 via-white to-indigo-50/60 border-2 border-purple-100/90 shadow-xs hover:shadow-md transition-all space-y-2 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-purple-200/20 rounded-full blur-xl pointer-events-none group-hover:scale-125 transition-transform" />
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-purple-700 block">
                Đếm Ngược Thời Gian
              </span>
              <span className="p-1.5 rounded-xl bg-purple-100 text-purple-700">
                <Timer className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="text-sm sm:text-base font-black font-mono text-indigo-950 flex items-center gap-1.5">
              <span className="px-2.5 py-0.5 rounded-lg bg-indigo-100/70 border border-indigo-200 text-indigo-900 font-black">
                {bookingWindow.formattedCountdown}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium truncate">
              {bookingWindow.message}
            </p>
          </div>
        </div>

        {/* PHẦN 2: CÁC NÚT ĐIỀU KHIỂN NHANH (QUICK MANUAL OVERRIDES) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
              <span>Thao Tác Nhanh Trực Quan</span>
            </h4>
            <span className="text-[11px] font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
              Có hiệu lực thời gian thực
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {/* Nút 1: Mở Tuần Kế Tiếp Ngay */}
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => handleSetMode('manual_open_next')}
              className={`p-3 sm:p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-2 group hover:scale-[1.02] active:scale-95 ${
                bookingConfig.mode === 'manual_open_next'
                  ? 'bg-gradient-to-br from-emerald-50 to-teal-50/50 border-emerald-500 text-emerald-950 shadow-md ring-2 ring-emerald-500/20'
                  : 'bg-white hover:bg-emerald-50/40 border-slate-200 hover:border-emerald-300 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition-colors shadow-xs">
                  <Unlock className="w-4 h-4" />
                </span>
                {bookingConfig.mode === 'manual_open_next' && (
                  <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 font-black" />
                  </span>
                )}
              </div>
              <div>
                <div className="text-xs font-black">Mở Tuần Sau</div>
                <div className="text-[10px] text-slate-500 font-medium leading-tight mt-0.5">
                  Mở sớm {nextWeek.label}
                </div>
              </div>
            </button>

            {/* Nút 2: Mở Tuần Hiện Tại */}
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => handleSetMode('manual_open_current')}
              className={`p-3 sm:p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-2 group hover:scale-[1.02] active:scale-95 ${
                bookingConfig.mode === 'manual_open_current'
                  ? 'bg-gradient-to-br from-teal-50 to-cyan-50/50 border-teal-500 text-teal-950 shadow-md ring-2 ring-teal-500/20'
                  : 'bg-white hover:bg-teal-50/40 border-slate-200 hover:border-teal-300 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0 group-hover:bg-teal-600 group-hover:text-white transition-colors shadow-xs">
                  <Calendar className="w-4 h-4" />
                </span>
                {bookingConfig.mode === 'manual_open_current' && (
                  <span className="w-5 h-5 rounded-full bg-teal-500 text-white flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 font-black" />
                  </span>
                )}
              </div>
              <div>
                <div className="text-xs font-black">Mở Tuần Này</div>
                <div className="text-[10px] text-slate-500 font-medium leading-tight mt-0.5">
                  Mở {currentWeek.label}
                </div>
              </div>
            </button>

            {/* Nút 3: Tạm Khóa Cổng */}
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => handleSetMode('manual_closed')}
              className={`p-3 sm:p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-2 group hover:scale-[1.02] active:scale-95 ${
                bookingConfig.mode === 'manual_closed'
                  ? 'bg-gradient-to-br from-rose-50 to-red-50/50 border-rose-500 text-rose-950 shadow-md ring-2 ring-rose-500/20'
                  : 'bg-white hover:bg-rose-50/40 border-slate-200 hover:border-rose-300 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 group-hover:bg-rose-600 group-hover:text-white transition-colors shadow-xs">
                  <Lock className="w-4 h-4" />
                </span>
                {bookingConfig.mode === 'manual_closed' && (
                  <span className="w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 font-black" />
                  </span>
                )}
              </div>
              <div>
                <div className="text-xs font-black">Tạm Khóa Cổng</div>
                <div className="text-[10px] text-slate-500 font-medium leading-tight mt-0.5">
                  Tạm dừng nhận lịch
                </div>
              </div>
            </button>

            {/* Nút 4: Chốt Lịch Đăng Ký */}
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => handleSetMode('manual_finalized')}
              className={`p-3 sm:p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-2 group hover:scale-[1.02] active:scale-95 ${
                bookingConfig.mode === 'manual_finalized'
                  ? 'bg-gradient-to-br from-amber-50 to-orange-50/50 border-amber-500 text-amber-950 shadow-md ring-2 ring-amber-500/20'
                  : 'bg-white hover:bg-amber-50/40 border-slate-200 hover:border-amber-300 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 group-hover:bg-amber-600 group-hover:text-white transition-colors shadow-xs">
                  <Pause className="w-4 h-4" />
                </span>
                {bookingConfig.mode === 'manual_finalized' && (
                  <span className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 font-black" />
                  </span>
                )}
              </div>
              <div>
                <div className="text-xs font-black">Chốt Lịch</div>
                <div className="text-[10px] text-slate-500 font-medium leading-tight mt-0.5">
                  Khóa nhận và tổng hợp
                </div>
              </div>
            </button>

            {/* Nút 5: Chế Độ Tự Động (Chu kỳ Thứ 7) */}
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => handleSetMode('auto')}
              className={`p-3 sm:p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-2 group hover:scale-[1.02] active:scale-95 col-span-2 sm:col-span-1 ${
                bookingConfig.mode === 'auto'
                  ? 'bg-gradient-to-br from-indigo-50 to-purple-50/50 border-indigo-500 text-indigo-950 shadow-md ring-2 ring-indigo-500/20'
                  : 'bg-white hover:bg-indigo-50/40 border-slate-200 hover:border-indigo-300 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors shadow-xs">
                  <Play className="w-4 h-4" />
                </span>
                {bookingConfig.mode === 'auto' && (
                  <span className="w-5 h-5 rounded-full bg-indigo-500 text-white flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 font-black" />
                  </span>
                )}
              </div>
              <div>
                <div className="text-xs font-black">Tự Động (T7)</div>
                <div className="text-[10px] text-slate-500 font-medium leading-tight mt-0.5">
                  19:30 chốt ➔ 20:00 mở
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* PHẦN 3: LỜI NHẮN / THÔNG BÁO GỬI HỌC VIÊN */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50/90 via-orange-50/40 to-yellow-50/50 border-2 border-amber-200/90 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-amber-900 flex items-center gap-2">
              <span className="p-1 rounded-lg bg-amber-200/80 text-amber-800">
                <MessageSquare className="w-3.5 h-3.5" />
              </span>
              <span>Thông Báo Trực Quan Tới Học Viên</span>
            </span>
            {isAnnouncementSaved && (
              <span className="text-[11px] font-black text-emerald-700 flex items-center gap-1 bg-emerald-100/80 px-2 py-0.5 rounded-full border border-emerald-300">
                <Check className="w-3 h-3" /> Đã gửi tới học viên
              </span>
            )}
          </div>

          {/* Gợi ý thông báo nhanh (Quick chip tags) */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-bold text-amber-800/70">Mẫu nhanh:</span>
            {[
              'Ưu tiên chọn các ca Thứ 5 và cuối tuần nhé! 🌟',
              'Lịch tuần mới đã mở, các em vào đăng ký sớm nha! ✨',
              'Các ca tối Thứ 6 đã gần đầy, nhanh tay nhé! ⏰',
            ].map((tag, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setAnnouncementText(tag)}
                className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-white/90 hover:bg-amber-100 text-amber-900 border border-amber-200 transition-colors cursor-pointer"
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              placeholder="Nhập thông điệp gửi tới tất cả học viên trong cổng lựa chọn..."
              className="flex-1 px-3.5 py-2.5 bg-white rounded-xl border border-amber-300 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 shadow-xs"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isUpdating}
                onClick={handleSaveAnnouncement}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white text-xs font-black shadow-sm transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0 active:scale-95"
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
        <div className="rounded-xl sm:rounded-2xl border-2 border-purple-200 bg-purple-50/40 overflow-hidden">
          <div
            onClick={() => setShowTestBench(!showTestBench)}
            className="p-3 sm:p-4 bg-purple-100/70 flex items-center justify-between cursor-pointer hover:bg-purple-100 transition-colors"
          >
            <div className="flex items-center gap-2 sm:gap-2.5">
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-purple-600 text-white flex items-center justify-center shrink-0">
                <FlaskConical className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-black text-purple-950 flex items-center gap-1.5 flex-wrap">
                  <span>🧪 Thử Nghiệm Giả Lập Chu Kỳ</span>
                  {bookingConfig.isTestMode && (
                    <span className="px-1.5 py-0.5 rounded-full bg-purple-600 text-white text-[9px] font-black animate-pulse">
                      ĐANG TEST
                    </span>
                  )}
                </h4>
                <p className="hidden sm:block text-[11px] text-purple-800 font-medium">
                  Kiểm thử tự động mở/đóng lịch lúc 19:30 & 20:00 Thứ 7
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
