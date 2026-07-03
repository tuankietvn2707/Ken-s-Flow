import React, { useState } from 'react';
import { motion } from 'motion/react';
import { PieChart as RePieChart, Pie, Cell, BarChart as ReBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Transaction } from '../types';
import { formatNumber } from './PersonalFinance';
import { Input } from './ui/Input';
import { Button } from './ui/Button';
import { NumberTicker } from './ui/NumberTicker';
import { Wallet, Banknote, Briefcase, TrendingUp, TrendingDown, LayoutList, Activity, ArrowUpRight, ArrowDownRight, PieChart as PieChartIcon, BarChart3 as BarChartIcon, Sparkles } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';

const COLORS = ['#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#a78bfa', '#60a5fa', '#818cf8', '#f87171', '#fb923c', '#2dd4bf'];

export function DashboardCard({ title, amount, mainColor, accentColor, icon: Icon, glowColor, trend, trendValue, hoverShadowClass = "hover:shadow-[0_12px_40px_rgba(56,189,248,0.15)]" }: { title: string, amount: number, mainColor: string, accentColor: string, icon: any, glowColor: string, trend?: 'up'|'down', trendValue?: string, hoverShadowClass?: string }) {
  return (
    <motion.div
      whileHover={{ scale: 1.025, y: -4, transition: { type: "spring", stiffness: 300, damping: 15 } }}
      whileTap={{ scale: 0.985 }}
      className={`bg-white/95 border border-white/70 shadow-[0_8px_30px_rgb(0,0,0,0.02)] ${hoverShadowClass} p-6 md:p-8 rounded-[28px] flex flex-col justify-between items-start group relative overflow-hidden transition-all duration-300 min-h-[180px]`}
    >
      {/* Subtle glow effect */}
      <div className={`absolute -right-8 -top-8 w-36 h-36 rounded-full opacity-20 bg-current ${glowColor} transition-all duration-500 group-hover:scale-110 pointer-events-none blur-sm`} />
      
      <div className="flex justify-between items-center w-full mb-4 relative z-10">
        <div className={`p-3 rounded-2xl ${accentColor} border shadow-sm group-hover:rotate-6 transition-transform duration-300`}>
          <Icon className={`w-6 h-6 ${mainColor}`} />
        </div>
        {trend && (
          <div className={`flex items-center gap-1 text-[11px] font-black px-2.5 py-1 rounded-full ${trend === 'up' ? 'text-emerald-700 bg-emerald-50 border border-emerald-100/50' : 'text-rose-700 bg-rose-50 border border-rose-100/50'}`}>
            {trend === 'up' ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
            {trendValue}
          </div>
        )}
      </div>

      <div className="relative z-10 w-full mt-auto">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 transition-colors group-hover:text-slate-500">
          {title}
        </h3>
        <p className={`text-2xl font-display font-black tracking-tight ${mainColor} drop-shadow-sm`}>
          <NumberTicker value={amount} isCurrency={true} />
        </p>
      </div>

      {/* Glare overlay */}
      <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 group-hover:translate-x-full duration-1000 -skew-x-12 translate-x-[-150%] transition-all pointer-events-none z-20"></div>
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
}

export default function FinanceOverview({
  transactions, initialBalance, localCash, localBanking, setLocalCash, setLocalBanking, updateInitialBalance,
  totalIncome, totalExpense, currentCashBalance, currentBankingBalance, currentBalance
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

  const [aiInsights, setAiInsights] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const generateAiInsights = async () => {
    setIsGenerating(true);
    try {
      const briefTransactions = transactions.map(t => ({ desc: t.description, amount: t.amount, type: t.type, cat: t.category, date: t.date }));
      const prompt = `Bạn là một chuyên gia tài chính. Hãy phân tích các giao dịch sau và cung cấp một bản tóm tắt siêu ngắn gọn, súc tích về tình hình sức khỏe tài chính (khoảng 4-6 câu). Chỉ ra các xu hướng chi tiêu đáng lo ngại, nhấn mạnh vào khoản tiết kiệm tích cực và đưa ra một lời khuyên thiết thực. Phân tích chi tiết nhất có thể. Viết bằng Tiếng Việt thân thiện.\n\nGiao dịch:\n${JSON.stringify(briefTransactions)}`;
      
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });
      const data = await res.json();
      if (res.ok) {
        setAiInsights(data.reply || 'No insights generated.');
      } else {
        setAiInsights(data.error || 'Failed to generate insights.');
      }
    } catch (error) {
      console.error('Error generating AI Insights:', error);
      setAiInsights('Sorry, failed to generate AI insights at this moment.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <>
      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.1 }}
        className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-8"
      >
        <div className="flex flex-col gap-1.5 items-start">
          <h1 className="text-3xl sm:text-4xl font-extrabold animate-rainbow-text tracking-tight drop-shadow-sm pb-1">Finance Management</h1>
          <p className="text-sky-700/80 font-medium text-lg">Track cash flow and personal goals</p>
        </div>
        <div className="flex flex-col items-start md:items-end w-full md:w-auto">
          <p className="text-[11px] font-bold text-sky-600/80 uppercase tracking-widest mb-3 border-b border-sky-200/50 pb-1.5 w-full md:w-auto text-left md:text-right">Initial Balance</p>
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
            <div className="flex items-center gap-2 bg-white/80 backdrop-blur-xl  px-5 py-2.5 rounded-[20px] border border-white shadow-[0_4px_16px_rgba(14,165,233,0.04)] focus-within:ring-2 focus-within:ring-sky-200 focus-within:shadow-[0_8px_24px_rgba(14,165,233,0.08)] transition-all duration-300 w-full sm:w-auto">
              <div className="p-1.5 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                <Banknote className="w-4 h-4" />
              </div>
              <span className="text-sm font-bold text-sky-900/70 whitespace-nowrap hidden sm:block">Cash</span>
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
                className="w-full sm:w-28 bg-transparent outline-none font-bold text-sky-950 text-right border-0 focus-visible:ring-0 shadow-none h-auto py-1 px-1 text-base placeholder-sky-900/30"
                placeholder="0"
              />
              <span className="text-sm font-bold text-sky-950/60">đ</span>
            </div>
            
            <div className="flex items-center gap-2 bg-white/80 backdrop-blur-xl  px-5 py-2.5 rounded-[20px] border border-white shadow-[0_4px_16px_rgba(14,165,233,0.04)] focus-within:ring-2 focus-within:ring-sky-200 focus-within:shadow-[0_8px_24px_rgba(14,165,233,0.08)] transition-all duration-300 w-full sm:w-auto">
              <div className="p-1.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                <Briefcase className="w-4 h-4" />
              </div>
              <span className="text-sm font-bold text-sky-900/70 whitespace-nowrap hidden sm:block">Banking</span>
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
                className="w-full sm:w-28 bg-transparent outline-none font-bold text-sky-950 text-right border-0 focus-visible:ring-0 shadow-none h-auto py-1 px-1 text-base placeholder-sky-900/30"
                placeholder="0"
              />
              <span className="text-sm font-bold text-sky-950/60">đ</span>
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
            <DashboardCard title="Total Balance" amount={currentBalance} mainColor="text-sky-600" accentColor="bg-sky-50 border-sky-100" glowColor="text-sky-500" icon={Wallet} hoverShadowClass="hover:shadow-[0_12px_40px_rgba(56,189,248,0.15)]" />
          </motion.div>
          <motion.div variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } } }}>
            <DashboardCard title="Cash" amount={currentCashBalance} mainColor="text-emerald-600" accentColor="bg-emerald-50 border-emerald-100" glowColor="text-emerald-500" icon={Banknote} hoverShadowClass="hover:shadow-[0_12px_40px_rgba(16,185,129,0.15)]" />
          </motion.div>
          <motion.div variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } } }}>
            <DashboardCard title="Banking" amount={currentBankingBalance} mainColor="text-blue-600" accentColor="bg-blue-50 border-blue-100" glowColor="text-blue-500" icon={Briefcase} hoverShadowClass="hover:shadow-[0_12px_40px_rgba(59,130,246,0.15)]" />
          </motion.div>
        </motion.div>
 
        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.4 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          <DashboardCard title="Total Income" amount={totalIncome} mainColor="text-emerald-600" accentColor="bg-emerald-50 border-emerald-100" glowColor="text-emerald-500" icon={TrendingUp} trend="up" hoverShadowClass="hover:shadow-[0_12px_40px_rgba(16,185,129,0.15)]" />
          <DashboardCard title="Total Expenses" amount={totalExpense} mainColor="text-rose-600" accentColor="bg-rose-50 border-rose-100" glowColor="text-rose-500" icon={TrendingDown} trend="down" hoverShadowClass="hover:shadow-[0_12px_40px_rgba(244,63,94,0.15)]" />
        </motion.div>
      </div>

      {transactions.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.45 }}
          className="mt-8"
        >
          <div className="bg-gradient-to-r from-sky-50 to-indigo-50/50  border border-sky-100 shadow-[0_8px_32px_rgba(14,165,233,0.06)] p-6 sm:p-8 rounded-[32px] flex flex-col relative overflow-hidden">
            <div className="flex items-start justify-between gap-4 mb-4 relative z-10">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-indigo-100/80 text-indigo-600 shadow-sm">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-indigo-950 tracking-tight flex items-center gap-2 text-lg">
                    AI Financial Advisor
                  </h3>
                  <p className="text-xs font-semibold text-indigo-800/60 uppercase tracking-widest mt-0.5">Automated Spending Analysis</p>
                </div>
              </div>
              {!aiInsights && !isGenerating && (
                 <Button 
                   onClick={generateAiInsights}
                   className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm hover:shadow-md text-xs px-5 py-2.5 rounded-[14px] transition-all"
                 >
                   Generate Insight
                 </Button>
              )}
            </div>
            
            {isGenerating && (
              <div className="flex items-center justify-center p-8 border border-white/40 bg-white rounded-[24px] shadow-inner text-indigo-600/70 relative z-10">
                 <Sparkles className="w-5 h-5 animate-pulse mr-2" />
                 <span className="font-medium text-sm animate-pulse">Analyzing financial data...</span>
              </div>
            )}

            {aiInsights && !isGenerating && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-6 sm:p-8 border border-white/60 bg-white/80 backdrop-blur-xl rounded-[24px] shadow-[0_2px_12px_rgba(99,102,241,0.03)]  relative z-10"
              >
                  <p className="text-indigo-950/90 text-[15px] sm:text-base leading-relaxed font-medium whitespace-pre-wrap">{aiInsights}</p>
                  <div className="mt-5 pt-4 border-t border-indigo-100/50 flex justify-between items-center">
                     <span className="text-[10px] sm:text-xs uppercase font-bold tracking-widest text-indigo-400">Generated by Gemini AI</span>
                     <button onClick={generateAiInsights} className="text-indigo-600 hover:text-indigo-800 text-xs font-bold transition-colors">Regenerate</button>
                  </div>
              </motion.div>
            )}
          </div>
        </motion.div>
      )}

      {/* Charts */}
      <motion.div 
        initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.5 }}
        className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8"
      >
        <div className="bg-white/80 backdrop-blur-xl  border border-white shadow-[0_8px_32px_rgba(0,0,0,0.04)] p-8 rounded-[32px] h-[400px] flex flex-col group hover:shadow-[0_16px_48px_rgba(0,0,0,0.08)] transition-all duration-500">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2 rounded-xl bg-sky-50 text-sky-600 border border-sky-100 shadow-sm">
              <LayoutList className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-extrabold text-sky-950 tracking-tight">Expense Structure</h2>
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
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => [`${formatNumber(value)} đ`, undefined]} 
                    contentStyle={{ borderRadius: '16px', border: '1px solid rgba(255,255,255,0.6)', boxShadow: '0 12px 40px rgba(14,165,233,0.18)', backgroundColor: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(16px)', fontWeight: 600, color: '#0f172a' }}
                    itemStyle={{ color: '#0ea5e9' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '13px', fontWeight: 600, color: '#334155' }} />
                </RePieChart>
              </ResponsiveContainer>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center opacity-60">
                <div className="w-16 h-16 bg-gradient-to-tr from-sky-100 to-sky-50 rotate-12 rounded-2xl flex items-center justify-center mb-4 border border-white shadow-sm">
                  <PieChartIcon className="w-8 h-8 text-sky-300" />
                </div>
                <p className="text-sm font-semibold text-sky-800">No expense transactions yet</p>
                <p className="text-xs font-medium text-sky-600/70 mt-1">Data will appear here</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-xl  border border-white shadow-[0_8px_32px_rgba(0,0,0,0.04)] p-8 rounded-[32px] h-[400px] flex flex-col group hover:shadow-[0_16px_48px_rgba(0,0,0,0.08)] transition-all duration-500">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600 border border-purple-100 shadow-sm">
              <Activity className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-extrabold text-sky-950 tracking-tight">Income / Expense by Month</h2>
          </div>
          <div className="flex-1 w-full min-h-0 relative">
            {barData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ReBarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} barSize={32}>
                  <defs>
                    <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#34d399" stopOpacity={0.95}/>
                      <stop offset="100%" stopColor="#6ee7b7" stopOpacity={0.4}/>
                    </linearGradient>
                    <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#fb7185" stopOpacity={0.95}/>
                      <stop offset="100%" stopColor="#fda4af" stopOpacity={0.4}/>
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
                <p className="text-sm font-semibold text-sky-800">No expense transactions yet</p>
                <p className="text-xs font-medium text-sky-600/70 mt-1">Data will appear here</p>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </>
  );
}

