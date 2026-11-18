import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { onAuthStateChanged, signOut, User, updateProfile } from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  getDocs,
  onSnapshot,
  query,
  orderBy,
} from 'firebase/firestore';
import { toast } from 'sonner';
import { auth, db, setCachedAccessToken } from '../firebase';
import { resolveChunkedQuizzes } from '../lib/utils';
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
} from '../utils/appCache';
import {
  hydrateFromFirestoreCache,
  fetchRemoteTutorData,
  sanitizeClassesForCache,
} from '../utils/appDataLoader';
import {
  Student,
  StudentGroup,
  ClassSession,
  Transaction,
  Goal,
  FinanceHistoryRecord,
  SalarySlip,
  compareClassesDescending,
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

  const [students, setStudents] = useState<Student[]>(() =>
    initialUid ? readFastCache<Student[]>(FAST_CACHE_KEYS.students(initialUid), []) : []
  );
  const [classes, setClasses] = useState<ClassSession[]>(() =>
    initialUid ? readFastCache<ClassSession[]>(FAST_CACHE_KEYS.classes(initialUid), []) : []
  );
  const [groups, setGroups] = useState<StudentGroup[]>(() =>
    initialUid ? readFastCache<StudentGroup[]>(FAST_CACHE_KEYS.groups(initialUid), []) : []
  );
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    initialUid ? readFastCache<Transaction[]>(FAST_CACHE_KEYS.transactions(initialUid), []) : []
  );
  const [financeHistory, setFinanceHistory] = useState<FinanceHistoryRecord[]>(() =>
    initialUid
      ? readFastCache<FinanceHistoryRecord[]>(FAST_CACHE_KEYS.financeHistory(initialUid), [])
      : []
  );
  const [goals, setGoals] = useState<Goal[]>(() =>
    initialUid ? readFastCache<Goal[]>(FAST_CACHE_KEYS.goals(initialUid), []) : []
  );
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
      setTimeout(() => {
        setLoadingData(false);
        setShowSplash(false);
      }, 250);
    }, 15000);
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

      await hydrateFromFirestoreCache(uid, dataCallbacks);
      setLoadingData(true);

      try {
        await fetchRemoteTutorData(uid, displayName, user?.displayName, dataCallbacks);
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

  useEffect(() => {
    const authTimeout = setTimeout(() => {
      console.warn('Firebase Auth listener timed out. Forcing loadingAuth to false.');
      setLoadingAuth(false);
      if (!auth.currentUser) setSyncProgress(100);
    }, 6000);

    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        clearTimeout(authTimeout);
        setUser(currentUser);
        if (!currentUser) {
          setCachedAccessToken(null);
          setSyncProgress(100);
          setLoadingAuth(false);
        } else {
          setSyncProgress(28);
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
      },
      (error) => {
        clearTimeout(authTimeout);
        console.error('Auth state change error:', error);
        setLoadingAuth(false);
        setSyncProgress(100);
      }
    );
    return () => {
      clearTimeout(authTimeout);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (user) {
      setShowSplash(true);
      setLoadingData(true);
      setSyncProgress(35);
      const cachedS = readFastCache<Student[]>(FAST_CACHE_KEYS.students(user.uid), []);
      const cachedC = readFastCache<ClassSession[]>(FAST_CACHE_KEYS.classes(user.uid), []);
      if (cachedS.length > 0 || cachedC.length > 0) {
        setStudents(cachedS);
        setClasses(cachedC);
        setGroups(readFastCache<StudentGroup[]>(FAST_CACHE_KEYS.groups(user.uid), []));
        setTransactions(readFastCache<Transaction[]>(FAST_CACHE_KEYS.transactions(user.uid), []));
        setFinanceHistory(
          readFastCache<FinanceHistoryRecord[]>(FAST_CACHE_KEYS.financeHistory(user.uid), [])
        );
        setGoals(readFastCache<Goal[]>(FAST_CACHE_KEYS.goals(user.uid), []));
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
    } else {
      setStudents([]);
      setClasses([]);
      setGroups([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    const q = query(collection(db, `users/${user.uid}/notifications`), orderBy('timestamp', 'desc'));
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
    const unsubClasses = onSnapshot(
      collection(db, `users/${user.uid}/classes`),
      async (snapshot) => {
        try {
          let incomingClasses = snapshot.docs.map((d) => {
            const data = d.data() as ClassSession;
            return { ...data, id: data.id || d.id };
          });
          if (incomingClasses.length > 0) {
            incomingClasses.sort(compareClassesDescending);
            incomingClasses = await resolveChunkedQuizzes(
              incomingClasses,
              user.uid,
              db,
              getDocs,
              collection
            );
          }
          setClasses((prev) => {
            if (snapshot.empty && prev.length > 0) return prev;
            const merged = incomingClasses.map((inc) => {
              const existing = prev.find((p) => p.id === inc.id);
              if (
                existing?.homeworkQuiz &&
                existing.homeworkQuiz.length > 1 &&
                inc.homeworkQuiz?.length === 1 &&
                inc.homeworkQuiz[0]?.id === 'chunked_quiz'
              ) {
                return { ...inc, homeworkQuiz: existing.homeworkQuiz };
              }
              if (
                existing?.homeworkFile?.data &&
                existing.homeworkFile.data !== 'chunked' &&
                inc.homeworkFile?.data === 'chunked'
              ) {
                return { ...inc, homeworkFile: existing.homeworkFile };
              }
              return inc;
            });
            const sanitized = sanitizeClassesForCache(merged);
            if (sanitized.length > 0) writeFastCache(FAST_CACHE_KEYS.classes(user.uid), sanitized);
            return merged;
          });
        } catch (snapshotErr) {
          console.warn('Real-time classes processing error:', snapshotErr);
        }
      },
      (err) => console.warn('Real-time classes snapshot warning:', err)
    );

    const unsubStudents = onSnapshot(
      collection(db, `users/${user.uid}/students`),
      (snapshot) => {
        if (snapshot.empty) return;
        const incomingStudents = snapshot.docs.map((d) => d.data() as Student);
        setStudents((prev) => {
          if (incomingStudents.length === 0 && prev.length > 0) return prev;
          writeFastCache(FAST_CACHE_KEYS.students(user.uid), incomingStudents);
          return incomingStudents;
        });
      },
      (err) => console.warn('Real-time students snapshot warning:', err)
    );

    const unsubGroups = onSnapshot(
      collection(db, `users/${user.uid}/groups`),
      (snapshot) => {
        if (snapshot.empty) return;
        const incomingGroups = snapshot.docs.map((d) => d.data() as StudentGroup);
        setGroups((prev) => {
          if (incomingGroups.length === 0 && prev.length > 0) return prev;
          writeFastCache(FAST_CACHE_KEYS.groups(user.uid), incomingGroups);
          return incomingGroups;
        });
      },
      (err) => console.warn('Real-time groups snapshot warning:', err)
    );

    return () => {
      unsubClasses();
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

  const handleSplashComplete = useCallback(() => {
    setTimeout(() => setShowSplash(false), 260);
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
    groups,
    setGroups,
    transactions,
    financeHistory,
    setFinanceHistory,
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
