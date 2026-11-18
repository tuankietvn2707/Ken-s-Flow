import React from 'react';
import { motion } from 'motion/react';
import {
  FileText, Send, Check, Mic, X, AlertTriangle, Upload, Clock, Paperclip,
} from 'lucide-react';
import { toast } from 'sonner';
import { ClassSession } from '../../../types';
import { AudioRecorder } from '../AudioRecorder';
import { Button } from '../../ui/Button';
import RichTextEditor from '../../ui/RichTextEditor';

interface HomeworkSubmissionFormProps {
  cls: ClassSession;
  setSelectedHomeworkId: (id: string | null) => void;
  setActiveHomeworkFormType: (type: 'file' | 'quiz' | null) => void;
  answerText: string;
  setAnswerText: (text: string) => void;
  answerFile: { name: string; type: string; size: number; data: string } | null;
  setAnswerFile: (file: { name: string; type: string; size: number; data: string } | null) => void;
  answerAudio: { name: string; size: number; data: string } | null;
  setAnswerAudio: (audio: { name: string; size: number; data: string } | null) => void;
  isDragging: boolean;
  setIsDragging: (drag: boolean) => void;
  fileError: string;
  setFileError: (err: string) => void;
  submittingAnswer: boolean;
  uploadProgress: number | null;
  autoSaveStatus: 'idle' | 'saving' | 'saved' | 'error';
  handleSubmitAnswer: (cls: ClassSession, isDraft: boolean) => void;
  handleFileChange: (file: File) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}

