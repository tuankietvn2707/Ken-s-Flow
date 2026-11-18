import React from 'react';
import { Check, CheckCircle2, ChevronDown, ChevronUp, Circle, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CurriculumUnit } from '../../types';
import { Button } from '../ui/Button';

interface CurriculumUnitItemProps {
  currId: string;
  unit: CurriculumUnit;
  uIdx: number;
  readOnly: boolean;
  isUnitOpen: boolean;
  onToggleUnitExpand: (unitId: string) => void;
  onToggleUnit: (currId: string, unitId: string) => void;
  onDeleteUnit: (currId: string, unitId: string) => void;
  onToggleSubUnit: (currId: string, unitId: string, subUnitId: string) => void;
  onDeleteSubUnit: (currId: string, unitId: string, subUnitId: string) => void;
  onGenerateSubUnits: (currId: string, unit: CurriculumUnit) => void;
  generatingSubUnitsForUnitId: string | null;
  addingSubUnitForUnitId: string | null;
  setAddingSubUnitForUnitId: React.Dispatch<React.SetStateAction<string | null>>;
  newSubUnitTitle: string;
  setNewSubUnitTitle: React.Dispatch<React.SetStateAction<string>>;
  newSubUnitDesc: string;
  setNewSubUnitDesc: React.Dispatch<React.SetStateAction<string>>;
  onAddManualSubUnit: (currId: string, unitId: string) => void;
}

