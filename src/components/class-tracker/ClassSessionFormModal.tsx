import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X, AlertTriangle, Sparkles, Clock, Sun, Moon, Sunset } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Student, StudentGroup } from '../../types';
import { soundEffects } from '../../utils/soundEffects';
import {
  ClassFormData,
  calculateTimeRange,
  formatThousandSeparator,
  MORNING_PRESETS,
  AFTERNOON_PRESETS,
  EVENING_PRESETS,
} from './classTrackerUtils';
import { ClassStudentPickerField } from './form/ClassStudentPickerField';
import { ClassEvaluationAndAttachmentSection } from './form/ClassEvaluationAndAttachmentSection';

interface ClassSessionFormModalProps {
  isOpen: boolean;
  editingId: string | null;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  formError: string;
  formData: ClassFormData;
  setFormData: React.Dispatch<React.SetStateAction<ClassFormData>>;
  students: Student[];
  groups: StudentGroup[];
  isClientForForm: boolean;
  isSubmitting: boolean;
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
  isLoadingClassDetail?: boolean;
  classDetailError?: string | null;
  onRetryClassDetail?: () => void;
  uploadProgress: number | null;
}

export const ClassSessionFormModal: React.FC<ClassSessionFormModalProps> = ({
  isOpen,
  editingId,
  onClose,
  onSubmit,
  formError,
  formData,
  setFormData,
  students,
  groups,
  isClientForForm,
  isSubmitting,
  hasHomeworkFile,
  setHasHomeworkFile,
  homeworkFile,
  setHomeworkFile,
  fileError,
  setFileError,
  handleFileChange,
  handleDownloadFile,
  isDownloading,
  isLoadingClassDetail = false,
  classDetailError = null,
  onRetryClassDetail,
  uploadProgress,
}) => {
  const selectPresetTime = (t: string) => {
    setFormData((prev) => ({ ...prev, time: t }));
    soundEffects.playClick();
  };

  const setQuickDate = (type: 'today' | 'yesterday' | 'tomorrow') => {
    const d = new Date();
    if (type === 'yesterday') d.setDate(d.getDate() - 1);
    if (type === 'tomorrow') d.setDate(d.getDate() + 1);
    setFormData((prev) => ({ ...prev, date: d.toISOString().split('T')[0] }));
    soundEffects.playClick();
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="class-session-form-modal-wrapper"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1.0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-2xl rounded-[32px] overflow-hidden p-6 sm:p-8 relative w-full max-w-4xl z-10 max-h-[85vh] overflow-y-auto flex flex-col my-auto"
          >
            <Button
              variant="ghost"
              size="icon"
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 sm:top-6 sm:right-6 text-sky-400 hover:text-sky-600 hover:bg-slate-100 rounded-2xl w-10 h-10 transition-all duration-300 z-10 cursor-pointer border-none"
            >
              <X className="w-5 h-5" />
            </Button>

            <div className="mb-6 flex items-center gap-2 pr-10">
              <Sparkles className="w-5 h-5 text-sky-500 shrink-0" />
              <h2 className="text-xl font-extrabold text-sky-950 tracking-tight">
                {editingId ? 'Edit Class Details' : 'Add New Class'}
              </h2>
            </div>

            <div className="flex-1">
              {isLoadingClassDetail && (
                <div className="mb-4 px-4 py-2.5 bg-sky-50 text-sky-700 text-xs font-semibold rounded-2xl border border-sky-200 flex items-center gap-2">
                  <div className="w-3.5 h-3.5 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
                  <span>Đang tải chi tiết buổi học & bài tập...</span>
                </div>
              )}
              {classDetailError && (
                <div className="mb-4 px-4 py-2.5 bg-rose-50 text-rose-700 text-xs font-semibold rounded-2xl border border-rose-200 flex items-center justify-between gap-2">
                  <span>{classDetailError}</span>
                  {onRetryClassDetail && (
                    <button
                      type="button"
                      onClick={onRetryClassDetail}
                      className="underline font-bold cursor-pointer bg-transparent border-none text-rose-700"
                    >
                      Thử lại
                    </button>
                  )}
                </div>
              )}
              {formError && (
                <div className="mb-6 p-4 bg-rose-50/80 text-rose-700 text-sm rounded-2xl border border-rose-200/60 shadow-sm animate-pulse-once">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    <span className="font-semibold">{formError}</span>
                  </div>
                </div>
              )}
              <form onSubmit={onSubmit} className="space-y-5" noValidate>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <ClassStudentPickerField
                    isModalOpen={isOpen}
                    formData={formData}
                    setFormData={setFormData}
                    students={students}
                    groups={groups}
                  />

                  <div className="space-y-1.5">
                    <label className="block text-sm font-bold text-sky-950 tracking-wide">
                      Hình thức <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex bg-slate-100/90 p-1 rounded-[18px] border border-slate-200/80 h-11 items-center">
                      <button
                        type="button"
                        onClick={() => {
                          setFormData({ ...formData, type: 'class' });
                          soundEffects.playClick();
                        }}
                        className={`flex-1 h-9 flex items-center justify-center gap-1.5 rounded-[14px] text-xs font-extrabold transition-all cursor-pointer ${
                          (formData.type || 'class') === 'class'
                            ? 'bg-white text-sky-700 shadow-sm border border-slate-200/50'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <span>🎓</span> Buổi học kèm
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFormData({ ...formData, type: 'exam_solve' });
                          soundEffects.playClick();
                        }}
                        className={`flex-1 h-9 flex items-center justify-center gap-1.5 rounded-[14px] text-xs font-extrabold transition-all cursor-pointer ${
                          formData.type === 'exam_solve'
                            ? 'bg-white text-violet-700 shadow-sm border border-slate-200/50'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <span>✍️</span> Giải đề thi
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {formData.type === 'exam_solve' ? (
                      <>
                        <label className="block text-sm font-bold text-sky-950 tracking-wide">
                          Giá giải đề (VND) <span className="text-rose-500">*</span>
                        </label>
                        <Input
                          type="text"
                          placeholder="150,000"
                          value={formData.examPrice || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              examPrice: formatThousandSeparator(e.target.value),
                            })
                          }
                          className="rounded-[16px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11 text-sm font-bold"
                        />
                      </>
                    ) : (
                      <>
                        <div className="flex items-center justify-between">
                          <label className="block text-sm font-bold text-sky-950 tracking-wide">
                            Thời lượng buổi học <span className="text-rose-500">*</span>
                          </label>
                          <span className="text-[11px] font-semibold text-slate-400">
                            1 buổi = 1.5h
                          </span>
                        </div>
                        <Input
                          type="number"
                          min="0.5"
                          step="0.5"
                          value={formData.duration}
                          onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                          className="rounded-[16px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11 text-sm font-bold"
                        />
                        {!isClientForForm && (
                          <div className="pt-2 space-y-1">
                            <label className="block text-xs font-bold text-slate-600">
                              Đơn giá buổi này (VNĐ)
                            </label>
                            <Input
                              type="text"
                              placeholder={(() => {
                                const selectedStd = students.find(
                                  (s) => s.id === formData.studentId
                                );
                                return selectedStd?.fee
                                  ? `Mặc định: ${formatThousandSeparator(selectedStd.fee)} VNĐ`
                                  : 'Mặc định theo học viên';
                              })()}
                              value={formData.unitFee || ''}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  unitFee: formatThousandSeparator(e.target.value),
                                })
                              }
                              className="rounded-[14px] bg-white/80 border-sky-100 hover:border-sky-200 focus:border-sky-400 h-10 text-xs font-bold"
                            />
                            <p className="text-[11px] text-slate-400">
                              Để trống sẽ lấy học phí hiện tại của học viên; chỉnh nếu buổi này áp dụng mức giá riêng.
                            </p>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-sm font-bold text-sky-950 tracking-wide">
                        Ngày học <span className="text-rose-500">*</span>
                      </label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setQuickDate('today')}
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-lg border transition-all cursor-pointer ${
                            formData.date === new Date().toISOString().split('T')[0]
                              ? 'bg-sky-50 text-sky-700 border-sky-300 font-extrabold'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          Hôm nay
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickDate('yesterday')}
                          className="text-[11px] font-bold px-2 py-0.5 rounded-lg border bg-white text-slate-600 border-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
                        >
                          Hôm qua
                        </button>
                      </div>
                    </div>
                    <Input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      className="rounded-[16px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11 text-sm font-bold"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-sm font-bold text-sky-950 tracking-wide flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-sky-600" />
                        Giờ học (Tuỳ chọn)
                      </label>
                      {formData.time ? (
                        <button
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, time: '' });
                            soundEffects.playClick();
                          }}
                          className="text-[11px] font-bold text-rose-500 hover:text-rose-700 flex items-center gap-0.5 cursor-pointer"
                        >
                          <X className="w-3 h-3" /> Xoá giờ
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">
                          Để trống nếu chưa rõ
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type="time"
                        value={formData.time}
                        onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                        className="w-full rounded-[16px] bg-white/80 border border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11 px-4 text-sm font-bold text-slate-800 cursor-pointer"
                      />
                      {formData.time && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-lg border border-sky-200 pointer-events-none">
                          {calculateTimeRange(formData.time, Number(formData.duration) || 1)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-2 space-y-2 bg-slate-50/70 p-3.5 rounded-[22px] border border-slate-200/80 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-sky-600" />
                        Chọn nhanh ca học phổ biến
                      </span>
                      {formData.time && (
                        <span className="text-xs font-extrabold text-sky-700 font-mono">
                          Đang chọn: {formData.time}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="bg-white rounded-2xl p-2.5 border border-slate-200/80 shadow-2xs space-y-2">
                        <div className="flex items-center justify-center gap-1.5 text-xs font-black text-amber-800 border-b border-slate-100 pb-1.5">
                          <Sun className="w-3.5 h-3.5 text-amber-500" /> Ca Sáng
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {MORNING_PRESETS.map((qt) => (
                            <button
                              key={qt}
                              type="button"
                              onClick={() => selectPresetTime(qt)}
                              className={`py-1.5 px-1 rounded-xl text-xs font-extrabold text-center transition-all cursor-pointer border ${
                                formData.time === qt
                                  ? 'bg-amber-500 text-white border-amber-600 shadow-2xs'
                                  : 'bg-slate-50 hover:bg-amber-50 text-slate-700 border-slate-200/60 hover:border-amber-200'
                              }`}
                            >
                              {qt}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="bg-white rounded-2xl p-2.5 border border-slate-200/80 shadow-2xs space-y-2">
                        <div className="flex items-center justify-center gap-1.5 text-xs font-black text-orange-800 border-b border-slate-100 pb-1.5">
                          <Sunset className="w-3.5 h-3.5 text-orange-500" /> Ca Chiều
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {AFTERNOON_PRESETS.map((qt) => (
                            <button
                              key={qt}
                              type="button"
                              onClick={() => selectPresetTime(qt)}
                              className={`py-1.5 px-1 rounded-xl text-xs font-extrabold text-center transition-all cursor-pointer border ${
                                formData.time === qt
                                  ? 'bg-orange-500 text-white border-orange-600 shadow-2xs'
                                  : 'bg-slate-50 hover:bg-orange-50 text-slate-700 border-slate-200/60 hover:border-orange-200'
                              }`}
                            >
                              {qt}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="bg-white rounded-2xl p-2.5 border border-slate-200/80 shadow-2xs space-y-2">
                        <div className="flex items-center justify-center gap-1.5 text-xs font-black text-indigo-800 border-b border-slate-100 pb-1.5">
                          <Moon className="w-3.5 h-3.5 text-indigo-500" /> Ca Tối
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {EVENING_PRESETS.map((qt) => (
                            <button
                              key={qt}
                              type="button"
                              onClick={() => selectPresetTime(qt)}
                              className={`py-1.5 px-1 rounded-xl text-xs font-extrabold text-center transition-all cursor-pointer border ${
                                formData.time === qt
                                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-2xs'
                                  : 'bg-slate-50 hover:bg-indigo-50 text-slate-700 border-slate-200/60 hover:border-indigo-200'
                              }`}
                            >
                              {qt}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="block text-sm font-bold text-sky-950 tracking-wide">
                      {formData.type === 'exam_solve'
                        ? 'Tên đề thi / Môn giải đề'
                        : 'Chủ đề buổi học'}{' '}
                      <span className="text-rose-500">*</span>
                    </label>
                    <Input
                      type="text"
                      placeholder={
                        formData.type === 'exam_solve'
                          ? 'Ví dụ: Đề thi cuối kỳ Toán 12, Giải bài tập Hoá...'
                          : 'Ví dụ: Thì hiện tại hoàn thành, Luyện nói phản xạ...'
                      }
                      value={formData.topic}
                      onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                      className="rounded-[16px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11 text-sm font-bold"
                    />
                  </div>
                </div>

                <ClassEvaluationAndAttachmentSection
                  formData={formData}
                  setFormData={setFormData}
                  isClientForForm={isClientForForm}
                  hasHomeworkFile={hasHomeworkFile}
                  setHasHomeworkFile={setHasHomeworkFile}
                  homeworkFile={homeworkFile}
                  setHomeworkFile={setHomeworkFile}
                  fileError={fileError}
                  setFileError={setFileError}
                  handleFileChange={handleFileChange}
                  handleDownloadFile={handleDownloadFile}
                  isDownloading={isDownloading}
                  uploadProgress={uploadProgress}
                />

                <div className="flex justify-end pt-6 gap-3 border-t border-sky-100/60">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    className="rounded-[16px] border-sky-200 hover:bg-sky-50 font-semibold px-6"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={students.length === 0 || isSubmitting}
                    className="rounded-[16px] bg-gradient-to-r from-sky-400 to-sky-500 hover:from-sky-500 hover:to-sky-600 text-white shadow-[0_4px_16px_rgba(56,189,248,0.3)] hover:shadow-[0_8px_24px_rgba(56,189,248,0.4)] font-semibold px-8"
                  >
                    {isSubmitting && (
                      <svg
                        className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                    )}
                    {editingId ? 'Save Changes' : 'Save'}
                  </Button>
                </div>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
