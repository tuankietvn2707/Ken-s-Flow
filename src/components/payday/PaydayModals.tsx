import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar as CalendarIcon, CalendarDays, Clock, Sun, Sunset, X } from 'lucide-react';
import { WorkCheckIn } from '../../types';
import { CalendarDayInfo } from './paydayUtils';

interface PaydayModalsProps {
  showSettingsModal: boolean;
  setShowSettingsModal: (val: boolean) => void;
  paydayDay: number;
  setPaydayDay: (day: number) => void;

  isBatchModalOpen: boolean;
  setIsBatchModalOpen: (val: boolean) => void;
  selectedMonth: string;
  batchShiftType: 'morning' | 'afternoon' | 'full_day';
  setBatchShiftType: (val: 'morning' | 'afternoon' | 'full_day') => void;
  selectedBatchDates: string[];
  onSelectAllWorkDays: () => void;
  onClearBatchSelection: () => void;
  firstDayOffset: number;
  monthCalendarDays: CalendarDayInfo[];
  checkIns: WorkCheckIn[];
  onToggleBatchDate: (dateStr: string) => void;
  batchWorkType: 'company' | 'ot' | 'remote' | 'teaching';
  setBatchWorkType: (val: 'company' | 'ot' | 'remote' | 'teaching') => void;
  onBatchSaveCheckIn: () => void;

  isCheckInModalOpen: boolean;
  setIsCheckInModalOpen: (val: boolean) => void;
  editingCheckIn: WorkCheckIn | null;
  formDate: string;
  setFormDate: (val: string) => void;
  formShiftType: 'morning' | 'afternoon' | 'full_day';
  setFormShiftType: (val: 'morning' | 'afternoon' | 'full_day') => void;
  formCheckInTime: string;
  setFormCheckInTime: (val: string) => void;
  formCheckOutTime: string;
  setFormCheckOutTime: (val: string) => void;
  formHoursWorked: string;
  setFormHoursWorked: (val: string) => void;
  formWorkType: 'company' | 'ot' | 'remote' | 'teaching';
  setFormWorkType: (val: 'company' | 'ot' | 'remote' | 'teaching') => void;
  formNotes: string;
  setFormNotes: (val: string) => void;
  onSaveCheckIn: (e: React.FormEvent) => void;
}

