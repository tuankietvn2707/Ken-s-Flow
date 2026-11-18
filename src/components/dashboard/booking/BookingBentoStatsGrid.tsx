import React from 'react';
import { Calendar, CheckCircle2, UserCheck, Users } from 'lucide-react';
import { soundEffects } from '../../../utils/soundEffects';

interface BookingBentoStatsGridProps {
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
      <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-[26px] border-2 border-slate-200 border-b-[4px] sm:border-b-[6px] border-b-slate-300 shadow-xs hover:border-slate-300 hover:border-b-slate-400 hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden group">
        <div className="flex items-center justify-between">
          <span className="text-[11px] sm:text-xs font-black text-slate-500 uppercase tracking-wider">
            Tổng Số Ca
          </span>
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 shadow-xs group-hover:scale-110 transition-transform">
            <Calendar className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 text-xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-baseline gap-1.5">
          <span>{stats.total}</span>
          {filterByViewingWeek && totalSlotsCount > viewingWeekSlotsCount && (
            <span className="text-xs font-bold text-slate-400">/ {totalSlotsCount} ca</span>
          )}
        </div>
        <p className="text-xs text-slate-400 mt-1 font-medium">
          {filterByViewingWeek ? `Ca trong Tuần ${viewingWeekNumber}` : 'Tất cả ca dạy'}
          {filterByViewingWeek && totalSlotsCount > viewingWeekSlotsCount && (
            <span
              onClick={() => {
                soundEffects.playClick();
                onShowAllWeeks();
              }}
              className="text-teal-600 hover:underline cursor-pointer block font-bold mt-0.5"
            >
              (Bấm xem tất cả {totalSlotsCount} ca)
            </span>
          )}
        </p>
      </div>

      <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-[26px] border-2 border-emerald-200 border-b-[4px] sm:border-b-[6px] border-b-emerald-300 shadow-xs hover:border-emerald-300 hover:border-b-emerald-400 hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden group">
        <div className="flex items-center justify-between">
          <span className="text-[11px] sm:text-xs font-black text-emerald-700 uppercase tracking-wider">
            Còn Trống
          </span>
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 shadow-xs group-hover:scale-110 transition-transform">
            <CheckCircle2 className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 text-xl sm:text-3xl font-black text-emerald-600 tracking-tight">
          {stats.available}
        </div>
        <p className="hidden sm:block text-xs text-emerald-600/70 mt-1 font-medium">
          Chờ học viên chọn
        </p>
      </div>

      <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-[26px] border-2 border-indigo-200 border-b-[4px] sm:border-b-[6px] border-b-indigo-300 shadow-xs hover:border-indigo-300 hover:border-b-indigo-400 hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden group">
        <div className="flex items-center justify-between">
          <span className="text-[11px] sm:text-xs font-black text-indigo-700 uppercase tracking-wider">
            Đã Chọn
          </span>
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl bg-indigo-100 border border-indigo-200 flex items-center justify-center text-indigo-700 shadow-xs group-hover:scale-110 transition-transform">
            <UserCheck className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 text-xl sm:text-3xl font-black text-indigo-600 tracking-tight">
          {stats.booked}
        </div>
        <p className="text-xs text-indigo-600/70 mt-1 font-medium">
          Đã có học viên
          {totalBookedAllWeeks > stats.booked && (
            <span className="text-indigo-700 font-bold block mt-0.5">
              (Tổng {totalBookedAllWeeks} ca các tuần)
            </span>
          )}
        </p>
      </div>

      <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-[26px] border-2 border-amber-200 border-b-[4px] sm:border-b-[6px] border-b-amber-300 shadow-xs hover:border-amber-300 hover:border-b-amber-400 hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden group">
        <div className="flex items-center justify-between">
          <span className="text-[11px] sm:text-xs font-black text-amber-700 uppercase tracking-wider">
            Tỷ Lệ Đặt
          </span>
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700 shadow-xs group-hover:scale-110 transition-transform">
            <Users className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
          {stats.fillRate}%
        </div>
        <div className="w-full bg-slate-100 h-2 sm:h-2.5 rounded-full mt-1.5 sm:mt-2 overflow-hidden border border-slate-200/50">
          <div
            className="bg-gradient-to-r from-emerald-500 to-teal-600 h-full rounded-full transition-all duration-700"
            style={{ width: `${stats.fillRate}%` }}
          ></div>
        </div>
      </div>
    </div>
  );
};
