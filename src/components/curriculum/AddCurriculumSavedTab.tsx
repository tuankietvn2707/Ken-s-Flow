import React from 'react';
import { Bookmark, Check, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../ui/Button';
import {
  CurriculumPreset,
  deleteSavedCurriculumTemplate,
  getSavedCurriculumTemplates,
} from './CurriculumPresets';

interface AddCurriculumSavedTabProps {
  savedPresets: CurriculumPreset[];
  setSavedPresets: (presets: CurriculumPreset[]) => void;
  selectedPresetId: string;
  setSelectedPresetId: (id: string) => void;
  onSwitchToCustom: () => void;
  onClose: () => void;
  onSubmit: () => void;
}

export const AddCurriculumSavedTab: React.FC<AddCurriculumSavedTabProps> = ({
  savedPresets,
  setSavedPresets,
  selectedPresetId,
  setSelectedPresetId,
  onSwitchToCustom,
  onClose,
  onSubmit,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider">
          Giáo trình bạn đã tạo & lưu lại ({savedPresets.length}):
        </label>
        <span className="text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100">
          Áp dụng nhanh cho học viên
        </span>
      </div>

      {savedPresets.length === 0 ? (
        <div className="p-8 text-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 space-y-2">
          <Bookmark className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-xs font-bold text-slate-700">Chưa có giáo trình nào được lưu trong Thư viện</p>
          <p className="text-[11px] text-slate-500 max-w-sm mx-auto leading-relaxed">
            Khi bạn tự soạn giáo trình hoặc dùng AI quét tài liệu, tích chọn{' '}
            <strong>"Lưu vào thư viện mẫu"</strong> để tái sử dụng ngay cho nhiều học viên khác mà không cần tạo lại.
          </p>
          <Button
            type="button"
            variant="outline"
            className="text-xs mt-2 rounded-xl"
            onClick={onSwitchToCustom}
          >
            <Plus className="w-3.5 h-3.5 mr-1" /> Soạn giáo trình mới
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[260px] overflow-y-auto pr-1">
          {savedPresets.map((p) => {
            const isSelected = selectedPresetId === p.id;
            const totalSub = p.units.reduce((acc, u) => acc + (u.subUnits?.length || 0), 0);
            return (
              <div
                key={p.id}
                onClick={() => setSelectedPresetId(p.id)}
                className={`text-left p-3 rounded-2xl border-2 transition-all flex items-start gap-3 cursor-pointer relative group ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50/60 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
                  style={{ backgroundColor: p.coverColor || '#059669' }}
                >
                  <Bookmark className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-black text-slate-800 line-clamp-1">{p.title}</p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                      {p.category || 'Tự soạn'}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">{p.units.length} Units</span>
                    {totalSub > 0 && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100">
                        {totalSub} mục con
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isSelected && (
                    <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm(`Xóa mẫu giáo trình "${p.title}" khỏi thư viện?`)) {
                        deleteSavedCurriculumTemplate(p.id);
                        const updated = getSavedCurriculumTemplates();
                        setSavedPresets(updated);
                        if (selectedPresetId === p.id && updated.length > 0) {
                          setSelectedPresetId(updated[0].id);
                        }
                        toast.success('Đã xóa mẫu giáo trình khỏi thư viện.');
                      }
                    }}
                    className="p-1 text-slate-300 hover:text-rose-500 rounded-lg hover:bg-rose-50 transition-colors"
                    title="Xóa mẫu này"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
        <Button type="button" variant="outline" onClick={onClose} className="rounded-xl text-xs">
          Hủy bỏ
        </Button>
        <Button
          type="button"
          onClick={onSubmit}
          disabled={savedPresets.length === 0}
          className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold px-6 shadow-xs cursor-pointer"
        >
          Áp Dụng Cho Học Viên Này
        </Button>
      </div>
    </div>
  );
};
