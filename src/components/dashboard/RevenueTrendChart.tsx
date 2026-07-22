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
      <div className="bg-white p-4 border border-[rgba(0,0,0,0.08)] shadow-[0_4px_24px_rgba(0,0,0,0.04)] rounded-xl min-w-[200px]">
        <p className="font-semibold text-neutral-800 mb-3 tracking-tight text-xs">{label}</p>
        <div className="space-y-2">
          <div className="flex justify-between items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#0071E3]"></span>
              <span className="text-neutral-500 font-medium">Expected</span>
            </span>
            <span className="font-semibold text-neutral-800 tabular-nums">{formatVND(potential)}</span>
          </div>
          <div className="flex justify-between items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#24B35F]"></span>
              <span className="text-neutral-500 font-medium">Paid</span>
            </span>
            <span className="font-semibold text-neutral-800 tabular-nums">{formatVND(actual)}</span>
          </div>
          <div className="flex justify-between items-center gap-4 text-xs pt-2 border-t border-neutral-100">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#FF9500]"></span>
              <span className="text-neutral-500 font-medium">Pending</span>
            </span>
            <span className="font-semibold text-neutral-800 tabular-nums">{formatVND(remaining)}</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

export default function RevenueTrendChart({ data }: RevenueTrendChartProps) {
  return (
    <div className="bg-white border border-[rgba(0,0,0,0.08)] shadow-[0_4px_20px_rgba(0,0,0,0.02)] rounded-[18px] lg:col-span-1 flex flex-col hover:border-neutral-300 transition-all duration-300 relative overflow-hidden">
      <div className="p-6 flex flex-col h-full min-h-[460px] relative z-10">
        <h3 className="text-sm font-semibold text-neutral-800 tracking-tight mb-6 flex items-center gap-2">
          <span className="p-1 bg-[#F5F5F7] rounded-md text-xs">📈</span>
          Revenue Trend
        </h3>
        <div className="flex-1 w-full min-h-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorPotential" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0071E3" stopOpacity={0.85}/>
                  <stop offset="100%" stopColor="#0071E3" stopOpacity={0.35}/>
                </linearGradient>
                <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#24B35F" stopOpacity={0.85}/>
                  <stop offset="100%" stopColor="#24B35F" stopOpacity={0.35}/>
                </linearGradient>
                <linearGradient id="colorRemaining" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF9500" stopOpacity={0.85}/>
                  <stop offset="100%" stopColor="#FF9500" stopOpacity={0.35}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E5EA" opacity={0.5} />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#8E8E93', fontSize: 11, fontWeight: 500 }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#8E8E93', fontSize: 11, fontWeight: 500 }} tickFormatter={formatYAxisCurrency} dx={-5} />
              <RechartsTooltip content={<CustomAreaTooltip />} cursor={{ fill: '#F5F5F7', opacity: 0.4, radius: 4 }} />
              <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ paddingBottom: '16px', fontSize: '11px', fontWeight: 500, color: '#1D1D1F' }} />
              <Bar dataKey="potential" name="Expected" fill="url(#colorPotential)" radius={[4, 4, 0, 0]} maxBarSize={32} />
              <Bar dataKey="actual" name="Paid" fill="url(#colorActual)" radius={[4, 4, 0, 0]} maxBarSize={32} />
              <Bar dataKey="remaining" name="Pending" fill="url(#colorRemaining)" radius={[4, 4, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
