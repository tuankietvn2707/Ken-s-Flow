import type React from 'react';
import { collection, doc, getDocs, getDocsFromCache, getDocFromCache, setDoc, writeBatch } from 'firebase/firestore';
import { toast } from 'sonner';
import { db } from '../firebase';
import { resolveChunkedQuizzes } from '../lib/utils';
import {
  Student,
  StudentGroup,
  ClassSession,
  Transaction,
  Goal,
  FinanceHistoryRecord,
  SalarySlip,
} from '../types';
import { FAST_CACHE_KEYS, writeFastCache } from './appCache';
import { safeGetDoc, safeGetDocs } from './classFirestoreHelpers';

export const sanitizeClassesForCache = (classesList: ClassSession[]): ClassSession[] =>
  classesList.map((c) => {
    if (c.homeworkFile?.data && c.homeworkFile.data.length > 50000) {
      return { ...c, homeworkFile: { ...c.homeworkFile, data: '' } };
    }
    return c;
  });

export interface AppDataCallbacks {
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  setClasses: React.Dispatch<React.SetStateAction<ClassSession[]>>;
  setGroups: React.Dispatch<React.SetStateAction<StudentGroup[]>>;
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  setFinanceHistory: React.Dispatch<React.SetStateAction<FinanceHistoryRecord[]>>;
  setGoals: React.Dispatch<React.SetStateAction<Goal[]>>;
  setSalarySlips: React.Dispatch<React.SetStateAction<SalarySlip[]>>;
  setInitialBalance: React.Dispatch<React.SetStateAction<{ cash: number; banking: number }>>;
  setDisplayName: React.Dispatch<React.SetStateAction<string>>;
  setShowOnboarding: React.Dispatch<React.SetStateAction<boolean>>;
  setSyncProgress: React.Dispatch<React.SetStateAction<number>>;
}

export const hydrateFromFirestoreCache = async (uid: string, cb: AppDataCallbacks) => {
  try {
    const [
      cachedStudents,
      cachedClasses,
      cachedGroups,
      cachedTx,
      cachedHistory,
      cachedGoals,
      cachedSalary,
      cachedSettings,
      cachedProfile,
    ] = await Promise.all([
      getDocsFromCache(collection(db, `users/${uid}/students`)).catch(() => null),
      getDocsFromCache(collection(db, `users/${uid}/classes`)).catch(() => null),
      getDocsFromCache(collection(db, `users/${uid}/groups`)).catch(() => null),
      getDocsFromCache(collection(db, `users/${uid}/transactions`)).catch(() => null),
      getDocsFromCache(collection(db, `users/${uid}/financeHistory`)).catch(() => null),
      getDocsFromCache(collection(db, `users/${uid}/goals`)).catch(() => null),
      getDocsFromCache(collection(db, `users/${uid}/salarySlips`)).catch(() => null),
      getDocFromCache(doc(db, `users/${uid}/settings/finance`)).catch(() => null),
      getDocFromCache(doc(db, `users/${uid}/profile/info`)).catch(() => null),
    ]);

    const localCachedGroups = localStorage.getItem('tutorflow_groups');
    if (localCachedGroups) {
      try {
        const parsedG = JSON.parse(localCachedGroups);
        if (Array.isArray(parsedG) && parsedG.length > 0) cb.setGroups(parsedG);
      } catch {}
    }

    if (
      cachedStudents &&
      cachedClasses &&
      (!cachedStudents.empty || !cachedClasses.empty || (cachedTx && !cachedTx.empty))
    ) {
      if (cachedProfile && cachedProfile.exists()) {
        cb.setDisplayName(cachedProfile.data().displayName || '');
        cb.setShowOnboarding(false);
      }
      cb.setStudents(cachedStudents.docs.map((d) => d.data() as Student));
      cb.setClasses(cachedClasses.docs.map((d) => d.data() as ClassSession));
      if (cachedGroups) cb.setGroups(cachedGroups.docs.map((d) => d.data() as StudentGroup));
      if (cachedTx) cb.setTransactions(cachedTx.docs.map((d) => d.data() as Transaction));
      if (cachedHistory)
        cb.setFinanceHistory(cachedHistory.docs.map((d) => d.data() as FinanceHistoryRecord));
      if (cachedGoals) cb.setGoals(cachedGoals.docs.map((d) => d.data() as Goal));
      if (cachedSalary) cb.setSalarySlips(cachedSalary.docs.map((d) => d.data() as SalarySlip));
      if (cachedSettings && cachedSettings.exists()) {
        cb.setInitialBalance(cachedSettings.data().initialBalance || { cash: 0, banking: 0 });
      }
    }
  } catch (cacheErr) {
    console.log('Cache hydration skipped:', cacheErr);
  }
};

