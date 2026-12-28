import React from 'react';
import { motion } from 'motion/react';
import { Calendar, CheckCircle2, AlertCircle, Banknote } from 'lucide-react';
import { NumberTicker } from '../ui/NumberTicker';
import { TetBentoDecor, TetIconBlossomBadge } from '../dashboard/TetBentoDecor';

interface ClassTrackerKpiCardsProps {
  isNationalDayActive: boolean;
  isTetActive?: boolean;
  totalClassesRecorded: number;
  totalPaidClasses: number;
  totalUnpaidClasses: number;
  totalCollectedRevenue: number;
}

export const ClassTrackerKpiCards: React.FC<ClassTrackerKpiCardsProps> = ({
  isNationalDayActive,
  isTetActive = false,
  totalClassesRecorded,
  totalPaidClasses,
  totalUnpaidClasses,
  totalCollectedRevenue,
}) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
      <motion.div
        whileHover={{ y: -6, transition: { type: 'spring', stiffness: 400, damping: 17 } }}
        className={`group bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
          isTetActive
            ? 'tet-kpi tet-kpi-jade'
            : isNationalDayActive
            ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]'
            : 'hover:border-sky-400 hover:border-b-sky-500 hover:shadow-[0_20px_40px_-10px_rgba(56,189,248,0.25)]'
        } transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[115px] sm:min-h-[140px] overflow-hidden relative cursor-pointer`}
      >
        {isTetActive && <TetBentoDecor variant="garden-swallow" compact />}
        <div className={`absolute inset-0 bg-gradient-to-r from-transparent ${isTetActive ? 'via-[#ffe8a3]/35' : 'via-white/40'} to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20`}></div>
        <div
          className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${
            isTetActive
              ? 'from-[#b6dec9]/40 to-transparent'
              : isNationalDayActive
              ? 'from-red-200/50 to-red-100/10'
              : 'from-sky-200/50 to-sky-100/10'
          } rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}
        ></div>

        <div className="flex items-center gap-2 sm:gap-3 relative z-10">
          <div
            className={`${
              isTetActive
                ? 'bg-gradient-to-br from-[#146554] to-[#0f4d40] text-[#fff4cf] border-[#8fd3b3]/60'
                : isNationalDayActive
                ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30'
                : 'bg-gradient-to-br from-sky-400 to-sky-500 text-white border-sky-300/40 group-hover:shadow-sky-500/30'
            } p-2 sm:p-3 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0 relative`}
          >
            {isTetActive && <TetIconBlossomBadge variant="mai" className="w-4 h-4 sm:w-5 sm:h-5" />}
            <Calendar className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <span
              className={`text-[10px] sm:text-xs font-black ${
                isTetActive
                  ? 'text-[#146554]'
                  : isNationalDayActive
                  ? 'text-[#da251d] group-hover:text-[#b01e18]'
                  : 'text-sky-600/90 group-hover:text-sky-700'
              } uppercase tracking-wider sm:tracking-widest font-mono transition-colors block truncate`}
            >
              TOTAL SESSIONS
            </span>
            <span className={`block text-[11px] sm:text-[12px] font-bold ${isTetActive ? 'text-[#7c5b44]' : 'text-slate-400 group-hover:text-slate-500'} mt-0.5 transition-colors truncate`}>
              Tổng số buổi dạy
            </span>
          </div>
        </div>
        <div className="mt-2.5 sm:mt-4 flex flex-col items-start gap-1.5 sm:gap-2 relative z-10">
          <span
            className={`text-[10px] sm:text-xs ${
              isTetActive
                ? 'text-[#146554] bg-[#e1f4e7] border-[#b6dec9]'
                : isNationalDayActive
                ? 'text-[#da251d] bg-red-50 group-hover:bg-red-100/90 border-red-100'
                : 'text-sky-700 bg-sky-50 group-hover:bg-sky-100/90 border-sky-100'
            } font-extrabold group-hover:scale-105 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2 transition-all duration-300`}
          >
            Ghi nhận
          </span>
          <div className="w-full flex justify-end">
            <span
              className={`text-2xl sm:text-4xl font-black ${
                isTetActive
                  ? 'text-[#146554]'
                  : isNationalDayActive
                  ? 'text-slate-800 group-hover:text-[#da251d]'
                  : 'text-slate-800 group-hover:text-sky-600'
              } tracking-tight transition-colors duration-300`}
            >
              <NumberTicker value={totalClassesRecorded} />
            </span>
          </div>
        </div>
      </motion.div>

      <motion.div
        whileHover={{ y: -6, transition: { type: 'spring', stiffness: 400, damping: 17 } }}
        className={`group bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
          isTetActive
            ? 'tet-kpi tet-kpi-loc'
            : isNationalDayActive
            ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]'
            : 'hover:border-emerald-400 hover:border-b-emerald-500 hover:shadow-[0_20px_40px_-10px_rgba(52,211,153,0.25)]'
        } transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[115px] sm:min-h-[140px] overflow-hidden relative cursor-pointer`}
      >
        {isTetActive && <TetBentoDecor variant="spring-meadow" compact />}
        <div className={`absolute inset-0 bg-gradient-to-r from-transparent ${isTetActive ? 'via-[#ffe8a3]/35' : 'via-white/40'} to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20`}></div>
        <div
          className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${
            isTetActive
              ? 'from-[#b6dec9]/40 to-transparent'
              : isNationalDayActive
              ? 'from-yellow-200/50 to-yellow-100/10'
              : 'from-emerald-200/50 to-emerald-100/10'
          } rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}
        ></div>

        <div className="flex items-center gap-2 sm:gap-3 relative z-10">
          <div
            className={`${
              isTetActive
                ? 'bg-gradient-to-br from-[#1a7a64] to-[#146554] text-[#fff6d6] border-[#9fd9bd]/60'
                : isNationalDayActive
                ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30'
                : 'bg-gradient-to-br from-emerald-400 to-emerald-500 text-white border-emerald-300/40 group-hover:shadow-emerald-500/30'
            } p-2 sm:p-3 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0 relative`}
          >
            {isTetActive && <TetIconBlossomBadge variant="dao" className="w-4 h-4 sm:w-5 sm:h-5" />}
            <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <span
              className={`text-[10px] sm:text-xs font-black ${
                isTetActive
                  ? 'text-[#146554]'
                  : isNationalDayActive
                  ? 'text-[#e5a800] group-hover:text-[#d39e00]'
                  : 'text-emerald-600/90 group-hover:text-emerald-700'
              } uppercase tracking-wider sm:tracking-widest font-mono transition-colors block truncate`}
            >
              PAID SESSIONS
            </span>
            <span className={`block text-[11px] sm:text-[12px] font-bold ${isTetActive ? 'text-[#7c5b44]' : 'text-slate-400 group-hover:text-slate-500'} mt-0.5 transition-colors truncate`}>
              Completed payment
            </span>
          </div>
        </div>
        <div className="mt-2.5 sm:mt-4 flex flex-col items-start gap-1.5 sm:gap-2 relative z-10">
          <span
            className={`text-[10px] sm:text-xs ${
              isTetActive
                ? 'text-[#146554] bg-[#e5f5eb] border-[#b6dec9]'
                : isNationalDayActive
                ? 'text-[#d39e00] bg-yellow-50 group-hover:bg-yellow-100/90 border-yellow-100'
                : 'text-emerald-700 bg-emerald-50 group-hover:bg-emerald-100/90 border-emerald-100'
            } font-extrabold group-hover:scale-105 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2 transition-all duration-300`}
          >
            Paid
          </span>
          <div className="w-full flex justify-end">
            <span
              className={`text-2xl sm:text-4xl font-black ${
                isTetActive
                  ? 'text-[#146554]'
                  : isNationalDayActive
                  ? 'text-slate-800 group-hover:text-[#e5a800]'
                  : 'text-slate-800 group-hover:text-emerald-600'
              } tracking-tight transition-colors duration-300`}
            >
              <NumberTicker value={totalPaidClasses} />
            </span>
          </div>
        </div>
      </motion.div>

      <motion.div
        whileHover={{ y: -6, transition: { type: 'spring', stiffness: 400, damping: 17 } }}
        className={`group bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
          isTetActive
            ? 'tet-kpi tet-kpi-ruby'
            : isNationalDayActive
            ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]'
            : 'hover:border-amber-400 hover:border-b-amber-500 hover:shadow-[0_20px_40px_-10px_rgba(251,191,36,0.25)]'
        } transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[115px] sm:min-h-[140px] overflow-hidden relative cursor-pointer`}
      >
        {isTetActive && <TetBentoDecor variant="dao-lantern" compact />}
        <div className={`absolute inset-0 bg-gradient-to-r from-transparent ${isTetActive ? 'via-[#ffe8a3]/35' : 'via-white/40'} to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20`}></div>
        <div
          className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${
            isTetActive
              ? 'from-[#f9bda6]/45 to-transparent'
              : isNationalDayActive
              ? 'from-red-200/50 to-red-100/10'
              : 'from-amber-200/50 to-amber-100/10'
          } rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}
        ></div>

        <div className="flex items-center gap-2 sm:gap-3 relative z-10">
          <div
            className={`${
              isTetActive
                ? 'bg-gradient-to-br from-[#c32b19] to-[#9b1b12] text-[#ffefb8] border-[#f2c47d]/60'
                : isNationalDayActive
                ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30'
                : 'bg-gradient-to-br from-amber-400 to-amber-500 text-white border-amber-300/40 group-hover:shadow-amber-500/30'
            } p-2 sm:p-3 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0 relative`}
          >
            {isTetActive && <TetIconBlossomBadge variant="lantern" className="w-4 h-4 sm:w-5 sm:h-5" />}
            <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <span
              className={`text-[10px] sm:text-xs font-black ${
                isTetActive
                  ? 'text-[#aa291c]'
                  : isNationalDayActive
                  ? 'text-[#da251d] group-hover:text-[#b01e18]'
                  : 'text-amber-600/90 group-hover:text-amber-700'
              } uppercase tracking-wider sm:tracking-widest font-mono transition-colors block truncate`}
            >
              UNPAID SESSIONS
            </span>
            <span className={`block text-[11px] sm:text-[12px] font-bold ${isTetActive ? 'text-[#7c5b44]' : 'text-slate-400 group-hover:text-slate-500'} mt-0.5 transition-colors truncate`}>
              Pending collection
            </span>
          </div>
        </div>
        <div className="mt-2.5 sm:mt-4 flex flex-col items-start gap-1.5 sm:gap-2 relative z-10">
          <span
            className={`text-[10px] sm:text-xs ${
              isTetActive
                ? 'text-[#aa291c] bg-[#ffe8de] border-[#f6c4b1]'
                : isNationalDayActive
                ? 'text-[#da251d] bg-red-50 group-hover:bg-red-100/90 border-red-100'
                : 'text-amber-700 bg-amber-50 group-hover:bg-amber-100/90 border-amber-100'
            } font-extrabold group-hover:scale-105 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2 transition-all duration-300`}
          >
            Pending
          </span>
          <div className="w-full flex justify-end">
            <span
              className={`text-2xl sm:text-4xl font-black ${
                isTetActive
                  ? 'text-[#aa291c]'
                  : isNationalDayActive
                  ? 'text-slate-800 group-hover:text-[#da251d]'
                  : 'text-slate-800 group-hover:text-amber-600'
              } tracking-tight transition-colors duration-300`}
            >
              <NumberTicker value={totalUnpaidClasses} />
            </span>
          </div>
        </div>
      </motion.div>

      <motion.div
        whileHover={{ y: -6, transition: { type: 'spring', stiffness: 400, damping: 17 } }}
        className={`group bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
          isTetActive
            ? 'tet-kpi tet-kpi-amber'
            : isNationalDayActive
            ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]'
            : 'hover:border-indigo-400 hover:border-b-indigo-500 hover:shadow-[0_20px_40px_-10px_rgba(99,102,241,0.25)]'
        } transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[115px] sm:min-h-[140px] overflow-hidden relative cursor-pointer`}
      >
        {isTetActive && <TetBentoDecor variant="mai-bird" compact />}
        <div className={`absolute inset-0 bg-gradient-to-r from-transparent ${isTetActive ? 'via-[#ffe8a3]/35' : 'via-white/40'} to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20`}></div>
        <div
          className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${
            isTetActive
              ? 'from-[#f9d480]/45 to-transparent'
              : isNationalDayActive
              ? 'from-yellow-200/50 to-yellow-100/10'
              : 'from-indigo-200/50 to-indigo-100/10'
          } rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}
        ></div>

        <div className="flex items-center gap-2 sm:gap-3 relative z-10">
          <div
            className={`${
              isTetActive
                ? 'bg-gradient-to-br from-[#c97e1b] to-[#9b510b] text-[#fff8dc] border-[#f4d48b]/70'
                : isNationalDayActive
                ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30'
                : 'bg-gradient-to-br from-indigo-400 to-indigo-500 text-white border-indigo-300/40 group-hover:shadow-indigo-500/30'
            } p-2 sm:p-3 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0 relative`}
          >
            {isTetActive && <TetIconBlossomBadge variant="mai" className="w-4 h-4 sm:w-5 sm:h-5" />}
            <Banknote className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <span
              className={`text-[10px] sm:text-xs font-black ${
                isTetActive
                  ? 'text-[#8e4511]'
                  : isNationalDayActive
                  ? 'text-[#e5a800] group-hover:text-[#d39e00]'
                  : 'text-indigo-600/90 group-hover:text-indigo-700'
              } uppercase tracking-wider sm:tracking-widest font-mono transition-colors block truncate`}
            >
              COLLECTED FEES
            </span>
            <span className={`block text-[11px] sm:text-[12px] font-bold ${isTetActive ? 'text-[#7c5b44]' : 'text-slate-400 group-hover:text-slate-500'} mt-0.5 transition-colors truncate`}>
              Actual revenue collected
            </span>
          </div>
        </div>
        <div className="mt-2.5 sm:mt-4 flex flex-col items-start gap-1.5 sm:gap-2 relative z-10">
          <span
            className={`text-[10px] sm:text-xs ${
              isTetActive
                ? 'text-[#8e4511] bg-[#ffefc4] border-[#f2cc7c]'
                : isNationalDayActive
                ? 'text-[#d39e00] bg-yellow-50 group-hover:bg-yellow-100/90 border-yellow-100'
                : 'text-indigo-700 bg-indigo-50 group-hover:bg-indigo-100/90 border-indigo-100'
            } font-extrabold group-hover:scale-105 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2 transition-all duration-300`}
          >
            Collected
          </span>
          <div className="w-full flex justify-end">
            <span
              className={`text-xl sm:text-4xl lg:text-4xl font-mono font-black ${
                isTetActive
                  ? 'text-[#8e4511]'
                  : isNationalDayActive
                  ? 'text-slate-800 group-hover:text-[#e5a800]'
                  : 'text-slate-800 group-hover:text-indigo-600'
              } tracking-tight truncate transition-colors duration-300`}
            >
              <NumberTicker value={totalCollectedRevenue} isCurrency />
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
