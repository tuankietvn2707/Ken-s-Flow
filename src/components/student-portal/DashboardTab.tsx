import React from 'react';
import { motion } from 'motion/react';
import { 
  Calendar, BookOpen, FileText, Search, ShieldCheck, DollarSign, Activity, Palette,
  CalendarCheck, CalendarRange, Clock, ArrowRight, Lock, Timer, Sparkles, Info
} from 'lucide-react';
import { SparkleIcon } from '../SparkleIcon';
import { DefaultAvatar } from '../ui/DefaultAvatar';
import { Student, ClassSession } from '../../types';
import { BookingSystemConfig, TimeSlot } from '../../types/booking';
import { BookingWindowInfo } from '../../utils/bookingScheduleUtils';
import NationalDayThemeBanner, { SharpStar, NationalDaySubStyle } from '../dashboard/NationalDayThemeBanner';

interface DashboardTabProps {
  student: Student | null;
  studentId: string;
  studentFullName: string;
  setShowWeeklyScheduleModal: (show: boolean) => void;
  getWeekStart: (date: Date) => string;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  setCurrentPage: (page: number) => void;
  setActivePortalTab: (tab: 'home' | 'booking' | 'history' | 'homework' | 'payment' | 'profile') => void;
  homeworkSessions: ClassSession[];
  formatVND: (amount: number) => string;
  isNationalDayTheme?: boolean;
  subStyle?: NationalDaySubStyle;
  onChangeSubStyle?: (style: NationalDaySubStyle) => void;
  onOpenThemeSettings?: () => void;
  bookingConfig?: BookingSystemConfig;
  bookingWindow?: BookingWindowInfo;
  studentBookedSlots?: TimeSlot[];
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  student,
  studentId,
  studentFullName,
  setShowWeeklyScheduleModal,
  getWeekStart,
  searchQuery,
  setSearchQuery,
  setCurrentPage,
  setActivePortalTab,
  homeworkSessions,
  formatVND,
  isNationalDayTheme = false,
  subStyle = 'classic-red',
  onChangeSubStyle,
  onOpenThemeSettings,
  bookingConfig,
  bookingWindow,
  studentBookedSlots = []
}) => {
  const currentWeekStart = getWeekStart(new Date());
  const computedNextWeekStart = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return getWeekStart(d);
  })();
  const targetWeekStart = bookingWindow?.targetWeek?.startDateStr || computedNextWeekStart;
  const isTargetWeekAvailable = Boolean(
    (targetWeekStart && targetWeekStart !== currentWeekStart) ||
    bookingConfig?.mode === 'manual_open_next'
  );

  // Mặc định luôn là Tuần Hiện Tại để học viên/giáo viên vào luôn nhìn thấy lịch học tuần này
  const [scheduleWeekFilter, setScheduleWeekFilter] = React.useState<'current' | 'target'>('current');

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* 0. NATIONAL DAY THEME BANNER (HỌC VIÊN) */}
      {isNationalDayTheme && (
        <div className="space-y-3">
          <NationalDayThemeBanner 
            subStyle={subStyle} 
            onChangeSubStyle={onChangeSubStyle} 
            onOpenThemeSettings={onOpenThemeSettings} 
          />

          {/* SubStyle selector bar in Dashboard for Student */}
          <div className="flex items-center justify-between bg-red-950/80 backdrop-blur-md border border-[#ffc107]/40 px-4 py-2.5 rounded-2xl shadow-md">
            <div className="flex items-center gap-2">
              <SharpStar className="w-4 h-4 text-[#ffff00] fill-[#ffff00] animate-pulse" />
              <span className="text-xs font-black text-white uppercase tracking-wider">Tùy chỉnh kiểu 2/9:</span>
            </div>
            <div className="flex items-center gap-1.5">
              {[
                { id: 'classic-red', label: 'Cổ điển' },
                { id: 'crimson-gold', label: 'Đỏ nhung' },
                { id: 'clean-white', label: 'Trắng đỏ' }
              ].map(st => (
                <button
                  key={st.id}
                  onClick={() => onChangeSubStyle && onChangeSubStyle(st.id as NationalDaySubStyle)}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-xl transition-all cursor-pointer border ${
                    subStyle === st.id 
                      ? 'bg-[#ffff00] text-[#da251d] border-[#ffc107] font-black shadow-xs' 
                      : 'bg-red-900/60 text-amber-200 border-red-700/50 hover:bg-red-800'
                  }`}
                >
                  {st.label}
                </button>
              ))}
              {onOpenThemeSettings && (
                <button
                  onClick={onOpenThemeSettings}
                  className="p-1.5 bg-[#ffff00] text-[#da251d] hover:bg-yellow-300 rounded-xl transition-all cursor-pointer border border-[#ffc107] ml-1"
                  title="Cài đặt Theme"
                >
                  <Palette className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* A. WELCOME GREETING BANNER */}
      {isNationalDayTheme ? (
        <div className="bg-gradient-to-r from-red-950 via-red-900 to-amber-950 rounded-[28px] p-6 text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row items-center gap-6 border-2 border-[#ffc107]/60 border-b-[8px] border-b-[#ffc107]/90 hover:-translate-y-1 transition-all duration-300">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#ffff00]/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-red-600/20 rounded-full blur-xl -ml-6 -mb-6 pointer-events-none" />
          
          <div className="relative shrink-0 bg-[#ffff00]/20 p-4 rounded-2xl border-2 border-[#ffc107]/60 shadow-inner text-4xl flex items-center justify-center">
            <SharpStar className="w-10 h-10 text-[#ffff00] fill-[#ffff00] animate-pulse" />
          </div>
          <div className="flex-1 text-center md:text-left space-y-2">
            <h3 className="text-xl font-black tracking-tight text-[#ffff00] drop-shadow-md">
              {`Chào mừng ${student?.name || 'học viên'} quay trở lại! 🇻🇳`}
            </h3>
            <p className="text-sm font-medium text-amber-100/90 leading-relaxed">
              Chúc mừng đại lễ Quốc Khánh 2/9! Hăng hái thi đua học tập tốt, hoàn thành bài tập xuất sắc và gặt hái nhiều kết quả rực rỡ nhé! ✨
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-gradient-to-r from-sky-200 via-sky-100 to-emerald-200 rounded-[28px] p-6 text-slate-800 shadow-[0_8px_20px_rgba(0,0,0,0.06)] relative overflow-hidden flex flex-col md:flex-row items-center gap-6 border-2 border-emerald-300/80 border-b-[8px] border-b-emerald-400 hover:-translate-y-1 transition-all duration-300">
          {/* Background elements */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/40 rounded-full blur-2xl -mr-10 -mt-10" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/40 rounded-full blur-xl -ml-6 -mb-6" />
          
          <div className="relative shrink-0 bg-white/60 p-4 rounded-2xl border-2 border-white shadow-md text-4xl">
            🎓
          </div>
          <div className="flex-1 text-center md:text-left space-y-2">
            <h3 className="text-xl font-black tracking-tight text-slate-800">
              {`Chào mừng ${student?.name || 'học viên'} quay trở lại!`}
            </h3>
            <p className="text-sm font-medium text-slate-700 leading-relaxed">
              Chúc bạn có một ngày học tập thật hiệu quả và tràn đầy năng lượng! Hãy khám phá bài tập và lịch sử học tập của bạn ở bên dưới nhé. ✨
            </p>
          </div>
        </div>
      )}

      {/* A.1 CỔNG ĐĂNG KÝ LỊCH HỌC TỰ PHỤC VỤ (REAL-TIME LIVE BOOKING STATUS BANNER) */}
      {bookingWindow && (
        <div
          className={`rounded-[28px] p-5 sm:p-6 border-2 shadow-sm transition-all relative overflow-hidden ${
            bookingWindow.isOpen
              ? isNationalDayTheme
                ? 'bg-gradient-to-br from-red-950/90 via-red-900/80 to-amber-950/90 border-2 border-[#ffc107]/70 border-b-[8px] border-b-[#ffc107] text-white shadow-xl'
                : 'bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-emerald-500/15 border-2 border-emerald-300 border-b-[8px] border-b-emerald-400 bg-white text-slate-900 shadow-md'
              : isNationalDayTheme
              ? 'bg-gradient-to-br from-red-950/70 via-red-900/60 to-slate-950/80 border-2 border-red-800/60 border-b-[8px] border-b-red-950 text-white shadow-md'
              : 'bg-gradient-to-br from-slate-50 via-slate-100/60 to-slate-100 border-2 border-slate-200 border-b-[8px] border-b-slate-300 text-slate-800'
          }`}
        >
          {/* Header & Status Indicator */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                  bookingWindow.isOpen
                    ? isNationalDayTheme
                      ? 'bg-[#ffff00] text-[#da251d] shadow-sm'
                      : 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-amber-500 text-white shadow-xs'
                }`}
              >
                {bookingWindow.isOpen ? (
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-current"></span>
                  </span>
                ) : (
                  <Lock className="w-3 h-3" />
                )}
                <span>{bookingWindow.statusBadge}</span>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                  isNationalDayTheme
                    ? 'bg-red-900/70 text-amber-200 border border-[#ffc107]/40'
                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                <CalendarRange className="w-3.5 h-3.5" />
                <span>{bookingWindow.targetWeek.label}</span>
              </span>

              {bookingConfig?.mode && bookingConfig.mode !== 'auto' && (
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                  isNationalDayTheme
                    ? 'bg-[#ffff00]/20 text-[#ffff00] border border-[#ffc107]/50'
                    : 'bg-amber-100 text-amber-900 border border-amber-300'
                }`}>
                  Điều khiển thủ công
                </span>
              )}
            </div>

            {/* Countdown Badge */}
            <div className="flex items-center gap-1.5 text-xs font-mono font-black">
              <Timer className={`w-3.5 h-3.5 ${bookingWindow.isOpen ? 'text-emerald-500' : 'text-amber-500'}`} />
              <span className="opacity-75">{bookingWindow.isOpen ? 'Chốt sau:' : 'Mở sau:'}</span>
              <span className={`px-2 py-0.5 rounded-md ${
                isNationalDayTheme 
                  ? 'bg-red-950 text-[#ffff00] border border-[#ffc107]/50' 
                  : 'bg-slate-800 text-white'
              }`}>
                {bookingWindow.formattedCountdown}
              </span>
            </div>
          </div>

          {/* Title & Description */}
          <div className="space-y-1.5 mb-4">
            <h3 className={`text-base sm:text-lg font-black tracking-tight flex items-center gap-2 ${
              isNationalDayTheme ? 'text-[#ffff00]' : 'text-slate-900'
            }`}>
              <CalendarCheck className={`w-5 h-5 ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-emerald-600'}`} />
              <span>Đăng Ký Lịch Học Tuần {bookingWindow.targetWeek.weekNumber} (Năm 2026)</span>
            </h3>
            <p className={`text-xs sm:text-sm font-medium leading-relaxed ${
              isNationalDayTheme ? 'text-amber-100/90' : 'text-slate-600'
            }`}>
              {bookingWindow.message}
            </p>
          </div>

          {/* Lời nhắn riêng từ giáo viên nếu có */}
          {bookingConfig?.announcement && (
            <div className={`mb-4 p-3 rounded-2xl flex items-start gap-2.5 text-xs font-bold ${
              isNationalDayTheme
                ? 'bg-red-900/80 border border-[#ffc107]/50 text-amber-100'
                : 'bg-amber-50 border border-amber-200 text-amber-900'
            }`}>
              <Info className={`w-4 h-4 shrink-0 mt-0.5 ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-amber-600'}`} />
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider block opacity-80">Thông báo từ Giáo viên:</span>
                <span>{bookingConfig.announcement}</span>
              </div>
            </div>
          )}

          {/* Action CTA Button */}
          <div className="flex items-center justify-between gap-3 pt-2">
            <span className={`text-xs font-medium hidden sm:inline ${
              isNationalDayTheme ? 'text-amber-200/80' : 'text-slate-500'
            }`}>
              {bookingWindow.isOpen 
                ? 'Chọn ngay ca học mong muốn trước khi hết chỗ!'
                : 'Xem danh sách các ca học và thời gian mở cổng.'}
            </span>

            <button
              onClick={() => {
                setActivePortalTab('booking');
                setCurrentPage(1);
              }}
              className={`ml-auto px-4 py-2.5 rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer border-none shadow-md hover:-translate-y-0.5 active:translate-y-0.5 ${
                bookingWindow.isOpen
                  ? isNationalDayTheme
                    ? 'bg-[#ffff00] text-[#da251d] hover:bg-yellow-300 shadow-[0_4px_16px_rgba(255,255,0,0.3)]'
                    : 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-500 hover:to-teal-500 shadow-emerald-600/20'
                  : isNationalDayTheme
                  ? 'bg-red-800/80 text-amber-200 hover:bg-red-700 hover:text-white border border-red-700'
                  : 'bg-slate-800 text-white hover:bg-slate-700'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>{bookingWindow.isOpen ? 'Đặt Lịch Ca Học Ngay' : 'Xem Lịch & Ca Học'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* B. WEEKLY SCHEDULE BOARD (LỊCH HỌC ĐÃ ĐỒNG BỘ) */}
      <div className={
        isNationalDayTheme 
          ? "bg-gradient-to-br from-red-950/95 via-red-900/90 to-amber-950/95 border-2 border-[#ffc107]/60 border-b-[8px] border-b-[#ffc107]/80 text-white rounded-[28px] p-6 shadow-2xl relative overflow-hidden backdrop-blur-md hover:-translate-y-1 transition-all duration-300" 
          : "bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300/80 rounded-[28px] p-6 shadow-[0_4px_16px_rgba(0,0,0,0.03)] hover:border-slate-300 hover:border-b-slate-400 hover:shadow-[0_16px_32px_-10px_rgba(148,163,184,0.2)] hover:-translate-y-1 transition-all duration-300 relative overflow-hidden"
      }>
        <div className={`absolute top-0 left-6 w-2 h-8 rounded-b-md ${isNationalDayTheme ? 'bg-[#ffff00]' : 'bg-amber-500'}`}></div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 pl-5">
            <Calendar className={`w-5 h-5 ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-amber-500'}`} />
            <div>
              <h3 className={`text-[13px] font-black uppercase tracking-widest ${isNationalDayTheme ? 'text-[#ffff00] drop-shadow-xs' : 'text-slate-800'}`}>
                {scheduleWeekFilter === 'target' && isTargetWeekAvailable
                  ? `Lịch học tuần sau - Tuần ${bookingWindow?.targetWeek?.weekNumber} (Từ giáo viên)`
                  : 'Lịch học tuần này (Từ giáo viên)'}
              </h3>
              <p className={`text-[11px] font-medium ${isNationalDayTheme ? 'text-amber-200/80' : 'text-slate-500'}`}>
                {scheduleWeekFilter === 'target' && isTargetWeekAvailable
                  ? (bookingWindow?.targetWeek?.label || 'Tuần kế tiếp')
                  : (bookingWindow?.previousWeek && bookingConfig?.mode === 'manual_open_next'
                      ? bookingWindow.previousWeek.label
                      : 'Tuần hiện tại')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
            {isTargetWeekAvailable && (
              <div className={`p-1 rounded-xl flex items-center gap-1 border ${
                isNationalDayTheme ? 'bg-red-950/70 border-[#ffc107]/40' : 'bg-slate-100 border-slate-200'
              }`}>
                <button
                  type="button"
                  onClick={() => setScheduleWeekFilter('current')}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    scheduleWeekFilter === 'current'
                      ? (isNationalDayTheme ? 'bg-[#ffff00] text-red-950 shadow-xs' : 'bg-white text-slate-800 shadow-xs')
                      : (isNationalDayTheme ? 'text-amber-100 hover:text-white' : 'text-slate-600 hover:text-slate-900')
                  }`}
                >
                  Tuần Này
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleWeekFilter('target')}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    scheduleWeekFilter === 'target'
                      ? (isNationalDayTheme ? 'bg-[#ffff00] text-red-950 shadow-xs' : 'bg-emerald-600 text-white shadow-xs')
                      : (isNationalDayTheme ? 'text-amber-100 hover:text-white' : 'text-slate-600 hover:text-slate-900')
                  }`}
                >
                  <span>Tuần Sau</span>
                  {bookingWindow?.isOpen && (
                    <span className={`w-1.5 h-1.5 rounded-full ${scheduleWeekFilter === 'target' ? 'bg-red-950 sm:bg-white' : 'bg-emerald-500'}`} />
                  )}
                </button>
              </div>
            )}
            <button
              onClick={() => setShowWeeklyScheduleModal(true)}
              className={`text-xs font-bold px-3 py-1.5 rounded-xl transition-all cursor-pointer border-none outline-none flex items-center gap-1.5 ${
                isNationalDayTheme 
                  ? 'text-red-950 font-black bg-[#ffff00] hover:bg-yellow-300 shadow-xs' 
                  : 'text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100'
              }`}
            >
              Xem chi tiết
            </button>
          </div>
        </div>
        {(() => {
          const effectiveWeekStart = (scheduleWeekFilter === 'target' && targetWeekStart) ? targetWeekStart : currentWeekStart;
          const activeSyncedEvents = (student?.syncedEvents || []).filter(e => e.weekStart === effectiveWeekStart && e.confirmed);
          
          // Chuyển đổi các ca học đã đặt từ Cổng Đặt Lịch thành events trên bảng
          const activeBookedSlotsAsEvents = (studentBookedSlots || [])
            .filter(s => {
              const slotWeekStart = getWeekStart(new Date(s.date));
              return slotWeekStart === effectiveWeekStart;
            })
            .map(s => ({
              id: s.id,
              summary: s.notes ? `${s.notes} (Đã đăng ký)` : 'Ca học đã đăng ký',
              startDateTime: `${s.date}T${s.startTime}:00`,
              endDateTime: `${s.date}T${s.endTime}:00`,
              confirmed: true,
              weekStart: effectiveWeekStart,
              isBookingSlot: true
            }));

          const combinedEvents = (() => {
            const list = [...activeSyncedEvents];
            for (const b of activeBookedSlotsAsEvents) {
              if (!list.some(e => e.startDateTime === b.startDateTime)) {
                list.push(b as any);
              }
            }
            return list.sort((a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime());
          })();

          const formatEventDateTime = (startDateTimeStr: string) => {
            if (!startDateTimeStr) return { dayName: 'Lịch học', dateStr: '', timeStr: '' };
            const d = new Date(startDateTimeStr);
            const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
            const dayName = days[d.getDay()];
            const dateStr = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
            const timeStr = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
            return { dayName, dateStr, timeStr };
          };

          if (combinedEvents.length === 0) {
            const isViewingNextWeek = scheduleWeekFilter === 'target' && isTargetWeekAvailable;
            return (
              <div className={`p-4 text-center rounded-2xl border border-dashed flex flex-col items-center justify-center ${
                isNationalDayTheme 
                  ? 'bg-red-900/40 border-red-700/50 text-amber-100/90' 
                  : 'bg-slate-50 border-slate-200 text-slate-500'
              }`}>
                <p className="text-xs font-bold">
                  {isViewingNextWeek
                    ? `Chưa có lịch học nào được chốt cho Tuần ${bookingWindow?.targetWeek?.weekNumber || 'sau'}`
                    : 'Chưa có lịch học nào được chốt tuần này'}
                </p>
                <p className={`text-[10px] mt-1 leading-relaxed ${isNationalDayTheme ? 'text-amber-200/70' : 'text-slate-400'}`}>
                  {isViewingNextWeek && bookingWindow?.isOpen
                    ? 'Cổng đăng ký ca học tuần sau đang mở! Hãy chọn ca học bạn mong muốn để giáo viên xác nhận và chốt lịch.'
                    : 'Lịch học được sắp xếp và xác nhận bởi giáo viên sẽ hiển thị tự động tại đây.'}
                </p>
                {isViewingNextWeek && bookingWindow?.isOpen && (
                  <button
                    type="button"
                    onClick={() => {
                      setActivePortalTab('booking');
                      setCurrentPage(1);
                    }}
                    className={`mt-2.5 px-3.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer ${
                      isNationalDayTheme
                        ? 'bg-[#ffff00] text-[#da251d] hover:bg-yellow-300'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-600/20'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Đăng ký ca học Tuần {bookingWindow?.targetWeek?.weekNumber || 'sau'} ngay</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          }

          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {combinedEvents.map((event) => {
                const { dayName, dateStr, timeStr } = formatEventDateTime(event.startDateTime);
                return (
                  <div 
                    key={event.id}
                    className={`rounded-2xl p-4 flex items-center justify-between gap-3 transition-all ${
                      isNationalDayTheme 
                        ? 'bg-red-900/60 border-2 border-[#ffc107]/50 hover:border-[#ffc107] text-white shadow-md' 
                        : 'bg-emerald-50/20 border-2 border-emerald-100/50 hover:border-emerald-200 hover:shadow-xs'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isNationalDayTheme ? 'bg-[#ffff00]/20 text-[#ffff00]' : 'bg-emerald-100/80 text-emerald-600'
                      }`}>
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`font-extrabold text-sm ${isNationalDayTheme ? 'text-white' : 'text-slate-800'}`}>{dayName}</span>
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                            isNationalDayTheme ? 'text-[#ffff00] bg-red-950/80 border border-[#ffc107]/40' : 'text-slate-400 bg-slate-100'
                          }`}>{dateStr}</span>
                        </div>
                        <p className={`text-xs font-medium truncate mt-1 ${isNationalDayTheme ? 'text-amber-100/80' : 'text-slate-500'}`}>{event.summary}</p>
                      </div>
                    </div>
                    <div className="shrink-0 flex flex-col items-end">
                      <span className={`font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg border ${
                        isNationalDayTheme 
                          ? 'text-[#ffff00] bg-red-950/90 border-[#ffc107]/60' 
                          : 'text-[#154398] bg-blue-50/80 border-blue-100/50'
                      }`}>
                        {timeStr}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </div>

      {/* D. SEARCH BOX */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-5 mt-2">
        <div className="md:col-span-12 relative w-full">
          <div className={`absolute inset-y-0 left-4 flex items-center pointer-events-none ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-slate-400'}`}>
            <Search className="w-4 h-4 stroke-[2.5]" />
          </div>
          <input
            type="text"
            placeholder="Tìm kiếm chủ đề, bài tập..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className={
              isNationalDayTheme
                ? "w-full pl-11 pr-12 py-3 bg-red-950/80 text-white placeholder-amber-200/70 border-2 border-[#ffc107]/60 border-b-4 border-b-[#ffc107]/90 focus:border-[#ffff00] rounded-[24px] text-sm font-bold transition-all outline-none shadow-lg backdrop-blur-md"
                : "w-full pl-11 pr-12 py-3 bg-white border-2 border-slate-200 border-b-4 border-b-slate-300 focus:border-[#3D8BFF] focus:border-b-[#3D8BFF] text-[#1B2745] rounded-[24px] text-sm font-bold transition-all placeholder-slate-400 outline-none shadow-sm"
            }
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className={`absolute right-3 top-1/2 -translate-y-1/2 font-bold text-[10px] px-2.5 py-1 rounded-full border-none uppercase tracking-wider cursor-pointer ${
                isNationalDayTheme ? 'bg-[#ffff00] text-red-950 hover:bg-yellow-300' : 'text-slate-400 hover:text-slate-600 bg-slate-100/80 hover:bg-slate-200'
              }`}
            >
              Xóa
            </button>
          )}
        </div>
      </div>

      {/* E. ACTION BUTTONS */}
      <div className="grid grid-cols-2 gap-4 mt-6">
        <button
          onClick={() => {
            setActivePortalTab('history');
            setCurrentPage(1);
          }}
          className={
            isNationalDayTheme
              ? "bg-gradient-to-r from-red-800 via-red-700 to-amber-700 text-white border-2 border-[#ffc107] border-b-[6px] border-b-amber-600 shadow-xl hover:brightness-110 active:translate-y-1 active:border-b-2 px-4 py-5 rounded-[28px] font-black uppercase tracking-wider text-xs sm:text-sm transition-all duration-200 flex flex-col items-center justify-center gap-3 cursor-pointer"
              : "bg-gradient-to-b from-[#3D8BFF] to-[#2563EB] text-white border-2 border-[#3D8BFF] border-b-[6px] border-b-blue-800 shadow-md hover:-translate-y-1 hover:shadow-lg active:translate-y-1 active:border-b-2 px-4 py-5 rounded-[28px] font-black uppercase tracking-wider text-xs sm:text-sm transition-all duration-200 flex flex-col items-center justify-center gap-3 cursor-pointer"
          }
        >
          <BookOpen className={`w-8 h-8 stroke-[2.5] ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-sky-100'}`} />
          <span>Lịch sử học tập</span>
        </button>
        
        <button
          onClick={() => {
            setActivePortalTab('homework');
            setCurrentPage(1);
          }}
          className={
            isNationalDayTheme
              ? "bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-red-950 font-black border-2 border-[#ffff00] border-b-[6px] border-b-amber-600 shadow-xl hover:brightness-110 active:translate-y-1 active:border-b-2 px-4 py-5 rounded-[28px] uppercase tracking-wider text-xs sm:text-sm transition-all duration-200 flex flex-col items-center justify-center gap-3 relative cursor-pointer"
              : "bg-white text-[#1B2745] border-2 border-slate-200 border-b-[6px] border-b-slate-300 shadow-md hover:border-sky-300 hover:border-b-sky-400 hover:-translate-y-1 hover:shadow-lg active:translate-y-1 active:border-b-2 px-4 py-5 rounded-[28px] font-black uppercase tracking-wider text-xs sm:text-sm transition-all duration-200 flex flex-col items-center justify-center gap-3 relative cursor-pointer"
          }
        >
          <FileText className={`w-8 h-8 stroke-[2.5] ${isNationalDayTheme ? 'text-red-950' : 'text-[#3D8BFF]'}`} />
          <span>Bài tập về nhà</span>
          {homeworkSessions.filter(c => !c.studentSubmission && !c.studentQuizSubmission).length > 0 && (
            <span className="absolute -top-2 -right-2 w-7 h-7 bg-rose-500 border-2 border-white rounded-full flex items-center justify-center text-[11px] font-black text-white animate-bounce shadow-md">
              {homeworkSessions.filter(c => !c.studentSubmission && !c.studentQuizSubmission).length}
            </span>
          )}
        </button>
      </div>

      {/* G. SYNCHRONIZED STUDENT INFO CARD */}
      <div className={
        isNationalDayTheme
          ? "bg-gradient-to-br from-red-950/95 via-red-900/90 to-amber-950/95 border-2 border-[#ffc107]/60 border-b-[8px] border-b-[#ffc107]/80 rounded-[32px] p-8 shadow-2xl relative overflow-hidden mt-8 hover:-translate-y-1 transition-all duration-300 backdrop-blur-md text-white"
          : "bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300/80 rounded-[32px] p-8 shadow-[0_8px_24px_rgba(0,0,0,0.04)] hover:border-slate-300 hover:border-b-slate-400 hover:shadow-[0_20px_40px_-10px_rgba(148,163,184,0.25)] relative overflow-hidden mt-8 hover:-translate-y-1 transition-all duration-300"
      }>
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full blur-[60px] pointer-events-none ${
          isNationalDayTheme ? 'bg-[#ffff00]/15' : 'bg-[#8FD3FF]/10'
        }`}></div>
        
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            className={`absolute opacity-0 pointer-events-none ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-sky-400'}`}
            style={{
              top: `${15 + Math.random() * 70}%`,
              left: `${15 + Math.random() * 70}%`,
              width: `${6 + Math.random() * 4}px`,
              height: `${6 + Math.random() * 4}px`,
            }}
            animate={{
              y: [0, -3, 0],
              scale: [0.9, 1.1, 0.9],
              opacity: [0, 0.4, 0]
            }}
            transition={{
              duration: 4 + Math.random() * 3,
              repeat: Infinity,
              ease: "easeInOut",
              delay: Math.random() * 2
            }}
          >
            <SparkleIcon className="w-full h-full" />
          </motion.div>
        ))}

        <h3 className={`text-[13px] font-bold uppercase tracking-[0.02em] mb-8 text-center relative z-10 ${
          isNationalDayTheme ? 'text-[#ffff00] drop-shadow-md' : 'text-[#3D8BFF]'
        }`}>Thông Tin Học Sinh</h3>
        
        <div className="flex flex-col items-center gap-5 mt-2 relative z-10">
          <div className="relative">
            <div className={`absolute -inset-4 rounded-[36px] blur-md ${
              isNationalDayTheme ? 'bg-gradient-to-tr from-[#ffc107]/30 to-[#ffff00]/30' : 'bg-gradient-to-tr from-[#A9D8FF]/30 to-white/70'
            }`}></div>
            
            <div className={`w-28 h-32 rounded-[32px] flex items-center justify-center text-6xl relative overflow-hidden shrink-0 z-10 transition-transform duration-500 hover:scale-[1.02] ${
              isNationalDayTheme 
                ? 'bg-gradient-to-b from-red-900 to-amber-950 border-4 border-[#ffc107] shadow-xl' 
                : 'bg-gradient-to-b from-[#F8FCFF] to-[#BFE2FF] border-4 border-white/90 shadow-[0_8px_16px_rgba(61,139,255,0.15),inset_0_4px_12px_rgba(255,255,255,1)]'
            }`}>
              {student && <DefaultAvatar gender={student.gender} />}
            </div>
          </div>

          <div className="text-center space-y-2.5">
            <h4 className={`text-2xl font-black tracking-tight mt-2 ${isNationalDayTheme ? 'text-white drop-shadow-md' : 'text-[#1B2745]'}`}>{studentFullName}</h4>
            
            <div className={
              isNationalDayTheme
                ? "inline-block bg-red-950/80 backdrop-blur-[20px] border-2 border-[#ffc107]/60 px-4 py-1.5 rounded-full shadow-md"
                : "inline-block bg-white/75 backdrop-blur-[20px] border-2 border-white px-4 py-1.5 rounded-full shadow-[0_4px_12px_rgba(61,139,255,0.1)]"
            }>
              <p className={`text-[13px] font-bold ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-[#3D8BFF]'}`}>
                {student?.currentLevel || 'Trình độ Tiêu chuẩn'}
              </p>
            </div>
            
            <div className={`text-[11px] font-bold mt-2 ${isNationalDayTheme ? 'text-amber-200/80' : 'text-slate-400'}`}>
              Mã học viên: <span className={`font-mono ${isNationalDayTheme ? 'text-amber-100 font-bold' : 'text-slate-500'}`}>{studentId}</span>
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4 mt-8 relative z-10">
          <div className={
            isNationalDayTheme
              ? "bg-red-900/60 border-2 border-[#ffc107]/50 border-b-[6px] border-b-[#ffc107]/80 p-4 rounded-[24px] text-center shadow-lg flex flex-col items-center gap-1 active:translate-y-[4px] active:border-b-2 hover:-translate-y-1 transition-all cursor-default text-white"
              : "bg-gradient-to-b from-white to-[#F8FCFF] border-2 border-[#5A8CDC]/10 border-b-[6px] border-b-[#5A8CDC]/20 p-4 rounded-[24px] text-center shadow-sm flex flex-col items-center gap-1 active:translate-y-[4px] active:border-b-2 hover:-translate-y-1 transition-all cursor-default"
          }>
            <div className={`w-6 h-6 rounded-full flex items-center justify-center mb-1 ${
              isNationalDayTheme ? 'bg-[#ffff00] text-red-950 font-bold' : 'bg-[#3D8BFF]/10 text-[#3D8BFF]'
            }`}>
              <DollarSign className="w-3.5 h-3.5 stroke-[2.5]" />
            </div>
            <p className={`text-[10px] font-bold uppercase tracking-wider ${isNationalDayTheme ? 'text-amber-200/90' : 'text-slate-400'}`}>Học phí</p>
            <p className={`text-[15px] font-black mt-0.5 ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-[#1B2745]'}`}>
              {student?.fee ? formatVND(student.fee) : '300.000 đ'}<span className={`text-[10px] font-bold ml-1 ${isNationalDayTheme ? 'text-amber-200/70' : 'text-slate-400'}`}>/buổi</span>
            </p>
          </div>
          
          <div className={
            isNationalDayTheme
              ? "bg-red-900/60 border-2 border-emerald-400/50 border-b-[6px] border-b-emerald-400/80 p-4 rounded-[24px] text-center shadow-lg flex flex-col items-center gap-1 active:translate-y-[4px] active:border-b-2 hover:-translate-y-1 transition-all cursor-default text-white"
              : "bg-gradient-to-b from-white to-[#F2FCF7] border-2 border-[#52C98B]/10 border-b-[6px] border-b-[#52C98B]/20 p-4 rounded-[24px] text-center shadow-sm flex flex-col items-center gap-1 active:translate-y-[4px] active:border-b-2 hover:-translate-y-1 transition-all cursor-default"
          }>
            <div className={`w-6 h-6 rounded-full flex items-center justify-center mb-1 ${
              isNationalDayTheme ? 'bg-emerald-400 text-slate-950 font-bold' : 'bg-[#52C98B]/10 text-[#52C98B]'
            }`}>
              <Activity className="w-3.5 h-3.5 stroke-[2.5]" />
            </div>
            <p className={`text-[10px] font-bold uppercase tracking-wider ${isNationalDayTheme ? 'text-emerald-200' : 'text-slate-400'}`}>Trạng thái</p>
            <p className={`text-[15px] font-black mt-0.5 ${isNationalDayTheme ? 'text-emerald-300' : 'text-[#52C98B]'}`}>Học chính thức</p>
          </div>
        </div>
      </div>
    </div>
  );
};
