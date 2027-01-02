import { useReservations } from './useReservations';
import { mergeSlots } from '../services/booking/privateBookings';
import { usePortalTheme } from './usePortalTheme';
import { studentTheme } from '../utils/portalTheme';
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  doc,
  onSnapshot,
} from 'firebase/firestore';
import { db } from '../firebase';
import { Student } from '../types';
import { soundEffects } from '../utils/soundEffects';
import { christmasMusic } from '../utils/christmasMusic';
import {
  subscribeBookingSystemConfig,
  subscribeTimeSlotsByDateRange,
} from '../services/bookingService';
import { getWeekInfoFromDate, getNextWeekInfo, parseYYYYMMDD, toHoChiMinhTime } from '../utils/bookingScheduleUtils';
import { BookingSystemConfig, DEFAULT_BOOKING_SYSTEM_CONFIG, TimeSlot } from '../types/booking';
import { syncStudentPortalPwaState } from '../utils/studentPortalPwa';
import { watchPortalClasses, type PortalPage } from '../services/portalClassPages';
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

export const STUDENT_CLASSES_PER_PAGE = 5;

export function useStudentPortalSync(tutorId: string, studentId: string) {
  const [student, setStudent] = useState<Student | null>(() => {
    try {
      const cached = localStorage.getItem(`tutorflow_cache_student_${studentId}`);
      if (cached) return JSON.parse(cached);
    } catch {}
    return null;
  });

  const [page, setPage] = useState<PortalPage | null>(null);
  const pager = useRef<ReturnType<typeof watchPortalClasses> | null>(null);
  const loadMore = useCallback(() => pager.current?.more(), []);

  const [bookingConfig, setBookingConfig] = useState<BookingSystemConfig>(
    DEFAULT_BOOKING_SYSTEM_CONFIG
  );
  const [currentBookingTime, setCurrentBookingTime] = useState<Date>(new Date());
  const [publicSlots, setTutorSlots] = useState<TimeSlot[]>([]);
  const privateSlots = useReservations(tutorId, studentId);
  const tutorSlots = useMemo(() => mergeSlots(publicSlots, privateSlots), [publicSlots, privateSlots]);
  const [syncSteps, setSyncSteps] = useState({
    student: false,
    classes: false,
    booking: false,
  });
  const [syncStatusText, setSyncStatusText] = useState<string>('Đang kết nối Cổng Học Viên...');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const initialPortalTab = useMemo(() => parsePortalTabFromUrl(), []);
  const [activePortalTab, setActivePortalTabState] = useState<PortalTabType>(initialPortalTab);

  const [isThemeSettingsOpen, setIsThemeSettingsOpen] = useState(false);
  const [personalTheme, setThemeSettings] = useState<ThemeSettings>(() => {
    const initialTheme: ThemeSettings = {
      isNationalDayEnabled: false,
      subStyle: 'classic-red',
      activeThemeId: 'tet',
      showTetBanner: true,
      enableFireworks: false,
    };
    try {
      const saved = localStorage.getItem('tutorflow_student_theme_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          // Migrate the previous forced default once. An explicit switch back stays saved.
          const previousDefault = parsed.activeThemeId === 'default' && parsed.showTetBanner === undefined;
          return { ...initialTheme, ...parsed, ...(previousDefault ? { activeThemeId: 'tet' } : {}) };
        }
      }
    } catch {}
    return initialTheme;
  });

  const [selectedHomeworkId, setSelectedHomeworkId] = useState<string | null>(null);
  const [activeHomeworkFormType, setActiveHomeworkFormType] = useState<'file' | 'quiz' | null>(
    null
  );

  useEffect(() => {
    // Align the home schedule with the 19:30 / 20:00 gate boundaries.
    let timer: ReturnType<typeof setTimeout>;
    const updateTime = () => {
      clearTimeout(timer);
      if (document.hidden) return;
      const now = new Date();
      setCurrentBookingTime(now);
      timer = setTimeout(updateTime, 60_000 - (now.getTime() % 60_000));
    };
    updateTime();
    document.addEventListener('visibilitychange', updateTime);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', updateTime);
    };
  }, []);

  const weekStart = useMemo(
    () => getWeekInfoFromDate(toHoChiMinhTime(currentBookingTime)).startDateStr,
    [currentBookingTime]
  );
  useEffect(() => {
    if (!tutorId) return;
    let cancelled = false;
    const followingWeek = getNextWeekInfo(getWeekInfoFromDate(parseYYYYMMDD(weekStart)));
    const unsubCfg = subscribeBookingSystemConfig(tutorId, (cfg) => {
      if (!cancelled) setBookingConfig(cfg);
    });
    const unsubSlots = subscribeTimeSlotsByDateRange(
      tutorId,
      weekStart,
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
  }, [tutorId, weekStart]);

  const { appearance } = usePortalTheme(student?.role === 'client' ? undefined : tutorId);
  const themeSettings = useMemo(() => studentTheme(personalTheme, appearance), [personalTheme, appearance]);

  useEffect(() => {
    persistThemeSettings('tutorflow_student_theme_settings', personalTheme);
  }, [personalTheme]);

  const isNationalDayActive = themeSettings.activeThemeId === 'national-day' && themeSettings.isNationalDayEnabled;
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
    if (typeof window === 'undefined' || !student || student.role === 'client') return;
    const currentTab = parsePortalTabFromUrl();
    const basePath = getPortalBasePath();
    const targetPath = currentTab === 'home' ? basePath : `${basePath}/${currentTab}`;
    const params = new URLSearchParams(window.location.search);
    params.delete('tab');
    const search = params.toString();
    window.history.replaceState({ portalTab: currentTab }, '', targetPath + (search ? '?' + search : '') + window.location.hash);
    const studentSuffix = student?.name ? ` - ${student.name}` : '';
    document.title = (STUDENT_PORTAL_TAB_TITLES[currentTab] || 'Cổng Học Viên') + studentSuffix;

    const handlePopState = () => {
      const targetTab = parsePortalTabFromUrl();
      setActivePortalTabState(targetTab);
      const sSuffix = student?.name ? ` - ${student.name}` : '';
      document.title = (STUDENT_PORTAL_TAB_TITLES[targetTab] || 'Cổng Học Viên') + sSuffix;
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [getPortalBasePath, student?.name, student?.role]);

  useEffect(() => {
    if (student?.role === 'client') return;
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
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedHomeworkId, activeHomeworkFormType, setActivePortalTab, student?.role]);

  useEffect(() => {
    if (activePortalTab !== 'homework' || !selectedHomeworkId) setCurrentPage(1);
  }, [studentId, activePortalTab]);

  useEffect(() => {
    if (!tutorId || !studentId) return;

    setLoading(true);
    setSyncSteps(prev => ({ ...prev, student: false, classes: false }));
    setSyncStatusText('Đang đồng bộ hồ sơ & dữ liệu học tập...');

    const unsubStudent = onSnapshot(
      doc(db, `users/${tutorId}/students`, studentId),
      (snap) => {
        if (!snap.exists()) {
          setError('Không tìm thấy thông tin học viên. Liên kết có thể không hợp lệ.');
          setLoading(false);
          return;
        }
        const data = {...snap.data(), id: snap.id} as Student;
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

    setPage(null);
    const listener = watchPortalClasses(db, tutorId, studentId, next => {
      setPage(next);
      setSyncStatusText('Đã đồng bộ lịch học.');
      setSyncSteps(prev => prev.classes ? prev : {...prev, classes: true});
    }, () => {
      setError('Chưa đồng bộ được lịch học. Vui lòng kiểm tra kết nối và thử lại.');
      setLoading(false);
    });
    pager.current = listener;

    return () => {
      listener.stop();
      pager.current = null;
      unsubStudent();
    };
  }, [tutorId, studentId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSyncSteps({
        student: true,
        classes: true,
        booking: true,
      });
      setTimeout(() => setLoading(false), 250);
    }, 10000);
    return () => clearTimeout(timer);
  }, []);

  const portalSyncProgress = useMemo(() => {
    let p = 10;
    if (syncSteps.student) p += 30;
    if (syncSteps.booking) p += 25;
    if (syncSteps.classes) p += 35;
    return Math.min(100, p);
  }, [syncSteps]);

  const handlePortalSplashComplete = useCallback(() => {
    setTimeout(() => setLoading(false), 260);
  }, []);

  return {
    student,
    setStudent,
    classes: page?.classes ?? [],
    hasMore: Boolean(page?.hasMore),
    loadingMore: Boolean(page?.loadingMore),
    loadMore,
    bookingConfig,
    currentBookingTime,
    tutorSlots,
    syncStatusText,
    loading,
    error: error || (!loading && !page ? 'Đang chờ dữ liệu buổi học từ máy chủ. Hãy kiểm tra mạng và thử lại.' : ''),
    currentPage,
    setCurrentPage,
    activePortalTab,
    setActivePortalTab,
    isThemeSettingsOpen,
    setIsThemeSettingsOpen,
    themeSettings,
    followsTutorTheme: Boolean(appearance),
    setThemeSettings,
    isNationalDayActive,
    isChristmasActive,
    selectedHomeworkId,
    setSelectedHomeworkId,
    activeHomeworkFormType,
    setActiveHomeworkFormType,
    studentFullName,
    portalSyncProgress,
    handlePortalSplashComplete,
  };
}
