import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { 
  Banknote, PartyPopper, Flame, Zap, Coins, 
  Settings, Briefcase, Calendar as CalendarIcon, Trophy, Check, 
  Clock, Plus, Trash2, Edit3, BarChart2, CheckCircle2, 
  X, Sun, Sunset, CalendarDays, CheckSquare, Square
} from 'lucide-react';
import { WorkCheckIn } from '../types';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalDaysInCycle: number;
  daysPassedInCycle: number;
  progressPercent: number;
  workingDays: number;
  weekendsLeft: number;
  targetDateFormatted: string;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  emoji: string;
  size: number;
}

const DEFAULT_CHECKINS: WorkCheckIn[] = [
  {
    id: 'chk-1',
    date: '2026-08-01',
    checkInTime: '07:30',
    checkOutTime: '16:30',
    hoursWorked: 8.0,
    shiftType: 'full_day',
    workType: 'company',
    notes: 'Đi làm công ty - Ca chính thức T2-T7',
    createdAt: new Date().toISOString()
  }
];

export function PaydayCountdown({ isNationalDayTheme = false }: { isNationalDayTheme?: boolean; subStyle?: string }) {
  // Mode Tab: 'countdown' or 'checkin'
  const [activeTab, setActiveTab] = useState<'countdown' | 'checkin'>('countdown');

  // Config state - Default 10th of every month
  const [paydayDay, setPaydayDay] = useState<number>(() => {
    const saved = localStorage.getItem('tutorflow_payday_day');
    return saved ? parseInt(saved, 10) : 10;
  });

  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Work Check-In state
  const [checkIns, setCheckIns] = useState<WorkCheckIn[]>(() => {
    const saved = localStorage.getItem('tutorflow_work_checkins');
    if (saved) {
      try { return JSON.parse(saved); } catch { return DEFAULT_CHECKINS; }
    }
    return DEFAULT_CHECKINS;
  });

  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  // Single Check-In Modal State
  const [isCheckInModalOpen, setIsCheckInModalOpen] = useState(false);
  const [editingCheckIn, setEditingCheckIn] = useState<WorkCheckIn | null>(null);
  
  const [formDate, setFormDate] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [formShiftType, setFormShiftType] = useState<'morning' | 'afternoon' | 'full_day'>('full_day');
  const [formCheckInTime, setFormCheckInTime] = useState<string>('07:30');
  const [formCheckOutTime, setFormCheckOutTime] = useState<string>('16:30');
  const [formHoursWorked, setFormHoursWorked] = useState<string>('8.0');
  const [formWorkType, setFormWorkType] = useState<'company' | 'ot' | 'remote' | 'teaching'>('company');
  const [formNotes, setFormNotes] = useState<string>('');

  // Multi-Date Batch Selection State
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [selectedBatchDates, setSelectedBatchDates] = useState<string[]>([]);
  const [batchShiftType, setBatchShiftType] = useState<'morning' | 'afternoon' | 'full_day'>('full_day');
  const [batchWorkType, setBatchWorkType] = useState<'company' | 'ot' | 'remote' | 'teaching'>('company');
  const [batchNotes, setBatchNotes] = useState<string>('');

  // Countdown state
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    totalDaysInCycle: 30,
    daysPassedInCycle: 0,
    progressPercent: 0,
    workingDays: 0,
    weekendsLeft: 0,
    targetDateFormatted: '',
  });

  const [isPayday, setIsPayday] = useState(false);

  // Interactive Energy/Hype Gauge state
  const [cheerCount, setCheerCount] = useState(0);
  const [isSuperHype, setIsSuperHype] = useState(false);
  const [particles, setParticles] = useState<Particle[]>([]);

  // Save config & check-ins
  useEffect(() => {
    localStorage.setItem('tutorflow_payday_day', paydayDay.toString());
  }, [paydayDay]);

  useEffect(() => {
    try {
      localStorage.setItem('tutorflow_work_checkins', JSON.stringify(checkIns));
    } catch (e) {
      console.error('Error saving check-ins to localStorage:', e);
    }
  }, [checkIns]);

  // Sync across tabs/windows
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'tutorflow_work_checkins' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setCheckIns(parsed);
        } catch { /* ignore */ }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Adjust shift times when shiftType changes in single form
  useEffect(() => {
    if (formShiftType === 'morning') {
      setFormCheckInTime('07:30');
      setFormCheckOutTime('11:30');
      setFormHoursWorked('4.0');
    } else if (formShiftType === 'afternoon') {
      setFormCheckInTime('12:30');
      setFormCheckOutTime('16:30');
      setFormHoursWorked('4.0');
    } else if (formShiftType === 'full_day') {
      setFormCheckInTime('07:30');
      setFormCheckOutTime('16:30');
      setFormHoursWorked('8.0');
    }
  }, [formShiftType]);

  // Main countdown calculation algorithm (Monday to Saturday Schedule)
  useEffect(() => {
    const calculateTime = () => {
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth();
      const todayDate = now.getDate();

      // Clamp payday day to max days in current month
      const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
      const validPaydayDay = Math.min(paydayDay, daysInCurrentMonth);

      // Target Payday in current month
      let targetPayday = new Date(year, month, validPaydayDay, 0, 0, 0);
      let previousPayday = new Date(year, month - 1, validPaydayDay, 0, 0, 0);

      // If passed today, set target to next month's payday
      if (now.getTime() >= targetPayday.getTime()) {
        if (todayDate === validPaydayDay) {
          setIsPayday(true);
        } else {
          setIsPayday(false);
          previousPayday = targetPayday;
          const daysInNextMonth = new Date(year, month + 2, 0).getDate();
          const validNextPaydayDay = Math.min(paydayDay, daysInNextMonth);
          targetPayday = new Date(year, month + 1, validNextPaydayDay, 0, 0, 0);
        }
      } else {
        setIsPayday(false);
      }

      const diffMs = targetPayday.getTime() - now.getTime();

      if (diffMs <= 0 || (todayDate === validPaydayDay && now.getHours() < 24)) {
        setIsPayday(true);
        setTimeLeft({
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
          totalDaysInCycle: 30,
          daysPassedInCycle: 30,
          progressPercent: 100,
          workingDays: 0,
          weekendsLeft: 0,
          targetDateFormatted: targetPayday.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }),
        });
        return;
      }

      setIsPayday(false);

      const totalCycleMs = targetPayday.getTime() - previousPayday.getTime();
      const elapsedCycleMs = now.getTime() - previousPayday.getTime();
      const progress = Math.min(100, Math.max(0, (elapsedCycleMs / totalCycleMs) * 100));

      const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diffMs / (1000 * 60)) % 60);
      const seconds = Math.floor((diffMs / 1000) % 60);

      const totalDaysCycle = Math.round(totalCycleMs / (1000 * 60 * 60 * 24));
      const daysPassed = Math.max(0, totalDaysCycle - days);

      // Company Work Schedule: Monday (1) to Saturday (6) are working days! Sunday (0) is weekend!
      let workDaysCount = 0;
      let weekendsCount = 0;
      const cur = new Date(now);
      cur.setDate(cur.getDate() + 1); // start from tomorrow
      while (cur < targetPayday) {
        const dayOfWeek = cur.getDay();
        if (dayOfWeek === 0) { // Sunday only
          weekendsCount++;
        } else { // Mon (1) - Sat (6)
          workDaysCount++;
        }
        cur.setDate(cur.getDate() + 1);
      }

      // Include today if it's a working day (Mon - Sat)
      const todayDayOfWeek = now.getDay();
      if (todayDayOfWeek !== 0) {
        workDaysCount++;
      }

      const formattedTarget = targetPayday.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });

      setTimeLeft({
        days,
        hours,
        minutes,
        seconds,
        totalDaysInCycle: totalDaysCycle,
        daysPassedInCycle: daysPassed,
        progressPercent: Math.round(progress),
        workingDays: Math.max(0, workDaysCount),
        weekendsLeft: Math.max(0, weekendsCount),
        targetDateFormatted: formattedTarget,
      });
    };

    calculateTime();
    const interval = setInterval(() => {
      const container = document.getElementById('payday-countdown-root');
      if (container && container.offsetWidth === 0) {
         // Component is hidden via display: none, skip React state update to save CPU
         return;
      }
      calculateTime();
    }, 1000);
    return () => clearInterval(interval);
  }, [paydayDay]);

  // Check if user has checked in today
  const todayStr = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  const hasCheckedInToday = useMemo(() => {
    return checkIns.some(c => c.date === todayStr);
  }, [checkIns, todayStr]);

  // Quick 1-click Check-in Today (Full Day)
  const handleQuickCheckInToday = () => {
    if (hasCheckedInToday) {
      toast.info('Bạn đã check-in ngày hôm nay rồi!');
      return;
    }
    const newEntry: WorkCheckIn = {
      id: `chk-${Date.now()}`,
      date: todayStr,
      checkInTime: '07:30',
      checkOutTime: '16:30',
      hoursWorked: 8.0,
      shiftType: 'full_day',
      workType: 'company',
      notes: 'Check-in ca công ty (Sáng + Chiều)',
      createdAt: new Date().toISOString(),
    };
    const nextList = [newEntry, ...checkIns];
    setCheckIns(nextList);
    try {
      localStorage.setItem('tutorflow_work_checkins', JSON.stringify(nextList));
    } catch (e) {
      console.error(e);
    }
    toast.success(`Check-in thành công ngày hôm nay ${todayStr} (+8.0h)!`);
  };

  // Open single check-in modal
  const openCheckInModal = (entry?: WorkCheckIn) => {
    if (entry) {
      setEditingCheckIn(entry);
      setFormDate(entry.date);
      setFormShiftType(entry.shiftType || 'full_day');
      setFormCheckInTime(entry.checkInTime);
      setFormCheckOutTime(entry.checkOutTime);
      setFormHoursWorked(entry.hoursWorked.toString());
      setFormWorkType(entry.workType);
      setFormNotes(entry.notes || '');
    } else {
      setEditingCheckIn(null);
      setFormDate(todayStr);
      setFormShiftType('full_day');
      setFormCheckInTime('07:30');
      setFormCheckOutTime('16:30');
      setFormHoursWorked('8.0');
      setFormWorkType('company');
      setFormNotes('');
    }
    setIsCheckInModalOpen(true);
  };

  // Save single check-in
  const handleSaveCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    const hrs = parseFloat(formHoursWorked) || 8.0;

    let nextList: WorkCheckIn[];
    if (editingCheckIn) {
      nextList = checkIns.map(c => c.id === editingCheckIn.id ? {
        ...c,
        date: formDate,
        shiftType: formShiftType,
        checkInTime: formCheckInTime,
        checkOutTime: formCheckOutTime,
        hoursWorked: hrs,
        workType: formWorkType,
        notes: formNotes,
      } : c);
      toast.success('Đã cập nhật ca làm việc thành công!');
    } else {
      const newEntry: WorkCheckIn = {
        id: `chk-${Date.now()}`,
        date: formDate,
        shiftType: formShiftType,
        checkInTime: formCheckInTime,
        checkOutTime: formCheckOutTime,
        hoursWorked: hrs,
        workType: formWorkType,
        notes: formNotes,
        createdAt: new Date().toISOString(),
      };
      nextList = [newEntry, ...checkIns];
      toast.success(`Ghi nhận check-in ngày ${formDate} (${hrs}h) thành công!`);
    }

    setCheckIns(nextList);
    try {
      localStorage.setItem('tutorflow_work_checkins', JSON.stringify(nextList));
    } catch (err) {
      console.error(err);
    }

    setIsCheckInModalOpen(false);
  };

  // Open Batch Check-In Modal
  const openBatchModal = () => {
    setSelectedBatchDates([]);
    setBatchShiftType('full_day');
    setBatchWorkType('company');
    setBatchNotes('');
    setIsBatchModalOpen(true);
  };

  // Batch Save Selected Dates
  const handleBatchSaveCheckIn = () => {
    if (selectedBatchDates.length === 0) return;

    let shiftTimes = { in: '07:30', out: '16:30', hrs: 8.0 };
    if (batchShiftType === 'morning') {
      shiftTimes = { in: '07:30', out: '11:30', hrs: 4.0 };
    } else if (batchShiftType === 'afternoon') {
      shiftTimes = { in: '12:30', out: '16:30', hrs: 4.0 };
    }

    const newEntries: WorkCheckIn[] = selectedBatchDates.map((d, idx) => ({
      id: `chk-${Date.now()}-${idx}`,
      date: d,
      checkInTime: shiftTimes.in,
      checkOutTime: shiftTimes.out,
      hoursWorked: shiftTimes.hrs,
      shiftType: batchShiftType,
      workType: batchWorkType,
      notes: batchNotes || `Check-in ${batchShiftType === 'morning' ? 'Ca Sáng' : batchShiftType === 'afternoon' ? 'Ca Chiều' : 'Cả 2 Ca'}`,
      createdAt: new Date().toISOString(),
    }));

    // Replace or merge entries for existing dates
    const existingDatesSet = new Set(selectedBatchDates);
    const filteredPrev = checkIns.filter(c => !existingDatesSet.has(c.date));
    const nextList = [...newEntries, ...filteredPrev];

    setCheckIns(nextList);
    try {
      localStorage.setItem('tutorflow_work_checkins', JSON.stringify(nextList));
    } catch (err) {
      console.error(err);
    }

    toast.success(`Đã ghi nhận check-in thành công cho ${selectedBatchDates.length} ngày!`);
    setIsBatchModalOpen(false);
  };

  // Delete check-in
  const handleDeleteCheckIn = (id: string) => {
    const nextList = checkIns.filter(c => c.id !== id);
    setCheckIns(nextList);
    try {
      localStorage.setItem('tutorflow_work_checkins', JSON.stringify(nextList));
    } catch (err) {
      console.error(err);
    }
    toast.success('Đã xóa lượt check-in');
  };

  // Monthly statistics calculations
  const monthFilteredCheckIns = useMemo(() => {
    return checkIns.filter(c => c.date.startsWith(selectedMonth));
  }, [checkIns, selectedMonth]);

  const monthlyStats = useMemo(() => {
    const totalHours = monthFilteredCheckIns.reduce((sum, c) => sum + (c.hoursWorked || 0), 0);
    const companyHours = monthFilteredCheckIns.filter(c => c.workType === 'company').reduce((sum, c) => sum + c.hoursWorked, 0);
    const otHours = monthFilteredCheckIns.filter(c => c.workType === 'ot').reduce((sum, c) => sum + c.hoursWorked, 0);
    const teachingHours = monthFilteredCheckIns.filter(c => c.workType === 'teaching').reduce((sum, c) => sum + c.hoursWorked, 0);
    const daysCheckedIn = monthFilteredCheckIns.length;

    // Calculate total Mon-Sat days in selected month
    const [yearStr, monthStr] = selectedMonth.split('-');
    const y = parseInt(yearStr, 10);
    const m = parseInt(monthStr, 10);
    const totalDaysInMonth = new Date(y, m, 0).getDate();
    let totalWorkDaysInMonth = 0;
    for (let day = 1; day <= totalDaysInMonth; day++) {
      const d = new Date(y, m - 1, day);
      if (d.getDay() !== 0) { // Mon-Sat
        totalWorkDaysInMonth++;
      }
    }

    const avgHoursPerDay = daysCheckedIn > 0 ? (totalHours / daysCheckedIn).toFixed(1) : '0.0';
    const targetMonthlyHours = totalWorkDaysInMonth * 8;
    const completionPercent = targetMonthlyHours > 0 ? Math.min(100, Math.round((totalHours / targetMonthlyHours) * 100)) : 0;

    return {
      totalHours: totalHours.toFixed(1),
      companyHours: companyHours.toFixed(1),
      otHours: otHours.toFixed(1),
      teachingHours: teachingHours.toFixed(1),
      daysCheckedIn,
      totalWorkDaysInMonth,
      avgHoursPerDay,
      targetMonthlyHours,
      completionPercent,
    };
  }, [monthFilteredCheckIns, selectedMonth]);

  // Offset for first day of month (Monday = 0, Sunday = 6)
  const firstDayOffset = useMemo(() => {
    const [yearStr, monthStr] = selectedMonth.split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    const firstDate = new Date(year, month - 1, 1);
    const dayOfWeek = firstDate.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    return (dayOfWeek + 6) % 7;
  }, [selectedMonth]);

  // Calendar Days array generator for batch modal
  const monthCalendarDays = useMemo(() => {
    const [yearStr, monthStr] = selectedMonth.split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    const totalDays = new Date(year, month, 0).getDate();
    
    const days = [];
    for (let d = 1; d <= totalDays; d++) {
      const dateObj = new Date(year, month - 1, d);
      const dayOfWeek = dateObj.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({
        dayNumber: d,
        dateStr,
        dayOfWeek,
        isSunday: dayOfWeek === 0,
        isWorkDay: dayOfWeek >= 1 && dayOfWeek <= 6, // Mon-Sat
      });
    }
    return days;
  }, [selectedMonth]);

  // Quick select Mon-Sat in month
  const handleSelectAllWorkDays = () => {
    const workDayDates = monthCalendarDays.filter(d => d.isWorkDay).map(d => d.dateStr);
    setSelectedBatchDates(workDayDates);
  };

  const handleClearBatchSelection = () => {
    setSelectedBatchDates([]);
  };

  const toggleBatchDate = (dateStr: string) => {
    setSelectedBatchDates(prev => 
      prev.includes(dateStr) ? prev.filter(d => d !== dateStr) : [...prev, dateStr]
    );
  };

  // Handle Boost / Energy Click
  const handleBoostEnergy = (e: React.MouseEvent<HTMLButtonElement>) => {
    setCheerCount((prev) => {
      const next = prev + 1;
      if (next % 5 === 0 && !isSuperHype) {
        setIsSuperHype(true);
        setTimeout(() => setIsSuperHype(false), 10000);
      }
      return next;
    });

    const rect = e.currentTarget.getBoundingClientRect();
    const emojis = ['💵', '💰', '🪙', '✨', '🎉', '🚀', '🔥', '💎', '⭐'];
    const count = isSuperHype ? 8 : 5;
    const newParticles: Particle[] = Array.from({ length: count }).map((_, i) => ({
      id: Date.now() + i + Math.random(),
      x: e.clientX - rect.left + (Math.random() * 60 - 30),
      y: e.clientY - rect.top,
      vx: (Math.random() - 0.5) * 60,
      vy: -(Math.random() * 80 + 60),
      emoji: emojis[Math.floor(Math.random() * emojis.length)],
      size: Math.random() * 8 + 20,
    }));

    setParticles((prev) => [...prev.slice(-20), ...newParticles]);

    setTimeout(() => {
      setParticles((prev) => prev.filter((p) => !newParticles.some((np) => np.id === p.id)));
    }, 1200);
  };

  const getMotivationalMessage = () => {
    if (isPayday) return '🎉 Lương đã về tài khoản! Tận hưởng thành quả làm việc chăm chỉ thôi!';
    if (isSuperHype) return '🚀 SIÊU NĂNG LƯỢNG! Đã tích lũy được nhiều giờ làm việc chất lượng!';
    if (timeLeft.days === 0) return '⚡ CHỈ CÒN VÀI GIỜ NỮA TỚI GIỜ NHẬN LƯƠNG!';
    if (timeLeft.days <= 3) return '🔥 SẮP TỚI RỒI! Chỉ còn 3 ngày làm việc nữa thôi!';
    if (timeLeft.days <= 7) return '💪 Cố gắng duy trì lịch check-in đều đặn ca sáng/chiều T2-T7 nhé!';
    return '🌱 Lịch làm việc công ty T2-T7 (Ca Sáng 07:30 - 11:30 & Ca Chiều 12:30 - 16:30). Chúc bạn làm việc hiệu quả!';
  };

  return (
    <div id="payday-countdown-root" className="space-y-6 mb-8 select-none">
      
      {/* Top Main Banner Container */}
      <div className={`relative overflow-hidden rounded-[32px] border-4 border-b-[8px] p-6 sm:p-8 transition-all duration-300 ${
        isNationalDayTheme
          ? 'bg-gradient-to-br from-[#da251d] via-[#c41c15] to-[#8a1713] border-[#ffff00]/80 border-b-[#8a1713] text-white shadow-xl'
          : isPayday
          ? 'bg-gradient-to-b from-amber-300 via-amber-200 to-yellow-100 border-amber-500 border-b-amber-600 text-slate-900 shadow-xl'
          : isSuperHype
          ? 'bg-gradient-to-br from-teal-600 via-emerald-700 to-indigo-800 border-yellow-400 border-b-yellow-600 text-white shadow-xl'
          : 'bg-gradient-to-b from-emerald-600 via-emerald-700 to-teal-800 border-emerald-800 border-b-emerald-950 text-white shadow-xl'
      }`}>
        
        {/* Background Dot Grid */}
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_2px_2px,rgba(255,255,255,0.9)_1px,transparent_0)] [background-size:20px_20px] pointer-events-none"></div>

        {/* Top Header Controls Bar */}
        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 pb-6 border-b-2 border-white/20">
          
          {/* Left Title & Tab Selector */}
          <div className="flex items-center gap-3.5">
            <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-[22px] border-4 border-b-[6px] flex items-center justify-center shrink-0 shadow-lg ${
              isNationalDayTheme
                ? 'bg-[#ffff00] border-[#ffc107] border-b-[#da251d] text-[#da251d]'
                : isPayday
                ? 'bg-amber-400 border-amber-600 border-b-amber-800 text-amber-950'
                : 'bg-emerald-400 border-emerald-600 border-b-emerald-900 text-emerald-950'
            }`}>
              {isPayday ? (
                <PartyPopper className={`w-7 h-7 sm:w-9 sm:h-9 ${isNationalDayTheme ? 'text-[#da251d]' : 'text-amber-950'}`} />
              ) : (
                <Banknote className={`w-7 h-7 sm:w-9 sm:h-9 ${isNationalDayTheme ? 'text-[#da251d]' : 'text-emerald-950'}`} />
              )}
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1.5">
                {/* Active Mode Tabs */}
                <div className="inline-flex bg-black/25 p-1 rounded-2xl border border-white/20 backdrop-blur-xs">
                  <button
                    onClick={() => setActiveTab('countdown')}
                    className={`px-3 py-1 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
                      activeTab === 'countdown'
                        ? (isNationalDayTheme ? 'bg-[#ffff00] text-[#da251d] shadow-sm' : 'bg-white text-emerald-900 shadow-sm')
                        : 'text-white/80 hover:text-white'
                    }`}
                  >
                    💸 Đếm Ngược Lương
                  </button>
                  <button
                    onClick={() => setActiveTab('checkin')}
                    className={`px-3 py-1 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                      activeTab === 'checkin'
                        ? (isNationalDayTheme ? 'bg-[#ffff00] text-[#da251d] shadow-sm' : 'bg-white text-emerald-900 shadow-sm')
                        : 'text-white/80 hover:text-white'
                    }`}
                  >
                    <Clock className={`w-3.5 h-3.5 ${isNationalDayTheme ? 'text-[#da251d]' : 'text-amber-300'}`} />
                    <span>Check-in Ca Sáng/Chiều</span>
                  </button>
                </div>

                <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full whitespace-nowrap ${isNationalDayTheme ? 'bg-[#ffff00] text-[#da251d] border border-[#ffc107]' : 'bg-yellow-400 text-slate-900 border border-slate-900'} shadow-xs`}>
                  Ngày {paydayDay} Hàng Tháng
                </span>
              </div>

              <h2 className={`text-2xl sm:text-3xl font-black tracking-tight ${isNationalDayTheme ? 'text-[#ffff00] drop-shadow-md' : isPayday ? 'text-amber-950' : 'text-white'}`}>
                {activeTab === 'countdown'
                  ? (isPayday ? 'Hôm Nay Là Ngày Nhận Lương! 🎉' : 'Đếm Ngược Tới Ngày Tinh Tinh 💸')
                  : 'Thống Kê Ca Sáng/Chiều & Giờ Làm ⏱️'
                }
              </h2>

              <div className={`text-xs sm:text-sm font-bold mt-1 flex items-center gap-2 flex-wrap ${isNationalDayTheme ? 'text-white/90' : isPayday ? 'text-amber-900/80' : 'text-emerald-100/90'}`}>
                <span className="whitespace-nowrap">Lương cố định: <strong className="font-black text-amber-200">Ngày {paydayDay} hàng tháng</strong></span>
                <span className="opacity-40">•</span>
                <span className="whitespace-nowrap">Dự kiến nhận: <strong className="font-black text-yellow-300">{timeLeft.targetDateFormatted}</strong></span>
              </div>
            </div>
          </div>

          {/* Right Controls Bar */}
          <div className="relative flex items-center gap-2 flex-wrap lg:flex-nowrap w-full lg:w-auto justify-start lg:justify-end">
            
            {/* Quick Check-in Today Button */}
            <button
              onClick={handleQuickCheckInToday}
              disabled={hasCheckedInToday}
              className={`px-3.5 py-2.5 rounded-2xl font-black text-xs border-2 border-b-4 flex items-center gap-2 transition-all duration-150 active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
                hasCheckedInToday
                  ? (isNationalDayTheme ? 'bg-red-950/60 text-yellow-200 border-red-800/80 cursor-default' : 'bg-emerald-900/50 text-emerald-200 border-emerald-700/60 cursor-default')
                  : (isNationalDayTheme ? 'bg-[#ffff00] text-[#da251d] hover:bg-yellow-300 border-[#ffc107] border-b-[#b01e18] shadow-md' : 'bg-white text-emerald-900 hover:bg-emerald-50 border-white border-b-slate-300 shadow-md')
              }`}
              title="Check-in nhanh cả ngày hôm nay (8h)"
            >
              <CheckCircle2 className={`w-4 h-4 shrink-0 ${hasCheckedInToday ? (isNationalDayTheme ? 'text-yellow-300' : 'text-emerald-300') : (isNationalDayTheme ? 'text-[#da251d]' : 'text-emerald-600')}`} />
              <span>{hasCheckedInToday ? 'Đã Check-in Hôm Nay ✓' : 'Check-in Cả Ngày (+8h)'}</span>
            </button>

            {/* Batch Check-in Button */}
            <button
              onClick={openBatchModal}
              className="px-3.5 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-amber-950 border-2 border-amber-600 border-b-4 font-black text-xs flex items-center gap-1.5 cursor-pointer transition-all duration-150 active:scale-95 shadow-md whitespace-nowrap shrink-0"
              title="Chọn nhiều ngày cùng lúc để check-in"
            >
              <CalendarDays className="w-4 h-4 text-amber-950 shrink-0" />
              <span>Chọn Nhiều Ngày</span>
            </button>

            {/* Settings Button */}
            <button
              onClick={() => setShowSettingsModal(true)}
              className="p-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border-2 border-white/30 text-white transition-all duration-150 active:scale-95 cursor-pointer shadow-xs shrink-0 flex items-center gap-1.5 font-bold text-xs"
              title="Cài đặt ngày nhận lương"
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Cài Đặt</span>
            </button>

            {/* Boost Button */}
            <button
              onClick={handleBoostEnergy}
              className={`px-3 py-2.5 rounded-2xl font-black text-xs border-2 border-b-4 shadow-md flex items-center gap-1.5 cursor-pointer transition-all duration-150 active:scale-95 whitespace-nowrap shrink-0 ${
                isSuperHype
                  ? 'bg-amber-300 border-amber-600 border-b-amber-800 text-amber-950'
                  : 'bg-amber-400 hover:bg-amber-300 text-amber-950 border-amber-600 border-b-amber-800'
              }`}
            >
              <Zap className="w-4 h-4 text-amber-950 fill-amber-950 shrink-0" />
              <span>Tăng Tốc</span>
              {cheerCount > 0 && <span className="text-[10px] bg-amber-950 text-amber-300 px-1.5 py-0.5 rounded-full font-extrabold">+{cheerCount}</span>}
            </button>

            {/* Floating particles */}
            <AnimatePresence>
              {particles.map((p) => (
                <motion.span
                  key={p.id}
                  initial={{ opacity: 1, y: p.y, x: p.x, scale: 0.5 }}
                  animate={{ opacity: 0, y: p.y + p.vy, x: p.x + p.vx, scale: 1.4 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1 }}
                  className="absolute pointer-events-none z-50 font-black drop-shadow-sm"
                  style={{ top: 0, left: 0, fontSize: `${p.size}px` }}
                >
                  {p.emoji}
                </motion.span>
              ))}
            </AnimatePresence>
          </div>

        </div>

        {/* Tab 1: Countdown View */}
        {activeTab === 'countdown' && (
          <div className="relative z-10 pt-6 space-y-5">
            {!isPayday ? (
              <>
                {/* 4 Clean Flat Countdown Digit Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                  <DigitCard 
                    BlockValue={timeLeft.days} 
                    Label="NGÀY LÀM VIỆC" 
                    SubLabel={`${timeLeft.workingDays} ngày T2-T7`}
                    AccentColor={isNationalDayTheme ? "bg-[#ffff00] border-[#ffc107] border-b-[#da251d] text-[#da251d]" : "bg-sky-400 border-sky-600 border-b-sky-700 text-sky-950"}
                    isNationalDayTheme={isNationalDayTheme}
                  />
                  <DigitCard 
                    BlockValue={timeLeft.hours} 
                    Label="GIỜ" 
                    AccentColor={isNationalDayTheme ? "bg-[#ffc107] border-[#ffb300] border-b-[#da251d] text-[#da251d]" : "bg-amber-400 border-amber-600 border-b-amber-700 text-amber-950"}
                    isNationalDayTheme={isNationalDayTheme}
                  />
                  <DigitCard 
                    BlockValue={timeLeft.minutes} 
                    Label="PHÚT" 
                    AccentColor={isNationalDayTheme ? "bg-red-200 border-red-400 border-b-red-600 text-[#da251d]" : "bg-purple-400 border-purple-600 border-b-purple-700 text-purple-950"}
                    isNationalDayTheme={isNationalDayTheme}
                  />
                  <DigitCard 
                    BlockValue={timeLeft.seconds} 
                    Label="GIÂY" 
                    AccentColor={isNationalDayTheme ? "bg-[#da251d] border-[#b01e18] border-b-[#8a1713] text-[#ffff00]" : "bg-rose-400 border-rose-600 border-b-rose-700 text-rose-950"}
                    isNationalDayTheme={isNationalDayTheme}
                  />
                </div>

                {/* Quick Info Bar */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-bold pt-1">
                  <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-sky-400/20 text-sky-300 border border-sky-300/30 flex items-center justify-center shrink-0">
                      <Briefcase className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-emerald-100/80 text-[10px] uppercase font-bold tracking-wider">Lịch Làm Công Ty</div>
                      <div className="text-white text-xs font-black">{timeLeft.workingDays} ngày làm việc (T2-T7)</div>
                    </div>
                  </div>

                  <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-amber-400/20 text-amber-300 border border-amber-300/30 flex items-center justify-center shrink-0">
                      <CalendarIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-emerald-100/80 text-[10px] uppercase font-bold tracking-wider">Ngày Nghỉ Chủ Nhật</div>
                      <div className="text-white text-xs font-black">{timeLeft.weekendsLeft} ngày Chủ Nhật nghỉ</div>
                    </div>
                  </div>

                  <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-purple-400/20 text-purple-300 border border-purple-300/30 flex items-center justify-center shrink-0">
                      <Trophy className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-emerald-100/80 text-[10px] uppercase font-bold tracking-wider">Tiến Độ Chu Kỳ</div>
                      <div className="text-white text-xs font-black">Đã trôi qua {timeLeft.progressPercent}%</div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-8 bg-white/30 backdrop-blur-md border-4 border-amber-500 border-b-[8px] rounded-3xl text-center shadow-xl">
                <div className="text-6xl mb-3">💸 💰 🎁</div>
                <h3 className="text-2xl font-black text-amber-950">LƯƠNG ĐÃ ĐƯỢC CHUYỂN VÀO TÀI KHOẢN!</h3>
                <p className="text-sm font-bold text-amber-900 mt-1">Chúc mừng bạn đã hoàn thành xuất sắc tháng làm việc!</p>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Monthly Work Hours & Check-in Stats View */}
        {activeTab === 'checkin' && (
          <div className="relative z-10 pt-6 space-y-5">
            
            {/* Filter Month & Actions */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white/15 backdrop-blur-md p-4 rounded-2xl border border-white/20">
              <div className="flex items-center gap-2">
                <BarChart2 className="w-5 h-5 text-yellow-300" />
                <span className="text-sm font-black uppercase tracking-wider text-white">Tháng Thống Kê:</span>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="bg-white text-slate-900 font-extrabold text-xs px-3 py-1.5 rounded-xl border border-slate-300 outline-none cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={openBatchModal}
                  className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs border-2 border-amber-600 border-b-4 shadow-sm flex items-center gap-1.5 cursor-pointer transition-transform duration-150 active:scale-95"
                >
                  <CalendarDays className="w-4 h-4" />
                  <span>Chọn Nhiều Ngày</span>
                </button>

                <button
                  onClick={() => openCheckInModal()}
                  className="px-3.5 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black text-xs border-2 border-yellow-600 border-b-4 shadow-sm flex items-center gap-1.5 cursor-pointer transition-transform duration-150 active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm 1 Ngày</span>
                </button>
              </div>
            </div>

            {/* 4 Summary Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white/95 text-slate-900 p-4 rounded-2xl border-2 border-slate-200 border-b-4 shadow-sm">
                <div className="text-[11px] font-extrabold uppercase text-slate-500 tracking-wider">Tổng Giờ Làm</div>
                <div className="text-2xl font-black text-emerald-700 mt-1">{monthlyStats.totalHours} <span className="text-xs text-slate-500">giờ</span></div>
                <div className="text-[10px] font-bold text-slate-500 mt-1">Chỉ tiêu: {monthlyStats.targetMonthlyHours}h/tháng</div>
              </div>

              <div className="bg-white/95 text-slate-900 p-4 rounded-2xl border-2 border-slate-200 border-b-4 shadow-sm">
                <div className="text-[11px] font-extrabold uppercase text-slate-500 tracking-wider">Số Ngày Check-in</div>
                <div className="text-2xl font-black text-sky-700 mt-1">{monthlyStats.daysCheckedIn} / {monthlyStats.totalWorkDaysInMonth} <span className="text-xs text-slate-500">ngày</span></div>
                <div className="text-[10px] font-bold text-sky-600 mt-1">Lịch T2 - T7</div>
              </div>

              <div className="bg-white/95 text-slate-900 p-4 rounded-2xl border-2 border-slate-200 border-b-4 shadow-sm">
                <div className="text-[11px] font-extrabold uppercase text-slate-500 tracking-wider">TB Giờ / Ngày</div>
                <div className="text-2xl font-black text-purple-700 mt-1">{monthlyStats.avgHoursPerDay} <span className="text-xs text-slate-500">giờ/ngày</span></div>
                <div className="text-[10px] font-bold text-purple-600 mt-1">Chuẩn 8.0h/ngày</div>
              </div>

              <div className="bg-white/95 text-slate-900 p-4 rounded-2xl border-2 border-slate-200 border-b-4 shadow-sm">
                <div className="text-[11px] font-extrabold uppercase text-slate-500 tracking-wider">Giờ Làm Thêm (OT)</div>
                <div className="text-2xl font-black text-amber-700 mt-1">{monthlyStats.otHours} <span className="text-xs text-slate-500">giờ</span></div>
                <div className="text-[10px] font-bold text-amber-600 mt-1">Tăng ca / Dự án</div>
              </div>
            </div>

            {/* Check-in Log Table / List for selected month */}
            <div className="bg-white text-slate-900 rounded-2xl p-4 border-2 border-slate-200 shadow-sm">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-3 flex items-center justify-between">
                <span>Lịch Sử Check-in Tháng {selectedMonth}</span>
                <span className="text-emerald-600 font-bold">{monthFilteredCheckIns.length} ca ghi nhận</span>
              </h4>

              {monthFilteredCheckIns.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs font-semibold">
                  Chưa có dữ liệu check-in trong tháng {selectedMonth}. Hãy nhấn "Chọn Nhiều Ngày" hoặc "Check-in Cả Ngày" nhé!
                </div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {monthFilteredCheckIns.map((item) => (
                    <div 
                      key={item.id} 
                      className="p-3 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs font-bold transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center justify-center shrink-0">
                          {item.shiftType === 'morning' ? <Sun className="w-4 h-4 text-amber-600" /> :
                           item.shiftType === 'afternoon' ? <Sunset className="w-4 h-4 text-orange-600" /> :
                           <Clock className="w-4 h-4 text-emerald-700" />}
                        </div>
                        <div>
                          <div className="text-slate-900 font-extrabold flex items-center gap-2 flex-wrap">
                            <span>{new Date(item.date).toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' })}</span>
                            
                            <span className={`px-2 py-0.2 rounded-md text-[10px] font-extrabold uppercase ${
                              item.shiftType === 'morning' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                              item.shiftType === 'afternoon' ? 'bg-orange-100 text-orange-800 border border-orange-200' :
                              'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            }`}>
                              {item.shiftType === 'morning' ? 'Ca Sáng (4h)' :
                               item.shiftType === 'afternoon' ? 'Ca Chiều (4h)' : 'Cả 2 Ca (8h)'}
                            </span>

                            <span className={`px-2 py-0.2 rounded-md text-[10px] uppercase ${
                              item.workType === 'ot' ? 'bg-amber-100 text-amber-800' :
                              item.workType === 'teaching' ? 'bg-purple-100 text-purple-800' :
                              'bg-slate-200 text-slate-800'
                            }`}>
                              {item.workType === 'ot' ? 'OT' : item.workType === 'teaching' ? 'Dạy học' : 'Công ty'}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                            {item.checkInTime} - {item.checkOutTime} ({item.hoursWorked} giờ) {item.notes && `• ${item.notes}`}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => openCheckInModal(item)}
                          className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-200 cursor-pointer"
                          title="Sửa"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteCheckIn(item.id)}
                          className="p-1.5 text-rose-500 hover:text-rose-700 rounded-lg hover:bg-rose-50 cursor-pointer"
                          title="Xóa"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

        {/* Progress Bar & Quote */}
        <div className="relative z-10 mt-6 pt-5 border-t border-white/20 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 w-full md:w-auto flex-1">
            <div className="w-9 h-9 rounded-2xl bg-amber-300 border border-white/40 flex items-center justify-center text-amber-950 shrink-0 shadow-sm">
              <Coins className="w-4 h-4" />
            </div>
            <div className="bg-white/95 text-slate-800 text-xs font-black px-4 py-2.5 rounded-2xl border-2 border-slate-200 border-b-4 shadow-sm flex-1">
              {getMotivationalMessage()}
            </div>
          </div>

          <div className="w-full md:w-72 lg:w-80 shrink-0">
            <div className="flex justify-between items-center text-xs font-bold mb-1.5 text-emerald-100">
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <Flame className="w-3.5 h-3.5 text-amber-300 fill-amber-300 shrink-0" />
                <span>Tiến độ nhận lương (Ngày {paydayDay})</span>
              </span>
              <span className="text-yellow-300 font-black text-sm">{timeLeft.progressPercent}%</span>
            </div>
            <div className="h-3.5 w-full bg-black/30 rounded-full border border-white/30 overflow-hidden p-0.5 relative shadow-inner">
              <div
                style={{ width: `${timeLeft.progressPercent}%` }}
                className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-200 rounded-full transition-all duration-300 shadow-sm"
              />
            </div>
          </div>
        </div>

      </div>

      {/* Settings Modal - Payday Day Config */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {showSettingsModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-md bg-white rounded-[28px] p-6 shadow-2xl border-4 border-slate-200 text-slate-900 my-auto"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-amber-100 text-amber-700 rounded-2xl">
                      <CalendarIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-black">Cài Đặt Ngày Nhận Lương</h3>
                      <p className="text-xs font-medium text-slate-500">Mặc định: Ngày 10 mỗi tháng</p>
                    </div>
                  </div>
                  <button onClick={() => setShowSettingsModal(false)} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4 my-4">
                  <label className="block text-xs font-black uppercase text-slate-500">Chọn ngày nhận lương:</label>
                  <div className="grid grid-cols-4 gap-2">
                    {[1, 5, 10, 15, 20, 25, 28, 30].map((d) => (
                      <button
                        key={d}
                        onClick={() => setPaydayDay(d)}
                        className={`py-2.5 px-2 rounded-xl font-black text-xs border-2 border-b-4 transition-all cursor-pointer ${
                          paydayDay === d
                            ? 'bg-amber-400 border-amber-600 border-b-amber-800 text-amber-950 scale-102'
                            : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        Ngày {d}
                      </button>
                    ))}
                  </div>

                  <div className="pt-1">
                    <label className="block text-xs font-black uppercase text-slate-500 mb-1">Hoặc nhập ngày tùy chỉnh (1-31):</label>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      value={paydayDay}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (!isNaN(val) && val >= 1 && val <= 31) setPaydayDay(val);
                      }}
                      className="w-full px-4 py-2.5 rounded-xl border-2 border-slate-200 font-extrabold outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <button
                  onClick={() => setShowSettingsModal(false)}
                  className="w-full py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 border-2 border-amber-600 border-b-4 text-amber-950 font-black cursor-pointer shadow-sm transition-transform active:scale-95"
                >
                  Lưu Thay Đổi
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Multi-Date Batch Check-In Modal */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {isBatchModalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-lg bg-white rounded-[28px] p-6 shadow-2xl border-4 border-slate-200 text-slate-900 max-h-[90vh] overflow-y-auto my-auto"
              >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-amber-100 text-amber-800 rounded-2xl">
                    <CalendarDays className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black">Chọn Nhiều Ngày Để Check-in</h3>
                    <p className="text-xs font-medium text-slate-500">Tháng {selectedMonth} (Lịch T2-T7)</p>
                  </div>
                </div>
                <button onClick={() => setIsBatchModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Shift Preset Selection */}
              <div className="space-y-4 mb-4">
                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-2">Chọn Ca Làm Việc:</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setBatchShiftType('morning')}
                      className={`p-2.5 rounded-xl border-2 border-b-4 font-black text-xs flex flex-col items-center gap-1 cursor-pointer transition-all ${
                        batchShiftType === 'morning'
                          ? 'bg-amber-100 border-amber-500 text-amber-900 scale-102'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Sun className="w-4 h-4 text-amber-600" />
                      <span>Ca Sáng (4h)</span>
                      <span className="text-[10px] text-slate-500 font-normal">07:30 - 11:30</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setBatchShiftType('afternoon')}
                      className={`p-2.5 rounded-xl border-2 border-b-4 font-black text-xs flex flex-col items-center gap-1 cursor-pointer transition-all ${
                        batchShiftType === 'afternoon'
                          ? 'bg-orange-100 border-orange-500 text-orange-900 scale-102'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Sunset className="w-4 h-4 text-orange-600" />
                      <span>Ca Chiều (4h)</span>
                      <span className="text-[10px] text-slate-500 font-normal">12:30 - 16:30</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setBatchShiftType('full_day')}
                      className={`p-2.5 rounded-xl border-2 border-b-4 font-black text-xs flex flex-col items-center gap-1 cursor-pointer transition-all ${
                        batchShiftType === 'full_day'
                          ? 'bg-emerald-100 border-emerald-500 text-emerald-900 scale-102'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Clock className="w-4 h-4 text-emerald-600" />
                      <span>Cả 2 Ca (8h)</span>
                      <span className="text-[10px] text-slate-500 font-normal">07:30 - 16:30</span>
                    </button>
                  </div>
                </div>

                {/* Quick Selection Helpers */}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-black text-slate-700">
                    Đã chọn: <span className="text-emerald-700 font-black">{selectedBatchDates.length} ngày</span>
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleSelectAllWorkDays}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px] hover:bg-emerald-100 cursor-pointer"
                    >
                      Chọn Tất Cả T2-T7
                    </button>
                    <button
                      type="button"
                      onClick={handleClearBatchSelection}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 border border-slate-200 font-bold text-[11px] hover:bg-slate-200 cursor-pointer"
                    >
                      Bỏ Chọn
                    </button>
                  </div>
                </div>

                {/* Calendar Days Grid */}
                <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-3">
                  <div className="grid grid-cols-7 gap-1 text-center font-black text-[11px] text-slate-500 mb-2">
                    <span>T2</span><span>T3</span><span>T4</span><span>T5</span><span>T6</span><span>T7</span><span className="text-rose-500">CN</span>
                  </div>

                  <div className="grid grid-cols-7 gap-1">
                    {/* Empty placeholder cells for weekday offset */}
                    {Array.from({ length: firstDayOffset }).map((_, idx) => (
                      <div key={`empty-${idx}`} className="aspect-square rounded-xl bg-slate-100/50 pointer-events-none" />
                    ))}

                    {monthCalendarDays.map((d) => {
                      const isSelected = selectedBatchDates.includes(d.dateStr);
                      const hasExistingCheckIn = checkIns.some(c => c.date === d.dateStr);

                      return (
                        <button
                          key={d.dateStr}
                          type="button"
                          onClick={() => toggleBatchDate(d.dateStr)}
                          className={`aspect-square rounded-xl text-xs font-extrabold flex flex-col items-center justify-center relative transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-500 text-white border-2 border-emerald-700 shadow-sm scale-102'
                              : d.isSunday
                              ? 'bg-rose-50 text-rose-400 border border-rose-100 hover:bg-rose-100'
                              : 'bg-white text-slate-800 border border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <span>{d.dayNumber}</span>
                          {hasExistingCheckIn && !isSelected && (
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 absolute bottom-1"></span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">Loại công việc:</label>
                  <select
                    value={batchWorkType}
                    onChange={(e) => setBatchWorkType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 font-extrabold outline-none text-xs"
                  >
                    <option value="company">Đi làm công ty (T2-T7)</option>
                    <option value="ot">OT / Tăng ca</option>
                    <option value="remote">Làm từ xa (Remote)</option>
                    <option value="teaching">Dạy học / Dự án</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsBatchModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-black text-xs cursor-pointer hover:bg-slate-200"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleBatchSaveCheckIn}
                  disabled={selectedBatchDates.length === 0}
                  className={`flex-1 py-2.5 rounded-xl text-white font-black text-xs border-2 border-b-4 cursor-pointer shadow-sm transition-transform active:scale-95 ${
                    selectedBatchDates.length === 0
                      ? 'bg-slate-300 border-slate-400 cursor-not-allowed opacity-60'
                      : 'bg-emerald-600 hover:bg-emerald-500 border-emerald-800'
                  }`}
                >
                  Ghi Nhận ({selectedBatchDates.length} Ngày)
                </button>
              </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Single Check-In Modal */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {isCheckInModalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-md bg-white rounded-[28px] p-6 shadow-2xl border-4 border-slate-200 text-slate-900 my-auto"
              >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-2xl">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black">{editingCheckIn ? 'Sửa Check-in Ca Làm' : 'Ghi Nhận 1 Ca Làm Việc'}</h3>
                    <p className="text-xs font-medium text-slate-500">Tùy chọn Ca Sáng, Ca Chiều hoặc Cả Ngày</p>
                  </div>
                </div>
                <button onClick={() => setIsCheckInModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveCheckIn} className="space-y-4">
                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">Ngày làm việc:</label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 rounded-xl border-2 border-slate-200 font-extrabold outline-none focus:border-emerald-500 text-sm"
                  />
                </div>

                {/* Shift Selector Buttons */}
                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">Ca làm việc:</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormShiftType('morning')}
                      className={`p-2 rounded-xl border-2 font-black text-xs flex items-center justify-center gap-1 cursor-pointer ${
                        formShiftType === 'morning' ? 'bg-amber-100 border-amber-500 text-amber-900' : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5 text-amber-600" />
                      <span>Sáng (4h)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormShiftType('afternoon')}
                      className={`p-2 rounded-xl border-2 font-black text-xs flex items-center justify-center gap-1 cursor-pointer ${
                        formShiftType === 'afternoon' ? 'bg-orange-100 border-orange-500 text-orange-900' : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <Sunset className="w-3.5 h-3.5 text-orange-600" />
                      <span>Chiều (4h)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormShiftType('full_day')}
                      className={`p-2 rounded-xl border-2 font-black text-xs flex items-center justify-center gap-1 cursor-pointer ${
                        formShiftType === 'full_day' ? 'bg-emerald-100 border-emerald-500 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Cả 2 Ca (8h)</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-black uppercase text-slate-500 mb-1">Giờ vào (Check-in):</label>
                    <input
                      type="time"
                      value={formCheckInTime}
                      onChange={(e) => setFormCheckInTime(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 font-extrabold outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black uppercase text-slate-500 mb-1">Giờ ra (Check-out):</label>
                    <input
                      type="time"
                      value={formCheckOutTime}
                      onChange={(e) => setFormCheckOutTime(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 font-extrabold outline-none text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-black uppercase text-slate-500 mb-1">Tổng số giờ làm:</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="24"
                      value={formHoursWorked}
                      onChange={(e) => setFormHoursWorked(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 font-extrabold outline-none text-sm text-emerald-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase text-slate-500 mb-1">Loại công việc:</label>
                    <select
                      value={formWorkType}
                      onChange={(e) => setFormWorkType(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 font-extrabold outline-none text-xs"
                    >
                      <option value="company">Đi làm công ty (T2-T7)</option>
                      <option value="ot">OT / Làm thêm giờ</option>
                      <option value="remote">Làm từ xa (Remote)</option>
                      <option value="teaching">Dạy học / Dự án</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">Ghi chú (Tùy chọn):</label>
                  <input
                    type="text"
                    placeholder="VD: Ca sáng, họp dự án..."
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border-2 border-slate-200 font-bold outline-none text-xs"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsCheckInModalOpen(false)}
                    className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-black text-xs cursor-pointer hover:bg-slate-200"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs border-2 border-emerald-600 border-b-4 cursor-pointer shadow-sm active:scale-95 transition-transform"
                  >
                    {editingCheckIn ? 'Cập Nhật' : 'Lưu Check-in'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body
    )}

    </div>
  );
}

// Flat, Crisp Digit Display Card (Fast Snappy Hover, Flat Static Numbers)
function DigitCard({ 
  BlockValue, 
  Label, 
  SubLabel,
  AccentColor,
  isNationalDayTheme = false,
}: { 
  BlockValue: number; 
  Label: string; 
  SubLabel?: string;
  AccentColor: string; 
  isNationalDayTheme?: boolean;
}) {
  const formattedValue = String(BlockValue).padStart(2, '0');

  return (
    <div className="flex flex-col items-center">
      <div className={`relative w-full aspect-4/3 sm:aspect-square max-h-32 flex items-center justify-center bg-white ${isNationalDayTheme ? 'border-4 border-red-200 border-b-[8px] border-b-[#da251d]' : 'border-4 border-slate-200 border-b-[8px] border-b-slate-300'} rounded-[24px] shadow-lg overflow-hidden group transition-transform duration-150 ease-out hover:-translate-y-1.5 active:translate-y-0 active:scale-95 cursor-pointer`}>
        {/* Top Accent Bar */}
        <div className={`absolute top-0 inset-x-0 h-2.5 ${AccentColor.split(' ')[0]}`}></div>

        {/* Clean, Crisp Static Numbers */}
        <span className={`text-4xl sm:text-5xl font-black ${isNationalDayTheme ? 'text-[#da251d]' : 'text-slate-900'} tracking-tight tabular-nums select-none font-mono`}>
          {formattedValue}
        </span>

        {/* Glossy corner shine */}
        <div className="absolute top-3 right-3 w-3 h-3 bg-slate-100 rounded-full opacity-80"></div>
      </div>

      <div className={`mt-2 px-3 py-1 rounded-xl border-2 border-b-4 font-black text-[10px] sm:text-[11px] uppercase tracking-widest shadow-xs text-center ${AccentColor}`}>
        {Label}
      </div>

      {SubLabel && (
        <span className={`text-[10px] font-bold ${isNationalDayTheme ? 'text-[#ffff00] drop-shadow-xs' : 'text-emerald-100/90'} mt-1`}>
          {SubLabel}
        </span>
      )}
    </div>
  );
}
