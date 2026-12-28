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
import { Snowflake, Flower2 } from 'lucide-react';
import { formatVND } from '../../types';
import { SharpStar } from './NationalDayThemeBanner';
import { ChristmasSubStyle } from './ChristmasThemeBanner';
import { SnowCapTopLeft } from './SnowCap';
import { TetPanelGardenAccent } from './TetBentoDecor';

interface RevenueTrendChartProps {
  data: Array<{
    name: string;
    actual: number;
    potential: number;
    remaining: number;
  }>;
  isTetTheme?: boolean;
  isNationalDayTheme?: boolean;
  isChristmasTheme?: boolean;
  christmasSubStyle?: ChristmasSubStyle;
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

const CustomAreaTooltip = ({ active, payload, label, isTetTheme = false, isNationalDayTheme = false, isChristmasTheme = false }: any) => {
  if (active && payload && payload.length) {
    const potential = payload.find((p: any) => p.dataKey === 'potential')?.value ?? 0;
    const remaining = payload.find((p: any) => p.dataKey === 'remaining')?.value ?? 0;
    const actual = payload.find((p: any) => p.dataKey === 'actual')?.value ?? 0;
    const useVietnamese = isTetTheme || isChristmasTheme || isNationalDayTheme;

    return (
      <div className={`backdrop-blur-xs p-5 border-2 shadow-lg ring-1 rounded-2xl min-w-[230px] ${
        isTetTheme
          ? 'bg-[#fffdf6]/95 border-[#e7ae5e] shadow-[0_12px_32px_rgba(153,41,19,0.16)] ring-[#ffe399]/70'
          : isChristmasTheme
            ? 'bg-white/95 border-sky-200/90 shadow-[0_8px_30px_rgba(14,165,233,0.16)] ring-sky-100'
            : isNationalDayTheme 
              ? 'bg-white/95 border-red-200/80 shadow-[0_4px_20px_rgba(220,38,38,0.12)] ring-amber-100'
              : 'bg-white/95 border-slate-200/80 shadow-[0_4px_20px_rgba(0,0,0,0.08)] ring-slate-100/50'
      }`}>
        <p className={`font-extrabold mb-4 tracking-tight flex items-center gap-1.5 ${
          isTetTheme
            ? 'text-[#8c1d13]'
            : isChristmasTheme
              ? 'text-sky-950'
              : isNationalDayTheme
                ? 'text-slate-900'
                : 'text-slate-800'
        }`}>
          {isTetTheme && <Flower2 className="w-4 h-4 text-[#c32b19]" />}
          {isChristmasTheme && <Snowflake className="w-4 h-4 text-sky-500 animate-spin" style={{ animationDuration: '9s' }} />}
          {isNationalDayTheme && <SharpStar className="w-4 h-4 text-red-600 fill-red-600" />}
          <span>{label}</span>
        </p>
        <div className="space-y-3">
          <div className="flex justify-between items-center gap-6">
            <span className="flex items-center gap-2 text-sm">
              <span className={`w-2.5 h-2.5 rounded-full ${
                isTetTheme
                  ? 'bg-[#e09f1f] shadow-[0_0_8px_rgba(224,159,31,0.5)]'
                  : isChristmasTheme
                    ? 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.5)]'
                    : isNationalDayTheme 
                      ? 'bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.5)]' 
                      : 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.5)]'
              }`}></span>
              <span className={isTetTheme ? 'text-[#785b46] font-semibold' : 'text-slate-600 font-medium'}>
                {useVietnamese ? 'Doanh thu dự kiến đã dạy' : 'Expected (Taught)'}
              </span>
            </span>
            <span className={`font-bold tabular-nums ${isTetTheme ? 'text-[#8e4511]' : 'text-slate-800'}`}>
              {formatVND(potential)}
            </span>
          </div>
          <div className="flex justify-between items-center gap-6">
            <span className="flex items-center gap-2 text-sm">
              <span className={`w-2.5 h-2.5 rounded-full ${
                isTetTheme
                  ? 'bg-[#c9331f] shadow-[0_0_8px_rgba(201,51,31,0.45)]'
                  : isChristmasTheme
                    ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]'
                    : isNationalDayTheme 
                      ? 'bg-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.5)]' 
                      : 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]'
              }`}></span>
              <span className={`font-medium ${
                isTetTheme ? 'text-[#a6291a]' : isChristmasTheme ? 'text-amber-700' : isNationalDayTheme ? 'text-rose-700' : 'text-amber-700'
              }`}>
                {useVietnamese ? 'Pending số tiền đã dạy' : 'Pending'}
              </span>
            </span>
            <span className={`font-bold tabular-nums ${
              isTetTheme ? 'text-[#b22819]' : isChristmasTheme ? 'text-amber-700' : isNationalDayTheme ? 'text-rose-600' : 'text-amber-600'
            }`}>{formatVND(remaining)}</span>
          </div>
          <div className={`flex justify-between items-center gap-6 pt-3 border-t ${isTetTheme ? 'border-[#f1dab2]' : 'border-slate-100/60'}`}>
            <span className="flex items-center gap-2 text-sm">
              <span className={`w-2.5 h-2.5 rounded-full ${
                isTetTheme
                  ? 'bg-[#146554] shadow-[0_0_8px_rgba(20,101,84,0.45)]'
                  : isChristmasTheme
                    ? 'bg-sky-600 shadow-[0_0_8px_rgba(2,132,199,0.5)]'
                    : isNationalDayTheme 
                      ? 'bg-red-600 shadow-[0_0_8px_rgba(220,38,38,0.5)]' 
                      : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
              }`}></span>
              <span className={`font-medium ${
                isTetTheme ? 'text-[#146554]' : isChristmasTheme ? 'text-sky-700' : isNationalDayTheme ? 'text-red-700' : 'text-emerald-700'
              }`}>
                {useVietnamese ? 'Đã thanh toán' : 'Paid'}
              </span>
            </span>
            <span className={`font-bold tabular-nums ${
              isTetTheme ? 'text-[#146554]' : isChristmasTheme ? 'text-sky-700' : isNationalDayTheme ? 'text-red-600' : 'text-emerald-600'
            }`}>{formatVND(actual)}</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

function RevenueTrendChart({ data, isTetTheme = false, isNationalDayTheme = false, isChristmasTheme = false }: RevenueTrendChartProps) {
  const [timeRange, setTimeRange] = useState<'4m' | 'all'>('4m');
  const normalizedData = (data || []).map((item: any, idx: number) => {
    const name = item.name || item.month || `T${idx + 1}`;
    const potential = item.potential ?? 0;
    const remaining = item.remaining ?? 0;
    const actual = item.actual ?? 0;
    return {
      ...item,
      name,
      potential,
      remaining,
      actual
    };
  });
  const displayedData = timeRange === '4m' ? normalizedData.slice(-4) : normalizedData;
  const useVietnamese = isTetTheme || isChristmasTheme || isNationalDayTheme;

  return (
    <motion.div 
      whileHover={{ y: isTetTheme ? -3 : -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
      className={`group bg-white border-2 border-b-[8px] shadow-sm transition-all duration-300 rounded-[32px] lg:col-span-1 flex flex-col relative overflow-hidden ${
        isTetTheme
          ? 'tet-chart-card border-[#e7c488] border-b-[#c99649] shadow-[0_8px_24px_rgba(153,41,19,0.08)] hover:border-[#d99b44] hover:border-b-[#aa291c] hover:shadow-[0_18px_38px_-10px_rgba(153,41,19,0.18)]'
          : isChristmasTheme
            ? 'border-sky-200 border-b-sky-400 shadow-[0_6px_20px_rgba(14,165,233,0.12)] hover:border-sky-300 hover:border-b-sky-500 hover:shadow-[0_20px_45px_-10px_rgba(14,165,233,0.25)]'
            : isNationalDayTheme
              ? 'border-red-200 border-b-red-300 shadow-[0_4px_12px_rgba(220,38,38,0.04)] hover:border-red-400 hover:border-b-red-500 hover:shadow-[0_20px_40px_-10px_rgba(220,38,38,0.2)]'
              : 'border-slate-200 border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] hover:border-slate-400 hover:border-b-slate-500 hover:shadow-[0_20px_40px_-10px_rgba(148,163,184,0.25)]'
      }`}
    >
      {/* Snow cap on the top left corner */}
      {isChristmasTheme && <SnowCapTopLeft />}

      {/* Tết Đinh Mùi 2027 spring flower garden, swallows & gold corner ornament */}
      {isTetTheme && (
        <>
          <div className="tet-chart-top-accent" aria-hidden="true" />
          <TetPanelGardenAccent />
          <img
            src="/don-loc/xuan/mai-vang.svg"
            alt=""
            decoding="async"
            aria-hidden="true"
            className="pointer-events-none select-none absolute -right-5 -top-4 w-28 opacity-25 rotate-12 transition-transform duration-500 group-hover:rotate-6 group-hover:scale-105"
          />
          <img
            src="/don-loc/xuan/may-xuan.svg"
            alt=""
            decoding="async"
            aria-hidden="true"
            className="pointer-events-none select-none absolute -left-6 -bottom-4 w-32 opacity-20"
          />
        </>
      )}

      <div className="bg-noise rounded-[24px] sm:rounded-[32px]"></div>
      <div className="p-4 sm:p-8 flex flex-col h-full min-h-[340px] sm:min-h-[500px] relative z-10">
        <div className="flex flex-wrap justify-between items-center mb-4 sm:mb-6 gap-3 sm:gap-4">
          
          {isTetTheme ? (
            <div className="inline-flex items-center gap-3 px-4 py-2.5 bg-gradient-to-r from-[#fff3d2] via-[#fffaf0] to-[#ffecc4] border-2 border-[#e7c07c] shadow-2xs rounded-2xl">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#aa291c] via-[#c32b19] to-[#d97706] p-1.5 flex items-center justify-center shadow-xs shrink-0 border border-[#f7c775]">
                <Flower2 className="w-full h-full text-[#fff5d0]" />
              </div>
              <h3 className="text-lg font-black tracking-tight text-[#8c1d13]">
                Biểu Đồ Doanh Thu · Xuân 2027
              </h3>
            </div>
          ) : isChristmasTheme ? (
            <div className="inline-flex items-center gap-3 px-4 py-2.5 bg-gradient-to-r from-sky-50 via-cyan-50 to-blue-50 border-2 border-sky-200/90 shadow-2xs rounded-2xl">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 via-cyan-500 to-blue-600 p-1.5 flex items-center justify-center shadow-xs shrink-0 border border-sky-200">
                <Snowflake className="w-full h-full text-white" />
              </div>
              <h3 className="text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-sky-700 via-blue-700 to-indigo-700">
                Biểu Đồ Doanh Thu Giáng Sinh
              </h3>
            </div>
          ) : isNationalDayTheme ? (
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
            isTetTheme
              ? 'bg-[#fff3d6] border-[#e7c488]'
              : isChristmasTheme
                ? 'bg-sky-50/80 border-sky-200/80'
                : isNationalDayTheme 
                  ? 'bg-red-50/80 border-red-200/80' 
                  : 'bg-slate-100/80 border-slate-200/80'
          }`}>
            <button
              onClick={() => setTimeRange('4m')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all duration-200 cursor-pointer ${
                timeRange === '4m'
                  ? isTetTheme
                    ? 'bg-gradient-to-r from-[#aa291c] to-[#c32b19] text-[#fff6d6] shadow-sm border border-[#f5c876]/70 scale-100'
                    : isChristmasTheme
                      ? 'bg-gradient-to-r from-sky-600 to-blue-600 text-white shadow-sm border border-sky-300/60 scale-100'
                      : isNationalDayTheme 
                        ? 'bg-red-600 text-amber-300 shadow-sm border border-amber-300/50 scale-100'
                        : 'bg-white text-sky-700 shadow-sm border border-slate-200/60 scale-100'
                  : isTetTheme
                    ? 'text-[#7c3a25] hover:text-[#aa291c] hover:bg-[#fffdf6]/80'
                    : isChristmasTheme
                      ? 'text-sky-700 hover:text-sky-950 hover:bg-white/60'
                      : isNationalDayTheme
                        ? 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                        : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'
              }`}
            >
              {useVietnamese ? '4 Tháng Gần Nhất' : 'Last 4 Months'}
            </button>
            <button
              onClick={() => setTimeRange('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all duration-200 cursor-pointer ${
                timeRange === 'all'
                  ? isTetTheme
                    ? 'bg-gradient-to-r from-[#aa291c] to-[#c32b19] text-[#fff6d6] shadow-sm border border-[#f5c876]/70 scale-100'
                    : isChristmasTheme
                      ? 'bg-gradient-to-r from-sky-600 to-blue-600 text-white shadow-sm border border-sky-300/60 scale-100'
                      : isNationalDayTheme 
                        ? 'bg-red-600 text-amber-300 shadow-sm border border-amber-300/50 scale-100'
                        : 'bg-white text-sky-700 shadow-sm border border-slate-200/60 scale-100'
                  : isTetTheme
                    ? 'text-[#7c3a25] hover:text-[#aa291c] hover:bg-[#fffdf6]/80'
                    : isChristmasTheme
                      ? 'text-sky-700 hover:text-sky-950 hover:bg-white/60'
                      : isNationalDayTheme
                        ? 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                        : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'
              }`}
            >
              {useVietnamese ? 'Tất Cả' : 'All Months'}
            </button>
          </div>
        </div>

        <div className="flex-1 w-full min-h-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
            <BarChart data={displayedData} margin={{ top: 10, right: 10, left: isTetTheme ? 0 : -20, bottom: 25 }}>
              <defs>
                <linearGradient id="colorPotential" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={isTetTheme ? "#e09f1f" : isChristmasTheme ? "#38bdf8" : isNationalDayTheme ? "#f59e0b" : "#7dd3fc"} stopOpacity={0.95}/>
                  <stop offset="100%" stopColor={isTetTheme ? "#fae09e" : isChristmasTheme ? "#bae6fd" : isNationalDayTheme ? "#fde68a" : "#bae6fd"} stopOpacity={0.45}/>
                </linearGradient>
                <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={isTetTheme ? "#146554" : isChristmasTheme ? "#0284c7" : isNationalDayTheme ? "#dc2626" : "#34d399"} stopOpacity={0.95}/>
                  <stop offset="100%" stopColor={isTetTheme ? "#6ec4a7" : isChristmasTheme ? "#7dd3fc" : isNationalDayTheme ? "#fca5a5" : "#6ee7b7"} stopOpacity={0.45}/>
                </linearGradient>
                <linearGradient id="colorRemaining" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={isTetTheme ? "#c9331f" : isChristmasTheme ? "#f59e0b" : isNationalDayTheme ? "#fb7185" : "#fbbf24"} stopOpacity={0.95}/>
                  <stop offset="100%" stopColor={isTetTheme ? "#f8a98f" : isChristmasTheme ? "#fde68a" : isNationalDayTheme ? "#fecdd3" : "#fde68a"} stopOpacity={0.45}/>
                </linearGradient>
                <filter id="barGlow">
                  <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>
              <CartesianGrid 
                strokeDasharray="3 3" 
                vertical={false} 
                stroke={isTetTheme ? "#e8c892" : isChristmasTheme ? "#bae6fd" : isNationalDayTheme ? "#fca5a5" : "#E2E8F0"} 
                opacity={isTetTheme ? 0.5 : isChristmasTheme ? 0.35 : isNationalDayTheme ? 0.3 : 0.4} 
              />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ 
                  fill: isTetTheme ? '#7c291b' : isChristmasTheme ? '#0369a1' : isNationalDayTheme ? '#991b1b' : '#475569', 
                  fontSize: 13, 
                  fontWeight: useVietnamese ? 800 : 700 
                }} 
                height={40} 
                dy={12} 
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ 
                  fill: isTetTheme ? '#8a5b42' : isChristmasTheme ? '#0c4a6e' : isNationalDayTheme ? '#7f1d1d' : '#64748b', 
                  fontSize: 13, 
                  fontWeight: useVietnamese ? 600 : 500 
                }} 
                tickFormatter={formatYAxisCurrency} 
                dx={-10} 
              />
              <RechartsTooltip 
                content={<CustomAreaTooltip isTetTheme={isTetTheme} isNationalDayTheme={isNationalDayTheme} isChristmasTheme={isChristmasTheme} />} 
                cursor={{ 
                  fill: isTetTheme ? '#ffefc7' : isChristmasTheme ? '#e0f2fe' : isNationalDayTheme ? '#fef2f2' : '#f0f9ff', 
                  opacity: isTetTheme ? 0.6 : isChristmasTheme ? 0.5 : isNationalDayTheme ? 0.6 : 0.5, 
                  radius: 8 
                }} 
              />
              <Legend 
                verticalAlign="top" 
                height={40} 
                iconType="circle" 
                wrapperStyle={{ 
                  paddingBottom: '24px', 
                  fontSize: '13px', 
                  fontWeight: useVietnamese ? 700 : 600, 
                  color: isTetTheme ? '#74382a' : isChristmasTheme ? '#0369a1' : isNationalDayTheme ? '#991b1b' : '#475569' 
                }} 
              />
              <Bar 
                dataKey="potential" 
                name={useVietnamese ? "Doanh Thu Dự Kiến Đã Dạy" : "Expected (Taught)"} 
                fill="url(#colorPotential)" 
                radius={[8, 8, 0, 0]} 
                maxBarSize={42} 
                minPointSize={6}
                isAnimationActive={true} 
                animationDuration={800} 
                animationEasing="ease-out" 
                filter="url(#barGlow)" 
              />
              <Bar 
                dataKey="remaining" 
                name={useVietnamese ? "Pending Số Tiền Đã Dạy" : "Pending Taught"} 
                fill="url(#colorRemaining)" 
                radius={[8, 8, 0, 0]} 
                maxBarSize={42} 
                minPointSize={6}
                isAnimationActive={true} 
                animationDuration={1000} 
                animationEasing="ease-out" 
                filter="url(#barGlow)" 
              />
              <Bar 
                dataKey="actual" 
                name={useVietnamese ? "Đã Thanh Toán" : "Paid"} 
                fill="url(#colorActual)" 
                radius={[8, 8, 0, 0]} 
                maxBarSize={42} 
                minPointSize={6}
                isAnimationActive={true} 
                animationDuration={1200} 
                animationEasing="ease-out" 
                filter="url(#barGlow)" 
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
}

export default React.memo(RevenueTrendChart);
