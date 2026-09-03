import React, { useState, useMemo, useCallback, Profiler, ProfilerOnRenderCallback } from 'react';
import { Student, ClassSession, parseDateSafe } from '../types';
import { motion } from 'motion/react';
import { SalarySlip } from '../types';
import { Star, Sparkles, Flag, Heart, CalendarCheck, ArrowRight, Clock } from 'lucide-react';

// Import our newly modularized sub-components
import MonthPicker from './dashboard/MonthPicker';
import BentoCards from './dashboard/BentoCards';
import RevenueTrendChart from './dashboard/RevenueTrendChart';
import TuitionRecoveryChart from './dashboard/TuitionRecoveryChart';
import GoogleCalendarSync from './GoogleCalendarSync';
import NationalDayThemeBanner, { NationalDaySubStyle, SharpStar } from './dashboard/NationalDayThemeBanner';
import { ThemeSettings } from './ThemeSettingsModal';
import { Palette } from 'lucide-react';

interface DashboardProps {
  students: Student[];
  classes: ClassSession[];
  salarySlips?: SalarySlip[];
  setActiveTab?: (tab: string) => void;
  displayName?: string;
  addClass?: (cls: ClassSession) => Promise<void>;
  updateStudent?: (student: Student, quiet?: boolean) => Promise<void>;
  themeSettings?: ThemeSettings;
  setThemeSettings?: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  onOpenThemeSettings?: () => void;
}

const onProfilerRender: ProfilerOnRenderCallback = (
  id,
  phase,
  actualDuration,
  baseDuration
) => {
  // Log performance metric for React.Profiler profiling if duration exceeds threshold
  if (actualDuration > 8) {
    console.debug(`[React.Profiler - ${id}] ${phase} rendered in ${actualDuration.toFixed(2)}ms (baseEstimate: ${baseDuration.toFixed(2)}ms)`);
  }
};

