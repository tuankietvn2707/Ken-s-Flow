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
  isTetTheme?: boolean;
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
  isTetTheme = false,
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
    <div
      className={`rounded-2xl sm:rounded-[28px] p-3.5 sm:p-6 border-2 border-b-[4px] sm:border-b-[6px] shadow-sm space-y-3 sm:space-y-4 relative overflow-hidden ${
        isTetTheme
          ? 'bg-gradient-to-b from-[#fffdf7] to-[#fff7e6] border-[#eacfa7] border-b-[#d6a965] shadow-[0_8px_22px_rgba(153,41,19,0.06)]'
          : 'bg-white border-teal-200 border-b-teal-300'
      }`}
    >
      {isTetTheme && (
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#aa291c] via-[#e7ae5e] to-[#146554]" />
      )}
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3 ${
          isTetTheme ? 'border-[#f0dcb9]' : 'border-slate-100'
        }`}
      >
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-black uppercase ${
                isTetTheme
                  ? 'bg-[#fff2d4] text-[#9b2116] border-[#e7ae5e]'
                  : 'bg-teal-50 text-teal-800 border-teal-200'
              }`}
            >
              <CalendarCheck className={`w-3 h-3 ${isTetTheme ? 'text-[#c32b19]' : 'text-teal-600'}`} /> Theo Tuần
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                viewingWeek.weekNumber === currentWeek.weekNumber
                  ? isTetTheme
                    ? 'bg-[#e1f4e7] text-[#146554] border border-[#b6dec9]'
                    : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : viewingWeek.weekNumber === nextWeek.weekNumber
                    ? isTetTheme
                      ? 'bg-[#ffe8de] text-[#aa291c] border border-[#f6c4b1]'
                      : 'bg-indigo-100 text-indigo-800 border border-indigo-300'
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
          <h2
            className={`text-base sm:text-xl font-black tracking-tight ${
              isTetTheme ? 'text-[#8c1d13]' : 'text-slate-900'
            }`}
          >
            {viewingWeek.label}
          </h2>
        </div>

        <div
          className={`flex items-center justify-between sm:justify-end gap-1 w-full sm:w-auto p-1 rounded-xl sm:rounded-2xl border ${
            isTetTheme ? 'bg-[#fff3d6] border-[#e7c488]' : 'bg-slate-100 border-slate-200'
          }`}
        >
          <button
            type="button"
            onClick={onPrevWeek}
            title="Xem tuần trước"
            className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl active:scale-95 font-bold border transition-all flex items-center justify-center shrink-0 cursor-pointer ${
              isTetTheme
                ? 'bg-[#fffdf7] hover:bg-[#ffebb8] text-[#8c1d13] border-[#e7c488]'
                : 'bg-white hover:bg-slate-200 text-slate-700 border-slate-200'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onCurrentWeek}
            className={`flex-1 sm:flex-none px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-xs font-black transition-all border flex items-center gap-1.5 cursor-pointer ${
              viewingWeek.weekNumber === currentWeek.weekNumber
                ? isTetTheme
                  ? 'bg-gradient-to-b from-[#c32b19] to-[#a11d14] text-[#fff7dc] border-[#7c160e] shadow-xs'
                  : 'bg-teal-700 text-white border-teal-800 shadow-xs'
                : isTetTheme
                  ? 'bg-[#fffdf7] text-[#6d3914] border-[#e7c488] hover:bg-[#fff2d2]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span>Tuần này (T{currentWeek.weekNumber})</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                viewingWeek.weekNumber === currentWeek.weekNumber
                  ? 'bg-white/20 text-white'
                  : currentWeekSlotsCount > 0
                    ? isTetTheme
                      ? 'bg-[#e1f4e7] text-[#146554]'
                      : 'bg-teal-100 text-teal-800'
                    : 'bg-slate-100 text-slate-500'
              }`}
            >
              {currentWeekSlotsCount} ca
            </span>
          </button>

          <button
            type="button"
            onClick={onJumpToNextWeek}
            className={`flex-1 sm:flex-none px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-xs font-black transition-all border flex items-center gap-1.5 cursor-pointer ${
              viewingWeek.weekNumber === nextWeek.weekNumber
                ? isTetTheme
                  ? 'bg-gradient-to-b from-[#146554] to-[#0f4d40] text-[#fff7dc] border-[#0c3f34] shadow-xs'
                  : 'bg-indigo-700 text-white border-indigo-800 shadow-xs'
                : isTetTheme
                  ? 'bg-[#fffdf7] text-[#146554] border-[#b6dec9] hover:bg-[#e8f6ed]'
                  : 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50'
            }`}
          >
            <span>Tuần sau (T{nextWeek.weekNumber})</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                viewingWeek.weekNumber === nextWeek.weekNumber
                  ? 'bg-white/20 text-white'
                  : nextWeekSlotsCount > 0
                    ? isTetTheme
                      ? 'bg-[#ffe8de] text-[#aa291c] font-black'
                      : 'bg-indigo-100 text-indigo-800 font-black'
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
            className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl active:scale-95 font-bold border transition-all flex items-center justify-center shrink-0 cursor-pointer ${
              isTetTheme
                ? 'bg-[#fffdf7] hover:bg-[#ffebb8] text-[#8c1d13] border-[#e7c488]'
                : 'bg-white hover:bg-slate-200 text-slate-700 border-slate-200'
            }`}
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
                className={`px-3.5 py-2 active:scale-95 text-white font-black text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                  isTetTheme ? 'bg-[#aa291c] hover:bg-[#8c1d13]' : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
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
            className={`px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs font-black active:scale-95 transition-all shadow-xs border-2 border-b-4 flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer ${
              isTetTheme
                ? 'text-[#fff7dc] bg-gradient-to-b from-[#1a7a64] to-[#146554] hover:from-[#1f8c73] hover:to-[#17705d] border-[#8fd3b3] border-b-[#0c3f34]'
                : 'text-white bg-emerald-600 hover:bg-emerald-700 border-emerald-500 border-b-emerald-800'
            }`}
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
            className={`px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs font-bold active:scale-95 transition-all border flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer ${
              isTetTheme
                ? 'text-[#7c4314] bg-[#fff4d8] hover:bg-[#ffe8b6] border-[#e7c488]'
                : 'text-slate-700 bg-slate-100 hover:bg-slate-200 border-slate-300'
            }`}
            title="Xóa các ca học của những tuần trước đó đã chốt"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isTetTheme ? 'text-[#97500e]' : 'text-slate-500'}`} />
            <span>Dọn ca cũ</span>
          </button>

          {viewingWeekSlotsCount > 0 && (
            <button
              type="button"
              disabled={isCleaningOldSlots}
              onClick={onCleanViewingWeekSlots}
              className={`col-span-2 sm:col-span-1 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs font-bold active:scale-95 transition-all border flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer ${
                isTetTheme
                  ? 'text-[#aa291c] bg-[#ffe8de] hover:bg-[#ffd8c8] border-[#f6c4b1]'
                  : 'text-rose-700 bg-rose-50 hover:bg-rose-100 border-rose-200'
              }`}
              title="Xóa tất cả ca thuộc tuần đang xem để sắp xếp lại"
            >
              <Trash2 className={`w-3.5 h-3.5 ${isTetTheme ? 'text-[#c32b19]' : 'text-rose-500'}`} />
              <span>Xóa ({viewingWeekSlotsCount} ca)</span>
            </button>
          )}
        </div>

        <label
          className={`flex items-center justify-between sm:justify-start gap-2 cursor-pointer px-3 py-2 rounded-xl border transition-colors w-full sm:w-auto text-xs font-bold ${
            isTetTheme
              ? 'bg-[#fff6e2] hover:bg-[#ffefc8] border-[#e7c488] text-[#6d3914]'
              : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
          }`}
        >
          <span>
            Chỉ xem Tuần {viewingWeek.weekNumber} ({viewingWeekSlotsCount} ca)
            {totalSlotsCount > viewingWeekSlotsCount && (
              <span className={`${isTetTheme ? 'text-[#9a7154]' : 'text-slate-400'} font-normal ml-1`}>
                / Tổng {totalSlotsCount} ca
              </span>
            )}
          </span>
          <input
            type="checkbox"
            checked={filterByViewingWeek}
            onChange={(e) => {
              soundEffects.playClick();
              setFilterByViewingWeek(e.target.checked);
            }}
            className={`w-4 h-4 rounded ${
              isTetTheme
                ? 'accent-[#aa291c] text-[#aa291c] border-[#e7ae5e] focus:ring-[#aa291c]'
                : 'text-teal-600 border-slate-300 focus:ring-teal-500'
            }`}
          />
        </label>
      </div>
    </div>
  );
};
