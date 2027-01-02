import type { ClassSession, SyncedEvent } from '../../types';
import type { TimeSlot } from '../../types/booking';
import {
  formatDateToYYYYMMDD,
  isPendingReservation,
  type BookingWindowInfo,
  getNextWeekInfo,
  getWeekInfoFromDate,
  pad2,
  toHoChiMinhTime,
} from '../../utils/bookingScheduleUtils';
import { calculateTimeRange } from '../class-tracker/classTrackerUtils';

export type WeekFilter = 'current' | 'target';
export interface WeekSources {
  currentBookingTime: Date;
  bookingWindow?: BookingWindowInfo;
  events?: SyncedEvent[];
  studentBookedSlots: TimeSlot[];
  classes: ClassSession[];
}

interface Lesson {
  date: string;
  start: string;
  end: string;
  title: string;
  status: 'Đã đặt trước' | 'Đã xác nhận' | 'Đã đăng ký' | 'Đã ghi nhận';
}

function clock(value?: string) {
  const match = value?.trim().match(/^([01]?\d|2[0-3]):([0-5]\d)(?::\d\d)?$/);
  return match ? pad2(Number(match[1])) + ':' + match[2] : '';
}

// Calendar timestamps may be UTC, offset ISO, or a local Vietnamese wall time.
function calendarTime(value?: string) {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) return { date: value, time: '' };
  if (!value || !/^\d{4}-\d{2}-\d{2}T\d\d:\d\d/.test(value)) return;
  const date = new Date(/(Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : value + '+07:00');
  if (!Number.isFinite(date.getTime())) return;
  const local = toHoChiMinhTime(date);
  return {
    date: formatDateToYYYYMMDD(local),
    time: pad2(local.getHours()) + ':' + pad2(local.getMinutes()),
  };
}

export function studentWeek(
  { currentBookingTime, bookingWindow, events, studentBookedSlots, classes }: WeekSources,
  filter: WeekFilter,
) {
  const now = toHoChiMinhTime(currentBookingTime);
  const today = formatDateToYYYYMMDD(now);
  const current = getWeekInfoFromDate(now, now);
  const week = filter === 'current' ? current : getNextWeekInfo(current);
  const rows = new Map<string, Lesson>();
  const inWeek = (date: string) => date >= week.startDateStr && date <= week.endDateStr;
  function add(lesson: Lesson, id: string) {
    if (!inWeek(lesson.date)) return;
    const key = lesson.date + '/' + (lesson.start || id);
    const existing = rows.get(key);
    if (!existing) rows.set(key, lesson);
    else if (!existing.end) existing.end = lesson.end;
  }
  // Prefer a confirmed calendar time over a booking or a calculated class range.
  for (const e of events || []) {
    if (!e.confirmed) continue;
    const start = calendarTime(e.startDateTime);
    if (!start || !inWeek(start.date)) continue;
    add(
      {
        date: start.date,
        start: start.time,
        end: calendarTime(e.endDateTime)?.time || '',
        title: e.summary || 'Buổi học',
        status: 'Đã xác nhận',
      },
      e.id,
    );
  }
  for (const slot of studentBookedSlots) {
    if (slot.status !== 'booked' || !inWeek(slot.date)) continue;
    const pending = isPendingReservation(slot, currentBookingTime, bookingWindow);
    add(
      {
        date: slot.date,
        start: clock(slot.startTime),
        end: clock(slot.endTime),
        title: slot.notes || (pending ? 'Giáo viên đặt trước' : 'Ca học đã đăng ký'),
        status: pending ? 'Đã đặt trước' : 'Đã đăng ký',
      },
      slot.id,
    );
  }
  for (const cls of classes) {
    if (cls.isSupplementary || cls.type === 'exam_solve' || !inWeek(cls.date)) continue;
    const start = clock(cls.time);
    const end = start && cls.duration > 0 ? calculateTimeRange(start, cls.duration).split(' - ')[1] : '';
    add({ date: cls.date, start, end, title: cls.topic || 'Buổi học', status: 'Đã ghi nhận' }, cls.id);
  }
  const lessons = [...rows.values()].sort(
    (a, b) => a.date.localeCompare(b.date) || (a.start || '99').localeCompare(b.start || '99'),
  );
  const days = week.days.map((day) => ({
    ...day,
    today: day.dateStr === today,
    lessons: lessons.filter((l) => l.date === day.dateStr),
  }));
  return { week, days, count: lessons.length };
}

export function weekRange(start: string, end: string) {
  const format = (date: string, year: boolean) =>
    date.slice(8) + '/' + date.slice(5, 7) + (year ? '/' + date.slice(0, 4) : '');
  return format(start, start.slice(0, 4) !== end.slice(0, 4)) + ' – ' + format(end, true);
}
