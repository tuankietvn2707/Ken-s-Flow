import React from 'react';
import {
  Award,
  BookmarkPlus,
  BookOpen,
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  Edit2,
  ExternalLink,
  Layers,
  Maximize2,
  Plus,
  Trash2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { CurriculumUnit, StudentCurriculum } from '../../types';
import { Button } from '../ui/Button';
import { downloadBase64File } from '../../lib/utils';
import { CurriculumPreset, saveCurriculumTemplate } from './CurriculumPresets';
import { CurriculumUnitItem } from './CurriculumUnitItem';

interface CurriculumCardProps {
  curr: StudentCurriculum;
  readOnly: boolean;
  isCurrExpanded: boolean;
  isEditing: boolean;
  editTitle: string;
  setEditTitle: (val: string) => void;
  editCategory: string;
  setEditCategory: (val: string) => void;
  onStartEdit: (curr: StudentCurriculum) => void;
  onCancelEdit: () => void;
  onSaveEdit: (currId: string) => void;
  onDeleteCurriculum: (currId: string, title: string) => void;
  onToggleExpand: (currId: string) => void;
  onTriggerCoverUpload: (currId: string) => void;
  onZoomCover: (cover: { url: string; title: string }) => void;
  onMarkAllUnits: (currId: string, markComplete: boolean) => void;
  addingUnitForCurrId: string | null;
  setAddingUnitForCurrId: (id: string | null) => void;
  newUnitTitle: string;
  setNewUnitTitle: (val: string) => void;
  newUnitDesc: string;
  setNewUnitDesc: (val: string) => void;
  onAddUnit: (currId: string) => void;
  isUnitExpanded: (unitId: string) => boolean;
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

export const CurriculumCard: React.FC<CurriculumCardProps> = ({
  curr,
  readOnly,
  isCurrExpanded,
  isEditing,
  editTitle,
  setEditTitle,
  editCategory,
  setEditCategory,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onDeleteCurriculum,
  onToggleExpand,
  onTriggerCoverUpload,
  onZoomCover,
  onMarkAllUnits,
  addingUnitForCurrId,
  setAddingUnitForCurrId,
  newUnitTitle,
  setNewUnitTitle,
  newUnitDesc,
  setNewUnitDesc,
  onAddUnit,
  isUnitExpanded,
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
  const totalUnits = curr.units?.length || curr.totalUnits || 0;
  const completedUnits = curr.units ? curr.units.filter((u) => u.completed).length : curr.completedUnits || 0;
  const percentage = totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0;
  const isDone = percentage === 100 && totalUnits > 0;

  const currTotalSubUnits = curr.units?.reduce((sum, u) => sum + (u.subUnits?.length || 0), 0) || 0;
  const currCompletedSubUnits =
    curr.units?.reduce((sum, u) => sum + (u.subUnits?.filter((s) => s.completed).length || 0), 0) || 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden hover:border-sky-300 transition-all duration-200"
    >
      {/* Card Header & Controls */}
      <div className="p-5 sm:p-6 border-b border-slate-100 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-4 flex-1 min-w-0">
            {/* Book Cover Image or Color Block */}
            <div className="relative group/cover shrink-0">
              {curr.coverImage ? (
                <div
                  className="w-13 h-18 sm:w-16 sm:h-22 rounded-xl overflow-hidden shadow-md border border-slate-200/90 bg-slate-100 relative cursor-pointer group-hover/cover:shadow-lg transition-all"
                  onClick={() => onZoomCover({ url: curr.coverImage!, title: curr.title })}
                  title="Bấm để xem ảnh phóng to"
                >
                  <img
                    src={curr.coverImage}
                    alt={curr.title}
                    className="w-full h-full object-cover group-hover/cover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/35 opacity-0 group-hover/cover:opacity-100 transition-opacity flex items-center justify-center text-white">
                    <Maximize2 className="w-4 h-4" />
                  </div>
                </div>
              ) : (
                <div
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-sm font-black transition-transform"
                  style={{ backgroundColor: curr.coverColor || '#0284c7' }}
                >
                  <BookOpen className="w-6 h-6" />
                </div>
              )}

              {!readOnly && (
                <div className="absolute -bottom-1 -right-1 opacity-0 group-hover/cover:opacity-100 transition-opacity z-10">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTriggerCoverUpload(curr.id);
                    }}
                    className="p-1 bg-white hover:bg-sky-50 text-slate-700 hover:text-sky-600 rounded-full shadow-md border border-slate-200 transition-transform hover:scale-110 cursor-pointer"
                    title={curr.coverImage ? 'Đổi ảnh bìa sách' : 'Tải lên ảnh bìa sách'}
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              {isEditing ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full text-base font-extrabold text-slate-900 border border-sky-300 rounded-xl px-3 py-1.5 outline-none focus:ring-2 focus:ring-sky-400"
                    placeholder="Tên giáo trình"
                  />
                  <input
                    type="text"
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full text-xs text-slate-600 border border-slate-200 rounded-lg px-2.5 py-1 outline-none focus:ring-2 focus:ring-sky-400"
                    placeholder="Phân loại / Trình độ"
                  />
                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      type="button"
                      onClick={() => onSaveEdit(curr.id)}
                      className="text-xs h-7 px-3 bg-sky-600 text-white rounded-lg"
                    >
                      Lưu
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onCancelEdit}
                      className="text-xs h-7 px-3 rounded-lg"
                    >
                      Hủy
                    </Button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h5 className="text-base font-black text-slate-900 leading-snug">{curr.title}</h5>
                    {isDone && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 text-emerald-600" />
                        Đã Hoàn Thành
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5">
                    {curr.levelOrCategory || 'Giáo trình học tập'}
                  </p>

                  {!curr.coverImage && !readOnly && (
                    <button
                      type="button"
                      onClick={() => onTriggerCoverUpload(curr.id)}
                      className="inline-flex items-center gap-1 text-[11px] text-sky-600 hover:text-sky-800 font-bold mt-1.5 hover:underline cursor-pointer"
                    >
                      <Camera className="w-3 h-3" /> Thêm ảnh bìa sách
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Actions & Buttons */}
          <div className="flex items-center gap-1.5 self-end sm:self-start flex-wrap">
            {curr.file && (
              <button
                type="button"
                onClick={() => {
                  if (curr.file?.data) {
                    downloadBase64File(curr.file.data, curr.file.name);
                    toast.success(`Đang tải file ${curr.file.name}`);
                  }
                }}
                className="px-2.5 py-1.5 text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-xl transition-colors flex items-center gap-1 cursor-pointer"
                title="Tải tệp đính kèm"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tải sách</span>
              </button>
            )}

            {curr.linkUrl && (
              <a
                href={curr.linkUrl}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1.5 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center gap-1 cursor-pointer"
                title="Mở liên kết trực tuyến"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tài liệu</span>
              </a>
            )}

            {!readOnly && !isEditing && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const templateToSave: CurriculumPreset = {
                      id: 'saved_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7),
                      title: curr.title,
                      category: curr.levelOrCategory || 'Tự soạn',
                      level: 'Tùy chỉnh',
                      coverColor: curr.coverColor || '#0284c7',
                      units: (curr.units || []).map((u) => ({
                        title: u.title,
                        description: u.description || '',
                        subUnits: u.subUnits?.map((s) => ({
                          title: s.title,
                          description: s.description || '',
                        })),
                      })),
                    };
                    saveCurriculumTemplate(templateToSave);
                    toast.success(
                      `Đã lưu "${curr.title}" vào Thư viện mẫu! Bạn có thể áp dụng ngay cho các học viên khác.`
                    );
                  }}
                  className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-colors cursor-pointer"
                  title="Lưu giáo trình này thành mẫu dùng cho các học viên khác"
                >
                  <BookmarkPlus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onStartEdit(curr)}
                  className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-xl transition-colors cursor-pointer"
                  title="Sửa tên giáo trình"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCurriculum(curr.id, curr.title)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                  title="Xóa giáo trình"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => onToggleExpand(curr.id)}
              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              title={isCurrExpanded ? 'Thu gọn danh sách' : 'Mở rộng danh sách'}
            >
              {isCurrExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Progress Bar & Percentage display */}
        <div className="space-y-1.5 bg-slate-50/80 p-3 rounded-2xl border border-slate-100">
          <div className="flex justify-between items-center text-xs font-bold flex-wrap gap-1">
            <span className="text-slate-600 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-sky-600" />
              Tiến độ: <strong className="text-slate-900">{completedUnits}/{totalUnits}</strong> Units đã học
              {currTotalSubUnits > 0 && (
                <span className="text-slate-500 font-normal">
                  ({currCompletedSubUnits}/{currTotalSubUnits} mục nhỏ)
                </span>
              )}
            </span>
            <span
              className={`font-black text-sm px-2.5 py-0.5 rounded-full ${
                isDone
                  ? 'bg-emerald-100 text-emerald-800'
                  : percentage > 0
                  ? 'bg-sky-100 text-sky-800'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {percentage}%
            </span>
          </div>

          <div className="w-full h-3 bg-slate-200/80 rounded-full overflow-hidden p-0.5">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${percentage}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className={`h-full rounded-full ${
                isDone ? 'bg-gradient-to-r from-emerald-400 to-emerald-600' : 'bg-gradient-to-r from-sky-400 to-blue-600'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Collapsible Unit List */}
      <AnimatePresence>
        {isCurrExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="p-5 sm:p-6 bg-slate-50/40 space-y-4"
          >
            {/* Unit List Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Danh sách các Units / Chương ({totalUnits} bài)
              </span>

              {!readOnly && (
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => onMarkAllUnits(curr.id, true)}
                    className="text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 px-2.5 py-1 rounded-lg transition-colors border border-emerald-200/60 cursor-pointer"
                  >
                    ✓ Tích xong tất cả
                  </button>
                  <button
                    type="button"
                    onClick={() => onMarkAllUnits(curr.id, false)}
                    className="text-[11px] font-bold text-slate-600 hover:bg-slate-100 px-2.5 py-1 rounded-lg transition-colors border border-slate-200 cursor-pointer"
                  >
                    Bỏ chọn tất cả
                  </button>
                  <Button
                    type="button"
                    variant="outline"
                    className="text-[11px] h-7 px-2.5 rounded-lg bg-white cursor-pointer"
                    onClick={() => {
                      setAddingUnitForCurrId(curr.id);
                      setNewUnitTitle(`Unit ${totalUnits + 1}: `);
                    }}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Thêm Unit
                  </Button>
                </div>
              )}
            </div>

            {/* Quick Add Unit Box */}
            {addingUnitForCurrId === curr.id && (
              <div className="bg-white p-3 rounded-2xl border border-sky-200 shadow-sm space-y-2.5">
                <p className="text-xs font-black text-sky-900">Thêm bài học mới vào giáo trình:</p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newUnitTitle}
                    onChange={(e) => setNewUnitTitle(e.target.value)}
                    placeholder="Tên Unit (ví dụ: Unit 13: Past Perfect...)"
                    className="flex-1 text-xs border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 font-bold"
                  />
                  <input
                    type="text"
                    value={newUnitDesc}
                    onChange={(e) => setNewUnitDesc(e.target.value)}
                    placeholder="Mô tả ngắn ngữ pháp/từ vựng (tùy chọn)"
                    className="sm:w-1/3 text-xs border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="text-xs h-7 px-3 rounded-lg"
                    onClick={() => setAddingUnitForCurrId(null)}
                  >
                    Hủy
                  </Button>
                  <Button
                    type="button"
                    className="text-xs h-7 px-4 rounded-lg bg-sky-600 text-white font-bold"
                    onClick={() => onAddUnit(curr.id)}
                  >
                    Lưu bài học
                  </Button>
                </div>
              </div>
            )}

            {/* Units Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {curr.units?.map((unit, uIdx) => (
                <CurriculumUnitItem
                  key={unit.id || uIdx}
                  currId={curr.id}
                  unit={unit}
                  uIdx={uIdx}
                  readOnly={readOnly}
                  isUnitOpen={isUnitExpanded(unit.id)}
                  onToggleUnitExpand={onToggleUnitExpand}
                  onToggleUnit={onToggleUnit}
                  onDeleteUnit={onDeleteUnit}
                  onToggleSubUnit={onToggleSubUnit}
                  onDeleteSubUnit={onDeleteSubUnit}
                  onGenerateSubUnits={onGenerateSubUnits}
                  generatingSubUnitsForUnitId={generatingSubUnitsForUnitId}
                  addingSubUnitForUnitId={addingSubUnitForUnitId}
                  setAddingSubUnitForUnitId={setAddingSubUnitForUnitId}
                  newSubUnitTitle={newSubUnitTitle}
                  setNewSubUnitTitle={setNewSubUnitTitle}
                  newSubUnitDesc={newSubUnitDesc}
                  setNewSubUnitDesc={setNewSubUnitDesc}
                  onAddManualSubUnit={onAddManualSubUnit}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
