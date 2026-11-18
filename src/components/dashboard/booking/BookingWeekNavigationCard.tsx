import React from 'react';
import {
  Calendar,
  Trash2,
  AlertCircle,
  RefreshCw,
  CalendarCheck,
  Sparkles,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { BookingSystemConfig } from '../../../types/booking';
import { soundEffects } from '../../../utils/soundEffects';

interface WeekMeta {
  weekNumber: number;
  label: string;
  startDateStr: string;
  endDateStr: string;
}

interface BookingWeekNavigationCardProps {
  viewingWeek: WeekMeta;
  currentWeek: WeekMeta;
  nextWeek: WeekMeta;
  totalSlotsCount: number;
  viewingWeekSlotsCount: number;
  currentWeekSlotsCount: number;
  nextWeekSlotsCount: number;
  bookingConfig: BookingSystemConfig;
  filterByViewingWeek: boolean;
  setFilterByViewingWeek: (val: boolean) => void;
  isAutoSchedulingWeek: boolean;
  isCleaningOldSlots: boolean;
  onPrevWeek: () => void;
  onCurrentWeek: () => void;
  onJumpToNextWeek: () => void;
  onNextWeek: () => void;
  onAutoScheduleViewingWeek: () => void;
  onCleanPastClosedSlots: () => void;
  onCleanViewingWeekSlots: () => void;
}

export const BookingWeekNavigationCard: React.FC<BookingWeekNavigationCardProps> = ({
  viewingWeek,
  currentWeek,
  nextWeek,
  totalSlotsCount,
  viewingWeekSlotsCount,
  currentWeekSlotsCount,
  nextWeekSlotsCount,
  bookingConfig,
  filterByViewingWeek,
  setFilterByViewingWeek,
  isAutoSchedulingWeek,
  isCleaningOldSlots,
  onPrevWeek,
  onCurrentWeek,
  onJumpToNextWeek,
  onNextWeek,
  onAutoScheduleViewingWeek,
  onCleanPastClosedSlots,
  onCleanViewingWeekSlots,
}) => {
  return (
    <div className="bg-white rounded-2xl sm:rounded-[28px] p-3.5 sm:p-6 border-2 border-teal-200 border-b-[4px] sm:border-b-[6px] border-b-teal-300 shadow-sm space-y-3 sm:space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-black uppercase">
              <CalendarCheck className="w-3 h-3 text-teal-600" /> Theo Tuần
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                viewingWeek.weekNumber === currentWeek.weekNumber
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : viewingWeek.weekNumber === nextWeek.weekNumber
                    ? 'bg-indigo-100 text-indigo-800 border border-indigo-300'
                    : viewingWeek.weekNumber < currentWeek.weekNumber
                      ? 'bg-slate-100 text-slate-600 border border-slate-200'
                      : 'bg-amber-100 text-amber-800 border border-amber-300'
              }`}
            >
              {viewingWeek.weekNumber === currentWeek.weekNumber
                ? 'Tuần hiện tại'
                : viewingWeek.weekNumber === nextWeek.weekNumber
                  ? 'Tuần kế tiếp'
                  : viewingWeek.weekNumber < currentWeek.weekNumber
                    ? 'Tuần đã qua'
                    : 'Tuần tương lai'}
            </span>
          </div>
          <h2 className="text-base sm:text-xl font-black text-slate-900 tracking-tight">
            {viewingWeek.label}
          </h2>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-1 w-full sm:w-auto bg-slate-100 p-1 rounded-xl sm:rounded-2xl border border-slate-200">
          <button
            type="button"
            onClick={onPrevWeek}
            title="Xem tuần trước"
            className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-white hover:bg-slate-200 active:scale-95 text-slate-700 font-bold border border-slate-200 transition-all flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onCurrentWeek}
            className={`flex-1 sm:flex-none px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-xs font-black transition-all border flex items-center gap-1.5 ${
              viewingWeek.weekNumber === currentWeek.weekNumber
                ? 'bg-teal-700 text-white border-teal-800 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span>Tuần này (T{currentWeek.weekNumber})</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                viewingWeek.weekNumber === currentWeek.weekNumber
                  ? 'bg-white/20 text-white'
                  : currentWeekSlotsCount > 0
                    ? 'bg-teal-100 text-teal-800'
                    : 'bg-slate-100 text-slate-500'
              }`}
            >
              {currentWeekSlotsCount} ca
            </span>
          </button>

          <button
            type="button"
            onClick={onJumpToNextWeek}
            className={`flex-1 sm:flex-none px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-xs font-black transition-all border flex items-center gap-1.5 ${
              viewingWeek.weekNumber === nextWeek.weekNumber
                ? 'bg-indigo-700 text-white border-indigo-800 shadow-xs'
                : 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50'
            }`}
          >
            <span>Tuần sau (T{nextWeek.weekNumber})</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                viewingWeek.weekNumber === nextWeek.weekNumber
                  ? 'bg-white/20 text-white'
                  : nextWeekSlotsCount > 0
                    ? 'bg-indigo-100 text-indigo-800 font-black'
                    : 'bg-slate-100 text-slate-500'
              }`}
            >
              {nextWeekSlotsCount} ca
            </span>
          </button>

          <button
            type="button"
            onClick={onNextWeek}
            title="Xem tuần tiếp theo"
            className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-white hover:bg-slate-200 active:scale-95 text-slate-700 font-bold border border-slate-200 transition-all flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {totalSlotsCount > 0 && viewingWeekSlotsCount === 0 && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-300/80 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-950 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="font-black text-xs sm:text-sm text-amber-900">
                Tuần {viewingWeek.weekNumber} ({viewingWeek.startDateStr} - {viewingWeek.endDateStr}
                ) chưa có ca nào
              </div>
              <div className="text-[11px] sm:text-xs text-amber-800 mt-0.5">
                Dữ liệu của bạn được bảo vệ an toàn! Hệ thống ghi nhận bạn đang có{' '}
                <span className="font-black text-amber-950 underline">
                  {totalSlotsCount} ca dạy
                </span>{' '}
                ở các tuần khác
                {nextWeekSlotsCount > 0
                  ? ` (trong đó có ${nextWeekSlotsCount} ca tại Tuần ${nextWeek.weekNumber})`
                  : ''}
                .
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {nextWeekSlotsCount > 0 && viewingWeek.weekNumber !== nextWeek.weekNumber && (
              <button
                type="button"
                onClick={onJumpToNextWeek}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-black text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>
                  Xem Tuần {nextWeek.weekNumber} ({nextWeekSlotsCount} ca) ngay →
                </span>
              </button>
            )}
            {filterByViewingWeek && (
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  setFilterByViewingWeek(false);
                }}
                className="px-3 py-2 bg-white hover:bg-slate-100 active:scale-95 text-slate-800 border border-slate-300 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
              >
                Xem tất cả ({totalSlotsCount} ca)
              </button>
            )}
          </div>
        </div>
      )}

      {bookingConfig.mode === 'manual_open_next' &&
        viewingWeek.weekNumber !== nextWeek.weekNumber &&
        viewingWeekSlotsCount > 0 && (
          <div className="bg-amber-50 border-2 border-amber-200 border-b-4 border-b-amber-300 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <div className="font-black text-xs">
                  Bạn đang mở đăng ký cho Tuần {nextWeek.weekNumber} ({nextWeek.startDateStr} -{' '}
                  {nextWeek.endDateStr})
                </div>
                <div className="text-[11px] text-amber-700">
                  Hiện tại bạn đang xem danh sách ca của Tuần {viewingWeek.weekNumber}. Chuyển sang
                  Tuần {nextWeek.weekNumber} để xem các ca học viên đã đăng ký cho tuần sau.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onJumpToNextWeek}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shrink-0 transition-all cursor-pointer shadow-xs"
            >
              Xem Tuần {nextWeek.weekNumber} ngay →
            </button>
          </div>
        )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-0.5">
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            disabled={isAutoSchedulingWeek}
            onClick={onAutoScheduleViewingWeek}
            className="px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition-all shadow-xs border-2 border-emerald-500 border-b-4 border-b-emerald-800 flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {isAutoSchedulingWeek ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Đang tạo...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Lên mẫu Tuần {viewingWeek.weekNumber}</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isCleaningOldSlots}
            onClick={onCleanPastClosedSlots}
            className="px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-95 transition-all border border-slate-300 flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
            title="Xóa các ca học của những tuần trước đó đã chốt"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Dọn ca cũ</span>
          </button>

          {viewingWeekSlotsCount > 0 && (
            <button
              type="button"
              disabled={isCleaningOldSlots}
              onClick={onCleanViewingWeekSlots}
              className="col-span-2 sm:col-span-1 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 active:scale-95 transition-all border border-rose-200 flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              title="Xóa tất cả ca thuộc tuần đang xem để sắp xếp lại"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
              <span>Xóa ({viewingWeekSlotsCount} ca)</span>
            </button>
          )}
        </div>

        <label className="flex items-center justify-between sm:justify-start gap-2 cursor-pointer bg-slate-50 hover:bg-slate-100 px-3 py-2 rounded-xl border border-slate-200 transition-colors w-full sm:w-auto text-xs font-bold text-slate-700">
          <span>
            Chỉ xem Tuần {viewingWeek.weekNumber} ({viewingWeekSlotsCount} ca)
            {totalSlotsCount > viewingWeekSlotsCount && (
              <span className="text-slate-400 font-normal ml-1">/ Tổng {totalSlotsCount} ca</span>
            )}
          </span>
          <input
            type="checkbox"
            checked={filterByViewingWeek}
            onChange={(e) => {
              soundEffects.playClick();
              setFilterByViewingWeek(e.target.checked);
            }}
            className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
          />
        </label>
      </div>
    </div>
  );
};
