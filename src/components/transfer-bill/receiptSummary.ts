import type { FinancialEntry } from '../finance/financeHelpers';
import { formatVND, type ClassSession } from '../../types';
import { getSessionDurationUnits, getSessionUnitFee } from '../../utils/financialCalculations';

export type ReceiptData = Omit<FinancialEntry, 'hasPaidClasses'>;
export type BillField = { label: string; value: string };

export function lessonMinutes(session: ClassSession) {
  // ClassSessionFormModal stores 1.5 hours as one lesson unit.
  return Math.round(getSessionDurationUnits(session) * 90);
}

export function receiptSummary(data: ReceiptData): BillField[] {
  const { student, unpaidClasses, totalUnpaidSessions } = data;
  const client = student.role === 'client';
  const fees = unpaidClasses.map((session) => getSessionUnitFee(session, student));
  const min = fees.length ? Math.min(...fees) : student.fee;
  const max = fees.length ? Math.max(...fees) : student.fee;
  const units = totalUnpaidSessions.toLocaleString('vi-VN', { maximumFractionDigits: 2 });
  const fields: BillField[] = [
    { label: client ? 'Số lượng' : 'Số buổi', value: units + (client ? ' bài' : ' buổi') },
    {
      label: client ? 'Đơn giá / bài' : 'Đơn giá / buổi',
      value: min === max ? formatVND(min) : formatVND(min) + ' – ' + formatVND(max),
    },
  ];
  if (!client && unpaidClasses.every((session) => session.type !== 'exam_solve')) {
    const minutes = unpaidClasses.reduce((sum, session) => sum + lessonMinutes(session), 0);
    fields.push({ label: 'Tổng thời lượng', value: minutes + ' phút' });
  }
  return fields;
}
