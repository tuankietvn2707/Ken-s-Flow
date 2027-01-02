import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StudentBookingDayList } from '../src/components/student-portal/booking/StudentBookingDayList';
import { StudentBookingWeekBoard } from '../src/components/student-portal/booking/StudentBookingWeekBoard';
import { PASTEL_PALETTE } from '../src/components/StudentManagementUtils';
import { isSlotOwnedByStudent } from '../src/services/booking/identityHelpers';
import { getCuteAnimal, getMaskedStudentLabel } from '../src/utils/cuteAnimalMask';
import { visibleWeekSlots } from '../src/services/booking/privateBookings';
import { getWeekBookingStatus, getWeekInfoFromDate, parseYYYYMMDD } from '../src/utils/bookingScheduleUtils';
import { DEFAULT_BOOKING_SYSTEM_CONFIG, type TimeSlot } from '../src/types/booking';

const time: TimeSlot = {
  id: 'reserved', tutorId: 'tutor', date: '2027-01-04', startTime: '18:00', endTime: '19:30',
  animalId: getCuteAnimal('a').id, reservedByTutor: true, bookedBy: null, studentName: null, status: 'booked', createdAt: 0,
};
const own = { ...time, bookedBy: 'a', studentName: 'Minh', notes: 'Private note' };
const activeTargetWeek = getWeekInfoFromDate(parseYYYYMMDD(time.date));
const activeWeekStatus = getWeekBookingStatus(activeTargetWeek, new Date('2027-01-02T13:00:01Z'));

function render(studentId: string, scheduled: TimeSlot[], gate = activeWeekStatus) {
  const slots = visibleWeekSlots(scheduled, [time], gate.isOpen);
  const props = {
    activeTargetWeek, activeWeekStatus: gate, studentId, studentName: 'Minh', actionSlotId: null,
    checkIsMyBooking: (s: TimeSlot) => isSlotOwnedByStudent(s, studentId, 'Minh'),
    myPastelColor: PASTEL_PALETTE[0], getSlotStudentPastelColor: () => PASTEL_PALETTE[0],
    handleBook() {}, setConfirmCancelSlot() {}, setErrorMessage() {},
  };
  return [
    renderToStaticMarkup(<StudentBookingDayList {...props} groupedSlots={{ [time.date]: slots }} />),
    renderToStaticMarkup(<StudentBookingWeekBoard {...props} filteredSlots={slots} />),
  ];
}

test('day and week show one anonymous occupied time after opening without a booking action', () => {
  assert.equal(activeWeekStatus.isOpen, true);
  const before = getWeekBookingStatus(activeTargetWeek, new Date('2027-01-02T12:59:59Z'));
  assert.deepEqual(visibleWeekSlots([], [time], before.isOpen), []);
  for (const html of render('b', [])) {
    assert.match(html, /Đăng ký bởi/);
    const regular = getMaskedStudentLabel({ bookedBy: 'a' }, 'b').animal;
    assert.ok(html.includes(regular.name));
    assert.ok(html.includes(regular.avatarBg));
    assert.equal(html.match(/18:00/g)?.length, 1);
    assert.doesNotMatch(html, /Minh|Private note|Hủy ca này|Đặt ca này|\[ẩn danh\]/i);
  }
});

test('the assigned learner sees one personal reservation even before opening', () => {
  assert.deepEqual(visibleWeekSlots([own], [time], false), [own]);
  const preview = getWeekBookingStatus(activeTargetWeek, new Date('2027-01-02T12:59:59Z'));
  for (const html of render('a', [own], preview)) {
    assert.match(html, /Đã đặt trước/);
    assert.doesNotMatch(html, /Hủy ca này|Đã đăng ký/i);
  }
  for (const html of render('a', [own])) {
    assert.equal(html.match(/18:00/g)?.length, 1);
    assert.match(html, /Đã đăng ký/);
    assert.match(html, /Hủy ca này/i);
    assert.doesNotMatch(html, /ẩn danh|Đã đặt trước/);
  }
});

test('manual opening and closing follow the teacher’s target week', () => {
  const now = new Date('2026-12-30T05:00:00Z');
  for (const mode of ['manual_open_next', 'manual_closed', 'manual_finalized'] as const) {
    const gate = getWeekBookingStatus(activeTargetWeek, now, {
      ...DEFAULT_BOOKING_SYSTEM_CONFIG, mode, manualTargetWeekStartDate: time.date,
    });
    for (const html of render('a', [own], gate)) {
      assert.equal(/Hủy ca này/i.test(html), mode === 'manual_open_next');
    }
    assert.deepEqual(visibleWeekSlots([], [time], gate.isOpen), mode === 'manual_open_next' ? [time] : []);
  }
});
