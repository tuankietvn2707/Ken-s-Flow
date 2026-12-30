import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import {
  Banknote,
  PartyPopper,
  Flame,
  Zap,
  Coins,
  Settings,
  Briefcase,
  Calendar as CalendarIcon,
  Trophy,
  Clock,
  CheckCircle2,
  CalendarDays,
} from 'lucide-react';
import { WorkCheckIn } from '../types';
import {
  buildMonthCalendarDays,
  calculatePaydayState,
  computeMonthlyWorkStats,
  DEFAULT_CHECKINS,
  Particle,
  TimeLeft,
} from './payday/paydayUtils';
import { DigitCard } from './payday/PaydayDigitCard';
import { PaydayCheckInTab } from './payday/PaydayCheckInTab';
import { PaydayModals } from './payday/PaydayModals';

export function PaydayCountdown({
  isNationalDayTheme = false,
  isTetTheme = false,
}: {
  isNationalDayTheme?: boolean;
  isTetTheme?: boolean;
  subStyle?: string;
}) {
  const [activeTab, setActiveTab] = useState<'countdown' | 'checkin'>('countdown');
  const [paydayDay, setPaydayDay] = useState<number>(() => {
    const saved = localStorage.getItem('tutorflow_payday_day');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const [checkIns, setCheckIns] = useState<WorkCheckIn[]>(() => {
    const saved = localStorage.getItem('tutorflow_work_checkins');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return DEFAULT_CHECKINS;
      }
    }
    return DEFAULT_CHECKINS;
  });

  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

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

  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [selectedBatchDates, setSelectedBatchDates] = useState<string[]>([]);
  const [batchShiftType, setBatchShiftType] = useState<'morning' | 'afternoon' | 'full_day'>('full_day');
  const [batchWorkType, setBatchWorkType] = useState<'company' | 'ot' | 'remote' | 'teaching'>('company');
  const [batchNotes, setBatchNotes] = useState<string>('');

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
  const [cheerCount, setCheerCount] = useState(0);
  const [isSuperHype, setIsSuperHype] = useState(false);
  const [particles, setParticles] = useState<Particle[]>([]);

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

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'tutorflow_work_checkins' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setCheckIns(parsed);
        } catch {
          /* ignore */
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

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

  useEffect(() => {
    const updateCountdown = () => {
      const next = calculatePaydayState(paydayDay);
      setIsPayday(next.isPayday);
      setTimeLeft(next.timeLeft);
    };
    updateCountdown();
    const interval = setInterval(() => {
      const container = document.getElementById('payday-countdown-root');
      if (container && container.offsetWidth === 0) return;
      updateCountdown();
    }, 1000);
    return () => clearInterval(interval);
  }, [paydayDay]);

  const todayStr = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  const hasCheckedInToday = useMemo(() => checkIns.some((c) => c.date === todayStr), [checkIns, todayStr]);

  const persistCheckIns = (nextList: WorkCheckIn[]) => {
    setCheckIns(nextList);
    try {
      localStorage.setItem('tutorflow_work_checkins', JSON.stringify(nextList));
    } catch (e) {
      console.error(e);
    }
  };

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
    persistCheckIns([newEntry, ...checkIns]);
    toast.success(`Check-in thành công ngày hôm nay ${todayStr} (+8.0h)!`);
  };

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

  const handleSaveCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    const hrs = parseFloat(formHoursWorked) || 8.0;
    let nextList: WorkCheckIn[];
    if (editingCheckIn) {
      nextList = checkIns.map((c) =>
        c.id === editingCheckIn.id
          ? {
              ...c,
              date: formDate,
              shiftType: formShiftType,
              checkInTime: formCheckInTime,
              checkOutTime: formCheckOutTime,
              hoursWorked: hrs,
              workType: formWorkType,
              notes: formNotes,
            }
          : c
      );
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
    persistCheckIns(nextList);
    setIsCheckInModalOpen(false);
  };

  const openBatchModal = () => {
    setSelectedBatchDates([]);
    setBatchShiftType('full_day');
    setBatchWorkType('company');
    setBatchNotes('');
    setIsBatchModalOpen(true);
  };

  const handleBatchSaveCheckIn = () => {
    if (selectedBatchDates.length === 0) return;
    let shiftTimes = { in: '07:30', out: '16:30', hrs: 8.0 };
    if (batchShiftType === 'morning') shiftTimes = { in: '07:30', out: '11:30', hrs: 4.0 };
    else if (batchShiftType === 'afternoon') shiftTimes = { in: '12:30', out: '16:30', hrs: 4.0 };

    const newEntries: WorkCheckIn[] = selectedBatchDates.map((d, idx) => ({
      id: `chk-${Date.now()}-${idx}`,
      date: d,
      checkInTime: shiftTimes.in,
      checkOutTime: shiftTimes.out,
      hoursWorked: shiftTimes.hrs,
      shiftType: batchShiftType,
      workType: batchWorkType,
      notes:
        batchNotes ||
        `Check-in ${batchShiftType === 'morning' ? 'Ca Sáng' : batchShiftType === 'afternoon' ? 'Ca Chiều' : 'Cả 2 Ca'}`,
      createdAt: new Date().toISOString(),
    }));

    const existingDatesSet = new Set(selectedBatchDates);
    const nextList = [...newEntries, ...checkIns.filter((c) => !existingDatesSet.has(c.date))];
    persistCheckIns(nextList);
    toast.success(`Đã ghi nhận check-in thành công cho ${selectedBatchDates.length} ngày!`);
    setIsBatchModalOpen(false);
  };

  const handleDeleteCheckIn = (id: string) => {
    persistCheckIns(checkIns.filter((c) => c.id !== id));
    toast.success('Đã xóa lượt check-in');
  };

  const monthFilteredCheckIns = useMemo(
    () => checkIns.filter((c) => c.date.startsWith(selectedMonth)),
    [checkIns, selectedMonth]
  );

  const monthlyStats = useMemo(
    () => computeMonthlyWorkStats(monthFilteredCheckIns, selectedMonth),
    [monthFilteredCheckIns, selectedMonth]
  );

  const firstDayOffset = useMemo(() => {
    const [yearStr, monthStr] = selectedMonth.split('-');
    const dayOfWeek = new Date(parseInt(yearStr, 10), parseInt(monthStr, 10) - 1, 1).getDay();
    return (dayOfWeek + 6) % 7;
  }, [selectedMonth]);

  const monthCalendarDays = useMemo(() => buildMonthCalendarDays(selectedMonth), [selectedMonth]);

  const handleSelectAllWorkDays = () => {
    setSelectedBatchDates(monthCalendarDays.filter((d) => d.isWorkDay).map((d) => d.dateStr));
  };

  const toggleBatchDate = (dateStr: string) => {
    setSelectedBatchDates((prev) =>
      prev.includes(dateStr) ? prev.filter((d) => d !== dateStr) : [...prev, dateStr]
    );
  };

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
      <div
        className={`relative overflow-hidden rounded-[32px] border-4 border-b-[8px] p-6 sm:p-8 transition-all duration-300 ${
          isTetTheme
            ? 'tet-tab-banner bg-gradient-to-br from-[#92131b] via-[#c32b19] to-[#8d101d] border-[#f5c876] border-b-[#7c160e] text-white shadow-[0_14px_34px_rgba(146,19,27,0.22)]'
            : isNationalDayTheme
            ? 'bg-gradient-to-br from-[#da251d] via-[#c41c15] to-[#8a1713] border-[#ffff00]/80 border-b-[#8a1713] text-white shadow-xl'
            : isPayday
            ? 'bg-gradient-to-b from-amber-300 via-amber-200 to-yellow-100 border-amber-500 border-b-amber-600 text-slate-900 shadow-xl'
            : isSuperHype
            ? 'bg-gradient-to-br from-teal-600 via-emerald-700 to-indigo-800 border-yellow-400 border-b-yellow-600 text-white shadow-xl'
            : 'bg-gradient-to-b from-emerald-600 via-emerald-700 to-teal-800 border-emerald-800 border-b-emerald-950 text-white shadow-xl'
        }`}
      >
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_2px_2px,rgba(255,255,255,0.9)_1px,transparent_0)] [background-size:20px_20px] pointer-events-none"></div>
        {isTetTheme && (
          <>
            <div className="pointer-events-none absolute inset-2 rounded-[24px] border border-[#ffdf94]/30" />
            <img
              src="/don-loc/xuan/may-xuan.svg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute -top-3 right-8 w-44 opacity-25"
            />
            <img
              src="/don-loc/xuan/vang.svg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none hidden sm:block absolute bottom-2 right-6 w-20 opacity-30"
            />
          </>
        )}

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 pb-6 border-b-2 border-white/20">
          <div className="flex items-center gap-3.5">
            <div
              className={`w-14 h-14 sm:w-16 sm:h-16 rounded-[22px] border-4 border-b-[6px] flex items-center justify-center shrink-0 shadow-lg ${
                isTetTheme
                  ? 'bg-gradient-to-br from-[#ffe28a] to-[#e7ae5e] border-[#fff3c4] border-b-[#97500e] text-[#92131b]'
                  : isNationalDayTheme
                  ? 'bg-[#ffff00] border-[#ffc107] border-b-[#da251d] text-[#da251d]'
                  : isPayday
                  ? 'bg-amber-400 border-amber-600 border-b-amber-800 text-amber-950'
                  : 'bg-emerald-400 border-emerald-600 border-b-emerald-900 text-emerald-950'
              }`}
            >
              {isPayday ? (
                <PartyPopper className={`w-7 h-7 sm:w-9 sm:h-9 ${isTetTheme ? 'text-[#92131b]' : isNationalDayTheme ? 'text-[#da251d]' : 'text-amber-950'}`} />
              ) : (
                <Banknote className={`w-7 h-7 sm:w-9 sm:h-9 ${isTetTheme ? 'text-[#92131b]' : isNationalDayTheme ? 'text-[#da251d]' : 'text-emerald-950'}`} />
              )}
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1.5">
                <div className="payday-tabs inline-flex bg-black/25 p-1 rounded-2xl border border-white/20 backdrop-blur-xs">
                  <button
                    onClick={() => setActiveTab('countdown')}
                    className={`px-3 py-1 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
                      activeTab === 'countdown'
                        ? isTetTheme
                          ? 'bg-[#fff3c4] text-[#92131b] shadow-sm'
                          : isNationalDayTheme
                          ? 'bg-[#ffff00] text-[#da251d] shadow-sm'
                          : 'bg-white text-emerald-900 shadow-sm'
                        : 'text-white/80 hover:text-white'
                    }`}
                  >
                    💸 Đếm Ngược Lương
                  </button>
                  <button
                    onClick={() => setActiveTab('checkin')}
                    className={`px-3 py-1 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                      activeTab === 'checkin'
                        ? isTetTheme
                          ? 'bg-[#fff3c4] text-[#92131b] shadow-sm'
                          : isNationalDayTheme
                          ? 'bg-[#ffff00] text-[#da251d] shadow-sm'
                          : 'bg-white text-emerald-900 shadow-sm'
                        : 'text-white/80 hover:text-white'
                    }`}
                  >
                    <Clock className={`w-3.5 h-3.5 ${isTetTheme ? 'text-[#aa291c]' : isNationalDayTheme ? 'text-[#da251d]' : 'text-amber-300'}`} />
                    <span>Check-in Ca Sáng/Chiều</span>
                  </button>
                </div>

                <span
                  className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full whitespace-nowrap ${
                    isTetTheme
                      ? 'bg-[#ffebb8] text-[#8c1d13] border border-[#f2c47d]'
                      : isNationalDayTheme
                      ? 'bg-[#ffff00] text-[#da251d] border border-[#ffc107]'
                      : 'bg-yellow-400 text-slate-900 border border-slate-900'
                  } shadow-xs`}
                >
                  Ngày {paydayDay} Hàng Tháng
                </span>
              </div>

              <h2
                className={`text-2xl sm:text-3xl font-black tracking-tight ${
                  isTetTheme
                    ? 'text-[#fff7dc] drop-shadow-md'
                    : isNationalDayTheme
                    ? 'text-[#ffff00] drop-shadow-md'
                    : isPayday
                    ? 'text-amber-950'
                    : 'text-white'
                }`}
              >
                {activeTab === 'countdown'
                  ? isPayday
                    ? 'Hôm Nay Là Ngày Nhận Lương! 🎉'
                    : 'Đếm Ngược Tới Ngày Tinh Tinh 💸'
                  : 'Thống Kê Ca Sáng/Chiều & Giờ Làm ⏱️'}
              </h2>

              <div
                className={`text-xs sm:text-sm font-bold mt-1 flex items-center gap-2 flex-wrap ${
                  isTetTheme
                    ? 'text-[#ffe6c4]/95'
                    : isNationalDayTheme
                    ? 'text-white/90'
                    : isPayday
                    ? 'text-amber-900/80'
                    : 'text-emerald-100/90'
                }`}
              >
                <span className="whitespace-nowrap">
                  Lương cố định: <strong className="font-black text-amber-200">Ngày {paydayDay} hàng tháng</strong>
                </span>
                <span className="opacity-40">•</span>
                <span className="whitespace-nowrap">
                  Dự kiến nhận: <strong className="font-black text-yellow-300">{timeLeft.targetDateFormatted}</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="relative flex items-center gap-2 flex-wrap lg:flex-nowrap w-full lg:w-auto justify-start lg:justify-end">
            <button
              onClick={handleQuickCheckInToday}
              disabled={hasCheckedInToday}
              className={`px-3.5 py-2.5 rounded-2xl font-black text-xs border-2 border-b-4 flex items-center gap-2 transition-all duration-150 active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
                hasCheckedInToday
                  ? isTetTheme || isNationalDayTheme
                    ? 'bg-red-950/60 text-yellow-200 border-red-800/80 cursor-default'
                    : 'bg-emerald-900/50 text-emerald-200 border-emerald-700/60 cursor-default'
                  : isTetTheme
                  ? 'bg-[#fff5d6] text-[#92131b] hover:bg-[#ffebb8] border-[#f2c47d] border-b-[#a86a17] shadow-md'
                  : isNationalDayTheme
                  ? 'bg-[#ffff00] text-[#da251d] hover:bg-yellow-300 border-[#ffc107] border-b-[#b01e18] shadow-md'
                  : 'bg-white text-emerald-900 hover:bg-emerald-50 border-white border-b-slate-300 shadow-md'
              }`}
              title="Check-in nhanh cả ngày hôm nay (8h)"
            >
              <CheckCircle2
                className={`w-4 h-4 shrink-0 ${
                  hasCheckedInToday
                    ? isTetTheme || isNationalDayTheme
                      ? 'text-yellow-300'
                      : 'text-emerald-300'
                    : isTetTheme
                    ? 'text-[#aa291c]'
                    : isNationalDayTheme
                    ? 'text-[#da251d]'
                    : 'text-emerald-600'
                }`}
              />
              <span>{hasCheckedInToday ? 'Đã Check-in Hôm Nay ✓' : 'Check-in Cả Ngày (+8h)'}</span>
            </button>

            <button
              onClick={openBatchModal}
              className="px-3.5 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-amber-950 border-2 border-amber-600 border-b-4 font-black text-xs flex items-center gap-1.5 cursor-pointer transition-all duration-150 active:scale-95 shadow-md whitespace-nowrap shrink-0"
              title="Chọn nhiều ngày cùng lúc để check-in"
            >
              <CalendarDays className="w-4 h-4 text-amber-950 shrink-0" />
              <span>Chọn Nhiều Ngày</span>
            </button>

            <button
              onClick={() => setShowSettingsModal(true)}
              className="p-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border-2 border-white/30 text-white transition-all duration-150 active:scale-95 cursor-pointer shadow-xs shrink-0 flex items-center gap-1.5 font-bold text-xs"
              title="Cài đặt ngày nhận lương"
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Cài Đặt</span>
            </button>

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
              {cheerCount > 0 && (
                <span className="text-[10px] bg-amber-950 text-amber-300 px-1.5 py-0.5 rounded-full font-extrabold">
                  +{cheerCount}
                </span>
              )}
            </button>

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

        {activeTab === 'countdown' && (
          <div className="relative z-10 pt-6 space-y-5">
            {!isPayday ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                  <DigitCard
                    BlockValue={timeLeft.days}
                    Label="NGÀY LÀM VIỆC"
                    SubLabel={`${timeLeft.workingDays} ngày T2-T7`}
                    AccentColor={
                      isTetTheme
                        ? 'bg-[#fff4cf] border-[#e7ae5e] border-b-[#97500e] text-[#92131b]'
                        : isNationalDayTheme
                        ? 'bg-[#ffff00] border-[#ffc107] border-b-[#da251d] text-[#da251d]'
                        : 'bg-sky-400 border-sky-600 border-b-sky-700 text-sky-950'
                    }
                    isNationalDayTheme={isNationalDayTheme || isTetTheme}
                  />
                  <DigitCard
                    BlockValue={timeLeft.hours}
                    Label="GIỜ"
                    AccentColor={
                      isTetTheme
                        ? 'bg-[#ffdf85] border-[#e09b2d] border-b-[#8e4511] text-[#7c160e]'
                        : isNationalDayTheme
                        ? 'bg-[#ffc107] border-[#ffb300] border-b-[#da251d] text-[#da251d]'
                        : 'bg-amber-400 border-amber-600 border-b-amber-700 text-amber-950'
                    }
                    isNationalDayTheme={isNationalDayTheme || isTetTheme}
                  />
                  <DigitCard
                    BlockValue={timeLeft.minutes}
                    Label="PHÚT"
                    AccentColor={
                      isTetTheme
                        ? 'bg-[#e1f4e7] border-[#8fd3b3] border-b-[#146554] text-[#146554]'
                        : isNationalDayTheme
                        ? 'bg-red-200 border-red-400 border-b-red-600 text-[#da251d]'
                        : 'bg-purple-400 border-purple-600 border-b-purple-700 text-purple-950'
                    }
                    isNationalDayTheme={isNationalDayTheme || isTetTheme}
                  />
                  <DigitCard
                    BlockValue={timeLeft.seconds}
                    Label="GIÂY"
                    AccentColor={
                      isTetTheme
                        ? 'bg-[#aa291c] border-[#f2c47d] border-b-[#6f120b] text-[#fff3c4]'
                        : isNationalDayTheme
                        ? 'bg-[#da251d] border-[#b01e18] border-b-[#8a1713] text-[#ffff00]'
                        : 'bg-rose-400 border-rose-600 border-b-rose-700 text-rose-950'
                    }
                    isNationalDayTheme={isNationalDayTheme || isTetTheme}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-bold pt-1">
                  <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-sky-400/20 text-sky-300 border border-sky-300/30 flex items-center justify-center shrink-0">
                      <Briefcase className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-emerald-100/80 text-[10px] uppercase font-bold tracking-wider">
                        Lịch Làm Công Ty
                      </div>
                      <div className="text-white text-xs font-black">{timeLeft.workingDays} ngày làm việc (T2-T7)</div>
                    </div>
                  </div>

                  <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-amber-400/20 text-amber-300 border border-amber-300/30 flex items-center justify-center shrink-0">
                      <CalendarIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-emerald-100/80 text-[10px] uppercase font-bold tracking-wider">
                        Ngày Nghỉ Chủ Nhật
                      </div>
                      <div className="text-white text-xs font-black">{timeLeft.weekendsLeft} ngày Chủ Nhật nghỉ</div>
                    </div>
                  </div>

                  <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-purple-400/20 text-purple-300 border border-purple-300/30 flex items-center justify-center shrink-0">
                      <Trophy className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-emerald-100/80 text-[10px] uppercase font-bold tracking-wider">
                        Tiến Độ Chu Kỳ
                      </div>
                      <div className="text-white text-xs font-black">Đã trôi qua {timeLeft.progressPercent}%</div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-8 bg-white/30 backdrop-blur-md border-4 border-amber-500 border-b-[8px] rounded-3xl text-center shadow-xl">
                <div className="text-6xl mb-3">💸 💰 🎁</div>
                <h3 className="text-2xl font-black text-amber-950">LƯƠNG ĐÃ ĐƯỢC CHUYỂN VÀO TÀI KHOẢN!</h3>
                <p className="text-sm font-bold text-amber-900 mt-1">
                  Chúc mừng bạn đã hoàn thành xuất sắc tháng làm việc!
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'checkin' && (
          <PaydayCheckInTab
            selectedMonth={selectedMonth}
            setSelectedMonth={setSelectedMonth}
            monthlyStats={monthlyStats}
            monthFilteredCheckIns={monthFilteredCheckIns}
            onOpenBatchModal={openBatchModal}
            onOpenCheckInModal={openCheckInModal}
            onDeleteCheckIn={handleDeleteCheckIn}
          />
        )}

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

      <PaydayModals
        showSettingsModal={showSettingsModal}
        setShowSettingsModal={setShowSettingsModal}
        paydayDay={paydayDay}
        setPaydayDay={setPaydayDay}
        isBatchModalOpen={isBatchModalOpen}
        setIsBatchModalOpen={setIsBatchModalOpen}
        selectedMonth={selectedMonth}
        batchShiftType={batchShiftType}
        setBatchShiftType={setBatchShiftType}
        selectedBatchDates={selectedBatchDates}
        onSelectAllWorkDays={handleSelectAllWorkDays}
        onClearBatchSelection={() => setSelectedBatchDates([])}
        firstDayOffset={firstDayOffset}
        monthCalendarDays={monthCalendarDays}
        checkIns={checkIns}
        onToggleBatchDate={toggleBatchDate}
        batchWorkType={batchWorkType}
        setBatchWorkType={setBatchWorkType}
        onBatchSaveCheckIn={handleBatchSaveCheckIn}
        isCheckInModalOpen={isCheckInModalOpen}
        setIsCheckInModalOpen={setIsCheckInModalOpen}
        editingCheckIn={editingCheckIn}
        formDate={formDate}
        setFormDate={setFormDate}
        formShiftType={formShiftType}
        setFormShiftType={setFormShiftType}
        formCheckInTime={formCheckInTime}
        setFormCheckInTime={setFormCheckInTime}
        formCheckOutTime={formCheckOutTime}
        setFormCheckOutTime={setFormCheckOutTime}
        formHoursWorked={formHoursWorked}
        setFormHoursWorked={setFormHoursWorked}
        formWorkType={formWorkType}
        setFormWorkType={setFormWorkType}
        formNotes={formNotes}
        setFormNotes={setFormNotes}
        onSaveCheckIn={handleSaveCheckIn}
      />
    </div>
  );
}