export const PaydayModals: React.FC<PaydayModalsProps> = ({
  showSettingsModal,
  setShowSettingsModal,
  paydayDay,
  setPaydayDay,
  isBatchModalOpen,
  setIsBatchModalOpen,
  selectedMonth,
  batchShiftType,
  setBatchShiftType,
  selectedBatchDates,
  onSelectAllWorkDays,
  onClearBatchSelection,
  firstDayOffset,
  monthCalendarDays,
  checkIns,
  onToggleBatchDate,
  batchWorkType,
  setBatchWorkType,
  onBatchSaveCheckIn,
  isCheckInModalOpen,
  setIsCheckInModalOpen,
  editingCheckIn,
  formDate,
  setFormDate,
  formShiftType,
  setFormShiftType,
  formCheckInTime,
  setFormCheckInTime,
  formCheckOutTime,
  setFormCheckOutTime,
  formHoursWorked,
  setFormHoursWorked,
  formWorkType,
  setFormWorkType,
  formNotes,
  setFormNotes,
  onSaveCheckIn,
}) => {
  if (typeof document === 'undefined') return null;

  return (
    <>
      {createPortal(
        <AnimatePresence>
          {showSettingsModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-md bg-white rounded-[28px] p-6 shadow-2xl border-4 border-slate-200 text-slate-900 my-auto"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-amber-100 text-amber-700 rounded-2xl">
                      <CalendarIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-black">Cài Đặt Ngày Nhận Lương</h3>
                      <p className="text-xs font-medium text-slate-500">Mặc định: Ngày 10 mỗi tháng</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowSettingsModal(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4 my-4">
                  <label className="block text-xs font-black uppercase text-slate-500">Chọn ngày nhận lương:</label>
                  <div className="grid grid-cols-4 gap-2">
                    {[1, 5, 10, 15, 20, 25, 28, 30].map((d) => (
                      <button
                        key={d}
                        onClick={() => setPaydayDay(d)}
                        className={`py-2.5 px-2 rounded-xl font-black text-xs border-2 border-b-4 transition-all cursor-pointer ${
                          paydayDay === d
                            ? 'bg-amber-400 border-amber-600 border-b-amber-800 text-amber-950 scale-102'
                            : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        Ngày {d}
                      </button>
                    ))}
                  </div>

                  <div className="pt-1">
                    <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                      Hoặc nhập ngày tùy chỉnh (1-31):
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      value={paydayDay}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (!isNaN(val) && val >= 1 && val <= 31) setPaydayDay(val);
                      }}
                      className="w-full px-4 py-2.5 rounded-xl border-2 border-slate-200 font-extrabold outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <button
                  onClick={() => setShowSettingsModal(false)}
                  className="w-full py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 border-2 border-amber-600 border-b-4 text-amber-950 font-black cursor-pointer shadow-sm transition-transform active:scale-95"
                >
                  Lưu Thay Đổi
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {createPortal(
        <AnimatePresence>
          {isBatchModalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-lg bg-white rounded-[28px] p-6 shadow-2xl border-4 border-slate-200 text-slate-900 max-h-[90vh] overflow-y-auto my-auto"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-amber-100 text-amber-800 rounded-2xl">
                      <CalendarDays className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-black">Chọn Nhiều Ngày Để Check-in</h3>
                      <p className="text-xs font-medium text-slate-500">Tháng {selectedMonth} (Lịch T2-T7)</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsBatchModalOpen(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4 mb-4">
                  <div>
                    <label className="block text-xs font-black uppercase text-slate-500 mb-2">Chọn Ca Làm Việc:</label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setBatchShiftType('morning')}
                        className={`p-2.5 rounded-xl border-2 border-b-4 font-black text-xs flex flex-col items-center gap-1 cursor-pointer transition-all ${
                          batchShiftType === 'morning'
                            ? 'bg-amber-100 border-amber-500 text-amber-900 scale-102'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Sun className="w-4 h-4 text-amber-600" />
                        <span>Ca Sáng (4h)</span>
                        <span className="text-[10px] text-slate-500 font-normal">07:30 - 11:30</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setBatchShiftType('afternoon')}
                        className={`p-2.5 rounded-xl border-2 border-b-4 font-black text-xs flex flex-col items-center gap-1 cursor-pointer transition-all ${
                          batchShiftType === 'afternoon'
                            ? 'bg-orange-100 border-orange-500 text-orange-900 scale-102'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Sunset className="w-4 h-4 text-orange-600" />
                        <span>Ca Chiều (4h)</span>
                        <span className="text-[10px] text-slate-500 font-normal">12:30 - 16:30</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setBatchShiftType('full_day')}
                        className={`p-2.5 rounded-xl border-2 border-b-4 font-black text-xs flex flex-col items-center gap-1 cursor-pointer transition-all ${
                          batchShiftType === 'full_day'
                            ? 'bg-emerald-100 border-emerald-500 text-emerald-900 scale-102'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Clock className="w-4 h-4 text-emerald-600" />
                        <span>Cả 2 Ca (8h)</span>
                        <span className="text-[10px] text-slate-500 font-normal">07:30 - 16:30</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-black text-slate-700">
                      Đã chọn: <span className="text-emerald-700 font-black">{selectedBatchDates.length} ngày</span>
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={onSelectAllWorkDays}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px] hover:bg-emerald-100 cursor-pointer"
                      >
                        Chọn Tất Cả T2-T7
                      </button>
                      <button
                        type="button"
                        onClick={onClearBatchSelection}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 border border-slate-200 font-bold text-[11px] hover:bg-slate-200 cursor-pointer"
                      >
                        Bỏ Chọn
                      </button>
                    </div>
                  </div>

                  <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-3">
                    <div className="grid grid-cols-7 gap-1 text-center font-black text-[11px] text-slate-500 mb-2">
                      <span>T2</span>
                      <span>T3</span>
                      <span>T4</span>
                      <span>T5</span>
                      <span>T6</span>
                      <span>T7</span>
                      <span className="text-rose-500">CN</span>
                    </div>

                    <div className="grid grid-cols-7 gap-1">
                      {Array.from({ length: firstDayOffset }).map((_, idx) => (
                        <div key={`empty-${idx}`} className="aspect-square rounded-xl bg-slate-100/50 pointer-events-none" />
                      ))}

                      {monthCalendarDays.map((d) => {
                        const isSelected = selectedBatchDates.includes(d.dateStr);
                        const hasExistingCheckIn = checkIns.some((c) => c.date === d.dateStr);

                        return (
                          <button
                            key={d.dateStr}
                            type="button"
                            onClick={() => onToggleBatchDate(d.dateStr)}
                            className={`aspect-square rounded-xl text-xs font-extrabold flex flex-col items-center justify-center relative transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-500 text-white border-2 border-emerald-700 shadow-sm scale-102'
                                : d.isSunday
                                ? 'bg-rose-50 text-rose-400 border border-rose-100 hover:bg-rose-100'
                                : 'bg-white text-slate-800 border border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <span>{d.dayNumber}</span>
                            {hasExistingCheckIn && !isSelected && (
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 absolute bottom-1"></span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase text-slate-500 mb-1">Loại công việc:</label>
                    <select
                      value={batchWorkType}
                      onChange={(e) => setBatchWorkType(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 font-extrabold outline-none text-xs"
                    >
                      <option value="company">Đi làm công ty (T2-T7)</option>
                      <option value="ot">OT / Tăng ca</option>
                      <option value="remote">Làm từ xa (Remote)</option>
                      <option value="teaching">Dạy học / Dự án</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsBatchModalOpen(false)}
                    className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-black text-xs cursor-pointer hover:bg-slate-200"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={onBatchSaveCheckIn}
                    disabled={selectedBatchDates.length === 0}
                    className={`flex-1 py-2.5 rounded-xl text-white font-black text-xs border-2 border-b-4 cursor-pointer shadow-sm transition-transform active:scale-95 ${
                      selectedBatchDates.length === 0
                        ? 'bg-slate-300 border-slate-400 cursor-not-allowed opacity-60'
                        : 'bg-emerald-600 hover:bg-emerald-500 border-emerald-800'
                    }`}
                  >
                    Ghi Nhận ({selectedBatchDates.length} Ngày)
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {createPortal(
        <AnimatePresence>
          {isCheckInModalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-md bg-white rounded-[28px] p-6 shadow-2xl border-4 border-slate-200 text-slate-900 my-auto"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-2xl">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-black">
                        {editingCheckIn ? 'Sửa Check-in Ca Làm' : 'Ghi Nhận 1 Ca Làm Việc'}
                      </h3>
                      <p className="text-xs font-medium text-slate-500">Tùy chọn Ca Sáng, Ca Chiều hoặc Cả Ngày</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsCheckInModalOpen(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={onSaveCheckIn} className="space-y-4">
                  <div>
                    <label className="block text-xs font-black uppercase text-slate-500 mb-1">Ngày làm việc:</label>
                    <input
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      required
                      className="w-full px-4 py-2.5 rounded-xl border-2 border-slate-200 font-extrabold outline-none focus:border-emerald-500 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase text-slate-500 mb-1">Ca làm việc:</label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setFormShiftType('morning')}
                        className={`p-2 rounded-xl border-2 font-black text-xs flex items-center justify-center gap-1 cursor-pointer ${
                          formShiftType === 'morning'
                            ? 'bg-amber-100 border-amber-500 text-amber-900'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                      >
                        <Sun className="w-3.5 h-3.5 text-amber-600" />
                        <span>Sáng (4h)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormShiftType('afternoon')}
                        className={`p-2 rounded-xl border-2 font-black text-xs flex items-center justify-center gap-1 cursor-pointer ${
                          formShiftType === 'afternoon'
                            ? 'bg-orange-100 border-orange-500 text-orange-900'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                      >
                        <Sunset className="w-3.5 h-3.5 text-orange-600" />
                        <span>Chiều (4h)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormShiftType('full_day')}
                        className={`p-2 rounded-xl border-2 font-black text-xs flex items-center justify-center gap-1 cursor-pointer ${
                          formShiftType === 'full_day'
                            ? 'bg-emerald-100 border-emerald-500 text-emerald-900'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Cả 2 Ca (8h)</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                        Giờ vào (Check-in):
                      </label>
                      <input
                        type="time"
                        value={formCheckInTime}
                        onChange={(e) => setFormCheckInTime(e.target.value)}
                        required
                        className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 font-extrabold outline-none text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                        Giờ ra (Check-out):
                      </label>
                      <input
                        type="time"
                        value={formCheckOutTime}
                        onChange={(e) => setFormCheckOutTime(e.target.value)}
                        required
                        className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 font-extrabold outline-none text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                        Tổng số giờ làm:
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        max="24"
                        value={formHoursWorked}
                        onChange={(e) => setFormHoursWorked(e.target.value)}
                        required
                        className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 font-extrabold outline-none text-sm text-emerald-700"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-black uppercase text-slate-500 mb-1">Loại công việc:</label>
                      <select
                        value={formWorkType}
                        onChange={(e) => setFormWorkType(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 font-extrabold outline-none text-xs"
                      >
                        <option value="company">Đi làm công ty (T2-T7)</option>
                        <option value="ot">OT / Làm thêm giờ</option>
                        <option value="remote">Làm từ xa (Remote)</option>
                        <option value="teaching">Dạy học / Dự án</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                      Ghi chú (Tùy chọn):
                    </label>
                    <input
                      type="text"
                      placeholder="VD: Ca sáng, họp dự án..."
                      value={formNotes}
                      onChange={(e) => setFormNotes(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border-2 border-slate-200 font-bold outline-none text-xs"
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsCheckInModalOpen(false)}
                      className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-black text-xs cursor-pointer hover:bg-slate-200"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs border-2 border-emerald-600 border-b-4 cursor-pointer shadow-sm active:scale-95 transition-transform"
                    >
                      {editingCheckIn ? 'Cập Nhật' : 'Lưu Check-in'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
};
