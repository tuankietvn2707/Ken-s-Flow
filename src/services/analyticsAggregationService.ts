import {
  collection,
  query,
  where,
  getAggregateFromServer,
  getCountFromServer,
  count,
  sum,
} from 'firebase/firestore';
import { db } from '../firebase';

export interface SessionsOverviewStats {
  totalSessions: number;
  unpaidSessionsCount: number;
  paidSessionsCount: number;
  totalUnpaidAmountEstimate: number;
  yearSessionsCount: number;
}

export interface FinanceOverviewStats {
  totalIncome: number;
  totalExpense: number;
  totalTransactionsCount: number;
  netRevenue: number;
}

/**
 * Lấy các chỉ số thống kê buổi học tổng quan hoàn toàn phía Server (0% client overhead)
 * Sử dụng getAggregateFromServer và getCountFromServer của Cloud Firestore.
 *
 * @param tutorId ID của gia sư
 * @param year Năm thống kê (ví dụ: 2026)
 */
export async function getTutorSessionsOverviewStats(
  tutorId: string,
  year: number = new Date().getFullYear()
): Promise<SessionsOverviewStats> {
  const cleanTutorId = tutorId.trim();
  if (!cleanTutorId) {
    return {
      totalSessions: 0,
      unpaidSessionsCount: 0,
      paidSessionsCount: 0,
      totalUnpaidAmountEstimate: 0,
      yearSessionsCount: 0,
    };
  }

  const classesRef = collection(db, `users/${cleanTutorId}/classes`);

  // 1. Tổng số buổi học trong lịch sử
  const totalCountQuery = query(classesRef);

  // 2. Số buổi chưa thanh toán (isPaid == false)
  const unpaidQuery = query(classesRef, where('isPaid', '==', false));

  // 3. Số buổi đã thanh toán (isPaid == true)
  const paidQuery = query(classesRef, where('isPaid', '==', true));

  // 4. Số buổi học trong năm hiện tại
  const startOfYear = `${year}-01-01`;
  const endOfYear = `${year}-12-31`;
  const yearQuery = query(
    classesRef,
    where('date', '>=', startOfYear),
    where('date', '<=', endOfYear)
  );

  try {
    // Chạy song song các truy vấn tổng hợp trên máy chủ Firestore
    const [totalSnap, unpaidSnap, paidSnap, yearSnap] = await Promise.all([
      getCountFromServer(totalCountQuery),
      getCountFromServer(unpaidQuery),
      getCountFromServer(paidQuery),
      getCountFromServer(yearQuery),
    ]);

    const totalSessions = totalSnap.data().count;
    const unpaidSessionsCount = unpaidSnap.data().count;
    const paidSessionsCount = paidSnap.data().count;
    const yearSessionsCount = yearSnap.data().count;

    return {
      totalSessions,
      unpaidSessionsCount,
      paidSessionsCount,
      totalUnpaidAmountEstimate: 0, // Tính theo giá trị thực nếu có trường snapshotFee
      yearSessionsCount,
    };
  } catch (err) {
    console.error('[analyticsAggregationService] Lỗi khi tổng hợp buổi học từ server:', err);
    throw err;
  }
}

/**
 * Lấy tổng hợp tài chính (Tổng thu, Tổng chi, Số lượng giao dịch) phía Server Firestore
 *
 * @param tutorId ID của gia sư
 * @param startDate Mốc ngày bắt đầu YYYY-MM-DD (tùy chọn)
 * @param endDate Mốc ngày kết thúc YYYY-MM-DD (tùy chọn)
 */
export async function getTutorFinanceOverviewStats(
  tutorId: string,
  startDate?: string,
  endDate?: string
): Promise<FinanceOverviewStats> {
  const cleanTutorId = tutorId.trim();
  if (!cleanTutorId) {
    return {
      totalIncome: 0,
      totalExpense: 0,
      totalTransactionsCount: 0,
      netRevenue: 0,
    };
  }

  const txRef = collection(db, `users/${cleanTutorId}/transactions`);

  // Query thu nhập (type == 'income')
  let incomeConstraints: any[] = [where('type', '==', 'income')];
  // Query chi phí (type == 'expense')
  let expenseConstraints: any[] = [where('type', '==', 'expense')];

  if (startDate) {
    incomeConstraints.push(where('date', '>=', startDate));
    expenseConstraints.push(where('date', '>=', startDate));
  }
  if (endDate) {
    incomeConstraints.push(where('date', '<=', endDate));
    expenseConstraints.push(where('date', '<=', endDate));
  }

  const incomeQuery = query(txRef, ...incomeConstraints);
  const expenseQuery = query(txRef, ...expenseConstraints);

  try {
    // getAggregateFromServer tính trực tiếp hàm sum('amount') và count() trên server Firestore
    const [incomeAggregateSnap, expenseAggregateSnap] = await Promise.all([
      getAggregateFromServer(incomeQuery, {
        totalAmount: sum('amount'),
        totalCount: count(),
      }),
      getAggregateFromServer(expenseQuery, {
        totalAmount: sum('amount'),
        totalCount: count(),
      }),
    ]);

    const totalIncome = incomeAggregateSnap.data().totalAmount || 0;
    const incomeCount = incomeAggregateSnap.data().totalCount || 0;

    const totalExpense = expenseAggregateSnap.data().totalAmount || 0;
    const expenseCount = expenseAggregateSnap.data().totalCount || 0;

    return {
      totalIncome,
      totalExpense,
      totalTransactionsCount: incomeCount + expenseCount,
      netRevenue: totalIncome - totalExpense,
    };
  } catch (err) {
    console.error('[analyticsAggregationService] Lỗi khi tổng hợp tài chính từ server:', err);
    throw err;
  }
}
