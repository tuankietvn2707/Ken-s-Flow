import { hydrateRecordings } from '../lib/homeworkSubmissions';
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  doc,
  collection,
  getDocs,
  query,
  where,
  onSnapshot,
} from 'firebase/firestore';
import { db } from '../firebase';
import { Student, ClassSession, PaymentSettings, compareClassesDescending } from '../types';
import { resolveChunkedQuizzes } from '../lib/utils';
import { soundEffects } from '../utils/soundEffects';
import { christmasMusic } from '../utils/christmasMusic';
import {
  subscribeBookingSystemConfig,
  subscribeTimeSlotsByDateRange,
} from '../services/bookingService';
import { getWeekInfoFromDate, getNextWeekInfo } from '../utils/bookingScheduleUtils';
import { BookingSystemConfig, DEFAULT_BOOKING_SYSTEM_CONFIG, TimeSlot } from '../types/booking';
import { syncStudentPortalPwaState } from '../utils/studentPortalPwa';
import { toLightweightClassSummary } from '../utils/tutorQueryHelpers';
import { sanitizeStudentForCache } from '../utils/appCache';
import {
  persistThemeSettings,
  pruneCacheKeysByPrefix,
  safeSetCacheItem,
} from '../utils/storageHygiene';
import { ThemeSettings } from '../components/ThemeSettingsModal';
import {
  PortalTabType,
  STUDENT_PORTAL_TAB_TITLES,
  parsePortalTabFromUrl,
} from '../components/student-portal/StudentPortalUtils';

export const QR_SESSION_SECONDS = 300;
export const STUDENT_CLASSES_PER_PAGE = 5;

