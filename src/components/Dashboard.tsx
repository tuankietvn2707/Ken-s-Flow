import { PortalThemeSwitch } from './theme/PortalThemeSwitch';
import React, { useState, useMemo, useCallback, Profiler, ProfilerOnRenderCallback } from 'react';
import { Student, StudentGroup, ClassSession, SalarySlip } from '../types';
import { motion } from 'motion/react';
import { Sparkles, CalendarCheck, ArrowRight, Snowflake, Trees, Flower2 } from 'lucide-react';

// Import our newly modularized sub-components
import TetBanner from './dashboard/TetBanner';
import './dashboard/tet.css';
import './dashboard/tetLight.css';
import './dashboard/tetWorkspace.css';
import { TetLightSwitch } from './theme/TetLightSwitch';
import { TetShadowMap } from './dashboard/TetShadowMap';
import MonthPicker from './dashboard/MonthPicker';
import BentoCards from './dashboard/BentoCards';
import RevenueTrendChart from './dashboard/RevenueTrendChart';
import TuitionRecoveryChart from './dashboard/TuitionRecoveryChart';
import GoogleCalendarSync from './GoogleCalendarSync';
import NationalDayThemeBanner, { NationalDaySubStyle, SharpStar } from './dashboard/NationalDayThemeBanner';
import ChristmasThemeBanner, { ChristmasSubStyle } from './dashboard/ChristmasThemeBanner';
import { ThemeSettings } from '../types/theme';
import type { ChartClassSummary } from '../services/tutorDetailService';
import { calculateSessionFee } from '../utils/financialCalculations';
import { Palette } from 'lucide-react';

interface DashboardProps {
  students: Student[];
  groups?: StudentGroup[];
  classes: ClassSession[];
  revenueHistoryClasses?: ChartClassSummary[];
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
  if (actualDuration > 8) {
    console.debug(`[React.Profiler - ${id}] ${phase} rendered in ${actualDuration.toFixed(2)}ms (baseEstimate: ${baseDuration.toFixed(2)}ms)`);
  }
};

