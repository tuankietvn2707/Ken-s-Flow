import { quizLabel } from '../../lib/portalHomework';
import React from 'react';
import { motion } from 'motion/react';
import { Clock, Users, CheckCircle2, Edit2, Trash2 } from 'lucide-react';
import { ClassSession, formatVND } from '../../types';
import {
  calculateTimeRange,
  formatVietnameseDate,
  getStudentColor,
} from './classTrackerUtils';

interface ClassSessionCardProps {
  cls: ClassSession;
  studentName: string;
  studentRole?: string;
  onEdit: (cls: ClassSession) => void;
  onDelete: (id: string) => void;
}

export const ClassSessionCard: React.FC<ClassSessionCardProps> = ({
  cls,
  studentName,
  studentRole,
  onEdit,
  onDelete,
}) => {
  const dateInfo = formatVietnameseDate(cls.date);
  const isGroup = Boolean(cls.groupId || cls.groupName);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      whileHover={{ y: -3, transition: { duration: 0.2 } }}
      className="group bg-white hover:bg-sky-50/20 border-2 border-slate-100 hover:border-sky-300 rounded-[24px] p-4 sm:p-5 shadow-xs hover:shadow-md transition-all cursor-pointer relative grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-[140px_230px_1fr_130px_105px_90px] xl:grid-cols-[145px_250px_1fr_140px_110px_90px] items-center gap-3.5 lg:gap-4"
      onClick={() => onEdit(cls)}
    >
      <div className="order-1 col-span-1 lg:order-none lg:w-[140px] xl:w-[145px] shrink-0 min-w-0 flex flex-col items-start gap-1">
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-50 border border-slate-200/80 group-hover:border-sky-200 group-hover:bg-sky-50/50 transition-colors shrink-0">
          <span className="text-[11px] font-black uppercase tracking-wider text-sky-700">
            {dateInfo.dayOfWeek}
          </span>
          <span className="text-xs font-extrabold text-slate-800">{dateInfo.dateDisplay}</span>
        </div>
        {cls.time && (
          <div className="flex items-center gap-1 text-[11px] font-bold text-sky-700 bg-sky-50/70 border border-sky-100/80 px-2 py-0.5 rounded-lg whitespace-nowrap shrink-0">
            <Clock className="w-3 h-3 text-sky-500" />
            <span>{calculateTimeRange(cls.time, cls.duration)}</span>
          </div>
        )}
      </div>

      <div className="order-3 sm:order-2 col-span-2 sm:col-span-2 lg:order-none lg:col-span-1 lg:w-[230px] xl:w-[250px] shrink-0 min-w-0 flex items-center gap-1.5 overflow-hidden">
        <span
          className={`min-w-0 shrink max-w-full inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-white/60 shadow-2xs overflow-hidden ${getStudentColor(
            cls.studentId
          )}`}
          title={studentName}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70 shrink-0"></span>
          <span className="truncate">{studentName}</span>
        </span>
        {isGroup && (
          <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10.5px] font-black bg-amber-50 text-amber-800 border border-amber-200/80">
            <Users className="w-3 h-3 text-amber-600" />
            Nhóm
          </span>
        )}
      </div>

      <div className="order-4 sm:order-3 col-span-2 sm:col-span-3 lg:order-none lg:col-span-1 flex-1 min-w-0">
        <div className="flex flex-col gap-1 w-full">
          <p className="text-[14.5px] font-extrabold text-slate-800 leading-snug group-hover:text-sky-950 transition-colors break-words">
            {cls.type === 'exam_solve' && (
              <span className="inline-block mr-1.5 px-2 py-0.5 bg-violet-100 text-violet-700 text-[10px] rounded-lg font-black uppercase tracking-wider">
                Giải đề
              </span>
            )}
            {cls.topic}
          </p>

          {((cls.homeworkQuiz && cls.homeworkQuiz.length > 0) || cls.homeworkFile) && (
            <div className="flex flex-wrap gap-1.5 mt-0.5">
              {cls.homeworkQuiz && cls.homeworkQuiz.length > 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 font-bold rounded-lg bg-purple-50 text-purple-700 border border-purple-100">
                  📝 {quizLabel(cls)}
                </span>
              )}
              {cls.homeworkFile && (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 font-bold rounded-lg bg-blue-50 text-blue-700 border border-blue-100">
                  📎 {studentRole === 'client' ? 'File đính kèm' : 'File bài tập'}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="order-5 sm:order-4 col-span-1 lg:order-none lg:w-[130px] xl:w-[140px] shrink-0 text-left lg:text-right min-w-0">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
          Thời lượng / Học phí
        </span>
        <span className="text-sm font-black text-slate-900 font-mono">
          {cls.type === 'exam_solve' ? (
            <span className="text-violet-700 font-extrabold">
              {formatVND((cls.examPrice || 0) * cls.duration)}
            </span>
          ) : (
            <span className="text-slate-800">
              {cls.duration} <span className="text-xs text-slate-500 font-medium">buổi</span>
            </span>
          )}
        </span>
      </div>

      <div className="order-6 sm:order-5 col-span-1 lg:order-none lg:w-[105px] xl:w-[110px] shrink-0 flex items-center justify-end sm:justify-start lg:justify-center min-w-0">
        {cls.isPaid ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200/80 whitespace-nowrap">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            Đã thu
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-black bg-amber-50 text-amber-800 border border-amber-200/80 whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0"></span>
            Chưa thu
          </span>
        )}
      </div>

      <div
        className="order-2 sm:order-6 col-span-1 lg:order-none lg:w-[90px] shrink-0 flex items-center justify-end gap-1.5 min-w-0"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(cls);
          }}
          className="h-10 w-10 text-slate-600 hover:text-sky-700 hover:bg-sky-50 bg-slate-50 hover:border-sky-200 border border-slate-200/80 rounded-xl flex items-center justify-center cursor-pointer transition-all active:scale-95 shadow-2xs"
          title="Chỉnh sửa buổi học"
        >
          <Edit2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(cls.id);
          }}
          className="h-10 w-10 text-rose-500 hover:text-rose-700 hover:bg-rose-50 bg-slate-50 hover:border-rose-200 border border-slate-200/80 rounded-xl flex items-center justify-center cursor-pointer transition-all active:scale-95 shadow-2xs"
          title="Xoá buổi học"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
};
