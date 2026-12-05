import type React from 'react';
import {
  collection,
  doc,
  getDocsFromCache,
  getDocFromCache,
  query,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  Student,
  StudentGroup,
  ClassSession,
  SalarySlip,
  Transaction,
  Goal,
  FinanceHistoryRecord,
} from '../types';
import { FAST_CACHE_KEYS, writeFastCache } from './appCache';
import { safeGetDoc, safeGetDocs } from './classFirestoreHelpers';
import {
  getInitialClassesCutoffDateStr,
  mergeAndSortClasses,
  toLightweightClassSummary,
} from './tutorQueryHelpers';

export const sanitizeClassesForCache = (classesList: ClassSession[]): ClassSession[] =>
  classesList.map((c) => toLightweightClassSummary(c));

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
    const cutoffDateStr = getInitialClassesCutoffDateStr(1);
    const classesCol = collection(db, `users/${uid}/classes`);

    const [
      cachedStudents,
      cachedRecentClasses,
      cachedUnpaidClasses,
      cachedGroups,
      cachedSalary,
      cachedSettings,
      cachedProfile,
    ] = await Promise.all([
      getDocsFromCache(collection(db, `users/${uid}/students`)).catch(() => null),
      getDocsFromCache(query(classesCol, where('date', '>=', cutoffDateStr))).catch(() => null),
      getDocsFromCache(query(classesCol, where('isPaid', '==', false))).catch(() => null),
      getDocsFromCache(collection(db, `users/${uid}/groups`)).catch(() => null),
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

    const recentClasses = cachedRecentClasses
      ? cachedRecentClasses.docs.map((d) =>
          toLightweightClassSummary({ ...(d.data() as ClassSession), id: d.id })
        )
      : [];
    const unpaidClasses = cachedUnpaidClasses
      ? cachedUnpaidClasses.docs.map((d) =>
          toLightweightClassSummary({ ...(d.data() as ClassSession), id: d.id })
        )
      : [];
    const mergedCachedClasses = mergeAndSortClasses(recentClasses, unpaidClasses);

    if (
      (cachedStudents && !cachedStudents.empty) ||
      mergedCachedClasses.length > 0
    ) {
      if (cachedProfile && cachedProfile.exists()) {
        cb.setDisplayName(cachedProfile.data().displayName || '');
        cb.setShowOnboarding(false);
      }
      if (cachedStudents) {
        cb.setStudents(cachedStudents.docs.map((d) => ({ ...(d.data() as Student), id: d.id })));
      }
      if (mergedCachedClasses.length > 0) {
        cb.setClasses(mergedCachedClasses);
      }
      if (cachedGroups) {
        cb.setGroups(cachedGroups.docs.map((d) => ({ ...(d.data() as StudentGroup), id: d.id })));
      }
      if (cachedSalary) {
        cb.setSalarySlips(cachedSalary.docs.map((d) => d.data() as SalarySlip));
      }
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

  // Only fetch non-realtime summary metadata at startup.
  // Students, groups, and recent/unpaid classes are streamed once via scoped onSnapshot listeners.
  // Transactions, financeHistory, and goals are deferred until History / Export is opened.
  const [salarySlipsSnap, settingsSnap, profileSnap] = await Promise.all([
    safeGetDocs(collection(db, `users/${uid}/salarySlips`)),
    safeGetDoc(doc(db, `users/${uid}/settings/finance`)),
    safeGetDoc(doc(db, `users/${uid}/profile/info`)),
  ]);

  cb.setSyncProgress(86);

  const salarySlipsData = salarySlipsSnap.docs.map((d: any) => d.data() as SalarySlip);
  const settingsData = settingsSnap.exists()
    ? settingsSnap.data()
    : { initialBalance: { cash: 0, banking: 0 } };

  const hasExistingData = !salarySlipsSnap.empty || settingsSnap.exists();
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

  const hasLegacyKeys = [
    'tutorflow_students',
    'tutorflow_classes',
    'tutorflow_groups',
    'tutorflow_transactions',
    'pf_transactions',
    'tutorflow_goals',
    'pf_goals',
  ].some((k) => Boolean(localStorage.getItem(k)));

  if (hasLegacyKeys) {
    await migrateLocalDataToFirestore(
      uid,
      {
        studentsEmpty: false,
        classesEmpty: false,
        groupsEmpty: false,
        historyEmpty: false,
        salarySlipsEmpty: salarySlipsData.length === 0,
        transactionsEmpty: false,
        goalsEmpty: false,
        settingsSnap,
      },
      cb
    );
  }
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
