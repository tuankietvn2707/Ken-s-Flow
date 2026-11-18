import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle, AlertCircle, TrendingUp, Users } from 'lucide-react';
import { NumberTicker } from '../ui/NumberTicker';

interface FinanceKpiCardsProps {
  isNationalDayActive: boolean;
  totalPotentialRevenue: number;
  totalCollectedRevenue: number;
  totalOutstanding: number;
  unpaidStudentsCount: number;
}

export const FinanceKpiCards: React.FC<FinanceKpiCardsProps> = ({
  isNationalDayActive,
  totalPotentialRevenue,
  totalCollectedRevenue,
  totalOutstanding,
  unpaidStudentsCount,
}) => (
  <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
    <motion.div
      whileHover={{ y: -6, transition: { type: 'spring', stiffness: 400, damping: 17 } }}
      className={`bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300/90 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
        isNationalDayActive
          ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]'
          : 'hover:border-indigo-400 hover:border-b-indigo-500 hover:shadow-[0_20px_40px_-10px_rgba(99,102,241,0.25)]'
      } rounded-[20px] sm:rounded-[28px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[120px] sm:min-h-[165px] transition-all duration-300 cursor-pointer overflow-hidden relative group`}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div
            className={`${
              isNationalDayActive
                ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30'
                : 'bg-gradient-to-br from-indigo-400 to-indigo-500 text-white border-indigo-300/40'
            } p-2 sm:p-2.5 rounded-xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}
          >
            <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <span
              className={`text-[10px] sm:text-[11px] font-black ${
                isNationalDayActive ? 'text-[#da251d]' : 'text-indigo-600'
              } uppercase tracking-wider font-mono block truncate`}
            >
              EXPECTED REVENUE
            </span>
            <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 mt-0.5 truncate">
              Doanh thu dự kiến
            </span>
          </div>
        </div>
      </div>
      <div className="mt-3 sm:mt-4">
        <div className="text-lg sm:text-2xl lg:text-3xl font-mono font-black text-slate-800 tracking-tight break-all leading-none">
          <NumberTicker value={totalPotentialRevenue} isCurrency />
        </div>
        <div className="mt-2 flex items-center">
          <span
            className={`text-[10px] sm:text-xs ${
              isNationalDayActive
                ? 'text-[#da251d] bg-red-50 border-red-100'
                : 'text-indigo-700 bg-indigo-50 border-indigo-100'
            } font-extrabold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2`}
          >
            Chu kỳ
          </span>
        </div>
      </div>
    </motion.div>

    <motion.div
      whileHover={{ y: -6, transition: { type: 'spring', stiffness: 400, damping: 17 } }}
      className={`bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300/90 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
        isNationalDayActive
          ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]'
          : 'hover:border-emerald-400 hover:border-b-emerald-500 hover:shadow-[0_20px_40px_-10px_rgba(16,185,129,0.25)]'
      } rounded-[20px] sm:rounded-[28px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[120px] sm:min-h-[165px] transition-all duration-300 cursor-pointer overflow-hidden relative group`}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div
            className={`${
              isNationalDayActive
                ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30'
                : 'bg-gradient-to-br from-emerald-400 to-emerald-500 text-white border-emerald-300/40'
            } p-2 sm:p-2.5 rounded-xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}
          >
            <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <span
              className={`text-[10px] sm:text-[11px] font-black ${
                isNationalDayActive ? 'text-[#e5a800]' : 'text-emerald-600'
              } uppercase tracking-wider font-mono block truncate`}
            >
              REVENUE COLLECTED
            </span>
            <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 mt-0.5 truncate">
              Thực thu học phí
            </span>
          </div>
        </div>
      </div>
      <div className="mt-3 sm:mt-4">
        <div className="text-lg sm:text-2xl lg:text-3xl font-mono font-black text-slate-800 tracking-tight break-all leading-none">
          <NumberTicker value={totalCollectedRevenue} isCurrency />
        </div>
        <div className="mt-2 flex items-center">
          <span
            className={`text-[10px] sm:text-xs ${
              isNationalDayActive
                ? 'text-[#d39e00] bg-yellow-50 border-yellow-100'
                : 'text-emerald-700 bg-emerald-50 border-emerald-100'
            } font-extrabold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2`}
          >
            Đã thu
          </span>
        </div>
      </div>
    </motion.div>

    <motion.div
      whileHover={{ y: -6, transition: { type: 'spring', stiffness: 400, damping: 17 } }}
      className={`bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300/90 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
        isNationalDayActive
          ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]'
          : 'hover:border-amber-400 hover:border-b-amber-500 hover:shadow-[0_20px_40px_-10px_rgba(245,158,11,0.25)]'
      } rounded-[20px] sm:rounded-[28px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[120px] sm:min-h-[165px] transition-all duration-300 cursor-pointer overflow-hidden relative group`}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div
            className={`${
              isNationalDayActive
                ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30'
                : 'bg-gradient-to-br from-amber-400 to-amber-500 text-white border-amber-300/40'
            } p-2 sm:p-2.5 rounded-xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}
          >
            <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <span
              className={`text-[10px] sm:text-[11px] font-black ${
                isNationalDayActive ? 'text-[#da251d]' : 'text-amber-600'
              } uppercase tracking-wider font-mono block truncate`}
            >
              OUTSTANDING FEES
            </span>
            <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 mt-0.5 truncate">
              Dư nợ học phí
            </span>
          </div>
        </div>
      </div>
      <div className="mt-3 sm:mt-4">
        <div className="text-lg sm:text-2xl lg:text-3xl font-mono font-black text-slate-800 tracking-tight break-all leading-none">
          <NumberTicker value={totalOutstanding} isCurrency />
        </div>
        <div className="mt-2 flex items-center">
          <span
            className={`text-[10px] sm:text-xs ${
              isNationalDayActive
                ? 'text-[#da251d] bg-red-50 border-red-100'
                : 'text-amber-700 bg-amber-50 border-amber-100'
            } font-extrabold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2`}
          >
            Đang chờ thu
          </span>
        </div>
      </div>
    </motion.div>

    <motion.div
      whileHover={{ y: -6, transition: { type: 'spring', stiffness: 400, damping: 17 } }}
      className={`bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300/90 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
        isNationalDayActive
          ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]'
          : 'hover:border-rose-400 hover:border-b-rose-500 hover:shadow-[0_20px_40px_-10px_rgba(225,29,72,0.25)]'
      } rounded-[20px] sm:rounded-[28px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[120px] sm:min-h-[165px] transition-all duration-300 cursor-pointer overflow-hidden relative group`}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div
            className={`${
              isNationalDayActive
                ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30'
                : 'bg-gradient-to-br from-rose-400 to-rose-500 text-white border-rose-300/40'
            } p-2 sm:p-2.5 rounded-xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}
          >
            <Users className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <span
              className={`text-[10px] sm:text-[11px] font-black ${
                isNationalDayActive ? 'text-[#e5a800]' : 'text-rose-600'
              } uppercase tracking-wider font-mono block truncate`}
            >
              UNPAID STUDENTS
            </span>
            <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 mt-0.5 truncate">
              Học sinh chưa nộp
            </span>
          </div>
        </div>
      </div>
      <div className="mt-3 sm:mt-4">
        <div className="text-xl sm:text-3xl lg:text-4xl font-mono font-black text-slate-800 tracking-tight leading-none">
          <NumberTicker value={unpaidStudentsCount} />
        </div>
        <div className="mt-2 flex items-center">
          <span
            className={`text-xs ${
              isNationalDayActive
                ? 'text-[#d39e00] bg-yellow-50 border-yellow-100'
                : 'text-rose-700 bg-rose-50 border-rose-100'
            } font-extrabold px-2.5 py-1 rounded-xl border-2`}
          >
            Học sinh
          </span>
        </div>
      </div>
    </motion.div>
  </div>
);
