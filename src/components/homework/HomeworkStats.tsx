import React from 'react';
import { motion } from 'motion/react';
import { BookOpen, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { NumberTicker } from '../ui/NumberTicker';

interface HomeworkStatsProps {
  totalHomeworks: number;
  pendingHomeworks: number;
  reviewedHomeworks: number;
  noSubmissionHomeworks: number;
}

export function HomeworkStats({
  totalHomeworks,
  pendingHomeworks,
  reviewedHomeworks,
  noSubmissionHomeworks,
}: HomeworkStatsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {/* Card 1: Total Homeworks */}
      <motion.div
        whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 15 } }}
        className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] rounded-[24px] p-6 flex flex-col justify-between min-h-[140px]"
      >
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-br from-sky-400 to-sky-500 p-3 rounded-2xl text-white border-2 border-sky-300/40">
            <BookOpen className="h-5 w-5 stroke-[2.5]" />
          </div>
          <div>
            <span className="text-xs font-black text-sky-600 uppercase tracking-widest font-mono">TOTAL ASSIGNED</span>
            <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Tổng số bài tập đã giao</span>
          </div>
        </div>
        <div className="mt-4 flex items-baseline justify-between">
          <span className="text-xs text-sky-700 font-extrabold bg-sky-50 px-2.5 py-1 rounded-xl border-2 border-sky-100">Đã giao</span>
          <span className="text-4xl font-black text-slate-800 tracking-tight">
            <NumberTicker value={totalHomeworks} />
          </span>
        </div>
      </motion.div>

      {/* Card 2: Pending Review */}
      <motion.div
        whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 15 } }}
        className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] rounded-[24px] p-6 flex flex-col justify-between min-h-[140px]"
      >
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-br from-amber-400 to-amber-500 p-3 rounded-2xl text-white border-2 border-amber-300/40">
            <Clock className="h-5 w-5 stroke-[2.5]" />
          </div>
          <div>
            <span className="text-xs font-black text-amber-600 uppercase tracking-widest font-mono">PENDING GRADING</span>
            <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Bài tập đang chờ chấm</span>
          </div>
        </div>
        <div className="mt-4 flex items-baseline justify-between">
          <span className="text-xs text-amber-700 font-extrabold bg-amber-50 px-2.5 py-1 rounded-xl border-2 border-amber-100">Chờ chấm</span>
          <span className="text-4xl font-black text-slate-800 tracking-tight">
            <NumberTicker value={pendingHomeworks} />
          </span>
        </div>
      </motion.div>

      {/* Card 3: Graded */}
      <motion.div
        whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 15 } }}
        className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] rounded-[24px] p-6 flex flex-col justify-between min-h-[140px]"
      >
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-br from-emerald-400 to-emerald-500 p-3 rounded-2xl text-white border-2 border-emerald-300/40">
            <CheckCircle2 className="h-5 w-5 stroke-[2.5]" />
          </div>
          <div>
            <span className="text-xs font-black text-emerald-600 uppercase tracking-widest font-mono">GRADED HOMEWORKS</span>
            <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Bài tập đã hoàn thành chấm</span>
          </div>
        </div>
        <div className="mt-4 flex items-baseline justify-between">
          <span className="text-xs text-emerald-700 font-extrabold bg-emerald-50 px-2.5 py-1 rounded-xl border-2 border-emerald-100">Đã chấm</span>
          <span className="text-4xl font-black text-slate-800 tracking-tight">
            <NumberTicker value={reviewedHomeworks} />
          </span>
        </div>
      </motion.div>

      {/* Card 4: Not Submitted */}
      <motion.div
        whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 15 } }}
        className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] rounded-[24px] p-6 flex flex-col justify-between min-h-[140px]"
      >
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-br from-rose-400 to-rose-500 p-3 rounded-2xl text-white border-2 border-rose-300/40">
            <AlertCircle className="h-5 w-5 stroke-[2.5]" />
          </div>
          <div>
            <span className="text-xs font-black text-rose-600 uppercase tracking-widest font-mono">NOT SUBMITTED</span>
            <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Chưa nộp / quá hạn</span>
          </div>
        </div>
        <div className="mt-4 flex items-baseline justify-between">
          <span className="text-xs text-rose-700 font-extrabold bg-rose-50 px-2.5 py-1 rounded-xl border-2 border-rose-100">Chưa nộp</span>
          <span className="text-4xl font-black text-slate-800 tracking-tight">
            <NumberTicker value={noSubmissionHomeworks} />
          </span>
        </div>
      </motion.div>
    </div>
  );
}
