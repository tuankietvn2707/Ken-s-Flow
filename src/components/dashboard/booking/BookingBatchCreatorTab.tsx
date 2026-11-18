import React from 'react';
import { CalendarPlus, Check, RefreshCw, Sliders, Sparkles, X } from 'lucide-react';
import { SlotPreset } from '../../../types/booking';
import { WeekInfo } from '../../../utils/bookingScheduleUtils';
import { soundEffects } from '../../../utils/soundEffects';

interface PlannedBatchSlot {
  date: string;
  startTime: string;
  endTime: string;
  label: string;
  isWeekend: boolean;
}

interface BookingBatchCreatorTabProps {
  batchDates: string[];
  setBatchDates: React.Dispatch<React.SetStateAction<string[]>>;
  batchWeeks: WeekInfo[];
  batchMode: 'smart' | 'manual';
  setBatchMode: (mode: 'smart' | 'manual') => void;
  weekdayPresets: SlotPreset[];
  weekendPresets: SlotPreset[];
  manualSelectedPresets: string[];
  setManualSelectedPresets: React.Dispatch<React.SetStateAction<string[]>>;
  plannedBatchSlots: PlannedBatchSlot[];
  isSubmittingBatch: boolean;
  onQuickSelectDates: (type: 'week1' | 'week2' | 'weekdays' | 'weekend' | 'all' | 'clear') => void;
  onToggleBatchDate: (dateStr: string) => void;
  onCreateBatch: () => void;
  onCancel: () => void;
  onGoToPresets: () => void;
}

