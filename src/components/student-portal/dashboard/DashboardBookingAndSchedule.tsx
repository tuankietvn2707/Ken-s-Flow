import React from 'react';
import { Calendar, CalendarCheck, CalendarRange, ArrowRight, Lock, Sparkles } from 'lucide-react';
import { ClassSession } from '../../../types';
import { BookingSystemConfig, TimeSlot } from '../../../types/booking';
import { BookingWindowInfo } from '../../../utils/bookingScheduleUtils';

interface DashboardBookingAndScheduleProps {
  isNationalDayTheme: boolean;
  bookingConfig?: BookingSystemConfig;
  bookingWindow?: BookingWindowInfo;
  studentBookedSlots: TimeSlot[];
  classes: ClassSession[];
  currentWeekStart: string;
  targetWeekStart: string;
  isTargetWeekAvailable: boolean;
  scheduleWeekFilter: 'current' | 'target';
  setScheduleWeekFilter: React.Dispatch<React.SetStateAction<'current' | 'target'>>;
  setActivePortalTab: (tab: 'home' | 'booking' | 'history' | 'homework' | 'payment' | 'profile') => void;
  setCurrentPage: (page: number) => void;
  setShowWeeklyScheduleModal: (show: boolean) => void;
}

export const DashboardBookingAndSchedule: React.FC<DashboardBookingAndScheduleProps> = ({
  isNationalDayTheme,
  bookingConfig,
  bookingWindow,
  studentBookedSlots,
  classes,
  currentWeekStart,
  targetWeekStart,
  isTargetWeekAvailable,
  scheduleWeekFilter,
  setScheduleWeekFilter,
  setActivePortalTab,
  setCurrentPage,
  setShowWeeklyScheduleModal,
}) => {
  const startOfWeekStr =
    scheduleWeekFilter === 'target' && isTargetWeekAvailable ? targetWeekStart : currentWeekStart;
  const startOfWeek = new Date(startOfWeekStr);
  const dayNames = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

  return (
    <>
      {bookingWindow && (
        <div
          className={`rounded-[22px] sm:rounded-[28px] p-4 sm:p-6 border-2 border-b-[5px] sm:border-b-[6px] shadow-sm transition-all relative overflow-hidden ${
            bookingWindow.isOpen
              ? isNationalDayTheme
                ? 'bg-gradient-to-br from-red-950/90 via-red-900/80 to-amber-950/90 border-[#ffc107]/70 border-b-[#ffc107] text-white shadow-xl'
                : 'bg-gradient-to-br from-white via-emerald-50/30 to-teal-50/40 border-emerald-300/80 border-b-emerald-400 text-slate-900 shadow-sm'
              : isNationalDayTheme
              ? 'bg-gradient-to-br from-red-950/70 via-red-900/60 to-slate-950/80 border-red-800/60 border-b-red-950 text-white shadow-md'
              : 'bg-gradient-to-br from-slate-50 via-slate-100/60 to-slate-100 border-slate-200 border-b-slate-300 text-slate-800'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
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
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-current" />
                  </span>
                ) : (
                  <Lock className="w-3 h-3" />
                )}
                <span>{bookingWindow.statusBadge}</span>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                  isNationalDayTheme
                    ? 'bg-red-900/70 text-amber-200 border border-[#ffc107]/40'
                    : 'bg-white text-slate-700 border border-slate-200 shadow-xs'
                }`}
              >
                <CalendarRange className="w-3.5 h-3.5 text-emerald-600" />
                <span>{bookingWindow.targetWeek.label}</span>
              </span>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900 text-white shadow-md border border-slate-700/60 animate-[pulse_3s_ease-in-out_infinite] self-start sm:self-auto">
              <span className="relative flex h-2 w-2">
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    bookingWindow.isOpen ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                <span
                  className={`relative inline-flex rounded-full h-2 w-2 ${
                    bookingWindow.isOpen ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
              </span>
              <span className="text-[11px] font-bold text-slate-300">
                {bookingWindow.isOpen ? 'Chốt ca sau:' : 'Mở cổng sau:'}
              </span>
              <span className="text-xs font-mono font-black text-emerald-400 tracking-wider">
                {bookingWindow.formattedCountdown}
              </span>
            </div>
          </div>

          <div className="space-y-1.5 mb-5">
            <h3
              className={`text-base sm:text-lg font-black tracking-tight flex items-center gap-2 ${
                isNationalDayTheme ? 'text-[#ffff00]' : 'text-slate-900'
              }`}
            >
              <CalendarCheck className={`w-5 h-5 ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-emerald-600'}`} />
              <span>Đăng Ký Lịch Học Tuần {bookingWindow.targetWeek.weekNumber} (Năm 2026)</span>
            </h3>
            <p
              className={`text-xs sm:text-sm font-medium leading-relaxed ${
                isNationalDayTheme ? 'text-amber-100/90' : 'text-slate-600'
              }`}
            >
              {bookingWindow.isOpen
                ? 'Cổng đăng ký đang mở. Hãy lựa chọn các khung giờ học phù hợp nhất với bạn trước khi chốt lịch!'
                : 'Cổng đăng ký hiện đang đóng. Bạn có thể xem trước danh sách các ca học để chuẩn bị.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1 border-t border-slate-100">
            <span className={`text-xs font-semibold ${isNationalDayTheme ? 'text-amber-200/80' : 'text-slate-500'}`}>
              {studentBookedSlots.length > 0
                ? `Bạn đã đăng ký ${studentBookedSlots.length} ca học trong tuần này.`
                : 'Chưa có ca học nào được đăng ký trong tuần.'}
            </span>

            <button
              onClick={() => {
                setActivePortalTab('booking');
                setCurrentPage(1);
              }}
              className={`w-full sm:w-auto px-6 py-3 rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2.5 transition-all cursor-pointer shadow-md hover:-translate-y-0.5 active:translate-y-1 ${
                bookingWindow.isOpen
                  ? isNationalDayTheme
                    ? 'bg-[#ffff00] text-[#da251d] hover:bg-yellow-300 border-2 border-[#ffc107] border-b-[6px] border-b-amber-600 active:border-b-2'
                    : 'bg-gradient-to-b from-emerald-500 to-emerald-600 text-white border-2 border-emerald-400 border-b-[6px] border-b-emerald-800 active:border-b-2 hover:brightness-105 shadow-emerald-500/20'
                  : isNationalDayTheme
                  ? 'bg-red-800 text-amber-200 hover:bg-red-700 border-2 border-red-700 border-b-[6px] border-b-red-950 active:border-b-2'
                  : 'bg-slate-800 text-white hover:bg-slate-700 border-2 border-slate-700 border-b-[6px] border-b-slate-950 active:border-b-2'
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{bookingWindow.isOpen ? 'ĐẶT LỊCH CA HỌC NGAY' : 'XEM LỊCH & CA HỌC'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      )}

      <div
        className={
          isNationalDayTheme
            ? 'bg-gradient-to-br from-red-950/95 via-red-900/90 to-amber-950/95 border-2 border-[#ffc107]/60 border-b-[6px] sm:border-b-[8px] border-b-[#ffc107]/80 text-white rounded-[22px] sm:rounded-[28px] p-4 sm:p-6 shadow-2xl relative overflow-hidden backdrop-blur-md hover:-translate-y-1 transition-all duration-300'
            : 'bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300/80 rounded-[22px] sm:rounded-[28px] p-4 sm:p-6 shadow-[0_4px_16px_rgba(0,0,0,0.03)] hover:border-slate-300 hover:border-b-slate-400 hover:shadow-[0_16px_32px_-10px_rgba(148,163,184,0.2)] hover:-translate-y-1 transition-all duration-300 relative overflow-hidden'
        }
      >
        <div
          className={`absolute top-0 left-6 w-2 h-8 rounded-b-md ${
            isNationalDayTheme ? 'bg-[#ffff00]' : 'bg-amber-500'
          }`}
        />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 pl-5">
            <Calendar className={`w-5 h-5 ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-amber-500'}`} />
            <div>
              <h3
                className={`text-[13px] font-black uppercase tracking-widest ${
                  isNationalDayTheme ? 'text-[#ffff00] drop-shadow-xs' : 'text-slate-800'
                }`}
              >
                {scheduleWeekFilter === 'target' && isTargetWeekAvailable
                  ? `Lịch học tuần sau - Tuần ${bookingWindow?.targetWeek?.weekNumber} (Từ giáo viên)`
                  : 'Lịch học tuần này (Từ giáo viên)'}
              </h3>
              <p className={`text-[11px] font-medium ${isNationalDayTheme ? 'text-amber-200/80' : 'text-slate-500'}`}>
                {scheduleWeekFilter === 'target' && isTargetWeekAvailable
                  ? bookingWindow?.targetWeek?.label || 'Tuần kế tiếp'
                  : bookingWindow?.previousWeek && bookingConfig?.mode === 'manual_open_next'
                  ? bookingWindow.previousWeek.label
                  : 'Tuần hiện tại'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
            {isTargetWeekAvailable && (
              <div
                className={`p-1 rounded-xl flex items-center gap-1 border ${
                  isNationalDayTheme ? 'bg-red-950/70 border-[#ffc107]/40' : 'bg-slate-100 border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setScheduleWeekFilter('current')}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    scheduleWeekFilter === 'current'
                      ? isNationalDayTheme
                        ? 'bg-[#ffff00] text-red-950 shadow-xs'
                        : 'bg-white text-slate-800 shadow-xs'
                      : isNationalDayTheme
                      ? 'text-amber-100 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tuần Này
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleWeekFilter('target')}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    scheduleWeekFilter === 'target'
                      ? isNationalDayTheme
                        ? 'bg-[#ffff00] text-red-950 shadow-xs'
                        : 'bg-emerald-600 text-white shadow-xs'
                      : isNationalDayTheme
                      ? 'text-amber-100 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Tuần Sau</span>
                  {bookingWindow?.isOpen && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        scheduleWeekFilter === 'target' ? 'bg-red-950 sm:bg-white' : 'bg-emerald-500'
                      }`}
                    />
                  )}
                </button>
              </div>
            )}
            <button
              onClick={() => setShowWeeklyScheduleModal(true)}
              className={`p-2 rounded-xl transition-all cursor-pointer border ${
                isNationalDayTheme
                  ? 'bg-red-900/60 hover:bg-red-800 border-[#ffc107]/40 text-[#ffff00]'
                  : 'bg-slate-50 hover:bg-slate-100 border-slate-200/80 text-slate-600'
              }`}
              title="Phóng to thời khóa biểu"
            >
              <CalendarRange className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {Array.from({ length: 7 }, (_, i) => {
            const d = new Date(startOfWeek);
            d.setDate(d.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];
            const isToday = new Date().toISOString().split('T')[0] === dateStr;
            const hasClass = classes?.some((c) => c.date === dateStr);
            const hasBookedSlot = studentBookedSlots.some((s) => s.date === dateStr);
            const hasSession = hasClass || hasBookedSlot;

            return (
              <div
                key={i}
                className={`flex flex-col items-center py-2.5 px-1 rounded-2xl transition-all border text-center relative ${
                  isToday
                    ? isNationalDayTheme
                      ? 'bg-[#ffff00] text-red-950 border-[#ffc107] font-black shadow-md scale-[1.03]'
                      : 'bg-gradient-to-b from-sky-500 to-indigo-600 text-white border-sky-400 font-bold shadow-md scale-[1.03]'
                    : hasSession
                    ? isNationalDayTheme
                      ? 'bg-red-900/80 border-[#ffc107]/50 text-white font-bold'
                      : 'bg-sky-50 border-sky-200 text-sky-900 font-bold'
                    : isNationalDayTheme
                    ? 'bg-red-950/40 border-red-900/30 text-amber-200/60'
                    : 'bg-slate-50/60 border-slate-100 text-slate-500'
                }`}
              >
                <span className="text-[10px] font-black uppercase tracking-wider">{dayNames[i]}</span>
                <span className="text-sm font-black mt-0.5">{d.getDate()}</span>
                {hasSession && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full mt-1 ${
                      isToday
                        ? isNationalDayTheme
                          ? 'bg-red-950'
                          : 'bg-white'
                        : isNationalDayTheme
                        ? 'bg-[#ffff00]'
                        : 'bg-sky-500'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
};
