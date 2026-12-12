import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  QueryDocumentSnapshot,
  startAfter,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import { ClassSession, FinanceHistoryRecord, Goal, Student, Transaction } from '../types';
import { resolveChunkedQuizzes } from '../lib/utils';
import { FAST_CACHE_KEYS, readFastCache, writeFastCache } from '../utils/appCache';
import { isClassSummaryStub, isMissingIndexError, mergeAndSortClasses, toLightweightClassSummary } from '../utils/tutorQueryHelpers';

// Module-level short-lived caches for instant back-and-forth opening within a session
const studentDocCache = new Map<string, { data: Student; fetchedAt: number }>();
const classQuizResolvedCache = new Map<string, ClassSession>();
const deferredFinanceLoaded = new Map<
  string,
  { transactions?: boolean; financeHistory?: boolean; goals?: boolean }
>();

const CACHE_TTL_MS = 60_000;

export function clearTutorDetailMemoryCaches(): void {
  studentDocCache.clear();
  classQuizResolvedCache.clear();
  deferredFinanceLoaded.clear();
}

export function invalidateStudentDetailCache(uid: string, studentId: string): void {
  studentDocCache.delete(`${uid}:${studentId}`);
}

export function primeStudentDetailCache(uid: string, student: Student): void {
  studentDocCache.set(`${uid}:${student.id}`, { data: student, fetchedAt: Date.now() });
}

/**
 * Fetches only recent classes (from cutoffDateStr onward) + all unpaid classes.
 * Intentionally skips quizChunks subcollection downloads until a class is opened.
 */
export async function fetchScopedStartupClasses(
  uid: string,
  cutoffDateStr: string
): Promise<ClassSession[]> {
  const classesCol = collection(db, `users/${uid}/classes`);
  const [recentSnap, unpaidSnap] = await Promise.all([
    getDocs(query(classesCol, where('date', '>=', cutoffDateStr))),
    getDocs(query(classesCol, where('isPaid', '==', false))),
  ]);

  const merged = mergeAndSortClasses(
    recentSnap.docs.map((d) => ({ ...(d.data() as ClassSession), id: d.id })),
    unpaidSnap.docs.map((d) => ({ ...(d.data() as ClassSession), id: d.id }))
  );
  return merged;
}

/**
 * Loads fresh student profile document on-demand when opening StudentDetail.
 */
export async function fetchStudentDetailDoc(
  uid: string,
  studentId: string,
  forceRefresh = false
): Promise<Student | null> {
  const cacheKey = `${uid}:${studentId}`;
  const cached = studentDocCache.get(cacheKey);
  if (!forceRefresh && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.data;
  }

  const snap = await getDoc(doc(db, `users/${uid}/students`, studentId));
  if (!snap.exists()) return null;
  const student = { ...(snap.data() as Student), id: snap.id };
  studentDocCache.set(cacheKey, { data: student, fetchedAt: Date.now() });
  return student;
}

/**
 * Fetches server-side count of classes for a student without downloading documents.
 */
export async function fetchStudentClassesCounts(
  uid: string,
  studentId: string
): Promise<{ totalCount: number; unpaidCount: number; paidCount: number }> {
  const classesCol = collection(db, `users/${uid}/classes`);
  try {
    const [totalAgg, unpaidAgg] = await Promise.all([
      getCountFromServer(query(classesCol, where('studentId', '==', studentId))),
      getCountFromServer(
        query(classesCol, where('studentId', '==', studentId), where('isPaid', '==', false))
      ),
    ]);
    const totalCount = totalAgg.data().count;
    const unpaidCount = unpaidAgg.data().count;
    return {
      totalCount,
      unpaidCount,
      paidCount: Math.max(0, totalCount - unpaidCount),
    };
  } catch (err) {
    if (isMissingIndexError(err)) {
      const allSnap = await getDocs(query(classesCol, where('studentId', '==', studentId)));
      let unpaidCount = 0;
      allSnap.docs.forEach((d) => {
        if (!(d.data() as ClassSession).isPaid) unpaidCount += 1;
      });
      return {
        totalCount: allSnap.size,
        unpaidCount,
        paidCount: Math.max(0, allSnap.size - unpaidCount),
      };
    }
    throw err;
  }
}

/**
 * Fetches all unpaid classes for a student on demand so tuition settlement & counters stay exact.
 */
export async function fetchStudentUnpaidClasses(
  uid: string,
  studentId: string
): Promise<ClassSession[]> {
  const classesCol = collection(db, `users/${uid}/classes`);
  try {
    const snap = await getDocs(
      query(
        classesCol,
        where('studentId', '==', studentId),
        where('isPaid', '==', false),
        orderBy('date', 'desc')
      )
    );
    return snap.docs.map((d) => ({ ...(d.data() as ClassSession), id: d.id }));
  } catch (err) {
    if (!isMissingIndexError(err)) throw err;
    // Fallback without composite index: single-field query filtered in memory
    const snap = await getDocs(query(classesCol, where('studentId', '==', studentId)));
    return snap.docs
      .map((d) => ({ ...(d.data() as ClassSession), id: d.id }))
      .filter((c) => !c.isPaid)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }
}

