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
    { name: 'Paid Amount', value: soTienThanhToan > 0 ? soTienThanhToan : 0, fill: '#10b981' }, // Emerald 500
    { name: 'Pending Payment', value: choThanhToan > 0 ? choThanhToan : 0, fill: '#f59e0b' }, // Amber 500
    { name: 'Remaining Collectible', value: soTienCoTheThuConLai > 0 ? soTienCoTheThuConLai : 0, fill: '#38bdf8' } // Sky 400
  ];

  const monthNum = selectedMonth.split('-')[1];
  const yearNum = selectedMonth.split('-')[0];

  return (
    <motion.div 
      whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
      className="group bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] hover:border-slate-400 hover:border-b-slate-500 hover:shadow-[0_20px_40px_-10px_rgba(148,163,184,0.25)] transition-shadow transition-colors duration-300 rounded-[32px] lg:col-span-1 flex flex-col relative overflow-hidden"
    >
      <div className="bg-noise rounded-[32px]"></div>
      <div className="p-8 flex-1 min-h-[500px] flex flex-col relative z-10">
        <div className="flex justify-between items-center mb-8 gap-4 flex-wrap">
          <div className="inline-flex items-center gap-3 px-4 py-2.5 bg-gradient-to-r from-emerald-50 via-teal-50/60 to-cyan-50/40 border-2 border-emerald-200/90 shadow-2xs rounded-2xl">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 p-1.5 flex items-center justify-center shadow-xs shrink-0 border border-white/50">
              <svg className="w-full h-full text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" strokeOpacity="0.4" />
                <path d="M12 3a9 9 0 0 1 9 9" />
              </svg>
            </div>
            <h3 className="text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-800">
              {hasClients ? 'Revenue Recovery' : 'Tuition Recovery'}
            </h3>
          </div>
          <div className="bg-sky-50 text-sky-700 text-xs font-black px-3.5 py-2 rounded-xl border-2 border-sky-150 shadow-2xs">
            Month {monthNum}, {yearNum}
          </div>
        </div>
        
        <div className="flex-1 relative flex justify-center items-center py-6 min-h-[260px]">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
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
                  contentStyle={{ 
                    borderRadius: '20px', 
                    border: '1px solid rgba(255,255,255,0.6)', 
                    backgroundColor: 'rgba(255,255,255,0.9)', 
                    backdropFilter: 'blur(10px)', 
                    boxShadow: '0 12px 40px rgba(14,165,233,0.15)', 
                    padding: '12px 16px', 
                    fontWeight: 600 
                  }}
                  itemStyle={{ color: '#0c4a6e' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-5xl leading-none font-extrabold text-slate-800 tracking-tighter drop-shadow-sm">
                {(tongTienCoTheThu > 0 ? (soTienThanhToan / tongTienCoTheThu) * 100 : 0).toFixed(0)}%
              </span>
              <span className="text-[0.65rem] font-bold text-slate-500 uppercase tracking-[0.25em] mt-3 opacity-60">
                Completed
              </span>
            </div>
          </motion.div>
        </div>
        
        <div className="mt-8 bg-slate-50/70 border-2 border-slate-200 border-b-[5px] border-b-slate-300 rounded-[24px] p-6 shadow-2xs">
          <div className="flex justify-between items-center pb-5 border-b-2 border-slate-200/60 mb-5">
            <span className="text-[0.8rem] font-extrabold text-slate-500 uppercase tracking-widest font-mono">Expected Revenue</span>
            <span className="font-black text-xl text-slate-800 tracking-tight">{formatVND(tongTienCoTheThu)}</span>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between group/item">
              <div className="flex items-center gap-3 w-1/2">
                <div className="w-3.5 h-3.5 rounded-full bg-[#10b981] border border-emerald-500/30"></div>
                <span className="text-sm font-bold text-slate-600 truncate">Paid</span>
              </div>
              <span className="font-extrabold text-slate-800 text-right w-1/2">{formatVND(soTienThanhToan)}</span>
            </div>
            <div className="flex items-center justify-between group/item">
              <div className="flex items-center gap-3 w-1/2">
                <div className="w-3.5 h-3.5 rounded-full bg-[#f59e0b] border border-amber-500/30"></div>
                <span className="text-sm font-bold text-slate-600 truncate">Pending</span>
              </div>
              <span className="font-extrabold text-slate-800 text-right w-1/2">{formatVND(choThanhToan)}</span>
            </div>
            <div className="flex items-center justify-between group/item">
              <div className="flex items-center gap-3 w-1/2">
                <div className="w-3.5 h-3.5 rounded-full bg-[#38bdf8] border border-sky-500/30"></div>
                <span className="text-sm font-bold text-slate-600 truncate">Collectible</span>
              </div>
              <span className="font-extrabold text-slate-800 text-right w-1/2">{formatVND(soTienCoTheThuConLai)}</span>
            </div>
          </div>
        </div>

        <div className="mt-4 bg-gradient-to-br from-emerald-50/50 to-emerald-100/10 border-2 border-emerald-200/60 border-b-[5px] border-b-emerald-200 rounded-[24px] p-6 shadow-2xs relative overflow-hidden group/income">
          <div className="absolute -right-6 -top-6 text-emerald-200/30 w-24 h-24 transform rotate-12 transition-transform group-hover/income:scale-110 duration-700 pointer-events-none">
            <TrendingUp className="w-full h-full" />
          </div>
          <div className="relative z-10">
            <div className="flex justify-between items-center pb-4 border-b-2 border-emerald-100/60 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-white border-2 border-emerald-100 rounded-xl shadow-xs">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                </div>
                <span className="text-[0.8rem] font-extrabold text-emerald-800 uppercase tracking-widest font-mono">Total Income</span>
              </div>
              <span className="font-black text-2xl text-emerald-600 tracking-tight">{formatVND(totalMonthlyIncome)}</span>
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
                  <span className="text-slate-600 font-medium text-xs uppercase tracking-wider">
                    {hasClients ? 'Tuition & Fees (Paid)' : 'Tutor (Paid)'}
                  </span>
                </div>
                <span className="font-bold text-slate-700 text-sm">{formatVND(soTienThanhToan)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
