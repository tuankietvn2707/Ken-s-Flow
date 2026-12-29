import assert from 'node:assert/strict';
import { studentWeek, weekRange, type WeekSources } from '../src/components/student-portal/studentWeek';
import {
  STUDENT_PORTAL_TAB_ORDER,
  parsePortalTabFromUrl,
} from '../src/components/student-portal/StudentPortalUtils';

const date = '2026-12-28';
const lesson = {
  id: 'class',
  date,
  studentId: 'me',
  time: '19:00',
  duration: 1,
  isPaid: false,
  topic: 'English',
};
const slot = {
  id: 'slot',
  date,
  tutorId: 't',
  status: 'booked' as const,
  startTime: '19:00',
  endTime: '20:30',
  bookedBy: 'me',
  studentName: 'A',
  createdAt: 0,
};
const event = {
  id: 'event',
  summary: 'Speaking',
  weekStart: date,
  confirmed: true,
  startDateTime: '2026-12-28T12:00:00Z',
  endDateTime: '2026-12-28T20:00:00+07:00',
};
const data: WeekSources = {
  currentBookingTime: new Date('2026-12-27T17:05:00Z'),
  events: [event, { ...event, confirmed: false, startDateTime: '2026-12-28T22:00:00' }],
  studentBookedSlots: [
    slot,
    { ...slot, id: 'next', date: '2027-01-04' },
    { ...slot, id: 'sun', date: '2027-01-03' },
    { ...slot, id: 'empty', status: 'available' },
  ],
  classes: [
    lesson,
    { ...lesson, id: 'early', time: '8:30', duration: 0.5 },
    { ...lesson, id: 'skip', isSupplementary: true, time: '10:30' },
    { ...lesson, id: 'exam', type: 'exam_solve', time: '11:30' },
  ],
};
const current = studentWeek(data, 'current');
assert.equal(current.days[0].today, true);
assert.equal(current.days[0].dayName, 'Thứ Hai');
assert.equal(current.count, 3);
assert.deepEqual(
  current.days[0].lessons.map((l) => [l.start, l.end]),
  [
    ['08:30', '09:15'],
    ['19:00', '20:00'],
  ],
);
assert.equal(current.days[0].lessons[1].title, 'Speaking');
assert.equal(current.days[6].lessons[0].status, 'Đã đăng ký');
assert.equal(weekRange(current.week.startDateStr, current.week.endDateStr), '28/12/2026 – 03/01/2027');
const next = studentWeek(data, 'target');
assert.equal(next.count, 1);
assert.equal(next.days[0].dateStr, '2027-01-04');
const noTime = studentWeek(
  { ...data, classes: [{ ...lesson, time: undefined }], events: [], studentBookedSlots: [] },
  'current',
);
assert.equal(noTime.days[0].lessons[0].start, '');
assert.equal(noTime.days[0].lessons[0].end, '');
assert.equal(
  studentWeek({ ...data, currentBookingTime: new Date('2027-04-01T00:00:00Z') }, 'current').count,
  0,
);
assert.deepEqual(STUDENT_PORTAL_TAB_ORDER, ['home', 'booking', 'history', 'homework', 'profile']);
for (const [pathname, search, expected] of [
  ['/shared/t/s/payment', '', 'home'],
  ['/shared/t/s', '?tab=thanh-toan', 'home'],
  ['/shared/t/s/homework', '', 'homework'],
  ['/shared/t/s/profile', '', 'profile'],
]) {
  Object.assign(globalThis, { window: { location: { pathname, search } } });
  assert.equal(parsePortalTabFromUrl(), expected);
}
Reflect.deleteProperty(globalThis, 'window');
console.log('Student schedule and tab checks passed');
