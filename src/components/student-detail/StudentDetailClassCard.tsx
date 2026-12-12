import React from 'react';
import { motion } from 'motion/react';
import {
  Calendar, Clock, Check, Paperclip, FileText, Sparkles, AlertCircle, Lightbulb,
} from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { toast } from 'sonner';
import { Student, ClassSession, formatVND, parseDateSafe } from '../../types';
import { Button } from '../ui/Button';
import { auth, db } from '../../firebase';
import { downloadBase64File } from '../../lib/utils';
import { calculateSessionFee, getSessionUnitFee } from '../../utils/financialCalculations';

const calculateTimeRange = (startTime: string | undefined, durationSessions: number): string => {
  if (!startTime) return '';
  const [hours, minutes] = startTime.split(':').map(Number);
  if (isNaN(hours) || isNaN(minutes)) return startTime;
  const totalMinutes = hours * 60 + minutes + durationSessions * 90;
  const endHours = Math.floor(totalMinutes / 60) % 24;
  const endMinutes = Math.round(totalMinutes % 60);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${startTime} - ${pad(endHours)}:${pad(endMinutes)}`;
};

interface StudentDetailClassCardProps {
  cls: ClassSession;
  idx: number;
  isPaid: boolean;
  currentStudent: Student;
  markClassesAsPaid?: (
    studentId: string,
    classIds: string[],
    studentName: string,
    amount: number,
    unpaidSessions: number
  ) => void;
}

export const StudentDetailClassCard: React.FC<StudentDetailClassCardProps> = ({
  cls,
  idx,
  isPaid,
  currentStudent,
  markClassesAsPaid,
}) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.02 + idx * 0.015, duration: 0.25 }}
  >
    <div
      className={`bg-white rounded-2xl border ${
        isPaid ? 'border-slate-200/90' : 'border-amber-200/90 shadow-sm'
      } overflow-hidden transition-all hover:border-slate-300`}
    >
      <div
        className={`px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 ${
          isPaid ? 'bg-slate-50/80 border-slate-100' : 'bg-gradient-to-r from-amber-50/70 to-orange-50/40 border-amber-100'
        }`}
      >
        <div className="flex items-center flex-wrap gap-2.5">
          <span
            className={`text-xs font-bold px-3 py-1 rounded-xl shadow-2xs ${
              isPaid ? 'bg-white text-slate-800 border border-slate-200' : 'bg-amber-500 text-white'
            }`}
          >
            {cls.type === 'exam_solve' ? 'Khóa' : 'Buổi'} {idx + 1}
          </span>
          <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            {!isNaN(parseDateSafe(cls.date).getTime())
              ? parseDateSafe(cls.date).toLocaleDateString('vi-VN', {
                  weekday: 'short',
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                })
              : 'Chưa có ngày'}
          </span>
          {cls.time && (
            <span className="text-xs font-semibold text-slate-600 bg-white/90 px-2.5 py-0.5 rounded-lg border border-slate-200/80 flex items-center gap-1">
              <Clock className="w-3 h-3 text-sky-500" />
              {calculateTimeRange(cls.time, cls.duration)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700">
            {cls.duration} {cls.type === 'exam_solve' ? 'khoá' : 'buổi'} (
            {formatVND(calculateSessionFee(cls, currentStudent))})
            {cls.unitFee !== undefined &&
              cls.unitFee !== currentStudent.fee &&
              cls.type !== 'exam_solve' && (
                <span className="ml-1 text-[10px] text-slate-500 font-semibold">
                  • {formatVND(getSessionUnitFee(cls, currentStudent))}/buổi
                </span>
              )}
          </span>
          <span
            className={`text-xs font-extrabold px-3 py-1 rounded-full ${
              isPaid
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                : 'bg-amber-100 text-amber-900 border border-amber-200'
            }`}
          >
            {isPaid ? '✓ Đã thanh toán' : '⏳ Chưa thanh toán'}
          </span>
        </div>
      </div>

      <div className="p-5 space-y-4">
        <div>
          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">
            Chủ đề & Nội dung bài giảng
          </span>
          <h5 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">{cls.topic || '—'}</h5>
        </div>

        {cls.notes && (
          <div className="p-3.5 rounded-xl bg-sky-50/50 border border-sky-100/80 text-xs text-slate-800 leading-relaxed space-y-1">
            <span className="font-bold text-sky-800 flex items-center gap-1.5 text-[11px]">
              <FileText className="w-3.5 h-3.5 text-sky-600" />
              Nhận xét buổi học:
            </span>
            <p className="text-slate-700 whitespace-pre-wrap">{cls.notes}</p>
          </div>
        )}

        {(cls.strengths || cls.weaknesses || cls.remedies) && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-1">
            {cls.strengths && (
              <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50/90 via-emerald-50/40 to-teal-50/60 border border-emerald-200/90 text-emerald-950 space-y-2 shadow-2xs">
                <div className="flex items-center justify-between">
                  <p className="font-extrabold text-emerald-800 flex items-center gap-1.5 text-[11px] uppercase tracking-wide">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    Ưu điểm
                  </p>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-200/70 text-emerald-800">
                    Tiếp thu tốt
                  </span>
                </div>
                <p className="text-slate-700 whitespace-pre-wrap leading-relaxed font-medium">{cls.strengths}</p>
              </div>
            )}

            {cls.weaknesses && (
              <div className="p-4 rounded-2xl bg-gradient-to-br from-rose-50/90 via-rose-50/40 to-orange-50/60 border border-rose-200/90 text-rose-950 space-y-2 shadow-2xs">
                <div className="flex items-center justify-between">
                  <p className="font-extrabold text-rose-800 flex items-center gap-1.5 text-[11px] uppercase tracking-wide">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                    Cần lưu ý
                  </p>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-200/70 text-rose-800">
                    Chưa vững
                  </span>
                </div>
                <p className="text-slate-700 whitespace-pre-wrap leading-relaxed font-medium">{cls.weaknesses}</p>
              </div>
            )}

            {cls.remedies && (
              <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/90 via-indigo-50/40 to-purple-50/60 border border-indigo-200/90 text-indigo-950 space-y-2 shadow-2xs">
                <div className="flex items-center justify-between">
                  <p className="font-extrabold text-indigo-800 flex items-center gap-1.5 text-[11px] uppercase tracking-wide">
                    <Lightbulb className="w-3.5 h-3.5 text-indigo-600" />
                    Giải pháp
                  </p>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-indigo-200/70 text-indigo-800">
                    Khắc phục
                  </span>
                </div>
                <p className="text-slate-700 whitespace-pre-wrap leading-relaxed font-medium">{cls.remedies}</p>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100">
          <div>
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">
              Bài tập về nhà
            </span>
            <p className="text-xs font-semibold text-slate-800">{cls.homework || 'Không có bài tập được giao'}</p>
          </div>

          <div>
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">
              Trạng thái làm bài
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-bold ${
                cls.homeworkDone
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {cls.homeworkDone ? '✓ Đã hoàn thành' : '• Chưa hoàn thành / Chưa giao'}
            </span>
          </div>
        </div>

        {cls.homeworkFile && (
          <div className="p-3 bg-sky-50/70 border border-sky-100 rounded-xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-sky-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate max-w-[200px] sm:max-w-md">
                  {cls.homeworkFile.name}
                </p>
                <p className="text-[10px] text-slate-400">
                  {(cls.homeworkFile.size / 1024).toFixed(1)} KB • Tệp đính kèm
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                if (!cls.homeworkFile) return;
                if (cls.homeworkFile.data === 'chunked') {
                  const tutorId = auth.currentUser?.uid;
                  if (!tutorId) {
                    toast.error('Không tìm thấy thông tin gia sư.');
                    return;
                  }
                  const toastId = toast.loading('Đang chuẩn bị tải tệp về...');
                  try {
                    const chunksRef = collection(db, `users/${tutorId}/classes/${cls.id}/chunks`);
                    const snapshot = await getDocs(chunksRef);
                    const sortedChunks = snapshot.docs.map((d) => d.data());
                    sortedChunks.sort((a, b) => a.chunkIndex - b.chunkIndex);
                    const fullBase64 = sortedChunks.map((c) => c.data).join('');
                    downloadBase64File(fullBase64, cls.homeworkFile.name);
                    toast.dismiss(toastId);
                    toast.success('Tải tệp xuống thành công!');
                  } catch (error) {
                    console.error('Error downloading chunked file:', error);
                    toast.dismiss(toastId);
                    toast.error('Lỗi khi tải tệp. Vui lòng thử lại.');
                  }
                } else {
                  try {
                    downloadBase64File(cls.homeworkFile.data, cls.homeworkFile.name);
                    toast.success('Đang tải file...');
                  } catch (error) {
                    console.error('Error direct download:', error);
                    toast.error('Lỗi khi tải tệp.');
                  }
                }
              }}
              className="px-3.5 py-1.5 text-xs font-bold text-sky-700 bg-white hover:bg-sky-100 border border-sky-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 shadow-2xs"
            >
              <Paperclip className="w-3.5 h-3.5" /> Tải về
            </button>
          </div>
        )}

        {!isPaid && markClassesAsPaid && (
          <div className="pt-3 border-t border-slate-100 flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const duration = cls.duration !== undefined ? Number(cls.duration) : 1;
                const amount = calculateSessionFee(cls, currentStudent);
                markClassesAsPaid(
                  currentStudent.id,
                  [cls.id],
                  currentStudent.name,
                  amount,
                  duration
                );
              }}
              className="text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200 cursor-pointer rounded-xl"
            >
              <Check className="w-3.5 h-3.5 mr-1" />
              Đánh dấu đã thu phí buổi này ({formatVND(calculateSessionFee(cls, currentStudent))})
            </Button>
          </div>
        )}
      </div>
    </div>
  </motion.div>
);
