import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { formatVND } from '../../types';
import { SharpStar } from './NationalDayThemeBanner';

interface RevenueTrendChartProps {
  data: Array<{
    name: string;
    actual: number;
    potential: number;
    remaining: number;
  }>;
  isNationalDayTheme?: boolean;
}

const formatYAxisCurrency = (value: number) => {
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(0)}M`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(0)}K`;
  }
  return value.toString();
};

const CustomAreaTooltip = ({ active, payload, label, isNationalDayTheme = false }: any) => {
  if (active && payload && payload.length) {
    const actual = payload.find((p: any) => p.dataKey === 'actual')?.value || 0;
    const potential = payload.find((p: any) => p.dataKey === 'potential')?.value || 0;
    const remaining = potential - actual;

    return (
      <div className={`bg-white p-5 border-2 shadow-lg ring-1 rounded-2xl min-w-[220px] ${
        isNationalDayTheme 
          ? 'border-red-200/80 shadow-[0_4px_20px_rgba(220,38,38,0.12)] ring-amber-100'
          : 'border-slate-200/80 shadow-[0_4px_20px_rgba(0,0,0,0.08)] ring-slate-100/50'
      }`}>
        <p className={`font-extrabold mb-4 tracking-tight flex items-center gap-1.5 ${isNationalDayTheme ? 'text-slate-900' : 'text-slate-800'}`}>
          {isNationalDayTheme && <SharpStar className="w-4 h-4 text-red-600 fill-red-600" />}
          <span>{label}</span>
        </p>
        <div className="space-y-3">
          <div className="flex justify-between items-center gap-6">
            <span className="flex items-center gap-2 text-sm">
              <span className={`w-2.5 h-2.5 rounded-full ${isNationalDayTheme ? 'bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.5)]' : 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.5)]'}`}></span>
              <span className="text-slate-600 font-medium">{isNationalDayTheme ? 'Dự kiến thu' : 'Expected'}</span>
            </span>
            <span className="font-bold text-slate-800 tabular-nums">{formatVND(potential)}</span>
          </div>
          <div className="flex justify-between items-center gap-6">
            <span className="flex items-center gap-2 text-sm">
              <span className={`w-2.5 h-2.5 rounded-full ${isNationalDayTheme ? 'bg-red-600 shadow-[0_0_8px_rgba(220,38,38,0.5)]' : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]'}`}></span>
              <span className={`font-medium ${isNationalDayTheme ? 'text-red-700' : 'text-emerald-700'}`}>{isNationalDayTheme ? 'Đã thu học phí' : 'Paid'}</span>
            </span>
            <span className={`font-bold tabular-nums ${isNationalDayTheme ? 'text-red-600' : 'text-emerald-600'}`}>{formatVND(actual)}</span>
          </div>
          <div className="flex justify-between items-center gap-6 pt-3 border-t border-slate-100/60">
            <span className="flex items-center gap-2 text-sm">
              <span className={`w-2.5 h-2.5 rounded-full ${isNationalDayTheme ? 'bg-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.5)]' : 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]'}`}></span>
              <span className={`font-medium ${isNationalDayTheme ? 'text-rose-700' : 'text-amber-700'}`}>{isNationalDayTheme ? 'Chờ thu hồi' : 'Pending'}</span>
            </span>
            <span className={`font-bold tabular-nums ${isNationalDayTheme ? 'text-rose-600' : 'text-amber-600'}`}>{formatVND(remaining)}</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

function RevenueTrendChart({ data, isNationalDayTheme = false }: RevenueTrendChartProps) {
  const [timeRange, setTimeRange] = useState<'4m' | 'all'>('4m');
  const displayedData = timeRange === '4m' ? data.slice(-4) : data;

  return (
    <motion.div 
      whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
      className={`group bg-white border-2 border-b-[8px] shadow-sm transition-all duration-300 rounded-[32px] lg:col-span-1 flex flex-col relative overflow-hidden ${
        isNationalDayTheme
          ? 'border-red-200 border-b-red-300 shadow-[0_4px_12px_rgba(220,38,38,0.04)] hover:border-red-400 hover:border-b-red-500 hover:shadow-[0_20px_40px_-10px_rgba(220,38,38,0.2)]'
          : 'border-slate-200 border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] hover:border-slate-400 hover:border-b-slate-500 hover:shadow-[0_20px_40px_-10px_rgba(148,163,184,0.25)]'
      }`}
    >
      <div className="bg-noise rounded-[32px]"></div>
      <div className="p-6 sm:p-8 flex flex-col h-full min-h-[500px] relative z-10">
        <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
          
          {isNationalDayTheme ? (
            <div className="inline-flex items-center gap-3 px-4 py-2.5 bg-gradient-to-r from-red-50 via-amber-50 to-rose-50 border-2 border-red-200/90 shadow-2xs rounded-2xl">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-red-600 via-rose-600 to-amber-500 p-1.5 flex items-center justify-center shadow-xs shrink-0 border border-amber-300/60">
                <SharpStar className="w-full h-full text-amber-300 fill-amber-300" />
              </div>
              <h3 className="text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-red-800 via-amber-700 to-rose-800">
                Biểu Đồ Doanh Thu
              </h3>
            </div>
          ) : (
            <div className="inline-flex items-center gap-3 px-4 py-2.5 bg-gradient-to-r from-sky-50 via-indigo-50/60 to-purple-50/40 border-2 border-sky-200/90 shadow-2xs rounded-2xl">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 via-indigo-500 to-purple-600 p-1.5 flex items-center justify-center shadow-xs shrink-0 border border-white/50">
                <svg className="w-full h-full text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 17l6-6 4 4 8-8" />
                  <path d="M14 7h7v7" />
                </svg>
              </div>
              <h3 className="text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-sky-700 via-indigo-700 to-purple-700">
                Revenue Trend
              </h3>
            </div>
          )}

          {/* Time Range Filter Toggle */}
          <div className={`inline-flex p-1 border-2 rounded-2xl shadow-inner gap-1 ${
            isNationalDayTheme ? 'bg-red-50/80 border-red-200/80' : 'bg-slate-100/80 border-slate-200/80'
          }`}>
            <button
              onClick={() => setTimeRange('4m')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all duration-200 cursor-pointer ${
                timeRange === '4m'
                  ? isNationalDayTheme 
                    ? 'bg-red-600 text-amber-300 shadow-sm border border-amber-300/50 scale-100'
                    : 'bg-white text-sky-700 shadow-sm border border-slate-200/60 scale-100'
                  : isNationalDayTheme
                    ? 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'
              }`}
            >
              {isNationalDayTheme ? '4 Tháng Gần Nhất' : 'Last 4 Months'}
            </button>
            <button
              onClick={() => setTimeRange('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all duration-200 cursor-pointer ${
                timeRange === 'all'
                  ? isNationalDayTheme 
                    ? 'bg-red-600 text-amber-300 shadow-sm border border-amber-300/50 scale-100'
                    : 'bg-white text-sky-700 shadow-sm border border-slate-200/60 scale-100'
                  : isNationalDayTheme
                    ? 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'
              }`}
            >
              {isNationalDayTheme ? 'Tất Cả' : 'All Months'}
            </button>
          </div>
        </div>

        <div className="flex-1 w-full min-h-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
            <BarChart data={displayedData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
              <defs>
                <linearGradient id="colorPotential" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={isNationalDayTheme ? "#f59e0b" : "#7dd3fc"} stopOpacity={0.95}/>
                  <stop offset="100%" stopColor={isNationalDayTheme ? "#fde68a" : "#bae6fd"} stopOpacity={0.4}/>
                </linearGradient>
                <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={isNationalDayTheme ? "#dc2626" : "#34d399"} stopOpacity={0.95}/>
                  <stop offset="100%" stopColor={isNationalDayTheme ? "#fca5a5" : "#6ee7b7"} stopOpacity={0.4}/>
                </linearGradient>
                <linearGradient id="colorRemaining" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={isNationalDayTheme ? "#fb7185" : "#fbbf24"} stopOpacity={0.95}/>
                  <stop offset="100%" stopColor={isNationalDayTheme ? "#fecdd3" : "#fde68a"} stopOpacity={0.4}/>
                </linearGradient>
                <filter id="barGlow">
                  <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isNationalDayTheme ? "#fca5a5" : "#E2E8F0"} opacity={isNationalDayTheme ? 0.3 : 0.4} />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: isNationalDayTheme ? '#991b1b' : '#475569', fontSize: 13, fontWeight: isNationalDayTheme ? 800 : 700 }} height={40} dy={12} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: isNationalDayTheme ? '#7f1d1d' : '#64748b', fontSize: 13, fontWeight: isNationalDayTheme ? 600 : 500 }} tickFormatter={formatYAxisCurrency} dx={-10} />
              <RechartsTooltip content={<CustomAreaTooltip isNationalDayTheme={isNationalDayTheme} />} cursor={{ fill: isNationalDayTheme ? '#fef2f2' : '#f0f9ff', opacity: isNationalDayTheme ? 0.6 : 0.5, radius: 8 }} />
              <Legend verticalAlign="top" height={40} iconType="circle" wrapperStyle={{ paddingBottom: '24px', fontSize: '13px', fontWeight: isNationalDayTheme ? 700 : 600, color: isNationalDayTheme ? '#991b1b' : '#475569' }} />
              <Bar dataKey="potential" name={isNationalDayTheme ? "Dự Kiến Thu" : "Expected Revenue"} fill="url(#colorPotential)" radius={[8, 8, 0, 0]} maxBarSize={42} isAnimationActive={true} animationDuration={800} animationEasing="ease-out" filter="url(#barGlow)" />
              <Bar dataKey="actual" name={isNationalDayTheme ? "Đã Thu Học Phí" : "Paid"} fill="url(#colorActual)" radius={[8, 8, 0, 0]} maxBarSize={42} isAnimationActive={true} animationDuration={1000} animationEasing="ease-out" filter="url(#barGlow)" />
              <Bar dataKey="remaining" name={isNationalDayTheme ? "Chờ Thu Hồi" : "Pending"} fill="url(#colorRemaining)" radius={[8, 8, 0, 0]} maxBarSize={42} isAnimationActive={true} animationDuration={1200} animationEasing="ease-out" filter="url(#barGlow)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
}

export default React.memo(RevenueTrendChart);