export function useStudentPortalSync(tutorId: string, studentId: string) {
  const [student, setStudent] = useState<Student | null>(() => {
    try {
      const cached = localStorage.getItem(`tutorflow_cache_student_${studentId}`);
      if (cached) return JSON.parse(cached);
    } catch {}
    return null;
  });

  const [classes, setClasses] = useState<ClassSession[]>(() => {
    try {
      const cached = localStorage.getItem(`tutorflow_cache_classes_${studentId}`);
      if (cached) {
        const parsed = JSON.parse(cached) as ClassSession[];
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch {}
    return [];
  });

  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings | null>(() => {
    try {
      const cached = localStorage.getItem(`tutorflow_cache_payment_${tutorId}`);
      if (cached) return JSON.parse(cached);
    } catch {}
    return null;
  });

  const [qrNonce, setQrNonce] = useState<number>(() => Date.now());
  const [isQrExpired, setIsQrExpired] = useState<boolean>(false);
  const [isQrRefreshing, setIsQrRefreshing] = useState<boolean>(false);
  const qrSecondsRef = useRef<number>(QR_SESSION_SECONDS);
  const [pendingNotification, setPendingNotification] = useState<any>(null);

  const [bookingConfig, setBookingConfig] = useState<BookingSystemConfig>(
    DEFAULT_BOOKING_SYSTEM_CONFIG
  );
  const [currentBookingTime, setCurrentBookingTime] = useState<Date>(new Date());
  const [tutorSlots, setTutorSlots] = useState<TimeSlot[]>([]);
  const [syncSteps, setSyncSteps] = useState({
    student: false,
    payment: false,
    classes: false,
    booking: false,
    notifications: false,
  });
  const [syncStatusText, setSyncStatusText] = useState<string>('Đang kết nối Cổng Học Viên...');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const initialPortalTab = useMemo(() => parsePortalTabFromUrl(), []);
  const [activePortalTab, setActivePortalTabState] = useState<PortalTabType>(initialPortalTab);

  const [isThemeSettingsOpen, setIsThemeSettingsOpen] = useState(false);
  const [themeSettings, setThemeSettings] = useState<ThemeSettings>(() => {
    const standardTheme: ThemeSettings = {
      isNationalDayEnabled: false,
      subStyle: 'classic-red',
      activeThemeId: 'default',
      enableFireworks: false,
    };
    try {
      const isForcedStandard = localStorage.getItem('tutorflow_student_theme_forced_standard_v1');
      if (!isForcedStandard) {
        localStorage.setItem('tutorflow_student_theme_forced_standard_v1', 'true');
        persistThemeSettings('tutorflow_student_theme_settings', standardTheme);
        return standardTheme;
      }
      const saved = localStorage.getItem('tutorflow_student_theme_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {}
    return standardTheme;
  });

  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [installActiveTab, setInstallActiveTab] = useState<'ios' | 'android' | 'desktop'>(() => {
    if (typeof window !== 'undefined' && window.navigator) {
      const ua = window.navigator.userAgent.toLowerCase();
      if (/iphone|ipad|ipod/.test(ua)) return 'ios';
      if (/android/.test(ua)) return 'android';
    }
    return 'desktop';
  });
  const [isStandalonePwa, setIsStandalonePwa] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      (window.navigator as any).standalone === true
    );
  });

  const [selectedHomeworkId, setSelectedHomeworkId] = useState<string | null>(null);
  const [activeHomeworkFormType, setActiveHomeworkFormType] = useState<'file' | 'quiz' | null>(
    null
  );

  useEffect(() => {
    const updateTime = () => {
      if (!document.hidden) setCurrentBookingTime(new Date());
    };
    const timer = setInterval(updateTime, 60000);
    const handleVisibility = () => {
      if (!document.hidden) setCurrentBookingTime(new Date());
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  useEffect(() => {
    if (!tutorId) return;
    let cancelled = false;
    const activeWeek = getWeekInfoFromDate(new Date());
    const followingWeek = getNextWeekInfo(activeWeek);
    const unsubCfg = subscribeBookingSystemConfig(tutorId, (cfg) => {
      if (!cancelled) setBookingConfig(cfg);
    });
    const unsubSlots = subscribeTimeSlotsByDateRange(
      tutorId,
      activeWeek.startDateStr,
      followingWeek.endDateStr,
      (slots) => {
        if (cancelled) return;
        setTutorSlots(slots);
        setSyncSteps((prev) => (prev.booking ? prev : { ...prev, booking: true }));
      }
    );
    return () => {
      cancelled = true;
      unsubCfg();
      unsubSlots();
    };
  }, [tutorId]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.hidden) return;
      if (qrSecondsRef.current <= 1) {
        setIsQrExpired(true);
        clearInterval(timer);
        return;
      }
      qrSecondsRef.current -= 1;

      const timeEl = document.getElementById('student-qr-time');
      if (timeEl) {
        const mins = Math.floor(qrSecondsRef.current / 60);
        const secs = qrSecondsRef.current % 60;
        timeEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      }
      const progressEl = document.getElementById('student-qr-progress');
      if (progressEl) {
        progressEl.style.width = `${(qrSecondsRef.current / QR_SESSION_SECONDS) * 100}%`;
        progressEl.className = `h-full transition-all duration-1000 ${
          qrSecondsRef.current < 60
            ? 'bg-rose-500'
            : qrSecondsRef.current < 120
              ? 'bg-amber-500'
              : 'bg-emerald-500'
        }`;
      }
      const minEl = document.getElementById('student-qr-min');
      if (minEl) {
        minEl.textContent = Math.ceil(qrSecondsRef.current / 60).toString();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    persistThemeSettings('tutorflow_student_theme_settings', themeSettings);
  }, [themeSettings]);

  const isNationalDayActive = themeSettings.isNationalDayEnabled;
  const isChristmasActive = themeSettings.activeThemeId === 'christmas';

  useEffect(() => {
    if (
      themeSettings.activeThemeId === 'christmas' &&
      themeSettings.enableChristmasMusic !== false
    ) {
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

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const studentFullName =
    student?.lastName && student?.firstName
      ? `${student.lastName} ${student.firstName}`
      : student?.name || '';

  useEffect(() => {
    syncStudentPortalPwaState(tutorId, studentId, studentFullName || student?.name);
  }, [tutorId, studentId, studentFullName, student?.name]);

  const getPortalBasePath = useCallback(() => {
    if (typeof window === 'undefined') return `/shared/${tutorId}/${studentId}`;
    const parts = window.location.pathname.split('/').filter(Boolean);
    if (parts.length >= 3) {
      return `/${parts[0]}/${parts[1]}/${parts[2]}`;
    }
    return `/shared/${tutorId}/${studentId}`;
  }, [tutorId, studentId]);

  const setActivePortalTab = useCallback(
    (newTab: PortalTabType | ((prev: PortalTabType) => PortalTabType), pushHistory = true) => {
      soundEffects.playTab();
      setActivePortalTabState((prev) => {
        const targetTab = typeof newTab === 'function' ? newTab(prev) : newTab;
        if (targetTab === prev) return prev;

        if (pushHistory && typeof window !== 'undefined') {
          const basePath = getPortalBasePath();
          const targetPath = targetTab === 'home' ? basePath : `${basePath}/${targetTab}`;
          const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
          if (currentPath !== targetPath) {
            window.history.pushState(
              { portalTab: targetTab },
              '',
              targetPath + window.location.search
            );
          }
          const studentSuffix = student?.name ? ` - ${student.name}` : '';
          document.title =
            (STUDENT_PORTAL_TAB_TITLES[targetTab] || 'Cổng Học Viên') + studentSuffix;
        }

        return targetTab;
      });
    },
    [getPortalBasePath, student?.name]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const currentTab = parsePortalTabFromUrl();
    const basePath = getPortalBasePath();
    const targetPath = currentTab === 'home' ? basePath : `${basePath}/${currentTab}`;
    window.history.replaceState({ portalTab: currentTab }, '', targetPath + window.location.search);
    const studentSuffix = student?.name ? ` - ${student.name}` : '';
    document.title = (STUDENT_PORTAL_TAB_TITLES[currentTab] || 'Cổng Học Viên') + studentSuffix;

    const handlePopState = (e: PopStateEvent) => {
      const targetTab = (e.state?.portalTab as PortalTabType) || parsePortalTabFromUrl();
      setActivePortalTabState(targetTab);
      const sSuffix = student?.name ? ` - ${student.name}` : '';
      document.title = (STUDENT_PORTAL_TAB_TITLES[targetTab] || 'Cổng Học Viên') + sSuffix;
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [getPortalBasePath, student?.name]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
      if (selectedHomeworkId !== null || activeHomeworkFormType !== null) return;

      const activeEl = document.activeElement;
      if (activeEl) {
        const tagName = activeEl.tagName.toLowerCase();
        const isEditable =
          activeEl.getAttribute('contenteditable') === 'true' ||
          activeEl.closest('[contenteditable="true"]') !== null;
        if (tagName === 'input' || tagName === 'textarea' || tagName === 'select' || isEditable)
          return;
      }

      if (e.key === '1') {
        e.preventDefault();
        setActivePortalTab('history');
      } else if (e.key === '2') {
        e.preventDefault();
        setActivePortalTab('homework');
      } else if (e.key === '3') {
        e.preventDefault();
        setActivePortalTab('payment');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedHomeworkId, activeHomeworkFormType, setActivePortalTab]);

  useEffect(() => {
    setCurrentPage(1);
  }, [studentId, activePortalTab]);

  useEffect(() => {
    if (!tutorId || !studentId) return;

    setLoading(true);
    setSyncSteps({
      student: false,
      payment: false,
      classes: false,
      booking: false,
      notifications: false,
    });
    setSyncStatusText('Đang đồng bộ hồ sơ & dữ liệu học tập...');

    const unsubStudent = onSnapshot(
      doc(db, `users/${tutorId}/students`, studentId),
      (snap) => {
        if (!snap.exists()) {
          setError('Không tìm thấy thông tin học viên. Liên kết có thể không hợp lệ.');
          setLoading(false);
          return;
        }
        const data = snap.data() as Student;
        setStudent(data);
        const studentCacheKey = `tutorflow_cache_student_${studentId}`;
        pruneCacheKeysByPrefix('tutorflow_cache_student_', studentCacheKey, 1);
        safeSetCacheItem(studentCacheKey, JSON.stringify(sanitizeStudentForCache(data)));
        const displayStudentName =
          data.lastName && data.firstName ? `${data.lastName} ${data.firstName}` : data.name;
        syncStudentPortalPwaState(tutorId, studentId, displayStudentName);
        setSyncStatusText('Đã đồng bộ hồ sơ học viên...');
        setSyncSteps((prev) => (prev.student ? prev : { ...prev, student: true }));
      },
      (err) => {
        console.error('Error watching student:', err);
        setError('Lỗi khi kết nối dữ liệu học viên.');
        setLoading(false);
      }
    );

    const unsubPayment = onSnapshot(
      doc(db, `users/${tutorId}/settings/payment`),
      (snap) => {
        if (snap.exists()) {
          const pSettings = snap.data() as PaymentSettings;
          setPaymentSettings(pSettings);
          safeSetCacheItem(`tutorflow_cache_payment_${tutorId}`, JSON.stringify(pSettings));
        }
        setSyncStatusText('Đã đồng bộ cấu hình học phí...');
        setSyncSteps((prev) => (prev.payment ? prev : { ...prev, payment: true }));
      },
      (err) => {
        console.error('Error watching payment settings:', err);
        setSyncSteps((prev) => (prev.payment ? prev : { ...prev, payment: true }));
      }
    );

    let generation = 0;
    const received = new Map<string, ClassSession>();
    let classesCacheTimer: ReturnType<typeof setTimeout> | null = null;
    const classesQuery = query(
      collection(db, `users/${tutorId}/classes`),
      where('studentId', '==', studentId)
    );
    const unsubClasses = onSnapshot(
      classesQuery,
      async (snap) => {
        const sequence = ++generation;
        setSyncStatusText('Đang đồng bộ lịch học & giải mã bài tập...');
        let classesData = snap.docs.map((d) => {
          const data = d.data() as ClassSession;
          return { ...data, id: d.id };
        });
        classesData.sort(compareClassesDescending);
        // Only fetch nested media for changed documents. Do not refetch the whole history on each draft.
        const changed = new Set(snap.docChanges().map(c => c.doc.id));
        for (const id of changed) received.delete(id);
        const pending = classesData.filter(c => changed.has(c.id) || !received.has(c.id));
        await resolveChunkedQuizzes(pending, tutorId, db, getDocs, collection);
        await Promise.all(pending.map(async cls => {
          try { await hydrateRecordings(db,tutorId,cls); }
          catch { (cls as any).__recordingUnavailable = true; }
        }));
        if (sequence !== generation) return;
        const prev = new Map(received);
        received.clear();
        classesData = classesData.map(cls => {
          const full = changed.has(cls.id) ? cls : prev.get(cls.id) ?? cls;
          received.set(cls.id,full);
          return full;
        });
        setClasses(classesData);
        if (classesCacheTimer) clearTimeout(classesCacheTimer);
        const cacheSnapshot = classesData;
        classesCacheTimer = setTimeout(() => {
          const classesCacheKey = `tutorflow_cache_classes_${studentId}`;
          pruneCacheKeysByPrefix('tutorflow_cache_classes_', classesCacheKey, 1);
          safeSetCacheItem(
            classesCacheKey,
            JSON.stringify(cacheSnapshot.map(toLightweightClassSummary))
          );
        }, 120);
        setSyncStatusText('Đã đồng bộ 100% lịch học & bài tập!');
        setSyncSteps((prev) => (prev.classes ? prev : { ...prev, classes: true }));
      },
      (err) => {
        console.error('Error watching classes:', err);
        setSyncSteps((prev) => (prev.classes ? prev : { ...prev, classes: true }));
      }
    );

    const pendingQuery = query(
      collection(db, `users/${tutorId}/notifications`),
      where('studentId', '==', studentId),
      where('status', '==', 'pending')
    );
    const unsubPending = onSnapshot(
      pendingQuery,
      (snap) => {
        if (!snap.empty) {
          const matched = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as any) }))
            .find((n) => !n.type || n.type === 'payment');
          setPendingNotification(matched || null);
        } else {
          setPendingNotification(null);
        }
      },
      (err) => console.error('Error watching pending notification:', err)
    );

    const unsubStudentNotifications = onSnapshot(
      collection(db, `users/${tutorId}/students/${studentId}/notifications`),
      () => {
        setSyncSteps((prev) => (prev.notifications ? prev : { ...prev, notifications: true }));
      },
      (err) => {
        console.error('Error watching student notifications in portal:', err);
        setSyncSteps((prev) => (prev.notifications ? prev : { ...prev, notifications: true }));
      }
    );

    return () => {
      if (classesCacheTimer) clearTimeout(classesCacheTimer);
      unsubStudent();
      unsubPayment();
      generation++;
      unsubClasses();
      unsubPending();
      unsubStudentNotifications();
    };
  }, [tutorId, studentId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSyncSteps({
        student: true,
        payment: true,
        classes: true,
        booking: true,
        notifications: true,
      });
      setTimeout(() => setLoading(false), 250);
    }, 10000);
    return () => clearTimeout(timer);
  }, []);

  const portalSyncProgress = useMemo(() => {
    let p = 10;
    if (syncSteps.student) p += 25;
    if (syncSteps.booking) p += 15;
    if (syncSteps.payment) p += 15;
    if (syncSteps.notifications) p += 10;
    if (syncSteps.classes) p += 25;
    return Math.min(100, p);
  }, [syncSteps]);

  const handlePortalSplashComplete = useCallback(() => {
    setTimeout(() => setLoading(false), 260);
  }, []);

  return {
    student,
    setStudent,
    classes,
    setClasses,
    paymentSettings,
    qrNonce,
    setQrNonce,
    isQrExpired,
    setIsQrExpired,
    isQrRefreshing,
    setIsQrRefreshing,
    qrSecondsRef,
    pendingNotification,
    setPendingNotification,
    bookingConfig,
    currentBookingTime,
    tutorSlots,
    syncStatusText,
    loading,
    error,
    currentPage,
    setCurrentPage,
    activePortalTab,
    setActivePortalTab,
    isThemeSettingsOpen,
    setIsThemeSettingsOpen,
    themeSettings,
    setThemeSettings,
    isNationalDayActive,
    isChristmasActive,
    deferredPrompt,
    setDeferredPrompt,
    showInstallGuide,
    setShowInstallGuide,
    installActiveTab,
    setInstallActiveTab,
    isStandalonePwa,
    setIsStandalonePwa,
    selectedHomeworkId,
    setSelectedHomeworkId,
    activeHomeworkFormType,
    setActiveHomeworkFormType,
    studentFullName,
    portalSyncProgress,
    handlePortalSplashComplete,
  };
}
