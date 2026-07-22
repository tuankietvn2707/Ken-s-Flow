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
      variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.05 } } }}
      className="grid grid-cols-1 md:grid-cols-6 gap-5"
    >
      {/* Bento Box 1: Active Students */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 15 }, 
          visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.25, 0.1, 0.25, 1.0] } } 
        }}
        whileHover={{ y: -4, transition: { duration: 0.2 } }}
        onClick={() => setActiveTab && setActiveTab('students')}
        className="md:col-span-2 bg-white border border-[rgba(0,0,0,0.08)] shadow-[0_4px_20px_rgba(0,0,0,0.02)] overflow-hidden rounded-[18px] cursor-pointer group relative p-6 flex flex-col justify-between min-h-[160px] transition-all duration-200"
      >
        <div className="absolute top-4 right-4 p-1.5 bg-neutral-50 text-[#0071E3] rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10 border border-[rgba(0,0,0,0.04)]">
          <ArrowUpRight className="w-3.5 h-3.5" />
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-[#F5F5F7] p-3 rounded-full text-[#1D1D1F]">
              <Users className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider">
                {hasClients ? 'Students' : 'Active Students'}
              </span>
              <span className="text-xs font-medium text-neutral-400">View roster</span>
            </div>
          </div>
          <div className="mt-5 flex items-baseline justify-between">
            <span className="text-[11px] text-[#0071E3] font-semibold bg-blue-50/50 px-2.5 py-1 rounded-full border border-blue-100/50">Active Now</span>
            <span className="text-4xl font-semibold text-[#1D1D1F] tracking-tight">
              <NumberTicker value={students.filter(s => s.status !== 'inactive').length} />
            </span>
          </div>
        </div>
      </motion.div>

      {/* Bento Box 2: Sessions This Week */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 15 }, 
          visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.25, 0.1, 0.25, 1.0] } } 
        }}
        whileHover={{ y: -4, transition: { duration: 0.2 } }}
        onClick={() => setActiveTab && setActiveTab('classes')}
        className="md:col-span-2 bg-white border border-[rgba(0,0,0,0.08)] shadow-[0_4px_20px_rgba(0,0,0,0.02)] overflow-hidden rounded-[18px] cursor-pointer group relative p-6 flex flex-col justify-between min-h-[160px] transition-all duration-200"
      >
        <div className="absolute top-4 right-4 p-1.5 bg-neutral-50 text-[#0071E3] rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10 border border-[rgba(0,0,0,0.04)]">
          <ArrowUpRight className="w-3.5 h-3.5" />
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-[#F5F5F7] p-3 rounded-full text-[#1D1D1F]">
              <Calendar className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider">
                {hasClients ? 'Sessions' : 'Classes Weekly'}
              </span>
              <span className="text-xs font-medium text-neutral-400">View timetable</span>
            </div>
          </div>
          <div className="mt-5 flex items-baseline justify-between">
            <span className="text-[11px] text-emerald-600 font-semibold bg-emerald-50/50 px-2.5 py-1 rounded-full border border-emerald-100/50 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              This week
            </span>
            <span className="text-4xl font-semibold text-[#1D1D1F] tracking-tight">
              <NumberTicker value={classesThisWeek} />
            </span>
          </div>
        </div>
      </motion.div>

      {/* Bento Box 3: Pending Payments */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 15 }, 
          visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.25, 0.1, 0.25, 1.0] } } 
        }}
        whileHover={{ y: -4, transition: { duration: 0.2 } }}
        onClick={() => setActiveTab && setActiveTab('finances')}
        className="md:col-span-2 bg-white border border-[rgba(0,0,0,0.08)] shadow-[0_4px_20px_rgba(0,0,0,0.02)] overflow-hidden rounded-[18px] cursor-pointer group relative p-6 flex flex-col justify-between min-h-[160px] transition-all duration-200"
      >
        <div className="absolute top-4 right-4 p-1.5 bg-neutral-50 text-[#0071E3] rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10 border border-[rgba(0,0,0,0.04)]">
          <ArrowUpRight className="w-3.5 h-3.5" />
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-[#F5F5F7] p-3 rounded-full text-[#1D1D1F]">
              <Banknote className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider">Pending Tuition</span>
              <span className="text-xs font-medium text-neutral-400">View invoices</span>
            </div>
          </div>
          <div className="mt-5 flex items-baseline justify-between">
            <span className="text-[11px] text-amber-600 font-semibold bg-amber-50/50 px-2.5 py-1 rounded-full border border-amber-100/50">Uncollected</span>
            <span className="text-2xl font-semibold text-[#1D1D1F] tracking-tight">
              <NumberTicker value={choThanhToan} isCurrency />
            </span>
          </div>
        </div>
      </motion.div>

      {/* Bento Box 4: Net Salary */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 15 }, 
          visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.25, 0.1, 0.25, 1.0] } } 
        }}
        whileHover={{ y: -4, transition: { duration: 0.2 } }}
        onClick={() => setActiveTab && setActiveTab('salary')}
        className="md:col-span-3 bg-white border border-[rgba(0,0,0,0.08)] shadow-[0_4px_20px_rgba(0,0,0,0.02)] overflow-hidden rounded-[18px] cursor-pointer group relative p-6 flex flex-col justify-between min-h-[170px] transition-all duration-200"
      >
        <div className="absolute top-4 right-4 p-1.5 bg-neutral-50 text-[#0071E3] rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10 border border-[rgba(0,0,0,0.04)]">
          <ArrowUpRight className="w-3.5 h-3.5" />
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-[#F5F5F7] p-3 rounded-full text-[#1D1D1F]">
              <CreditCard className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider">Net Income</span>
              <span className="text-xs font-medium text-neutral-400">Personal income actual</span>
            </div>
          </div>
          <div className="mt-5 flex items-baseline justify-between">
            <span className="text-[11px] text-indigo-600 font-semibold bg-indigo-50/50 px-2.5 py-1 rounded-full border border-indigo-100/50">Current Month</span>
            <span className="text-3xl font-semibold text-[#0071E3] tracking-tight">
              <NumberTicker value={selectedMonthNetSalary} isCurrency />
            </span>
          </div>
        </div>
      </motion.div>

      {/* Bento Box 5: Target Progress (PRO Mode - Premium Dark Card with High Contrast Black Background) */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 15 }, 
          visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.25, 0.1, 0.25, 1.0] } } 
        }}
        whileHover={{ y: -4, transition: { duration: 0.2 } }}
        className="md:col-span-3 bg-[#161617] text-[#F5F5F7] border border-[rgba(255,255,255,0.15)] shadow-[0_4px_24px_rgba(0,0,0,0.2)] overflow-hidden rounded-[18px] relative p-6 flex flex-col justify-between min-h-[170px] transition-all duration-200"
      >
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              <div className="bg-neutral-800 p-3 rounded-full text-[#2997FF]">
                <Target className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold text-[#86868B] uppercase tracking-wider">Monthly Goal</span>
                <span className="text-xs font-medium text-neutral-400">Financial target</span>
              </div>
            </div>
            <div className="text-[10px] font-semibold text-[#2997FF] bg-neutral-800 px-2.5 py-1 rounded-full border border-neutral-700/50">
              Target: {formatVND(defaultMonthlyTarget)}
            </div>
          </div>
          
          <div className="flex items-center gap-4 mt-4">
            <div className="shrink-0">
              <ProgressRadial 
                progress={targetProgressPercent} 
                size={50} 
                strokeWidth={5} 
                color="stroke-[#2997FF]" 
                backgroundColor="stroke-neutral-800"
              >
                <span className="text-xs font-semibold text-[#2997FF]">{targetProgressPercent}%</span>
              </ProgressRadial>
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[9px] font-semibold text-[#86868B] uppercase tracking-wider block">CURRENT TOTAL INCOME</span>
              <span className="text-2xl font-semibold text-[#F5F5F7] tracking-tight">
                <NumberTicker value={totalMonthlyIncome} isCurrency />
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
