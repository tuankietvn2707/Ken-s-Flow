import React from 'react';
import { Users, Calendar, ArrowUpRight, Banknote, CreditCard, Target } from 'lucide-react';
import { motion } from 'motion/react';
import { Student, formatVND } from '../../types';
import { NumberTicker } from '../ui/NumberTicker';
import { ProgressRadial } from '../ui/ProgressRadial';
import { SharpStar, NationalDaySubStyle } from './NationalDayThemeBanner';

interface BentoCardsProps {
  students: Student[];
  classesThisWeek: number;
  choThanhToan: number;
  selectedMonthNetSalary: number;
  totalMonthlyIncome: number;
  defaultMonthlyTarget: number;
  targetProgressPercent: number;
  setActiveTab?: (tab: string) => void;
  subStyle?: NationalDaySubStyle;
  isNationalDayTheme?: boolean;
}

export default function BentoCards({
  students,
  classesThisWeek,
  choThanhToan,
  selectedMonthNetSalary,
  totalMonthlyIncome,
  defaultMonthlyTarget,
  targetProgressPercent,
  setActiveTab,
  subStyle = 'classic-red',
  isNationalDayTheme = false
}: BentoCardsProps) {
  const hasClients = students.some(s => s.role === 'client');

  const cardBorderClass = isNationalDayTheme 
    ? (subStyle === 'classic-red'
      ? 'border-2 border-red-200 border-b-[8px] border-b-red-400/80 hover:border-red-500 hover:border-b-red-600 shadow-[0_4px_12px_rgba(220,38,38,0.06)] hover:shadow-[0_20px_40px_-10px_rgba(220,38,38,0.2)]'
      : subStyle === 'crimson-gold'
      ? 'border-2 border-amber-300/80 border-b-[8px] border-b-amber-500/90 hover:border-amber-400 hover:border-b-amber-600 shadow-[0_4px_12px_rgba(245,158,11,0.08)] hover:shadow-[0_20px_40px_-10px_rgba(245,158,11,0.25)]'
      : 'border-2 border-red-200 border-b-[8px] border-b-red-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] hover:border-red-400 hover:border-b-red-500 hover:shadow-[0_20px_40px_-10px_rgba(239,68,68,0.15)]')
    : 'border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] hover:border-slate-400 hover:border-b-slate-500 hover:shadow-[0_20px_40px_-10px_rgba(148,163,184,0.25)]';

  return (
    <motion.div 
      initial="hidden" 
      animate="visible"
      variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }}
      className="grid grid-cols-1 md:grid-cols-6 gap-6 p-2.5 -m-2.5 relative"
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
        className={`md:col-span-2 bg-white overflow-hidden rounded-[28px] cursor-pointer group relative p-6 flex flex-col justify-between min-h-[165px] transition-all duration-300 ${cardBorderClass}`}
      >
        <div className={`absolute top-0 right-0 w-36 h-36 rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg ${
          isNationalDayTheme ? 'bg-gradient-to-br from-red-200/50 via-amber-200/30 to-rose-100/10' : 'bg-gradient-to-br from-indigo-200/50 via-purple-200/20 to-pink-100/10'
        }`}></div>
        <div className="absolute top-3.5 right-3.5 flex items-center gap-1 z-10">
          {isNationalDayTheme && (
            <span className="p-1 bg-amber-100 text-amber-800 rounded-lg text-[10px] font-black border border-amber-300 flex items-center gap-0.5 shadow-2xs">
              <SharpStar className="w-3 h-3 text-red-600 fill-red-600" />
              <span>2/9</span>
            </span>
          )}
          <div className={`p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-300 scale-90 group-hover:scale-105 border-2 shadow-sm ${
            isNationalDayTheme ? 'bg-red-50 text-red-600 border-red-200' : 'bg-indigo-50 text-indigo-600 border-indigo-200'
          }`}>
            <ArrowUpRight className="w-4 h-4 stroke-[3]" />
          </div>
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-3.5 rounded-2xl shadow-md transition-transform duration-300 border-2 ${
              isNationalDayTheme
                ? 'bg-gradient-to-br from-red-600 via-rose-600 to-amber-500 text-amber-300 group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-red-600/30 border-amber-300/60'
                : 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-indigo-500/30 border-white/20'
            }`}>
              <Users className="h-5.5 w-5.5 stroke-[2.5]" />
            </div>
            <div className="flex flex-col">
              <span className={`text-xs font-black uppercase tracking-widest font-mono transition-colors ${
                isNationalDayTheme ? 'text-red-700/90 group-hover:text-red-800' : 'text-indigo-600/90 group-hover:text-indigo-700'
              }`}>
                {hasClients ? 'STUDENTS & CLIENTS' : 'ACTIVE STUDENTS'}
              </span>
              <span className="text-[13px] font-bold text-slate-500 group-hover:text-slate-700 mt-0.5 transition-colors">Danh sách & thông tin</span>
            </div>
          </div>
          <div className="mt-6 flex items-baseline justify-between">
            <span className={`text-xs font-extrabold px-3 py-1.5 rounded-xl border-2 shadow-xs transition-all duration-300 flex items-center gap-1 group-hover:scale-105 ${
              isNationalDayTheme
                ? 'text-red-800 bg-red-50 group-hover:bg-red-100/90 border-red-200/80'
                : 'text-indigo-700 bg-indigo-50 group-hover:bg-indigo-100/90 border-indigo-200/80'
            }`}>
              {isNationalDayTheme && <SharpStar className="w-3 h-3 text-amber-500 fill-amber-400" />}
              {!isNationalDayTheme && <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>}
              <span>Đang hoạt động</span>
            </span>
            <span className={`text-5xl font-display font-black text-slate-800 tracking-tight flex items-center transition-colors duration-300 ${
              isNationalDayTheme ? 'group-hover:text-red-600' : 'group-hover:text-indigo-600'
            }`}>
              <NumberTicker value={students.filter(s => s.status !== 'inactive').length} />
            </span>
          </div>
        </div>
        {/* Shimmer Glare overlay */}
        <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20 ${
          isNationalDayTheme ? 'bg-gradient-to-r from-transparent via-amber-200/30 to-transparent' : 'bg-gradient-to-r from-transparent via-white/60 to-transparent'
        }`}></div>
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
        className={`md:col-span-2 bg-white overflow-hidden rounded-[28px] cursor-pointer group relative p-6 flex flex-col justify-between min-h-[165px] transition-all duration-300 ${cardBorderClass}`}
      >
        <div className={`absolute top-0 right-0 w-36 h-36 rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg ${
          isNationalDayTheme ? 'bg-gradient-to-br from-emerald-200/50 via-amber-200/20 to-emerald-100/10' : 'bg-gradient-to-br from-teal-200/50 via-emerald-200/20 to-teal-100/10'
        }`}></div>
        <div className="absolute top-3.5 right-3.5 flex items-center gap-1 z-10">
          {isNationalDayTheme && (
            <span className="p-1 bg-red-100 text-red-800 rounded-lg text-[10px] font-black border border-red-300 flex items-center gap-0.5 shadow-2xs">
              <SharpStar className="w-3 h-3 text-amber-500 fill-amber-400" />
              <span>TUẦN NÀY</span>
            </span>
          )}
          <div className={`p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-300 scale-90 group-hover:scale-105 border-2 shadow-sm ${
            isNationalDayTheme ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-teal-50 text-teal-600 border-teal-200'
          }`}>
            <ArrowUpRight className="w-4 h-4 stroke-[3]" />
          </div>
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-3.5 rounded-2xl shadow-md transition-transform duration-300 border-2 ${
              isNationalDayTheme
                ? 'bg-gradient-to-br from-emerald-600 via-teal-600 to-amber-500 text-amber-300 group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-emerald-600/30 border-amber-300/60'
                : 'bg-gradient-to-br from-teal-500 to-emerald-600 text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-teal-500/30 border-white/20'
            }`}>
              <Calendar className="h-5.5 w-5.5 stroke-[2.5]" />
            </div>
            <div className="flex flex-col">
              <span className={`text-xs font-black uppercase tracking-widest font-mono transition-colors ${
                isNationalDayTheme ? 'text-emerald-700/90 group-hover:text-emerald-800' : 'text-teal-600/90 group-hover:text-teal-700'
              }`}>
                {hasClients ? 'SESSIONS THIS WEEK' : 'CLASSES THIS WEEK'}
              </span>
              <span className="text-[13px] font-bold text-slate-500 group-hover:text-slate-700 mt-0.5 transition-colors">Lịch học tuần này</span>
            </div>
          </div>
          <div className="mt-6 flex items-baseline justify-between">
            <span className={`text-xs font-extrabold px-3 py-1.5 rounded-xl border-2 shadow-xs flex items-center gap-1.5 transition-all duration-300 group-hover:scale-105 ${
              isNationalDayTheme
                ? 'text-emerald-800 bg-emerald-50 group-hover:bg-emerald-100/90 border-emerald-200/80'
                : 'text-teal-700 bg-teal-50 group-hover:bg-teal-100/90 border-teal-200/80'
            }`}>
              <span className={`w-2 h-2 rounded-full animate-ping ${isNationalDayTheme ? 'bg-emerald-500' : 'bg-teal-500'}`}></span>
              Trong tuần
            </span>
            <span className={`text-5xl font-display font-black text-slate-800 tracking-tight transition-colors duration-300 ${
              isNationalDayTheme ? 'group-hover:text-emerald-600' : 'group-hover:text-teal-600'
            }`}>
              <NumberTicker value={classesThisWeek} />
            </span>
          </div>
        </div>
        <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20 ${
          isNationalDayTheme ? 'bg-gradient-to-r from-transparent via-amber-200/30 to-transparent' : 'bg-gradient-to-r from-transparent via-white/60 to-transparent'
        }`}></div>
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
        className={`md:col-span-2 bg-white overflow-hidden rounded-[28px] cursor-pointer group relative p-6 flex flex-col justify-between min-h-[165px] transition-all duration-300 ${cardBorderClass}`}
      >
        <div className={`absolute top-0 right-0 w-36 h-36 rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg ${
          isNationalDayTheme ? 'bg-gradient-to-br from-amber-300/50 via-red-200/30 to-yellow-100/10' : 'bg-gradient-to-br from-amber-200/50 via-orange-200/20 to-yellow-100/10'
        }`}></div>
        <div className="absolute top-3.5 right-3.5 flex items-center gap-1 z-10">
          {isNationalDayTheme && (
            <span className="p-1 bg-amber-100 text-amber-900 rounded-lg text-[10px] font-black border border-amber-300 flex items-center gap-0.5 shadow-2xs">
              <SharpStar className="w-3 h-3 text-red-600 fill-red-600" />
              <span>CẦN THU</span>
            </span>
          )}
          <div className={`p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-300 scale-90 group-hover:scale-105 border-2 shadow-sm ${
            isNationalDayTheme ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-amber-50 text-amber-600 border-amber-200'
          }`}>
            <ArrowUpRight className="w-4 h-4 stroke-[3]" />
          </div>
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-3.5 rounded-2xl shadow-md transition-transform duration-300 border-2 ${
              isNationalDayTheme
                ? 'bg-gradient-to-br from-amber-500 via-yellow-500 to-red-600 text-slate-950 group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-amber-500/30 border-amber-200'
                : 'bg-gradient-to-br from-amber-400 to-orange-500 text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-amber-500/30 border-white/20'
            }`}>
              <Banknote className="h-5.5 w-5.5 stroke-[2.5]" />
            </div>
            <div className="flex flex-col">
              <span className={`text-xs font-black uppercase tracking-widest font-mono transition-colors ${
                isNationalDayTheme ? 'text-amber-700/90 group-hover:text-amber-800' : 'text-amber-600/90 group-hover:text-amber-700'
              }`}>
                PENDING PAYMENTS
              </span>
              <span className="text-[13px] font-bold text-slate-500 group-hover:text-slate-700 mt-0.5 transition-colors">Học phí chờ duyệt</span>
            </div>
          </div>
          <div className="mt-6 flex items-baseline justify-between">
            <span className={`text-xs font-extrabold px-3 py-1.5 rounded-xl border-2 shadow-xs transition-all duration-300 flex items-center gap-1 group-hover:scale-105 ${
              isNationalDayTheme
                ? 'text-amber-800 bg-amber-50 group-hover:bg-amber-100/90 border-amber-200/80'
                : 'text-amber-700 bg-amber-50 group-hover:bg-amber-100/90 border-amber-200/80'
            }`}>
              {isNationalDayTheme && <SharpStar className="w-3 h-3 text-amber-500 fill-amber-400" />}
              {!isNationalDayTheme && <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>}
              <span>Cần thu hồi</span>
            </span>
            <span className={`text-3xl lg:text-4xl font-mono font-black text-slate-800 tracking-tight truncate max-w-[140px] lg:max-w-none transition-colors duration-300 ${
              isNationalDayTheme ? 'group-hover:text-amber-600' : 'group-hover:text-amber-500'
            }`}>
              <NumberTicker value={choThanhToan} isCurrency />
            </span>
          </div>
        </div>
        <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20 ${
          isNationalDayTheme ? 'bg-gradient-to-r from-transparent via-amber-200/30 to-transparent' : 'bg-gradient-to-r from-transparent via-white/60 to-transparent'
        }`}></div>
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
        className={`md:col-span-3 bg-white overflow-hidden rounded-[28px] cursor-pointer group relative p-6 flex flex-col justify-between min-h-[175px] transition-all duration-300 ${cardBorderClass}`}
      >
        <div className={`absolute top-0 right-0 w-44 h-44 rounded-full -mr-12 -mt-12 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg ${
          isNationalDayTheme ? 'bg-gradient-to-br from-rose-200/50 via-amber-200/30 to-indigo-100/10' : 'bg-gradient-to-br from-sky-200/50 via-indigo-200/20 to-purple-100/10'
        }`}></div>
        <div className="absolute top-3.5 right-3.5 flex items-center gap-1 z-10">
          {isNationalDayTheme && (
            <span className="p-1 bg-red-100 text-red-800 rounded-lg text-[10px] font-black border border-red-300 flex items-center gap-0.5 shadow-2xs">
              <SharpStar className="w-3 h-3 text-amber-500 fill-amber-400" />
              <span>THU NHẬP</span>
            </span>
          )}
          <div className={`p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-300 scale-90 group-hover:scale-105 border-2 shadow-sm ${
            isNationalDayTheme ? 'bg-indigo-50 text-indigo-600 border-indigo-200' : 'bg-sky-50 text-sky-600 border-sky-200'
          }`}>
            <ArrowUpRight className="w-4 h-4 stroke-[3]" />
          </div>
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-3.5 rounded-2xl shadow-md transition-transform duration-300 border-2 ${
              isNationalDayTheme
                ? 'bg-gradient-to-br from-red-600 via-rose-600 to-amber-500 text-amber-300 group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-red-600/30 border-amber-300/60'
                : 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-sky-500/30 border-white/20'
            }`}>
              <CreditCard className="h-5.5 w-5.5 stroke-[2.5]" />
            </div>
            <div className="flex flex-col">
              <span className={`text-xs font-black uppercase tracking-widest font-mono transition-colors ${
                isNationalDayTheme ? 'text-red-700/90 group-hover:text-red-800' : 'text-sky-600/90 group-hover:text-sky-700'
              }`}>
                NET SALARY
              </span>
              <span className="text-[13px] font-bold text-slate-500 group-hover:text-slate-700 mt-0.5 transition-colors">Thu nhập cá nhân thực tế</span>
            </div>
          </div>
          <div className="mt-6 flex items-baseline justify-between">
            <span className={`text-xs font-extrabold px-3 py-1.5 rounded-xl border-2 shadow-xs transition-all duration-300 flex items-center gap-1 group-hover:scale-105 ${
              isNationalDayTheme
                ? 'text-red-800 bg-red-50 group-hover:bg-red-100/90 border-red-200/80'
                : 'text-sky-700 bg-sky-50 group-hover:bg-sky-100/90 border-sky-200/80'
            }`}>
              {isNationalDayTheme && <SharpStar className="w-3 h-3 text-amber-500 fill-amber-400" />}
              {!isNationalDayTheme && <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse"></span>}
              <span>Tháng này</span>
            </span>
            <span className={`text-4xl lg:text-5xl font-mono font-black tracking-tight truncate max-w-[200px] lg:max-w-none transition-colors duration-300 ${
              isNationalDayTheme ? 'text-red-700 group-hover:text-red-800' : 'text-slate-800 group-hover:text-sky-600'
            }`}>
              <NumberTicker value={selectedMonthNetSalary} isCurrency />
            </span>
          </div>
        </div>
        <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20 ${
          isNationalDayTheme ? 'bg-gradient-to-r from-transparent via-amber-200/30 to-transparent' : 'bg-gradient-to-r from-transparent via-white/60 to-transparent'
        }`}></div>
      </motion.div>

      {/* Bento Box 5: Target Progress */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 24, scale: 0.97 }, 
          visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } 
        }}
        whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
        whileTap={{ scale: 0.985 }}
        className={`md:col-span-3 bg-white overflow-hidden rounded-[28px] relative group p-6 flex flex-col justify-between min-h-[175px] transition-all duration-300 ${cardBorderClass}`}
      >
        <div className={`absolute top-0 right-0 w-44 h-44 rounded-full -mr-12 -mt-12 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg ${
          isNationalDayTheme ? 'bg-gradient-to-br from-amber-300/40 via-red-200/30 to-rose-100/10' : 'bg-gradient-to-br from-purple-200/40 via-indigo-200/30 to-pink-100/10'
        }`}></div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              <div className={`p-3.5 rounded-2xl shadow-md transition-transform duration-300 border-2 ${
                isNationalDayTheme
                  ? 'bg-gradient-to-br from-amber-500 via-red-600 to-rose-700 text-amber-200 group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-amber-500/30 border-amber-300/60'
                  : 'bg-gradient-to-br from-purple-500 to-indigo-600 text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-purple-500/30 border-white/20'
              }`}>
                <Target className="h-5.5 w-5.5 stroke-[2.5]" />
              </div>
              <div className="flex flex-col">
                <span className={`text-xs font-black uppercase tracking-widest font-mono transition-colors ${
                  isNationalDayTheme ? 'text-red-700/90 group-hover:text-red-800' : 'text-purple-600/90 group-hover:text-purple-700'
                }`}>
                  {isNationalDayTheme ? 'MY TARGET' : 'MY TARGET'}
                </span>
                <span className="text-[13px] font-bold text-slate-500 group-hover:text-slate-700 mt-0.5 transition-colors">
                  {isNationalDayTheme ? 'Mục tiêu tài chính tháng' : 'Mục tiêu tài chính tháng'}
                </span>
              </div>
            </div>
            <div className={`text-[12px] font-mono font-black px-3 py-2 rounded-xl border-2 shadow-xs transition-all duration-300 flex items-center gap-1 group-hover:scale-105 ${
              isNationalDayTheme 
                ? 'text-red-800 bg-red-50 group-hover:bg-red-100/90 border-red-200/80' 
                : 'text-purple-700 bg-purple-50 group-hover:bg-purple-100/90 border-purple-200/80'
            }`}>
              {isNationalDayTheme && <SharpStar className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />}
              <span>Target: {formatVND(defaultMonthlyTarget)}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-5 mt-4">
            <div className={`shrink-0 transition-all duration-300 ease-out group-hover:scale-110 ${
              isNationalDayTheme ? 'group-hover:drop-shadow-[0_0_12px_rgba(220,38,38,0.35)]' : 'group-hover:drop-shadow-[0_0_12px_rgba(168,85,247,0.35)]'
            }`}>
              <ProgressRadial 
                progress={targetProgressPercent} 
                size={54} 
                strokeWidth={6} 
                color={isNationalDayTheme ? "stroke-red-600" : "stroke-purple-500"}
                backgroundColor={isNationalDayTheme ? "stroke-amber-100" : "stroke-slate-100"}
              >
                <span className={`text-xs font-black font-display ${isNationalDayTheme ? 'text-red-700' : 'text-slate-700'}`}>{targetProgressPercent}%</span>
              </ProgressRadial>
            </div>
            <div className="flex-1 min-w-0">
              <dt className={`text-[11px] font-black uppercase tracking-wider mb-0.5 font-mono transition-colors flex items-center gap-1 ${
                isNationalDayTheme ? 'text-slate-400 group-hover:text-red-600/80' : 'text-slate-400 group-hover:text-purple-500/80'
              }`}>
                {isNationalDayTheme && <SharpStar className="w-3 h-3 text-amber-500 fill-amber-400" />}
                <span>DOANH THU HIỆN TẠI</span>
              </dt>
              <dd className={`text-3xl lg:text-4xl font-mono font-black tracking-tight truncate transition-colors duration-300 ${
                isNationalDayTheme ? 'text-slate-800 group-hover:text-red-600' : 'text-slate-800 group-hover:text-purple-600'
              }`}>
                <NumberTicker value={totalMonthlyIncome} isCurrency />
              </dd>
            </div>
          </div>
        </div>
        <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20 ${
          isNationalDayTheme ? 'bg-gradient-to-r from-transparent via-amber-200/30 to-transparent' : 'bg-gradient-to-r from-transparent via-white/60 to-transparent'
        }`}></div>
      </motion.div>
    </motion.div>
  );
}

