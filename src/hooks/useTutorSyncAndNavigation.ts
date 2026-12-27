import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { onAuthStateChanged, signOut, User, updateProfile } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { toast } from 'sonner';
import { auth, db, setCachedAccessToken } from '../firebase';
import { soundEffects } from '../utils/soundEffects';
import { christmasMusic } from '../utils/christmasMusic';
import {
  TAB_ROUTES,
  TAB_TITLES,
  TAB_ORDER,
  getTabFromPathname,
} from '../utils/appNavigation';
import {
  FAST_CACHE_KEYS,
  readFastCache,
  writeFastCache,
  getInitialLastUid,
  sanitizeStudentsForCache,
} from '../utils/appCache';
import {
  hydrateFromFirestoreCache,
  fetchRemoteTutorData,
  sanitizeClassesForCache,
} from '../utils/appDataLoader';
import {
  getInitialClassesCutoffDateStr,
  createClassIndex,
  mergeAndSortClasses,
  recordDevStartupPerf,
  toLightweightClassSummary,
} from '../utils/tutorQueryHelpers';
import {
  ChartClassSummary,
  clearTutorDetailMemoryCaches,
  fetchClassesSummaryWindow,
  fetchDashboardChartHistorySummaries,
  loadFinanceHistoryOnDemand,
  loadFinancialGoalsOnDemand,
  loadTransactionsOnDemand,
} from '../services/tutorDetailService';
import {
  Student,
  StudentGroup,
  ClassSession,
  Transaction,
  Goal,
  FinanceHistoryRecord,
  SalarySlip,
} from '../types';
import type { ThemeSettings } from '../components/ThemeSettingsModal';

interface UseTutorSyncAndNavigationParams {
  isAnyModalOpen: boolean;
}

