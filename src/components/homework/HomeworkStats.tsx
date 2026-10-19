import React from 'react';
import { motion } from 'motion/react';
import { BookOpen, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { NumberTicker } from '../ui/NumberTicker';

interface HomeworkStatsProps {
  totalHomeworks: number;
  pendingHomeworks: number;
  reviewedHomeworks: number;
  noSubmissionHomeworks: number;
  isNationalDayTheme?: boolean;
}

export function HomeworkStats({
  totalHomeworks,
  pendingHomeworks,
  reviewedHomeworks,
  noSubmissionHomeworks,
  isNationalDayTheme = false,
}: HomeworkStatsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
      {/* Card 1: Total Homeworks */}
      <motion.div
        whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
        className={`group bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
          isNationalDayTheme 
            ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]' 
            : 'hover:border-sky-400 hover:border-b-sky-500 hover:shadow-[0_20px_40px_-10px_rgba(56,189,248,0.25)]'
        } transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[115px] sm:min-h-[140px] overflow-hidden relative cursor-pointer`}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
        <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${
          isNationalDayTheme ? 'from-red-200/50 to-red-100/10' : 'from-sky-200/50 to-sky-100/10'
        } rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>

        <div className="flex items-center gap-2 sm:gap-3 relative z-10">
          <div className={`${
            isNationalDayTheme 
              ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30' 
              : 'bg-gradient-to-br from-sky-400 to-sky-500 text-white border-sky-300/40 group-hover:shadow-sky-500/30'
          } p-2 sm:p-3 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}>
            <BookOpen className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <span className={`text-[10px] sm:text-xs font-black ${
              isNationalDayTheme ? 'text-[#da251d] group-hover:text-[#b01e18]' : 'text-sky-600/90 group-hover:text-sky-700'
            } uppercase tracking-wider sm:tracking-widest font-mono transition-colors block truncate`}>TOTAL ASSIGNED</span>
            <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 group-hover:text-slate-500 mt-0.5 transition-colors truncate">Tổng số bài tập đã giao</span>
          </div>
        </div>
        <div className="mt-2.5 sm:mt-4 flex flex-col items-start gap-1.5 sm:gap-2 relative z-10">

          <span className={`text-[10px] sm:text-xs ${
            isNationalDayTheme 
              ? 'text-[#da251d] bg-red-50 group-hover:bg-red-100/90 border-red-100' 
              : 'text-sky-700 bg-sky-50 group-hover:bg-sky-100/90 border-sky-100'
          } font-extrabold group-hover:scale-105 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2 transition-all duration-300`}>Đã giao</span>
          <div className="w-full flex justify-end">
<span className={`text-2xl sm:text-4xl font-black text-slate-800 ${
            isNationalDayTheme ? 'group-hover:text-[#da251d]' : 'group-hover:text-sky-600'
          } tracking-tight transition-colors duration-300`}>
            <NumberTicker value={totalHomeworks} />
          </span>
</div>
</div>
      </motion.div>

      {/* Card 2: Pending Review */}
      <motion.div
        whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
        className={`group bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
          isNationalDayTheme 
            ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]' 
            : 'hover:border-amber-400 hover:border-b-amber-500 hover:shadow-[0_20px_40px_-10px_rgba(251,191,36,0.25)]'
        } transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[115px] sm:min-h-[140px] overflow-hidden relative cursor-pointer`}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
        <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${
          isNationalDayTheme ? 'from-yellow-200/50 to-yellow-100/10' : 'from-amber-200/50 to-amber-100/10'
        } rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>

        <div className="flex items-center gap-2 sm:gap-3 relative z-10">
          <div className={`${
            isNationalDayTheme 
              ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30' 
              : 'bg-gradient-to-br from-amber-400 to-amber-500 text-white border-amber-300/40 group-hover:shadow-amber-500/30'
          } p-2 sm:p-3 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}>
            <Clock className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <span className={`text-[10px] sm:text-xs font-black ${
              isNationalDayTheme ? 'text-[#e5a800] group-hover:text-[#d39e00]' : 'text-amber-600/90 group-hover:text-amber-700'
            } uppercase tracking-wider sm:tracking-widest font-mono transition-colors block truncate`}>PENDING GRADING</span>
            <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 group-hover:text-slate-500 mt-0.5 transition-colors truncate">Bài tập đang chờ chấm</span>
          </div>
        </div>
        <div className="mt-2.5 sm:mt-4 flex flex-col items-start gap-1.5 sm:gap-2 relative z-10">

          <span className={`text-[10px] sm:text-xs ${
            isNationalDayTheme 
              ? 'text-[#d39e00] bg-yellow-50 group-hover:bg-yellow-100/90 border-yellow-100' 
              : 'text-amber-700 bg-amber-50 group-hover:bg-amber-100/90 border-amber-100'
          } font-extrabold group-hover:scale-105 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2 transition-all duration-300`}>Chờ chấm</span>
          <div className="w-full flex justify-end">
