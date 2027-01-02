import { canReserve } from '../../../services/booking/privateBookings';
import { sessionColors } from '../../google-calendar/sessionColors';
import React from 'react';
import {
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Columns,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { TimeSlot } from '../../../types/booking';
import { formatVietnameseDate } from '../../../services/bookingService';
import { pad2, WeekInfo } from '../../../utils/bookingScheduleUtils';
import { soundEffects } from '../../../utils/soundEffects';

interface BookingSlotsViewProps {
  isPending: (slot: TimeSlot) => boolean;
  slots: TimeSlot[];
  totalSlotsCount: number;
  filteredSlots: TimeSlot[];
  groupedSlotsByDate: Array<{ dateStr: string; slots: TimeSlot[] }>;
  nextWeekSlotsCount: number;
  stats: { total: number; booked: number; available: number; fillRate: number };
  viewingWeek: WeekInfo;
  nextWeek: WeekInfo;
  filterStatus: 'all' | 'available' | 'booked';
  setFilterStatus: (status: 'all' | 'available' | 'booked') => void;
  filterDate: string;
  setFilterDate: (date: string) => void;
  calendarViewMode: 'day-grouped' | 'week-board';
  setCalendarViewMode: (mode: 'day-grouped' | 'week-board') => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  bookedStudentsInSlots: Array<{ id: string; name: string; color: any }>;
  getSlotStudentPastelColor: (slot: TimeSlot) => any;
  isLoading: boolean;
  filterByViewingWeek: boolean;
  setFilterByViewingWeek: (v: boolean) => void;
  actionSlotId: string | null;
  onJumpToNextWeek: () => void;
  onAutoScheduleViewingWeek: () => void;
  onOpenSingleSlotForDate: (dateStr: string) => void;
  onAssign: (slot: TimeSlot) => void;
  onCancelBooking: (slot: TimeSlot) => void;
  onDeleteSlot: (slotId: string) => void;
}

export const BookingSlotsView: React.FC<BookingSlotsViewProps> = ({
  isPending,
  slots,
  totalSlotsCount,
  filteredSlots,
  groupedSlotsByDate,
  nextWeekSlotsCount,
  stats,
  viewingWeek,
  nextWeek,
  filterStatus,
  setFilterStatus,
  filterDate,
  setFilterDate,
  calendarViewMode,
  setCalendarViewMode,
  searchQuery,
  setSearchQuery,
  bookedStudentsInSlots,
  getSlotStudentPastelColor,
  isLoading,
  filterByViewingWeek,
  setFilterByViewingWeek,
  actionSlotId,
  onJumpToNextWeek,
  onAutoScheduleViewingWeek,
  onOpenSingleSlotForDate,
  onAssign,
  onCancelBooking,
  onDeleteSlot,
}) => {
  const assignButton = (slot: TimeSlot) =>
    canReserve(slot) ? (
      <button
        type="button"
        disabled={actionSlotId === slot.id}
        onClick={(event) => {
          event.stopPropagation();
          onAssign(slot);
        }}
        title="Đặt trước cho một học viên"
        className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2 py-1.5 text-xs font-black text-teal-800 hover:bg-teal-100 disabled:opacity-50"
      >
        <UserCheck size={14} /> Đặt trước
      </button>
    ) : (
      <span className="text-xs font-bold text-slate-500">Đã qua</span>
    );
  return (
    <div className="bg-white rounded-[28px] p-6 sm:p-8 border-2 border-slate-200 border-b-[6px] border-b-slate-300 shadow-sm space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200">
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setFilterStatus('all');
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                filterStatus === 'all'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả ({stats.total})
            </button>
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setFilterStatus('available');
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                filterStatus === 'available' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Còn trống ({stats.available})
            </button>
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setFilterStatus('booked');
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                filterStatus === 'booked' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Đã đặt ({stats.booked})
            </button>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 border-2 border-slate-200 rounded-xl px-3 py-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-700 outline-none"
            />
            {filterDate && (
              <button
                type="button"
                onClick={() => setFilterDate('')}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center bg-teal-50/80 p-1 rounded-2xl border border-teal-200">
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setCalendarViewMode('day-grouped');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                calendarViewMode === 'day-grouped' ? 'bg-teal-700 text-white shadow-xs' : 'text-teal-800 hover:bg-teal-100/60'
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
                calendarViewMode === 'week-board' ? 'bg-teal-700 text-white shadow-xs' : 'text-teal-800 hover:bg-teal-100/60'
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              <span>Bảng Lịch Tuần (T2-CN)</span>
            </button>
          </div>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Tìm theo tên học viên, ghi chú..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border-2 border-slate-200 rounded-xl text-xs font-bold focus:bg-white focus:outline-none focus:border-indigo-500 transition-all"
          />
        </div>
      </div>

      {/* Google Calendar Student Color Legend */}
      {bookedStudentsInSlots.length > 0 && (
        <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-slate-50 via-indigo-50/40 to-purple-50/40 border-2 border-indigo-100/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs">
          <div className="flex items-center gap-2 text-indigo-950 font-black text-xs shrink-0">
            <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <span>Đồng Bộ Màu Google Calendar:</span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {bookedStudentsInSlots.map((st) => (
              <div
                key={st.id}
                className="session-tint px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 border shadow-2xs transition-all"
                style={sessionColors(st.color)}
              >
                <span className="w-2.5 h-2.5 rounded-full ring-1 ring-white shadow-xs" style={{ backgroundColor: st.color.hex }} />
                <span className="font-black">{st.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Content */}
      {isLoading ? (
        <div className="py-16 text-center text-slate-400 space-y-3">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-emerald-600" />
          <p className="text-sm font-bold">Đang tải danh sách lịch học thời gian thực...</p>
        </div>
      ) : filteredSlots.length === 0 ? (
        <div
          className={`py-14 text-center border-2 border-dashed rounded-[24px] p-6 space-y-3 ${
            totalSlotsCount > 0 ? 'border-amber-300 bg-amber-50/30' : 'border-slate-200 bg-slate-50/50'
          }`}
        >
          <Calendar className={`w-12 h-12 mx-auto ${totalSlotsCount > 0 ? 'text-amber-500' : 'text-slate-300'}`} />
          <h3 className="text-base font-black text-slate-800">
            {totalSlotsCount > 0
              ? `Không có ca nào trong Tuần ${viewingWeek.weekNumber}`
              : 'Chưa có khung giờ dạy nào trong hệ thống'}
          </h3>
          <p className="text-slate-600 text-xs sm:text-sm max-w-md mx-auto">
            {totalSlotsCount > 0 ? (
              <>
                Dữ liệu của bạn được bảo vệ an toàn! Bạn hiện đang có{' '}
                <strong className="text-indigo-700 font-bold">{totalSlotsCount} ca dạy</strong> ở các tuần khác
                {nextWeekSlotsCount > 0 ? ` (Tuần ${nextWeek.weekNumber} có ${nextWeekSlotsCount} ca)` : ''}.
              </>
            ) : (
              `Hãy bấm "Lên mẫu Tuần ${viewingWeek.weekNumber}" bên dưới để hệ thống tự động sinh 24 ca dạy mẫu cho học viên đăng ký.`
            )}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            {nextWeekSlotsCount > 0 && viewingWeek.weekNumber !== nextWeek.weekNumber && (
              <button
                type="button"
                onClick={onJumpToNextWeek}
                className="px-4 py-2.5 rounded-xl text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" /> Chuyển sang Tuần {nextWeek.weekNumber} ({nextWeekSlotsCount} ca)
              </button>
            )}
            {filterByViewingWeek && totalSlotsCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setFilterByViewingWeek(false);
                }}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 active:scale-95 transition-all cursor-pointer shadow-xs"
              >
                Xem tất cả các tuần ({totalSlotsCount} ca)
              </button>
            )}
            <button
              type="button"
              onClick={onAutoScheduleViewingWeek}
              className="px-4 py-2.5 rounded-xl text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" /> Lên mẫu Tuần {viewingWeek.weekNumber} ngay (1 Click)
            </button>
          </div>
        </div>
      ) : calendarViewMode === 'week-board' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase text-teal-800 bg-teal-100 px-3 py-1 rounded-full border border-teal-200">
                Bảng Lịch Tuần (Thứ 2 ➔ Chủ Nhật)
              </span>
              <span className="text-xs font-bold text-slate-500">{viewingWeek.label}</span>
            </div>
            <span className="text-xs font-medium text-slate-400 italic">
              Các ngày sẽ tự động xuống hàng linh hoạt để hiển thị thông tin rõ nét nhất
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 min-[1850px]:grid-cols-7 gap-4 items-start">
            {viewingWeek.days.map((day) => {
              const daySlots = filteredSlots
                .filter((s) => s.date === day.dateStr)
                .sort((a, b) => a.startTime.localeCompare(b.startTime));
              const todayStr = new Date().toISOString().split('T')[0];
              const isToday = day.dateStr === todayStr;
              const bookedCount = daySlots.filter((s) => s.status === 'booked').length;
              const availableCount = daySlots.length - bookedCount;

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
                      {isToday ? (
                        <span className="text-[9px] font-black bg-white text-teal-800 px-2 py-0.5 rounded-md shadow-xs whitespace-nowrap">
                          HÔM NAY
                        </span>
                      ) : (
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap ${
                            day.isWeekend ? 'bg-amber-200/80 text-amber-900' : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {day.isWeekend ? 'Cuối tuần' : 'Ngày thường'}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <span className={`text-base font-black ${isToday ? 'text-teal-100' : 'text-slate-900'}`}>
                        {day.dateStr.split('-').slice(1).reverse().join('/')}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenSingleSlotForDate(day.dateStr)}
                        title={`Thêm ca vào ${day.dayName} (${day.dateStr})`}
                        className={`p-1.5 rounded-lg transition-transform active:scale-95 cursor-pointer ${
                          isToday
                            ? 'bg-white/20 hover:bg-white text-white hover:text-teal-800'
                            : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200 shadow-xs'
                        }`}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] font-bold opacity-90 flex-wrap">
                      <span>{daySlots.length} ca</span>
                      <span>•</span>
                      <span className={isToday ? 'text-teal-200' : 'text-emerald-700'}>{availableCount} trống</span>
                      {bookedCount > 0 && (
                        <>
                          <span>•</span>
                          <span className={isToday ? 'text-amber-200' : 'text-indigo-700'}>{bookedCount} đã đặt</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="p-2.5 space-y-2.5 flex-1 overflow-y-auto max-h-[520px]">
                    {daySlots.length === 0 ? (
                      <div className="py-8 text-center text-slate-400 space-y-2">
                        <p className="text-xs font-medium italic">Không có ca</p>
                        <button
                          type="button"
                          onClick={() => onOpenSingleSlotForDate(day.dateStr)}
                          className="text-xs font-bold text-teal-700 hover:text-teal-900 bg-white hover:bg-teal-50 px-3 py-1.5 rounded-lg border border-teal-200 shadow-xs transition-colors cursor-pointer"
                        >
                          + Mở ca học
                        </button>
                      </div>
                    ) : (
                      daySlots.map((slot) => {
                        const isBooked = slot.status === 'booked';
                        const isBusy = actionSlotId === slot.id;
                        const studentColor = isBooked ? getSlotStudentPastelColor(slot) : null;

                        return (
                          <div
                            key={slot.id}
                            style={
                              isBooked && studentColor
                                ? { borderLeftColor: studentColor.hex, borderLeftWidth: '5px' }
                                : undefined
                            }
                            className={`p-3 rounded-xl border-2 transition-all flex flex-col justify-between gap-2 ${
                              isBooked
                                ? 'bg-gradient-to-br from-slate-50/80 to-white border-slate-200 border-b-[4px] border-b-slate-300 text-slate-900 shadow-xs'
                                : 'bg-white border-emerald-200 border-b-[4px] border-b-emerald-300 text-slate-800 hover:border-emerald-300 shadow-xs'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5 flex-wrap">
                              <span
                                className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wide whitespace-nowrap ${
                                  isBooked ? 'bg-slate-800 text-white' : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {isBooked ? 'Đã Đặt' : 'Trống'}
                              </span>
                              <span className="text-xs font-black text-slate-800 flex items-center gap-1 whitespace-nowrap">
                                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>
                                  {slot.startTime} - {slot.endTime}
                                </span>
                              </span>
                            </div>

                            {isBooked && studentColor && (
                              <div
                                className="session-tint p-2 rounded-xl text-xs space-y-0.5 border shadow-2xs transition-all"
                                style={sessionColors(studentColor)}
                              >
                                <div className="font-black flex items-center justify-between gap-1 truncate">
                                  <div className="flex items-center gap-1.5 truncate">
                                    <span
                                      className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs ring-1 ring-white"
                                      style={{ backgroundColor: studentColor.hex }}
                                    />
                                    <span className="truncate">
                                      {isPending(slot) ? 'Đặt trước · ' : ''}
                                      {slot.studentName || 'Học viên'}
                                    </span>
                                  </div>
                                  <span
                                    className="session-tint text-[9px] font-black px-1.5 py-0.5 rounded-full border shrink-0"
                                    style={sessionColors(studentColor, true)}
                                    title="Màu đồng bộ Google Calendar"
                                  >
                                    G-Cal
                                  </span>
                                </div>
                              </div>
                            )}

                            {slot.notes && (
                              <p className="text-xs text-slate-500 italic truncate font-medium">
                                {slot.notes}
                              </p>
                            )}

                            <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-slate-100">
                              {isBooked ? (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => onCancelBooking(slot)}
                                  title="Hủy đặt để mở lại ca"
                                  className="text-xs font-bold text-amber-700 hover:bg-amber-50 px-2 py-0.5 rounded border border-amber-200 transition-colors cursor-pointer"
                                >
                                  Mở lại
                                </button>
                              ) : (
                                assignButton(slot)
                              )}

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => onDeleteSlot(slot.id)}
                                title="Xóa ca"
                                className="text-slate-400 hover:text-rose-600 p-1 hover:bg-rose-50 rounded transition-colors cursor-pointer ml-auto"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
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
        <div className="space-y-6">
          {groupedSlotsByDate.map(({ dateStr, slots: daySlots }) => {
            const [y, m, d] = dateStr.split('-').map(Number);
            const dateObj = new Date(y, m - 1, d);
            const dayIndex = dateObj.getDay();
            const isWeekend = dayIndex === 0 || dayIndex === 6;
            const todayStr = new Date().toISOString().split('T')[0];
            const isToday = dateStr === todayStr;

            const bookedCount = daySlots.filter((s) => s.status === 'booked').length;
            const availableCount = daySlots.length - bookedCount;

            return (
              <div
                key={dateStr}
                className={`rounded-3xl border-2 transition-all p-5 sm:p-6 space-y-4 ${
                  isToday
                    ? 'bg-gradient-to-br from-teal-50/60 via-white to-slate-50/40 border-teal-300 border-b-[6px] border-b-teal-400 shadow-sm ring-2 ring-teal-200/50'
                    : isWeekend
                    ? 'bg-gradient-to-br from-amber-50/40 via-white to-slate-50/30 border-amber-200 border-b-[6px] border-b-amber-300 shadow-xs'
                    : 'bg-white border-slate-200 border-b-[6px] border-b-slate-300 shadow-xs'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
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
                      <span className="text-base font-black leading-tight">{pad2(d)}</span>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base sm:text-lg font-black text-slate-900">{formatVietnameseDate(dateStr)}</h3>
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
                          {isWeekend ? 'Cuối tuần (Áp dụng 7 ca)' : 'Ngày thường (Áp dụng 2 ca)'}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs font-bold text-slate-500 mt-1">
                        <span>Tổng {daySlots.length} ca</span>
                        <span>•</span>
                        <span className="text-emerald-700 flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                          {availableCount} ca còn trống
                        </span>
                        {bookedCount > 0 && (
                          <>
                            <span>•</span>
                            <span className="text-indigo-700 flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                              {bookedCount} ca đã đăng ký
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenSingleSlotForDate(dateStr)}
                      className="px-3.5 py-2 rounded-xl text-xs font-black text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5 text-teal-700" />
                      <span>Thêm ca vào ngày này</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {daySlots.map((slot) => {
                    const isBooked = slot.status === 'booked';
                    const isBusy = actionSlotId === slot.id;
                    const studentColor = isBooked ? getSlotStudentPastelColor(slot) : null;

                    return (
                      <div
                        key={slot.id}
                        style={
                          isBooked && studentColor
                            ? { borderLeftColor: studentColor.hex, borderLeftWidth: '5px' }
                            : undefined
                        }
                        className={`rounded-2xl p-4 border-2 transition-all flex flex-col justify-between relative overflow-hidden group ${
                          isBooked
                            ? 'bg-white border-slate-200 border-b-[5px] border-b-slate-300 hover:border-slate-300 shadow-xs'
                            : 'bg-white border-emerald-200 border-b-[5px] border-b-emerald-300 hover:border-emerald-300 shadow-xs'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                isBooked ? 'bg-slate-800 text-white shadow-xs' : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {isBooked ? (
                                <>
                                  <UserCheck className="w-3 h-3" /> Đã Đăng Ký
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="w-3 h-3" /> Còn Trống
                                </>
                              )}
                            </span>

                            <div className="text-xs font-black text-slate-800 flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-xl border border-slate-200/80">
                              <Clock className="w-3 h-3 text-slate-500" />
                              <span>
                                {slot.startTime} - {slot.endTime}
                              </span>
                            </div>
                          </div>

                          {isBooked && studentColor ? (
                            <div
                              className="session-tint p-3 rounded-xl border shadow-2xs mb-2.5 space-y-1.5 transition-all"
                              style={sessionColors(studentColor)}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <div className="text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                                  <Users className="w-3 h-3" /> Học viên đăng ký:
                                </div>
                                <span
                                  className="session-tint text-[9px] font-black px-1.5 py-0.5 rounded-full border shrink-0"
                                  style={sessionColors(studentColor, true)}
                                >
                                  Google Calendar
                                </span>
                              </div>
                              <div className="text-xs font-black flex items-center gap-2">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs ring-2 ring-white"
                                  style={{ backgroundColor: studentColor.hex }}
                                />
                                <span>{isPending(slot) ? 'Đặt trước · ' : ''}{slot.studentName || 'Học viên'}</span>
                              </div>
                              {slot.bookedAt && (
                                <div className="text-[9px] opacity-75 font-medium">
                                  Thời gian đặt: {new Date(slot.bookedAt).toLocaleTimeString('vi-VN')}{' '}
                                  {new Date(slot.bookedAt).toLocaleDateString('vi-VN')}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="p-2.5 bg-emerald-50/60 rounded-xl border border-emerald-100/80 mb-2.5 text-[11px] text-emerald-900 font-medium leading-relaxed">
                              Khung giờ đang mở. Học viên có thể đặt giữ chỗ trực tiếp trong cổng.
                            </div>
                          )}

                          {slot.notes && (
                            <p className="text-[11px] text-slate-500 italic mb-2.5 font-medium">Ghi chú: {slot.notes}</p>
                          )}
                        </div>

                        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                          {isBooked ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={(e) => {
                                e.stopPropagation();
                                onCancelBooking(slot);
                              }}
                              title="Hủy đặt lịch để mở lại cho học viên khác"
                              className="text-[11px] font-bold text-amber-700 hover:text-amber-900 hover:bg-amber-100/70 px-2 py-1 rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50 border border-amber-200 cursor-pointer"
                            >
                              {isBusy ? <RefreshCw className="w-3 h-3 animate-spin" /> : <X className="w-3 h-3" />}
                              <span>Hủy đặt (Mở lại)</span>
                            </button>
                          ) : (
                            assignButton(slot)
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteSlot(slot.id);
                            }}
                            title="Xóa vĩnh viễn khung giờ này"
                            className="text-xs font-bold text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50 ml-auto cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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
    </div>
  );
};