const Dashboard: React.FC<DashboardProps> = ({
  students,
  classes,
  salarySlips = [],
  setActiveTab,
  displayName,
  addClass,
  updateStudent,
  themeSettings,
  setThemeSettings,
  onOpenThemeSettings
}: DashboardProps) => {
  const hasClients = useMemo(() => students.some(s => s.role === 'client'), [students]);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`;
  });

  const [localSubStyle, setLocalSubStyle] = useState<NationalDaySubStyle>('classic-red');

  const isNationalDayActive = themeSettings ? themeSettings.isNationalDayEnabled : true;
  const currentSubStyle = themeSettings ? themeSettings.subStyle : localSubStyle;

  const handleSubStyleChange = useCallback((newStyle: NationalDaySubStyle) => {
    if (setThemeSettings) {
      setThemeSettings(prev => {
        const updated = { ...prev, subStyle: newStyle };
        localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
        return updated;
      });
    } else {
      setLocalSubStyle(newStyle);
    }
  }, [setThemeSettings]);

  // 1. Calculate financial data dynamically based on selected month (Memoized)
  const { tongTienCoTheThu, soTienThanhToan, choThanhToan, soTienCoTheThuConLai } = useMemo(() => {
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

    return { tongTienCoTheThu, soTienThanhToan, choThanhToan, soTienCoTheThuConLai };
  }, [students, classes, selectedMonth]);

  // 2. Calculate classes this week (Memoized)
  const classesThisWeek = useMemo(() => {
    const now = new Date();
    const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - dayOfWeek + 1);
    startOfWeek.setHours(0, 0, 0, 0);
    
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    return classes.filter(c => {
      if (c.isSupplementary) return false;
      const classDate = parseDateSafe(c.date);
      if (isNaN(classDate.getTime())) return false;
      return classDate >= startOfWeek && classDate <= endOfWeek;
    }).length;
  }, [classes]);

  // 3. Calculate revenue trend dynamically (Memoized)
  const dynamicRevenueTrendData = useMemo(() => {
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

    return Array.from(revenueTrendMap.values())
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
      .map(({ name, actual, potential }) => ({ 
        name, 
        actual, 
        potential,
        remaining: potential - actual
      }));
  }, [classes, students]);

  // 4. Salary calculations for selected month (Memoized)
  const selectedMonthNetSalary = useMemo(() => {
    const selectedMonthSlips = salarySlips.filter(s => s.month === selectedMonth);
    return selectedMonthSlips.reduce((sum, slip) => {
      const gross = slip.baseSalary + slip.bonus + (slip.allowances?.reduce((s, a) => s + a.amount, 0) || 0);
      const deduct = slip.bhxh + slip.bhyt + slip.bhtn + slip.incomeTax + (slip.otherDeductions?.reduce((s, a) => s + a.amount, 0) || 0);
      return sum + (gross - deduct);
    }, 0);
  }, [salarySlips, selectedMonth]);

  const totalMonthlyIncome = useMemo(() => selectedMonthNetSalary + soTienThanhToan, [selectedMonthNetSalary, soTienThanhToan]);
  
  // 5. Target Calculation (Memoized)
  const { defaultMonthlyTarget, targetProgressPercent } = useMemo(() => {
    const target = Math.max(15000000, Math.ceil(totalMonthlyIncome / 5000000) * 5000000);
    const progress = Math.min(100, Math.round((totalMonthlyIncome / target) * 100));
    return { defaultMonthlyTarget: target, targetProgressPercent: progress };
  }, [totalMonthlyIncome]);

  const getGreeting = useCallback(() => {
    const hour = new Date().getHours();
    const name = displayName || 'there';
    if (hour < 12) return `Good morning, ${name}!`;
    if (hour < 18) return `Good afternoon, ${name}!`;
    return `Good evening, ${name}!`;
  }, [displayName]);

  return (
    <Profiler id="DashboardView" onRender={onProfilerRender}>
      <div className="space-y-8 pb-10 relative z-0 px-1 sm:px-2 pt-1">
        {/* Background Ambient Glows depending on theme */}
        {!isNationalDayActive && (
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-gradient-to-b from-sky-400/15 via-indigo-400/10 to-transparent rounded-full pointer-events-none -z-10 blur-3xl"></div>
        )}

        {/* 2/9 National Day Theme Header Banner */}
        {isNationalDayActive && (
          <NationalDayThemeBanner 
            subStyle={currentSubStyle}
            onChangeSubStyle={handleSubStyleChange}
            onOpenThemeSettings={onOpenThemeSettings}
          />
        )}
        
        <div className="flex flex-col md:flex-row justify-between md:items-end items-start gap-4 mb-2">
          <div className="flex flex-col gap-1 items-start">
            
            {/* National Day Theme Ribbon / Badge */}
            {isNationalDayActive ? (
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 border border-red-300 text-red-800 text-xs font-black shadow-xs mb-1"
              >
                <SharpStar className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                <span>🇻🇳 Chào Mừng Quốc Khánh 2/9</span>
              </motion.div>
            ) : (
              onOpenThemeSettings && (
                <button
                  onClick={onOpenThemeSettings}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 text-xs font-bold transition-all cursor-pointer mb-1"
                >
                  <Palette className="w-3.5 h-3.5 text-sky-600" />
                  <span>Kho & Cài Đặt Theme (TutorFlow Standard)</span>
                </button>
              )
            )}

            <motion.h1 
              initial={{ opacity: 0, y: -20 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ delay: 0.1, duration: 0.8, ease: [0.32, 0.72, 0, 1] }}
              className={`text-3xl sm:text-4xl font-extrabold tracking-tight pb-1 ${
                isNationalDayActive
                  ? 'text-[#ffff00] font-black drop-shadow-md'
                  : 'animate-rainbow-text text-3d-premium'
              }`}
            >
              {getGreeting()}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              transition={{ delay: 0.3, duration: 0.8 }}
              className={`font-medium text-lg ${isNationalDayActive ? 'text-white/90 drop-shadow-sm' : 'text-slate-500'}`}
            >
              Financial overview and activity for Month {selectedMonth.split('-')[1]}
            </motion.p>
          </div>
          
          {/* Month Picker sub-component */}
          <MonthPicker 
            selectedMonth={selectedMonth} 
            onMonthChange={setSelectedMonth} 
          />
        </div>
        
        {/* Bento Grid Cards sub-component (wrapped in National Day theme frame if active) */}
        <div className={isNationalDayActive ? "p-2 rounded-[32px] bg-gradient-to-r from-red-100/60 via-amber-100/40 to-rose-100/60 border border-red-200/80 shadow-xs" : "p-1"}>
          <BentoCards 
            students={students}
            classesThisWeek={classesThisWeek}
            choThanhToan={choThanhToan}
            selectedMonthNetSalary={selectedMonthNetSalary}
            totalMonthlyIncome={totalMonthlyIncome}
            defaultMonthlyTarget={defaultMonthlyTarget}
            targetProgressPercent={targetProgressPercent}
            setActiveTab={setActiveTab}
            isNationalDayTheme={isNationalDayActive}
            subStyle={currentSubStyle}
          />
        </div>

        {/* Self-Service Booking Quick Action Banner */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="mt-6 rounded-3xl p-5 sm:p-6 bg-gradient-to-r from-teal-600 via-emerald-600 to-indigo-700 text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative overflow-hidden group"
        >
          <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none group-hover:scale-110 transition-transform duration-700" />
          <div className="relative z-10 flex items-start sm:items-center gap-4">
            <div className="w-13 h-13 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0 border border-white/25 shadow-inner">
              <CalendarCheck className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-bold tracking-wide mb-1 backdrop-blur-xs">
                <Sparkles className="w-3 h-3 text-amber-300" /> Tính năng mới: Lịch Đặt Chỗ Trực Tuyến
              </div>
              <h3 className="text-lg sm:text-xl font-black tracking-tight">Hệ Thống Đặt Lịch Học Tự Động (Self-Service Booking)</h3>
              <p className="text-emerald-100 text-xs sm:text-sm mt-0.5 max-w-2xl leading-relaxed">
                Giáo viên mở các khung giờ trống theo ngày hoặc tạo hàng loạt theo tuần. Học viên tự đăng ký ca học qua link học viên và hệ thống tự động khóa giữ chỗ chống trùng theo thời gian thực.
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveTab && setActiveTab('booking')}
            className="relative z-10 shrink-0 px-5 py-3 rounded-2xl bg-white text-emerald-800 hover:bg-emerald-50 active:scale-95 font-black text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Mở Lịch Đặt Chỗ</span>
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </button>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.3, duration: 0.8, ease: [0.32, 0.72, 0, 1] }}
          className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-10 sm:mt-12 pt-6 border-t border-slate-200/50"
        >
          {/* Revenue Trend Chart sub-component */}
          <RevenueTrendChart data={dynamicRevenueTrendData} isNationalDayTheme={isNationalDayActive} />

          {/* Tuition Recovery Donut Chart sub-component */}
          <TuitionRecoveryChart 
            selectedMonth={selectedMonth}
            hasClients={hasClients}
            tongTienCoTheThu={tongTienCoTheThu}
            soTienThanhToan={soTienThanhToan}
            choThanhToan={choThanhToan}
            soTienCoTheThuConLai={soTienCoTheThuConLai}
            totalMonthlyIncome={totalMonthlyIncome}
            selectedMonthNetSalary={selectedMonthNetSalary}
            isNationalDayTheme={isNationalDayActive}
          />
        </motion.div>

        <GoogleCalendarSync 
          students={students} 
          addClass={addClass} 
          classes={classes} 
          updateStudent={updateStudent} 
          isNationalDayTheme={isNationalDayActive}
        />
      </div>
    </Profiler>
  );
};

export default React.memo(Dashboard);
