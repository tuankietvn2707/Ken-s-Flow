import assert from 'node:assert/strict';
import { formatVND, type ClassSession, type Student } from '../src/types';
import {
  lessonMinutes,
  receiptSummary,
  type ReceiptData,
} from '../src/components/transfer-bill/receiptSummary';

const lesson: ClassSession = {
  id: 'lesson',
  studentId: 'learner',
  date: '2026-12-18',
  topic: 'English',
  isPaid: false,
  duration: 1,
};
const bill: ReceiptData = {
  student: { id: 'learner', fee: 120000 } as Student,
  unpaidClasses: [lesson, { ...lesson, id: 'second' }],
  unpaidClassIds: ['lesson', 'second'],
  totalUnpaidSessions: 2,
  totalOwed: 240000,
  potentialRevenue: 240000,
};
assert.deepEqual(
  receiptSummary(bill).map((field) => field.value),
  ['2 buổi', formatVND(120000), '180 phút']
);
const short = { ...lesson, duration: 0.5, unitFee: 100000 };
const long = { ...lesson, id: 'second', duration: 1.5, unitFee: 150000 };
assert.equal(lessonMinutes(short), 45);
assert.equal(lessonMinutes(long), 135);
assert.deepEqual(
  receiptSummary({ ...bill, unpaidClasses: [short, long] }).map((field) => field.value),
  ['2 buổi', formatVND(100000) + ' – ' + formatVND(150000), '180 phút']
);
assert.deepEqual(
  receiptSummary({ ...bill, unpaidClasses: [short], totalUnpaidSessions: 0.5 }).map(
    (field) => field.value
  ),
  ['0,5 buổi', formatVND(100000), '45 phút']
);
assert.deepEqual(
  receiptSummary({
    ...bill,
    student: { ...bill.student, role: 'client' },
    totalUnpaidSessions: 1,
    unpaidClasses: [{ ...lesson, type: 'exam_solve', examPrice: 85000 }],
  }).map((field) => field.value),
  ['1 bài', formatVND(85000)]
);
console.log('Receipt summaries passed');
