import React from 'react';
import { Users, Calendar, ArrowUpRight, Banknote, CreditCard, Target, Snowflake, Trees, Gift, Bell, BookOpen, CheckCircle2, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { Student, formatVND } from '../../types';
import { NumberTicker } from '../ui/NumberTicker';
import { ProgressRadial } from '../ui/ProgressRadial';
import { SharpStar, NationalDaySubStyle } from './NationalDayThemeBanner';
import { ChristmasSubStyle } from './ChristmasThemeBanner';
import { SnowCapTopLeft } from './SnowCap';
import { TetBentoDecor } from './TetBentoDecor';

// Festive Santa Hat badge that perches on the top-right corner of the Bento icon container
export const BentoSantaHat: React.FC<{ className?: string }> = ({ className = "w-6 h-6" }) => (
  <div className={`absolute -top-3.5 -right-2.5 z-20 pointer-events-none drop-shadow-md select-none transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110 ${className}`}>
    <svg viewBox="0 0 42 42" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full overflow-visible">
      {/* Red Hat cone */}
      <path 
        d="M9 30C10 22 17 12 30 10C34 14 33 20 29 30H9Z" 
        fill="url(#santaHatGradientRedBento)" 
      />
      {/* Subtle shine highlight */}
      <path 
        d="M13 30C14 23 19 14 29 11.5C30.5 15 29.5 22 26 30H13Z" 
        fill="#f87171" 
        opacity="0.35" 
      />
      {/* Hat tip curve */}
      <path d="M29 10C32.5 8 36.5 9 37 13.5C37.5 16 35 18 33 17.5" stroke="#b91c1c" strokeWidth="2.5" strokeLinecap="round" />
      {/* White Pom-pom ball */}
      <circle cx="36" cy="13.5" r="4.5" fill="#FFFFFF" stroke="#e2e8f0" strokeWidth="0.8" />
      <circle cx="35" cy="12.5" r="2.5" fill="#f8fafc" />
      {/* White Fur Trim at base */}
      <rect x="7" y="27" width="24" height="7.5" rx="3.75" fill="#FFFFFF" stroke="#e2e8f0" strokeWidth="0.8" />
      <circle cx="10" cy="30.7" r="3.2" fill="#f1f5f9" />
      <circle cx="15.5" cy="30.7" r="3.2" fill="#FFFFFF" />
      <circle cx="21" cy="30.7" r="3.2" fill="#f1f5f9" />
      <circle cx="26.5" cy="30.7" r="3.2" fill="#FFFFFF" />
      <defs>
        <linearGradient id="santaHatGradientRedBento" x1="12" y1="10" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ef4444" />
          <stop offset="1" stopColor="#b91c1c" />
        </linearGradient>
      </defs>
    </svg>
  </div>
);

// Frosted snow crust on top edge of icon
export const BentoIconSnowCrust: React.FC = () => (
  <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-8 h-2 pointer-events-none z-10 flex items-center justify-center">
    <div className="w-full h-full bg-white/95 rounded-full shadow-xs border border-sky-200/90 flex items-center justify-around px-0.5">
      <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
      <span className="w-1.8 h-1.8 rounded-full bg-white"></span>
      <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
    </div>
  </div>
);

interface BentoCardsProps {
  students: Student[];
  classesThisWeek: number;
  choThanhToan: number;
  soTienThanhToan?: number;
  selectedMonthNetSalary: number;
  totalMonthlyIncome: number;
  defaultMonthlyTarget: number;
  targetProgressPercent: number;
  totalHomeworkAssigned?: number;
  pendingHomeworkReviewCount?: number;
  setActiveTab?: (tab: string) => void;
  subStyle?: NationalDaySubStyle;
  isTetTheme?: boolean;
  isNationalDayTheme?: boolean;
  isChristmasTheme?: boolean;
  christmasSubStyle?: ChristmasSubStyle;
}

function BentoCards({
  students,
  classesThisWeek,
  choThanhToan,
  soTienThanhToan = 0,
  selectedMonthNetSalary,
  totalMonthlyIncome,
  defaultMonthlyTarget,
  targetProgressPercent,
  totalHomeworkAssigned = 0,
  pendingHomeworkReviewCount = 0,
  setActiveTab,
  subStyle = 'classic-red',
  isTetTheme = false,
  isNationalDayTheme = false,
  isChristmasTheme = false,
  christmasSubStyle = 'snow-blue'
}: BentoCardsProps) {
  const hasClients = students.some(s => s.role === 'client');

  let cardBorderClass = 'border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] hover:border-slate-400 hover:border-b-slate-500 hover:shadow-[0_20px_40px_-10px_rgba(148,163,184,0.25)]';

  if (isTetTheme) {
    cardBorderClass = 'tet-card';
  } else if (isChristmasTheme) {
    if (christmasSubStyle === 'forest-pine') {
      cardBorderClass = 'border-2 border-emerald-200 border-b-[8px] border-b-emerald-600/80 hover:border-emerald-400 hover:border-b-emerald-700 shadow-[0_4px_16px_rgba(5,150,105,0.08)] hover:shadow-[0_20px_40px_-10px_rgba(5,150,105,0.25)] bg-white/95 backdrop-blur-xs';
    } else if (christmasSubStyle === 'festive-red') {
      cardBorderClass = 'border-2 border-red-200 border-b-[8px] border-b-red-600/80 hover:border-amber-400 hover:border-b-red-700 shadow-[0_4px_16px_rgba(220,38,38,0.08)] hover:shadow-[0_20px_40px_-10px_rgba(220,38,38,0.25)] bg-white/95 backdrop-blur-xs';
    } else {
      // Default: 'snow-blue' (Xanh Tuyết Trắng) & 'winter-silver'
      cardBorderClass = 'border-2 border-sky-200 border-b-[8px] border-b-sky-400 hover:border-sky-300 hover:border-b-sky-500 shadow-[0_6px_24px_rgba(14,165,233,0.12)] hover:shadow-[0_20px_45px_-10px_rgba(14,165,233,0.25)] bg-white/95 backdrop-blur-xs';
    }
  } else if (isNationalDayTheme) {
    if (subStyle === 'classic-red') {
      cardBorderClass = 'border-2 border-red-200 border-b-[8px] border-b-red-400/80 hover:border-red-500 hover:border-b-red-600 shadow-[0_4px_12px_rgba(220,38,38,0.06)] hover:shadow-[0_20px_40px_-10px_rgba(220,38,38,0.2)]';
    } else if (subStyle === 'crimson-gold') {
      cardBorderClass = 'border-2 border-amber-300/80 border-b-[8px] border-b-amber-500/90 hover:border-amber-400 hover:border-b-amber-600 shadow-[0_4px_12px_rgba(245,158,11,0.08)] hover:shadow-[0_20px_40px_-10px_rgba(245,158,11,0.25)]';
    } else {
      cardBorderClass = 'border-2 border-red-200 border-b-[8px] border-b-red-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] hover:border-red-400 hover:border-b-red-500 hover:shadow-[0_20px_40px_-10px_rgba(239,68,68,0.15)]';
    }
  }

  return (
    <motion.div 
      initial="hidden" 
      animate="visible"
      variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }}
      className="grid grid-cols-2 md:grid-cols-6 gap-3 sm:gap-6 p-1.5 sm:p-2.5 -m-1.5 sm:-m-2.5 relative"
    >
      {/* Bento Box 1: Active Students */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 24, scale: 0.97 }, 
          visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } 
        }}
        whileHover={{ y: isTetTheme ? -2 : -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
        whileTap={{ scale: 0.985 }}
        onClick={() => setActiveTab && setActiveTab('students')}
        className={`metric-students col-span-1 md:col-span-2 bg-white overflow-hidden rounded-[20px] sm:rounded-[28px] cursor-pointer group relative p-3.5 sm:p-6 flex flex-col justify-between min-h-[125px] sm:min-h-[165px] transition-colors duration-300 ${cardBorderClass}`}
      >
        {/* Snow Cap effect on the top-left corner */}
        {isChristmasTheme && <SnowCapTopLeft />}
        {isTetTheme && <TetBentoDecor variant="garden-swallow" />}

        <div className={`metric-glow absolute top-0 right-0 w-36 h-36 rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg ${
          isChristmasTheme
            ? 'bg-gradient-to-br from-sky-200/50 via-cyan-100/30 to-blue-100/20'
            : isNationalDayTheme 
              ? 'bg-gradient-to-br from-red-200/50 via-amber-200/30 to-rose-100/10' 
              : 'bg-gradient-to-br from-indigo-200/50 via-purple-200/20 to-pink-100/10'
        }`}></div>

        {/* Christmas subtle corner badge */}
        {isChristmasTheme && (
          <div className="absolute top-0 right-0 pointer-events-none z-10 flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
            <span className="text-xs px-2.5 py-0.5 bg-sky-50 text-sky-800 font-bold rounded-bl-xl border-l border-b border-sky-200/80 shadow-2xs flex items-center gap-1">
              <Snowflake className="w-2.5 h-2.5 text-sky-500 animate-spin" style={{ animationDuration: '8s' }} />
              2026
            </span>
          </div>
        )}

        <div className="metric-arrow absolute top-3.5 right-3.5 flex items-center gap-1 z-10">
          <div className={`p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-colors duration-300 scale-90 group-hover:scale-105 border-2 shadow-sm ${
            isChristmasTheme
              ? 'bg-sky-50 text-sky-700 border-sky-200'
              : isNationalDayTheme 
                ? 'bg-red-50 text-red-600 border-red-200' 
                : 'bg-indigo-50 text-indigo-600 border-indigo-200'
          }`}>
            <ArrowUpRight className="w-4 h-4 stroke-[3]" />
          </div>
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="metric-heading flex items-center gap-2 sm:gap-3">
            <div className={`p-2 sm:p-3.5 rounded-xl sm:rounded-2xl metric-icon shadow-md transition-transform duration-300 border-2 relative shrink-0 ${
              isChristmasTheme
                ? 'bg-gradient-to-br from-sky-500 via-cyan-500 to-blue-600 text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-sky-500/30 border-sky-300/80'
                : isNationalDayTheme
                  ? 'bg-gradient-to-br from-red-600 via-rose-600 to-amber-500 text-amber-300 group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-red-600/30 border-amber-300/60'
                  : 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-indigo-500/30 border-white/20'
            }`}>
              {isChristmasTheme && (
                <>
                  <BentoSantaHat />
                  <BentoIconSnowCrust />
                </>
              )}
              <Users className="h-4.5 w-4.5 sm:h-5.5 sm:w-5.5 stroke-[2.5]" />
              {isChristmasTheme && (
                <Snowflake className="w-2.5 h-2.5 text-cyan-200 absolute -bottom-1 -right-1 animate-pulse" />
              )}
            </div>
            <div className="flex flex-col min-w-0">
              <span className={`text-[10px] sm:text-xs font-black uppercase tracking-wider sm:tracking-widest font-mono truncate transition-colors ${
                isChristmasTheme
                  ? 'text-sky-800/90 group-hover:text-sky-900'
                  : isNationalDayTheme 
                    ? 'text-red-700/90 group-hover:text-red-800' 
                    : 'text-indigo-600/90 group-hover:text-indigo-700'
              }`}>
                {hasClients ? 'STUDENTS & CLIENTS' : 'ACTIVE STUDENTS'}
              </span>
              <span className="text-[11px] sm:text-[13px] font-bold text-slate-500 group-hover:text-slate-700 mt-0.5 truncate transition-colors">Danh sách & thông tin</span>
            </div>
            {isTetTheme && <span className="tet-illustration" aria-hidden="true" />}
          </div>
          <div className="mt-3 sm:mt-6 flex flex-col items-start gap-1.5 sm:gap-2">
            <span className={`text-[10px] sm:text-xs font-extrabold px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl border-2 metric-tag shadow-xs transition-colors duration-300 flex items-center gap-1 group-hover:scale-105 ${
              isChristmasTheme
                ? 'text-sky-800 bg-sky-50 group-hover:bg-sky-100/90 border-sky-200/80'
                : isNationalDayTheme
                  ? 'text-red-800 bg-red-50 group-hover:bg-red-100/90 border-red-200/80'
                  : 'text-indigo-700 bg-indigo-50 group-hover:bg-indigo-100/90 border-indigo-200/80'
            }`}>
              {isChristmasTheme && <Snowflake className="w-3.5 h-3.5 text-sky-600" />}
              {isNationalDayTheme && <SharpStar className="w-3 h-3 text-amber-500 fill-amber-400" />}
              {!isNationalDayTheme && !isChristmasTheme && <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>}
              <span>Đang hoạt động</span>
            </span>
            <div className="w-full flex justify-end">
              <span className={`metric-amount text-2xl sm:text-4xl font-display font-black text-slate-800 tracking-tight flex items-center transition-colors duration-300 ${
                isChristmasTheme 
                  ? 'group-hover:text-sky-700' 
                  : isNationalDayTheme 
                    ? 'group-hover:text-red-600' 
                    : 'group-hover:text-indigo-600'
              }`}>
                <NumberTicker value={students.filter(s => s.status !== 'inactive').length} />
              </span>
            </div>
          </div>
        </div>
        {/* Shimmer Glare overlay */}
        <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20 ${
          isTetTheme
            ? 'bg-gradient-to-r from-transparent via-[#ffe399]/35 to-transparent'
            : isChristmasTheme
              ? 'bg-gradient-to-r from-transparent via-sky-200/30 to-transparent'
              : isNationalDayTheme 
                ? 'bg-gradient-to-r from-transparent via-amber-200/30 to-transparent' 
                : 'bg-gradient-to-r from-transparent via-white/60 to-transparent'
        }`}></div>
      </motion.div>

      {/* Bento Box 2: Sessions This Week */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 24, scale: 0.97 }, 
          visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } 
        }}
        whileHover={{ y: isTetTheme ? -2 : -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
        whileTap={{ scale: 0.985 }}
        onClick={() => setActiveTab && setActiveTab('classes')}
        className={`metric-week col-span-1 md:col-span-2 bg-white overflow-hidden rounded-[20px] sm:rounded-[28px] cursor-pointer group relative p-3.5 sm:p-6 flex flex-col justify-between min-h-[125px] sm:min-h-[165px] transition-colors duration-300 ${cardBorderClass}`}
      >
        {/* Snow Cap effect on the top-left corner */}
        {isChristmasTheme && <SnowCapTopLeft />}
        {isTetTheme && <TetBentoDecor variant="mai-bird" />}

        <div className={`metric-glow absolute top-0 right-0 w-36 h-36 rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg ${
          isChristmasTheme
            ? 'bg-gradient-to-br from-cyan-200/40 via-sky-200/20 to-teal-100/10'
            : isNationalDayTheme 
              ? 'bg-gradient-to-br from-emerald-200/50 via-amber-200/20 to-emerald-100/10' 
              : 'bg-gradient-to-br from-teal-200/50 via-emerald-200/20 to-teal-100/10'
        }`}></div>

        {/* Christmas subtle corner decoration */}
        {isChristmasTheme && (
          <div className="absolute top-0 right-0 pointer-events-none z-10 flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
            <span className="text-xs px-2.5 py-0.5 bg-cyan-50 text-cyan-800 font-bold rounded-bl-xl border-l border-b border-cyan-200/80 shadow-2xs flex items-center gap-1">
              <Calendar className="w-2.5 h-2.5 text-cyan-600" />
              Tuần lễ
            </span>
          </div>
        )}

        <div className="metric-arrow absolute top-3.5 right-3.5 flex items-center gap-1 z-10">
          <div className={`p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-colors duration-300 scale-90 group-hover:scale-105 border-2 shadow-sm ${
            isChristmasTheme
              ? 'bg-cyan-50 text-cyan-700 border-cyan-200'
              : isNationalDayTheme 
                ? 'bg-emerald-50 text-emerald-600 border-emerald-200' 
                : 'bg-teal-50 text-teal-600 border-teal-200'
          }`}>
            <ArrowUpRight className="w-4 h-4 stroke-[3]" />
          </div>
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="metric-heading flex items-center gap-2 sm:gap-3">
            <div className={`p-2 sm:p-3.5 rounded-xl sm:rounded-2xl metric-icon shadow-md transition-transform duration-300 border-2 relative shrink-0 ${
              isChristmasTheme
                ? 'bg-gradient-to-br from-cyan-500 via-teal-500 to-sky-600 text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-cyan-500/30 border-cyan-300/60'
                : isNationalDayTheme
                  ? 'bg-gradient-to-br from-emerald-600 via-teal-600 to-amber-500 text-amber-300 group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-emerald-600/30 border-amber-300/60'
                  : 'bg-gradient-to-br from-teal-500 to-emerald-600 text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-teal-500/30 border-white/20'
            }`}>
              {isChristmasTheme && (
                <>
                  <BentoSantaHat />
                  <BentoIconSnowCrust />
                </>
              )}
              <Calendar className="h-4.5 w-4.5 sm:h-5.5 sm:w-5.5 stroke-[2.5]" />
              {isChristmasTheme && (
                <Trees className="w-2.5 h-2.5 text-emerald-200 absolute -bottom-1 -right-1" />
              )}
            </div>
            <div className="flex flex-col min-w-0">
              <span className={`text-[10px] sm:text-xs font-black uppercase tracking-wider sm:tracking-widest font-mono truncate transition-colors ${
                isChristmasTheme
                  ? 'text-cyan-800/90 group-hover:text-cyan-900'
                  : isNationalDayTheme 
                    ? 'text-emerald-700/90 group-hover:text-emerald-800' 
                    : 'text-teal-600/90 group-hover:text-teal-700'
              }`}>
                {hasClients ? 'SESSIONS THIS WEEK' : 'CLASSES THIS WEEK'}
              </span>
              <span className="text-[11px] sm:text-[13px] font-bold text-slate-500 group-hover:text-slate-700 mt-0.5 truncate transition-colors">Lịch học tuần này</span>
            </div>
            {isTetTheme && <span className="tet-illustration" aria-hidden="true" />}
          </div>
          <div className="mt-3 sm:mt-6 flex flex-col items-start gap-1.5 sm:gap-2">
            <span className={`text-[10px] sm:text-xs font-extrabold px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl border-2 metric-tag shadow-xs flex items-center gap-1.5 transition-colors duration-300 group-hover:scale-105 ${
              isChristmasTheme
                ? 'text-cyan-800 bg-cyan-50 group-hover:bg-cyan-100/90 border-cyan-200/80'
                : isNationalDayTheme
                  ? 'text-emerald-800 bg-emerald-50 group-hover:bg-emerald-100/90 border-emerald-200/80'
                  : 'text-teal-700 bg-teal-50 group-hover:bg-teal-100/90 border-teal-200/80'
            }`}>
              <span className={`w-2 h-2 rounded-full animate-ping ${isChristmasTheme ? 'bg-cyan-500' : isNationalDayTheme ? 'bg-emerald-500' : 'bg-teal-500'}`}></span>
              <span>Trong tuần</span>
            </span>
            <div className="w-full flex justify-end">
              <span className={`metric-amount text-2xl sm:text-4xl font-display font-black text-slate-800 tracking-tight transition-colors duration-300 ${
                isChristmasTheme 
                  ? 'group-hover:text-cyan-600' 
                  : isNationalDayTheme 
                    ? 'group-hover:text-emerald-600' 
                    : 'group-hover:text-teal-600'
              }`}>
                <NumberTicker value={classesThisWeek} />
              </span>
            </div>
          </div>
        </div>
        <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20 ${
          isTetTheme
            ? 'bg-gradient-to-r from-transparent via-[#ffe399]/35 to-transparent'
            : isChristmasTheme
            ? 'bg-gradient-to-r from-transparent via-cyan-200/30 to-transparent'
            : isNationalDayTheme 
              ? 'bg-gradient-to-r from-transparent via-amber-200/30 to-transparent' 
              : 'bg-gradient-to-r from-transparent via-white/60 to-transparent'
        }`}></div>
      </motion.div>

      {/* Bento Box 3: Pending Payments */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 24, scale: 0.97 }, 
          visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } 
        }}
        whileHover={{ y: isTetTheme ? -2 : -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
        whileTap={{ scale: 0.985 }}
        onClick={() => setActiveTab && setActiveTab('finances')}
        className={`metric-pending col-span-2 md:col-span-2 bg-white overflow-hidden rounded-[20px] sm:rounded-[28px] cursor-pointer group relative p-4 sm:p-6 flex flex-col justify-between min-h-[120px] sm:min-h-[165px] transition-colors duration-300 ${cardBorderClass}`}
      >
        {/* Snow Cap effect on the top-left corner */}
        {isChristmasTheme && <SnowCapTopLeft />}
        {isTetTheme && <TetBentoDecor variant="dao-lantern" />}

        <div className={`metric-glow absolute top-0 right-0 w-36 h-36 rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg ${
          isChristmasTheme
            ? 'bg-gradient-to-br from-amber-200/50 via-sky-100/30 to-orange-100/20'
            : isNationalDayTheme 
              ? 'bg-gradient-to-br from-amber-300/50 via-red-200/30 to-yellow-100/10' 
              : 'bg-gradient-to-br from-amber-200/50 via-orange-200/20 to-yellow-100/10'
        }`}></div>

        {/* Christmas subtle corner bell */}
        {isChristmasTheme && (
          <div className="absolute top-0 right-0 pointer-events-none z-10 flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
            <span className="text-xs px-2.5 py-0.5 bg-amber-50 text-amber-800 font-bold rounded-bl-xl border-l border-b border-amber-200/60 shadow-2xs flex items-center gap-1">
              <Bell className="w-2.5 h-2.5 text-amber-500" />
              Học phí
            </span>
          </div>
        )}

        <div className="metric-arrow absolute top-3.5 right-3.5 flex items-center gap-1 z-10">
          <div className={`p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-colors duration-300 scale-90 group-hover:scale-105 border-2 shadow-sm ${
            isChristmasTheme
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : isNationalDayTheme 
                ? 'bg-amber-50 text-amber-600 border-amber-200' 
                : 'bg-amber-50 text-amber-600 border-amber-200'
          }`}>
            <ArrowUpRight className="w-4 h-4 stroke-[3]" />
          </div>
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="metric-heading flex items-center gap-2.5 sm:gap-3">
            <div className={`p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl metric-icon shadow-md transition-transform duration-300 border-2 relative shrink-0 ${
              isChristmasTheme
                ? 'bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-amber-500/30 border-amber-200'
                : isNationalDayTheme
                  ? 'bg-gradient-to-br from-amber-500 via-yellow-500 to-red-600 text-slate-950 group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-amber-500/30 border-amber-200'
                  : 'bg-gradient-to-br from-amber-400 to-orange-500 text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-amber-500/30 border-white/20'
            }`}>
              {isChristmasTheme && (
                <>
                  <BentoSantaHat />
                  <BentoIconSnowCrust />
                </>
              )}
              <Banknote className="h-4.5 w-4.5 sm:h-5.5 sm:w-5.5 stroke-[2.5]" />
              {isChristmasTheme && (
                <Bell className="w-2.5 h-2.5 text-amber-100 absolute -bottom-1 -right-1 animate-bounce" style={{ animationDuration: '3s' }} />
              )}
            </div>
            <div className="flex flex-col">
              <span className={`text-xs font-black uppercase tracking-widest font-mono transition-colors ${
                isChristmasTheme
                  ? 'text-amber-800/90 group-hover:text-amber-900'
                  : isNationalDayTheme 
                    ? 'text-amber-700/90 group-hover:text-amber-800' 
                    : 'text-amber-600/90 group-hover:text-amber-700'
              }`}>
                PENDING PAYMENTS
              </span>
              <span className="text-[12px] sm:text-[13px] font-bold text-slate-500 group-hover:text-slate-700 mt-0.5 transition-colors">Học phí chờ duyệt</span>
            </div>
            {isTetTheme && <span className="tet-illustration" aria-hidden="true" />}
          </div>
          <div className="mt-3 sm:mt-6 flex flex-row sm:flex-col items-center sm:items-start justify-between gap-2">
            <span className={`text-xs font-extrabold px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl border-2 metric-tag shadow-xs transition-colors duration-300 flex items-center gap-1 group-hover:scale-105 ${
              isChristmasTheme
                ? 'text-amber-900 bg-amber-50 group-hover:bg-amber-100/90 border-amber-200/80'
                : isNationalDayTheme
                  ? 'text-amber-800 bg-amber-50 group-hover:bg-amber-100/90 border-amber-200/80'
                  : 'text-amber-700 bg-amber-50 group-hover:bg-amber-100/90 border-amber-200/80'
            }`}>
              {isChristmasTheme && <Bell className="w-3 h-3 text-amber-600" />}
              {isNationalDayTheme && <SharpStar className="w-3 h-3 text-amber-500 fill-amber-400" />}
              {!isNationalDayTheme && !isChristmasTheme && <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>}
              <span>Cần thu hồi</span>
            </span>
            <div className="sm:w-full flex justify-end">
              <span className={`metric-amount text-2xl sm:text-4xl lg:text-4xl font-mono font-black text-slate-800 tracking-tight truncate sm:max-w-[140px] lg:max-w-none transition-colors duration-300 ${
                isChristmasTheme
                  ? 'group-hover:text-amber-700'
                  : isNationalDayTheme 
                    ? 'group-hover:text-amber-600' 
                    : 'group-hover:text-amber-500'
              }`}>
                <NumberTicker value={choThanhToan} isCurrency />
              </span>
            </div>
          </div>
        </div>
        <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20 ${
          isTetTheme
            ? 'bg-gradient-to-r from-transparent via-[#ffe399]/35 to-transparent'
            : isChristmasTheme
            ? 'bg-gradient-to-r from-transparent via-amber-200/30 to-transparent'
            : isNationalDayTheme 
              ? 'bg-gradient-to-r from-transparent via-amber-200/30 to-transparent' 
              : 'bg-gradient-to-r from-transparent via-white/60 to-transparent'
        }`}></div>
      </motion.div>

      {/* Bento Box 4: Net Salary */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 24, scale: 0.97 }, 
          visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } 
        }}
        whileHover={{ y: isTetTheme ? -2 : -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
        whileTap={{ scale: 0.985 }}
        onClick={() => setActiveTab && setActiveTab('salary')}
        className={`metric-salary col-span-2 md:col-span-3 bg-white overflow-hidden rounded-[20px] sm:rounded-[28px] cursor-pointer group relative p-4 sm:p-6 flex flex-col justify-between min-h-[125px] sm:min-h-[175px] transition-colors duration-300 ${cardBorderClass}`}
      >
        {/* Snow Cap effect on the top-left corner */}
        {isChristmasTheme && <SnowCapTopLeft />}
        {isTetTheme && <TetBentoDecor variant="gold-garden" />}

        <div className={`metric-glow absolute top-0 right-0 w-44 h-44 rounded-full -mr-12 -mt-12 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg ${
          isChristmasTheme
            ? 'bg-gradient-to-br from-blue-200/40 via-sky-200/30 to-indigo-100/20'
            : isNationalDayTheme 
              ? 'bg-gradient-to-br from-rose-200/50 via-amber-200/30 to-indigo-100/10' 
              : 'bg-gradient-to-br from-sky-200/50 via-indigo-200/20 to-purple-100/10'
        }`}></div>

        {/* Christmas subtle corner tag */}
        {isChristmasTheme && (
          <div className="absolute top-0 right-0 pointer-events-none z-10 flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
            <span className="text-xs px-2.5 py-0.5 bg-blue-50 text-blue-800 font-bold rounded-bl-xl border-l border-b border-blue-200/80 shadow-2xs flex items-center gap-1">
              <Snowflake className="w-2.5 h-2.5 text-blue-500" />
              Tháng 12
            </span>
          </div>
        )}

        <div className="metric-arrow absolute top-3.5 right-3.5 flex items-center gap-1 z-10">
          <div className={`p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-colors duration-300 scale-90 group-hover:scale-105 border-2 shadow-sm ${
            isChristmasTheme
              ? 'bg-blue-50 text-blue-700 border-blue-200'
              : isNationalDayTheme 
                ? 'bg-indigo-50 text-indigo-600 border-indigo-200' 
                : 'bg-sky-50 text-sky-600 border-sky-200'
          }`}>
            <ArrowUpRight className="w-4 h-4 stroke-[3]" />
          </div>
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="metric-heading flex items-center gap-2.5 sm:gap-3">
            <div className={`p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl metric-icon shadow-md transition-transform duration-300 border-2 relative shrink-0 ${
              isChristmasTheme
                ? 'bg-gradient-to-br from-blue-600 via-indigo-600 to-sky-600 text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-blue-500/30 border-blue-300/60'
                : isNationalDayTheme
                  ? 'bg-gradient-to-br from-red-600 via-rose-600 to-amber-500 text-amber-300 group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-red-600/30 border-amber-300/60'
                  : 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-sky-500/30 border-white/20'
            }`}>
              {isChristmasTheme && (
                <>
                  <BentoSantaHat />
                  <BentoIconSnowCrust />
                </>
              )}
              <CreditCard className="h-4.5 w-4.5 sm:h-5.5 sm:w-5.5 stroke-[2.5]" />
              {isChristmasTheme && (
                <Gift className="w-2.5 h-2.5 text-sky-200 absolute -bottom-1 -right-1" />
              )}
            </div>
            <div className="flex flex-col">
              <span className={`text-xs font-black uppercase tracking-widest font-mono transition-colors ${
                isChristmasTheme
                  ? 'text-blue-800/90 group-hover:text-blue-900'
                  : isNationalDayTheme 
                    ? 'text-red-700/90 group-hover:text-red-800' 
                    : 'text-sky-600/90 group-hover:text-sky-700'
              }`}>
                NET SALARY
              </span>
              <span className="text-[12px] sm:text-[13px] font-bold text-slate-500 group-hover:text-slate-700 mt-0.5 transition-colors">Thu nhập cá nhân thực tế</span>
            </div>
            {isTetTheme && <span className="tet-illustration" aria-hidden="true" />}
          </div>
          <div className="mt-3 sm:mt-6 flex flex-row sm:flex-col items-center sm:items-start justify-between gap-2">
            <span className={`text-xs font-extrabold px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl border-2 metric-tag shadow-xs transition-colors duration-300 flex items-center gap-1 group-hover:scale-105 ${
              isChristmasTheme
                ? 'text-blue-800 bg-blue-50 group-hover:bg-blue-100/90 border-blue-200/80'
                : isNationalDayTheme
                  ? 'text-red-800 bg-red-50 group-hover:bg-red-100/90 border-red-200/80'
                  : 'text-sky-700 bg-sky-50 group-hover:bg-sky-100/90 border-sky-200/80'
            }`}>
              {isChristmasTheme && <Snowflake className="w-3 h-3 text-blue-500" />}
              {isNationalDayTheme && <SharpStar className="w-3 h-3 text-amber-500 fill-amber-400" />}
              {!isNationalDayTheme && !isChristmasTheme && <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse"></span>}
              <span>Tháng này</span>
            </span>
            <div className="sm:w-full flex justify-end">
              <span className={`metric-amount text-2xl sm:text-4xl lg:text-5xl font-mono font-black tracking-tight truncate sm:max-w-[200px] lg:max-w-none transition-colors duration-300 ${
                isChristmasTheme
                  ? 'text-slate-800 group-hover:text-blue-800'
                  : isNationalDayTheme 
                    ? 'text-red-700 group-hover:text-red-800' 
                    : 'text-slate-800 group-hover:text-sky-600'
              }`}>
                <NumberTicker value={selectedMonthNetSalary} isCurrency />
              </span>
            </div>
          </div>
        </div>
        <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20 ${
          isTetTheme
            ? 'bg-gradient-to-r from-transparent via-[#ffe399]/35 to-transparent'
            : isChristmasTheme
            ? 'bg-gradient-to-r from-transparent via-blue-200/30 to-transparent'
            : isNationalDayTheme 
              ? 'bg-gradient-to-r from-transparent via-amber-200/30 to-transparent' 
              : 'bg-gradient-to-r from-transparent via-white/60 to-transparent'
        }`}></div>
      </motion.div>

      {/* Bento Box 5: Target Progress */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 24, scale: 0.97 }, 
          visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } 
        }}
        whileHover={{ y: isTetTheme ? -2 : -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
        whileTap={{ scale: 0.985 }}
        className={`metric-goal col-span-2 md:col-span-3 bg-white overflow-hidden rounded-[20px] sm:rounded-[28px] relative group p-4 sm:p-6 flex flex-col justify-between min-h-[135px] sm:min-h-[175px] transition-colors duration-300 ${cardBorderClass}`}
      >
        {/* Snow Cap effect on the top-left corner */}
        {isChristmasTheme && <SnowCapTopLeft />}
        {isTetTheme && <TetBentoDecor variant="spring-meadow" />}

        <div className={`metric-glow absolute top-0 right-0 w-44 h-44 rounded-full -mr-12 -mt-12 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg ${
          isChristmasTheme
            ? 'bg-gradient-to-br from-sky-200/40 via-blue-200/30 to-cyan-100/20'
            : isNationalDayTheme 
              ? 'bg-gradient-to-br from-amber-300/40 via-red-200/30 to-rose-100/10' 
              : 'bg-gradient-to-br from-purple-200/40 via-indigo-200/30 to-pink-100/10'
        }`}></div>

        {/* Christmas subtle corner decoration */}
        {isChristmasTheme && (
          <div className="absolute top-0 right-0 pointer-events-none z-10 flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
            <span className="text-xs px-2.5 py-0.5 bg-sky-50 text-sky-800 font-bold rounded-bl-xl border-l border-b border-sky-200/80 shadow-2xs flex items-center gap-1">
              <Gift className="w-2.5 h-2.5 text-sky-600" />
              Mục tiêu
            </span>
          </div>
        )}

        <div className="relative z-10 flex flex-col h-full justify-between">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              {isTetTheme && <span className="tet-illustration" aria-hidden="true" />}
              <div className={`p-3.5 rounded-2xl metric-icon shadow-md transition-transform duration-300 border-2 relative ${
                isChristmasTheme
                  ? 'bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-600 text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-sky-500/30 border-sky-300/60'
                  : isNationalDayTheme
                    ? 'bg-gradient-to-br from-amber-500 via-red-600 to-rose-700 text-amber-200 group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-amber-500/30 border-amber-300/60'
                    : 'bg-gradient-to-br from-purple-500 to-indigo-600 text-white group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-purple-500/30 border-white/20'
              }`}>
                {isChristmasTheme && (
                  <>
                    <BentoSantaHat />
                    <BentoIconSnowCrust />
                  </>
                )}
                <Target className="h-5.5 w-5.5 stroke-[2.5]" />
                {isChristmasTheme && (
                  <Snowflake className="w-2.5 h-2.5 text-sky-200 absolute -bottom-1 -right-1 animate-spin" style={{ animationDuration: '8s' }} />
                )}
              </div>
              <div className="flex flex-col">
                <span className={`text-xs font-black uppercase tracking-widest font-mono transition-colors ${
                  isChristmasTheme
                    ? 'text-sky-800/90 group-hover:text-sky-900'
                    : isNationalDayTheme 
                      ? 'text-red-700/90 group-hover:text-red-800' 
                      : 'text-purple-600/90 group-hover:text-purple-700'
                }`}>
                  MY TARGET
                </span>
                <span className="text-[13px] font-bold text-slate-500 group-hover:text-slate-700 mt-0.5 transition-colors">
                  Mục tiêu tài chính tháng
                </span>
              </div>
            </div>
            <div className={`text-[12px] font-mono font-black px-3 py-2 rounded-xl border-2 metric-tag shadow-xs transition-colors duration-300 flex items-center gap-1 group-hover:scale-105 ${
              isChristmasTheme
                ? 'text-sky-900 bg-sky-50 group-hover:bg-sky-100/90 border-sky-200/80'
                : isNationalDayTheme 
                  ? 'text-red-800 bg-red-50 group-hover:bg-red-100/90 border-red-200/80' 
                  : 'text-purple-700 bg-purple-50 group-hover:bg-purple-100/90 border-purple-200/80'
            }`}>
              {isChristmasTheme && <Gift className="w-3.5 h-3.5 text-sky-600" />}
              {isNationalDayTheme && <SharpStar className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />}
              <span>Target: {formatVND(defaultMonthlyTarget)}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-5 mt-4">
            <div className={`shrink-0 transition-colors duration-300 ease-out group-hover:scale-110 ${
              isTetTheme
                ? 'group-hover:drop-shadow-[0_0_12px_rgba(20,101,84,0.28)]'
                : isChristmasTheme 
                  ? 'group-hover:drop-shadow-[0_0_12px_rgba(14,165,233,0.35)]'
                  : isNationalDayTheme 
                    ? 'group-hover:drop-shadow-[0_0_12px_rgba(220,38,38,0.35)]' 
                    : 'group-hover:drop-shadow-[0_0_12px_rgba(168,85,247,0.35)]'
            }`}>
              <ProgressRadial 
                progress={targetProgressPercent} 
                size={54} 
                strokeWidth={6} 
                color={isTetTheme ? "stroke-[#146554]" : isChristmasTheme ? "stroke-sky-500" : isNationalDayTheme ? "stroke-red-600" : "stroke-purple-500"}
                backgroundColor={isTetTheme ? "stroke-[#f3dfb8]" : isChristmasTheme ? "stroke-sky-100" : isNationalDayTheme ? "stroke-amber-100" : "stroke-slate-100"}
              >
                <span className={`text-xs font-black font-display ${isTetTheme ? 'text-[#8c1d13]' : isChristmasTheme ? 'text-sky-800' : isNationalDayTheme ? 'text-red-700' : 'text-slate-700'}`}>{targetProgressPercent}%</span>
              </ProgressRadial>
            </div>
            <div className="flex-1 min-w-0">
              <dt className={`text-[11px] font-black uppercase tracking-wider mb-0.5 font-mono transition-colors flex items-center gap-1 ${
                isTetTheme
                  ? 'text-[#97500e]'
                  : isChristmasTheme
                    ? 'text-slate-400 group-hover:text-sky-700/80'
                    : isNationalDayTheme 
                      ? 'text-slate-400 group-hover:text-red-600/80' 
                      : 'text-slate-400 group-hover:text-purple-500/80'
              }`}>
                {isChristmasTheme && <Snowflake className="w-3 h-3 text-sky-500" />}
                {isNationalDayTheme && <SharpStar className="w-3 h-3 text-amber-500 fill-amber-400" />}
                <span>DOANH THU HIỆN TẠI</span>
              </dt>
              <dd className={`metric-amount text-2xl sm:text-3xl lg:text-4xl font-mono font-black tracking-tight truncate transition-colors duration-300 ${
                isTetTheme
                  ? 'text-[#146554]'
                  : isChristmasTheme
                    ? 'text-slate-800 group-hover:text-sky-700'
                    : isNationalDayTheme 
                      ? 'text-slate-800 group-hover:text-red-600' 
                      : 'text-slate-800 group-hover:text-purple-600'
              }`}>
                {soTienThanhToan > 0 ? (
                  <NumberTicker value={soTienThanhToan + selectedMonthNetSalary} isCurrency />
                ) : (
                  <div className="flex flex-col">
                    <span className={`text-2xl sm:text-3xl lg:text-4xl font-mono font-black ${isTetTheme ? 'text-[#a58669]' : 'text-slate-400'}`}>0 ₫</span>
                    <span className="text-[10.5px] font-sans font-bold text-amber-700 mt-0.5">
                      Chưa xác nhận thanh toán
                    </span>
                  </div>
                )}
              </dd>
            </div>
          </div>
        </div>
        <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20 ${
          isTetTheme
            ? 'bg-gradient-to-r from-transparent via-[#ffe399]/35 to-transparent'
            : isChristmasTheme
              ? 'bg-gradient-to-r from-transparent via-sky-200/30 to-transparent'
              : isNationalDayTheme 
                ? 'bg-gradient-to-r from-transparent via-amber-200/30 to-transparent' 
                : 'bg-gradient-to-r from-transparent via-white/60 to-transparent'
        }`}></div>
      </motion.div>

      {/* Bento Box 6: Real-time Homework & Grading Synchronization */}
      <motion.div 
        variants={{ 
          hidden: { opacity: 0, y: 24, scale: 0.97 }, 
          visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } 
        }}
        whileHover={{ y: isTetTheme ? -2 : -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
        whileTap={{ scale: 0.985 }}
        onClick={() => setActiveTab && setActiveTab('homework')}
        className={`metric-homework col-span-2 md:col-span-6 bg-white overflow-hidden rounded-[20px] sm:rounded-[28px] relative group p-4 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5 sm:gap-4 transition-colors duration-300 cursor-pointer ${cardBorderClass}`}
      >
        {isChristmasTheme && <SnowCapTopLeft />}
        {isTetTheme && <TetBentoDecor variant="blossom-flock" />}

        <div className={`metric-glow absolute top-0 right-0 w-64 h-64 rounded-full -mr-16 -mt-16 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-2xl ${
          isChristmasTheme
            ? 'bg-gradient-to-br from-cyan-200/30 via-sky-200/20 to-transparent'
            : isNationalDayTheme 
              ? 'bg-gradient-to-br from-amber-300/30 via-red-200/20 to-transparent' 
              : 'bg-gradient-to-br from-teal-200/30 via-indigo-200/20 to-transparent'
        }`}></div>

        <div className="relative z-10 flex items-center gap-4">
          {isTetTheme && <span className="tet-illustration" aria-hidden="true" />}
          <div className={`p-4 rounded-2xl metric-icon shadow-md transition-transform duration-300 border-2 relative shrink-0 ${
            isChristmasTheme
              ? 'bg-gradient-to-br from-teal-500 to-sky-600 text-white group-hover:rotate-6 group-hover:scale-110 border-sky-300/60'
              : isNationalDayTheme
                ? 'bg-gradient-to-br from-amber-500 to-red-600 text-amber-100 group-hover:rotate-6 group-hover:scale-110 border-amber-300/60'
                : 'bg-gradient-to-br from-teal-500 to-indigo-600 text-white group-hover:rotate-6 group-hover:scale-110 border-white/20'
          }`}>
            <BookOpen className="h-6 w-6 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-black uppercase tracking-widest font-mono transition-colors ${
                isTetTheme ? 'text-[#993622]' : isChristmasTheme ? 'text-teal-700' : isNationalDayTheme ? 'text-red-700' : 'text-teal-600'
              }`}>
                HOMEWORK SYNC & GRADING
              </span>
              <span className={`w-1.5 h-1.5 rounded-full ${isTetTheme ? 'bg-[#146554]' : 'bg-emerald-500 animate-pulse'}`} title="Đồng bộ thời gian thực" />
            </div>
            <h4 className={`text-base sm:text-lg font-black tracking-tight mt-0.5 transition-colors ${
              isTetTheme ? 'text-[#6e2418] group-hover:text-[#aa291c]' : 'text-slate-800 group-hover:text-teal-700'
            }`}>
              Bài Tập Về Nhà & Chấm Điểm
            </h4>
            <p className={`text-xs font-medium mt-0.5 ${isTetTheme ? 'text-[#7c5b44]' : 'text-slate-500'}`}>
              Tự động cập nhật bài tập nộp và trắc nghiệm từ học sinh theo thời gian thực (0% độ trễ)
            </p>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-3 self-stretch sm:self-auto justify-between sm:justify-end flex-wrap">
          <div className="flex items-center gap-2">
            {pendingHomeworkReviewCount > 0 ? (
              <span className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-black border shadow-xs ${
                isTetTheme
                  ? 'bg-[#ffe4d8] text-[#9b2116] border-[#f6b79f]'
                  : 'bg-rose-50 text-rose-700 border-rose-200 animate-bounce'
              }`}>
                <span className={`w-2 h-2 rounded-full ${isTetTheme ? 'bg-[#aa291c]' : 'bg-rose-500 animate-ping'}`} />
                <span>{pendingHomeworkReviewCount} bài nộp chờ chấm</span>
              </span>
            ) : (
              <span className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border shadow-xs ${
                isTetTheme
                  ? 'bg-[#e1f4e7] text-[#146554] border-[#b6dec9]'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}>
                <CheckCircle2 className={`w-3.5 h-3.5 ${isTetTheme ? 'text-[#146554]' : 'text-emerald-600'}`} />
                <span>Đã chấm xong tất cả</span>
              </span>
            )}
            <span className={`text-xs font-mono font-bold px-3 py-1.5 rounded-xl border ${
              isTetTheme
                ? 'bg-[#fff3d6] text-[#8e4511] border-[#efc887]'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}>
              {totalHomeworkAssigned} bài đã giao
            </span>
          </div>

          <button
            type="button"
            className={`px-4 py-2 text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border shadow-xs ${
              isTetTheme
                ? 'bg-gradient-to-r from-[#aa291c] to-[#c32b19] hover:from-[#8d1f14] hover:to-[#a52214] text-[#fff6d6] border-[#831910]'
                : isChristmasTheme
                  ? 'bg-sky-500 hover:bg-sky-600 text-white border-sky-600'
                  : isNationalDayTheme
                    ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-600'
                    : 'bg-teal-600 hover:bg-teal-700 text-white border-teal-700'
            }`}
          >
            <span>Quản lý bài tập</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20 ${
          isTetTheme
            ? 'bg-gradient-to-r from-transparent via-[#ffe399]/35 to-transparent'
            : 'bg-gradient-to-r from-transparent via-white/40 to-transparent'
        }`}></div>
      </motion.div>
    </motion.div>
  );
}

export default React.memo(BentoCards);
