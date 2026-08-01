import React from 'react';
import { Users, Calendar, ArrowUpRight, Banknote, CreditCard, Target } from 'lucide-react';
import { motion } from 'motion/react';
import { Student, formatVND } from '../../types';
import { NumberTicker } from '../ui/NumberTicker';
import { ProgressRadial } from '../ui/ProgressRadial';

interface BentoCardsProps {
  students: Student[];
  classesThisWeek: number;
  choThanhToan: number;
  selectedMonthNetSalary: number;
  totalMonthlyIncome: number;
  defaultMonthlyTarget: number;
  targetProgressPercent: number;
  setActiveTab?: (tab: string) => void;
}

export default function BentoCards({
  students,
  classesThisWeek,
  choThanhToan,
  selectedMonthNetSalary,
  totalMonthlyIncome,
  defaultMonthlyTarget,
  targetProgressPercent,
  setActiveTab
}: BentoCardsProps) {
  const hasClients = students.some(s => s.role === 'client');

  return (
    <motion.div 
      initial="hidden" 
      animate="visible"
      variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }}
      className="grid grid-cols-1 md:grid-cols-6 gap-6 p-2.5 -m-2.5"
    >
      {/* Bento Box 1: Active Students */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 24, scale: 0.97 }, 
          visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } 
        }}
        whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
        whileTap={{ scale: 0.985 }}
        onClick={() => setActiveTab && setActiveTab('students')}
        className="md:col-span-2 bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300/90 shadow-[0_4px_12px_rgba(0,0,0,0.03)] hover:border-sky-400 hover:border-b-sky-500 hover:shadow-[0_20px_40px_-10px_rgba(56,189,248,0.25)] overflow-hidden rounded-[28px] cursor-pointer group relative p-6 flex flex-col justify-between min-h-[165px] transition-all duration-300"
      >
        <div className="absolute top-0 right-0 w-36 h-36 bg-gradient-to-br from-sky-200/50 to-sky-100/10 rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg"></div>
        <div className="absolute top-4 right-4 p-2 bg-sky-50 text-sky-600 rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-300 z-10 scale-90 group-hover:scale-105 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 border-2 border-sky-200 shadow-sm">
          <ArrowUpRight className="w-4 h-4 stroke-[3]" />
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-sky-400 to-sky-500 p-3.5 rounded-2xl shadow-md text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-sky-500/30 transition-transform duration-300 border-2 border-sky-300/40">
              <Users className="h-5.5 w-5.5 stroke-[2.5]" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-black text-sky-600/90 group-hover:text-sky-700 uppercase tracking-widest font-mono transition-colors">
                {hasClients ? 'STUDENTS & CLIENTS' : 'ACTIVE STUDENTS'}
              </span>
              <span className="text-[13px] font-bold text-slate-500 group-hover:text-slate-700 mt-0.5 transition-colors">Danh sách & thông tin</span>
            </div>
          </div>
          <div className="mt-6 flex items-baseline justify-between">
            <span className="text-xs text-sky-700 font-extrabold bg-sky-50 group-hover:bg-sky-100/90 group-hover:scale-105 px-3 py-1.5 rounded-xl border-2 border-sky-100 shadow-xs transition-all duration-300">Đang hoạt động</span>
            <span className="text-5xl font-display font-black text-slate-800 group-hover:text-sky-600 tracking-tight flex items-center transition-colors duration-300">
              <NumberTicker value={students.filter(s => s.status !== 'inactive').length} />
            </span>
          </div>
        </div>
        {/* Shimmer Glare overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
      </motion.div>

      {/* Bento Box 2: Sessions This Week */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 24, scale: 0.97 }, 
          visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } 
        }}
        whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
        whileTap={{ scale: 0.985 }}
        onClick={() => setActiveTab && setActiveTab('classes')}
        className="md:col-span-2 bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300/90 shadow-[0_4px_12px_rgba(0,0,0,0.03)] hover:border-emerald-400 hover:border-b-emerald-500 hover:shadow-[0_20px_40px_-10px_rgba(16,185,129,0.25)] overflow-hidden rounded-[28px] cursor-pointer group relative p-6 flex flex-col justify-between min-h-[165px] transition-all duration-300"
      >
        <div className="absolute top-0 right-0 w-36 h-36 bg-gradient-to-br from-emerald-200/50 to-emerald-100/10 rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg"></div>
        <div className="absolute top-4 right-4 p-2 bg-emerald-50 text-emerald-600 rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-300 z-10 scale-90 group-hover:scale-105 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 border-2 border-emerald-200 shadow-sm">
          <ArrowUpRight className="w-4 h-4 stroke-[3]" />
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-emerald-400 to-emerald-500 p-3.5 rounded-2xl shadow-md text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-emerald-500/30 transition-transform duration-300 border-2 border-emerald-300/40">
              <Calendar className="h-5.5 w-5.5 stroke-[2.5]" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-black text-emerald-600/90 group-hover:text-emerald-700 uppercase tracking-widest font-mono transition-colors">
                {hasClients ? 'SESSIONS THIS WEEK' : 'CLASSES THIS WEEK'}
              </span>
              <span className="text-[13px] font-bold text-slate-500 group-hover:text-slate-700 mt-0.5 transition-colors">Lịch học tuần này</span>
            </div>
          </div>
          <div className="mt-6 flex items-baseline justify-between">
            <span className="text-xs text-emerald-700 font-extrabold bg-emerald-50 group-hover:bg-emerald-100/90 group-hover:scale-105 px-3 py-1.5 rounded-xl border-2 border-emerald-100 shadow-xs flex items-center gap-1.5 transition-all duration-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              Trong tuần
            </span>
            <span className="text-5xl font-display font-black text-slate-800 group-hover:text-emerald-600 tracking-tight transition-colors duration-300">
              <NumberTicker value={classesThisWeek} />
            </span>
          </div>
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
      </motion.div>

      {/* Bento Box 3: Pending Payments */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 24, scale: 0.97 }, 
          visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } 
        }}
        whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
        whileTap={{ scale: 0.985 }}
        onClick={() => setActiveTab && setActiveTab('finances')}
        className="md:col-span-2 bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300/90 shadow-[0_4px_12px_rgba(0,0,0,0.03)] hover:border-amber-400 hover:border-b-amber-500 hover:shadow-[0_20px_40px_-10px_rgba(245,158,11,0.25)] overflow-hidden rounded-[28px] cursor-pointer group relative p-6 flex flex-col justify-between min-h-[165px] transition-all duration-300"
      >
        <div className="absolute top-0 right-0 w-36 h-36 bg-gradient-to-br from-amber-200/50 to-amber-100/10 rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg"></div>
        <div className="absolute top-4 right-4 p-2 bg-amber-50 text-amber-600 rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-300 z-10 scale-90 group-hover:scale-105 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 border-2 border-amber-200 shadow-sm">
          <ArrowUpRight className="w-4 h-4 stroke-[3]" />
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-amber-400 to-amber-500 p-3.5 rounded-2xl shadow-md text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-amber-500/30 transition-transform duration-300 border-2 border-amber-300/40">
              <Banknote className="h-5.5 w-5.5 stroke-[2.5]" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-black text-amber-600/90 group-hover:text-amber-700 uppercase tracking-widest font-mono transition-colors">PENDING PAYMENTS</span>
              <span className="text-[13px] font-bold text-slate-500 group-hover:text-slate-700 mt-0.5 transition-colors">Học phí chờ duyệt</span>
            </div>
          </div>
          <div className="mt-6 flex items-baseline justify-between">
            <span className="text-xs text-amber-700 font-extrabold bg-amber-50 group-hover:bg-amber-100/90 group-hover:scale-105 px-3 py-1.5 rounded-xl border-2 border-amber-100 shadow-xs transition-all duration-300">Cần thu hồi</span>
            <span className="text-3xl lg:text-4xl font-mono font-black text-slate-800 group-hover:text-amber-600 tracking-tight truncate max-w-[140px] lg:max-w-none transition-colors duration-300">
              <NumberTicker value={choThanhToan} isCurrency />
            </span>
          </div>
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
      </motion.div>

      {/* Bento Box 4: Net Salary */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 24, scale: 0.97 }, 
          visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } 
        }}
        whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
        whileTap={{ scale: 0.985 }}
        onClick={() => setActiveTab && setActiveTab('salary')}
        className="md:col-span-3 bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300/90 shadow-[0_4px_12px_rgba(0,0,0,0.03)] hover:border-indigo-400 hover:border-b-indigo-500 hover:shadow-[0_20px_40px_-10px_rgba(99,102,241,0.25)] overflow-hidden rounded-[28px] cursor-pointer group relative p-6 flex flex-col justify-between min-h-[175px] transition-all duration-300"
      >
        <div className="absolute top-0 right-0 w-44 h-44 bg-gradient-to-br from-indigo-200/50 to-indigo-100/10 rounded-full -mr-12 -mt-12 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg"></div>
        <div className="absolute top-4 right-4 p-2 bg-indigo-50 text-indigo-600 rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-300 z-10 scale-90 group-hover:scale-105 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 border-2 border-indigo-200 shadow-sm">
          <ArrowUpRight className="w-4 h-4 stroke-[3]" />
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-indigo-400 to-indigo-500 p-3.5 rounded-2xl shadow-md text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-indigo-500/30 transition-transform duration-300 border-2 border-indigo-300/40">
              <CreditCard className="h-5.5 w-5.5 stroke-[2.5]" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-black text-indigo-600/90 group-hover:text-indigo-700 uppercase tracking-widest font-mono transition-colors">NET SALARY</span>
              <span className="text-[13px] font-bold text-slate-500 group-hover:text-slate-700 mt-0.5 transition-colors">Thu nhập cá nhân thực tế</span>
            </div>
          </div>
          <div className="mt-6 flex items-baseline justify-between">
            <span className="text-xs text-indigo-700 font-extrabold bg-indigo-50 group-hover:bg-indigo-100/90 group-hover:scale-105 px-3 py-1.5 rounded-xl border-2 border-indigo-100 shadow-xs transition-all duration-300">Tháng này</span>
            <span className="text-4xl lg:text-5xl font-mono font-black text-indigo-600 group-hover:text-indigo-700 tracking-tight truncate max-w-[200px] lg:max-w-none transition-colors duration-300">
              <NumberTicker value={selectedMonthNetSalary} isCurrency />
            </span>
          </div>
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
      </motion.div>

      {/* Bento Box 5: Target Progress */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 24, scale: 0.97 }, 
          visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } 
        }}
        whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
        whileTap={{ scale: 0.985 }}
        className="md:col-span-3 bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300/90 shadow-[0_4px_12px_rgba(0,0,0,0.03)] hover:border-pink-400 hover:border-b-pink-500 hover:shadow-[0_20px_40px_-10px_rgba(236,72,153,0.25)] overflow-hidden rounded-[28px] relative group p-6 flex flex-col justify-between min-h-[175px] transition-all duration-300"
      >
        <div className="absolute top-0 right-0 w-44 h-44 bg-gradient-to-br from-pink-200/50 to-pink-100/10 rounded-full -mr-12 -mt-12 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg"></div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-pink-400 to-pink-500 p-3.5 rounded-2xl shadow-md text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-pink-500/30 transition-transform duration-300 border-2 border-pink-300/40">
                <Target className="h-5.5 w-5.5 stroke-[2.5]" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-black text-pink-600/90 group-hover:text-pink-700 uppercase tracking-widest font-mono transition-colors">MY TARGET</span>
                <span className="text-[13px] font-bold text-slate-500 group-hover:text-slate-700 mt-0.5 transition-colors">Mục tiêu tài chính</span>
              </div>
            </div>
            <div className="text-[12px] font-mono font-black text-pink-700 bg-pink-50 group-hover:bg-pink-100/90 group-hover:scale-105 px-3 py-2 rounded-xl border-2 border-pink-100 shadow-xs transition-all duration-300">
              Target: {formatVND(defaultMonthlyTarget)}
            </div>
          </div>
          
          <div className="flex items-center gap-5 mt-4">
            <div className="shrink-0 group-hover:scale-110 group-hover:drop-shadow-[0_0_12px_rgba(236,72,153,0.35)] transition-all duration-300 ease-out">
              <ProgressRadial 
                progress={targetProgressPercent} 
                size={54} 
                strokeWidth={6} 
                color="stroke-pink-500" 
                backgroundColor="stroke-pink-100"
              >
                <span className="text-xs font-black text-pink-600 font-display">{targetProgressPercent}%</span>
              </ProgressRadial>
            </div>
            <div className="flex-1 min-w-0">
              <dt className="text-[11px] font-black text-slate-400 group-hover:text-pink-600/80 uppercase tracking-wider mb-0.5 font-mono transition-colors">DOANH THU HIỆN TẠI</dt>
              <dd className="text-3xl lg:text-4xl font-mono font-black text-slate-800 group-hover:text-pink-600 tracking-tight truncate transition-colors duration-300">
                <NumberTicker value={totalMonthlyIncome} isCurrency />
              </dd>
            </div>
          </div>
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
      </motion.div>
    </motion.div>
  );
}
