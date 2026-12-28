import React from 'react';
import { motion } from 'motion/react';
import { BookOpen, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { NumberTicker } from '../ui/NumberTicker';
import { TetBentoDecor, TetIconBlossomBadge } from '../dashboard/TetBentoDecor';

interface HomeworkStatsProps {
  totalHomeworks: number;
  pendingHomeworks: number;
  reviewedHomeworks: number;
  noSubmissionHomeworks: number;
  isNationalDayTheme?: boolean;
  isTetTheme?: boolean;
  filterStatus?: 'all' | 'pending' | 'reviewed' | 'no_submission';
  onSelectFilter?: (status: 'all' | 'pending' | 'reviewed' | 'no_submission') => void;
}

export const HomeworkStats = React.memo(function HomeworkStats({
  totalHomeworks,
  pendingHomeworks,
  reviewedHomeworks,
  noSubmissionHomeworks,
  isNationalDayTheme = false,
  isTetTheme = false,
  filterStatus,
  onSelectFilter,
}: HomeworkStatsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
      {/* Card 1: Total Homeworks */}
      <motion.div
        whileHover={{ y: -4, transition: { type: "spring", stiffness: 400, damping: 20 } }}
        onClick={() => onSelectFilter?.('all')}
        className={`group bg-white border-2 ${
          isTetTheme
            ? `tet-kpi tet-kpi-jade ${filterStatus === 'all' ? 'tet-kpi-active' : ''}`
            : filterStatus === 'all'
            ? isNationalDayTheme ? 'border-[#da251d] border-b-[#b01e18] ring-2 ring-red-200/60' : 'border-sky-400 border-b-sky-500 ring-2 ring-sky-100'
            : 'border-slate-200 border-b-slate-300'
        } border-b-[6px] sm:border-b-[8px] shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
          isTetTheme
            ? ''
            : isNationalDayTheme
            ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_16px_32px_-10px_rgba(218,37,29,0.2)]'
            : 'hover:border-sky-400 hover:border-b-sky-500 hover:shadow-[0_16px_32px_-10px_rgba(56,189,248,0.2)]'
        } transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-5 flex flex-col justify-between min-h-[110px] sm:min-h-[130px] overflow-hidden relative cursor-pointer select-none`}
      >
        {isTetTheme && <TetBentoDecor variant="garden-swallow" compact />}
        <div className={`absolute top-0 right-0 w-28 h-28 bg-gradient-to-br ${
          isTetTheme ? 'from-[#b6dec9]/40 to-transparent' : isNationalDayTheme ? 'from-red-200/40 to-red-100/5' : 'from-sky-200/40 to-sky-100/5'
        } rounded-full -mr-8 -mt-8 transition-transform duration-500 group-hover:scale-125 pointer-events-none blur-lg`}></div>

        <div className="flex items-center gap-2.5 sm:gap-3 relative z-10">
          <div className={`${
            isTetTheme
              ? 'bg-gradient-to-br from-[#146554] to-[#0f4d40] text-[#fff4cf] border-[#8fd3b3]/60'
              : isNationalDayTheme
              ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40'
              : 'bg-gradient-to-br from-sky-400 to-sky-500 text-white border-sky-300/40'
          } p-2 sm:p-2.5 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-105 transition-transform duration-300 shrink-0 shadow-xs relative`}>
            {isTetTheme && <TetIconBlossomBadge variant="mai" className="w-4 h-4 sm:w-5 sm:h-5" />}
            <BookOpen className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <span className={`text-[10px] sm:text-xs font-black ${
              isTetTheme ? 'text-[#146554]' : isNationalDayTheme ? 'text-[#da251d]' : 'text-sky-600'
            } uppercase tracking-wider sm:tracking-widest font-mono block truncate`}>TOTAL ASSIGNED</span>
            <span className={`block text-[11px] sm:text-xs font-bold ${isTetTheme ? 'text-[#7c5b44]' : 'text-slate-400'} mt-0.5 truncate`}>Tổng số bài tập đã giao</span>
          </div>
        </div>

        <div className="mt-3 sm:mt-4 flex items-end justify-between gap-2 relative z-10">
          <span className={`text-[10px] sm:text-xs ${
            isTetTheme
              ? 'text-[#146554] bg-[#e1f4e7] border-[#b6dec9]'
              : isNationalDayTheme
              ? 'text-[#da251d] bg-red-50 border-red-100'
              : 'text-sky-700 bg-sky-50 border-sky-100'
          } font-extrabold px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2 transition-colors duration-300`}>
            Đã giao
          </span>
          <span className={`text-2xl sm:text-4xl font-black leading-none ${
            isTetTheme
              ? 'text-[#146554]'
              : isNationalDayTheme
              ? 'text-slate-800 group-hover:text-[#da251d]'
              : 'text-slate-800 group-hover:text-sky-600'
          } tracking-tight transition-colors duration-300`}>
            <NumberTicker value={totalHomeworks} />
          </span>
        </div>
      </motion.div>

      {/* Card 2: Pending Review */}
      <motion.div
        whileHover={{ y: -4, transition: { type: "spring", stiffness: 400, damping: 20 } }}
        onClick={() => onSelectFilter?.('pending')}
        className={`group bg-white border-2 ${
          isTetTheme
            ? `tet-kpi tet-kpi-gold ${filterStatus === 'pending' ? 'tet-kpi-active' : ''}`
            : filterStatus === 'pending'
            ? isNationalDayTheme ? 'border-[#ffc107] border-b-[#ffb300] ring-2 ring-amber-200/60' : 'border-amber-400 border-b-amber-500 ring-2 ring-amber-100'
            : 'border-slate-200 border-b-slate-300'
        } border-b-[6px] sm:border-b-[8px] shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
          isTetTheme
            ? ''
            : isNationalDayTheme
            ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_16px_32px_-10px_rgba(255,193,7,0.2)]'
            : 'hover:border-amber-400 hover:border-b-amber-500 hover:shadow-[0_16px_32px_-10px_rgba(251,191,36,0.2)]'
        } transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-5 flex flex-col justify-between min-h-[110px] sm:min-h-[130px] overflow-hidden relative cursor-pointer select-none`}
      >
        {isTetTheme && <TetBentoDecor variant="mai-bird" compact />}
        <div className={`absolute top-0 right-0 w-28 h-28 bg-gradient-to-br ${
          isTetTheme ? 'from-[#f4d48b]/45 to-transparent' : isNationalDayTheme ? 'from-yellow-200/40 to-yellow-100/5' : 'from-amber-200/40 to-amber-100/5'
        } rounded-full -mr-8 -mt-8 transition-transform duration-500 group-hover:scale-125 pointer-events-none blur-lg`}></div>

        <div className="flex items-center gap-2.5 sm:gap-3 relative z-10">
          <div className={`${
            isTetTheme
              ? 'bg-gradient-to-br from-[#c97e1b] to-[#9b510b] text-[#fff8dc] border-[#f4d48b]/70'
              : isNationalDayTheme
              ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40'
              : 'bg-gradient-to-br from-amber-400 to-amber-500 text-white border-amber-300/40'
          } p-2 sm:p-2.5 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-105 transition-transform duration-300 shrink-0 shadow-xs relative`}>
            {isTetTheme && <TetIconBlossomBadge variant="dao" className="w-4 h-4 sm:w-5 sm:h-5" />}
            <Clock className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <span className={`text-[10px] sm:text-xs font-black ${
              isTetTheme ? 'text-[#97500e]' : isNationalDayTheme ? 'text-[#e5a800]' : 'text-amber-600'
            } uppercase tracking-wider sm:tracking-widest font-mono block truncate`}>PENDING GRADING</span>
            <span className={`block text-[11px] sm:text-xs font-bold ${isTetTheme ? 'text-[#7c5b44]' : 'text-slate-400'} mt-0.5 truncate`}>Bài tập đang chờ chấm</span>
          </div>
        </div>

        <div className="mt-3 sm:mt-4 flex items-end justify-between gap-2 relative z-10">
          <span className={`text-[10px] sm:text-xs ${
            isTetTheme
              ? 'text-[#97500e] bg-[#fff0c4] border-[#f4d48b]'
              : isNationalDayTheme
              ? 'text-[#d39e00] bg-yellow-50 border-yellow-100'
              : 'text-amber-700 bg-amber-50 border-amber-100'
          } font-extrabold px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2 transition-colors duration-300`}>
            Chờ chấm
          </span>
          <span className={`text-2xl sm:text-4xl font-black leading-none ${
            isTetTheme
              ? 'text-[#97500e]'
              : isNationalDayTheme
              ? 'text-slate-800 group-hover:text-[#e5a800]'
              : 'text-slate-800 group-hover:text-amber-600'
          } tracking-tight transition-colors duration-300`}>
            <NumberTicker value={pendingHomeworks} />
          </span>
        </div>
      </motion.div>

      {/* Card 3: Graded */}
      <motion.div
        whileHover={{ y: -4, transition: { type: "spring", stiffness: 400, damping: 20 } }}
        onClick={() => onSelectFilter?.('reviewed')}
        className={`group bg-white border-2 ${
          isTetTheme
            ? `tet-kpi tet-kpi-loc ${filterStatus === 'reviewed' ? 'tet-kpi-active' : ''}`
            : filterStatus === 'reviewed'
            ? isNationalDayTheme ? 'border-[#da251d] border-b-[#b01e18] ring-2 ring-red-200/60' : 'border-emerald-400 border-b-emerald-500 ring-2 ring-emerald-100'
            : 'border-slate-200 border-b-slate-300'
        } border-b-[6px] sm:border-b-[8px] shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
          isTetTheme
            ? ''
            : isNationalDayTheme
            ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_16px_32px_-10px_rgba(218,37,29,0.2)]'
            : 'hover:border-emerald-400 hover:border-b-emerald-500 hover:shadow-[0_16px_32px_-10px_rgba(52,211,153,0.2)]'
        } transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-5 flex flex-col justify-between min-h-[110px] sm:min-h-[130px] overflow-hidden relative cursor-pointer select-none`}
      >
        {isTetTheme && <TetBentoDecor variant="spring-meadow" compact />}
        <div className={`absolute top-0 right-0 w-28 h-28 bg-gradient-to-br ${
          isTetTheme ? 'from-[#b6dec9]/40 to-transparent' : isNationalDayTheme ? 'from-red-200/40 to-red-100/5' : 'from-emerald-200/40 to-emerald-100/5'
        } rounded-full -mr-8 -mt-8 transition-transform duration-500 group-hover:scale-125 pointer-events-none blur-lg`}></div>

        <div className="flex items-center gap-2.5 sm:gap-3 relative z-10">
          <div className={`${
            isTetTheme
              ? 'bg-gradient-to-br from-[#1a7a64] to-[#146554] text-[#fff6d6] border-[#9fd9bd]/60'
              : isNationalDayTheme
              ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40'
              : 'bg-gradient-to-br from-emerald-400 to-emerald-500 text-white border-emerald-300/40'
          } p-2 sm:p-2.5 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-105 transition-transform duration-300 shrink-0 shadow-xs relative`}>
            {isTetTheme && <TetIconBlossomBadge variant="mai" className="w-4 h-4 sm:w-5 sm:h-5" />}
            <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <span className={`text-[10px] sm:text-xs font-black ${
              isTetTheme ? 'text-[#146554]' : isNationalDayTheme ? 'text-[#da251d]' : 'text-emerald-600'
            } uppercase tracking-wider sm:tracking-widest font-mono block truncate`}>GRADED HOMEWORKS</span>
            <span className={`block text-[11px] sm:text-xs font-bold ${isTetTheme ? 'text-[#7c5b44]' : 'text-slate-400'} mt-0.5 truncate`}>Bài tập đã hoàn thành chấm</span>
          </div>
        </div>

        <div className="mt-3 sm:mt-4 flex items-end justify-between gap-2 relative z-10">
          <span className={`text-[10px] sm:text-xs ${
            isTetTheme
              ? 'text-[#146554] bg-[#e5f5eb] border-[#b6dec9]'
              : isNationalDayTheme
              ? 'text-[#da251d] bg-red-50 border-red-100'
              : 'text-emerald-700 bg-emerald-50 border-emerald-100'
          } font-extrabold px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2 transition-colors duration-300`}>
            Đã chấm
          </span>
          <span className={`text-2xl sm:text-4xl font-black leading-none ${
            isTetTheme
              ? 'text-[#146554]'
              : isNationalDayTheme
              ? 'text-slate-800 group-hover:text-[#da251d]'
              : 'text-slate-800 group-hover:text-emerald-600'
          } tracking-tight transition-colors duration-300`}>
            <NumberTicker value={reviewedHomeworks} />
          </span>
        </div>
      </motion.div>

      {/* Card 4: Not Submitted */}
      <motion.div
        whileHover={{ y: -4, transition: { type: "spring", stiffness: 400, damping: 20 } }}
        onClick={() => onSelectFilter?.('no_submission')}
        className={`group bg-white border-2 ${
          isTetTheme
            ? `tet-kpi tet-kpi-ruby ${filterStatus === 'no_submission' ? 'tet-kpi-active' : ''}`
            : filterStatus === 'no_submission'
            ? isNationalDayTheme ? 'border-[#ffc107] border-b-[#ffb300] ring-2 ring-amber-200/60' : 'border-rose-400 border-b-rose-500 ring-2 ring-rose-100'
            : 'border-slate-200 border-b-slate-300'
        } border-b-[6px] sm:border-b-[8px] shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
          isTetTheme
            ? ''
            : isNationalDayTheme
            ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_16px_32px_-10px_rgba(255,193,7,0.2)]'
            : 'hover:border-rose-400 hover:border-b-rose-500 hover:shadow-[0_16px_32px_-10px_rgba(244,63,94,0.2)]'
        } transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-5 flex flex-col justify-between min-h-[110px] sm:min-h-[130px] overflow-hidden relative cursor-pointer select-none`}
      >
        {isTetTheme && <TetBentoDecor variant="dao-lantern" compact />}
        <div className={`absolute top-0 right-0 w-28 h-28 bg-gradient-to-br ${
          isTetTheme ? 'from-[#f9bda6]/45 to-transparent' : isNationalDayTheme ? 'from-yellow-200/40 to-yellow-100/5' : 'from-rose-200/40 to-rose-100/5'
        } rounded-full -mr-8 -mt-8 transition-transform duration-500 group-hover:scale-125 pointer-events-none blur-lg`}></div>

        <div className="flex items-center gap-2.5 sm:gap-3 relative z-10">
          <div className={`${
            isTetTheme
              ? 'bg-gradient-to-br from-[#c32b19] to-[#9b1b12] text-[#ffefb8] border-[#f2c47d]/60'
              : isNationalDayTheme
              ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40'
              : 'bg-gradient-to-br from-rose-400 to-rose-500 text-white border-rose-300/40'
          } p-2 sm:p-2.5 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-105 transition-transform duration-300 shrink-0 shadow-xs relative`}>
            {isTetTheme && <TetIconBlossomBadge variant="lantern" className="w-4 h-4 sm:w-5 sm:h-5" />}
            <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <span className={`text-[10px] sm:text-xs font-black ${
              isTetTheme ? 'text-[#aa291c]' : isNationalDayTheme ? 'text-[#e5a800]' : 'text-rose-600'
            } uppercase tracking-wider sm:tracking-widest font-mono block truncate`}>NOT SUBMITTED</span>
            <span className={`block text-[11px] sm:text-xs font-bold ${isTetTheme ? 'text-[#7c5b44]' : 'text-slate-400'} mt-0.5 truncate`}>Chưa nộp / quá hạn</span>
          </div>
        </div>

        <div className="mt-3 sm:mt-4 flex items-end justify-between gap-2 relative z-10">
          <span className={`text-[10px] sm:text-xs ${
            isTetTheme
              ? 'text-[#aa291c] bg-[#ffe8de] border-[#f6c4b1]'
              : isNationalDayTheme
              ? 'text-[#d39e00] bg-yellow-50 border-yellow-100'
              : 'text-rose-700 bg-rose-50 border-rose-100'
          } font-extrabold px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2 transition-colors duration-300`}>
            Chưa nộp
          </span>
          <span className={`text-2xl sm:text-4xl font-black leading-none ${
            isTetTheme
              ? 'text-[#aa291c]'
              : isNationalDayTheme
              ? 'text-slate-800 group-hover:text-[#e5a800]'
              : 'text-slate-800 group-hover:text-rose-600'
          } tracking-tight transition-colors duration-300`}>
            <NumberTicker value={noSubmissionHomeworks} />
          </span>
        </div>
      </motion.div>
    </div>
  );
});
