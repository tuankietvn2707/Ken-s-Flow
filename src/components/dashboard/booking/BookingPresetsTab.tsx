import React from 'react';
import { ArrowRight, Clock, Moon, Plus, RotateCcw, Settings2, Sun, Trash2 } from 'lucide-react';
import { SlotPreset } from '../../../types/booking';
import { soundEffects } from '../../../utils/soundEffects';

interface BookingPresetsTabProps {
  weekdayPresets: SlotPreset[];
  weekendPresets: SlotPreset[];
  onResetToDefault: () => void;
  onGoToBatchTab: () => void;
  onTogglePreset: (type: 'weekday' | 'weekend', id: string) => void;
  onUpdatePresetTime: (
    type: 'weekday' | 'weekend',
    id: string,
    field: 'startTime' | 'endTime' | 'name',
    val: string
  ) => void;
  onAddPreset: (type: 'weekday' | 'weekend') => void;
  onDeletePreset: (type: 'weekday' | 'weekend', id: string) => void;
}

export const BookingPresetsTab: React.FC<BookingPresetsTabProps> = ({
  weekdayPresets,
  weekendPresets,
  onResetToDefault,
  onGoToBatchTab,
  onTogglePreset,
  onUpdatePresetTime,
  onAddPreset,
  onDeletePreset,
}) => {
  return (
    <div className="bg-white rounded-[28px] p-6 sm:p-8 border-2 border-slate-200 border-b-[6px] border-b-slate-300 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-black mb-2">
            <Settings2 className="w-3.5 h-3.5 text-amber-600" /> Tùy chỉnh danh mục ca dạy mẫu
          </div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">
            Cấu Hình Ca Dạy Mặc Định (Thứ 2-6 & Thứ 7-CN)
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5 max-w-2xl">
            Bạn có thể sửa giờ, bật/tắt hoặc thêm bớt các ca dạy theo nhu cầu thực tế. Cấu hình sẽ tự động áp dụng khi tạo hàng loạt cho học viên đăng ký.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetToDefault}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-95 transition-all flex items-center gap-1.5 border border-slate-300"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Khôi phục ban đầu
          </button>
          <button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              onGoToBatchTab();
            }}
            className="px-4 py-2.5 rounded-xl text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition-all flex items-center gap-1.5 border-b-2 border-emerald-800"
          >
            <span>Dùng Tạo Hàng Loạt</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Box Nhóm 1: Thứ 2 đến Thứ 6 */}
        <div className="bg-gradient-to-br from-indigo-50/50 via-white to-slate-50/40 rounded-[24px] p-5 sm:p-6 border-2 border-indigo-200 border-b-[6px] border-b-indigo-300 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-indigo-100 border border-indigo-200 flex items-center justify-center text-indigo-700 font-black shadow-xs">
                <Moon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-indigo-950">Từ Thứ 2 - Thứ 6</h3>
                <p className="text-xs text-indigo-700 font-semibold">
                  Mặc định: 2 ca dạy buổi tối ({weekdayPresets.filter((p) => p.enabled).length} ca đang bật)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onAddPreset('weekday')}
              className="px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-700 bg-indigo-100 hover:bg-indigo-200 active:scale-95 transition-all flex items-center gap-1 border border-indigo-200"
            >
              <Plus className="w-3.5 h-3.5" /> Thêm ca
            </button>
          </div>

          <div className="space-y-3 pt-2">
            {weekdayPresets.map((preset) => (
              <div
                key={preset.id}
                className={`p-3.5 rounded-2xl border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  preset.enabled
                    ? 'bg-white border-indigo-200 border-b-[4px] border-b-indigo-300 shadow-xs'
                    : 'bg-slate-50/80 border-slate-200 opacity-60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={preset.enabled}
                    onChange={() => onTogglePreset('weekday', preset.id)}
                    className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={preset.name}
                    onChange={(e) => onUpdatePresetTime('weekday', preset.id, 'name', e.target.value)}
                    className="w-20 font-black text-sm text-slate-800 bg-transparent border-b border-dashed border-slate-300 focus:border-indigo-500 outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 bg-slate-100 px-2.5 py-1.5 rounded-xl border border-slate-200">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="time"
                      value={preset.startTime}
                      onChange={(e) => onUpdatePresetTime('weekday', preset.id, 'startTime', e.target.value)}
                      className="bg-transparent text-xs font-bold text-slate-700 outline-none"
                    />
                    <span className="text-xs text-slate-400 font-bold">-</span>
                    <input
                      type="time"
                      value={preset.endTime}
                      onChange={(e) => onUpdatePresetTime('weekday', preset.id, 'endTime', e.target.value)}
                      className="bg-transparent text-xs font-bold text-slate-700 outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeletePreset('weekday', preset.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                    title="Xóa ca này"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Box Nhóm 2: Thứ 7 và Chủ Nhật */}
        <div className="bg-gradient-to-br from-amber-50/50 via-white to-orange-50/40 rounded-[24px] p-5 sm:p-6 border-2 border-amber-200 border-b-[6px] border-b-amber-300 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700 font-black shadow-xs">
                <Sun className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-amber-950">Thứ 7 & Chủ Nhật</h3>
                <p className="text-xs text-amber-700 font-semibold">
                  Mặc định: 7 ca dạy cả ngày ({weekendPresets.filter((p) => p.enabled).length} ca đang bật)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onAddPreset('weekend')}
              className="px-3 py-1.5 rounded-xl text-xs font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 active:scale-95 transition-all flex items-center gap-1 border border-amber-200"
            >
              <Plus className="w-3.5 h-3.5" /> Thêm ca
            </button>
          </div>

          <div className="space-y-2.5 pt-2 max-h-[460px] overflow-y-auto pr-1">
            {weekendPresets.map((preset) => (
              <div
                key={preset.id}
                className={`p-3 rounded-2xl border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  preset.enabled
                    ? 'bg-white border-amber-200 border-b-[4px] border-b-amber-300 shadow-xs'
                    : 'bg-slate-50/80 border-slate-200 opacity-60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={preset.enabled}
                    onChange={() => onTogglePreset('weekend', preset.id)}
                    className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={preset.name}
                    onChange={(e) => onUpdatePresetTime('weekend', preset.id, 'name', e.target.value)}
                    className="w-20 font-black text-sm text-slate-800 bg-transparent border-b border-dashed border-slate-300 focus:border-amber-500 outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 bg-slate-100 px-2.5 py-1.5 rounded-xl border border-slate-200">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="time"
                      value={preset.startTime}
                      onChange={(e) => onUpdatePresetTime('weekend', preset.id, 'startTime', e.target.value)}
                      className="bg-transparent text-xs font-bold text-slate-700 outline-none"
                    />
                    <span className="text-xs text-slate-400 font-bold">-</span>
                    <input
                      type="time"
                      value={preset.endTime}
                      onChange={(e) => onUpdatePresetTime('weekend', preset.id, 'endTime', e.target.value)}
                      className="bg-transparent text-xs font-bold text-slate-700 outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeletePreset('weekend', preset.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                    title="Xóa ca này"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
