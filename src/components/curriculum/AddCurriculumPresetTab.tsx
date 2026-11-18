import React from 'react';
import { BookOpen, Check, FileText, Layers, Link as LinkIcon, Trash2, Upload } from 'lucide-react';
import { Button } from '../ui/Button';
import { CURRICULUM_PRESETS, CurriculumPreset } from './CurriculumPresets';
import { UploadedBookFile } from './curriculumModalUtils';

interface AddCurriculumPresetTabProps {
  selectedPresetId: string;
  setSelectedPresetId: (id: string) => void;
  currentPreset: CurriculumPreset | undefined;
  linkUrl: string;
  setLinkUrl: (val: string) => void;
  uploadedFile: UploadedBookFile | null;
  setUploadedFile: (val: UploadedBookFile | null) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export const AddCurriculumPresetTab: React.FC<AddCurriculumPresetTabProps> = ({
  selectedPresetId,
  setSelectedPresetId,
  currentPreset,
  linkUrl,
  setLinkUrl,
  uploadedFile,
  setUploadedFile,
  fileInputRef,
  onFileUpload,
  onClose,
  onSubmit,
}) => {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">
          Chọn bộ sách giáo trình quốc tế có sẵn:
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[260px] overflow-y-auto pr-1">
          {CURRICULUM_PRESETS.map((p) => {
            const isSelected = selectedPresetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPresetId(p.id)}
                className={`text-left p-3 rounded-2xl border-2 transition-all flex items-start gap-3 cursor-pointer ${
                  isSelected
                    ? 'border-sky-500 bg-sky-50/60 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs font-black text-sm"
                  style={{ backgroundColor: p.coverColor }}
                >
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-black text-slate-800 line-clamp-1">{p.title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                      {p.level}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">{p.units.length} Units</span>
                  </div>
                </div>
                {isSelected && (
                  <div className="w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {currentPreset && (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-600" />
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                Danh sách bài học trong giáo trình ({currentPreset.units.length} Units)
              </span>
            </div>
            <span className="text-[11px] font-bold text-sky-700 bg-sky-100 px-2.5 py-0.5 rounded-full">
              Sẵn sàng theo dõi %
            </span>
          </div>

          <div className="max-h-[170px] overflow-y-auto space-y-1.5 pr-1 text-xs">
            {currentPreset.units.map((u, idx) => (
              <div key={idx} className="flex items-center gap-2 p-2 rounded-xl bg-white border border-slate-100">
                <span className="w-5 h-5 rounded-lg bg-slate-100 text-slate-600 font-black flex items-center justify-center text-[10px] shrink-0">
                  {idx + 1}
                </span>
                <span className="font-bold text-slate-800 flex-1 truncate">{u.title}</span>
                {u.subUnits && u.subUnits.length > 0 && (
                  <span className="text-[10px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md shrink-0 border border-sky-100">
                    {u.subUnits.length} mục con
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
            <LinkIcon className="w-3.5 h-3.5 text-slate-400" />
            Đường dẫn tài liệu online (Tùy chọn)
          </label>
          <input
            type="url"
            placeholder="https://drive.google.com/..."
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 outline-none focus:border-sky-400 focus:bg-white"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
            <Upload className="w-3.5 h-3.5 text-slate-400" />
            Tải lên tệp sách PDF/Word (Tùy chọn)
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
              className="text-xs h-9 py-1 px-3 w-full border-dashed rounded-xl truncate flex items-center justify-center gap-1.5"
              onClick={() => fileInputRef.current?.click()}
            >
              <FileText className="w-3.5 h-3.5 text-sky-600" />
              {uploadedFile ? uploadedFile.name : 'Chọn file sách (PDF/DOC)'}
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

      <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
        <Button type="button" variant="outline" onClick={onClose} className="rounded-xl text-xs">
          Hủy bỏ
        </Button>
        <Button
          type="button"
          onClick={onSubmit}
          className="bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold px-6 shadow-xs cursor-pointer"
        >
          Áp Dụng Giáo Trình Này
        </Button>
      </div>
    </div>
  );
};