export interface PaginatedClassesResult {
  items: ClassSession[];
  cursor: QueryDocumentSnapshot | null;
  hasMore: boolean;
  /** Non-null when missing index caused a single-field fallback query with in-memory slicing. */
  fallbackAllItems?: ClassSession[];
}

/**
 * Fetches one page of a student's paid class history ordered newest-first.
 * Falls back gracefully if composite index (studentId ASC, isPaid ASC, date DESC) is not yet deployed.
 */
export async function fetchStudentPaidHistoryPage(
  uid: string,
  studentId: string,
  pageSize = 10,
  lastCursor: QueryDocumentSnapshot | null = null
): Promise<PaginatedClassesResult> {
  const classesCol = collection(db, `users/${uid}/classes`);
  try {
    const constraints: any[] = [
      where('studentId', '==', studentId),
      where('isPaid', '==', true),
      orderBy('date', 'desc'),
    ];
    if (lastCursor) {
      constraints.push(startAfter(lastCursor));
    }
    constraints.push(limit(pageSize + 1));

    const snap = await getDocs(query(classesCol, ...constraints));
    const hasMore = snap.docs.length > pageSize;
    const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;

    return {
      items: pageDocs.map((d) => ({ ...(d.data() as ClassSession), id: d.id })),
      cursor: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
      hasMore,
    };
  } catch (err) {
    if (!isMissingIndexError(err)) throw err;
    const snap = await getDocs(query(classesCol, where('studentId', '==', studentId)));
    const allPaid = snap.docs
      .map((d) => ({ ...(d.data() as ClassSession), id: d.id }))
      .filter((c) => Boolean(c.isPaid))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const firstSlice = allPaid.slice(0, pageSize);
    return {
      items: firstSlice,
      cursor: null,
      hasMore: allPaid.length > pageSize,
      fallbackAllItems: allPaid,
    };
  }
}

/**
 * Fetches fresh single class doc + resolves chunked quiz only when that class is opened.
 */
export async function fetchAndHydrateClassDetail(
  uid: string,
  classId: string,
  baseClass?: ClassSession
): Promise<ClassSession | null> {
  const cached = classQuizResolvedCache.get(`${uid}:${classId}`);
  const needsFreshFetch = !baseClass || isClassSummaryStub(baseClass);

  if (cached && !isClassSummaryStub(cached) && (!baseClass || needsFreshFetch)) {
    return cached;
  }

  let target = baseClass;
  try {
    const snap = await getDoc(doc(db, `users/${uid}/classes`, classId));
    if (snap.exists()) {
      target = { ...(snap.data() as ClassSession), id: snap.id };
    }
  } catch {
    if (!target) throw new Error('Không thể tải chi tiết buổi học.');
  }

  if (!target) return null;

  let hydrated = target;
  if (target.homeworkQuiz?.length === 1 && target.homeworkQuiz[0]?.id === 'chunked_quiz') {
    const [resolved] = await resolveChunkedQuizzes([target], uid, db, getDocs, collection);
    if (resolved) hydrated = resolved;
  }

  classQuizResolvedCache.set(`${uid}:${classId}`, hydrated);
  return hydrated;
}

export interface ChartClassSummary {
  id: string;
  studentId: string;
  date: string;
  duration: number;
  type?: 'class' | 'exam_solve';
  unitFee?: number;
  examPrice?: number;
  isPaid: boolean;
  isSupplementary?: boolean;
}

export function invalidateChartHistoryCache(uid: string): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(FAST_CACHE_KEYS.chartClasses(uid));
  } catch {}
}

/**
 * Fetches minimal financial fields for historical months [sixMonthsCutoff, recentCutoff)
 * used ONLY to render the 6-month RevenueTrendChart on Dashboard (~25-35 KB instead of 19.8 MB).
 */
export async function fetchDashboardChartHistorySummaries(
  uid: string,
  sixMonthsCutoff: string,
  recentCutoff: string
): Promise<ChartClassSummary[]> {
  const cacheKey = FAST_CACHE_KEYS.chartClasses(uid);
  const cached = readFastCache<{ cutoff?: string; items?: ChartClassSummary[]; fetchedAt?: number }>(
    cacheKey,
    {}
  );
  if (
    cached.cutoff === `${sixMonthsCutoff}_${recentCutoff}` &&
    Array.isArray(cached.items) &&
    cached.fetchedAt &&
    Date.now() - cached.fetchedAt < 5 * 60_000
  ) {
    return cached.items;
  }

  const classesCol = collection(db, `users/${uid}/classes`);
  const snap = await getDocs(
    query(classesCol, where('date', '>=', sixMonthsCutoff), where('date', '<', recentCutoff))
  );
  const items: ChartClassSummary[] = snap.docs.map((d) => {
    const data = d.data() as ClassSession;
    return {
      id: d.id,
      studentId: data.studentId,
      date: data.date,
      duration: data.duration !== undefined ? Number(data.duration) : 1,
      type: data.type,
      ...(data.unitFee !== undefined && data.unitFee !== null
        ? { unitFee: Number(data.unitFee) }
        : {}),
      examPrice: data.examPrice,
      isPaid: Boolean(data.isPaid),
      isSupplementary: Boolean(data.isSupplementary),
    };
  });

  writeFastCache(cacheKey, {
    cutoff: `${sixMonthsCutoff}_${recentCutoff}`,
    items,
    fetchedAt: Date.now(),
  });
  return items;
}

