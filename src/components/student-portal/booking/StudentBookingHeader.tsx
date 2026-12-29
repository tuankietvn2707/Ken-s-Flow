import React from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  Calendar,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Columns,
  Info,
  Layers,
  Lock,
  MoonStar,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  SunMedium,
  Sunset,
  Timer,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { TimeSlot, BookingSystemConfig } from '../../../types/booking';
import { WeekBookingStatus, WeekInfo, BookingWindowInfo } from '../../../utils/bookingScheduleUtils';
import { formatVietnameseDate } from '../../../services/bookingService';
import { soundEffects } from '../../../utils/soundEffects';
import { PastelColorConfig } from '../../StudentManagementUtils';

interface StudentBookingHeaderProps {
  studentName: string;
  onClose?: () => void;
  stats: { total: number; myCount: number; availableCount: number };
  otherWeeksMySlotsCount: number;
  allMyBookedSlotsCount: number;
  errorMessage: string | null;
  setErrorMessage: React.Dispatch<React.SetStateAction<string | null>>;
  activeWeekStatus: WeekBookingStatus;
  activeTargetWeek: WeekInfo;
  bookingWindow: BookingWindowInfo;
  bookingConfig: BookingSystemConfig;
  currentWeekInfo: WeekInfo;
  nextWeekInfo: WeekInfo;
  currentWeekStatus: WeekBookingStatus;
  nextWeekStatus: WeekBookingStatus;
  currentWeekAvailableCount: number;
  nextWeekAvailableCount: number;
  setSelectedWeekTab: React.Dispatch<React.SetStateAction<'auto' | 'current' | 'next'>>;
  isRefreshing: boolean;
  handleManualRefresh: () => void;
  myPastelColor: PastelColorConfig;
  filterMode: 'all' | 'available' | 'my_slots';
  setFilterMode: React.Dispatch<React.SetStateAction<'all' | 'available' | 'my_slots'>>;
  targetWeekSlots: TimeSlot[];
  calendarViewMode: 'day-grouped' | 'week-board';
  setCalendarViewMode: React.Dispatch<React.SetStateAction<'day-grouped' | 'week-board'>>;
  timeOfDayFilter: 'all' | 'morning' | 'afternoon' | 'evening';
  setTimeOfDayFilter: React.Dispatch<React.SetStateAction<'all' | 'morning' | 'afternoon' | 'evening'>>;
  uniqueDates: string[];
  selectedDate: string;
  setSelectedDate: React.Dispatch<React.SetStateAction<string>>;
}

export const StudentBookingHeader: React.FC<StudentBookingHeaderProps> = ({
  studentName,
  onClose,
  stats,
  otherWeeksMySlotsCount,
  allMyBookedSlotsCount,
  errorMessage,
  setErrorMessage,
  activeWeekStatus,
  activeTargetWeek,
  bookingWindow,
  bookingConfig,
  currentWeekInfo,
  nextWeekInfo,
  currentWeekStatus,
  nextWeekStatus,
  currentWeekAvailableCount,
  nextWeekAvailableCount,
  setSelectedWeekTab,
  isRefreshing,
  handleManualRefresh,
  myPastelColor,
  filterMode,
  setFilterMode,
  targetWeekSlots,
  calendarViewMode,
  setCalendarViewMode,
  timeOfDayFilter,
  setTimeOfDayFilter,
  uniqueDates,
  selectedDate,
  setSelectedDate,
}) => {
  return (
    <>
      <div className="portal-booking-header bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 rounded-2xl sm:rounded-3xl p-4 sm:p-7 text-white shadow-xl relative overflow-hidden">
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
              {otherWeeksMySlotsCount > 0 && (
                <div className="text-[10px] font-bold text-indigo-200/90 truncate">
                  (Tổng {allMyBookedSlotsCount} ca các tuần)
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

      <AnimatePresence>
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
                  <ClockIconSmall />
                )}
                <span>
                  {activeWeekStatus.isLockedPreview ? 'Lịch Xem Trước - Chưa Mở' : activeWeekStatus.statusBadge}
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

      <div className="bg-white/95 backdrop-blur-xs rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-black uppercase tracking-wider text-slate-500 mr-1 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            <span>Chọn Tuần:</span>
          </span>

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
            {!nextWeekStatus.isOpen && <Lock className="w-3 h-3 text-slate-400 group-hover:text-slate-600" />}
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
              {nextWeekStatus.isOpen ? `${nextWeekAvailableCount} ca trống` : `${nextWeekAvailableCount} ca (Mở 20:00 T7)`}
            </span>
            {nextWeekStatus.isOpen && nextWeekAvailableCount > 0 && activeTargetWeek.weekNumber !== nextWeekInfo.weekNumber && (
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
            )}
          </button>
        </div>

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

      <div className="bg-white/95 backdrop-blur-xs rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-2 font-bold text-slate-800 text-[11px] sm:text-xs shrink-0">
          <div className="w-5 h-5 rounded-md bg-emerald-100 flex items-center justify-center text-emerald-700">
            <Info className="w-3.5 h-3.5" />
          </div>
          <span>Đồng bộ màu sắc Google Calendar:</span>
        </div>

        <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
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

      <div className="bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-slate-200/80 shadow-xs space-y-3 sm:space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 sm:gap-3">
          <div className="grid grid-cols-3 sm:flex items-center bg-slate-100/90 p-1 sm:p-1.5 rounded-xl sm:rounded-2xl gap-1 w-full xl:w-auto">
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setFilterMode('all');
              }}
              className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap flex items-center justify-center gap-1 cursor-pointer ${
                filterMode === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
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
                filterMode === 'available' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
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
                filterMode === 'my_slots' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Star className="w-3 sm:w-3.5 h-3 sm:h-3.5 fill-amber-300 text-amber-300" />
              <span>Của bạn ({stats.myCount})</span>
            </button>
          </div>

          <div className="flex items-center justify-between sm:justify-start gap-2 flex-wrap">
            <div className="flex items-center bg-teal-50/90 p-1 rounded-xl sm:rounded-2xl border border-teal-200">
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setCalendarViewMode('day-grouped');
                }}
                className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-black transition-all flex items-center gap-1 cursor-pointer ${
                  calendarViewMode === 'day-grouped' ? 'bg-teal-700 text-white shadow-xs' : 'text-teal-800 hover:bg-teal-100/70'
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
                  calendarViewMode === 'week-board' ? 'bg-teal-700 text-white shadow-xs' : 'text-teal-800 hover:bg-teal-100/70'
                }`}
              >
                <Columns className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
                <span>Lịch Tuần</span>
              </button>
            </div>

            <div className="flex items-center gap-0.5 sm:gap-1 bg-slate-50 p-1 rounded-xl sm:rounded-2xl border border-slate-200/60">
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setTimeOfDayFilter('all');
                }}
                className={`px-2 sm:px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  timeOfDayFilter === 'all' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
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
                  timeOfDayFilter === 'morning' ? 'bg-amber-500 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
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
                  timeOfDayFilter === 'afternoon' ? 'bg-orange-500 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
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
                  timeOfDayFilter === 'evening' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MoonStar className="w-3 h-3 text-indigo-500" />
                <span>Tối</span>
              </button>
            </div>
          </div>
        </div>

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
    </>
  );
};

const ClockIconSmall = () => (
  <svg className="w-3 h-3 text-slate-200" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);
