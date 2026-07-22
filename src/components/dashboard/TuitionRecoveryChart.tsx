import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip as RechartsTooltip } from 'recharts';
import { motion } from 'motion/react';
import { TrendingUp } from 'lucide-react';
import { formatVND } from '../../types';

interface TuitionRecoveryChartProps {
  selectedMonth: string;
  hasClients: boolean;
  tongTienCoTheThu: number;
  soTienThanhToan: number;
  choThanhToan: number;
  soTienCoTheThuConLai: number;
  totalMonthlyIncome: number;
  selectedMonthNetSalary: number;
}

export default function TuitionRecoveryChart({
  selectedMonth,
  hasClients,
  tongTienCoTheThu,
  soTienThanhToan,
  choThanhToan,
  soTienCoTheThuConLai,
  totalMonthlyIncome,
  selectedMonthNetSalary
}: TuitionRecoveryChartProps) {
  const donutData = [
    { name: 'Paid Amount', value: soTienThanhToan > 0 ? soTienThanhToan : 0, fill: '#24B35F' }, 
    { name: 'Pending Payment', value: choThanhToan > 0 ? choThanhToan : 0, fill: '#FF9500' }, 
    { name: 'Remaining Collectible', value: soTienCoTheThuConLai > 0 ? soTienCoTheThuConLai : 0, fill: '#0071E3' }
  ];

  const monthNum = selectedMonth.split('-')[1];
  const yearNum = selectedMonth.split('-')[0];

  return (
    <div className="bg-white border border-[rgba(0,0,0,0.08)] shadow-[0_4px_20px_rgba(0,0,0,0.02)] rounded-[18px] lg:col-span-1 flex flex-col hover:border-neutral-300 transition-all duration-300 relative overflow-hidden">
      <div className="p-6 flex-1 min-h-[460px] flex flex-col relative z-10">
        <div className="flex justify-between items-center mb-6 gap-4">
          <h3 className="text-sm font-semibold text-neutral-800 tracking-tight flex items-center gap-2">
            <span className="p-1 bg-[#F5F5F7] rounded-md text-xs">📊</span>
            {hasClients ? 'Revenue Recovery' : 'Tuition Recovery'}
          </h3>
          <div className="text-[11px] font-semibold text-[#86868B]">
            Month {monthNum}, {yearNum}
          </div>
        </div>
        
        <div className="flex-1 relative flex justify-center items-center py-4 min-h-[220px]">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="w-[180px] h-[180px] relative"
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  cx="50%"
                  cy="50%"
                  innerRadius="75%"
                  outerRadius="100%"
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                  cornerRadius={4}
                  isAnimationActive={true}
                  animationBegin={100}
                  animationDuration={800}
                  animationEasing="ease-out"
                >
                  {donutData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <RechartsTooltip 
                  formatter={(value: number) => formatVND(value)}
                  contentStyle={{ 
                    borderRadius: '12px', 
                    border: '1px solid rgba(0,0,0,0.08)', 
                    backgroundColor: 'rgba(255,255,255,0.96)', 
                    boxShadow: '0 4px 20px rgba(0,0,0,0.04)', 
                    padding: '8px 12px', 
                    fontSize: '11px',
                    fontWeight: 500 
                  }}
                  itemStyle={{ color: '#1D1D1F' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-3xl leading-none font-semibold text-neutral-800 tracking-tighter">
                {(tongTienCoTheThu > 0 ? (soTienThanhToan / tongTienCoTheThu) * 100 : 0).toFixed(0)}%
              </span>
              <span className="text-[9px] font-semibold text-neutral-400 uppercase tracking-widest mt-1.5">
                Completed
              </span>
            </div>
          </motion.div>
        </div>
        
        <div className="mt-4 bg-neutral-50/50 border border-[rgba(0,0,0,0.06)] rounded-xl p-4 space-y-3">
          <div className="flex justify-between items-center pb-2 border-b border-neutral-100 mb-2">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Expected Revenue</span>
            <span className="font-semibold text-sm text-neutral-800 tracking-tight">{formatVND(tongTienCoTheThu)}</span>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#24B35F]"></div>
                <span className="text-xs font-medium text-neutral-600">Paid</span>
              </div>
              <span className="font-semibold text-xs text-neutral-800">{formatVND(soTienThanhToan)}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#FF9500]"></div>
                <span className="text-xs font-medium text-neutral-600">Pending</span>
              </div>
              <span className="font-semibold text-xs text-neutral-800">{formatVND(choThanhToan)}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#0071E3]"></div>
                <span className="text-xs font-medium text-neutral-600">Collectible</span>
              </div>
              <span className="font-semibold text-xs text-neutral-800">{formatVND(soTienCoTheThuConLai)}</span>
            </div>
          </div>
        </div>

        <div className="mt-3 bg-neutral-50/20 border border-[rgba(0,0,0,0.06)] rounded-xl p-4 relative overflow-hidden group/income">
          <div className="relative z-10">
            <div className="flex justify-between items-center pb-2.5 border-b border-neutral-100 mb-2.5">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-white border border-[rgba(0,0,0,0.06)] rounded-lg">
                  <TrendingUp className="w-3.5 h-3.5 text-neutral-600" />
                </div>
                <span className="text-xs font-semibold text-neutral-800 uppercase tracking-wider">Total Income</span>
              </div>
              <span className="font-semibold text-base text-[#24B35F] tracking-tight">{formatVND(totalMonthlyIncome)}</span>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-neutral-400"></span>
                  <span className="text-neutral-500 font-medium text-[10px] uppercase tracking-wider">Net Salary</span>
                </div>
                <span className="font-semibold text-neutral-700 text-xs">{formatVND(selectedMonthNetSalary)}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-neutral-400"></span>
                  <span className="text-neutral-500 font-medium text-[10px] uppercase tracking-wider">
                    {hasClients ? 'Fees (Paid)' : 'Tutor (Paid)'}
                  </span>
                </div>
                <span className="font-semibold text-neutral-700 text-xs">{formatVND(soTienThanhToan)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
