import React, { useState } from 'react';
import { motion } from 'motion/react';
import { PieChart as RePieChart, Pie, Cell, BarChart as ReBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Transaction } from '../types';
import { formatNumber } from './PersonalFinance';
import { Input } from './ui/Input';
import { Button } from './ui/Button';
import { NumberTicker } from './ui/NumberTicker';
import { Wallet, Banknote, Briefcase, TrendingUp, TrendingDown, LayoutList, Activity, ArrowUpRight, ArrowDownRight, PieChart as PieChartIcon, BarChart3 as BarChartIcon } from 'lucide-react';

const COLORS = ['#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#a78bfa', '#60a5fa', '#818cf8', '#f87171', '#fb923c', '#2dd4bf'];
const NATIONAL_DAY_COLORS = ['#da251d', '#ffc107', '#eb2d25', '#ffca28', '#b01e18', '#ffe082', '#d32f2f', '#ffb300'];

export function DashboardCard({ title, amount, mainColor, accentColor, icon: Icon, glowColor, trend, trendValue, colorTheme = "sky", isNationalDayTheme = false }: { title: string, amount: number, mainColor: string, accentColor: string, icon: any, glowColor: string, trend?: 'up'|'down', trendValue?: string, colorTheme?: "sky" | "emerald" | "blue" | "rose" | "violet" | "amber", isNationalDayTheme?: boolean }) {
  const hoverBorderColor = isNationalDayTheme 
    ? (colorTheme === 'emerald' || colorTheme === 'amber'
        ? "hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]"
        : "hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]")
    : {
        "sky": "hover:border-sky-400 hover:border-b-sky-500 hover:shadow-[0_20px_40px_-10px_rgba(56,189,248,0.25)]",
        "emerald": "hover:border-emerald-400 hover:border-b-emerald-500 hover:shadow-[0_20px_40px_-10px_rgba(52,211,153,0.25)]",
        "blue": "hover:border-blue-400 hover:border-b-blue-500 hover:shadow-[0_20px_40px_-10px_rgba(59,130,246,0.25)]",
        "rose": "hover:border-rose-400 hover:border-b-rose-500 hover:shadow-[0_20px_40px_-10px_rgba(244,63,94,0.25)]",
        "violet": "hover:border-violet-400 hover:border-b-violet-500 hover:shadow-[0_20px_40px_-10px_rgba(139,92,246,0.25)]",
        "amber": "hover:border-amber-400 hover:border-b-amber-500 hover:shadow-[0_20px_40px_-10px_rgba(251,191,36,0.25)]"
      }[colorTheme];

  const hoverIconColor = isNationalDayTheme
    ? (colorTheme === 'emerald' || colorTheme === 'amber' ? "group-hover:text-[#e5a800]" : "group-hover:text-[#da251d]")
    : {
        "sky": "group-hover:text-sky-700",
        "emerald": "group-hover:text-emerald-700",
        "blue": "group-hover:text-blue-700",
        "rose": "group-hover:text-rose-700",
        "violet": "group-hover:text-violet-700",
        "amber": "group-hover:text-amber-700"
      }[colorTheme];

  const bgGradient = isNationalDayTheme
    ? (colorTheme === 'emerald' || colorTheme === 'amber'
        ? "from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30"
        : "from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30")
    : {
        "sky": "from-sky-400 to-sky-500 border-sky-300/40 group-hover:shadow-sky-500/30 text-white",
        "emerald": "from-emerald-400 to-emerald-500 border-emerald-300/40 group-hover:shadow-emerald-500/30 text-white",
        "blue": "from-blue-400 to-blue-500 border-blue-300/40 group-hover:shadow-blue-500/30 text-white",
        "rose": "from-rose-400 to-rose-500 border-rose-300/40 group-hover:shadow-rose-500/30 text-white",
        "violet": "from-violet-400 to-violet-500 border-violet-300/40 group-hover:shadow-violet-500/30 text-white",
        "amber": "from-amber-400 to-amber-500 border-amber-300/40 group-hover:shadow-amber-500/30 text-white"
      }[colorTheme];
  
  const circleGradient = isNationalDayTheme
    ? "from-amber-200/50 to-red-100/10"
    : {
        "sky": "from-sky-200/50 to-sky-100/10",
        "emerald": "from-emerald-200/50 to-emerald-100/10",
        "blue": "from-blue-200/50 to-blue-100/10",
        "rose": "from-rose-200/50 to-rose-100/10",
        "violet": "from-violet-200/50 to-violet-100/10",
        "amber": "from-amber-200/50 to-amber-100/10"
      }[colorTheme];

  const titleHoverColor = isNationalDayTheme
    ? (colorTheme === 'emerald' || colorTheme === 'amber' ? "group-hover:text-[#e5a800]" : "group-hover:text-[#da251d]")
    : {
        "sky": "group-hover:text-sky-700",
        "emerald": "group-hover:text-emerald-700",
        "blue": "group-hover:text-blue-700",
        "rose": "group-hover:text-rose-700",
        "violet": "group-hover:text-violet-700",
        "amber": "group-hover:text-amber-700"
      }[colorTheme];
  
  const valueHoverColor = isNationalDayTheme
    ? (colorTheme === 'emerald' || colorTheme === 'amber' ? "group-hover:text-[#d39e00]" : "group-hover:text-[#da251d]")
    : {
        "sky": "group-hover:text-sky-600",
        "emerald": "group-hover:text-emerald-600",
        "blue": "group-hover:text-blue-600",
        "rose": "group-hover:text-rose-600",
        "violet": "group-hover:text-violet-600",
        "amber": "group-hover:text-amber-600"
      }[colorTheme];

  return (
    <motion.div
      whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
      className={`bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${hoverBorderColor} transition-shadow transition-colors duration-300 rounded-[24px] p-6 flex flex-col justify-between min-h-[140px] relative overflow-hidden group cursor-pointer`}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
      <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${circleGradient} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>
      <div className="bg-noise rounded-[24px]"></div>
      <div className="relative z-10 flex flex-col h-full justify-between w-full">
        <div className="flex justify-between items-center w-full mb-3">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-2xl bg-gradient-to-br ${bgGradient} border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300`}>
              <Icon className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <span className={`text-xs font-black ${isNationalDayTheme ? (colorTheme === 'emerald' || colorTheme === 'amber' ? 'text-[#e5a800]' : 'text-[#da251d]') : 'text-slate-500'} ${titleHoverColor} uppercase tracking-widest font-mono transition-colors`}>{title}</span>
            </div>
          </div>
          {trend && (
            <div className={`flex items-center gap-1 text-[11px] font-black px-2 py-0.5 rounded-lg ${
              isNationalDayTheme 
                ? (trend === 'up' ? 'text-[#d39e00] bg-yellow-50 border-2 border-yellow-100' : 'text-[#da251d] bg-red-50 border-2 border-red-100')
                : (trend === 'up' ? 'text-emerald-700 bg-emerald-50 border-2 border-emerald-100' : 'text-rose-700 bg-rose-50 border-2 border-rose-100')
            }`}>
              {trend === 'up' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
              {trendValue}
            </div>
          )}
        </div>
        <div className="flex flex-col items-start gap-2 mt-2">

          <div className="w-full flex justify-end">
<span className={`text-4xl lg:text-4xl font-mono font-black text-slate-800 ${valueHoverColor} tracking-tight transition-colors duration-300`}>
            <NumberTicker value={amount} isCurrency={true} />
          </span>
</div>
</div>
      </div>
    </motion.div>
  );
}

interface Props {
  transactions: Transaction[];
  initialBalance: { cash: number; banking: number };
  localCash: string;
  localBanking: string;
  setLocalCash: (s: string) => void;
  setLocalBanking: (s: string) => void;
  updateInitialBalance: (b: { cash: number; banking: number }) => void;
  totalIncome: number;
  totalExpense: number;
  currentCashBalance: number;
  currentBankingBalance: number;
  currentBalance: number;
  isNationalDayTheme?: boolean;
}

export default function FinanceOverview({
  transactions, initialBalance, localCash, localBanking, setLocalCash, setLocalBanking, updateInitialBalance,
  totalIncome, totalExpense, currentCashBalance, currentBankingBalance, currentBalance, isNationalDayTheme = false
}: Props) {
  // Chart Data
  const expensesByCategory = transactions
    .filter(t => t.type === 'expense')
    .reduce((acc, t) => {
      const cat = t.category || 'Other';
      acc[cat] = (acc[cat] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);
  
  const pieData = Object.keys(expensesByCategory).map(key => ({
    name: key,
    value: expensesByCategory[key]
  }));

  const monthlyData = transactions.reduce((acc, t) => {
    const dateStr = t.date || new Date().toISOString().split('T')[0];
    const month = dateStr.substring(0, 7); // YYYY-MM
    if (!acc[month]) acc[month] = { income: 0, expense: 0 };
    if (t.type === 'income') acc[month].income += t.amount;
    else acc[month].expense += t.amount;
    return acc;
  }, {} as Record<string, { income: number; expense: number }>);

  const barData = Object.keys(monthlyData).sort().map(month => ({
    name: month,
    income: monthlyData[month].income,
    expense: monthlyData[month].expense
  }));

  return (
    <>
      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.1 }}
        className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-8"
      >
        <div className="flex flex-col gap-1.5 items-start">
          <h1 className={`text-3xl sm:text-4xl font-extrabold tracking-tight pb-1 ${isNationalDayTheme ? 'text-[#ffff00] font-black drop-shadow-md' : 'animate-rainbow-text text-3d-premium'}`}>Finance Management</h1>
          <p className={`font-medium text-lg ${isNationalDayTheme ? 'text-white/90 drop-shadow-sm' : 'text-sky-700/80'}`}>Track cash flow and personal goals</p>
        </div>
        <div className="flex flex-col items-start md:items-end w-full md:w-auto">
          <p className={`text-[11px] font-bold ${isNationalDayTheme ? 'text-white/80 border-white/20' : 'text-sky-600/80 border-sky-200/50'} uppercase tracking-widest mb-3 border-b pb-1.5 w-full md:w-auto text-left md:text-right`}>Initial Balance</p>
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
            <div className={`flex items-center gap-2 bg-white/80 backdrop-blur-xl px-5 py-2.5 rounded-[20px] border border-white shadow-[0_4px_16px_rgba(14,165,233,0.04)] focus-within:ring-2 ${isNationalDayTheme ? 'focus-within:ring-red-300' : 'focus-within:ring-sky-200'} transition-all duration-300 w-full sm:w-auto`}>
              <div className={`p-1.5 rounded-xl ${isNationalDayTheme ? 'bg-red-50 text-[#da251d] border border-red-100' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'}`}>
                <Banknote className="w-4 h-4" />
              </div>
              <span className="text-sm font-bold text-slate-700 whitespace-nowrap hidden sm:block">Cash</span>
              <Input 
                type="text"
                value={localCash === '' ? '' : formatNumber(Number(localCash) || 0)}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, '');
                  setLocalCash(val);
                }}
                onBlur={() => {
                  const val = parseInt(localCash, 10) || 0;
                  updateInitialBalance({ ...initialBalance, cash: val });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const val = parseInt(localCash, 10) || 0;
                    updateInitialBalance({ ...initialBalance, cash: val });
                    e.currentTarget.blur();
                  }
                }}
                className="w-full sm:w-28 bg-transparent outline-none font-bold text-slate-900 text-right border-0 focus-visible:ring-0 shadow-none h-auto py-1 px-1 text-base placeholder-slate-400"
                placeholder="0"
              />
              <span className="text-sm font-bold text-slate-600">đ</span>
            </div>
            
            <div className={`flex items-center gap-2 bg-white/80 backdrop-blur-xl px-5 py-2.5 rounded-[20px] border border-white shadow-[0_4px_16px_rgba(14,165,233,0.04)] focus-within:ring-2 ${isNationalDayTheme ? 'focus-within:ring-yellow-300' : 'focus-within:ring-sky-200'} transition-all duration-300 w-full sm:w-auto`}>
              <div className={`p-1.5 rounded-xl ${isNationalDayTheme ? 'bg-amber-50 text-[#d39e00] border border-amber-100' : 'bg-blue-50 text-blue-600 border border-blue-100'}`}>
                <Briefcase className="w-4 h-4" />
              </div>
              <span className="text-sm font-bold text-slate-700 whitespace-nowrap hidden sm:block">Banking</span>
              <Input 
                type="text"
                value={localBanking === '' ? '' : formatNumber(Number(localBanking) || 0)}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, '');
                  setLocalBanking(val);
                }}
                onBlur={() => {
                  const val = parseInt(localBanking, 10) || 0;
                  updateInitialBalance({ ...initialBalance, banking: val });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const val = parseInt(localBanking, 10) || 0;
                    updateInitialBalance({ ...initialBalance, banking: val });
                    e.currentTarget.blur();
                  }
                }}
                className="w-full sm:w-28 bg-transparent outline-none font-bold text-slate-900 text-right border-0 focus-visible:ring-0 shadow-none h-auto py-1 px-1 text-base placeholder-slate-400"
                placeholder="0"
              />
              <span className="text-sm font-bold text-slate-600">đ</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Dashboard Cards */}
      <div className="space-y-6">
        <motion.div 
          initial="hidden" animate="visible"
          variants={{
            hidden: { opacity: 0 },
            visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.2 } }
          }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          <motion.div variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } } }}>
            <DashboardCard title="Total Balance" amount={currentBalance} mainColor="text-sky-600" accentColor="bg-sky-50 border-sky-100" glowColor="text-sky-500" icon={Wallet} colorTheme="sky" isNationalDayTheme={isNationalDayTheme} />
          </motion.div>
          <motion.div variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } } }}>
            <DashboardCard title="Cash" amount={currentCashBalance} mainColor="text-emerald-600" accentColor="bg-emerald-50 border-emerald-100" glowColor="text-emerald-500" icon={Banknote} colorTheme="emerald" isNationalDayTheme={isNationalDayTheme} />
          </motion.div>
          <motion.div variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } } }}>
            <DashboardCard title="Banking" amount={currentBankingBalance} mainColor="text-blue-600" accentColor="bg-blue-50 border-blue-100" glowColor="text-blue-500" icon={Briefcase} colorTheme="blue" isNationalDayTheme={isNationalDayTheme} />
          </motion.div>
        </motion.div>
 
        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.4 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          <DashboardCard title="Total Income" amount={totalIncome} mainColor="text-emerald-600" accentColor="bg-emerald-50 border-emerald-100" glowColor="text-emerald-500" icon={TrendingUp} trend="up" colorTheme="emerald" isNationalDayTheme={isNationalDayTheme} />
          <DashboardCard title="Total Expenses" amount={totalExpense} mainColor="text-rose-600" accentColor="bg-rose-50 border-rose-100" glowColor="text-rose-500" icon={TrendingDown} trend="down" colorTheme="rose" isNationalDayTheme={isNationalDayTheme} />
        </motion.div>
      </div>

      {/* Charts */}
      <motion.div 
        initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.5 }}
        className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8"
      >
        <motion.div 
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`group bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${isNationalDayTheme ? 'hover:border-[#da251d] hover:border-b-[#b01e18]' : 'hover:border-slate-400 hover:border-b-slate-500'} transition-shadow transition-colors duration-300 rounded-[32px] p-8 h-[400px] flex flex-col relative overflow-hidden`}
        >
          <div className="bg-noise rounded-[32px]"></div>
          <div className="relative z-10 flex flex-col h-full">
            <div className="flex items-center gap-3 mb-8">
              <div className={`p-2 rounded-xl ${isNationalDayTheme ? 'bg-[#da251d] text-[#ffff00] border border-[#b01e18]' : 'bg-sky-50 text-sky-600 border border-sky-100'} shadow-sm`}>
                <LayoutList className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Expense Structure</h2>
            </div>
            <div className="flex-1 w-full min-h-0 relative">
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <RePieChart>
                    <Pie 
                      data={pieData} 
                      cx="50%" cy="50%" 
                      innerRadius={70} outerRadius={100} 
                      paddingAngle={5} 
                      dataKey="value" 
                      stroke="none" 
                      isAnimationActive={true}
                      animationBegin={100}
                      animationDuration={1000}
                      animationEasing="ease-out"
                      className="drop-shadow-md"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={(isNationalDayTheme ? NATIONAL_DAY_COLORS : COLORS)[index % (isNationalDayTheme ? NATIONAL_DAY_COLORS.length : COLORS.length)]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number) => [`${formatNumber(value)} đ`, undefined]} 
                      contentStyle={{ borderRadius: '16px', border: '1px solid rgba(255,255,255,0.6)', boxShadow: '0 12px 40px rgba(14,165,233,0.18)', backgroundColor: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(16px)', fontWeight: 600, color: '#0f172a' }}
                      itemStyle={{ color: isNationalDayTheme ? '#da251d' : '#0ea5e9' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '13px', fontWeight: 600, color: '#334155' }} />
                  </RePieChart>
                </ResponsiveContainer>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center opacity-60">
                  <div className="w-16 h-16 bg-gradient-to-tr from-sky-100 to-sky-50 rotate-12 rounded-2xl flex items-center justify-center mb-4 border border-white shadow-sm">
                    <PieChartIcon className="w-8 h-8 text-sky-300" />
                  </div>
                  <p className="text-sm font-semibold text-slate-700">No expense transactions yet</p>
                  <p className="text-xs font-medium text-slate-500 mt-1">Data will appear here</p>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        <motion.div 
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`group bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${isNationalDayTheme ? 'hover:border-[#ffc107] hover:border-b-[#ffb300]' : 'hover:border-slate-400 hover:border-b-slate-500'} transition-shadow transition-colors duration-300 rounded-[32px] p-8 h-[400px] flex flex-col relative overflow-hidden`}
        >
          <div className="bg-noise rounded-[32px]"></div>
          <div className="relative z-10 flex flex-col h-full">
            <div className="flex items-center gap-3 mb-8">
              <div className={`p-2 rounded-xl ${isNationalDayTheme ? 'bg-[#ffc107] text-[#da251d] border border-[#ffb300]' : 'bg-purple-50 text-purple-600 border border-purple-100'} shadow-sm`}>
                <Activity className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Income / Expense by Month</h2>
            </div>
            <div className="flex-1 w-full min-h-0 relative">
              {barData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <ReBarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} barSize={32}>
                    <defs>
                      <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={isNationalDayTheme ? '#ffc107' : '#34d399'} stopOpacity={0.95}/>
                        <stop offset="100%" stopColor={isNationalDayTheme ? '#ffe082' : '#6ee7b7'} stopOpacity={0.4}/>
                      </linearGradient>
                      <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={isNationalDayTheme ? '#da251d' : '#fb7185'} stopOpacity={0.95}/>
                        <stop offset="100%" stopColor={isNationalDayTheme ? '#eb2d25' : '#fda4af'} stopOpacity={0.4}/>
                      </linearGradient>
                      <filter id="barGlow2">
                        <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                        <feMerge>
                          <feMergeNode in="coloredBlur"/>
                          <feMergeNode in="SourceGraphic"/>
                        </feMerge>
                      </filter>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.5} />
                    <XAxis dataKey="name" fontSize={12} fontWeight={600} tickLine={false} axisLine={false} tick={{ fill: '#64748b' }} dy={10} />
                    <YAxis 
                      fontSize={12} 
                      fontWeight={600}
                      tickLine={false} 
                      axisLine={false} 
                      tick={{ fill: '#64748b' }} 
                      tickFormatter={(value) => value >= 1000000 ? `${(value / 1000000).toFixed(1)}M` : value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value} 
                    />
                    <Tooltip 
                      formatter={(value: number) => [`${formatNumber(value)} đ`, undefined]} 
                      cursor={{fill: 'rgba(241, 245, 249, 0.5)', radius: 8}}
                      contentStyle={{ borderRadius: '16px', border: '1px solid rgba(255,255,255,0.6)', boxShadow: '0 12px 40px rgba(14,165,233,0.18)', backgroundColor: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(16px)', fontWeight: 600, color: '#0f172a' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '13px', paddingTop: '10px', fontWeight: 600, color: '#334155' }} />
                    <Bar dataKey="income" name="Income" fill="url(#incomeGrad)" radius={[8, 8, 8, 8]} filter="url(#barGlow2)" isAnimationActive={true} animationDuration={1000} animationEasing="ease-out" />
                    <Bar dataKey="expense" name="Expense" fill="url(#expenseGrad)" radius={[8, 8, 8, 8]} filter="url(#barGlow2)" isAnimationActive={true} animationDuration={1000} animationEasing="ease-out" />
                  </ReBarChart>
                </ResponsiveContainer>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center opacity-60">
                  <div className="w-16 h-16 bg-gradient-to-tr from-sky-100 to-sky-50 -rotate-12 rounded-2xl flex items-center justify-center mb-4 border border-white shadow-sm">
                    <BarChartIcon className="w-8 h-8 text-sky-300" />
                  </div>
                  <p className="text-sm font-semibold text-slate-700">No expense transactions yet</p>
                  <p className="text-xs font-medium text-slate-500 mt-1">Data will appear here</p>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </>
  );
}