const Dashboard: React.FC<DashboardProps> = ({
  students,
  groups = [],
  classes,
  revenueHistoryClasses = [],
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

  const isNationalDayActive = themeSettings 
    ? (themeSettings.activeThemeId === 'national-day' && themeSettings.isNationalDayEnabled) 
    : false;
  const isTetActive = themeSettings?.activeThemeId === 'tet';
  const isChristmasActive = themeSettings 
    ? (themeSettings.activeThemeId === 'christmas') 
    : false;

  const currentSubStyle = themeSettings ? themeSettings.subStyle : localSubStyle;
  const currentChristmasSubStyle: ChristmasSubStyle = themeSettings?.christmasSubStyle || 'forest-pine';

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

  const handleChristmasSubStyleChange = useCallback((newStyle: ChristmasSubStyle) => {
    if (setThemeSettings) {
      setThemeSettings(prev => {
        const updated = { ...prev, christmasSubStyle: newStyle };
        localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
        return updated;
      });
    }
  }, [setThemeSettings]);

  const chartSourceClasses = useMemo(() => {
    if (revenueHistoryClasses.length === 0) return classes;
    const seen = new Set(classes.map((c) => c.id));
    const merged: Array<ClassSession | ChartClassSummary> = [...classes];
    for (const h of revenueHistoryClasses) {
      if (!seen.has(h.id)) merged.push(h);
    }
    return merged;
  }, [classes, revenueHistoryClasses]);

  // 1. Filter classes for selected month (Memoized, using chartSourceClasses so older months selected in MonthPicker also stay exact)
  const monthClasses = useMemo(() => {
    return chartSourceClasses.filter(c => c.date && c.date.startsWith(selectedMonth));
  }, [chartSourceClasses, selectedMonth]);

  // 2. Weekly classes count (Memoized)
  const classesThisWeek = useMemo(() => {
    const now = new Date();
    const startOfWeek = new Date(now);
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    startOfWeek.setDate(diff);
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    return classes.filter(c => {
      if (!c.date || c.isSupplementary) return false;
      const classDate = new Date(c.date);
      return classDate >= startOfWeek && classDate <= endOfWeek;
    }).length;
  }, [classes]);

  // 3. Tuition calculations for selected month (Memoized)
  const { tongTienCoTheThu, soTienThanhToan, choThanhToan, soTienCoTheThuConLai } = useMemo(() => {
    let daThu = 0;
    let choThu = 0;

    monthClasses.forEach(cls => {
      // Exclude homework/supplementary records from tuition
      if (cls.isSupplementary) return;
      const student = students.find(s => s.id === cls.studentId);
      const fee = calculateSessionFee(cls, student);

      if (cls.isPaid) {
        daThu += fee;
      } else {
        choThu += fee;
      }
    });

    // Calculate total expected tuition to receive in the month
    let expectedStudentTuition = 0;
    students.filter(s => s.status !== 'inactive').forEach(student => {
      if (student.role !== 'client') {
        const studentClassesInMonth = monthClasses.filter(c => c.studentId === student.id && !c.isSupplementary);
        const recorded = studentClassesInMonth.reduce((sum, c) => sum + calculateSessionFee(c, student), 0);
        const cycleExpected = (student.fee || 0) * (student.feeCycle || 8);
        const studentEventsInMonth = student.syncedEvents?.filter(e => e.startDateTime?.startsWith(selectedMonth)) || [];
        const scheduledFee = studentEventsInMonth.length * (student.fee || 0);

        expectedStudentTuition += Math.max(cycleExpected, recorded, scheduledFee);
      } else {
        const clientClassesInMonth = monthClasses.filter(c => c.studentId === student.id && !c.isSupplementary);
        const recordedClient = clientClassesInMonth.reduce((sum, c) => sum + calculateSessionFee(c, student), 0);
        const clientEventsInMonth = student.syncedEvents?.filter(e => e.startDateTime?.startsWith(selectedMonth)) || [];
        const scheduledClient = clientEventsInMonth.length * (student.fee || 0);
        expectedStudentTuition += Math.max(recordedClient, scheduledClient, student.fee || 0);
      }
    });

    const recordedTotal = daThu + choThu;
    const tong = Math.max(expectedStudentTuition, recordedTotal);

    return {
      tongTienCoTheThu: tong,
      soTienThanhToan: daThu,
      choThanhToan: choThu,
      soTienCoTheThuConLai: Math.max(0, tong - daThu - choThu)
    };
  }, [monthClasses, selectedMonth, students]);

  // 3.1 Dynamic 6-month Revenue Trend Data calculation
  const dynamicRevenueTrendData = useMemo(() => {
    const result = [];
    const [yearStr, monthStr] = selectedMonth.split('-');
    const currentYear = parseInt(yearStr, 10);
    const currentMonth = parseInt(monthStr, 10);

    for (let i = 5; i >= 0; i--) {
      let targetMonth = currentMonth - i;
      let targetYear = currentYear;
      if (targetMonth <= 0) {
        targetMonth += 12;
        targetYear -= 1;
      }
      const monthKey = `${targetYear}-${targetMonth.toString().padStart(2, '0')}`;
      const monthDisplay = `T${targetMonth}`;

      let tuitionPaid = 0;
      let tuitionPending = 0;

      chartSourceClasses.forEach(cls => {
        if (cls.date && cls.date.startsWith(monthKey)) {
          if (cls.isSupplementary) return;
          const student = students.find(s => s.id === cls.studentId);
          const fee = calculateSessionFee(cls, student);

          if (cls.isPaid) {
            tuitionPaid += fee;
          } else {
            tuitionPending += fee;
          }
        }
      });

      const monthSlips = salarySlips.filter(s => s.month === monthKey);
      const salaryRevenue = monthSlips.reduce((sum, slip) => {
        const gross = slip.baseSalary + slip.bonus + (slip.allowances?.reduce((s, a) => s + a.amount, 0) || 0);
        const deduct = slip.bhxh + slip.bhyt + slip.bhtn + slip.incomeTax + (slip.otherDeductions?.reduce((s, a) => s + a.amount, 0) || 0);
        return sum + (gross - deduct);
      }, 0);

      // Cột 1: Doanh thu dự kiến đã dạy = số tiền các buổi đã dạy
      const potential = tuitionPaid + tuitionPending;
      // Cột 2: Pending số tiền đã dạy = số tiền các buổi đã dạy chưa thanh toán (khi chưa thanh toán thì potential == remaining)
      const remaining = tuitionPending;
      // Cột 3: Đã thanh toán = số tiền các buổi đã dạy và đã thanh toán (chưa thanh toán thì = 0)
      const actual = tuitionPaid;

      result.push({
        name: monthDisplay,
        month: monthDisplay,
        fullMonth: monthKey,
        potential: Math.round(potential),
        actual: Math.round(actual),
        remaining: Math.round(remaining),
        tuition: Math.round(potential),
        salary: Math.round(salaryRevenue),
        total: Math.round(potential + salaryRevenue)
      });
    }

    return result;
  }, [chartSourceClasses, salarySlips, selectedMonth, students]);

  // 4. Salary calculations for selected month (Memoized)
  const selectedMonthNetSalary = useMemo(() => {
    const selectedMonthSlips = salarySlips.filter(s => s.month === selectedMonth);
    return selectedMonthSlips.reduce((sum, slip) => {
      const gross = slip.baseSalary + slip.bonus + (slip.allowances?.reduce((s, a) => s + a.amount, 0) || 0);
      const deduct = slip.bhxh + slip.bhyt + slip.bhtn + slip.incomeTax + (slip.otherDeductions?.reduce((s, a) => s + a.amount, 0) || 0);
      return sum + (gross - deduct);
    }, 0);
  }, [salarySlips, selectedMonth]);

  // Current revenue only counts confirmed payments (soTienThanhToan) + net salary
  const totalMonthlyIncome = useMemo(() => selectedMonthNetSalary + soTienThanhToan, [selectedMonthNetSalary, soTienThanhToan]);
  
  // 5. Target Calculation (Memoized)
  const { defaultMonthlyTarget, targetProgressPercent } = useMemo(() => {
    const target = Math.max(15000000, Math.ceil((tongTienCoTheThu || 15000000) / 5000000) * 5000000);
    const progress = soTienThanhToan > 0 ? Math.min(100, Math.round((soTienThanhToan / target) * 100)) : 0;
    return { defaultMonthlyTarget: target, targetProgressPercent: progress };
  }, [tongTienCoTheThu, soTienThanhToan]);

  // 6. Thống kê bài tập về nhà đồng bộ theo thời gian thực (được nộp từ học sinh)
  const { totalHomeworkAssigned, pendingHomeworkReviewCount } = useMemo(() => {
    let totalAssigned = 0;
    let pendingReview = 0;

    classes.forEach(cls => {
      const hasHw = !!cls.homeworkFile || (!!cls.homeworkQuiz && cls.homeworkQuiz.length > 0) || (!!cls.homework && cls.homework.trim().length > 0);
      if (!hasHw) return;
      totalAssigned++;

      const isQuizSubmitted = !!cls.studentQuizSubmission && !cls.studentQuizSubmission.isDraft;
      const isFileSubmitted = !!cls.studentSubmission && !cls.studentSubmission.isDraft;
      const hasTeacherFeedback = !!cls.teacherFeedback && (!!cls.teacherFeedback.comment || !!cls.teacherFeedback.grade);

      // Bài tập đã được học sinh nộp nhưng giáo viên chưa chấm/nhận xét
      if ((isQuizSubmitted || isFileSubmitted) && !hasTeacherFeedback) {
        pendingReview++;
      }
    });

    return { totalHomeworkAssigned: totalAssigned, pendingHomeworkReviewCount: pendingReview };
  }, [classes]);

  const getGreeting = useCallback(() => {
    const hour = new Date().getHours();
    const name = displayName || 'there';
    if (hour < 12) return `Good morning, ${name}!`;
    if (hour < 18) return `Good afternoon, ${name}!`;
    return `Good evening, ${name}!`;
  }, [displayName]);

  return (
    <Profiler id="DashboardView" onRender={onProfilerRender}>
      <div
        data-tet-motion={isTetActive ? String(themeSettings?.enableTetMotion !== false) : undefined}
        className={`space-y-8 pb-10 relative z-0 px-1 sm:px-2 pt-1 ${isTetActive ? 'tet-dashboard' : ''}`}
      >
        {isTetActive && themeSettings?.showTetBanner !== false && (
          <TetBanner motionEnabled={themeSettings?.enableTetMotion !== false} />
        )}
        {/* Background Ambient Glows depending on theme (Zero-CPU radial gradient) */}
        {isChristmasActive && (
          <div
            style={{ background: 'radial-gradient(ellipse at top, rgba(56, 189, 248, 0.16), transparent 65%)' }}
            className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[900px] h-[380px] pointer-events-none -z-10"
          />
        )}
        {!isNationalDayActive && !isChristmasActive && !isTetActive && (
          <div
            style={{ background: 'radial-gradient(ellipse at top, rgba(56, 189, 248, 0.12), rgba(99, 102, 241, 0.06) 45%, transparent 70%)' }}
            className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[900px] h-[380px] pointer-events-none -z-10"
          />
        )}

        {/* Christmas Theme Header Banner */}
        {isChristmasActive && (
          <ChristmasThemeBanner 
            subStyle={currentChristmasSubStyle}
            onChangeSubStyle={handleChristmasSubStyleChange}
            onOpenThemeSettings={onOpenThemeSettings}
          />
        )}

        {/* 2/9 National Day Theme Header Banner */}
        {isNationalDayActive && (
          <NationalDayThemeBanner 
            subStyle={currentSubStyle}
            onChangeSubStyle={handleSubStyleChange}
            onOpenThemeSettings={onOpenThemeSettings}
          />
        )}
        
        <div className="dashboard-heading flex flex-col md:flex-row justify-between md:items-end items-start gap-4 mb-2 relative z-20">
          <div className="flex flex-col gap-1 items-start">
            
            <div className="flex items-center flex-wrap gap-2 mb-1">
              {/* Theme Ribbon / Badge */}
              {isTetActive ? (
                <motion.button
                  type="button"
                  onClick={onOpenThemeSettings}
                  initial={{ scale: 0.92, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  whileHover={{ y: -1 }}
                  className="tet-theme-ribbon inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#fff3cf] via-[#fffae8] to-[#ffecc0] border border-[#e7ae5e] text-[#9b2116] text-xs font-black shadow-xs cursor-pointer transition-all hover:shadow-sm"
                >
                  <Flower2 className="w-3.5 h-3.5 text-[#c32b19] shrink-0" />
                  <span>Tết Đinh Mùi 2027 · Khai Xuân Đón Lộc</span>
                </motion.button>
              ) : isChristmasActive ? (
                <motion.button
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  onClick={onOpenThemeSettings}
                  type="button"
                  className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100/90 border border-sky-300 text-sky-900 text-xs font-black shadow-xs"
                >
                  <Snowflake className="w-3.5 h-3.5 text-sky-600" />
                  <span>Giáng Sinh 2026</span>
                </motion.button>
              ) : isNationalDayActive ? (
                <motion.button
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  onClick={onOpenThemeSettings}
                  type="button"
                  className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 border border-red-300 text-red-800 text-xs font-black shadow-xs"
                >
                  <SharpStar className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                  <span>🇻🇳 Chào Mừng Quốc Khánh 2/9</span>
                </motion.button>
              ) : (
                onOpenThemeSettings && (
                  <button
                    onClick={onOpenThemeSettings}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                  >
                    <Palette className="w-3.5 h-3.5 text-sky-600" />
                    <span>Kho & Cài Đặt Theme (TutorFlow Standard)</span>
                  </button>
                )
              )}
              {isTetActive && setThemeSettings && (
                <TetLightSwitch settings={themeSettings} setSettings={setThemeSettings} />
              )}
              {themeSettings && <PortalThemeSwitch theme={themeSettings.activeThemeId} compact />}
            </div>

            <motion.h1 
              initial={{ opacity: 0, y: -20 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ delay: 0.1, duration: 0.8, ease: [0.32, 0.72, 0, 1] }}
              className={`text-3xl sm:text-4xl font-extrabold tracking-tight pb-1 ${
                isChristmasActive
                  ? 'text-sky-950 font-black drop-shadow-xs flex items-center gap-2'
                  : isNationalDayActive
                    ? 'text-[#ffff00] font-black drop-shadow-md'
                    : isTetActive ? 'tet-greeting' : 'animate-rainbow-text text-3d-premium'
              }`}
            >
              <span>{getGreeting()}</span>
              {isTetActive && <img src="/don-loc/xuan/mai-vang.svg" alt="" />}
              {isChristmasActive && <Snowflake className="w-7 h-7 text-sky-600 inline-block" />}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              transition={{ delay: 0.3, duration: 0.8 }}
              className={`font-medium text-lg ${
                isTetActive
                  ? 'text-[#785b46]'
                  : isChristmasActive 
                    ? 'text-sky-800/90 drop-shadow-2xs' 
                    : isNationalDayActive 
                      ? 'text-white/90 drop-shadow-sm' 
                      : 'text-slate-500'
              }`}
            >
              {isTetActive
                ? `Tổng quan tài chính & hoạt động giảng dạy Tháng ${selectedMonth.split('-')[1]} · Xuân Đinh Mùi 2027`
                : isChristmasActive 
                  ? `Tổng quan tài chính & hoạt động giảng dạy Tháng ${selectedMonth.split('-')[1]} (Mùa Giáng Sinh 2026)`
                  : `Financial overview and activity for Month ${selectedMonth.split('-')[1]}`
              }
            </motion.p>
          </div>
          
          {/* Month Picker sub-component */}
          <MonthPicker 
            selectedMonth={selectedMonth} 
            onMonthChange={setSelectedMonth}
            isTetTheme={isTetActive}
          />
        </div>
        
        {/* Bento Grid Cards sub-component (wrapped in theme frame if active) */}
        <div className={
          isTetActive
            ? "tet-bento-frame p-2.5 sm:p-3 rounded-[28px] sm:rounded-[32px] bg-gradient-to-br from-[#fff4d8]/85 via-[#fffbf0]/70 to-[#ffedd0]/80 border-2 border-[#ebd09c] shadow-[0_8px_28px_rgba(170,41,28,0.06)] relative z-10"
            : isChristmasActive
              ? "p-2.5 rounded-[32px] bg-gradient-to-r from-sky-100/70 via-cyan-50/50 to-blue-100/60 border-2 border-sky-200/80 shadow-sm"
              : isNationalDayActive 
                ? "p-2 rounded-[32px] bg-gradient-to-r from-red-100/60 via-amber-100/40 to-rose-100/60 border border-red-200/80 shadow-xs" 
                : "p-1"
        }>
          {isTetActive && <TetShadowMap night={themeSettings?.tetNight === true} />}
          <BentoCards 
            students={students}
            isTetTheme={isTetActive}
            classesThisWeek={classesThisWeek}
            choThanhToan={choThanhToan}
            soTienThanhToan={soTienThanhToan}
            selectedMonthNetSalary={selectedMonthNetSalary}
            totalMonthlyIncome={totalMonthlyIncome}
            defaultMonthlyTarget={defaultMonthlyTarget}
            targetProgressPercent={targetProgressPercent}
            totalHomeworkAssigned={totalHomeworkAssigned}
            pendingHomeworkReviewCount={pendingHomeworkReviewCount}
            setActiveTab={setActiveTab}
            isNationalDayTheme={isNationalDayActive}
            subStyle={currentSubStyle}
            isChristmasTheme={isChristmasActive}
            christmasSubStyle={currentChristmasSubStyle}
          />
        </div>

        {/* Self-Service Booking Quick Action Banner */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className={`dashboard-booking mt-6 rounded-3xl p-5 sm:p-6 text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative overflow-hidden group z-10 ${
            isTetActive
              ? 'tet-booking-banner border border-[#f5c876]/70'
              : isChristmasActive
                ? 'bg-gradient-to-r from-sky-700 via-cyan-700 to-blue-800 border-2 border-sky-300/40'
                : 'bg-gradient-to-r from-teal-600 via-emerald-600 to-indigo-700'
          }`}
        >
          {isTetActive && (
            <>
              <img
                src="/don-loc/xuan/may-xuan.svg"
                alt=""
                decoding="async"
                className="pointer-events-none select-none absolute -left-4 -bottom-5 w-36 opacity-25"
              />
              <img
                src="/don-loc/en-xuan.svg"
                alt=""
                decoding="async"
                className="pointer-events-none select-none absolute right-44 top-2 w-12 opacity-40 hidden md:block"
              />
              <img
                src="/don-loc/xuan/mai-vang.svg"
                alt=""
                decoding="async"
                className="pointer-events-none select-none absolute -right-4 -top-5 w-28 opacity-30 rotate-12"
              />
            </>
          )}
          <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none group-hover:scale-110 transition-transform duration-700" />
          <div className="relative z-10 flex items-start sm:items-center gap-4">
            <div className={`w-13 h-13 rounded-2xl backdrop-blur-md flex items-center justify-center shrink-0 border shadow-inner ${
              isTetActive
                ? 'bg-[#ffe399]/20 border-[#f7c775]/60 text-[#ffe8a8]'
                : 'bg-white/15 border-white/25 text-white'
            }`}>
              <CalendarCheck className="w-7 h-7" />
            </div>
            <div>
              <div className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide mb-1 backdrop-blur-xs ${
                isTetActive
                  ? 'bg-[#ffe399]/20 text-[#fff3cb] border border-[#f7c775]/45'
                  : 'bg-white/20 text-white'
              }`}>
                <Sparkles className="w-3 h-3 text-amber-300" />
                {isTetActive
                  ? 'Xuân Đinh Mùi 2027 · Lịch Đặt Chỗ Khai Xuân'
                  : 'Tính năng mới: Lịch Đặt Chỗ Trực Tuyến'}
              </div>
              <h3 className={`text-lg sm:text-xl font-black tracking-tight ${isTetActive ? 'text-[#fff7dc]' : ''}`}>
                Hệ Thống Đặt Lịch Học Tự Động (Self-Service Booking)
              </h3>
              <p className={`text-xs sm:text-sm mt-0.5 max-w-2xl leading-relaxed ${
                isTetActive ? 'text-[#e3f5ec]' : 'text-emerald-100'
              }`}>
                Giáo viên mở các khung giờ trống theo ngày hoặc tạo hàng loạt theo tuần. Học viên tự đăng ký ca học qua link học viên và hệ thống tự động khóa giữ chỗ chống trùng theo thời gian thực.
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveTab && setActiveTab('booking')}
            className={`relative z-10 shrink-0 px-5 py-3 rounded-2xl active:scale-95 font-black text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
              isTetActive
                ? 'bg-gradient-to-b from-[#fff7dc] to-[#ffe29a] text-[#8d1c13] border border-[#f5c876] hover:from-[#fffbe8] hover:to-[#ffda7e]'
                : 'bg-white text-emerald-800 hover:bg-emerald-50'
            }`}
          >
            <span>Mở Lịch Đặt Chỗ</span>
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </button>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.3, duration: 0.8, ease: [0.32, 0.72, 0, 1] }}
          className="dashboard-charts grid grid-cols-1 lg:grid-cols-2 gap-8 mt-10 sm:mt-12 pt-6 border-t border-slate-200/50 relative z-10"
        >
          {/* Revenue Trend Chart sub-component */}
          <RevenueTrendChart 
            data={dynamicRevenueTrendData}
            isTetTheme={isTetActive}
            isNationalDayTheme={isNationalDayActive}
            isChristmasTheme={isChristmasActive}
            christmasSubStyle={currentChristmasSubStyle}
          />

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
            isTetTheme={isTetActive}
            isNationalDayTheme={isNationalDayActive}
            isChristmasTheme={isChristmasActive}
            christmasSubStyle={currentChristmasSubStyle}
          />
        </motion.div>

        <GoogleCalendarSync 
          students={students} 
          groups={groups}
          tutorName={displayName}
          addClass={addClass} 
          classes={classes} 
          updateStudent={updateStudent} 
          isTetTheme={isTetActive}
          isNationalDayTheme={isNationalDayActive}
          isChristmasTheme={isChristmasActive}
        />
      </div>
    </Profiler>
  );
};

export default React.memo(Dashboard);