export const HomeworkSubmissionForm: React.FC<HomeworkSubmissionFormProps> = ({
  cls,
  setSelectedHomeworkId,
  setActiveHomeworkFormType,
  answerText,
  setAnswerText,
  answerFile,
  setAnswerFile,
  answerAudio,
  setAnswerAudio,
  isDragging,
  setIsDragging,
  fileError,
  setFileError,
  submittingAnswer,
  uploadProgress,
  autoSaveStatus,
  handleSubmitAnswer,
  handleFileChange,
  fileInputRef,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      className="bg-white/80 backdrop-blur-xl border border-sky-100 rounded-2xl p-5 space-y-4 shadow-sm text-left"
    >
      <div className="flex items-center justify-between">
        <h5 className="text-sm font-black text-slate-800 flex items-center gap-1.5">
          <Send className="w-4 h-4 text-sky-500" />
          Trình bày bài làm của bạn
        </h5>
        <button
          type="button"
          onClick={() => {
            setSelectedHomeworkId(null);
            setActiveHomeworkFormType(null);
          }}
          className="px-3 py-1.5 bg-slate-50 border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-700 rounded-lg flex items-center justify-center transition-all cursor-pointer gap-1.5 font-bold text-xs"
          title="Tạm dừng làm bài"
        >
          <X className="w-3.5 h-3.5 stroke-[2.5]" />
          Tạm dừng
        </button>
      </div>

      <div className="space-y-4 text-left">
        <div className="space-y-1.5 text-left">
          <label className="text-xs font-bold text-slate-500 block text-left">Lời giải / Câu trả lời</label>
          <RichTextEditor
            value={answerText}
            onChange={setAnswerText}
            placeholder="Nhập nội dung bài làm hoặc ghi chú lời giải của bạn vào đây... (Hỗ trợ định dạng văn bản)"
            minHeight="140px"
          />
        </div>

        <div className="space-y-1.5 text-left">
          <label className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
            <Mic className="w-3.5 h-3.5 text-sky-500" />
            Ghi âm lời giải trực tiếp (Tối đa ~1-2 phút)
          </label>
          <AudioRecorder
            onAudioSave={(base64Data) => {
              if (base64Data.length > 650000) {
                setFileError(
                  'Bản ghi âm vượt quá giới hạn an toàn của hệ thống (tối đa ~1-2 phút). Vui lòng thu âm ngắn hơn hoặc dùng văn bản.'
                );
              } else {
                setFileError('');
              }
              setAnswerAudio({
                name: `ghi_am_${Date.now()}.webm`,
                size: Math.round(base64Data.length * 0.75),
                data: base64Data,
              });
            }}
            savedAudioBase64={answerAudio?.data || ''}
            onClearAudio={() => {
              setAnswerAudio(null);
              setFileError('');
            }}
          />
        </div>

        <div className="space-y-2 text-left">
          <label className="text-xs font-extrabold text-slate-500 flex items-center gap-1.5">
            <Paperclip className="w-3.5 h-3.5 text-slate-400" />
            Tệp đính kèm lời giải
          </label>

          <div className="p-3 bg-amber-50/90 border border-amber-200/90 rounded-2xl text-amber-800 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold text-amber-900">
                Tính năng tải lên tệp mới đang tạm dừng để nâng cấp bảo vệ dữ liệu
              </p>
              <p className="text-[11px] text-amber-700 leading-relaxed">
                Hệ thống đang nâng cấp cơ chế lưu trữ đa phiên bản (Versioned Storage) an toàn tuyệt đối. Tạm thời không
                nhận tệp đính kèm mới để tránh ghi đè dữ liệu cũ. Quý học viên vui lòng trình bày lời giải qua ô văn bản
                hoặc ghi âm trực tiếp. Tệp đã nộp từ trước vẫn được bảo toàn nguyên vẹn.
              </p>
            </div>
          </div>

          {!answerFile ? (
            <motion.div
              onDragOver={(e: React.DragEvent) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e: React.DragEvent) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleFileChange(file);
              }}
              onClick={() => {
                if (fileInputRef && fileInputRef.current) {
                  fileInputRef.current.click();
                }
              }}
              animate={{
                borderRadius: isDragging ? '30% 70% 70% 30% / 30% 30% 70% 70%' : '16px',
                scale: isDragging ? 1.03 : 1,
                borderColor: isDragging ? '#8b5cf6' : '#ddd6fe',
                backgroundColor: isDragging ? 'rgba(139, 92, 246, 0.08)' : 'rgba(245, 243, 255, 0.2)',
              }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
              className="w-full relative flex flex-col items-center justify-center gap-3 border-2 border-dashed rounded-2xl py-8 px-4 text-center cursor-pointer group bg-transparent focus:outline-none overflow-hidden"
            >
              <input
                type="file"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileChange(file);
                }}
                className="hidden"
                ref={fileInputRef as React.RefObject<HTMLInputElement>}
                accept=".doc,.docx,.pdf,.png,.jpg,.jpeg,.txt,.zip"
              />
              {isDragging && (
                <motion.div
                  className="absolute inset-0 bg-sky-400/10 pointer-events-none"
                  animate={{ scale: [0.9, 1.2], opacity: [0.5, 0] }}
                  transition={{ repeat: Infinity, duration: 1.5, ease: 'easeOut' }}
                />
              )}
              <div
                className={`p-4 rounded-full transition-transform ${
                  isDragging ? 'bg-sky-100 scale-110' : 'bg-sky-50 group-hover:scale-110'
                } duration-300`}
              >
                <Upload className="w-6 h-6 text-sky-500 shrink-0" />
              </div>
              <div className="flex flex-col gap-1 text-center">
                <span className="text-sm font-bold text-slate-700">
                  {isDragging ? 'Thả tệp của bạn tại đây...' : 'Chọn hoặc Kéo thả tệp vào đây'}
                </span>
                <span className="text-[10px] font-semibold text-slate-400">
                  Hỗ trợ tải lên tài liệu và ảnh lời giải của bạn
                </span>
              </div>
            </motion.div>
          ) : (
            <div className="space-y-3 text-left">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="relative bg-gradient-to-r from-sky-50/50 to-teal-50/50 border border-sky-100 rounded-2xl p-4 flex items-center justify-between gap-3 min-w-0 shadow-sm text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2.5 bg-sky-500 rounded-xl text-white shadow-md shadow-sky-500/20">
                    <FileText className="w-5 h-5 shrink-0" />
                  </div>
                  <div className="flex flex-col min-w-0 text-left">
                    <span className="text-xs font-black text-slate-800 truncate text-left">{answerFile.name}</span>
                    <span className="text-[10px] font-bold text-emerald-600 text-left">
                      {(answerFile.size / 1024).toFixed(1)} KB • Tệp đã nộp (Được bảo toàn nguyên vẹn)
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setAnswerFile(null);
                      toast.info('Đã ẩn tệp khỏi khung soạn thảo. Tệp gốc đã nộp trên hệ thống vẫn được lưu trữ an toàn.');
                    }}
                    title="Gỡ khỏi khung nộp bài (tệp cũ đã lưu trên hệ thống vẫn được bảo toàn nguyên vẹn)"
                    className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 p-2 rounded-xl transition-all cursor-pointer border-none bg-transparent"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>

              {uploadProgress !== null && (
                <div className="space-y-2 p-3 bg-gradient-to-r from-sky-50/40 to-teal-50/40 rounded-2xl border border-sky-100 shadow-sm mt-3 relative overflow-hidden text-left">
                  <div
                    className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 via-teal-500 to-sky-400 animate-shimmer"
                    style={{ backgroundSize: '200% 100%' }}
                  />
                  <div className="flex justify-between items-center text-xs flex-wrap">
                    <span className="font-extrabold text-sky-700 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-sky-500 animate-ping text-left" />
                      Đang gửi lời giải mượt mà...
                    </span>
                    <span className="font-mono font-black text-sky-500 text-right">{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden relative">
                    <motion.div
                      className="bg-gradient-to-r from-sky-400 to-teal-500 h-full rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${uploadProgress}%` }}
                      transition={{ duration: 0.1 }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {fileError && (
            <p className="text-xs font-bold text-rose-500 flex items-center gap-1 text-left">
              <AlertTriangle className="w-3.5 h-3.5" /> {fileError}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2.5 pt-2 flex-wrap">
          {autoSaveStatus !== 'idle' ? (
            <div className="flex items-center gap-1.5 text-[11px] font-bold">
              {autoSaveStatus === 'saving' && (
                <>
                  <span className="w-3 h-3 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                  <span className="text-amber-600 animate-pulse">Đang tự động lưu nháp...</span>
                </>
              )}
              {autoSaveStatus === 'saved' && (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-emerald-500">Đã tự động lưu nháp</span>
                </>
              )}
              {autoSaveStatus === 'error' && (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                  <span className="text-rose-500">Lỗi tự động lưu</span>
                </>
              )}
            </div>
          ) : (
            <div />
          )}
          <div className="flex justify-end gap-2.5 ml-auto">
            <button
              type="button"
              onClick={() => handleSubmitAnswer(cls, true)}
              disabled={submittingAnswer}
              className="rounded-xl px-4 py-2 bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
            >
              <Clock className="w-3.5 h-3.5" />
              Lưu nháp tạm thời
            </button>
            <Button
              onClick={() => handleSubmitAnswer(cls, false)}
              disabled={submittingAnswer}
              className="rounded-xl px-5 bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
              {submittingAnswer ? 'Đang nộp...' : 'Nộp bài chính thức'}
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
