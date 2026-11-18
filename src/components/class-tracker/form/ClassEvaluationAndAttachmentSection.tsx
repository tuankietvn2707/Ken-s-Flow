import React from 'react';
import { Upload, FileText, Download, X } from 'lucide-react';
import { Textarea } from '../../ui/Textarea';
import { ClassFormData } from '../classTrackerUtils';

interface ClassEvaluationAndAttachmentSectionProps {
  formData: ClassFormData;
  setFormData: React.Dispatch<React.SetStateAction<ClassFormData>>;
  isClientForForm: boolean;
  hasHomeworkFile: boolean;
  setHasHomeworkFile: (val: boolean) => void;
  homeworkFile: { name: string; type: string; size: number; data: string } | null;
  setHomeworkFile: (
    val: { name: string; type: string; size: number; data: string } | null
  ) => void;
  fileError: string;
  setFileError: (val: string) => void;
  handleFileChange: (file: File) => void;
  handleDownloadFile: () => void;
  isDownloading: boolean;
  uploadProgress: number | null;
}

export const ClassEvaluationAndAttachmentSection: React.FC<
  ClassEvaluationAndAttachmentSectionProps
> = ({
  formData,
  setFormData,
  isClientForForm,
  hasHomeworkFile,
  setHasHomeworkFile,
  homeworkFile,
  setHomeworkFile,
  fileError,
  setFileError,
  handleFileChange,
  handleDownloadFile,
  isDownloading,
  uploadProgress,
}) => {
  return (
    <>
      {formData.type !== 'exam_solve' && (
        <div className="sm:col-span-2 mt-4 pt-6 border-t border-sky-100/60">
          <h4 className="text-sm font-extrabold text-sky-600/90 uppercase tracking-widest mb-4">
            Detailed Evaluation
          </h4>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-sky-900/90 tracking-wide">
                Strengths
              </label>
              <Textarea
                rows={2}
                placeholder="What the student did well..."
                value={formData.strengths}
                onChange={(e) => setFormData({ ...formData, strengths: e.target.value })}
                className="rounded-[20px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] resize-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-sky-900/90 tracking-wide">
                Weaknesses
              </label>
              <Textarea
                rows={2}
                placeholder="Areas of improvement..."
                value={formData.weaknesses}
                onChange={(e) => setFormData({ ...formData, weaknesses: e.target.value })}
                className="rounded-[20px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] resize-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-sky-900/90 tracking-wide">
                Mistakes
              </label>
              <Textarea
                rows={2}
                placeholder="Common mistakes..."
                value={formData.mistakes}
                onChange={(e) => setFormData({ ...formData, mistakes: e.target.value })}
                className="rounded-[20px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] resize-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-sky-900/90 tracking-wide">
                Remedies
              </label>
              <Textarea
                rows={2}
                placeholder="Solutions or exercises to fix mistakes..."
                value={formData.remedies}
                onChange={(e) => setFormData({ ...formData, remedies: e.target.value })}
                className="rounded-[20px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] resize-none"
              />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-sm font-bold text-sky-900/90 tracking-wide">
                Next Lesson Prep
              </label>
              <Textarea
                rows={2}
                placeholder="To prepare for the next lesson..."
                value={formData.nextLessonPrep}
                onChange={(e) => setFormData({ ...formData, nextLessonPrep: e.target.value })}
                className="rounded-[20px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] resize-none"
              />
            </div>
          </div>
        </div>
      )}

      {isClientForForm && (
        <div className="sm:col-span-2 space-y-3 mt-4">
          <label className="block text-sm font-bold text-sky-900/90 tracking-wide">
            File Attachment / Delivery
          </label>
          <div className="flex flex-wrap gap-4">
            <label
              className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl border transition-all cursor-pointer select-none ${
                hasHomeworkFile
                  ? 'bg-sky-50/50 border-sky-200 text-sky-900 shadow-sm'
                  : 'bg-white border-slate-100 text-slate-500 hover:border-slate-200'
              }`}
            >
              <input
                type="checkbox"
                checked={hasHomeworkFile}
                onChange={(e) => setHasHomeworkFile(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
              />
              <div className="text-left">
                <p className="text-xs font-bold">Attach File (ZIP, PDF, DOC...)</p>
                <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                  Supports zip archive format
                </p>
              </div>
            </label>
          </div>
        </div>
      )}

      {isClientForForm && hasHomeworkFile && (
        <div className="p-4 bg-sky-50/50 rounded-2xl border border-sky-100">
          {homeworkFile ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-sky-100 shadow-sm">
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="w-10 h-10 rounded-lg bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-700 truncate">{homeworkFile.name}</p>
                    <p className="text-xs text-slate-500">
                      {(homeworkFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handleDownloadFile}
                    className="p-2 text-sky-600 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
                    title="Download this file"
                    disabled={isDownloading}
                  >
                    <Download className="w-4 h-4 animate-pulse-subtle" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHomeworkFile(null);
                      setFileError('');
                    }}
                    className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {uploadProgress !== null && (
                <div className="space-y-1.5 p-2 bg-white rounded-xl border border-sky-100 shadow-sm">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-sky-700 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-ping"></span>
                      Uploading to system...
                    </span>
                    <span className="font-bold text-sky-600">{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-sky-400 to-indigo-500 h-full rounded-full transition-all duration-300 ease-out"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div>
              <input
                type="file"
                id="homework-file-upload"
                className="hidden"
                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.zip,.rar,.7z"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileChange(file);
                }}
              />
              <label
                htmlFor="homework-file-upload"
                className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-sky-200 rounded-xl cursor-pointer bg-white hover:bg-sky-50/50 hover:border-sky-400 transition-all group"
              >
                <div className="w-10 h-10 rounded-full bg-sky-50 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <Upload className="w-5 h-5 text-sky-500" />
                </div>
                <p className="text-sm font-bold text-sky-900">Click to choose file</p>
                <p className="text-xs font-semibold text-slate-400 mt-1">
                  PDF, Word, Image, Zip Archive (Max 50MB)
                </p>
              </label>
            </div>
          )}
          {fileError && <p className="text-xs font-bold text-rose-500 mt-2">{fileError}</p>}
        </div>
      )}
    </>
  );
};
