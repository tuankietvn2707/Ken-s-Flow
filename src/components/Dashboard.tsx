import React, { useState, useEffect, useRef } from 'react';
import { Student, ClassSession, formatVND, parseDateSafe } from '../types';
import { Users, Calendar, Plus, UserPlus, CalendarPlus, CreditCard, ArrowUpRight, Banknote, TrendingUp, ChevronDown, Target } from 'lucide-react';
import { motion } from 'motion/react';
import { Input } from './ui/Input';
import { SalarySlip } from '../types';
import { NumberTicker } from './ui/NumberTicker';
import { ProgressRadial } from './ui/ProgressRadial';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import GoogleCalendarSync from './GoogleCalendarSync';

const DongSign = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M15 4v12" />
    <circle cx="11" cy="12" r="4" />
    <path d="M11 8h8" />
    <path d="M7 20h12" />
  </svg>
);

const weeklyScheduleData = [
  { name: 'Mon', sessions: 1, hours: 2 },
  { name: 'Tue', sessions: 2, hours: 3 },
  { name: 'Wed', sessions: 1, hours: 1.5 },
  { name: 'Thu', sessions: 3, hours: 4.5 },
  { name: 'Fri', sessions: 0, hours: 0 },
  { name: 'Sat', sessions: 4, hours: 6 },
  { name: 'Sun', sessions: 2, hours: 3 },
];

const formatYAxisCurrency = (value: number) => {
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(0)}M`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(0)}K`;
  }
  return value.toString();
};

const CustomBarTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const dayName = label;
    return (
      <div className="bg-white/90  p-4 border border-white/60 shadow-[0_8px_32px_rgba(14,165,233,0.15)] rounded-2xl min-w-[160px]">
        <p className="font-bold text-slate-800 mb-2 text-sm tracking-tight">{dayName}</p>
        <div className="space-y-1.5">
          <p className="text-sm flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.5)]"></span>
            <span className="font-semibold text-sky-700">{payload[0].value} sessions</span>
          </p>
          {payload[1] && (
            <p className="text-sm flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-400 shadow-[0_0_6px_rgba(129,140,248,0.5)]"></span>
              <span className="font-medium text-slate-600">{payload[1].value} hours</span>
            </p>
          )}
        </div>
      </div>
    );
  }
  return null;
};

const CustomAreaTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const actual = payload.find((p: any) => p.dataKey === 'actual')?.value || 0;
    const potential = payload.find((p: any) => p.dataKey === 'potential')?.value || 0;
    const remaining = potential - actual;

    return (
      <div className="bg-white/90  p-5 border border-white/60 shadow-[0_12px_40px_rgba(14,165,233,0.18)] rounded-2xl min-w-[220px]">
        <p className="font-extrabold text-slate-800 mb-4 tracking-tight">{label}</p>
        <div className="space-y-3">
          <div className="flex justify-between items-center gap-6">
            <span className="flex items-center gap-2 text-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.5)]"></span>
              <span className="text-slate-600 font-medium">Expected</span>
            </span>
            <span className="font-bold text-slate-800 tabular-nums">{formatVND(potential)}</span>
          </div>
          <div className="flex justify-between items-center gap-6">
            <span className="flex items-center gap-2 text-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]"></span>
              <span className="text-emerald-700 font-medium">Paid</span>
            </span>
            <span className="font-bold text-emerald-600 tabular-nums">{formatVND(actual)}</span>
          </div>
          <div className="flex justify-between items-center gap-6 pt-3 border-t border-slate-100/60">
            <span className="flex items-center gap-2 text-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]"></span>
              <span className="text-amber-700 font-medium">Pending</span>
            </span>
            <span className="font-bold text-amber-600 tabular-nums">{formatVND(remaining)}</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

interface DashboardProps {
  students: Student[];
  classes: ClassSession[];
  salarySlips?: SalarySlip[];
  setActiveTab?: (tab: string) => void;
  displayName?: string;
  addClass?: (cls: ClassSession) => Promise<void>;
  updateStudent?: (student: Student, quiet?: boolean) => Promise<void>;
}

export default function Dashboard({ students, classes, salarySlips = [], setActiveTab, displayName, addClass, updateStudent }: DashboardProps) {
  const hasClients = students.some(s => s.role === 'client');
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`;
  });
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  
  const [pickerYear, setPickerYear] = useState(() => parseInt(selectedMonth.split('-')[0]));

  useEffect(() => {
    if (isMonthPickerOpen) {
      setPickerYear(parseInt(selectedMonth.split('-')[0]));
    }
  }, [isMonthPickerOpen, selectedMonth]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setIsMonthPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Calculate financial data dynamically based on selected month
  let tongTienCoTheThu = 0;
  let soTienThanhToan = 0;
  let choThanhToan = 0;

  // Calculate potential revenue based on fee * feeCycle for ALL active students (Global)
  students.filter(s => s.status !== 'inactive').forEach(student => {
    const feeCycle = student.feeCycle || 8;
    tongTienCoTheThu += (student.fee || 0) * feeCycle;
  });

  const filteredClasses = classes.filter(c => {
    if (c.isSupplementary) return false;
    const classDate = parseDateSafe(c.date);
    if (isNaN(classDate.getTime())) return false;
    const classMonth = `${classDate.getFullYear()}-${(classDate.getMonth() + 1).toString().padStart(2, '0')}`;
    return classMonth === selectedMonth;
  });

  filteredClasses.forEach(c => {
    const student = students.find(s => s.id === c.studentId);
    const feePerSession = student?.fee || 0;
    const amount = feePerSession * Number(c.duration);
    if (c.isPaid) {
      soTienThanhToan += amount;
    } else {
      choThanhToan += amount;
    }
  });

  const soTienCoTheThuConLai = tongTienCoTheThu - soTienThanhToan - choThanhToan;

  const donutData = [
    { name: 'Paid Amount', value: soTienThanhToan > 0 ? soTienThanhToan : 0, fill: '#10b981' }, // Emerald 500
    { name: 'Pending Payment', value: choThanhToan > 0 ? choThanhToan : 0, fill: '#f59e0b' }, // Amber 500
    { name: 'Remaining Collectible', value: soTienCoTheThuConLai > 0 ? soTienCoTheThuConLai : 0, fill: '#38bdf8' } // Sky 400
  ];

  // Calculate classes this week
  const now = new Date();
  const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - dayOfWeek + 1);
  startOfWeek.setHours(0, 0, 0, 0);
  
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(endOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);

  const classesThisWeek = classes.filter(c => {
    if (c.isSupplementary) return false;
    const classDate = parseDateSafe(c.date);
    if (isNaN(classDate.getTime())) return false;
    return classDate >= startOfWeek && classDate <= endOfWeek;
  }).length;

  // Calculate revenue trend dynamically
  const revenueTrendMap = new Map<string, { name: string, actual: number, potential: number, sortKey: string }>();
  
  classes.forEach(c => {
    const classDate = parseDateSafe(c.date);
    if (isNaN(classDate.getTime())) return;
    
    const month = classDate.getMonth() + 1;
    const year = classDate.getFullYear();
    const monthYear = `T${month}/${year.toString().slice(-2)}`;
    const sortKey = `${year}-${month.toString().padStart(2, '0')}`;
    
    const student = students.find(s => s.id === c.studentId);
    const feePerSession = student?.fee || 0;
    const amount = feePerSession * Number(c.duration);
    
    if (!revenueTrendMap.has(monthYear)) {
      revenueTrendMap.set(monthYear, { name: monthYear, actual: 0, potential: 0, sortKey });
    }
    
    const data = revenueTrendMap.get(monthYear)!;
    data.potential += amount;
    if (c.isPaid) {
      data.actual += amount;
    }
  });

  const dynamicRevenueTrendData = Array.from(revenueTrendMap.values())
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
    .map(({ name, actual, potential }) => ({ 
      name, 
      actual, 
      potential,
      remaining: potential - actual
    }));

  // Salary calculations for selected month
  const selectedMonthSlips = salarySlips.filter(s => s.month === selectedMonth);
  const selectedMonthNetSalary = selectedMonthSlips.reduce((sum, slip) => {
    const gross = slip.baseSalary + slip.bonus + (slip.allowances?.reduce((s, a) => s + a.amount, 0) || 0);
    const deduct = slip.bhxh + slip.bhyt + slip.bhtn + slip.incomeTax + (slip.otherDeductions?.reduce((s, a) => s + a.amount, 0) || 0);
    return sum + (gross - deduct);
  }, 0);

  const totalMonthlyIncome = selectedMonthNetSalary + soTienThanhToan;
  
  // Dashboard Target
  const defaultMonthlyTarget = Math.max(15000000, Math.ceil(totalMonthlyIncome / 5000000) * 5000000);
  const targetProgressPercent = Math.min(100, Math.round((totalMonthlyIncome / defaultMonthlyTarget) * 100));

  const getGreeting = () => {
    const hour = new Date().getHours();
    const name = displayName || 'there';
    if (hour < 12) return `Good morning, ${name}!`;
    if (hour < 18) return `Good afternoon, ${name}!`;
    return `Good evening, ${name}!`;
  };

  return (
    <div className="space-y-8 pb-10 relative">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-b from-indigo-100/40 to-transparent  rounded-full pointer-events-none -z-10"></div>
      
      <div className="flex flex-col md:flex-row justify-between md:items-end items-start gap-4 mb-2">
        <div className="flex flex-col gap-1 items-start">
          <motion.h1 
            initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.8, ease: [0.32, 0.72, 0, 1] }}
            className="text-3xl sm:text-4xl font-extrabold tracking-tight drop-shadow-sm pb-1 animate-rainbow-text"
          >
            {getGreeting()}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3, duration: 0.8 }}
            className="text-slate-500 font-medium text-lg"
          >
            Financial overview and activity for Month {selectedMonth.split('-')[1]}
          </motion.p>
        </div>
        
        <div className="relative shrink-0 z-50" ref={pickerRef}>
          <motion.button
            initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4, duration: 0.8, ease: [0.32, 0.72, 0, 1] }}
            type="button"
            onClick={() => setIsMonthPickerOpen(!isMonthPickerOpen)}
            className={`flex items-center gap-3 border transition-all duration-300 rounded-2xl px-5 py-3.5 shadow-sm hover:shadow-md ${isMonthPickerOpen ? 'bg-indigo-600 border-indigo-600 text-white shadow-indigo-500/20' : 'bg-white border-slate-200 hover:border-indigo-200 text-slate-700'}`}
          >
            <div className={`p-1.5 rounded-lg ${isMonthPickerOpen ? 'bg-white/20' : 'bg-indigo-50'}`}>
              <Calendar className={`w-5 h-5 ${isMonthPickerOpen ? 'text-white' : 'text-indigo-600'}`} />
            </div>
            <div className="flex flex-col text-left">
               <span className={`text-[10px] font-bold uppercase tracking-wider ${isMonthPickerOpen ? 'text-indigo-200' : 'text-slate-400'}`}>Filter by</span>
               <span className="font-bold text-sm leading-none shrink-0 mt-0.5">Month {selectedMonth.split('-')[1]}, {selectedMonth.split('-')[0]}</span>
            </div>
            <ChevronDown className={`w-5 h-5 ml-2 transition-transform duration-300 ${isMonthPickerOpen ? 'rotate-180 text-white/70' : 'text-slate-400'}`} />
          </motion.button>
          {isMonthPickerOpen && (
            <div className="absolute right-0 top-[calc(100%+0.5rem)] w-[300px] bg-white/95  rounded-3xl shadow-[0_24px_80px_-12px_rgba(0,0,0,0.2)] border border-slate-100/80 p-5 origin-top-right animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between mb-5 bg-slate-50 rounded-2xl p-2 border border-slate-100">
                <button onClick={() => setPickerYear(y => y - 1)} className="p-2 hover:bg-white rounded-xl text-slate-500 transition-all hover:shadow-sm">
                   <ChevronDown className="w-5 h-5 rotate-90" />
                </button>
                <span className="font-extrabold text-slate-800 tracking-tight text-xl">{pickerYear}</span>
                <button onClick={() => setPickerYear(y => y + 1)} className="p-2 hover:bg-white rounded-xl text-slate-500 transition-all hover:shadow-sm">
                   <ChevronDown className="w-5 h-5 -rotate-90" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                 {monthNames.map((name, idx) => {
                    const monthStr = (idx + 1).toString().padStart(2, '0');
                    const value = `${pickerYear}-${monthStr}`;
                    const isSelected = selectedMonth === value;
                    return (
                      <button
                         key={monthStr}
                         onClick={() => {
                            setSelectedMonth(value);
                            setIsMonthPickerOpen(false);
                         }}
                         className={`py-3 text-sm font-bold rounded-2xl transition-all ${isSelected ? 'bg-gradient-to-br from-indigo-500 to-indigo-600 text-white shadow-lg shadow-indigo-500/30 ring-2 ring-indigo-500 ring-offset-2 ring-offset-white' : 'text-slate-600 bg-white hover:bg-indigo-50 hover:text-indigo-700 border border-slate-100 hover:border-indigo-200'}`}
                      >
                         {monthNames[idx]}
                      </button>
                    )
                 })}
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 flex justify-center">
                 <button 
                    onClick={() => {
                       const now = new Date();
                       setSelectedMonth(`${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`);
                       setIsMonthPickerOpen(false);
                    }}
                    className="flex items-center gap-2 text-sm font-bold text-indigo-600 bg-indigo-50 px-6 py-2.5 rounded-full hover:bg-indigo-100 hover:text-indigo-700 transition-colors"
                 >
                    Current Month Data
                 </button>
              </div>
            </div>
          )}
        </div>
      </div>
      
      <motion.div 
        initial="hidden" animate="visible"
        variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.1 } } }}
        className="grid grid-cols-1 md:grid-cols-6 gap-6"
      >
        {/* Bento Box 1: Active Students */}
        <motion.div 
          variants={{ hidden: { opacity: 0, y: 24, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } }}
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
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{hasClients ? 'Students & Clients' : 'Active Students'}</span>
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
          variants={{ hidden: { opacity: 0, y: 24, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } }}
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
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{hasClients ? 'Sessions This Week' : 'Classes This Week'}</span>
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
          variants={{ hidden: { opacity: 0, y: 24, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } }}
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
          variants={{ hidden: { opacity: 0, y: 24, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } }}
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
          variants={{ hidden: { opacity: 0, y: 24, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } }}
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

      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.8, ease: [0.32, 0.72, 0, 1] }}
        className="grid grid-cols-1 lg:grid-cols-2 gap-8"
      >
        {/* Revenue Trend Chart (50%) */}
        <div className="bg-white/90  border border-white/60 shadow-sm rounded-[24px] lg:col-span-1 flex flex-col hover:-translate-y-1 hover:shadow-lg transition-all duration-300 relative overflow-hidden">
          <div className="bg-noise rounded-[24px]"></div>
          <div className="p-8 flex flex-col h-full min-h-[500px] relative z-10">
            <h3 className="text-xl font-bold text-slate-800 tracking-tight mb-8">Revenue Trend</h3>
            <div className="flex-1 w-full min-h-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                <BarChart data={dynamicRevenueTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorPotential" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#7dd3fc" stopOpacity={0.95}/>
                      <stop offset="100%" stopColor="#bae6fd" stopOpacity={0.4}/>
                    </linearGradient>
                    <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#34d399" stopOpacity={0.95}/>
                      <stop offset="100%" stopColor="#6ee7b7" stopOpacity={0.4}/>
                    </linearGradient>
                    <linearGradient id="colorRemaining" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#fbbf24" stopOpacity={0.95}/>
                      <stop offset="100%" stopColor="#fde68a" stopOpacity={0.4}/>
                    </linearGradient>
                    <filter id="barGlow">
                      <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                      <feMerge>
                        <feMergeNode in="coloredBlur"/>
                        <feMergeNode in="SourceGraphic"/>
                      </feMerge>
                    </filter>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.4} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 13, fontWeight: 500 }} dy={15} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 13, fontWeight: 500 }} tickFormatter={formatYAxisCurrency} dx={-10} />
                  <RechartsTooltip content={<CustomAreaTooltip />} cursor={{ fill: '#f0f9ff', opacity: 0.5, radius: 8 }} />
                  <Legend verticalAlign="top" height={40} iconType="circle" wrapperStyle={{ paddingBottom: '24px', fontSize: '13px', fontWeight: 600, color: '#475569' }} />
                  <Bar dataKey="potential" name="Expected Revenue" fill="url(#colorPotential)" radius={[8, 8, 0, 0]} maxBarSize={42} isAnimationActive={true} animationDuration={800} animationEasing="ease-out" filter="url(#barGlow)" />
                  <Bar dataKey="actual" name="Paid" fill="url(#colorActual)" radius={[8, 8, 0, 0]} maxBarSize={42} isAnimationActive={true} animationDuration={1000} animationEasing="ease-out" filter="url(#barGlow)" />
                  <Bar dataKey="remaining" name="Pending" fill="url(#colorRemaining)" radius={[8, 8, 0, 0]} maxBarSize={42} isAnimationActive={true} animationDuration={1200} animationEasing="ease-out" filter="url(#barGlow)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Tuition Recovery Donut Chart (50%) */}
        <div className="bg-white/90  border border-white/60 shadow-sm rounded-[24px] lg:col-span-1 flex flex-col hover:-translate-y-1 hover:shadow-lg transition-all duration-300 relative overflow-hidden">
          <div className="bg-noise rounded-[24px]"></div>
          <div className="p-8 flex-1 min-h-[500px] flex flex-col relative z-10">
            <div className="flex justify-between items-center mb-8 gap-4">
              <h3 className="text-xl font-bold text-slate-800 tracking-tight">{hasClients ? 'Revenue Recovery' : 'Tuition Recovery'}</h3>
              <div className="bg-sky-50 text-sky-700 text-xs font-bold px-3 py-1.5 rounded-lg border border-sky-100">
                 Month {selectedMonth.split('-')[1]}, {selectedMonth.split('-')[0]}
              </div>
            </div>
            
            <div className="flex-1 relative flex justify-center items-center py-6 min-h-[260px]">
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }} // smooth spring-like
                whileHover={{ scale: 1.02 }}
                className="w-[220px] h-[220px] relative cursor-pointer"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      cx="50%"
                      cy="50%"
                      innerRadius="72%"
                      outerRadius="100%"
                      paddingAngle={4}
                      dataKey="value"
                      stroke="none"
                      cornerRadius={6}
                      className="drop-shadow-sm"
                      isAnimationActive={true}
                      animationBegin={200}
                      animationDuration={900}
                      animationEasing="ease-out"
                    >
                      {donutData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <RechartsTooltip 
                      formatter={(value: number) => formatVND(value)}
                      contentStyle={{ borderRadius: '20px', border: '1px solid rgba(255,255,255,0.6)', backgroundColor: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(10px)', boxShadow: '0 12px 40px rgba(14,165,233,0.15)', padding: '12px 16px', fontWeight: 600 }}
                      itemStyle={{ color: '#0c4a6e' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-5xl leading-none font-extrabold text-slate-800 tracking-tighter drop-shadow-sm">{(tongTienCoTheThu > 0 ? (soTienThanhToan / tongTienCoTheThu) * 100 : 0).toFixed(0)}%</span>
                  <span className="text-[0.65rem] font-bold text-slate-500 uppercase tracking-[0.25em] mt-3 opacity-60">Completed</span>
                </div>
              </motion.div>
            </div>
            
            <div className="mt-8 bg-white/80 backdrop-blur-xl  rounded-[24px] p-6 ring-1 ring-white/60 shadow-sm border border-slate-100/50">
              <div className="flex justify-between items-center pb-5 border-b border-slate-100/60 mb-5">
                <span className="text-[0.8rem] font-bold text-slate-600 uppercase tracking-widest">Expected Revenue</span>
                <span className="font-extrabold text-xl text-slate-800 tracking-tight">{formatVND(tongTienCoTheThu)}</span>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between group/item">
                  <div className="flex items-center gap-3 w-1/2">
                    <div className="w-3 h-3 rounded-full bg-[#10b981] shadow-[0_0_8px_rgba(16,185,129,0.4)]"></div>
                    <span className="text-sm font-semibold text-slate-700 truncate">Paid</span>
                  </div>
                  <span className="font-bold text-slate-800 text-right w-1/2">{formatVND(soTienThanhToan)}</span>
                </div>
                <div className="flex items-center justify-between group/item">
                  <div className="flex items-center gap-3 w-1/2">
                    <div className="w-3 h-3 rounded-full bg-[#f59e0b] shadow-[0_0_8px_rgba(245,158,11,0.4)]"></div>
                    <span className="text-sm font-semibold text-slate-700 truncate">Pending</span>
                  </div>
                  <span className="font-bold text-slate-800 text-right w-1/2">{formatVND(choThanhToan)}</span>
                </div>
                <div className="flex items-center justify-between group/item">
                  <div className="flex items-center gap-3 w-1/2">
                    <div className="w-3 h-3 rounded-full bg-[#38bdf8] shadow-[0_0_8px_rgba(56,189,248,0.4)]"></div>
                    <span className="text-sm font-semibold text-slate-700 truncate">Collectible</span>
                  </div>
                  <span className="font-bold text-slate-800 text-right w-1/2">{formatVND(soTienCoTheThuConLai)}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 bg-gradient-to-br from-emerald-50/50 to-emerald-100/50  rounded-[24px] p-6 ring-1 ring-emerald-200/50 shadow-sm border border-emerald-100 border-t-white relative overflow-hidden group/income">
              <div className="absolute -right-6 -top-6 text-emerald-200/50 w-24 h-24 transform rotate-12 transition-transform group-hover/income:scale-110 duration-700 pointer-events-none">
                <TrendingUp className="w-full h-full" />
              </div>
              <div className="relative z-10">
                <div className="flex justify-between items-center pb-4 border-b border-white/60 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-1.5 bg-emerald-100/80 rounded-lg shadow-inner">
                      <TrendingUp className="w-4 h-4 text-emerald-600" />
                    </div>
                    <span className="text-[0.8rem] font-bold text-emerald-700 uppercase tracking-widest">Total Income</span>
                  </div>
                  <span className="font-extrabold text-2xl text-emerald-600 tracking-tight">{formatVND(totalMonthlyIncome)}</span>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
                      <span className="text-slate-600 font-medium text-xs uppercase tracking-wider">Net Salary</span>
                    </div>
                    <span className="font-bold text-slate-700 text-sm">{formatVND(selectedMonthNetSalary)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400"></span>
                      <span className="text-slate-600 font-medium text-xs uppercase tracking-wider">{hasClients ? 'Tuition & Fees (Paid)' : 'Tutor (Paid)'}</span>
                    </div>
                    <span className="font-bold text-slate-700 text-sm">{formatVND(soTienThanhToan)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <GoogleCalendarSync students={students} addClass={addClass} classes={classes} updateStudent={updateStudent} />
    </div>
  );
}
