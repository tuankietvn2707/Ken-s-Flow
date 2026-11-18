import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { Student } from '../../types';
import { BookingSystemConfig, TimeSlot } from '../../types/booking';
import {
  getNextWeekInfo,
  getWeekBookingStatus,
  getWeekInfoFromDate,
} from '../../utils/bookingScheduleUtils';
import { getPortalWeekStart, PortalTabType } from './StudentPortalUtils';

interface StudentWeeklyScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  studentBookedSlots: TimeSlot[];
  currentBookingTime: Date;
  bookingConfig: BookingSystemConfig;
  modalScheduleWeekFilter: 'current' | 'target';
  setModalScheduleWeekFilter: (filter: 'current' | 'target') => void;
  isNationalDayActive: boolean;
  onGoToBookingTab: (tab: PortalTabType) => void;
}

export const StudentWeeklyScheduleModal: React.FC<StudentWeeklyScheduleModalProps> = ({
  isOpen,
  onClose,
  student,
  studentBookedSlots,
  currentBookingTime,
  bookingConfig,
  modalScheduleWeekFilter,
  setModalScheduleWeekFilter,
  isNationalDayActive,
  onGoToBookingTab,
}) => {
  if (typeof document === 'undefined') return null;

  const formatEventDateTime = (startDateTimeStr: string) => {
    if (!startDateTimeStr) return { dayName: 'Lịch học', dayShort: 'L', dateStr: '', timeStr: '' };
    const d = new Date(startDateTimeStr);
    const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const shortDays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const dayName = days[d.getDay()];
    const dayShort = shortDays[d.getDay()];
    const dateStr = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timeStr = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    return { dayName, dayShort, dateStr, timeStr };
  };

  const currentWeekStart = getPortalWeekStart(new Date());
  const currentWeekObj = getWeekInfoFromDate(new Date(), new Date());
  const nextWeekObj = getNextWeekInfo(currentWeekObj);
  const nextWeekBookingStatus = getWeekBookingStatus(nextWeekObj, currentBookingTime, bookingConfig);
  const targetWeekStart = nextWeekObj.startDateStr;
  const isTargetWeekAvailable = true;
  const effectiveModalWeekStart =
    modalScheduleWeekFilter === 'target' && targetWeekStart ? targetWeekStart : currentWeekStart;
  const isViewingTargetWeek = modalScheduleWeekFilter === 'target' && isTargetWeekAvailable;

  const activeSyncedEvents = (student?.syncedEvents || []).filter(
    (e) => e.weekStart === effectiveModalWeekStart && e.confirmed
  );

  const activeBookedSlotsAsEvents = (studentBookedSlots || [])
    .filter((s) => {
      const slotWeekStart = getPortalWeekStart(new Date(s.date));
      return slotWeekStart === effectiveModalWeekStart;
    })
    .map((s) => ({
      id: s.id,
      summary: s.notes ? `${s.notes} (Đã đăng ký)` : 'Ca học đã đăng ký',
      startDateTime: `${s.date}T${s.startTime}:00`,
      endDateTime: `${s.date}T${s.endTime}:00`,
      confirmed: true,
      weekStart: effectiveModalWeekStart,
      isBookingSlot: true,
    }));

  const combinedModalEvents = (() => {
    const list = [...activeSyncedEvents];
    for (const b of activeBookedSlotsAsEvents) {
      if (!list.some((e) => e.startDateTime === b.startDateTime)) {
        list.push(b as any);
      }
    }
    return list.sort((a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime());
  })();

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-md z-[9999] flex items-center justify-center p-4 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.92, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.92, y: 20, opacity: 0 }}
            transition={{ type: 'spring', duration: 0.4 }}
            className={
              isNationalDayActive
                ? 'bg-gradient-to-br from-red-950 via-red-900 to-amber-950 text-white rounded-[32px] max-w-2xl w-full relative shadow-[0_25px_60px_-15px_rgba(180,20,20,0.5)] border-2 border-[#ffc107] border-b-[8px] border-b-amber-600 overflow-hidden text-left flex flex-col my-6 mx-auto'
                : 'bg-white rounded-[32px] max-w-2xl w-full relative shadow-[0_25px_60px_-15px_rgba(0,0,0,0.25)] border-2 border-slate-200 border-b-[8px] border-b-slate-300 overflow-hidden text-left flex flex-col my-6 mx-auto'
            }
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              className={
                isNationalDayActive
                  ? 'bg-gradient-to-r from-red-950 via-red-900 to-amber-950 text-white p-5 sm:p-6 border-b-4 border-b-amber-600 flex items-center justify-between relative overflow-hidden shrink-0'
                  : 'bg-gradient-to-r from-[#154398] via-[#2563EB] to-[#3D8BFF] text-white p-5 sm:p-6 border-b-4 border-b-blue-900 flex items-center justify-between relative overflow-hidden shrink-0'
              }
            >
              <div
                className={
                  isNationalDayActive
                    ? 'absolute -right-8 -bottom-8 w-36 h-36 bg-[#ffff00]/15 rounded-full blur-2xl pointer-events-none'
                    : 'absolute -right-8 -bottom-8 w-36 h-36 bg-white/15 rounded-full blur-2xl pointer-events-none'
                }
              />

              <div className="flex items-center gap-3.5 relative z-10 min-w-0">
                <div
                  className={
                    isNationalDayActive
                      ? 'w-12 h-12 rounded-2xl bg-[#ffff00]/20 backdrop-blur-md flex items-center justify-center border-2 border-[#ffc107]/70 text-[#ffff00] shadow-inner shrink-0'
                      : 'w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center border-2 border-white/30 text-yellow-300 shadow-inner shrink-0'
                  }
                >
                  <Calendar className="w-6 h-6 stroke-[2.5]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3
                      className={`font-black text-base sm:text-xl tracking-wide uppercase leading-tight truncate ${
                        isNationalDayActive ? 'text-[#ffff00] drop-shadow-sm' : 'text-white'
                      }`}
                    >
                      Thời khóa biểu tuần này {isNationalDayActive ? '🇻🇳' : ''}
                    </h3>
                  </div>
                  <p
                    className={`text-xs font-bold mt-1 flex items-center gap-1.5 ${
                      isNationalDayActive ? 'text-amber-200/90' : 'text-sky-100/90'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full animate-pulse ${
                        isNationalDayActive ? 'bg-[#ffff00]' : 'bg-emerald-400'
                      }`}
                    />
                    Cơ sở dữ liệu lịch học đồng bộ thực tế
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className={
                  isNationalDayActive
                    ? 'w-10 h-10 rounded-2xl bg-red-900/80 hover:bg-red-800 text-amber-200 hover:text-white flex items-center justify-center transition-all border-2 border-[#ffc107]/60 border-b-3 border-b-amber-600 active:translate-y-0.5 cursor-pointer shrink-0 ml-2 shadow-sm'
                    : 'w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all border-2 border-white/20 border-b-3 border-b-white/30 active:translate-y-0.5 cursor-pointer shrink-0 ml-2 shadow-sm'
                }
                title="Đóng thời khóa biểu"
              >
                <X className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-5 sm:p-6 space-y-5 max-h-[72vh] overflow-y-auto custom-scrollbar">
              {/* Notification Banner */}
              <div
                className={
                  isNationalDayActive
                    ? 'bg-gradient-to-r from-red-900/60 via-red-950/70 to-amber-950/60 border-2 border-[#ffc107]/60 border-b-4 border-b-amber-600/80 p-4 rounded-2xl text-amber-100 flex items-start gap-3 shadow-sm'
                    : 'bg-gradient-to-r from-sky-50 to-blue-50/80 border-2 border-sky-200 border-b-4 border-b-sky-300 p-4 rounded-2xl text-sky-950 flex items-start gap-3 shadow-xs'
                }
              >
                <div
                  className={
                    isNationalDayActive
                      ? 'w-8 h-8 rounded-xl bg-[#ffff00]/20 text-[#ffff00] border border-[#ffc107]/50 flex items-center justify-center shrink-0 mt-0.5 font-bold'
                      : 'w-8 h-8 rounded-xl bg-sky-100 text-sky-700 border border-sky-200 flex items-center justify-center shrink-0 mt-0.5 font-bold'
                  }
                >
                  <Sparkles className="w-4 h-4 stroke-[2.5]" />
                </div>
                <div className="min-w-0">
                  <h4
                    className={`text-xs font-black uppercase tracking-wider mb-0.5 ${
                      isNationalDayActive ? 'text-[#ffff00]' : 'text-sky-900'
                    }`}
                  >
                    Lịch học chính thức
                  </h4>
                  <p
                    className={`text-xs sm:text-sm font-semibold leading-relaxed ${
                      isNationalDayActive ? 'text-amber-100' : 'text-sky-900'
                    }`}
                  >
                    Lịch học của bạn đã được giáo viên sắp xếp và xác nhận chính thức trên hệ thống. Thông tin được cập nhật trực tiếp theo thời gian thực.
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                {/* SECTION 1: Synced Confirmed Events for Selected Week */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h4
                      className={`text-xs font-black uppercase tracking-wider flex items-center gap-2 ${
                        isNationalDayActive ? 'text-amber-200' : 'text-slate-500'
                      }`}
                    >
                      <CalendarCheck
                        className={`w-4 h-4 ${isNationalDayActive ? 'text-[#ffff00]' : 'text-sky-600'}`}
                      />
                      {isViewingTargetWeek
                        ? `Lịch học tuần sau - Tuần ${nextWeekObj.weekNumber} (Đã chốt)`
                        : `Lịch học tuần này (${new Date(currentWeekStart).toLocaleDateString('vi-VN', {
                            day: '2-digit',
                            month: '2-digit',
                          })} - Đã chốt)`}
                    </h4>

                    <div className="flex items-center gap-2">
                      {isTargetWeekAvailable && (
                        <div
                          className={`p-0.5 rounded-xl flex items-center gap-1 border ${
                            isNationalDayActive
                              ? 'bg-red-950/70 border-[#ffc107]/40'
                              : 'bg-slate-100 border-slate-200'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setModalScheduleWeekFilter('current')}
                            className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                              modalScheduleWeekFilter === 'current'
                                ? isNationalDayActive
                                  ? 'bg-[#ffff00] text-red-950 shadow-xs'
                                  : 'bg-white text-slate-800 shadow-xs'
                                : isNationalDayActive
                                ? 'text-amber-100 hover:text-white'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Tuần Này
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalScheduleWeekFilter('target')}
                            className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                              modalScheduleWeekFilter === 'target'
                                ? isNationalDayActive
                                  ? 'bg-[#ffff00] text-red-950 shadow-xs'
                                  : 'bg-emerald-600 text-white shadow-xs'
                                : isNationalDayActive
                                ? 'text-amber-100 hover:text-white'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <span>Tuần Sau</span>
                            {nextWeekBookingStatus.isOpen && (
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  modalScheduleWeekFilter === 'target' ? 'bg-white' : 'bg-emerald-500'
                                }`}
                              />
                            )}
                          </button>
                        </div>
                      )}

                      <span
                        className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${
                          isNationalDayActive
                            ? 'bg-red-900/80 text-[#ffff00] border-[#ffc107]/50'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {combinedModalEvents.length} buổi học
                      </span>
                    </div>
                  </div>

                  {combinedModalEvents.length > 0 ? (
                    <div className="space-y-3">
                      {combinedModalEvents.map((event) => {
                        const { dayName, dayShort, dateStr, timeStr } = formatEventDateTime(event.startDateTime);
                        return (
                          <div
                            key={event.id}
                            className={
                              isNationalDayActive
                                ? 'p-4 bg-gradient-to-r from-red-950 via-red-900 to-amber-950 rounded-2xl border-2 border-[#ffc107]/70 border-b-4 border-b-amber-600/90 shadow-md flex items-center justify-between gap-4 text-white hover:border-[#ffc107] transition-all'
                                : 'p-4 bg-white rounded-2xl border-2 border-emerald-200 border-b-4 border-b-emerald-300/90 shadow-xs flex items-center justify-between gap-4 hover:border-emerald-300 transition-all'
                            }
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div
                                className={
                                  isNationalDayActive
                                    ? 'w-12 h-12 rounded-2xl bg-gradient-to-b from-red-800 to-amber-800 text-[#ffff00] flex flex-col items-center justify-center font-black border-2 border-[#ffc107] border-b-3 border-b-amber-900 shadow-sm shrink-0'
                                    : 'w-12 h-12 rounded-2xl bg-gradient-to-b from-emerald-500 to-teal-600 text-white flex flex-col items-center justify-center font-black border-2 border-emerald-400 border-b-3 border-b-emerald-700 shadow-sm shrink-0'
                                }
                              >
                                <span className="text-xs leading-none uppercase">{dayShort}</span>
                                <span className="text-[10px] opacity-90 font-mono mt-0.5">
                                  {dateStr.slice(0, 5)}
                                </span>
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`font-black text-sm sm:text-base ${
                                      isNationalDayActive ? 'text-white' : 'text-slate-900'
                                    }`}
                                  >
                                    {dayName}
                                  </span>
                                  <span
                                    className={`text-xs font-bold ${
                                      isNationalDayActive ? 'text-amber-200/80' : 'text-slate-400'
                                    }`}
                                  >
                                    {dateStr}
                                  </span>
                                </div>
                                <p
                                  className={`text-xs font-bold truncate mt-0.5 ${
                                    isNationalDayActive ? 'text-amber-100' : 'text-slate-600'
                                  }`}
                                >
                                  {event.summary || 'Lịch học với giáo viên'}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-col items-end shrink-0 gap-1">
                              <span
                                className={
                                  isNationalDayActive
                                    ? 'font-mono text-xs sm:text-sm font-black text-[#ffff00] bg-red-950 px-3 py-1 rounded-xl border-2 border-[#ffc107]/60 border-b-3 border-b-amber-600 shadow-xs'
                                    : 'font-mono text-xs sm:text-sm font-black text-[#154398] bg-blue-50 px-3 py-1 rounded-xl border-2 border-blue-200 border-b-3 border-b-blue-300 shadow-xs'
                                }
                              >
                                {timeStr}
                              </span>
                              <span
                                className={`text-[10px] font-black flex items-center gap-1 ${
                                  isNationalDayActive ? 'text-[#ffff00]' : 'text-emerald-600'
                                }`}
                              >
                                <CheckCircle2
                                  className={`w-3 h-3 ${isNationalDayActive ? 'text-[#ffff00]' : 'text-emerald-500'}`}
                                />
                                Đã xác nhận
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div
                      className={
                        isNationalDayActive
                          ? 'p-6 sm:p-8 text-center bg-red-950/50 rounded-2xl border-2 border-dashed border-amber-500/50 space-y-2 text-amber-100'
                          : 'p-6 sm:p-8 text-center bg-slate-50/80 rounded-2xl border-2 border-dashed border-slate-300 space-y-2'
                      }
                    >
                      <Calendar
                        className={`w-10 h-10 mx-auto mb-1 ${
                          isNationalDayActive ? 'text-[#ffff00]/70' : 'text-slate-300'
                        }`}
                      />
                      <p
                        className={`text-sm font-black ${
                          isNationalDayActive ? 'text-[#ffff00]' : 'text-slate-700'
                        }`}
                      >
                        {isViewingTargetWeek
                          ? `Chưa có lịch học nào được chốt cho Tuần ${nextWeekObj.weekNumber}`
                          : 'Chưa có lịch học nào được chốt tuần này'}
                      </p>
                      <p
                        className={`text-xs font-medium max-w-md mx-auto leading-relaxed ${
                          isNationalDayActive ? 'text-amber-200/80' : 'text-slate-500'
                        }`}
                      >
                        {isViewingTargetWeek
                          ? nextWeekBookingStatus.isOpen
                            ? 'Cổng đăng ký ca học tuần sau đang mở! Hãy đăng ký ca học mong muốn để giáo viên sắp xếp và chốt lịch.'
                            : nextWeekBookingStatus.message
                          : 'Khi giáo viên sắp xếp và xác nhận lịch học, thông tin chi tiết sẽ tự động cập nhật ngay tại đây.'}
                      </p>
                      {isViewingTargetWeek && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onGoToBookingTab('booking');
                          }}
                          className={`mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-xs ${
                            isNationalDayActive
                              ? 'bg-[#ffff00] text-[#da251d] hover:bg-yellow-300'
                              : nextWeekBookingStatus.isOpen
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-600/20'
                              : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-600/20'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>
                            {nextWeekBookingStatus.isOpen
                              ? `Đăng ký ca học Tuần ${nextWeekObj.weekNumber} ngay`
                              : `Xem trước lịch Tuần ${nextWeekObj.weekNumber} (Mở 20:00 T7)`}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* SECTION 2: Fixed Registered Schedule Breakdown */}
                {student?.schedule && (
                  <div
                    className={`space-y-3 pt-4 border-t ${
                      isNationalDayActive ? 'border-amber-500/30' : 'border-slate-200'
                    }`}
                  >
                    <h4
                      className={`text-xs font-black uppercase tracking-wider flex items-center gap-2 ${
                        isNationalDayActive ? 'text-amber-200' : 'text-slate-500'
                      }`}
                    >
                      <Clock className={`w-4 h-4 ${isNationalDayActive ? 'text-[#ffff00]' : 'text-sky-600'}`} />
                      Khung giờ đăng ký cố định hàng tuần
                    </h4>

                    <div
                      className={
                        isNationalDayActive
                          ? 'p-4 bg-red-950/80 border-2 border-amber-500/50 border-b-4 border-b-amber-600 rounded-2xl flex items-center justify-between text-xs'
                          : 'p-4 bg-slate-50 border-2 border-slate-200 border-b-4 border-b-slate-300 rounded-2xl flex items-center justify-between text-xs'
                      }
                    >
                      <div>
                        <p
                          className={`font-bold uppercase tracking-wider text-[10px] mb-0.5 ${
                            isNationalDayActive ? 'text-amber-200/80' : 'text-slate-400'
                          }`}
                        >
                          Hình thức giảng dạy
                        </p>
                        <p className={`font-black text-sm ${isNationalDayActive ? 'text-white' : 'text-slate-800'}`}>
                          Học trực tiếp (1 kèm 1 với giáo viên)
                        </p>
                      </div>
                      <span
                        className={
                          isNationalDayActive
                            ? 'px-3 py-1 bg-[#ffff00] text-red-950 font-black rounded-xl border border-amber-500 text-xs shadow-xs'
                            : 'px-3 py-1 bg-sky-100 text-sky-800 font-black rounded-xl border border-sky-200 text-xs shadow-xs'
                        }
                      >
                        Đang áp dụng
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {student.schedule.split(',').map((time, idx) => {
                        const standardDays = ['Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'Chủ Nhật'];
                        const displayDay = standardDays[idx] || `Buổi ${idx + 1}`;
                        return (
                          <div
                            key={idx}
                            className={
                              isNationalDayActive
                                ? 'p-3.5 bg-red-900/50 border-2 border-amber-500/40 border-b-3 border-b-amber-600/70 rounded-2xl flex items-center justify-between text-xs shadow-xs text-white hover:border-[#ffc107] transition-all'
                                : 'p-3.5 bg-white border-2 border-slate-200 border-b-3 border-b-slate-300 rounded-2xl flex items-center justify-between text-xs shadow-xs hover:border-sky-300 transition-all'
                            }
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className={
                                  isNationalDayActive
                                    ? 'w-8 h-8 rounded-xl bg-[#ffff00]/20 text-[#ffff00] border border-[#ffc107]/50 flex items-center justify-center font-black text-xs shrink-0'
                                    : 'w-8 h-8 rounded-xl bg-[#154398]/10 text-[#154398] border border-blue-200/60 flex items-center justify-center font-black text-xs shrink-0'
                                }
                              >
                                {idx === 6 ? 'CN' : `T${idx + 2}`}
                              </span>
                              <div>
                                <p className={`font-black ${isNationalDayActive ? 'text-white' : 'text-slate-800'}`}>
                                  Thứ {displayDay}
                                </p>
                                <p
                                  className={`text-[10px] font-medium ${
                                    isNationalDayActive ? 'text-amber-200/80' : 'text-slate-400'
                                  }`}
                                >
                                  Khung giờ mặc định
                                </p>
                              </div>
                            </div>
                            <span
                              className={
                                isNationalDayActive
                                  ? 'font-mono text-xs font-black text-[#ffff00] bg-red-950 px-2.5 py-1 rounded-lg border border-amber-500/40'
                                  : 'font-mono text-xs font-black text-[#154398] bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-100'
                              }
                            >
                              {time.trim()}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div
              className={
                isNationalDayActive
                  ? 'bg-red-950 border-t-2 border-amber-500/40 p-4 sm:px-6 flex items-center justify-between shrink-0'
                  : 'bg-slate-50 border-t-2 border-slate-200 p-4 sm:px-6 flex items-center justify-between shrink-0'
              }
            >
              <div
                className={`hidden sm:flex items-center gap-2 text-xs font-bold ${
                  isNationalDayActive ? 'text-amber-200/80' : 'text-slate-500'
                }`}
              >
                <ShieldCheck className={`w-4 h-4 ${isNationalDayActive ? 'text-[#ffff00]' : 'text-emerald-500'}`} />
                <span>Dữ liệu được cập nhật bởi Giáo viên</span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className={
                  isNationalDayActive
                    ? 'w-full sm:w-auto px-6 py-3 bg-[#ffff00] hover:bg-yellow-300 text-red-950 text-xs sm:text-sm font-black rounded-2xl transition-all cursor-pointer border-2 border-[#ffc107] border-b-[5px] border-b-amber-600 shadow-md active:translate-y-1 active:border-b-2 flex items-center justify-center gap-2'
                    : 'w-full sm:w-auto px-6 py-3 bg-[#154398] hover:bg-blue-800 text-white text-xs sm:text-sm font-black rounded-2xl transition-all cursor-pointer border-2 border-blue-900 border-b-[5px] border-b-blue-950 shadow-md active:translate-y-1 active:border-b-2 flex items-center justify-center gap-2'
                }
              >
                <span>Đóng thời khóa biểu</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
