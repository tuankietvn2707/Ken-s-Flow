import { WorkCheckIn } from '../../types';

export interface TimeLeft {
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

export interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  emoji: string;
  size: number;
}

export interface CalendarDayInfo {
  dayNumber: number;
  dateStr: string;
  dayOfWeek: number;
  isSunday: boolean;
  isWorkDay: boolean;
}

export interface MonthlyWorkStats {
  totalHours: string;
  companyHours: string;
  otHours: string;
  teachingHours: string;
  daysCheckedIn: number;
  totalWorkDaysInMonth: number;
  avgHoursPerDay: string;
  targetMonthlyHours: number;
  completionPercent: number;
}

export const DEFAULT_CHECKINS: WorkCheckIn[] = [
  {
    id: 'chk-1',
    date: '2026-08-01',
    checkInTime: '07:30',
    checkOutTime: '16:30',
    hoursWorked: 8.0,
    shiftType: 'full_day',
    workType: 'company',
    notes: 'Đi làm công ty - Ca chính thức T2-T7',
    createdAt: new Date().toISOString(),
  },
];

export function calculatePaydayState(paydayDay: number): { timeLeft: TimeLeft; isPayday: boolean } {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const todayDate = now.getDate();

  const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
  const validPaydayDay = Math.min(paydayDay, daysInCurrentMonth);

  let targetPayday = new Date(year, month, validPaydayDay, 0, 0, 0);
  let previousPayday = new Date(year, month - 1, validPaydayDay, 0, 0, 0);
  let paydayToday = false;

  if (now.getTime() >= targetPayday.getTime()) {
    if (todayDate === validPaydayDay) {
      paydayToday = true;
    } else {
      previousPayday = targetPayday;
      const daysInNextMonth = new Date(year, month + 2, 0).getDate();
      const validNextPaydayDay = Math.min(paydayDay, daysInNextMonth);
      targetPayday = new Date(year, month + 1, validNextPaydayDay, 0, 0, 0);
    }
  }

  const diffMs = targetPayday.getTime() - now.getTime();
  if (diffMs <= 0 || (todayDate === validPaydayDay && now.getHours() < 24 && paydayToday)) {
    return {
      isPayday: true,
      timeLeft: {
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        totalDaysInCycle: 30,
        daysPassedInCycle: 30,
        progressPercent: 100,
        workingDays: 0,
        weekendsLeft: 0,
        targetDateFormatted: targetPayday.toLocaleDateString('vi-VN', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        }),
      },
    };
  }

  const totalCycleMs = targetPayday.getTime() - previousPayday.getTime();
  const elapsedCycleMs = now.getTime() - previousPayday.getTime();
  const progress = Math.min(100, Math.max(0, (elapsedCycleMs / totalCycleMs) * 100));

  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diffMs / (1000 * 60)) % 60);
  const seconds = Math.floor((diffMs / 1000) % 60);

  const totalDaysCycle = Math.round(totalCycleMs / (1000 * 60 * 60 * 24));
  const daysPassed = Math.max(0, totalDaysCycle - days);

  let workDaysCount = 0;
  let weekendsCount = 0;
  const cur = new Date(now);
  cur.setDate(cur.getDate() + 1);
  while (cur < targetPayday) {
    if (cur.getDay() === 0) weekendsCount++;
    else workDaysCount++;
    cur.setDate(cur.getDate() + 1);
  }
  if (now.getDay() !== 0) workDaysCount++;

  return {
    isPayday: false,
    timeLeft: {
      days,
      hours,
      minutes,
      seconds,
      totalDaysInCycle: totalDaysCycle,
      daysPassedInCycle: daysPassed,
      progressPercent: Math.round(progress),
      workingDays: Math.max(0, workDaysCount),
      weekendsLeft: Math.max(0, weekendsCount),
      targetDateFormatted: targetPayday.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }),
    },
  };
}

export function computeMonthlyWorkStats(
  monthFilteredCheckIns: WorkCheckIn[],
  selectedMonth: string
): MonthlyWorkStats {
  const totalHours = monthFilteredCheckIns.reduce((sum, c) => sum + (c.hoursWorked || 0), 0);
  const companyHours = monthFilteredCheckIns
    .filter((c) => c.workType === 'company')
    .reduce((sum, c) => sum + c.hoursWorked, 0);
  const otHours = monthFilteredCheckIns
    .filter((c) => c.workType === 'ot')
    .reduce((sum, c) => sum + c.hoursWorked, 0);
  const teachingHours = monthFilteredCheckIns
    .filter((c) => c.workType === 'teaching')
    .reduce((sum, c) => sum + c.hoursWorked, 0);
  const daysCheckedIn = monthFilteredCheckIns.length;

  const [yearStr, monthStr] = selectedMonth.split('-');
  const y = parseInt(yearStr, 10);
  const m = parseInt(monthStr, 10);
  const totalDaysInMonth = new Date(y, m, 0).getDate();
  let totalWorkDaysInMonth = 0;
  for (let day = 1; day <= totalDaysInMonth; day++) {
    if (new Date(y, m - 1, day).getDay() !== 0) totalWorkDaysInMonth++;
  }

  const avgHoursPerDay = daysCheckedIn > 0 ? (totalHours / daysCheckedIn).toFixed(1) : '0.0';
  const targetMonthlyHours = totalWorkDaysInMonth * 8;
  const completionPercent =
    targetMonthlyHours > 0 ? Math.min(100, Math.round((totalHours / targetMonthlyHours) * 100)) : 0;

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
}

export function buildMonthCalendarDays(selectedMonth: string): CalendarDayInfo[] {
  const [yearStr, monthStr] = selectedMonth.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  const totalDays = new Date(year, month, 0).getDate();

  const days: CalendarDayInfo[] = [];
  for (let d = 1; d <= totalDays; d++) {
    const dayOfWeek = new Date(year, month - 1, d).getDay();
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    days.push({
      dayNumber: d,
      dateStr,
      dayOfWeek,
      isSunday: dayOfWeek === 0,
      isWorkDay: dayOfWeek >= 1 && dayOfWeek <= 6,
    });
  }
  return days;
}
