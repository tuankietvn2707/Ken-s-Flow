import React from 'react';
import { BarChart2, CalendarDays, Clock, Edit3, Plus, Sun, Sunset, Trash2 } from 'lucide-react';
import { WorkCheckIn } from '../../types';
import { MonthlyWorkStats } from './paydayUtils';

interface PaydayCheckInTabProps {
  selectedMonth: string;
  setSelectedMonth: (val: string) => void;
  monthlyStats: MonthlyWorkStats;
  monthFilteredCheckIns: WorkCheckIn[];
  onOpenBatchModal: () => void;
  onOpenCheckInModal: (entry?: WorkCheckIn) => void;
  onDeleteCheckIn: (id: string) => void;
}

export const PaydayCheckInTab: React.FC<PaydayCheckInTabProps> = ({
  selectedMonth,
  setSelectedMonth,
  monthlyStats,
  monthFilteredCheckIns,
  onOpenBatchModal,
  onOpenCheckInModal,
  onDeleteCheckIn,
}) => {
  return (
    <div className="relative z-10 pt-6 space-y-5">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white/15 backdrop-blur-md p-4 rounded-2xl border border-white/20">
        <div className="flex items-center gap-2">
          <BarChart2 className="w-5 h-5 text-yellow-300" />
          <span className="text-sm font-black uppercase tracking-wider text-white">Tháng Thống Kê:</span>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-white text-slate-900 font-extrabold text-xs px-3 py-1.5 rounded-xl border border-slate-300 outline-none cursor-pointer"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={onOpenBatchModal}
            className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs border-2 border-amber-600 border-b-4 shadow-sm flex items-center gap-1.5 cursor-pointer transition-transform duration-150 active:scale-95"
          >
            <CalendarDays className="w-4 h-4" />
            <span>Chọn Nhiều Ngày</span>
          </button>

          <button
            onClick={() => onOpenCheckInModal()}
            className="px-3.5 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black text-xs border-2 border-yellow-600 border-b-4 shadow-sm flex items-center gap-1.5 cursor-pointer transition-transform duration-150 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm 1 Ngày</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white/95 text-slate-900 p-4 rounded-2xl border-2 border-slate-200 border-b-4 shadow-sm">
          <div className="text-[11px] font-extrabold uppercase text-slate-500 tracking-wider">Tổng Giờ Làm</div>
          <div className="text-2xl font-black text-emerald-700 mt-1">
            {monthlyStats.totalHours} <span className="text-xs text-slate-500">giờ</span>
          </div>
          <div className="text-[10px] font-bold text-slate-500 mt-1">
            Chỉ tiêu: {monthlyStats.targetMonthlyHours}h/tháng
          </div>
        </div>

        <div className="bg-white/95 text-slate-900 p-4 rounded-2xl border-2 border-slate-200 border-b-4 shadow-sm">
          <div className="text-[11px] font-extrabold uppercase text-slate-500 tracking-wider">Số Ngày Check-in</div>
          <div className="text-2xl font-black text-sky-700 mt-1">
            {monthlyStats.daysCheckedIn} / {monthlyStats.totalWorkDaysInMonth}{' '}
            <span className="text-xs text-slate-500">ngày</span>
          </div>
          <div className="text-[10px] font-bold text-sky-600 mt-1">Lịch T2 - T7</div>
        </div>

        <div className="bg-white/95 text-slate-900 p-4 rounded-2xl border-2 border-slate-200 border-b-4 shadow-sm">
          <div className="text-[11px] font-extrabold uppercase text-slate-500 tracking-wider">TB Giờ / Ngày</div>
          <div className="text-2xl font-black text-purple-700 mt-1">
            {monthlyStats.avgHoursPerDay} <span className="text-xs text-slate-500">giờ/ngày</span>
          </div>
          <div className="text-[10px] font-bold text-purple-600 mt-1">Chuẩn 8.0h/ngày</div>
        </div>

        <div className="bg-white/95 text-slate-900 p-4 rounded-2xl border-2 border-slate-200 border-b-4 shadow-sm">
          <div className="text-[11px] font-extrabold uppercase text-slate-500 tracking-wider">Giờ Làm Thêm (OT)</div>
          <div className="text-2xl font-black text-amber-700 mt-1">
            {monthlyStats.otHours} <span className="text-xs text-slate-500">giờ</span>
          </div>
          <div className="text-[10px] font-bold text-amber-600 mt-1">Tăng ca / Dự án</div>
        </div>
      </div>

      <div className="bg-white text-slate-900 rounded-2xl p-4 border-2 border-slate-200 shadow-sm">
        <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-3 flex items-center justify-between">
          <span>Lịch Sử Check-in Tháng {selectedMonth}</span>
          <span className="text-emerald-600 font-bold">{monthFilteredCheckIns.length} ca ghi nhận</span>
        </h4>

        {monthFilteredCheckIns.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs font-semibold">
            Chưa có dữ liệu check-in trong tháng {selectedMonth}. Hãy nhấn "Chọn Nhiều Ngày" hoặc "Check-in Cả Ngày"
            nhé!
          </div>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {monthFilteredCheckIns.map((item) => (
              <div
                key={item.id}
                className="p-3 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs font-bold transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center justify-center shrink-0">
                    {item.shiftType === 'morning' ? (
                      <Sun className="w-4 h-4 text-amber-600" />
                    ) : item.shiftType === 'afternoon' ? (
                      <Sunset className="w-4 h-4 text-orange-600" />
                    ) : (
                      <Clock className="w-4 h-4 text-emerald-700" />
                    )}
                  </div>
                  <div>
                    <div className="text-slate-900 font-extrabold flex items-center gap-2 flex-wrap">
                      <span>
                        {new Date(item.date).toLocaleDateString('vi-VN', {
                          weekday: 'short',
                          day: '2-digit',
                          month: '2-digit',
                        })}
                      </span>

                      <span
                        className={`px-2 py-0.2 rounded-md text-[10px] font-extrabold uppercase ${
                          item.shiftType === 'morning'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : item.shiftType === 'afternoon'
                            ? 'bg-orange-100 text-orange-800 border border-orange-200'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {item.shiftType === 'morning'
                          ? 'Ca Sáng (4h)'
                          : item.shiftType === 'afternoon'
                          ? 'Ca Chiều (4h)'
                          : 'Cả 2 Ca (8h)'}
                      </span>

                      <span
                        className={`px-2 py-0.2 rounded-md text-[10px] uppercase ${
                          item.workType === 'ot'
                            ? 'bg-amber-100 text-amber-800'
                            : item.workType === 'teaching'
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-slate-200 text-slate-800'
                        }`}
                      >
                        {item.workType === 'ot' ? 'OT' : item.workType === 'teaching' ? 'Dạy học' : 'Công ty'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                      {item.checkInTime} - {item.checkOutTime} ({item.hoursWorked} giờ) {item.notes && `• ${item.notes}`}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => onOpenCheckInModal(item)}
                    className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-200 cursor-pointer"
                    title="Sửa"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onDeleteCheckIn(item.id)}
                    className="p-1.5 text-rose-500 hover:text-rose-700 rounded-lg hover:bg-rose-50 cursor-pointer"
                    title="Xóa"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
