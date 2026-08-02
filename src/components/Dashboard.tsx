import React, { useState } from 'react';
import { Student, ClassSession, parseDateSafe } from '../types';
import { motion } from 'motion/react';
import { SalarySlip } from '../types';

// Import our newly modularized sub-components
import MonthPicker from './dashboard/MonthPicker';
import BentoCards from './dashboard/BentoCards';
import RevenueTrendChart from './dashboard/RevenueTrendChart';
import TuitionRecoveryChart from './dashboard/TuitionRecoveryChart';
import GoogleCalendarSync from './GoogleCalendarSync';

interface DashboardProps {
  students: Student[];
  classes: ClassSession[];
  salarySlips?: SalarySlip[];
  setActiveTab?: (tab: string) => void;
  displayName?: string;
  addClass?: (cls: ClassSession) => Promise<void>;
  updateStudent?: (student: Student, quiet?: boolean) => Promise<void>;
}

export default function Dashboard({
  students,
  classes,
  salarySlips = [],
  setActiveTab,
  displayName,
  addClass,
  updateStudent
}: DashboardProps) {
  const hasClients = students.some(s => s.role === 'client');
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`;
  });

  // 1. Calculate financial data dynamically based on selected month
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

  // 2. Calculate classes this week
  const now = new Date();
  const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - dayOfWeek + 1);
  startOfWeek.setHours(0, 0, 0, 0);
  
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(endOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);

  const classesThisWeek = classes.filter(c => {
    if (c.isSupplementary) return false;
    const classDate = parseDateSafe(c.date);
    if (isNaN(classDate.getTime())) return false;
    return classDate >= startOfWeek && classDate <= endOfWeek;
  }).length;

  // 3. Calculate revenue trend dynamically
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

  const dynamicRevenueTrendData = Array.from(revenueTrendMap.values())
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
    .map(({ name, actual, potential }) => ({ 
      name, 
      actual, 
      potential,
      remaining: potential - actual
    }));

  // 4. Salary calculations for selected month
  const selectedMonthSlips = salarySlips.filter(s => s.month === selectedMonth);
  const selectedMonthNetSalary = selectedMonthSlips.reduce((sum, slip) => {
    const gross = slip.baseSalary + slip.bonus + (slip.allowances?.reduce((s, a) => s + a.amount, 0) || 0);
    const deduct = slip.bhxh + slip.bhyt + slip.bhtn + slip.incomeTax + (slip.otherDeductions?.reduce((s, a) => s + a.amount, 0) || 0);
    return sum + (gross - deduct);
  }, 0);

  const totalMonthlyIncome = selectedMonthNetSalary + soTienThanhToan;
  
  // 5. Target Calculation
  const defaultMonthlyTarget = Math.max(15000000, Math.ceil(totalMonthlyIncome / 5000000) * 5000000);
  const targetProgressPercent = Math.min(100, Math.round((totalMonthlyIncome / defaultMonthlyTarget) * 100));

  const getGreeting = () => {
    const hour = new Date().getHours();
    const name = displayName || 'there';
    if (hour < 12) return `Good morning, ${name}!`;
    if (hour < 18) return `Good afternoon, ${name}!`;
    return `Good evening, ${name}!`;
  };

  return (
    <div className="space-y-8 pb-10 relative px-1 sm:px-2 pt-1">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-b from-indigo-100/40 to-transparent rounded-full pointer-events-none -z-10"></div>
      
      <div className="flex flex-col md:flex-row justify-between md:items-end items-start gap-4 mb-2">
        <div className="flex flex-col gap-1 items-start">
          <motion.h1 
            initial={{ opacity: 0, y: -20 }} 
            animate={{ opacity: 1, y: 0 }} 
            transition={{ delay: 0.1, duration: 0.8, ease: [0.32, 0.72, 0, 1] }}
            className="text-3xl sm:text-4xl font-extrabold tracking-tight pb-1 animate-rainbow-text text-3d-premium"
          >
            {getGreeting()}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            transition={{ delay: 0.3, duration: 0.8 }}
            className="text-slate-500 font-medium text-lg"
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
      
      {/* Bento Grid Cards sub-component */}
      <BentoCards 
        students={students}
        classesThisWeek={classesThisWeek}
        choThanhToan={choThanhToan}
        selectedMonthNetSalary={selectedMonthNetSalary}
        totalMonthlyIncome={totalMonthlyIncome}
        defaultMonthlyTarget={defaultMonthlyTarget}
        targetProgressPercent={targetProgressPercent}
        setActiveTab={setActiveTab}
      />

      <motion.div 
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }} 
        transition={{ delay: 0.3, duration: 0.8, ease: [0.32, 0.72, 0, 1] }}
        className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-10 sm:mt-12 pt-6 border-t border-slate-200/50"
      >
        {/* Revenue Trend Chart sub-component */}
        <RevenueTrendChart data={dynamicRevenueTrendData} />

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
        />
      </motion.div>

      <GoogleCalendarSync 
        students={students} 
        addClass={addClass} 
        classes={classes} 
        updateStudent={updateStudent} 
      />
    </div>
  );
}
