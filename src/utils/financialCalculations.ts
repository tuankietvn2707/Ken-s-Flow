import { ClassSession, Student } from '../types';

/**
 * Kiểm tra buổi học có thuộc diện tính phí hay không.
 * Buổi học phụ trợ (isSupplementary === true, ví dụ giao bài tập riêng không tính buổi)
 * luôn được loại trừ khỏi số buổi học và công nợ cho cả Học viên lẫn Khách hàng (ISS-03).
 */
export function isBillableSession(cls: Pick<ClassSession, 'isSupplementary'>): boolean {
  return !cls.isSupplementary;
}

/**
 * Lấy hệ số buổi học (duration), mặc định là 1 nếu không có hoặc không hợp lệ.
 */
export function getSessionDurationUnits(cls: Pick<ClassSession, 'duration'>): number {
  if (cls.duration !== undefined && cls.duration !== null) {
    const parsed = Number(cls.duration);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 1;
  }
  return 1;
}

/**
 * Trả về đơn giá hiệu lực cho 1 buổi học:
 * ưu tiên đơn giá đã chốt trên buổi học (`unitFee`), chỉ fallback về `student.fee` đối với dữ liệu cũ chưa có snapshot.
 */
export function getSessionUnitFee(
  cls: Pick<ClassSession, 'unitFee' | 'type' | 'examPrice'>,
  student?: Pick<Student, 'fee'> | null
): number {
  if (cls.type === 'exam_solve') {
    return Number(cls.examPrice) || 0;
  }
  if (cls.unitFee !== undefined && cls.unitFee !== null) {
    const parsed = Number(cls.unitFee);
    if (Number.isFinite(parsed) && parsed >= 0) {
      return parsed;
    }
  }
  return Number(student?.fee) || 0;
}

/**
 * Tính học phí / phí dịch vụ của 1 buổi học cụ thể dựa trên loại buổi học và đơn giá lịch sử của buổi (ISS-03 & ISS-04).
 */
export function calculateSessionFee(
  cls: Pick<ClassSession, 'isSupplementary' | 'type' | 'examPrice' | 'duration' | 'unitFee'>,
  student?: Pick<Student, 'fee'> | null
): number {
  if (!isBillableSession(cls)) return 0;
  if (cls.type === 'exam_solve') {
    return Number(cls.examPrice) || 0;
  }
  const units = getSessionDurationUnits(cls);
  const feePerSession = getSessionUnitFee(cls, student);
  return units * feePerSession;
}

export interface SessionUnitFeeSummary {
  isMixed: boolean;
  singleFee: number;
  minFee: number;
  maxFee: number;
}

/**
 * Tổng hợp đơn giá của danh sách buổi học (nhận diện hóa đơn có nhiều mức giá khác nhau trong cùng đợt thu).
 */
export function summarizeSessionUnitFees(
  classes: Array<Pick<ClassSession, 'isSupplementary' | 'type' | 'examPrice' | 'unitFee'>>,
  student?: Pick<Student, 'fee'> | null
): SessionUnitFeeSummary {
  const uniqueFees = new Set<number>();
  for (const cls of classes) {
    if (!isBillableSession(cls) || cls.type === 'exam_solve') continue;
    uniqueFees.add(getSessionUnitFee(cls, student));
  }
  if (uniqueFees.size === 0) {
    const fallback = Number(student?.fee) || 0;
    return { isMixed: false, singleFee: fallback, minFee: fallback, maxFee: fallback };
  }
  const values = Array.from(uniqueFees).sort((a, b) => a - b);
  return {
    isMixed: values.length > 1,
    singleFee: values[0],
    minFee: values[0],
    maxFee: values[values.length - 1],
  };
}

export interface StudentFinancialSummary {
  billableClasses: ClassSession[];
  paidClasses: ClassSession[];
  unpaidClasses: ClassSession[];
  totalUnits: number;
  paidUnits: number;
  unpaidUnits: number;
  paidAmount: number;
  unpaidAmount: number;
  totalGeneratedAmount: number;
}

/**
 * Tính tổng hợp tài chính chuẩn hóa cho 1 học viên/khách hàng (ISS-03 & ISS-04).
 */
export function calculateStudentFinancialSummary(
  student: Student,
  allClasses: ClassSession[]
): StudentFinancialSummary {
  const billableClasses = allClasses.filter(
    (c) => c.studentId === student.id && isBillableSession(c)
  );
  const paidClasses = billableClasses.filter((c) => c.isPaid);
  const unpaidClasses = billableClasses.filter((c) => !c.isPaid);

  const paidUnits = paidClasses.reduce((sum, c) => sum + getSessionDurationUnits(c), 0);
  const unpaidUnits = unpaidClasses.reduce((sum, c) => sum + getSessionDurationUnits(c), 0);
  const totalUnits = paidUnits + unpaidUnits;

  const paidAmount = paidClasses.reduce((sum, c) => sum + calculateSessionFee(c, student), 0);
  const unpaidAmount = unpaidClasses.reduce((sum, c) => sum + calculateSessionFee(c, student), 0);

  return {
    billableClasses,
    paidClasses,
    unpaidClasses,
    totalUnits,
    paidUnits,
    unpaidUnits,
    paidAmount,
    unpaidAmount,
    totalGeneratedAmount: paidAmount + unpaidAmount,
  };
}

export interface OverallClassKpiStats {
  totalSessions: number;
  paidSessions: number;
  unpaidSessions: number;
  paidRevenue: number;
  unpaidRevenue: number;
  totalExpectedRevenue: number;
}

/**
 * Tính toán các chỉ số KPI tổng quan về buổi học & doanh thu trên toàn hệ thống,
 * đảm bảo đồng nhất 100% giữa ClassTracker, FinancialTracking và Dashboard (ISS-04).
 */
export function calculateOverallClassStats(
  classes: ClassSession[],
  students: Student[]
): OverallClassKpiStats {
  const studentMap = new Map<string, Student>();
  students.forEach((s) => studentMap.set(s.id, s));

  const billable = classes.filter(isBillableSession);

  let totalSessions = 0;
  let paidSessions = 0;
  let unpaidSessions = 0;
  let paidRevenue = 0;
  let unpaidRevenue = 0;

  for (const cls of billable) {
    const units = getSessionDurationUnits(cls);
    const student = studentMap.get(cls.studentId);
    const fee = calculateSessionFee(cls, student);

    totalSessions += units;
    if (cls.isPaid) {
      paidSessions += units;
      paidRevenue += fee;
    } else {
      unpaidSessions += units;
      unpaidRevenue += fee;
    }
  }

  return {
    totalSessions,
    paidSessions,
    unpaidSessions,
    paidRevenue,
    unpaidRevenue,
    totalExpectedRevenue: paidRevenue + unpaidRevenue,
  };
}
