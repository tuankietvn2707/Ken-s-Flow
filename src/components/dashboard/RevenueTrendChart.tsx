import React from 'react';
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

interface RevenueTrendChartProps {
  data: Array<{
    name: string;
    actual: number;
    potential: number;
    remaining: number;
  }>;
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

const CustomAreaTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const actual = payload.find((p: any) => p.dataKey === 'actual')?.value || 0;
    const potential = payload.find((p: any) => p.dataKey === 'potential')?.value || 0;
    const remaining = potential - actual;

    return (
      <div className="bg-white p-5 border border-slate-200/80 shadow-[0_4px_20px_rgba(0,0,0,0.08)] ring-1 ring-slate-100/50 rounded-2xl min-w-[220px]">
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

export default function RevenueTrendChart({ data }: RevenueTrendChartProps) {
  return (
    <div className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300/90 shadow-[0_4px_12px_rgba(0,0,0,0.02)] rounded-[32px] lg:col-span-1 flex flex-col hover:-translate-y-1 hover:border-slate-300 hover:border-b-slate-400 hover:shadow-[0_16px_36px_rgba(0,0,0,0.04)] transition-all duration-300 relative overflow-hidden">
      <div className="bg-noise rounded-[32px]"></div>
      <div className="p-8 flex flex-col h-full min-h-[500px] relative z-10">
        <h3 className="text-xl font-black text-slate-800 tracking-tight mb-8 flex items-center gap-2">
          <span className="p-2 bg-sky-50 border-2 border-sky-100 rounded-xl text-sky-500 text-sm">📈</span>
          Revenue Trend
        </h3>
        <div className="flex-1 w-full min-h-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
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
  );
}
