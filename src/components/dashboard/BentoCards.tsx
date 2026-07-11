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
      variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.1 } } }}
      className="grid grid-cols-1 md:grid-cols-6 gap-6"
    >
      {/* Bento Box 1: Active Students */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 24, scale: 0.97 }, 
          visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } 
        }}
        whileHover={{ scale: 1.025, y: -4, transition: { type: "spring", stiffness: 300, damping: 15 } }}
        whileTap={{ scale: 0.985 }}
        onClick={() => setActiveTab && setActiveTab('students')}
        className="md:col-span-2 bg-white/95 border border-white/70 shadow-[0_8px_30px_rgb(0,0,0,0.02)] hover:shadow-[0_12px_40px_rgba(56,189,248,0.15)] overflow-hidden rounded-[28px] cursor-pointer group relative p-6 flex flex-col justify-between min-h-[160px] transition-all"
      >
        <div className="absolute top-0 right-0 w-36 h-36 bg-gradient-to-br from-sky-200/40 to-sky-100/10 rounded-full -mr-8 -mt-8 transition-all group-hover:scale-110 pointer-events-none blur-sm"></div>
        <div className="absolute top-4 right-4 p-2 bg-sky-50 text-sky-500 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 z-10 scale-90 group-hover:scale-100">
          <ArrowUpRight className="w-4 h-4" />
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-sky-400 to-sky-500 p-3 rounded-2xl shadow-md text-white group-hover:rotate-6 transition-transform duration-300">
              <Users className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                {hasClients ? 'Students & Clients' : 'Active Students'}
              </span>
              <span className="text-xs font-semibold text-slate-500 mt-0.5">Danh sách & thông tin</span>
            </div>
          </div>
          <div className="mt-6 flex items-baseline justify-between">
            <span className="text-xs text-sky-600/80 font-bold bg-sky-50 px-2.5 py-1 rounded-lg">Đang hoạt động</span>
            <span className="text-4xl font-display font-black text-slate-800 tracking-tight">
              <NumberTicker value={students.filter(s => s.status !== 'inactive').length} />
            </span>
          </div>
        </div>
        {/* Glare overlay */}
        <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 group-hover:translate-x-full duration-1000 -skew-x-12 translate-x-[-150%] transition-all pointer-events-none z-20"></div>
      </motion.div>

      {/* Bento Box 2: Sessions This Week */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 24, scale: 0.97 }, 
          visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } 
        }}
        whileHover={{ scale: 1.025, y: -4, transition: { type: "spring", stiffness: 300, damping: 15 } }}
        whileTap={{ scale: 0.985 }}
        onClick={() => setActiveTab && setActiveTab('classes')}
        className="md:col-span-2 bg-white/95 border border-white/70 shadow-[0_8px_30px_rgb(0,0,0,0.02)] hover:shadow-[0_12px_40px_rgba(16,185,129,0.15)] overflow-hidden rounded-[28px] cursor-pointer group relative p-6 flex flex-col justify-between min-h-[160px] transition-all"
      >
        <div className="absolute top-0 right-0 w-36 h-36 bg-gradient-to-br from-emerald-200/40 to-emerald-100/10 rounded-full -mr-8 -mt-8 transition-all group-hover:scale-110 pointer-events-none blur-sm"></div>
        <div className="absolute top-4 right-4 p-2 bg-emerald-50 text-emerald-500 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 z-10 scale-90 group-hover:scale-100">
          <ArrowUpRight className="w-4 h-4" />
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-emerald-400 to-emerald-500 p-3 rounded-2xl shadow-md text-white group-hover:rotate-6 transition-transform duration-300">
              <Calendar className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest font-sans">
                {hasClients ? 'Sessions This Week' : 'Classes This Week'}
              </span>
              <span className="text-xs font-semibold text-slate-500 mt-0.5">Lịch học tuần này</span>
            </div>
          </div>
          <div className="mt-6 flex items-baseline justify-between">
            <span className="text-xs text-emerald-600/80 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
              Trong tuần
            </span>
            <span className="text-4xl font-display font-black text-slate-800 tracking-tight">
              <NumberTicker value={classesThisWeek} />
            </span>
          </div>
        </div>
        <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 group-hover:translate-x-full duration-1000 -skew-x-12 translate-x-[-150%] transition-all pointer-events-none z-20"></div>
      </motion.div>

      {/* Bento Box 3: Pending Payments */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 24, scale: 0.97 }, 
          visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } 
        }}
        whileHover={{ scale: 1.025, y: -4, transition: { type: "spring", stiffness: 300, damping: 15 } }}
        whileTap={{ scale: 0.985 }}
        onClick={() => setActiveTab && setActiveTab('finances')}
        className="md:col-span-2 bg-white/95 border border-white/70 shadow-[0_8px_30px_rgb(0,0,0,0.02)] hover:shadow-[0_12px_40px_rgba(245,158,11,0.15)] overflow-hidden rounded-[28px] cursor-pointer group relative p-6 flex flex-col justify-between min-h-[160px] transition-all"
      >
        <div className="absolute top-0 right-0 w-36 h-36 bg-gradient-to-br from-amber-200/40 to-amber-100/10 rounded-full -mr-8 -mt-8 transition-all group-hover:scale-110 pointer-events-none blur-sm"></div>
        <div className="absolute top-4 right-4 p-2 bg-amber-50 text-amber-500 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 z-10 scale-90 group-hover:scale-100">
          <ArrowUpRight className="w-4 h-4" />
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-amber-400 to-amber-500 p-3 rounded-2xl shadow-md text-white group-hover:rotate-6 transition-transform duration-300">
              <Banknote className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Pending Payments</span>
              <span className="text-xs font-semibold text-slate-500 mt-0.5">Học phí chờ duyệt</span>
            </div>
          </div>
          <div className="mt-6 flex items-baseline justify-between">
            <span className="text-xs text-amber-600/80 font-bold bg-amber-50 px-2.5 py-1 rounded-lg">Cần thu hồi</span>
            <span className="text-2xl lg:text-3xl font-mono font-black text-slate-800 tracking-tight truncate max-w-[140px] lg:max-w-none">
              <NumberTicker value={choThanhToan} isCurrency />
            </span>
          </div>
        </div>
        <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 group-hover:translate-x-full duration-1000 -skew-x-12 translate-x-[-150%] transition-all pointer-events-none z-20"></div>
      </motion.div>

      {/* Bento Box 4: Net Salary */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 24, scale: 0.97 }, 
          visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } 
        }}
        whileHover={{ scale: 1.025, y: -4, transition: { type: "spring", stiffness: 300, damping: 15 } }}
        whileTap={{ scale: 0.985 }}
        onClick={() => setActiveTab && setActiveTab('salary')}
        className="md:col-span-3 bg-white/95 border border-white/70 shadow-[0_8px_30px_rgb(0,0,0,0.02)] hover:shadow-[0_12px_40px_rgba(99,102,241,0.15)] overflow-hidden rounded-[28px] cursor-pointer group relative p-6 flex flex-col justify-between min-h-[170px] transition-all"
      >
        <div className="absolute top-0 right-0 w-44 h-44 bg-gradient-to-br from-indigo-200/40 to-indigo-100/10 rounded-full -mr-12 -mt-12 transition-all group-hover:scale-110 pointer-events-none blur-sm"></div>
        <div className="absolute top-4 right-4 p-2 bg-indigo-50 text-indigo-500 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 z-10 scale-90 group-hover:scale-100">
          <ArrowUpRight className="w-4 h-4" />
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-indigo-400 to-indigo-500 p-3 rounded-2xl shadow-md text-white group-hover:rotate-6 transition-transform duration-300">
              <CreditCard className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Net Salary</span>
              <span className="text-xs font-semibold text-slate-500 mt-0.5">Thu nhập cá nhân thực tế</span>
            </div>
          </div>
          <div className="mt-6 flex items-baseline justify-between">
            <span className="text-xs text-indigo-600/80 font-bold bg-indigo-50 px-2.5 py-1 rounded-lg">Tháng này</span>
            <span className="text-3xl lg:text-4xl font-mono font-black text-indigo-600 tracking-tight truncate max-w-[200px] lg:max-w-none">
              <NumberTicker value={selectedMonthNetSalary} isCurrency />
            </span>
          </div>
        </div>
        <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 group-hover:translate-x-full duration-1000 -skew-x-12 translate-x-[-150%] transition-all pointer-events-none z-20"></div>
      </motion.div>

      {/* Bento Box 5: Target Progress */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 24, scale: 0.97 }, 
          visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } 
        }}
        whileHover={{ scale: 1.025, y: -4, transition: { type: "spring", stiffness: 300, damping: 15 } }}
        whileTap={{ scale: 0.985 }}
        className="md:col-span-3 bg-white/95 border border-white/70 shadow-[0_8px_30px_rgb(0,0,0,0.02)] hover:shadow-[0_12px_40px_rgba(236,72,153,0.15)] overflow-hidden rounded-[28px] relative group p-6 flex flex-col justify-between min-h-[170px] transition-all"
      >
        <div className="absolute top-0 right-0 w-44 h-44 bg-gradient-to-br from-pink-200/40 to-pink-100/10 rounded-full -mr-12 -mt-12 transition-all group-hover:scale-110 pointer-events-none blur-sm"></div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-pink-400 to-pink-500 p-3 rounded-2xl shadow-md text-white group-hover:rotate-6 transition-transform duration-300">
                <Target className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">My Target</span>
                <span className="text-xs font-semibold text-slate-500 mt-0.5">Mục tiêu tài chính</span>
              </div>
            </div>
            <div className="text-[11px] font-mono font-black text-pink-600 bg-pink-50 px-2.5 py-1.5 rounded-xl border border-pink-100/50">
              Target: {formatVND(defaultMonthlyTarget)}
            </div>
          </div>
          
          <div className="flex items-center gap-5 mt-4">
            <div className="shrink-0 group-hover:scale-105 transition-all duration-500 ease-out">
              <ProgressRadial 
                progress={targetProgressPercent} 
                size={48} 
                strokeWidth={5} 
                color="stroke-pink-500" 
                backgroundColor="stroke-pink-100"
              >
                <span className="text-xs font-black text-slate-800 font-display">{targetProgressPercent}%</span>
              </ProgressRadial>
            </div>
            <div className="flex-1 min-w-0">
              <dt className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-0.5">Doanh thu hiện tại</dt>
              <dd className="text-2xl lg:text-3xl font-mono font-black text-slate-800 tracking-tight truncate">
                <NumberTicker value={totalMonthlyIncome} isCurrency />
              </dd>
            </div>
          </div>
        </div>
        <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 group-hover:translate-x-full duration-1000 -skew-x-12 translate-x-[-150%] transition-all pointer-events-none z-20"></div>
      </motion.div>
    </motion.div>
  );
}
