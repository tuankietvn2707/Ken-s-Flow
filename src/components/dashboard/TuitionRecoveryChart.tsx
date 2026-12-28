import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip as RechartsTooltip } from 'recharts';
import { motion } from 'motion/react';
import { TrendingUp, Snowflake, Flower2 } from 'lucide-react';
import { formatVND } from '../../types';
import { SharpStar } from './NationalDayThemeBanner';
import { ChristmasSubStyle } from './ChristmasThemeBanner';
import { SnowCapTopLeft } from './SnowCap';
import { TetPanelGardenAccent } from './TetBentoDecor';

interface TuitionRecoveryChartProps {
  selectedMonth: string;
  hasClients: boolean;
  tongTienCoTheThu: number;
  soTienThanhToan: number;
  choThanhToan: number;
  soTienCoTheThuConLai: number;
  totalMonthlyIncome: number;
  selectedMonthNetSalary: number;
  isTetTheme?: boolean;
  isNationalDayTheme?: boolean;
  isChristmasTheme?: boolean;
  christmasSubStyle?: ChristmasSubStyle;
}

function TuitionRecoveryChart({
  selectedMonth,
  hasClients,
  tongTienCoTheThu,
  soTienThanhToan,
  choThanhToan,
  soTienCoTheThuConLai,
  totalMonthlyIncome,
  selectedMonthNetSalary,
  isTetTheme = false,
  isNationalDayTheme = false,
  isChristmasTheme = false
}: TuitionRecoveryChartProps) {
  const remainingExpectedValue =
    soTienCoTheThuConLai > 0
      ? soTienCoTheThuConLai
      : tongTienCoTheThu > 0 && soTienThanhToan === 0 && choThanhToan === 0
        ? tongTienCoTheThu
        : 0;

  const donutData = isTetTheme
    ? [
        { name: 'Số tiền đã thanh toán', value: soTienThanhToan > 0 ? soTienThanhToan : 0, fill: '#146554' },
        { name: 'Pending số tiền đã dạy', value: choThanhToan > 0 ? choThanhToan : 0, fill: '#c9331f' },
        { name: 'Dự kiến số tiền có thể dạy trong tháng', value: remainingExpectedValue, fill: '#efc678' }
      ]
    : isChristmasTheme
      ? [
          { name: 'Số tiền đã thanh toán', value: soTienThanhToan > 0 ? soTienThanhToan : 0, fill: '#0284c7' },
          { name: 'Pending số tiền đã dạy', value: choThanhToan > 0 ? choThanhToan : 0, fill: '#38bdf8' },
          { name: 'Dự kiến số tiền có thể dạy trong tháng', value: remainingExpectedValue, fill: '#bae6fd' }
        ]
      : [
          { name: isNationalDayTheme ? 'Số tiền đã thanh toán' : 'Paid', value: soTienThanhToan > 0 ? soTienThanhToan : 0, fill: isNationalDayTheme ? '#dc2626' : '#10b981' },
          { name: isNationalDayTheme ? 'Pending số tiền đã dạy' : 'Pending (Đã dạy)', value: choThanhToan > 0 ? choThanhToan : 0, fill: isNationalDayTheme ? '#f59e0b' : '#38bdf8' },
          { name: isNationalDayTheme ? 'Dự kiến số tiền có thể dạy trong tháng' : 'Expected in month', value: remainingExpectedValue, fill: isNationalDayTheme ? '#fbbf24' : '#e2e8f0' }
        ];

  const monthNum = selectedMonth.split('-')[1];
  const yearNum = selectedMonth.split('-')[0];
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
            src="/don-loc/xuan/dao-hong.svg"
            alt=""
            decoding="async"
            aria-hidden="true"
            className="pointer-events-none select-none absolute -right-4 -top-4 w-28 opacity-25 -rotate-12 transition-transform duration-500 group-hover:rotate-0 group-hover:scale-105"
          />
          <img
            src="/don-loc/xuan/quat.svg"
            alt=""
            decoding="async"
            aria-hidden="true"
            className="pointer-events-none select-none absolute -left-5 top-36 w-20 opacity-12 -rotate-12"
          />
        </>
      )}

      <div className="bg-noise rounded-[24px] sm:rounded-[32px]"></div>
      <div className="p-4 sm:p-8 flex-1 min-h-[380px] sm:min-h-[500px] flex flex-col relative z-10">
        <div className="flex justify-between items-center mb-4 sm:mb-8 gap-3 sm:gap-4 flex-wrap">
          {isTetTheme ? (
            <div className="inline-flex items-center gap-3 px-4 py-2.5 bg-gradient-to-r from-[#fff3d2] via-[#fffaf0] to-[#ffecc4] border-2 border-[#e7c07c] shadow-2xs rounded-2xl">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#146554] via-[#177865] to-[#d97706] p-1.5 flex items-center justify-center shadow-xs shrink-0 border border-[#f7c775]">
                <Flower2 className="w-full h-full text-[#fff5d0]" />
              </div>
              <h3 className="text-lg font-black tracking-tight text-[#8c1d13]">
                {hasClients ? 'Thu Hồi Doanh Thu · Xuân 2027' : 'Thu Hồi Học Phí · Xuân 2027'}
              </h3>
            </div>
          ) : isChristmasTheme ? (
            <div className="inline-flex items-center gap-3 px-4 py-2.5 bg-gradient-to-r from-sky-50 via-cyan-50 to-blue-50 border-2 border-sky-200/90 shadow-2xs rounded-2xl">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 via-cyan-500 to-blue-600 p-1.5 flex items-center justify-center shadow-xs shrink-0 border border-sky-200">
                <Snowflake className="w-full h-full text-white" />
              </div>
              <h3 className="text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-sky-700 via-blue-700 to-indigo-700">
                {hasClients ? 'Thu Hồi Doanh Thu (Giáng Sinh)' : 'Thu Hồi Học Phí (Giáng Sinh)'}
              </h3>
            </div>
          ) : isNationalDayTheme ? (
            <div className="inline-flex items-center gap-3 px-4 py-2.5 bg-gradient-to-r from-red-50 via-amber-50 to-rose-50 border-2 border-red-200/90 shadow-2xs rounded-2xl">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-red-600 via-rose-600 to-amber-500 p-1.5 flex items-center justify-center shadow-xs shrink-0 border border-amber-300/60">
                <SharpStar className="w-full h-full text-amber-300 fill-amber-300" />
              </div>
              <h3 className="text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-red-800 via-amber-700 to-rose-800">
                {hasClients ? 'Thu Hồi Doanh Thu (2/9)' : 'Thu Hồi Học Phí (2/9)'}
              </h3>
            </div>
          ) : (
            <div className="inline-flex items-center gap-3 px-4 py-2.5 bg-gradient-to-r from-slate-50 via-blue-50/60 to-slate-50/40 border-2 border-slate-200/90 shadow-2xs rounded-2xl">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 p-1.5 flex items-center justify-center shadow-xs shrink-0 border border-white/50">
                <TrendingUp className="w-full h-full text-white" />
              </div>
              <h3 className="text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-slate-700 via-slate-800 to-slate-900">
                {hasClients ? 'Thu Hồi Doanh Thu' : 'Thu Hồi Học Phí'}
              </h3>
            </div>
          )}
          <div className={`${
            isTetTheme
              ? 'bg-[#fff3d6] text-[#9b2116] border-[#e7ae5e]'
              : isChristmasTheme 
                ? 'bg-sky-50 text-sky-800 border-sky-200'
                : isNationalDayTheme 
                  ? 'bg-red-50 text-red-800 border-red-200' 
                  : 'bg-slate-50 text-slate-700 border-slate-200'
          } text-xs font-black px-3.5 py-2 rounded-xl border-2 shadow-2xs flex items-center gap-1.5`}>
            {isTetTheme && <Flower2 className="w-3.5 h-3.5 text-[#c32b19]" />}
            {isChristmasTheme && <Snowflake className="w-3.5 h-3.5 text-sky-500" />}
            {isNationalDayTheme && <SharpStar className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />}
            <span>Tháng {monthNum}/{yearNum}</span>
          </div>
        </div>
        
        <div className="flex-1 relative flex justify-center items-center py-3 sm:py-6 min-h-[200px] sm:min-h-[260px]">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ scale: 1.02 }}
            className="w-[175px] h-[175px] sm:w-[220px] sm:h-[220px] relative cursor-pointer"
          >
            {isTetTheme && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-3 rounded-full border border-dashed border-[#e7ae5e]/70 bg-radial from-[#fff5d6]/65 via-transparent to-transparent"
              />
            )}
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
                    border: isTetTheme
                      ? '2px solid #e7ae5e'
                      : isChristmasTheme
                        ? '2px solid rgba(56,189,248,0.4)'
                        : isNationalDayTheme
                          ? '2px solid rgba(239,68,68,0.3)'
                          : '2px solid rgba(148,163,184,0.3)', 
                    backgroundColor: isTetTheme ? 'rgba(255,253,246,0.97)' : 'rgba(255,255,255,0.95)', 
                    backdropFilter: 'blur(10px)', 
                    boxShadow: isTetTheme
                      ? '0 12px 36px rgba(153,41,19,0.16)'
                      : isChristmasTheme
                        ? '0 12px 40px rgba(14,165,233,0.18)'
                        : isNationalDayTheme
                          ? '0 12px 40px rgba(220,38,38,0.15)'
                          : '0 12px 40px rgba(0,0,0,0.1)', 
                    padding: '12px 16px', 
                    fontWeight: 700 
                  }}
                  itemStyle={{ color: isTetTheme ? '#74382a' : isChristmasTheme ? '#0369a1' : isNationalDayTheme ? '#991b1b' : '#334155' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className={`text-5xl leading-none font-extrabold tracking-tighter drop-shadow-sm ${
                isTetTheme ? 'text-[#9b2116]' : isChristmasTheme ? 'text-sky-950' : isNationalDayTheme ? 'text-red-700' : 'text-slate-800'
              }`}>
                {(tongTienCoTheThu > 0 ? (soTienThanhToan / tongTienCoTheThu) * 100 : 0).toFixed(0)}%
              </span>
              <span className={`text-[0.65rem] font-black uppercase tracking-[0.25em] mt-3 opacity-90 flex items-center gap-1 ${
                isTetTheme ? 'text-[#97500e]' : isChristmasTheme ? 'text-sky-600' : isNationalDayTheme ? 'text-amber-600' : 'text-slate-500'
              }`}>
                {isTetTheme && <Flower2 className="w-2.5 h-2.5 text-[#c32b19]" />}
                {isChristmasTheme && <Snowflake className="w-2.5 h-2.5 text-sky-500 animate-spin" style={{ animationDuration: '8s' }} />}
                {isNationalDayTheme && <SharpStar className="w-2.5 h-2.5 text-amber-500 fill-amber-400" />}
                <span>Hoàn thành</span>
              </span>
            </div>
          </motion.div>
        </div>
        
        <div className={`mt-4 sm:mt-8 border-2 border-b-[5px] rounded-[20px] sm:rounded-[24px] p-4 sm:p-6 shadow-2xs ${
          isTetTheme
            ? 'bg-[#fff8e7] border-[#e7c488] border-b-[#d4a45a]'
            : isChristmasTheme
              ? 'bg-sky-50/50 border-sky-200 border-b-sky-300'
              : isNationalDayTheme 
                ? 'bg-red-50/50 border-red-200 border-b-red-300' 
                : 'bg-slate-50/50 border-slate-200 border-b-slate-300'
        }`}>
          <div className={`flex justify-between items-center pb-3.5 sm:pb-5 border-b-2 mb-3.5 sm:mb-5 ${
            isTetTheme ? 'border-[#eed3a3]' : isChristmasTheme ? 'border-sky-200/60' : isNationalDayTheme ? 'border-red-200/60' : 'border-slate-200/60'
          }`}>
            <div>
              <span className={`text-[0.8rem] font-extrabold uppercase tracking-widest font-mono flex items-center gap-1.5 ${
                isTetTheme ? 'text-[#8c1d13]' : isChristmasTheme ? 'text-sky-800' : isNationalDayTheme ? 'text-red-800' : 'text-slate-700'
              }`}>
                {isTetTheme && <Flower2 className="w-3.5 h-3.5 text-[#c32b19]" />}
                {isChristmasTheme && <Snowflake className="w-3.5 h-3.5 text-sky-500" />}
                {isNationalDayTheme && <SharpStar className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />}
                <span>Dự Kiến Trong Tháng</span>
              </span>
              <span className={`block text-[11px] font-semibold mt-0.5 ${isTetTheme ? 'text-[#8f6c52]' : 'text-slate-400'}`}>
                Số tiền có thể dạy trong tháng
              </span>
            </div>
            <span className={`font-black text-xl tracking-tight tabular-nums ${isTetTheme ? 'text-[#5b2416]' : 'text-slate-900'}`}>
              {formatVND(tongTienCoTheThu)}
            </span>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between group/item">
              <div className="flex items-center gap-3 w-1/2">
                <div className={`w-3.5 h-3.5 rounded-full ${
                  isTetTheme
                    ? 'bg-[#146554] border border-[#0d4a3d]/30'
                    : isChristmasTheme 
                      ? 'bg-[#0284c7] border border-sky-500/30' 
                      : isNationalDayTheme 
                        ? 'bg-[#dc2626] border border-red-500/30' 
                        : 'bg-[#10b981] border border-emerald-500/30'
                }`}></div>
                <span className={`text-sm font-bold truncate ${isTetTheme ? 'text-[#613b2c]' : 'text-slate-700'}`}>
                  {useVietnamese ? 'Số tiền đã thanh toán' : 'Paid'}
                </span>
              </div>
              <span className={`font-extrabold text-right w-1/2 tabular-nums ${
                isTetTheme ? 'text-[#146554]' : isChristmasTheme ? 'text-sky-700' : isNationalDayTheme ? 'text-red-700' : 'text-emerald-700'
              }`}>{formatVND(soTienThanhToan)}</span>
            </div>
            <div className="flex items-center justify-between group/item">
              <div className="flex items-center gap-3 w-1/2">
                <div className={`w-3.5 h-3.5 rounded-full ${
                  isTetTheme
                    ? 'bg-[#c9331f] border border-[#8f1d10]/30'
                    : isChristmasTheme 
                      ? 'bg-[#38bdf8] border border-sky-400/30' 
                      : isNationalDayTheme 
                        ? 'bg-[#f59e0b] border border-amber-500/30' 
                        : 'bg-[#38bdf8] border border-sky-500/30'
                }`}></div>
                <span className={`text-sm font-bold truncate ${isTetTheme ? 'text-[#613b2c]' : 'text-slate-700'}`}>
                  {useVietnamese ? 'Pending số tiền đã dạy' : 'Pending taught'}
                </span>
              </div>
              <span className={`font-extrabold text-right w-1/2 tabular-nums ${
                isTetTheme ? 'text-[#b22819]' : isChristmasTheme ? 'text-sky-600' : isNationalDayTheme ? 'text-amber-700' : 'text-sky-700'
              }`}>{formatVND(choThanhToan)}</span>
            </div>
            <div className="flex items-center justify-between group/item">
              <div className="flex items-center gap-3 w-1/2">
                <div className={`w-3.5 h-3.5 rounded-full ${
                  isTetTheme
                    ? 'bg-[#efc678] border border-[#c89235]/40'
                    : isChristmasTheme 
                      ? 'bg-[#bae6fd] border border-sky-300/50' 
                      : isNationalDayTheme 
                        ? 'bg-[#fbbf24] border border-yellow-500/30' 
                        : 'bg-[#e2e8f0] border border-slate-300/50'
                }`}></div>
                <span className={`text-sm font-bold truncate ${isTetTheme ? 'text-[#613b2c]' : 'text-slate-700'}`}>
                  {useVietnamese ? 'Dự kiến có thể dạy thêm' : 'Remaining expected'}
                </span>
              </div>
              <span className={`font-extrabold text-right w-1/2 tabular-nums ${
                isTetTheme ? 'text-[#97500e]' : isChristmasTheme ? 'text-sky-800' : isNationalDayTheme ? 'text-amber-800' : 'text-slate-600'
              }`}>{formatVND(soTienCoTheThuConLai)}</span>
            </div>
          </div>
        </div>

        <div className={`mt-4 border-2 border-b-[5px] rounded-[24px] p-6 shadow-2xs relative overflow-hidden group/income ${
          isTetTheme
            ? 'bg-gradient-to-br from-[#fff0cc] via-[#fff8e6] to-[#e7f4ec] border-[#e7ae5e] border-b-[#c98f3a]'
            : isChristmasTheme
              ? 'bg-gradient-to-br from-sky-500/15 via-cyan-500/10 to-blue-500/10 border-sky-300/80 border-b-sky-400'
              : isNationalDayTheme 
                ? 'bg-gradient-to-br from-red-500/10 via-amber-500/10 to-rose-500/10 border-red-300/80 border-b-red-400'
                : 'bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-sky-500/10 border-indigo-200/80 border-b-indigo-300'
        }`}>
          {isTetTheme ? (
            <img
              src="/don-loc/xuan/vang.svg"
              alt=""
              decoding="async"
              aria-hidden="true"
              className="pointer-events-none select-none absolute -right-2 -top-2 w-20 opacity-20 rotate-6 transition-transform group-hover/income:scale-110 duration-700"
            />
          ) : (
            <div className={`absolute -right-6 -top-6 w-24 h-24 transform rotate-12 transition-transform group-hover/income:scale-110 duration-700 pointer-events-none ${
              isChristmasTheme ? 'text-sky-200/40' : isNationalDayTheme ? 'text-red-200/40' : 'text-indigo-200/40'
            }`}>
              <TrendingUp className={`w-full h-full ${
                isChristmasTheme ? 'text-sky-400' : isNationalDayTheme ? 'text-red-400' : 'text-indigo-400'
              }`} />
            </div>
          )}
          <div className="relative z-10">
            <div className={`flex justify-between items-center pb-4 border-b-2 mb-4 ${
              isTetTheme ? 'border-[#ebd09c]' : isChristmasTheme ? 'border-sky-200/60' : isNationalDayTheme ? 'border-red-200/60' : 'border-indigo-200/60'
            }`}>
              <div className="flex items-center gap-2.5">
                <div className={`p-2 border-2 rounded-xl shadow-xs ${
                  isTetTheme
                    ? 'bg-gradient-to-br from-[#aa291c] to-[#c32b19] border-[#f5c876]'
                    : isChristmasTheme
                      ? 'bg-white border-sky-200'
                      : isNationalDayTheme
                        ? 'bg-white border-red-200'
                        : 'bg-white border-indigo-200'
                }`}>
                  <TrendingUp className={`w-4 h-4 ${
                    isTetTheme ? 'text-[#ffe8a8]' : isChristmasTheme ? 'text-sky-600' : isNationalDayTheme ? 'text-red-600' : 'text-indigo-600'
                  }`} />
                </div>
                <span className={`text-[0.8rem] font-extrabold uppercase tracking-widest font-mono ${
                  isTetTheme ? 'text-[#8c1d13]' : isChristmasTheme ? 'text-sky-900' : isNationalDayTheme ? 'text-red-900' : 'text-indigo-900'
                }`}>Tổng Thu Nhập</span>
              </div>
              <span className={`font-black text-2xl tracking-tight tabular-nums ${
                isTetTheme ? 'text-[#9b2116]' : isChristmasTheme ? 'text-sky-700' : isNationalDayTheme ? 'text-red-700' : 'text-indigo-700'
              }`}>{formatVND(totalMonthlyIncome)}</span>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${
                    isTetTheme ? 'bg-[#aa291c]' : isChristmasTheme ? 'bg-sky-600' : isNationalDayTheme ? 'bg-red-600' : 'bg-indigo-600'
                  }`}></span>
                  <span className={`font-bold text-xs uppercase tracking-wider ${isTetTheme ? 'text-[#6d4531]' : 'text-slate-700'}`}>Lương Thực Nhận</span>
                </div>
                <span className={`font-extrabold text-sm tabular-nums ${isTetTheme ? 'text-[#5b2416]' : 'text-slate-800'}`}>{formatVND(selectedMonthNetSalary)}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${
                    isTetTheme ? 'bg-[#146554]' : isChristmasTheme ? 'bg-cyan-500' : isNationalDayTheme ? 'bg-amber-500' : 'bg-purple-500'
                  }`}></span>
                  <span className={`font-bold text-xs uppercase tracking-wider ${isTetTheme ? 'text-[#6d4531]' : 'text-slate-700'}`}>
                    {hasClients ? 'Học Phí Thu Thực Tế' : 'Gia Sư Thu Thực Tế'}
                  </span>
                </div>
                <span className={`font-extrabold text-sm tabular-nums ${isTetTheme ? 'text-[#146554]' : 'text-slate-800'}`}>{formatVND(soTienThanhToan)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default React.memo(TuitionRecoveryChart);