/**
 * Loads lightweight summaries for recent months [startDateStr, endDateStr) when entering
 * Classes & Services or Homework tabs that inspect up to 3 months.
 */
export async function fetchClassesSummaryWindow(
  uid: string,
  startDateStr: string,
  endDateStr: string
): Promise<ClassSession[]> {
  const classesCol = collection(db, `users/${uid}/classes`);
  const snap = await getDocs(
    query(classesCol, where('date', '>=', startDateStr), where('date', '<', endDateStr))
  );
  return snap.docs.map((d) =>
    toLightweightClassSummary({ ...(d.data() as ClassSession), id: d.id })
  );
}

/**
 * Fetches server-side count of archived classes (older than cutoffDateStr).
 */
export async function fetchArchivedClassesCount(uid: string, cutoffDateStr: string): Promise<number> {
  const classesCol = collection(db, `users/${uid}/classes`);
  const agg = await getCountFromServer(query(classesCol, where('date', '<', cutoffDateStr)));
  return agg.data().count;
}

/**
 * Fetches a page of archived classes ordered newest-first (`date < cutoffDateStr`).
 */
export async function fetchArchivedClassesPage(
  uid: string,
  cutoffDateStr: string,
  pageSize = 15,
  lastCursor: QueryDocumentSnapshot | null = null
): Promise<PaginatedClassesResult> {
  const classesCol = collection(db, `users/${uid}/classes`);
  const constraints: any[] = [
    where('date', '<', cutoffDateStr),
    orderBy('date', 'desc'),
  ];
  if (lastCursor) {
    constraints.push(startAfter(lastCursor));
  }
  constraints.push(limit(pageSize + 1));

  const snap = await getDocs(query(classesCol, ...constraints));
  const hasMore = snap.docs.length > pageSize;
  const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
  return {
    items: pageDocs.map((d) => ({ ...(d.data() as ClassSession), id: d.id })),
    cursor: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
    hasMore,
  };
}

/**
 * Deferred loader for financeHistory (loaded only when History modal or Export opens).
 */
export async function loadFinanceHistoryOnDemand(
  uid: string,
  forceRefresh = false
): Promise<FinanceHistoryRecord[]> {
  const state = deferredFinanceLoaded.get(uid) || {};
  if (!forceRefresh && state.financeHistory) {
    return readFastCache<FinanceHistoryRecord[]>(FAST_CACHE_KEYS.financeHistory(uid), []);
  }
  const snap = await getDocs(collection(db, `users/${uid}/financeHistory`));
  const records = snap.docs
    .map((d) => d.data() as FinanceHistoryRecord)
    .sort((a, b) => Number(b.id) - Number(a.id));
  writeFastCache(FAST_CACHE_KEYS.financeHistory(uid), records);
  deferredFinanceLoaded.set(uid, { ...state, financeHistory: true });
  return records;
}

/**
 * Deferred loader for personal transactions (loaded only when PersonalFinance or Export opens).
 */
export async function loadTransactionsOnDemand(
  uid: string,
  forceRefresh = false
): Promise<Transaction[]> {
  const state = deferredFinanceLoaded.get(uid) || {};
  if (!forceRefresh && state.transactions) {
    return readFastCache<Transaction[]>(FAST_CACHE_KEYS.transactions(uid), []);
  }
  const snap = await getDocs(collection(db, `users/${uid}/transactions`));
  const txs = snap.docs.map((d) => d.data() as Transaction);
  writeFastCache(FAST_CACHE_KEYS.transactions(uid), txs);
  deferredFinanceLoaded.set(uid, { ...state, transactions: true });
  return txs;
}

/**
 * Deferred loader for financial goals.
 */
export async function loadFinancialGoalsOnDemand(
  uid: string,
  forceRefresh = false
): Promise<Goal[]> {
  const state = deferredFinanceLoaded.get(uid) || {};
  if (!forceRefresh && state.goals) {
    return readFastCache<Goal[]>(FAST_CACHE_KEYS.goals(uid), []);
  }
  const snap = await getDocs(collection(db, `users/${uid}/goals`));
  const goals = snap.docs.map((d) => d.data() as Goal);
  writeFastCache(FAST_CACHE_KEYS.goals(uid), goals);
  deferredFinanceLoaded.set(uid, { ...state, goals: true });
  return goals;
}

/**
 * Loads all classes on demand specifically for full ExportDataModal Excel backups.
 */
export async function loadAllClassesForExport(uid: string): Promise<ClassSession[]> {
  const snap = await getDocs(collection(db, `users/${uid}/classes`));
  return snap.docs
    .map((d) => ({ ...(d.data() as ClassSession), id: d.id }))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}