export const fetchRemoteTutorData = async (
  uid: string,
  displayName: string,
  userDisplayName: string | null | undefined,
  cb: AppDataCallbacks
) => {
  cb.setSyncProgress(60);

  const [
    studentsSnap,
    classesSnap,
    groupsSnap,
    transactionsSnap,
    historySnap,
    goalsSnap,
    salarySlipsSnap,
    settingsSnap,
    profileSnap,
  ] = await Promise.all([
    safeGetDocs(collection(db, `users/${uid}/students`)),
    safeGetDocs(collection(db, `users/${uid}/classes`)),
    safeGetDocs(collection(db, `users/${uid}/groups`)),
    safeGetDocs(collection(db, `users/${uid}/transactions`)),
    safeGetDocs(collection(db, `users/${uid}/financeHistory`)),
    safeGetDocs(collection(db, `users/${uid}/goals`)),
    safeGetDocs(collection(db, `users/${uid}/salarySlips`)),
    safeGetDoc(doc(db, `users/${uid}/settings/finance`)),
    safeGetDoc(doc(db, `users/${uid}/profile/info`)),
  ]);

  cb.setSyncProgress(86);

  const studentsData = studentsSnap.docs.map((d: any) => d.data() as Student);
  let classesData = classesSnap.docs.map((d: any) => d.data() as ClassSession);
  const groupsData = groupsSnap.docs.map((d: any) => {
    const g = d.data() as StudentGroup;
    return {
      ...g,
      studentIds: Array.from(new Set((g.studentIds || []).filter(Boolean))),
    };
  });

  const hasExistingData =
    studentsData.length > 0 ||
    classesData.length > 0 ||
    groupsData.length > 0 ||
    !transactionsSnap.empty ||
    !historySnap.empty ||
    !goalsSnap.empty ||
    !salarySlipsSnap.empty;
  const isLocallyOnboarded = localStorage.getItem(`tutorflow_onboarded_${uid}`) === 'true';
  const hasExistingName = Boolean(displayName || userDisplayName);

  if (profileSnap.exists()) {
    const profileName = profileSnap.data()?.displayName || '';
    if (profileName) cb.setDisplayName(profileName);
    cb.setShowOnboarding(false);
    try {
      localStorage.setItem(`tutorflow_onboarded_${uid}`, 'true');
    } catch {}
  } else if (hasExistingData || hasExistingName || isLocallyOnboarded) {
    cb.setShowOnboarding(false);
    const fallbackName = displayName || userDisplayName || 'Giáo viên';
    cb.setDisplayName(fallbackName);
    try {
      localStorage.setItem(`tutorflow_onboarded_${uid}`, 'true');
      writeFastCache(FAST_CACHE_KEYS.profile(uid), { displayName: fallbackName, onboarded: true });
    } catch {}
    setDoc(
      doc(db, `users/${uid}/profile/info`),
      { displayName: fallbackName, onboarded: true },
      { merge: true }
    ).catch(() => {});
  } else {
    cb.setShowOnboarding(true);
  }

  classesData = await resolveChunkedQuizzes(classesData, uid, db, getDocs, collection);

  // Auto-healing duplicate group classes
  const seenGroupSessionKeys = new Set<string>();
  const duplicateClassIds: string[] = [];
  const sanitizedClassesData: ClassSession[] = [];

  for (const cls of classesData) {
    if (cls.groupSessionId && cls.studentId && !cls.isPaid) {
      const sessionKey = `${cls.groupSessionId}_${cls.studentId}`;
      if (seenGroupSessionKeys.has(sessionKey)) {
        duplicateClassIds.push(cls.id);
        continue;
      }
      seenGroupSessionKeys.add(sessionKey);
    }
    sanitizedClassesData.push(cls);
  }

  if (duplicateClassIds.length > 0) {
    classesData = sanitizedClassesData;
    try {
      const cleanupBatch = writeBatch(db);
      duplicateClassIds.forEach((dupId) => {
        cleanupBatch.delete(doc(db, `users/${uid}/classes`, dupId));
      });
      cleanupBatch
        .commit()
        .then(() => {
          toast.info(
            `Đã tự động dọn dẹp ${duplicateClassIds.length} buổi học nhóm bị ghi nhận trùng, số tiền học phí đã được chuẩn hóa!`
          );
        })
        .catch((err) => console.error('Error auto-cleaning duplicate classes:', err));
    } catch {}
  }

  const transactionsData = transactionsSnap.docs.map((d: any) => d.data() as Transaction);
  const historyData = historySnap.docs.map((d: any) => d.data() as FinanceHistoryRecord);
  const goalsData = goalsSnap.docs.map((d: any) => d.data() as Goal);
  const salarySlipsData = salarySlipsSnap.docs.map((d: any) => d.data() as SalarySlip);
  const settingsData = settingsSnap.exists()
    ? settingsSnap.data()
    : { initialBalance: { cash: 0, banking: 0 } };

  if (studentsData.length > 0 || !studentsSnap._isFallbackError) {
    cb.setStudents(studentsData);
    if (studentsData.length > 0) writeFastCache(FAST_CACHE_KEYS.students(uid), studentsData);
  }

  if (classesData.length > 0 || !classesSnap._isFallbackError) {
    cb.setClasses(classesData);
    if (classesData.length > 0) {
      writeFastCache(FAST_CACHE_KEYS.classes(uid), sanitizeClassesForCache(classesData));
    }
  }

  if (groupsData.length > 0 || !groupsSnap._isFallbackError) {
    cb.setGroups(groupsData);
    try {
      localStorage.setItem('tutorflow_groups', JSON.stringify(groupsData));
    } catch {}
    if (groupsData.length > 0) writeFastCache(FAST_CACHE_KEYS.groups(uid), groupsData);
  }

  if (transactionsData.length > 0 || !transactionsSnap._isFallbackError) {
    cb.setTransactions(transactionsData);
    if (transactionsData.length > 0)
      writeFastCache(FAST_CACHE_KEYS.transactions(uid), transactionsData);
  }

  if (historyData.length > 0 || !historySnap._isFallbackError) {
    cb.setFinanceHistory(historyData);
    if (historyData.length > 0)
      writeFastCache(FAST_CACHE_KEYS.financeHistory(uid), historyData);
  }

  if (goalsData.length > 0 || !goalsSnap._isFallbackError) {
    cb.setGoals(goalsData);
    if (goalsData.length > 0) writeFastCache(FAST_CACHE_KEYS.goals(uid), goalsData);
  }

  if (salarySlipsData.length > 0 || !salarySlipsSnap._isFallbackError) {
    cb.setSalarySlips(salarySlipsData);
    if (salarySlipsData.length > 0)
      writeFastCache(FAST_CACHE_KEYS.salarySlips(uid), salarySlipsData);
  }

  if (settingsSnap.exists() || !settingsSnap._isFallbackError) {
    cb.setInitialBalance(settingsData.initialBalance || { cash: 0, banking: 0 });
    writeFastCache(
      FAST_CACHE_KEYS.settings(uid),
      settingsData.initialBalance || { cash: 0, banking: 0 }
    );
  }

  if (profileSnap.exists()) {
    writeFastCache(FAST_CACHE_KEYS.profile(uid), profileSnap.data());
  }

  await migrateLocalDataToFirestore(uid, {
    studentsEmpty: studentsData.length === 0,
    classesEmpty: classesData.length === 0,
    groupsEmpty: groupsData.length === 0,
    historyEmpty: historyData.length === 0,
    salarySlipsEmpty: salarySlipsData.length === 0,
    transactionsEmpty: transactionsData.length === 0,
    goalsEmpty: goalsData.length === 0,
    settingsSnap,
  }, cb);
};