export const BookingBatchCreatorTab: React.FC<BookingBatchCreatorTabProps> = ({
  batchDates,
  setBatchDates,
  batchWeeks,
  batchMode,
  setBatchMode,
  weekdayPresets,
  weekendPresets,
  manualSelectedPresets,
  setManualSelectedPresets,
  plannedBatchSlots,
  isSubmittingBatch,
  onQuickSelectDates,
  onToggleBatchDate,
  onCreateBatch,
  onCancel,
  onGoToPresets,
}) => {
  return (
    <div className="bg-white rounded-[28px] p-6 sm:p-8 border-2 border-slate-200 border-b-[6px] border-b-slate-300 shadow-sm space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-black mb-2">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Công cụ mở lịch dạy thần tốc
          </div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">Tạo Hàng Loạt Khung Giờ Mẫu Tự Động</h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
            Chọn các ngày cần mở lịch. Hệ thống tự động phân loại Thứ 2-6 (2 ca tối) và Thứ 7-CN (7 ca cả ngày) cực kỳ chính xác.
          </p>
        </div>
        <button
          onClick={() => {
            soundEffects.playClick();
            onCancel();
          }}
          className="text-slate-400 hover:text-slate-600 p-2"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Bước 1: Chọn ngày áp dụng */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <label className="text-sm font-black text-slate-800 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs">
              1
            </span>
            <span>Chọn các ngày áp dụng ({batchDates.length} ngày đã chọn):</span>
          </label>

          <div className="flex items-center gap-1.5 flex-wrap">
            {batchWeeks[0] && (
              <button
                type="button"
                onClick={() => onQuickSelectDates('week1')}
                className="px-2.5 py-1 rounded-xl text-xs font-bold bg-teal-50 text-teal-800 hover:bg-teal-100 border border-teal-200 transition-colors"
              >
                Tuần này ({batchWeeks[0].days[0]?.shortName}-{batchWeeks[0].days[6]?.shortName})
              </button>
            )}
            {batchWeeks[1] && (
              <button
                type="button"
                onClick={() => onQuickSelectDates('week2')}
                className="px-2.5 py-1 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-800 hover:bg-indigo-100 border border-indigo-200 transition-colors"
              >
                Tuần sau (T{batchWeeks[1].weekNumber})
              </button>
            )}
            <button
              type="button"
              onClick={() => onQuickSelectDates('weekdays')}
              className="px-2.5 py-1 rounded-xl text-xs font-bold bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 transition-colors"
            >
              Tất cả T2 - T6
            </button>
            <button
              type="button"
              onClick={() => onQuickSelectDates('weekend')}
              className="px-2.5 py-1 rounded-xl text-xs font-bold bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 transition-colors"
            >
              Tất cả T7 & CN
            </button>
            <button
              type="button"
              onClick={() => onQuickSelectDates('all')}
              className="px-2.5 py-1 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300 transition-colors"
            >
              Cả 2 tuần (14 ngày)
            </button>
            {batchDates.length > 0 && (
              <button
                type="button"
                onClick={() => onQuickSelectDates('clear')}
                className="px-2.5 py-1 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              >
                Bỏ chọn ({batchDates.length})
              </button>
            )}
          </div>
        </div>

        <div className="space-y-3.5">
          {batchWeeks.map((week, wIdx) => {
            const weekDates = week.days.map((d) => d.dateStr);
            const isAllWeekSelected = weekDates.every((d) => batchDates.includes(d));

            return (
              <div
                key={week.startDateStr}
                className="p-4 rounded-3xl bg-slate-50/80 border-2 border-slate-200/80 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/60 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-xl text-xs font-black uppercase tracking-wider ${
                        wIdx === 0 ? 'bg-teal-700 text-white' : 'bg-indigo-700 text-white'
                      }`}
                    >
                      {wIdx === 0 ? 'Tuần Đang Xem' : 'Tuần Kế Tiếp'}
                    </span>
                    <span className="text-sm font-black text-slate-900">{week.label}</span>
                    <span className="text-[11px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded-lg border border-slate-200">
                      (Thứ 2 ➔ Chủ Nhật)
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundEffects.playClick();
                      if (isAllWeekSelected) {
                        setBatchDates((prev) => prev.filter((d) => !weekDates.includes(d)));
                      } else {
                        setBatchDates((prev) => Array.from(new Set([...prev, ...weekDates])));
                      }
                    }}
                    className={`text-xs font-bold px-3 py-1 rounded-xl border transition-colors cursor-pointer ${
                      isAllWeekSelected
                        ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {isAllWeekSelected ? '✕ Bỏ chọn tuần này' : '✓ Chọn trọn tuần này (7 ngày)'}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                  {week.days.map((day) => {
                    const isSelected = batchDates.includes(day.dateStr);
                    return (
                      <button
                        key={day.dateStr}
                        type="button"
                        onClick={() => onToggleBatchDate(day.dateStr)}
                        className={`py-3 px-2 rounded-2xl text-xs font-black border-2 transition-all text-center relative cursor-pointer ${
                          isSelected
                            ? day.isWeekend
                              ? 'bg-amber-500 text-white border-amber-600 border-b-[5px] border-b-amber-700 shadow-sm -translate-y-0.5'
                              : 'bg-emerald-600 text-white border-emerald-700 border-b-[5px] border-b-emerald-800 shadow-sm -translate-y-0.5'
                            : day.isWeekend
                            ? 'bg-amber-50/70 text-amber-900 border-amber-200/90 border-b-[4px] border-b-amber-300 hover:bg-amber-100/70'
                            : 'bg-white text-slate-700 border-slate-200 border-b-[4px] border-b-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span
                            className={`text-[9px] uppercase font-black px-1.5 py-0.5 rounded-md ${
                              isSelected
                                ? 'bg-black/20 text-white'
                                : day.isWeekend
                                ? 'bg-amber-200/80 text-amber-900'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {day.isWeekend ? 'Cuối tuần' : 'Ngày thường'}
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <div className="text-sm font-black">{day.label}</div>
                        <div className="text-[10px] opacity-75 mt-0.5 font-medium">{day.dateStr}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bước 2: Chế độ áp dụng ca */}
      <div className="space-y-3">
        <label className="text-sm font-black text-slate-800 flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs">
            2
          </span>
          <span>Quy tắc sinh ca dạy:</span>
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            onClick={() => {
              soundEffects.playClick();
              setBatchMode('smart');
            }}
            className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3.5 ${
              batchMode === 'smart'
                ? 'bg-emerald-50/70 border-emerald-500 border-b-[5px] border-b-emerald-600 text-emerald-950 shadow-xs'
                : 'bg-white border-slate-200 border-b-[4px] border-b-slate-300 hover:bg-slate-50 text-slate-700'
            }`}
          >
            <div
              className={`p-2 rounded-xl border mt-0.5 ${
                batchMode === 'smart'
                  ? 'bg-emerald-600 text-white border-emerald-700'
                  : 'bg-slate-100 text-slate-500 border-slate-200'
              }`}
            >
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="font-black text-sm">Tự động theo loại ngày (Khuyên dùng)</span>
                {batchMode === 'smart' && <Check className="w-4 h-4 text-emerald-700 stroke-[3]" />}
              </div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                • <strong>T2 - T6:</strong> Áp dụng các ca tối (18h-19h30, 19h30-21h).
                <br />• <strong>Thứ 7 & CN:</strong> Áp dụng 7 ca dạy cả ngày (từ 8h đến 21h).
              </p>
            </div>
          </div>

          <div
            onClick={() => {
              soundEffects.playClick();
              setBatchMode('manual');
              if (manualSelectedPresets.length === 0) {
                setManualSelectedPresets([...weekdayPresets, ...weekendPresets].map((p) => p.id));
              }
            }}
            className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3.5 ${
              batchMode === 'manual'
                ? 'bg-indigo-50/70 border-indigo-500 border-b-[5px] border-b-indigo-600 text-indigo-950 shadow-xs'
                : 'bg-white border-slate-200 border-b-[4px] border-b-slate-300 hover:bg-slate-50 text-slate-700'
            }`}
          >
            <div
              className={`p-2 rounded-xl border mt-0.5 ${
                batchMode === 'manual'
                  ? 'bg-indigo-600 text-white border-indigo-700'
                  : 'bg-slate-100 text-slate-500 border-slate-200'
              }`}
            >
              <Sliders className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="font-black text-sm">Chọn thủ công từng ca</span>
                {batchMode === 'manual' && <Check className="w-4 h-4 text-indigo-700 stroke-[3]" />}
              </div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Tùy ý tích chọn các ca cụ thể cần áp dụng cho tất cả những ngày đã chọn bên trên.
              </p>
            </div>
          </div>
        </div>

        {batchMode === 'manual' && (
          <div className="p-4 rounded-2xl bg-slate-50 border-2 border-slate-200 space-y-3 mt-3 animate-in fade-in duration-200">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Tích chọn các ca cần áp dụng:</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {[...weekdayPresets, ...weekendPresets].map((p) => {
                const isChecked = manualSelectedPresets.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer text-xs font-bold transition-all ${
                      isChecked
                        ? 'bg-white text-indigo-950 border-indigo-300 shadow-xs'
                        : 'bg-white/60 text-slate-500 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {
                          soundEffects.playClick();
                          setManualSelectedPresets((prev) =>
                            prev.includes(p.id) ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                          );
                        }}
                        className="w-3.5 h-3.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                      />
                      <span>
                        {p.name} ({p.applicableFor === 'weekday' ? 'T2-6' : 'T7-CN'})
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {p.startTime}-{p.endTime}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {batchDates.length > 0 && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-teal-50/70 to-emerald-50/70 border-2 border-teal-200 border-b-[5px] border-b-teal-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-600 text-white flex items-center justify-center font-black text-base shadow-xs shrink-0">
              {plannedBatchSlots.length}
            </div>
            <div>
              <h4 className="text-sm font-black text-teal-950">Sẵn sàng tạo {plannedBatchSlots.length} khung giờ trống</h4>
              <p className="text-xs text-teal-700 font-medium mt-0.5">
                Áp dụng cho {batchDates.length} ngày đã chọn theo cấu hình mặc định của bạn.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                onGoToPresets();
              }}
              className="px-3 py-2 rounded-xl text-xs font-bold text-teal-800 bg-white hover:bg-teal-50 border border-teal-200 transition-colors"
            >
              Điều chỉnh giờ ca
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
        <button
          type="button"
          onClick={() => {
            soundEffects.playClick();
            onCancel();
          }}
          className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 transition-colors"
        >
          Hủy
        </button>
        <button
          type="button"
          disabled={isSubmittingBatch || batchDates.length === 0 || plannedBatchSlots.length === 0}
          onClick={onCreateBatch}
          className="px-6 py-3 rounded-2xl text-sm font-black text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition-all shadow-md border-2 border-emerald-500 border-b-[5px] border-b-emerald-800 disabled:opacity-50 disabled:pointer-events-none flex items-center gap-2"
        >
          {isSubmittingBatch ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" /> Đang tạo khung giờ...
            </>
          ) : (
            <>
              <CalendarPlus className="w-4 h-4" /> Mở {plannedBatchSlots.length} Khung Giờ Cho Học Viên
            </>
          )}
        </button>
      </div>
    </div>
  );
};