export function useTutorSyncAndNavigation({ isAnyModalOpen }: UseTutorSyncAndNavigationParams) {
  const initialUid = useMemo(() => getInitialLastUid(), []);
  const initialHasCache = useMemo(() => {
    if (!initialUid) return false;
    const s = readFastCache<Student[]>(FAST_CACHE_KEYS.students(initialUid), []);
    const c = readFastCache<ClassSession[]>(FAST_CACHE_KEYS.classes(initialUid), []);
    return s.length > 0 || c.length > 0;
  }, [initialUid]);

  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState<string>(() => {
    if (initialUid) {
      const p = readFastCache<{ displayName?: string }>(FAST_CACHE_KEYS.profile(initialUid), {});
      return p.displayName || '';
    }
    return '';
  });
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [showSplash, setShowSplash] = useState(true);
  const [syncProgress, setSyncProgress] = useState<number>(12);
  const [syncStatusText, setSyncStatusText] = useState<string>('Đang xác thực phiên đăng nhập...');
  const [, setFontLoaded] = useState(false);
  const maxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wasLoggedInRef = useRef(false);

  const [students, setStudents] = useState<Student[]>(() =>
    initialUid ? readFastCache<Student[]>(FAST_CACHE_KEYS.students(initialUid), []) : []
  );
  const [classes, setClasses] = useState<ClassSession[]>(() =>
    initialUid ? readFastCache<ClassSession[]>(FAST_CACHE_KEYS.classes(initialUid), []) : []
  );
  const [revenueHistoryClasses, setRevenueHistoryClasses] = useState<ChartClassSummary[]>(() =>
    initialUid
      ? readFastCache<{ items?: ChartClassSummary[] }>(
          FAST_CACHE_KEYS.chartClasses(initialUid),
          {}
        ).items || []
      : []
  );
  const hasLoadedThreeMonthClassesRef = useRef<string | null>(null);
  const [groups, setGroups] = useState<StudentGroup[]>(() =>
    initialUid ? readFastCache<StudentGroup[]>(FAST_CACHE_KEYS.groups(initialUid), []) : []
  );
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [financeHistory, setFinanceHistory] = useState<FinanceHistoryRecord[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loadingFinanceHistory, setLoadingFinanceHistory] = useState(false);
  const [financeHistoryError, setFinanceHistoryError] = useState<string | null>(null);
  const [salarySlips, setSalarySlips] = useState<SalarySlip[]>(() =>
    initialUid ? readFastCache<SalarySlip[]>(FAST_CACHE_KEYS.salarySlips(initialUid), []) : []
  );
  const [initialBalance, setInitialBalance] = useState<{ cash: number; banking: number }>(() =>
    initialUid
      ? readFastCache(FAST_CACHE_KEYS.settings(initialUid), { cash: 0, banking: 0 })
      : { cash: 0, banking: 0 }
  );
  const [notifications, setNotifications] = useState<any[]>([]);
  const notificationsRef = useRef<any[]>([]);

  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [loadingData, setLoadingData] = useState(!initialHasCache);
  const [isProcessing, setIsProcessing] = useState(false);

  const [themeSettings, setThemeSettings] = useState<ThemeSettings>(() => {
    try {
      const saved = localStorage.getItem('tutorflow_theme_settings');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      isNationalDayEnabled: true,
      subStyle: 'classic-red',
      activeThemeId: 'national-day',
    };
  });

  const [notificationConfig, setNotificationConfig] = useState<{
    expenseNotificationEnabled: boolean;
    selectedDays: number[];
    selectedHours: number[];
  } | null>(null);

  const initialTab = useMemo(() => {
    if (typeof window === 'undefined') return 'dashboard';
    return getTabFromPathname(window.location.pathname);
  }, []);
  const [activeTab, setActiveTabState] = useState(initialTab);

  useEffect(() => {
    const isWebView = /(iPhone|iPod|iPad).*AppleWebKit(?!.*Safari)/i.test(navigator.userAgent);
    if (isWebView) document.documentElement.classList.add('is-webview');
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    if (document.fonts && document.fonts.ready) {
      timer = setTimeout(() => setFontLoaded(true), 200);
      document.fonts.ready
        .then(() => {
          if (timer) clearTimeout(timer);
          setFontLoaded(true);
        })
        .catch(() => {
          if (timer) clearTimeout(timer);
          setFontLoaded(true);
        });
    } else {
      setFontLoaded(true);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    maxTimerRef.current = setTimeout(() => {
      setSyncProgress(100);
      setSyncStatusText('Đã tải dữ liệu ngoại tuyến (Offline Mode)');
      setLoadingData(false);
      setShowSplash(false);
    }, 3500);
    return () => {
      if (maxTimerRef.current) clearTimeout(maxTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      try {
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
          setDeferredPrompt(null);
          toast.success('Đang ghim ứng dụng TutorFlow vào màn hình chính!');
        }
      } catch (err) {
        console.error('PWA Installation failed', err);
      }
    } else {
      setShowInstallGuide(true);
    }
  };

  const setActiveTab = useCallback(
    (newTab: string | ((prev: string) => string), pushHistory = true) => {
      soundEffects.playTab();
      setActiveTabState((prevActive) => {
        const resolvedTab = typeof newTab === 'function' ? newTab(prevActive) : newTab;
        if (resolvedTab === prevActive) return prevActive;

        if (pushHistory && typeof window !== 'undefined') {
          const targetPath = TAB_ROUTES[resolvedTab] || '/';
          const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
          if (currentPath !== targetPath) {
            window.history.pushState({ tab: resolvedTab }, '', targetPath + window.location.search);
          }
          if (TAB_TITLES[resolvedTab]) document.title = TAB_TITLES[resolvedTab];
        }
        return resolvedTab;
      });
    },
    []
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const currentTab = getTabFromPathname(window.location.pathname);
    const targetPath = TAB_ROUTES[currentTab] || '/';
    window.history.replaceState({ tab: currentTab }, '', targetPath + window.location.search);
    if (TAB_TITLES[currentTab]) document.title = TAB_TITLES[currentTab];

    const handlePopState = (e: PopStateEvent) => {
      const targetTab = e.state?.tab || getTabFromPathname(window.location.pathname);
      setActiveTabState((prevActive) => {
        if (prevActive === targetTab) return prevActive;
        if (TAB_TITLES[targetTab]) document.title = TAB_TITLES[targetTab];
        return targetTab;
      });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
      const activeEl = document.activeElement;
      if (activeEl) {
        const tagName = activeEl.tagName.toLowerCase();
        const isEditable =
          activeEl.getAttribute('contenteditable') === 'true' ||
          activeEl.closest('[contenteditable="true"]') !== null;
        if (tagName === 'input' || tagName === 'textarea' || isEditable) return;
      }
      const keyNum = parseInt(e.key, 10);
      if (!isNaN(keyNum) && keyNum >= 1 && keyNum <= TAB_ORDER.length) {
        const targetTab = TAB_ORDER[keyNum - 1];
        if (targetTab) {
          e.preventDefault();
          setActiveTab(targetTab);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setActiveTab]);

  const touchStartRef = useRef<{ x: number; y: number; time: number; valid: boolean }>({
    x: 0,
    y: 0,
    time: 0,
    valid: false,
  });

  const handleTouchStart = (e: React.TouchEvent) => {
    if (isAnyModalOpen || e.touches.length !== 1) {
      touchStartRef.current.valid = false;
      return;
    }
    const touch = e.touches[0];
    let curr = touch.target as HTMLElement | null;
    while (curr && curr !== document.body) {
      if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(curr.tagName)) {
        touchStartRef.current.valid = false;
        return;
      }
      if (curr.getAttribute('role') === 'dialog' || curr.getAttribute('role') === 'slider') {
        touchStartRef.current.valid = false;
        return;
      }
      if (curr.dataset?.noSwipe || curr.classList.contains('no-swipe')) {
        touchStartRef.current.valid = false;
        return;
      }
      if (
        curr.scrollWidth > curr.clientWidth + 8 &&
        (getComputedStyle(curr).overflowX === 'auto' ||
          getComputedStyle(curr).overflowX === 'scroll')
      ) {
        touchStartRef.current.valid = false;
        return;
      }
      curr = curr.parentElement;
    }
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now(), valid: true };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current.valid) return;
    touchStartRef.current.valid = false;
    if (e.changedTouches.length === 0) return;
    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    const deltaTime = Date.now() - touchStartRef.current.time;

    if (deltaTime <= 800 && Math.abs(deltaX) > 65 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
      const currentIndex = TAB_ORDER.indexOf(activeTab);
      if (currentIndex === -1) return;
      if (deltaX < -65 && currentIndex < TAB_ORDER.length - 1) {
        setActiveTab(TAB_ORDER[currentIndex + 1]);
      } else if (deltaX > 65 && currentIndex > 0) {
        setActiveTab(TAB_ORDER[currentIndex - 1]);
      }
    }
  };

  useEffect(() => {
    if (themeSettings.activeThemeId === 'christmas' && themeSettings.enableChristmasMusic !== false) {
      const track = themeSettings.christmasMusicTrack || 'jingle-bells';
      christmasMusic.setVolume(themeSettings.christmasMusicVolume ?? 0.35);
      christmasMusic.play(track, themeSettings.customChristmasMusicData);
    } else {
      christmasMusic.stop();
    }
  }, [
    themeSettings.activeThemeId,
    themeSettings.enableChristmasMusic,
    themeSettings.christmasMusicTrack,
    themeSettings.christmasMusicVolume,
    themeSettings.customChristmasMusicData,
  ]);

  const fetchData = useCallback(
    async (uid: string) => {
      try {
        localStorage.setItem(FAST_CACHE_KEYS.lastUid, uid);
      } catch {}

      const dataCallbacks = {
        setStudents,
        setClasses,
        setGroups,
        setTransactions,
        setFinanceHistory,
        setGoals,
        setSalarySlips,
        setInitialBalance,
        setDisplayName,
        setShowOnboarding,
        setSyncProgress,
      };

      const tHydrateStart = performance.now();
      await hydrateFromFirestoreCache(uid, dataCallbacks);
      if (import.meta.env.DEV) {
        recordDevStartupPerf('hydrateCache', { dtMs: Math.round(performance.now() - tHydrateStart) });
      }

      const hasCachedSummary =
        readFastCache<Student[]>(FAST_CACHE_KEYS.students(uid), []).length > 0 ||
        readFastCache<ClassSession[]>(FAST_CACHE_KEYS.classes(uid), []).length > 0;
      if (hasCachedSummary) {
        setLoadingData(false);
        setShowSplash(false);
      } else {
        setLoadingData(true);
      }

      try {
        const tRemoteStart = performance.now();
        await fetchRemoteTutorData(uid, displayName, user?.displayName, dataCallbacks);
        if (import.meta.env.DEV) {
          recordDevStartupPerf('fetchRemote', { dtMs: Math.round(performance.now() - tRemoteStart) });
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        if (maxTimerRef.current) clearTimeout(maxTimerRef.current);
        setLoadingData(false);
        setSyncProgress(100);
      }
    },
    [displayName, user?.displayName]
  );

  const ensureFinanceHistoryLoaded = useCallback(
    async (forceRefresh = false): Promise<FinanceHistoryRecord[]> => {
      if (!user) return [];
      setLoadingFinanceHistory(true);
      setFinanceHistoryError(null);
      try {
        const records = await loadFinanceHistoryOnDemand(user.uid, forceRefresh);
        setFinanceHistory(records);
        return records;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Không thể tải lịch sử giao dịch';
        setFinanceHistoryError(msg);
        throw err;
      } finally {
        setLoadingFinanceHistory(false);
      }
    },
    [user]
  );

  const ensureDeferredFinanceLoaded = useCallback(async () => {
    if (!user) return { transactions: [] as Transaction[], financeHistory: [] as FinanceHistoryRecord[], goals: [] as Goal[] };
    const [txs, hist, gList] = await Promise.all([
      loadTransactionsOnDemand(user.uid),
      loadFinanceHistoryOnDemand(user.uid),
      loadFinancialGoalsOnDemand(user.uid),
    ]);
    setTransactions(txs);
    setFinanceHistory(hist);
    setGoals(gList);
    return { transactions: txs, financeHistory: hist, goals: gList };
  }, [user]);

  useEffect(() => {
    const tAuthReg = performance.now();
    if (import.meta.env.DEV) {
      recordDevStartupPerf('authStart', { initialHasCache });
    }
    let mounted = true;
    let authResolved = false;

    const resolveAuthState = (currentUser: User | null, source: string) => {
      if (!mounted) return;
      clearTimeout(authTimeout);
      authResolved = true;

      // Anonymous sessions are strictly for Student/Client Portal and must never enter Tutor Dashboard
      // (nor leave an empty dashboard with avatar "U" and 0 stats).
      if (currentUser?.isAnonymous) {
        if (import.meta.env.DEV) {
          recordDevStartupPerf('onAuthStateChanged_anonRejected', {
            source,
            dtMs: Math.round(performance.now() - tAuthReg),
          });
        }
        setUser(null);
        setCachedAccessToken(null);
        setSyncProgress(100);
        setShowSplash(false);
        setLoadingData(false);
        setLoadingAuth(false);
        void signOut(auth).catch(() => {});
        return;
      }

      if (import.meta.env.DEV) {
        recordDevStartupPerf('onAuthStateChanged', {
          user: Boolean(currentUser),
          source,
          dtMs: Math.round(performance.now() - tAuthReg),
        });
      }
      setUser(currentUser);
      if (!currentUser) {
        setCachedAccessToken(null);
        setSyncProgress(100);
        setShowSplash(false);
        setLoadingData(false);
        setLoadingAuth(false);
      } else {
        wasLoggedInRef.current = true;
        const cachedS = readFastCache<Student[]>(FAST_CACHE_KEYS.students(currentUser.uid), []);
        const cachedC = readFastCache<ClassSession[]>(FAST_CACHE_KEYS.classes(currentUser.uid), []);
        const hasCacheNow = cachedS.length > 0 || cachedC.length > 0;
        setSyncProgress(hasCacheNow ? 100 : 28);
        if (hasCacheNow) {
          setShowSplash(false);
          setLoadingData(false);
        }
        try {
          localStorage.setItem(FAST_CACHE_KEYS.lastUid, currentUser.uid);
          localStorage.setItem('tf_last_active_mode', 'tutor');
        } catch {}
        if (currentUser.displayName) {
          setDisplayName((prev) => prev || currentUser.displayName || '');
          setShowOnboarding(false);
        }
        const cachedProf = readFastCache<{ displayName?: string }>(
          FAST_CACHE_KEYS.profile(currentUser.uid),
          {}
        );
        if (cachedProf.displayName) {
          setDisplayName((prev) => prev || cachedProf.displayName || '');
          setShowOnboarding(false);
        }
        if (localStorage.getItem(`tutorflow_onboarded_${currentUser.uid}`) === 'true') {
          setShowOnboarding(false);
        }
        setLoadingAuth(false);
      }
    };

    // High safety timeout only in case browser blocks IndexedDB storage completely.
    // Never expire a slow IndexedDB session after just 2.5s.
    const authTimeout = setTimeout(() => {
      if (authResolved) return;
      if (import.meta.env.DEV) {
        recordDevStartupPerf('authTimeout', { currentUser: Boolean(auth.currentUser) });
      }
      resolveAuthState(auth.currentUser, 'timeout');
    }, 10000);

    const authWithReady = auth as typeof auth & { authStateReady?: () => Promise<void> };
    if (typeof authWithReady.authStateReady === 'function') {
      authWithReady
        .authStateReady()
        .then(() => {
          if (!authResolved) {
            resolveAuthState(auth.currentUser, 'authStateReady');
          }
        })
        .catch(() => {});
    }

    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        resolveAuthState(currentUser, 'onAuthStateChanged');
      },
      (error) => {
        clearTimeout(authTimeout);
        console.error('Auth state change error:', error);
        setShowSplash(false);
        setLoadingAuth(false);
        setSyncProgress(100);
      }
    );
    return () => {
      mounted = false;
      clearTimeout(authTimeout);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (user) {
      wasLoggedInRef.current = true;
      const cachedS = readFastCache<Student[]>(FAST_CACHE_KEYS.students(user.uid), []);
      const cachedC = readFastCache<ClassSession[]>(FAST_CACHE_KEYS.classes(user.uid), []);
      const hasCachedSummary = cachedS.length > 0 || cachedC.length > 0;
      setShowSplash(!hasCachedSummary);
      setLoadingData(!hasCachedSummary);
      setSyncProgress(hasCachedSummary ? 100 : 35);

      if (hasCachedSummary) {
        setStudents(cachedS);
        setClasses(cachedC);
        setGroups(readFastCache<StudentGroup[]>(FAST_CACHE_KEYS.groups(user.uid), []));
        setSalarySlips(readFastCache<SalarySlip[]>(FAST_CACHE_KEYS.salarySlips(user.uid), []));
        setInitialBalance(
          readFastCache(FAST_CACHE_KEYS.settings(user.uid), { cash: 0, banking: 0 })
        );
        const p = readFastCache<{ displayName?: string }>(FAST_CACHE_KEYS.profile(user.uid), {});
        if (p.displayName) setDisplayName(p.displayName);
        setShowOnboarding(false);
        try {
          localStorage.setItem(`tutorflow_onboarded_${user.uid}`, 'true');
        } catch {}
      }
      fetchData(user.uid);
    } else if (wasLoggedInRef.current) {
      // Only wipe cached data on real sign-out, never during initial mount while auth is still restoring.
      wasLoggedInRef.current = false;
      clearTutorDetailMemoryCaches();
      setStudents([]);
      setClasses([]);
      setGroups([]);
      setTransactions([]);
      setFinanceHistory([]);
      setGoals([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    const q = query(
      collection(db, `users/${user.uid}/notifications`),
      orderBy('timestamp', 'desc'),
      limit(30)
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        notificationsRef.current = data;
        setNotifications(data);
      },
      (error) => console.error('Error watching notifications:', error)
    );
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    // Startup realtime scope: only current + previous month + all unpaid classes,
    // converted to lightweight summary objects (<50 KB total instead of ~19.8 MB).
    const recentCutoffDateStr = getInitialClassesCutoffDateStr(1);
    const sixMonthsCutoffDateStr = getInitialClassesCutoffDateStr(6);
    const classesCol = collection(db, `users/${user.uid}/classes`);
    const updateRecent = createClassIndex(toLightweightClassSummary);
    const updateUnpaid = createClassIndex(toLightweightClassSummary);
    let recentClasses: ClassSession[] = [];
    let unpaidClasses: ClassSession[] = [];
    let hasRecentSnap = false;
    let hasUnpaidSnap = false;
    let recentFromCache = true;
    let unpaidFromCache = true;

    const cachedChart = readFastCache<{ items?: ChartClassSummary[] }>(
      FAST_CACHE_KEYS.chartClasses(user.uid),
      {}
    );
    if (Array.isArray(cachedChart.items) && cachedChart.items.length > 0) {
      setRevenueHistoryClasses(cachedChart.items);
    }

    fetchDashboardChartHistorySummaries(user.uid, sixMonthsCutoffDateStr, recentCutoffDateStr)
      .then((items) => {
        setRevenueHistoryClasses(items);
        if (import.meta.env.DEV) {
          recordDevStartupPerf('chartHistorySummary', {
            count: items.length,
            bytes: JSON.stringify(items).length,
          });
        }
      })
      .catch(() => {});

    const applyMergedClasses = () => {
      if (!hasRecentSnap && !hasUnpaidSnap) return;
      const incomingMerged = mergeAndSortClasses(recentClasses, unpaidClasses);
      setClasses((prev) => {
        if (
          incomingMerged.length === 0 &&
          prev.length > 0 &&
          (recentFromCache || unpaidFromCache || !hasRecentSnap || !hasUnpaidSnap)
        ) {
          return prev;
        }
        const incomingIds = new Set(incomingMerged.map(c => c.id));
        const merged = mergeAndSortClasses(
          prev.filter((p) => (p.isPaid && p.date < recentCutoffDateStr) || incomingIds.has(p.id)),
          incomingMerged
        );
        const sanitized = sanitizeClassesForCache(merged);
        if (sanitized.length > 0) writeFastCache(FAST_CACHE_KEYS.classes(user.uid), sanitized);
        return merged;
      });
    };

    const unsubRecentClasses = onSnapshot(
      query(classesCol, where('date', '>=', recentCutoffDateStr)),
      (snapshot) => {
        hasRecentSnap = true;
        recentFromCache = snapshot.metadata.fromCache;
        recentClasses = updateRecent(snapshot.docChanges());
        if (import.meta.env.DEV) {
          const totalBytes = JSON.stringify(recentClasses).length;
          const byField: Record<string, number> = {};
          const byMonth: Record<string, number> = {};
          recentClasses.forEach((cls) => {
            const mKey = (cls.date || '').slice(0, 7) || 'unknown';
            byMonth[mKey] = (byMonth[mKey] || 0) + 1;
            Object.entries(cls).forEach(([k, v]) => {
              if (v !== undefined && v !== null) {
                byField[k] = (byField[k] || 0) + JSON.stringify(v).length;
              }
            });
          });
          recordDevStartupPerf(
            snapshot.metadata.fromCache ? 'recentClassesCache' : 'recentClassesServer',
            {
              count: recentClasses.length,
              bytes: totalBytes,
              cutoffDateStr: recentCutoffDateStr,
              byMonth,
              topFields: Object.entries(byField)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 10),
            }
          );
        }
        applyMergedClasses();
      },
      (err) => console.warn('Real-time recent classes snapshot warning:', err)
    );

    const unsubUnpaidClasses = onSnapshot(
      query(classesCol, where('isPaid', '==', false)),
      (snapshot) => {
        hasUnpaidSnap = true;
        unpaidFromCache = snapshot.metadata.fromCache;
        unpaidClasses = updateUnpaid(snapshot.docChanges());
        if (import.meta.env.DEV) {
          recordDevStartupPerf(
            snapshot.metadata.fromCache ? 'unpaidClassesCache' : 'unpaidClassesServer',
            { count: unpaidClasses.length, bytes: JSON.stringify(unpaidClasses).length }
          );
        }
        applyMergedClasses();
      },
      (err) => console.warn('Real-time unpaid classes snapshot warning:', err)
    );

    const unsubStudents = onSnapshot(
      collection(db, `users/${user.uid}/students`),
      (snapshot) => {
        const incomingStudents = snapshot.docs.map((d) => ({
          ...(d.data() as Student),
          id: d.id,
        }));
        setStudents((prev) => {
          if (incomingStudents.length === 0 && prev.length > 0 && snapshot.metadata.fromCache) {
            return prev;
          }
          writeFastCache(
            FAST_CACHE_KEYS.students(user.uid),
            sanitizeStudentsForCache(incomingStudents)
          );
          return incomingStudents;
        });
      },
      (err) => console.warn('Real-time students snapshot warning:', err)
    );

    const unsubGroups = onSnapshot(
      collection(db, `users/${user.uid}/groups`),
      (snapshot) => {
        const incomingGroups = snapshot.docs.map((d) => {
          const g = d.data() as StudentGroup;
          return {
            ...g,
            id: g.id || d.id,
            studentIds: Array.from(new Set((g.studentIds || []).filter(Boolean))),
          };
        });
        setGroups((prev) => {
          if (incomingGroups.length === 0 && prev.length > 0 && snapshot.metadata.fromCache) {
            return prev;
          }
          writeFastCache(FAST_CACHE_KEYS.groups(user.uid), incomingGroups);
          try {
            localStorage.setItem('tutorflow_groups', JSON.stringify(incomingGroups));
          } catch {}
          return incomingGroups;
        });
      },
      (err) => console.warn('Real-time groups snapshot warning:', err)
    );

    return () => {
      unsubRecentClasses();
      unsubUnpaidClasses();
      unsubStudents();
      unsubGroups();
    };
  }, [user]);

  useEffect(() => {
    if (!user) {
      setNotificationConfig(null);
      return;
    }
    const docRef = doc(db, 'users', user.uid, 'settings', 'notification_config');
    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setNotificationConfig({
            expenseNotificationEnabled: data.expenseNotificationEnabled ?? true,
            selectedDays: data.selectedDays || [1, 2, 3, 4, 5, 6, 0],
            selectedHours: data.selectedHours || [10, 15, 20],
          });
        } else {
          setNotificationConfig({
            expenseNotificationEnabled: true,
            selectedDays: [1, 2, 3, 4, 5, 6, 0],
            selectedHours: [10, 15, 20],
          });
        }
      },
      (error) => console.error('Error loading notification config:', error)
    );
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!user || !notificationConfig || !notificationConfig.expenseNotificationEnabled) return;

    const checkAndTriggerNotification = async () => {
      if (document.hidden) return;
      const now = new Date();
      const currentDay = now.getDay();
      const currentHour = now.getHours();
      if (!notificationConfig.selectedDays.includes(currentDay)) return;
      if (!notificationConfig.selectedHours.includes(currentHour)) return;

      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const date = String(now.getDate()).padStart(2, '0');
      const hourStr = String(currentHour).padStart(2, '0');
      const uniqueId = `expense_remind_${year}_${month}_${date}_${hourStr}`;

      if (notificationsRef.current.some((n: any) => n.id === uniqueId)) return;

      try {
        await setDoc(
          doc(db, `users/${user.uid}/notifications`, uniqueId),
          {
            type: 'expense_reminder',
            studentName: 'Hệ thống',
            message: `Đã đến lúc (${currentHour}h) cập nhật chi tiêu hôm nay của bạn! Nhấn vào đây để cập nhật ngay.`,
            timestamp: now.toISOString(),
            read: false,
            route: 'personal_finance',
          },
          { merge: true }
        );
      } catch (error) {
        console.error('Error checking/triggering background notification:', error);
      }
    };

    checkAndTriggerNotification();
    const interval = setInterval(checkAndTriggerNotification, 60000);
    return () => clearInterval(interval);
  }, [user, notificationConfig]);

  useEffect(() => {
    const handleGlobalClick = () => toast.dismiss();
    document.addEventListener('click', handleGlobalClick, { capture: true });
    return () => document.removeEventListener('click', handleGlobalClick, { capture: true });
  }, []);

  const handleLogout = async () => {
    try {
      localStorage.removeItem(FAST_CACHE_KEYS.lastUid);
      await signOut(auth);
      toast.success('Signed out successfully');
    } catch (error) {
      console.error('Error signing out:', error);
      toast.error('An error occurred while signing out');
    }
  };

  const handleSaveProfile = async (name: string) => {
    if (!user) return;
    try {
      await setDoc(
        doc(db, `users/${user.uid}/profile/info`),
        { displayName: name, onboarded: true },
        { merge: true }
      );
      if (auth.currentUser && !auth.currentUser.displayName) {
        updateProfile(auth.currentUser, { displayName: name }).catch(() => {});
      }
      setDisplayName(name);
      setShowOnboarding(false);
      try {
        localStorage.setItem(`tutorflow_onboarded_${user.uid}`, 'true');
        writeFastCache(FAST_CACHE_KEYS.profile(user.uid), { displayName: name, onboarded: true });
      } catch {}
    } catch (error) {
      console.error('Error saving profile:', error);
    }
  };

  // Lazily expand recent classes window to 3 months only when visiting Classes & Services or Homework tabs
  useEffect(() => {
    if (!user) {
      hasLoadedThreeMonthClassesRef.current = null;
      return;
    }
    if (activeTab !== 'classes' && activeTab !== 'homework') return;
    if (hasLoadedThreeMonthClassesRef.current === user.uid) return;
    hasLoadedThreeMonthClassesRef.current = user.uid;

    const threeMonthsCutoff = getInitialClassesCutoffDateStr(3);
    const oneMonthCutoff = getInitialClassesCutoffDateStr(1);
    let cancelled = false;
    fetchClassesSummaryWindow(user.uid, threeMonthsCutoff, oneMonthCutoff)
      .then((olderActive) => {
        if (cancelled || olderActive.length === 0) return;
        setClasses((prev) => mergeAndSortClasses(prev, olderActive));
      })
      .catch(() => {
        if (!cancelled) hasLoadedThreeMonthClassesRef.current = null;
      });
    return () => {
      cancelled = true;
    };
  }, [user, activeTab]);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  return {
    user,
    displayName,
    isLoggingIn,
    setIsLoggingIn,
    showOnboarding,
    loadingAuth,
    showSplash,
    syncProgress,
    syncStatusText,
    loadingData,
    isProcessing,
    setIsProcessing,
    students,
    setStudents,
    classes,
    setClasses,
    revenueHistoryClasses,
    groups,
    setGroups,
    transactions,
    financeHistory,
    setFinanceHistory,
    loadingFinanceHistory,
    financeHistoryError,
    ensureFinanceHistoryLoaded,
    ensureDeferredFinanceLoaded,
    goals,
    salarySlips,
    setSalarySlips,
    initialBalance,
    notifications,
    themeSettings,
    setThemeSettings,
    activeTab,
    setActiveTab,
    showInstallGuide,
    setShowInstallGuide,
    handleInstallClick,
    handleTouchStart,
    handleTouchEnd,
    handleSaveProfile,
    handleLogout,
    handleSplashComplete,
  };
}
