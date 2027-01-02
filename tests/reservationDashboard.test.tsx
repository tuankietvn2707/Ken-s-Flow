import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DashboardBookingAndSchedule } from '../src/components/student-portal/dashboard/DashboardBookingAndSchedule';
import { getStudentBookingWindow } from '../src/utils/bookingScheduleUtils';
import { DEFAULT_BOOKING_SYSTEM_CONFIG, type TimeSlot } from '../src/types/booking';

const time = new Date('2026-12-30T05:00:00Z');
const gate = getStudentBookingWindow(time, DEFAULT_BOOKING_SYSTEM_CONFIG);
const slot: TimeSlot = {
  id: 'reserved',
  date: '2027-01-04',
  startTime: '18:00',
  endTime: '19:30',
  reservedByTutor: true,
  bookedBy: 'a',
  studentName: 'Minh',
  tutorId: 'tutor',
  status: 'booked',
  createdAt: time.getTime(),
};
function home(studentBookedSlots: TimeSlot[], filter: 'current' | 'target' = 'current', now = time, window = gate) {
  return renderToStaticMarkup(
    <DashboardBookingAndSchedule
      currentBookingTime={now}
      filter={filter}
      studentBookedSlots={studentBookedSlots}
      classes={[]}
      bookingWindow={window}
      onFilter={() => {}}
      onBook={() => {}}
    />,
  );
}
test('next week reservation is visible on home before that week opens, across New Year', () => {
  assert.notEqual(gate.targetWeek.startDateStr, slot.date);
  const html = home([slot]);
  assert.match(html, /Thứ Hai, 04\/01/);
  assert.match(html, /18:00 – 19:30/);
  assert.match(html, /Bạn không cần đăng ký lại/);
  const next = home([slot], 'target');
  assert.match(next, /Đã đặt trước/);
  assert.equal(next.match(/18:00/g)?.length, 1);
});
test('no early panel without a teacher reservation next week', () => {
  for (const slots of [[], [{ ...slot, reservedByTutor: false }], [{ ...slot, date: '2027-01-11' }]]) {
    assert.doesNotMatch(home(slots), /Lịch đặt trước tuần sau|18:00 – 19:30/);
  }
});

test('home and expanded schedule switch from pre-booked to registered when the week opens', () => {
  const open = new Date('2027-01-02T13:00:00Z');
  const manual = getStudentBookingWindow(time, {
    ...DEFAULT_BOOKING_SYSTEM_CONFIG, mode: 'manual_open_next', manualTargetWeekStartDate: slot.date,
  });
  const finalized = getStudentBookingWindow(time, {
    ...DEFAULT_BOOKING_SYSTEM_CONFIG, mode: 'manual_finalized', lastOpenedWeek: slot.date,
  });
  for (const [now, window] of [[open, getStudentBookingWindow(open)], [time, manual], [time, finalized]] as const) {
    const html = home([slot], 'target', now, window);
    assert.match(html, /Đã đăng ký/);
    assert.doesNotMatch(html, /đặt trước/i);
    assert.doesNotMatch(home([slot], 'current', now, window), /Giáo viên đã đặt trước/);
  }
});
