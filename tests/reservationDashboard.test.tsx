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
function home(studentBookedSlots: TimeSlot[], filter: 'current' | 'target' = 'current') {
  return renderToStaticMarkup(
    <DashboardBookingAndSchedule
      currentBookingTime={time}
      filter={filter}
      studentBookedSlots={studentBookedSlots}
      classes={[]}
      bookingWindow={gate}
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