<span className={`text-2xl sm:text-4xl font-black text-slate-800 ${
            isNationalDayTheme ? 'group-hover:text-[#e5a800]' : 'group-hover:text-amber-600'
          } tracking-tight transition-colors duration-300`}>
            <NumberTicker value={pendingHomeworks} />
          </span>
</div>
</div>
      </motion.div>

      {/* Card 3: Graded */}
      <motion.div
        whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
        className={`group bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
          isNationalDayTheme 
            ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]' 
            : 'hover:border-emerald-400 hover:border-b-emerald-500 hover:shadow-[0_20px_40px_-10px_rgba(52,211,153,0.25)]'
        } transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[115px] sm:min-h-[140px] overflow-hidden relative cursor-pointer`}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
        <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${
          isNationalDayTheme ? 'from-red-200/50 to-red-100/10' : 'from-emerald-200/50 to-emerald-100/10'
        } rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>

        <div className="flex items-center gap-2 sm:gap-3 relative z-10">
          <div className={`${
            isNationalDayTheme 
              ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30' 
              : 'bg-gradient-to-br from-emerald-400 to-emerald-500 text-white border-emerald-300/40 group-hover:shadow-emerald-500/30'
          } p-2 sm:p-3 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}>
            <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <span className={`text-[10px] sm:text-xs font-black ${
              isNationalDayTheme ? 'text-[#da251d] group-hover:text-[#b01e18]' : 'text-emerald-600/90 group-hover:text-emerald-700'
            } uppercase tracking-wider sm:tracking-widest font-mono transition-colors block truncate`}>GRADED HOMEWORKS</span>
            <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 group-hover:text-slate-500 mt-0.5 transition-colors truncate">Bài tập đã hoàn thành chấm</span>
          </div>
        </div>
        <div className="mt-2.5 sm:mt-4 flex flex-col items-start gap-1.5 sm:gap-2 relative z-10">

          <span className={`text-[10px] sm:text-xs ${
            isNationalDayTheme 
              ? 'text-[#da251d] bg-red-50 group-hover:bg-red-100/90 border-red-100' 
              : 'text-emerald-700 bg-emerald-50 group-hover:bg-emerald-100/90 border-emerald-100'
          } font-extrabold group-hover:scale-105 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2 transition-all duration-300`}>Đã chấm</span>
          <div className="w-full flex justify-end">
<span className={`text-2xl sm:text-4xl font-black text-slate-800 ${
            isNationalDayTheme ? 'group-hover:text-[#da251d]' : 'group-hover:text-emerald-600'
          } tracking-tight transition-colors duration-300`}>
            <NumberTicker value={reviewedHomeworks} />
          </span>
</div>
</div>
      </motion.div>

      {/* Card 4: Not Submitted */}
      <motion.div
        whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
        className={`group bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
          isNationalDayTheme 
            ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]' 
            : 'hover:border-rose-400 hover:border-b-rose-500 hover:shadow-[0_20px_40px_-10px_rgba(244,63,94,0.25)]'
        } transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[115px] sm:min-h-[140px] overflow-hidden relative cursor-pointer`}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
        <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${
          isNationalDayTheme ? 'from-yellow-200/50 to-yellow-100/10' : 'from-rose-200/50 to-rose-100/10'
        } rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>

        <div className="flex items-center gap-2 sm:gap-3 relative z-10">
          <div className={`${
            isNationalDayTheme 
              ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30' 
              : 'bg-gradient-to-br from-rose-400 to-rose-500 text-white border-rose-300/40 group-hover:shadow-rose-500/30'
          } p-2 sm:p-3 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}>
            <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <span className={`text-[10px] sm:text-xs font-black ${
              isNationalDayTheme ? 'text-[#e5a800] group-hover:text-[#d39e00]' : 'text-rose-600/90 group-hover:text-rose-700'
            } uppercase tracking-wider sm:tracking-widest font-mono transition-colors block truncate`}>NOT SUBMITTED</span>
            <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 group-hover:text-slate-500 mt-0.5 transition-colors truncate">Chưa nộp / quá hạn</span>
          </div>
        </div>
        <div className="mt-2.5 sm:mt-4 flex flex-col items-start gap-1.5 sm:gap-2 relative z-10">

          <span className={`text-[10px] sm:text-xs ${
            isNationalDayTheme 
              ? 'text-[#d39e00] bg-yellow-50 group-hover:bg-yellow-100/90 border-yellow-100' 
              : 'text-rose-700 bg-rose-50 group-hover:bg-rose-100/90 border-rose-100'
          } font-extrabold group-hover:scale-105 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2 transition-all duration-300`}>Chưa nộp</span>
          <div className="w-full flex justify-end">
<span className={`text-2xl sm:text-4xl font-black text-slate-800 ${
            isNationalDayTheme ? 'group-hover:text-[#e5a800]' : 'group-hover:text-rose-600'
          } tracking-tight transition-colors duration-300`}>
            <NumberTicker value={noSubmissionHomeworks} />
          </span>
</div>
</div>
      </motion.div>
    </div>
  );
}
