import React from 'react';
import { Calendar, CheckCircle2, UserCheck, Users } from 'lucide-react';
import { soundEffects } from '../../../utils/soundEffects';
import { TetBentoDecor, TetIconBlossomBadge } from '../TetBentoDecor';

interface BookingBentoStatsGridProps {
  isTetTheme?: boolean;
  stats: {
    total: number;
    available: number;
    booked: number;
    fillRate: number;
  };
  totalSlotsCount: number;
  viewingWeekSlotsCount: number;
  viewingWeekNumber: number;
  totalBookedAllWeeks: number;
  filterByViewingWeek: boolean;
  onShowAllWeeks: () => void;
}

export const BookingBentoStatsGrid: React.FC<BookingBentoStatsGridProps> = ({
  isTetTheme = false,
  stats,
  totalSlotsCount,
  viewingWeekSlotsCount,
  viewingWeekNumber,
  totalBookedAllWeeks,
  filterByViewingWeek,
  onShowAllWeeks,
}) => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
      <div
        className={`bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-[26px] border-2 border-slate-200 border-b-[4px] sm:border-b-[6px] border-b-slate-300 shadow-xs hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden group ${
          isTetTheme ? 'tet-kpi tet-kpi-gold' : 'hover:border-slate-300 hover:border-b-slate-400'
        }`}
      >
        {isTetTheme && <TetBentoDecor variant="mai-bird" compact />}
        <div className="flex items-center justify-between relative z-10">
          <span
            className={`text-[11px] sm:text-xs font-black uppercase tracking-wider ${
              isTetTheme ? 'text-[#97500e]' : 'text-slate-500'
            }`}
          >
            Tổng Số Ca
          </span>
          <div
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl border flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform relative ${
              isTetTheme
                ? 'bg-gradient-to-br from-[#c97e1b] to-[#9b510b] border-[#f4d48b]/70 text-[#fff8dc]'
                : 'bg-slate-100 border-slate-200 text-slate-700'
            }`}
          >
            {isTetTheme && <TetIconBlossomBadge variant="mai" className="w-4 h-4" />}
            <Calendar className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </div>
        </div>
        <div
          className={`mt-2 sm:mt-3 text-xl sm:text-3xl font-black tracking-tight flex items-baseline gap-1.5 relative z-10 ${
            isTetTheme ? 'text-[#97500e]' : 'text-slate-900'
          }`}
        >
          <span>{stats.total}</span>
          {filterByViewingWeek && totalSlotsCount > viewingWeekSlotsCount && (
            <span className={`text-xs font-bold ${isTetTheme ? 'text-[#7c5b44]' : 'text-slate-400'}`}>
              / {totalSlotsCount} ca
            </span>
          )}
        </div>
        <p className={`text-xs mt-1 font-medium relative z-10 ${isTetTheme ? 'text-[#7c5b44]' : 'text-slate-400'}`}>
          {filterByViewingWeek ? `Ca trong Tuần ${viewingWeekNumber}` : 'Tất cả ca dạy'}
          {filterByViewingWeek && totalSlotsCount > viewingWeekSlotsCount && (
            <span
              onClick={() => {
                soundEffects.playClick();
                onShowAllWeeks();
              }}
              className={`${isTetTheme ? 'text-[#aa291c]' : 'text-teal-600'} hover:underline cursor-pointer block font-bold mt-0.5`}
            >
              (Bấm xem tất cả {totalSlotsCount} ca)
            </span>
          )}
        </p>
      </div>

      <div
        className={`bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-[26px] border-2 border-emerald-200 border-b-[4px] sm:border-b-[6px] border-b-emerald-300 shadow-xs hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden group ${
          isTetTheme ? 'tet-kpi tet-kpi-jade' : 'hover:border-emerald-300 hover:border-b-emerald-400'
        }`}
      >
        {isTetTheme && <TetBentoDecor variant="garden-swallow" compact />}
        <div className="flex items-center justify-between relative z-10">
          <span
            className={`text-[11px] sm:text-xs font-black uppercase tracking-wider ${
              isTetTheme ? 'text-[#146554]' : 'text-emerald-700'
            }`}
          >
            Còn Trống
          </span>
          <div
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl border flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform relative ${
              isTetTheme
                ? 'bg-gradient-to-br from-[#146554] to-[#0f4d40] border-[#8fd3b3]/60 text-[#fff4cf]'
                : 'bg-emerald-100 border-emerald-200 text-emerald-700'
            }`}
          >
            {isTetTheme && <TetIconBlossomBadge variant="dao" className="w-4 h-4" />}
            <CheckCircle2 className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </div>
        </div>
        <div
          className={`mt-2 sm:mt-3 text-xl sm:text-3xl font-black tracking-tight relative z-10 ${
            isTetTheme ? 'text-[#146554]' : 'text-emerald-600'
          }`}
        >
          {stats.available}
        </div>
        <p
          className={`hidden sm:block text-xs mt-1 font-medium relative z-10 ${
            isTetTheme ? 'text-[#7c5b44]' : 'text-emerald-600/70'
          }`}
        >
          Chờ học viên chọn
        </p>
      </div>

      <div
        className={`bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-[26px] border-2 border-indigo-200 border-b-[4px] sm:border-b-[6px] border-b-indigo-300 shadow-xs hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden group ${
          isTetTheme ? 'tet-kpi tet-kpi-ruby' : 'hover:border-indigo-300 hover:border-b-indigo-400'
        }`}
      >
        {isTetTheme && <TetBentoDecor variant="dao-lantern" compact />}
        <div className="flex items-center justify-between relative z-10">
          <span
            className={`text-[11px] sm:text-xs font-black uppercase tracking-wider ${
              isTetTheme ? 'text-[#aa291c]' : 'text-indigo-700'
            }`}
          >
            Đã Chọn
          </span>
          <div
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl border flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform relative ${
              isTetTheme
                ? 'bg-gradient-to-br from-[#c32b19] to-[#9b1b12] border-[#f2c47d]/60 text-[#ffefb8]'
                : 'bg-indigo-100 border-indigo-200 text-indigo-700'
            }`}
          >
            {isTetTheme && <TetIconBlossomBadge variant="lantern" className="w-4 h-4" />}
            <UserCheck className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </div>
        </div>
        <div
          className={`mt-2 sm:mt-3 text-xl sm:text-3xl font-black tracking-tight relative z-10 ${
            isTetTheme ? 'text-[#aa291c]' : 'text-indigo-600'
          }`}
        >
          {stats.booked}
        </div>
        <p
          className={`text-xs mt-1 font-medium relative z-10 ${
            isTetTheme ? 'text-[#7c5b44]' : 'text-indigo-600/70'
          }`}
        >
          Đã có học viên
          {totalBookedAllWeeks > stats.booked && (
            <span className={`${isTetTheme ? 'text-[#aa291c]' : 'text-indigo-700'} font-bold block mt-0.5`}>
              (Tổng {totalBookedAllWeeks} ca các tuần)
            </span>
          )}
        </p>
      </div>

      <div
        className={`bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-[26px] border-2 border-amber-200 border-b-[4px] sm:border-b-[6px] border-b-amber-300 shadow-xs hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden group ${
          isTetTheme ? 'tet-kpi tet-kpi-amber' : 'hover:border-amber-300 hover:border-b-amber-400'
        }`}
      >
        {isTetTheme && <TetBentoDecor variant="spring-meadow" compact />}
        <div className="flex items-center justify-between relative z-10">
          <span
            className={`text-[11px] sm:text-xs font-black uppercase tracking-wider ${
              isTetTheme ? 'text-[#8e4511]' : 'text-amber-700'
            }`}
          >
            Tỷ Lệ Đặt
          </span>
          <div
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl border flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform relative ${
              isTetTheme
                ? 'bg-gradient-to-br from-[#c97e1b] to-[#9b510b] border-[#f4d48b]/70 text-[#fff8dc]'
                : 'bg-amber-100 border-amber-200 text-amber-700'
            }`}
          >
            {isTetTheme && <TetIconBlossomBadge variant="mai" className="w-4 h-4" />}
            <Users className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </div>
        </div>
        <div
          className={`mt-2 sm:mt-3 text-xl sm:text-3xl font-black tracking-tight relative z-10 ${
            isTetTheme ? 'text-[#8e4511]' : 'text-slate-900'
          }`}
        >
          {stats.fillRate}%
        </div>
        <div
          className={`w-full h-2 sm:h-2.5 rounded-full mt-1.5 sm:mt-2 overflow-hidden border relative z-10 ${
            isTetTheme ? 'bg-[#f8e7c4] border-[#e7c488]' : 'bg-slate-100 border-slate-200/50'
          }`}
        >
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              isTetTheme
                ? 'bg-gradient-to-r from-[#aa291c] via-[#d97706] to-[#146554]'
                : 'bg-gradient-to-r from-emerald-500 to-teal-600'
            }`}
            style={{ width: `${stats.fillRate}%` }}
          ></div>
        </div>
      </div>
    </div>
  );
};