export const CurriculumUnitItem: React.FC<CurriculumUnitItemProps> = ({
  currId,
  unit,
  uIdx,
  readOnly,
  isUnitOpen,
  onToggleUnitExpand,
  onToggleUnit,
  onDeleteUnit,
  onToggleSubUnit,
  onDeleteSubUnit,
  onGenerateSubUnits,
  generatingSubUnitsForUnitId,
  addingSubUnitForUnitId,
  setAddingSubUnitForUnitId,
  newSubUnitTitle,
  setNewSubUnitTitle,
  newSubUnitDesc,
  setNewSubUnitDesc,
  onAddManualSubUnit,
}) => {
  const isUnitDone = !!unit.completed;
  const subUnits = unit.subUnits || [];
  const hasSubUnits = subUnits.length > 0;
  const completedSubCount = subUnits.filter((s) => s.completed).length;
  const totalSubCount = subUnits.length;

  return (
    <div
      className={`rounded-2xl border transition-all select-none overflow-hidden ${
        isUnitDone
          ? 'bg-emerald-50/40 border-emerald-200/90 text-emerald-950 shadow-2xs'
          : 'bg-white border-slate-200/90 hover:border-sky-300 text-slate-800 shadow-2xs'
      }`}
    >
      <div className="p-3.5 flex items-start gap-3">
        <button
          type="button"
          disabled={readOnly}
          onClick={(e) => {
            e.stopPropagation();
            onToggleUnit(currId, unit.id);
          }}
          className={`w-6 h-6 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-all cursor-pointer ${
            isUnitDone
              ? 'bg-emerald-500 text-white shadow-xs'
              : 'border-2 border-slate-300 hover:border-sky-500 bg-white hover:bg-sky-50/50'
          }`}
        >
          {isUnitDone ? <Check className="w-4 h-4 stroke-[3]" /> : <Circle className="w-3.5 h-3.5 text-transparent" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="cursor-pointer flex-1" onClick={() => onToggleUnitExpand(unit.id)}>
              <p
                className={`text-xs font-bold leading-snug ${
                  isUnitDone ? 'text-emerald-900 line-through opacity-85' : 'text-slate-800'
                }`}
              >
                {unit.title}
              </p>

              {unit.description && (
                <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{unit.description}</p>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {hasSubUnits ? (
                <button
                  type="button"
                  onClick={() => onToggleUnitExpand(unit.id)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-black transition-all flex items-center gap-1 cursor-pointer ${
                    completedSubCount === totalSubCount && totalSubCount > 0
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : 'bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100'
                  }`}
                >
                  <span>
                    {completedSubCount}/{totalSubCount} mục
                  </span>
                  {isUnitOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
              ) : (
                !readOnly && (
                  <button
                    type="button"
                    onClick={() => onGenerateSubUnits(currId, unit)}
                    disabled={generatingSubUnitsForUnitId === unit.id}
                    className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1 transition-colors cursor-pointer"
                    title="AI tự động tạo các mục nhỏ 1.1, 1.2... cho bài này"
                  >
                    {generatingSubUnitsForUnitId === unit.id ? (
                      <span className="w-2.5 h-2.5 border-2 border-amber-600 border-t-transparent rounded-full animate-spin"></span>
                    ) : (
                      <Sparkles className="w-3 h-3 text-amber-500" />
                    )}
                    <span>AI chia mục</span>
                  </button>
                )
              )}

              {!readOnly && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteUnit(currId, unit.id);
                  }}
                  className="p-1 text-slate-300 hover:text-rose-500 transition-colors cursor-pointer"
                  title="Xóa Unit này"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {isUnitDone && unit.completedAt && (
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-600 mt-1">
              <CheckCircle2 className="w-3 h-3" /> Hoàn thành bài: {unit.completedAt}
            </span>
          )}
        </div>
      </div>

      <AnimatePresence>
        {isUnitOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="border-t border-slate-100 bg-slate-50/70 p-2.5 space-y-2"
          >
            {hasSubUnits && (
              <div className="space-y-1.5">
                {unit.subUnits?.map((sub) => {
                  const isSubDone = !!sub.completed;
                  return (
                    <div
                      key={sub.id}
                      onClick={() => !readOnly && onToggleSubUnit(currId, unit.id, sub.id)}
                      className={`p-2 rounded-xl border transition-all flex items-start gap-2.5 cursor-pointer ${
                        isSubDone
                          ? 'bg-emerald-100/60 border-emerald-200 text-emerald-950'
                          : 'bg-white border-slate-200/70 hover:border-sky-300 text-slate-800'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={readOnly}
                        className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 mt-0.5 transition-all cursor-pointer ${
                          isSubDone ? 'bg-emerald-600 text-white' : 'border border-slate-300 bg-white hover:border-sky-500'
                        }`}
                      >
                        {isSubDone && <Check className="w-3 h-3 stroke-[3]" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-[11px] font-bold leading-tight ${
                            isSubDone ? 'line-through text-emerald-800 opacity-80' : 'text-slate-800'
                          }`}
                        >
                          {sub.title}
                        </p>
                        {sub.description && (
                          <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{sub.description}</p>
                        )}
                        {isSubDone && sub.completedAt && (
                          <span className="text-[9px] font-bold text-emerald-600">✓ {sub.completedAt}</span>
                        )}
                      </div>

                      {!readOnly && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSubUnit(currId, unit.id, sub.id);
                          }}
                          className="p-1 text-slate-300 hover:text-rose-500 transition-colors cursor-pointer"
                          title="Xóa mục con này"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {addingSubUnitForUnitId === unit.id ? (
              <div className="bg-white p-2.5 rounded-xl border border-sky-200 space-y-2 shadow-2xs">
                <p className="text-[11px] font-bold text-sky-900">
                  Thêm mục con mới (ví dụ {unit.unitNumber || uIdx + 1}.{(unit.subUnits?.length || 0) + 1}):
                </p>
                <input
                  type="text"
                  value={newSubUnitTitle}
                  onChange={(e) => setNewSubUnitTitle(e.target.value)}
                  placeholder={`Tên mục (ví dụ: ${unit.unitNumber || uIdx + 1}.${(unit.subUnits?.length || 0) + 1} Từ vựng & Nghe)`}
                  className="w-full text-[11px] border border-slate-200 rounded-lg px-2 py-1.5 outline-none focus:border-sky-400 font-bold"
                />
                <input
                  type="text"
                  value={newSubUnitDesc}
                  onChange={(e) => setNewSubUnitDesc(e.target.value)}
                  placeholder="Mô tả nội dung mục này (tùy chọn)"
                  className="w-full text-[11px] border border-slate-200 rounded-lg px-2 py-1 outline-none focus:border-sky-400"
                />
                <div className="flex justify-end gap-1.5 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    className="text-[10px] h-6 px-2 rounded-md cursor-pointer"
                    onClick={() => setAddingSubUnitForUnitId(null)}
                  >
                    Hủy
                  </Button>
                  <Button
                    type="button"
                    className="text-[10px] h-6 px-3 rounded-md bg-sky-600 text-white font-bold cursor-pointer"
                    onClick={() => onAddManualSubUnit(currId, unit.id)}
                  >
                    Lưu mục
                  </Button>
                </div>
              </div>
            ) : (
              !readOnly && (
                <div className="flex items-center justify-between pt-1 gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      setAddingSubUnitForUnitId(unit.id);
                      setNewSubUnitTitle(`${unit.unitNumber || uIdx + 1}.${(unit.subUnits?.length || 0) + 1} `);
                      setNewSubUnitDesc('');
                    }}
                    className="text-[10px] font-bold text-sky-700 hover:text-sky-900 flex items-center gap-1 hover:bg-sky-50 px-2 py-1 rounded-md transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Thêm mục con
                  </button>

                  <button
                    type="button"
                    onClick={() => onGenerateSubUnits(currId, unit)}
                    disabled={generatingSubUnitsForUnitId === unit.id}
                    className="text-[10px] font-bold text-amber-800 hover:text-amber-950 flex items-center gap-1 hover:bg-amber-100/70 px-2 py-1 rounded-md transition-colors cursor-pointer"
                  >
                    {generatingSubUnitsForUnitId === unit.id ? (
                      <span className="w-2.5 h-2.5 border-2 border-amber-600 border-t-transparent rounded-full animate-spin"></span>
                    ) : (
                      <Sparkles className="w-3 h-3 text-amber-500" />
                    )}
                    <span>AI gợi ý 3-4 mục con</span>
                  </button>
                </div>
              )
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