const migrateLocalDataToFirestore = async (
  uid: string,
  flags: {
    studentsEmpty: boolean;
    classesEmpty: boolean;
    groupsEmpty: boolean;
    historyEmpty: boolean;
    salarySlipsEmpty: boolean;
    transactionsEmpty: boolean;
    goalsEmpty: boolean;
    settingsSnap: any;
  },
  cb: AppDataCallbacks
) => {
  try {
    let madeChanges = false;
    const batch = writeBatch(db);

    const migrateCollection = <T extends { id: string }>(
      isEmpty: boolean,
      storageKeys: string[],
      collectionName: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>
    ) => {
      if (!isEmpty) return;
      const raw = storageKeys.map((k) => localStorage.getItem(k)).find(Boolean);
      if (!raw) return;
      try {
        const items = JSON.parse(raw) as T[];
        if (Array.isArray(items) && items.length > 0) {
          items.forEach((item) => batch.set(doc(db, `users/${uid}/${collectionName}`, item.id), item));
          setter(items);
          madeChanges = true;
        }
      } catch {}
    };

    migrateCollection(flags.studentsEmpty, ['tutorflow_students'], 'students', cb.setStudents);
    migrateCollection(flags.classesEmpty, ['tutorflow_classes'], 'classes', cb.setClasses);
    migrateCollection(flags.groupsEmpty, ['tutorflow_groups'], 'groups', cb.setGroups);
    migrateCollection(
      flags.historyEmpty,
      ['tutorflow_finance_history', 'pf_finance_history'],
      'financeHistory',
      cb.setFinanceHistory
    );
    migrateCollection(flags.salarySlipsEmpty, ['tutorflow_salary_slips'], 'salarySlips', cb.setSalarySlips);
    migrateCollection(
      flags.transactionsEmpty,
      ['tutorflow_transactions', 'pf_transactions', 'transactions'],
      'transactions',
      cb.setTransactions
    );
    migrateCollection(
      flags.goalsEmpty,
      ['tutorflow_goals', 'pf_goals', 'goals'],
      'goals',
      cb.setGoals
    );

    if (
      !flags.settingsSnap.exists() ||
      typeof flags.settingsSnap.data()?.initialBalance === 'number'
    ) {
      const localBalance =
        localStorage.getItem('tutorflow_initial_balance') ||
        localStorage.getItem('pf_initial_balance') ||
        localStorage.getItem('initial_balance');
      let balanceVal = 0;
      if (localBalance) {
        const num = Number(localBalance);
        if (!isNaN(num)) balanceVal = num;
      } else if (
        flags.settingsSnap.exists() &&
        typeof flags.settingsSnap.data().initialBalance === 'number'
      ) {
        balanceVal = flags.settingsSnap.data().initialBalance;
      }

      if (balanceVal !== 0 || !flags.settingsSnap.exists()) {
        batch.set(doc(db, `users/${uid}/settings/finance`), {
          initialBalance: { cash: balanceVal, banking: 0 },
        });
        cb.setInitialBalance({ cash: balanceVal, banking: 0 });
        madeChanges = true;
      }
    }

    if (madeChanges) {
      await batch.commit();
      console.log('Successfully migrated local data to Firestore.');
    }
  } catch (migrateError) {
    console.error('Error during migration:', migrateError);
  }
};
