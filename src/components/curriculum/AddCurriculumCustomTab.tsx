import React from 'react';
import {
  AlignLeft,
  BookmarkPlus,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Image as ImageIcon,
  Layers,
  Palette,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { COLOR_OPTIONS, DraftUnitItem, UploadedBookFile } from './curriculumModalUtils';

interface AddCurriculumCustomTabProps {
  customTitle: string;
  setCustomTitle: (val: string) => void;
  customCategory: string;
  setCustomCategory: (val: string) => void;
  customColor: string;
  setCustomColor: (val: string) => void;
  coverImage: string | null;
  setCoverImage: (val: string | null) => void;
  coverImageInputRef: React.RefObject<HTMLInputElement | null>;
  onCoverImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  unitsList: DraftUnitItem[];
  setUnitsList: React.Dispatch<React.SetStateAction<DraftUnitItem[]>>;
  expandedUnitIndex: number | null;
  setExpandedUnitIndex: React.Dispatch<React.SetStateAction<number | null>>;
  showPasteBox: boolean;
  setShowPasteBox: React.Dispatch<React.SetStateAction<boolean>>;
  pasteUnitsText: string;
  setPasteUnitsText: (val: string) => void;
  onParsePastedUnits: () => void;
  onAutoGenerateUnits: (count: number) => void;
  onAIGenerateSubUnitsForSingleUnit: (idx: number) => void;
  extractFileInputRef: React.RefObject<HTMLInputElement | null>;
  onAIFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isExtracting: boolean;
  isGeneratingSubUnits: boolean;
  linkUrl: string;
  setLinkUrl: (val: string) => void;
  uploadedFile: UploadedBookFile | null;
  setUploadedFile: (val: UploadedBookFile | null) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  saveAsTemplate: boolean;
  setSaveAsTemplate: (val: boolean) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export const AddCurriculumCustomTab: React.FC<AddCurriculumCustomTabProps> = ({
  customTitle,
  setCustomTitle,
  customCategory,
  setCustomCategory,
  customColor,
  setCustomColor,
  coverImage,
  setCoverImage,
  coverImageInputRef,
  onCoverImageUpload,
  unitsList,
  setUnitsList,
  expandedUnitIndex,
  setExpandedUnitIndex,
  showPasteBox,
  setShowPasteBox,
  pasteUnitsText,
  setPasteUnitsText,
  onParsePastedUnits,
  onAutoGenerateUnits,
  onAIGenerateSubUnitsForSingleUnit,
  extractFileInputRef,
  onAIFileUpload,
  isExtracting,
  isGeneratingSubUnits,
  linkUrl,
  setLinkUrl,
  uploadedFile,
  setUploadedFile,
  fileInputRef,
  onFileUpload,
  saveAsTemplate,
  setSaveAsTemplate,
  onClose,
  onSubmit,
}) => {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider mb-1.5">
            Tên giáo trình / Tên sách <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            placeholder="Ví dụ: Solutions Intermediate, Family & Friends 3..."
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            className="w-full bg-white border border-slate-300 focus:border-sky-500 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 font-bold outline-none shadow-2xs transition-colors"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider mb-1.5">
            Phân loại / Trình độ
          </label>
          <input
            type="text"
            placeholder="Ví dụ: B1 Intermediate, Giao tiếp thực tế..."
            value={customCategory}
            onChange={(e) => setCustomCategory(e.target.value)}
            className="w-full bg-white border border-slate-300 focus:border-sky-500 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none shadow-2xs transition-colors"
          />
        </div>
      </div>

      {/* Color & Cover image */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50/80 p-3 rounded-2xl border border-slate-200">
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-600 tracking-wider mb-1.5 flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-sky-600" />
            Màu sắc chủ đạo:
          </label>
          <div className="flex flex-wrap gap-2">
            {COLOR_OPTIONS.map((c) => (
              <button
                key={c.color}
                type="button"
                onClick={() => setCustomColor(c.color)}
                className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                  customColor === c.color ? 'ring-2 ring-offset-2 ring-slate-800 scale-110' : 'opacity-80 hover:opacity-100'
                }`}
                style={{ backgroundColor: c.color }}
                title={c.name}
              >
                {customColor === c.color && <Check className="w-3 h-3 text-white stroke-[3]" />}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-600 tracking-wider mb-1.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-sky-600" />
              Ảnh bìa sách (Tùy chọn):
            </span>
            {coverImage && (
              <button
                type="button"
                onClick={() => setCoverImage(null)}
                className="text-[10px] text-rose-500 hover:text-rose-700 font-bold flex items-center gap-0.5 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Xóa ảnh
              </button>
            )}
          </label>

          <input
            type="file"
            ref={coverImageInputRef}
            onChange={onCoverImageUpload}
            accept="image/*,.jpg,.jpeg,.png,.webp,.heic"
            className="hidden"
          />

          {coverImage ? (
            <div className="flex items-center gap-2.5 bg-white p-2 rounded-xl border border-sky-200">
              <img
                src={coverImage}
                alt="Bìa sách"
                className="w-8 h-10 object-cover rounded-lg shadow-2xs border border-slate-200"
              />
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-bold text-slate-800 truncate">Ảnh bìa đã chọn</p>
                <button
                  type="button"
                  onClick={() => coverImageInputRef.current?.click()}
                  className="text-[10px] text-sky-600 hover:text-sky-800 font-bold mt-0.5 cursor-pointer"
                >
                  Đổi ảnh khác...
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => coverImageInputRef.current?.click()}
              className="w-full h-9 border border-dashed border-slate-300 hover:border-sky-400 bg-white hover:bg-sky-50/50 rounded-xl flex items-center justify-center gap-2 text-xs font-bold text-slate-600 hover:text-sky-700 transition-colors cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-sky-500" />
              <span>Tải ảnh bìa sách / Chụp ảnh</span>
            </button>
          )}
        </div>
      </div>

      {/* UNITS CREATOR TOOLBAR & LIST */}
      <div className="bg-slate-50/90 border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-600" />
            <span className="text-xs font-black text-slate-800 uppercase tracking-wide">
              Danh Sách Bài Học ({unitsList.length} Units)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-white px-2 py-1 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-500">Tạo:</span>
              {[8, 10, 12, 16].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => onAutoGenerateUnits(num)}
                  className="px-2 py-0.5 text-[10px] font-extrabold bg-slate-100 hover:bg-sky-100 hover:text-sky-700 rounded-md text-slate-700 transition-colors cursor-pointer"
                  title={`Tạo nhanh ${num} bài học`}
                >
                  {num}
                </button>
              ))}
            </div>

            <input
              type="file"
              ref={extractFileInputRef}
              onChange={onAIFileUpload}
              accept=".pdf,.docx,.txt,.md,.csv,.json,image/*,.jpg,.jpeg,.png,.webp,.heic,.gif"
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              className="text-[11px] h-8 px-3 rounded-xl bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100 font-bold shadow-2xs cursor-pointer"
              onClick={() => extractFileInputRef.current?.click()}
              disabled={isExtracting}
            >
              {isExtracting ? (
                <span className="flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-600" />
                  Đang quét...
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  AI Quét Ảnh / PDF
                </span>
              )}
            </Button>

            <button
              type="button"
              onClick={() => setShowPasteBox(!showPasteBox)}
              className={`text-[11px] h-8 px-2.5 rounded-xl border font-bold transition-all flex items-center gap-1 cursor-pointer ${
                showPasteBox
                  ? 'bg-slate-800 text-white border-slate-800'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <AlignLeft className="w-3.5 h-3.5" />
              <span>Dán danh sách</span>
            </button>

            <Button
              type="button"
              variant="outline"
              className="text-[11px] h-8 px-2.5 rounded-xl bg-white border-slate-200 hover:bg-slate-100 font-bold cursor-pointer"
              onClick={() => {
                const newNum = unitsList.length + 1;
                setUnitsList((prev) => [
                  ...prev,
                  {
                    title: `Unit ${newNum}: Bài học ${newNum}`,
                    description: '',
                    subUnits: [
                      { title: `${newNum}.1 Vocabulary & Warm-up`, description: 'Từ vựng & khởi động' },
                      { title: `${newNum}.2 Grammar & Practice`, description: 'Ngữ pháp & bài tập' },
                    ],
                  },
                ]);
                setExpandedUnitIndex(unitsList.length);
              }}
            >
              <Plus className="w-3.5 h-3.5 mr-0.5" /> Thêm bài
            </Button>
          </div>
        </div>

        {showPasteBox && (
          <div className="p-3 bg-white rounded-2xl border border-sky-200 shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                <AlignLeft className="w-3.5 h-3.5 text-sky-600" />
                Dán danh sách tên bài học (mỗi dòng 1 bài):
              </span>
              <button
                type="button"
                onClick={() => setShowPasteBox(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <textarea
              rows={3}
              placeholder="Unit 1: Introductions & Family&#10;Unit 2: Daily Routines & Habits&#10;Unit 3: Travel & Holidays"
              value={pasteUnitsText}
              onChange={(e) => setPasteUnitsText(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 outline-none focus:border-sky-400 focus:bg-white resize-none font-mono"
            />
            <div className="flex justify-end">
              <Button
                type="button"
                onClick={onParsePastedUnits}
                disabled={!pasteUnitsText.trim()}
                className="bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold px-4 py-1.5 h-8 cursor-pointer"
              >
                Nhận Diện Ngay →
              </Button>
            </div>
          </div>
        )}

        <div className="max-h-[260px] overflow-y-auto space-y-2.5 pr-1">
          {unitsList.length === 0 ? (
            <div className="text-center py-8 bg-white rounded-2xl border border-slate-200 border-dashed space-y-1">
              <Layers className="w-6 h-6 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-600">Chưa có bài học nào trong danh sách.</p>
              <p className="text-[11px] text-slate-400">
                Bấm nút "Tạo nhanh (8/10/12/16)", "AI Quét", hoặc "Thêm bài" ở trên.
              </p>
            </div>
          ) : (
            unitsList.map((u, idx) => {
              const isExpanded = expandedUnitIndex === idx;
              const subCount = u.subUnits?.length || 0;
              return (
                <div
                  key={idx}
                  className={`bg-white rounded-2xl border transition-all ${
                    isExpanded ? 'border-sky-300 shadow-xs' : 'border-slate-200/90 hover:border-slate-300'
                  }`}
                >
                  <div className="p-2.5 flex items-center gap-2">
                    <span className="w-7 h-7 rounded-xl bg-sky-50 text-sky-700 border border-sky-100 font-black flex items-center justify-center text-xs shrink-0">
                      {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                    </span>

                    <input
                      type="text"
                      value={u.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        setUnitsList((prev) => prev.map((item, i) => (i === idx ? { ...item, title: val } : item)));
                      }}
                      className="flex-1 bg-transparent border border-transparent hover:border-slate-200 focus:border-sky-400 focus:bg-slate-50/50 outline-none text-xs font-black text-slate-800 rounded-lg px-2 py-1 transition-colors"
                      placeholder={`Tên Unit ${idx + 1}`}
                    />

                    <input
                      type="text"
                      value={u.description || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setUnitsList((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, description: val } : item))
                        );
                      }}
                      className="w-1/3 bg-slate-50/80 border border-slate-200/70 focus:border-sky-400 focus:bg-white rounded-lg px-2.5 py-1 text-[11px] text-slate-600 outline-none hidden sm:block"
                      placeholder="Mô tả ngắn (tùy chọn)"
                    />

                    <button
                      type="button"
                      onClick={() => setExpandedUnitIndex(isExpanded ? null : idx)}
                      className={`text-[11px] font-bold px-2 py-1 rounded-lg border flex items-center gap-1 transition-all shrink-0 cursor-pointer ${
                        subCount > 0
                          ? 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100'
                          : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                      }`}
                      title="Bấm để xem / chỉnh sửa các mục con (1.1, 1.2...)"
                    >
                      <Sparkles className="w-3 h-3 text-amber-500" />
                      <span>{subCount} mục con</span>
                      {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => setUnitsList((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Xóa bài học này"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="px-3 pb-3 pt-1 border-t border-slate-100 bg-slate-50/50 rounded-b-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                          Các mục con chi tiết của Unit {idx + 1}:
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onAIGenerateSubUnitsForSingleUnit(idx)}
                            className="text-[10px] font-bold text-sky-700 bg-white border border-sky-200 px-2 py-0.5 rounded-md hover:bg-sky-50 flex items-center gap-1 cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3 text-amber-500" /> AI tạo mục con
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const nextSubNum = (u.subUnits?.length || 0) + 1;
                              setUnitsList((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? {
                                        ...item,
                                        subUnits: [
                                          ...(item.subUnits || []),
                                          { title: `${idx + 1}.${nextSubNum} Mục mới`, description: '' },
                                        ],
                                      }
                                    : item
                                )
                              );
                            }}
                            className="text-[10px] font-bold text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded-md hover:bg-slate-50 flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" /> Thêm mục con
                          </button>
                        </div>
                      </div>

                      {!u.subUnits || u.subUnits.length === 0 ? (
                        <p className="text-[11px] text-slate-400 italic py-1">
                          Chưa có mục con nào. Nhấn "AI tạo mục con" hoặc "Thêm mục con" ở trên.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {u.subUnits.map((sub, sIdx) => (
                            <div
                              key={sIdx}
                              className="flex items-center gap-2 bg-white p-1.5 rounded-xl border border-slate-200 shadow-2xs"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0 ml-1"></span>
                              <input
                                type="text"
                                value={sub.title}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setUnitsList((prev) =>
                                    prev.map((item, i) =>
                                      i === idx
                                        ? {
                                            ...item,
                                            subUnits: item.subUnits?.map((s, si) =>
                                              si === sIdx ? { ...s, title: val } : s
                                            ),
                                          }
                                        : item
                                    )
                                  );
                                }}
                                className="flex-1 bg-transparent border-none outline-none text-xs font-semibold text-slate-800"
                                placeholder={`Tiêu đề mục con ${idx + 1}.${sIdx + 1}`}
                              />
                              <input
                                type="text"
                                value={sub.description || ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setUnitsList((prev) =>
                                    prev.map((item, i) =>
                                      i === idx
                                        ? {
                                            ...item,
                                            subUnits: item.subUnits?.map((s, si) =>
                                              si === sIdx ? { ...s, description: val } : s
                                            ),
                                          }
                                        : item
                                    )
                                  );
                                }}
                                className="w-1/3 bg-slate-50 border border-slate-100 rounded-md px-2 py-0.5 text-[10px] text-slate-500 outline-none hidden sm:block"
                                placeholder="Mô tả mục con"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setUnitsList((prev) =>
                                    prev.map((item, i) =>
                                      i === idx
                                        ? {
                                            ...item,
                                            subUnits: item.subUnits?.filter((_, si) => si !== sIdx),
                                          }
                                        : item
                                    )
                                  );
                                }}
                                className="p-1 text-slate-300 hover:text-rose-500 rounded cursor-pointer"
                                title="Xóa mục con này"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Optional Links & Upload */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
            Đường dẫn tài liệu online (Tùy chọn)
          </label>
          <input
            type="url"
            placeholder="https://drive.google.com/..."
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 outline-none focus:border-sky-400"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
            Tải lên tệp sách PDF (Tùy chọn)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={onFileUpload}
              accept=".pdf,.doc,.docx,.epub,.ppt,.pptx"
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              className="text-xs h-9 py-1 px-3 w-full border-dashed rounded-xl truncate flex items-center justify-center gap-1.5 cursor-pointer bg-white"
              onClick={() => fileInputRef.current?.click()}
            >
              <FileText className="w-3.5 h-3.5 text-sky-600" />
              {uploadedFile ? uploadedFile.name : 'Chọn file sách PDF/DOC'}
            </Button>
            {uploadedFile && (
              <button
                type="button"
                onClick={() => setUploadedFile(null)}
                className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Save to Reusable Library Checkbox */}
      <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-3.5 flex items-start gap-3">
        <input
          type="checkbox"
          id="saveAsTemplateCheckbox"
          checked={saveAsTemplate}
          onChange={(e) => setSaveAsTemplate(e.target.checked)}
          className="w-4 h-4 rounded mt-0.5 text-emerald-600 focus:ring-emerald-500 cursor-pointer accent-emerald-600"
        />
        <label htmlFor="saveAsTemplateCheckbox" className="text-xs text-slate-700 cursor-pointer select-none">
          <span className="font-black text-emerald-900 flex items-center gap-1.5">
            <BookmarkPlus className="w-4 h-4 text-emerald-600" />
            Lưu vào Thư Viện Mẫu (Tái sử dụng cho các học viên khác)
          </span>
          <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
            Sau khi lưu, giáo trình này sẽ xuất hiện trong tab <strong>"Thư Viện Đã Lưu"</strong> để bạn chọn ngay
            cho các học viên khác bất kỳ lúc nào mà không cần nhập lại.
          </p>
        </label>
      </div>

      {/* Bottom Actions */}
      <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
        <Button type="button" variant="outline" onClick={onClose} className="rounded-xl text-xs">
          Hủy bỏ
        </Button>
        <Button
          type="button"
          onClick={onSubmit}
          disabled={isGeneratingSubUnits || isExtracting}
          className="bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold px-6 shadow-xs cursor-pointer"
        >
          {isGeneratingSubUnits ? 'Đang tạo mục con...' : 'Tạo Giáo Trình & Áp Dụng'}
        </Button>
      </div>
    </div>
  );
};
