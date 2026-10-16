import { resolveChunkedQuizzes } from './lib/utils';
import { NotificationMenu } from "./components/layout/NotificationMenu";
import { UserMenu } from "./components/layout/UserMenu";
import Onboarding from "./components/Onboarding";
import { TabButton, MobileTabButton } from "./components/ui/TabButton";
import { DongSign } from "./components/ui/DongSign";
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Student, StudentGroup, ClassSession, Transaction, Goal, FinanceHistoryRecord, SalarySlip, parseDateSafe, compareClassesDescending } from './types';
import { Users, BookOpen, LayoutDashboard, LogOut, Wallet, History, Banknote, ChevronDown, X, Image as ImageIcon, Play, Pause, FileText, Bell, BellOff, Check, Lock, Smartphone, Plus, ArrowUpFromLine, MoreVertical, Download, Sparkles, Volume2, VolumeX, CalendarCheck } from 'lucide-react';
import { soundEffects } from './utils/soundEffects';
import { auth, db, setCachedAccessToken } from './firebase';
import { onAuthStateChanged, signOut, User, updatePassword, updateProfile } from 'firebase/auth';
import { collection, getDocs, doc, setDoc, deleteDoc, writeBatch, deleteField, getDoc, onSnapshot, query, orderBy, addDoc, getDocsFromCache, getDocFromCache } from 'firebase/firestore';
import { Toaster, toast } from 'sonner';
import { WaterDropletToastContainer, triggerSuccessToast } from './components/ui/WaterDropletToast';
import { motion, AnimatePresence } from 'motion/react';
import { useSystemNotifications } from './hooks/useSystemNotifications';

// Eagerly loaded components for better performance
import Dashboard from './components/Dashboard';

// Lazy loaded components to reduce initial bundle size
const StudentManagement = React.lazy(() => import('./components/StudentManagement'));
const ClassTracker = React.lazy(() => import('./components/ClassTracker'));
const HomeworkManagement = React.lazy(() => import('./components/HomeworkManagement'));
const BookingManager = React.lazy(() => import('./components/dashboard/BookingManager'));
const FinancialTracking = React.lazy(() => import('./components/FinancialTracking'));
const SalaryTracker = React.lazy(() => import('./components/SalaryTracker'));
const PersonalFinance = React.lazy(() => import('./components/PersonalFinance'));

import Login from './components/Login';
const LandingPage = React.lazy(() => import('./components/LandingPage'));

import { Button } from './components/ui/Button';
import { Input } from './components/ui/Input';
import { Modal } from './components/ui/Modal';
import type { ThemeSettings } from './components/ThemeSettingsModal';

const FinanceHistory = React.lazy(() => import('./components/FinanceHistory'));
const NotificationSettingsModal = React.lazy(() => import('./components/NotificationSettingsModal'));
const SoundSettingsModal = React.lazy(() => import('./components/SoundSettingsModal').then(m => ({ default: m.SoundSettingsModal })));
const ThemeSettingsModal = React.lazy(() => import('./components/ThemeSettingsModal').then(m => ({ default: m.ThemeSettingsModal })));
const AppUpdateModal = React.lazy(() => import('./components/AppUpdateModal').then(m => ({ default: m.AppUpdateModal })));
const PwaWidgetGuideModal = React.lazy(() => import('./components/PwaWidgetGuideModal').then(m => ({ default: m.PwaWidgetGuideModal })));
const ExportDataModal = React.lazy(() => import('./components/ExportDataModal').then(m => ({ default: m.ExportDataModal })));
const Fireworks = React.lazy(() => import('./components/dashboard/Fireworks'));
const Snowfall = React.lazy(() => import('./components/dashboard/Snowfall'));
const ChristmasAtmosphere = React.lazy(() => import('./components/dashboard/ChristmasAtmosphere'));
const ChristmasMusicFloatingWidget = React.lazy(() => import('./components/dashboard/ChristmasMusicFloatingWidget'));
import { christmasMusic } from './utils/christmasMusic';
import { SharpStar } from './components/dashboard/NationalDayThemeBanner';


const createStudentNotification = async (tutorId: string, studentId: string, title: string, message: string, type: 'payment' | 'homework' | 'grade', classId?: string) => {
  try {
    const notificationsRef = collection(db, `users/${tutorId}/students/${studentId}/notifications`);
    await addDoc(notificationsRef, {
      title,
      message,
      type,
      timestamp: new Date().toISOString(),
      read: false,
      ...(classId ? { classId } : {})
    });
  } catch (err) {
    console.error("Error creating student notification:", err);
  }
};


export const TAB_ROUTES: Record<string, string> = {
  dashboard: '/',
  students: '/students',
  classes: '/classes',
  homework: '/homework',
  booking: '/booking',
  finances: '/finances',
  salary: '/salary',
  personal_finance: '/personal-finance',
};

export const ROUTE_TO_TAB: Record<string, string> = {
  '/': 'dashboard',
  '/dashboard': 'dashboard',
  '/students': 'students',
  '/classes': 'classes',
  '/classes-services': 'classes',
  '/homework': 'homework',
  '/booking': 'booking',
  '/bookings': 'booking',
  '/finances': 'finances',
  '/finance': 'finances',
  '/salary': 'salary',
  '/personal-finance': 'personal_finance',
  '/personal_finance': 'personal_finance',
  '/income-expense': 'personal_finance',
};

export const TAB_TITLES: Record<string, string> = {
  dashboard: 'TutorFlow - Modern Tutoring Management',
  students: 'Học viên | TutorFlow',
  classes: 'Lớp học & Dịch vụ | TutorFlow',
  homework: 'Bài tập về nhà | TutorFlow',
  booking: 'Lịch đặt hẹn | TutorFlow',
  finances: 'Quản lý tài chính | TutorFlow',
  salary: 'Bảng lương | TutorFlow',
  personal_finance: 'Thu chi cá nhân | TutorFlow',
};

export const getTabFromPathname = (pathname: string): string => {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  return ROUTE_TO_TAB[cleanPath] || 'dashboard';
};

const tabOrder = ['dashboard', 'students', 'classes', 'homework', 'booking', 'finances', 'salary', 'personal_finance'];

// Bộ đệm cực nhanh (Fast Local Cache) giúp tải layout và dữ liệu tức thì (< 16ms), không bị kẹt màn hình trắng / skeleton
export const FAST_CACHE_KEYS = {
  students: (uid: string) => `tf_cache_${uid}_students`,
  classes: (uid: string) => `tf_cache_${uid}_classes`,
  groups: (uid: string) => `tf_cache_${uid}_groups`,
  transactions: (uid: string) => `tf_cache_${uid}_transactions`,
  financeHistory: (uid: string) => `tf_cache_${uid}_history`,
  goals: (uid: string) => `tf_cache_${uid}_goals`,
  salarySlips: (uid: string) => `tf_cache_${uid}_salary`,
  settings: (uid: string) => `tf_cache_${uid}_settings`,
  profile: (uid: string) => `tf_cache_${uid}_profile`,
  lastUid: 'tf_last_uid',
};

export function readFastCache<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeFastCache(key: string, data: any) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    // Tránh lỗi QuotaExceeded trên trình duyệt lưu lượng thấp
  }
}

const getInitialLastUid = () => {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(FAST_CACHE_KEYS.lastUid) || '';
};

export default function App() {
  const [soundEnabled, setSoundEnabled] = useState(soundEffects.isEnabled());
  const [isSoundSettingsOpen, setIsSoundSettingsOpen] = useState(false);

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
  // Nếu đã có cache từ phiên trước, không hiển thị splash chặn tương tác
  const [showSplash, setShowSplash] = useState(!initialHasCache);
  const [fontLoaded, setFontLoaded] = useState(false);

  const [minTimeElapsed, setMinTimeElapsed] = useState(false);

  const minTimerRef = useRef<any>(null);
  const maxTimerRef = useRef<any>(null);

  useEffect(() => {
    // Detect iOS WKWebView (App wrapper) to fix black border overscroll
    const isWebView = /(iPhone|iPod|iPad).*AppleWebKit(?!.*Safari)/i.test(navigator.userAgent);
    if (isWebView) {
      document.documentElement.classList.add('is-webview');
    }
  }, []);

  useEffect(() => {
    let timer: any = null;
    if (document.fonts && document.fonts.ready) {
      // Đặt timeout 200ms tối đa để tránh font từ Google Fonts làm treo giao diện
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
    // Tối ưu hóa: Thời gian tối thiểu splash cực nhanh 100ms
    minTimerRef.current = setTimeout(() => {
      setMinTimeElapsed(true);
    }, 100);

    // Thời gian tối đa giải phóng splash (500ms thay vì 1200ms)
    maxTimerRef.current = setTimeout(() => {
      setShowSplash(false);
    }, 500);

    return () => {
      if (minTimerRef.current) clearTimeout(minTimerRef.current);
      if (maxTimerRef.current) clearTimeout(maxTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (fontLoaded && !loadingAuth && minTimeElapsed) {
      setShowSplash(false);
    }
  }, [fontLoaded, loadingAuth, minTimeElapsed]);
  
  const [students, setStudents] = useState<Student[]>(() => initialUid ? readFastCache<Student[]>(FAST_CACHE_KEYS.students(initialUid), []) : []);
  const [classes, setClasses] = useState<ClassSession[]>(() => initialUid ? readFastCache<ClassSession[]>(FAST_CACHE_KEYS.classes(initialUid), []) : []);
  const [groups, setGroups] = useState<StudentGroup[]>(() => initialUid ? readFastCache<StudentGroup[]>(FAST_CACHE_KEYS.groups(initialUid), []) : []);
  const [transactions, setTransactions] = useState<Transaction[]>(() => initialUid ? readFastCache<Transaction[]>(FAST_CACHE_KEYS.transactions(initialUid), []) : []);
  const [financeHistory, setFinanceHistory] = useState<FinanceHistoryRecord[]>(() => initialUid ? readFastCache<FinanceHistoryRecord[]>(FAST_CACHE_KEYS.financeHistory(initialUid), []) : []);
  const [goals, setGoals] = useState<Goal[]>(() => initialUid ? readFastCache<Goal[]>(FAST_CACHE_KEYS.goals(initialUid), []) : []);
  const [salarySlips, setSalarySlips] = useState<SalarySlip[]>(() => initialUid ? readFastCache<SalarySlip[]>(FAST_CACHE_KEYS.salarySlips(initialUid), []) : []);
  const [initialBalance, setInitialBalance] = useState<{ cash: number; banking: number }>(() => initialUid ? readFastCache(FAST_CACHE_KEYS.settings(initialUid), { cash: 0, banking: 0 }) : { cash: 0, banking: 0 });
  const [notifications, setNotifications] = useState<any[]>([]);
  const notificationsRef = useRef<any[]>([]);

  // PWA & Home screen pinning states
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

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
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
  
  const initialTab = useMemo(() => {
    if (typeof window === 'undefined') return 'dashboard';
    return getTabFromPathname(window.location.pathname);
  }, []);

  const [activeTab, setActiveTabState] = useState(initialTab);
  const [visitedTabs, setVisitedTabs] = useState<Set<string>>(() => new Set([initialTab]));
  const [direction, setDirection] = useState(1); // 1 = forward, -1 = backward

  const setActiveTab = useCallback((newTab: string | ((prev: string) => string), pushHistory = true) => {
    soundEffects.playTab();
    setActiveTabState((prevActive) => {
      const resolvedTab = typeof newTab === 'function' ? newTab(prevActive) : newTab;
      if (resolvedTab === prevActive) return prevActive;

      const prevIdx = tabOrder.indexOf(prevActive);
      const newIdx = tabOrder.indexOf(resolvedTab);
      
      if (prevIdx !== -1 && newIdx !== -1) {
        setDirection(newIdx >= prevIdx ? 1 : -1);
      }
      
      setVisitedTabs(prev => {
        if (prev.has(resolvedTab)) return prev;
        const newSet = new Set(prev);
        newSet.add(resolvedTab);
        return newSet;
      });

      // Synchronize URL with HTML5 History API
      if (pushHistory && typeof window !== 'undefined') {
        const targetPath = TAB_ROUTES[resolvedTab] || '/';
        const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
        if (currentPath !== targetPath) {
          window.history.pushState({ tab: resolvedTab }, '', targetPath + window.location.search);
        }
        if (TAB_TITLES[resolvedTab]) {
          document.title = TAB_TITLES[resolvedTab];
        }
      }
      
      return resolvedTab;
    });
  }, []);

  // Listen to popstate event (browser Back / Forward buttons) and sync initial URL
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Set initial title and replace state
    const currentTab = getTabFromPathname(window.location.pathname);
    const targetPath = TAB_ROUTES[currentTab] || '/';
    window.history.replaceState({ tab: currentTab }, '', targetPath + window.location.search);
    if (TAB_TITLES[currentTab]) {
      document.title = TAB_TITLES[currentTab];
    }

    const handlePopState = (e: PopStateEvent) => {
      const targetTab = e.state?.tab || getTabFromPathname(window.location.pathname);
      
      setActiveTabState((prevActive) => {
        if (prevActive === targetTab) return prevActive;

        const prevIdx = tabOrder.indexOf(prevActive);
        const newIdx = tabOrder.indexOf(targetTab);
        if (prevIdx !== -1 && newIdx !== -1) {
          setDirection(newIdx >= prevIdx ? 1 : -1);
        }

        setVisitedTabs(prev => {
          if (prev.has(targetTab)) return prev;
          const newSet = new Set(prev);
          newSet.add(targetTab);
          return newSet;
        });

        if (TAB_TITLES[targetTab]) {
          document.title = TAB_TITLES[targetTab];
        }

        return targetTab;
      });
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const [hoveredTabId, setHoveredTabId] = useState<string | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  // Keyboard navigation for active tabs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) {
        return;
      }

      const activeEl = document.activeElement;
      if (activeEl) {
        const tagName = activeEl.tagName.toLowerCase();
        const isEditable = activeEl.getAttribute('contenteditable') === 'true' || 
                           activeEl.closest('[contenteditable="true"]') !== null;
        if (tagName === 'input' || tagName === 'textarea' || isEditable) {
          return;
        }
      }

      const keyNum = parseInt(e.key, 10);
      if (!isNaN(keyNum) && keyNum >= 1 && keyNum <= tabOrder.length) {
        const targetTab = tabOrder[keyNum - 1];
        if (targetTab) {
          e.preventDefault();
          setActiveTab(targetTab);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [setActiveTab]);

  const [isGlobalHistoryOpen, setIsGlobalHistoryOpen] = useState(false);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const [isHomeworkArchiveModalOpen, setIsHomeworkArchiveModalOpen] = useState(false);
  const [isNotificationSettingsOpen, setIsNotificationSettingsOpen] = useState(false);
  const [isAppUpdateModalOpen, setIsAppUpdateModalOpen] = useState(false);
  const [isThemeSettingsOpen, setIsThemeSettingsOpen] = useState(false);
  const [isExportDataModalOpen, setIsExportDataModalOpen] = useState(false);

  // Touch swipe gesture navigation for mobile
  const touchStartRef = useRef<{ x: number; y: number; time: number; valid: boolean }>({ x: 0, y: 0, time: 0, valid: false });

  const handleTouchStart = (e: React.TouchEvent) => {
    // If any modal is active or multi-touch, ignore swipe
    if (
      isGlobalHistoryOpen || 
      isArchiveModalOpen || 
      isHomeworkArchiveModalOpen || 
      isNotificationSettingsOpen || 
      isAppUpdateModalOpen || 
      isThemeSettingsOpen ||
      e.touches.length !== 1
    ) {
      touchStartRef.current.valid = false;
      return;
    }

    const touch = e.touches[0];
    const target = touch.target as HTMLElement | null;

    // Check if target is inside an interactive element, input, button, slider or horizontal scroll container
    let curr = target;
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
      if (curr.scrollWidth > curr.clientWidth + 8 && (getComputedStyle(curr).overflowX === 'auto' || getComputedStyle(curr).overflowX === 'scroll')) {
        touchStartRef.current.valid = false;
        return;
      }
      curr = curr.parentElement;
    }

    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
      valid: true
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current.valid) return;
    touchStartRef.current.valid = false;

    if (e.changedTouches.length === 0) return;
    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    const deltaTime = Date.now() - touchStartRef.current.time;

    // Criteria: |deltaX| > 65px and |deltaX| > |deltaY| * 1.5, within 800ms
    if (deltaTime <= 800 && Math.abs(deltaX) > 65 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
      const currentIndex = tabOrder.indexOf(activeTab);
      if (currentIndex === -1) return;

      if (deltaX < -65) {
        // Swipe Left: Next Tab
        if (currentIndex < tabOrder.length - 1) {
          setActiveTab(tabOrder[currentIndex + 1]);
        }
      } else if (deltaX > 65) {
        // Swipe Right: Previous Tab
        if (currentIndex > 0) {
          setActiveTab(tabOrder[currentIndex - 1]);
        }
      }
    }
  };
  const [themeSettings, setThemeSettings] = useState<ThemeSettings>(() => {
    try {
      const saved = localStorage.getItem('tutorflow_theme_settings');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      isNationalDayEnabled: true,
      subStyle: 'classic-red',
      activeThemeId: 'national-day'
    };
  });

  // Auto-play Christmas background music if Christmas theme is active and music is enabled
  useEffect(() => {
    if (themeSettings.activeThemeId === 'christmas' && themeSettings.enableChristmasMusic !== false) {
      const track = themeSettings.christmasMusicTrack || 'jingle-bells';
      christmasMusic.setVolume(themeSettings.christmasMusicVolume ?? 0.35);
      // Auto play on web interaction or load
      christmasMusic.play(track, themeSettings.customChristmasMusicData);
    } else {
      christmasMusic.stop();
    }
  }, [
    themeSettings.activeThemeId, 
    themeSettings.enableChristmasMusic, 
    themeSettings.christmasMusicTrack, 
    themeSettings.customChristmasMusicData
  ]);
  const [loadingData, setLoadingData] = useState(!initialHasCache);
  const [isProcessing, setIsProcessing] = useState(false);

  const showLoading = () => setIsProcessing(true);
  const hideLoading = () => setIsProcessing(false);

  useEffect(() => {
    // Dự phòng 6 giây để tránh ứng dụng bị kẹt màn hình tải vô hạn trên mobile webview/webview cũ
    const authTimeout = setTimeout(() => {
      console.warn("Firebase Auth listener timed out. Forcing loadingAuth to false.");
      setLoadingAuth(false);
    }, 6000);

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      clearTimeout(authTimeout);
      setUser(currentUser);
      if (!currentUser) {
        setCachedAccessToken(null);
      } else {
        try {
          localStorage.setItem(FAST_CACHE_KEYS.lastUid, currentUser.uid);
        } catch (e) {}
        if (currentUser.displayName) {
          setDisplayName(prev => prev || currentUser.displayName || '');
          setShowOnboarding(false);
        }
        const cachedProf = readFastCache<{ displayName?: string }>(FAST_CACHE_KEYS.profile(currentUser.uid), {});
        if (cachedProf.displayName) {
          setDisplayName(prev => prev || cachedProf.displayName || '');
          setShowOnboarding(false);
        }
        if (localStorage.getItem(`tutorflow_onboarded_${currentUser.uid}`) === 'true') {
          setShowOnboarding(false);
        }
      }
      setLoadingAuth(false);
    }, (error) => {
      clearTimeout(authTimeout);
      console.error("Auth state change error:", error);
      setLoadingAuth(false);
    });
    return () => {
      clearTimeout(authTimeout);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (user) {
      // Nếu bộ nhớ hiện tại chưa có dữ liệu của user này, hydrate tức thì từ fast cache
      const cachedS = readFastCache<Student[]>(FAST_CACHE_KEYS.students(user.uid), []);
      const cachedC = readFastCache<ClassSession[]>(FAST_CACHE_KEYS.classes(user.uid), []);
      if (cachedS.length > 0 || cachedC.length > 0) {
        setStudents(cachedS);
        setClasses(cachedC);
        setGroups(readFastCache<StudentGroup[]>(FAST_CACHE_KEYS.groups(user.uid), []));
        setTransactions(readFastCache<Transaction[]>(FAST_CACHE_KEYS.transactions(user.uid), []));
        setFinanceHistory(readFastCache<FinanceHistoryRecord[]>(FAST_CACHE_KEYS.financeHistory(user.uid), []));
        setGoals(readFastCache<Goal[]>(FAST_CACHE_KEYS.goals(user.uid), []));
        setSalarySlips(readFastCache<SalarySlip[]>(FAST_CACHE_KEYS.salarySlips(user.uid), []));
        setInitialBalance(readFastCache(FAST_CACHE_KEYS.settings(user.uid), { cash: 0, banking: 0 }));
        const p = readFastCache<{ displayName?: string }>(FAST_CACHE_KEYS.profile(user.uid), {});
        if (p.displayName) setDisplayName(p.displayName);
        setShowOnboarding(false);
        try { localStorage.setItem(`tutorflow_onboarded_${user.uid}`, 'true'); } catch (e) {}
        setLoadingData(false);
        setShowSplash(false);
      }
      fetchData(user.uid);
    } else {
      setStudents([]);
      setClasses([]);
      setGroups([]);
    }
  }, [user]);

  // Real-time notifications listener
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    const q = query(
      collection(db, `users/${user.uid}/notifications`),
      orderBy('timestamp', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      notificationsRef.current = data;
      setNotifications(data);
    }, (error) => {
      console.error("Error watching notifications:", error);
    });
    return () => unsubscribe();
  }, [user]);

  // Đồng bộ thời gian thực cho Lớp học & Bài tập (nhận bài tập học viên nộp, đổi trạng thái tức thì không cần F5)
  useEffect(() => {
    if (!user) return;
    const classesCollection = collection(db, `users/${user.uid}/classes`);
    const unsubClasses = onSnapshot(classesCollection, async (snapshot) => {
      try {
        let incomingClasses = snapshot.docs.map(doc => {
          const d = doc.data() as ClassSession;
          return { ...d, id: d.id || doc.id };
        });
        
        if (incomingClasses.length > 0) {
          incomingClasses.sort(compareClassesDescending);
          incomingClasses = await resolveChunkedQuizzes(incomingClasses, user.uid, db, getDocs, collection);
        }

        setClasses(prev => {
          if (snapshot.empty && prev.length > 0) return prev;
          // Giữ lại nội dung quiz hoặc file phong phú trong RAM nếu bản tin snapshot có chunk stub
          const merged = incomingClasses.map(inc => {
            const existing = prev.find(p => p.id === inc.id);
            if (existing && existing.homeworkQuiz && existing.homeworkQuiz.length > 1 && inc.homeworkQuiz?.length === 1 && inc.homeworkQuiz[0]?.id === 'chunked_quiz') {
              return { ...inc, homeworkQuiz: existing.homeworkQuiz };
            }
            if (existing && existing.homeworkFile && existing.homeworkFile.data && existing.homeworkFile.data !== 'chunked' && inc.homeworkFile?.data === 'chunked') {
              return { ...inc, homeworkFile: existing.homeworkFile };
            }
            return inc;
          });
          const sanitized = merged.map(c => {
            if (c.homeworkFile?.data && c.homeworkFile.data.length > 50000) {
              return { ...c, homeworkFile: { ...c.homeworkFile, data: '' } };
            }
            return c;
          });
          if (sanitized.length > 0) {
            writeFastCache(FAST_CACHE_KEYS.classes(user.uid), sanitized);
          }
          return merged;
        });
      } catch (snapshotErr) {
        console.warn("Real-time classes processing error:", snapshotErr);
      }
    }, (err) => {
      console.warn("Real-time classes snapshot warning:", err);
    });

    // Đồng bộ thời gian thực cho Học viên & Nhóm học viên
    const studentsCollection = collection(db, `users/${user.uid}/students`);
    const unsubStudents = onSnapshot(studentsCollection, (snapshot) => {
      if (snapshot.empty) return;
      const incomingStudents = snapshot.docs.map(doc => doc.data() as Student);
      setStudents(prev => {
        if (incomingStudents.length === 0 && prev.length > 0) return prev;
        writeFastCache(FAST_CACHE_KEYS.students(user.uid), incomingStudents);
        return incomingStudents;
      });
    }, (err) => {
      console.warn("Real-time students snapshot warning:", err);
    });

    const groupsCollection = collection(db, `users/${user.uid}/groups`);
    const unsubGroups = onSnapshot(groupsCollection, (snapshot) => {
      if (snapshot.empty) return;
      const incomingGroups = snapshot.docs.map(doc => doc.data() as StudentGroup);
      setGroups(prev => {
        if (incomingGroups.length === 0 && prev.length > 0) return prev;
        writeFastCache(FAST_CACHE_KEYS.groups(user.uid), incomingGroups);
        return incomingGroups;
      });
    }, (err) => {
      console.warn("Real-time groups snapshot warning:", err);
    });

    return () => {
      unsubClasses();
      unsubStudents();
      unsubGroups();
    };
  }, [user]);

  const sendImmediateExpenseReminder = async () => {
    if (!user) return;
    try {
      const timestampStr = new Date().toISOString();
      const uniqueId = `expense_remind_immediate_${Date.now()}`;
      await setDoc(doc(db, `users/${user.uid}/notifications`, uniqueId), {
        type: 'expense_reminder',
        studentName: 'Hệ thống',
        message: 'Đã đến giờ cập nhật chi tiêu của bạn! Nhấn vào đây để mở trang Quản lý chi tiêu.',
        timestamp: timestampStr,
        read: false,
        route: 'personal_finance'
      });
    } catch (err) {
      console.error("Error sending immediate expense reminder:", err);
    }
  };

  // Load & listen to notification settings configuration
  const [notificationConfig, setNotificationConfig] = useState<{
    expenseNotificationEnabled: boolean;
    selectedDays: number[];
    selectedHours: number[];
  } | null>(null);

  useEffect(() => {
    if (!user) {
      setNotificationConfig(null);
      return;
    }
    const docRef = doc(db, 'users', user.uid, 'settings', 'notification_config');
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setNotificationConfig({
          expenseNotificationEnabled: data.expenseNotificationEnabled ?? true,
          selectedDays: data.selectedDays || [1, 2, 3, 4, 5, 6, 0],
          selectedHours: data.selectedHours || [10, 15, 20],
        });
      } else {
        // Default configuration if none exists
        setNotificationConfig({
          expenseNotificationEnabled: true,
          selectedDays: [1, 2, 3, 4, 5, 6, 0],
          selectedHours: [10, 15, 20],
        });
      }
    }, (error) => {
      console.error("Error loading notification config:", error);
    });
    return () => unsubscribe();
  }, [user]);

  // Background check for triggering scheduled reminders
  useEffect(() => {
    if (!user || !notificationConfig || !notificationConfig.expenseNotificationEnabled) return;

    const checkAndTriggerNotification = async () => {
      if (document.hidden) return; // Tiết kiệm tài nguyên khi tab đang ẩn
      const now = new Date();
      const currentDay = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
      const currentHour = now.getHours();

      // Check if current day of week is configured
      if (!notificationConfig.selectedDays.includes(currentDay)) return;

      // Check if current hour is configured
      if (!notificationConfig.selectedHours.includes(currentHour)) return;

      // Construct a unique deterministic ID for today's hour reminder
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const date = String(now.getDate()).padStart(2, '0');
      const hourStr = String(currentHour).padStart(2, '0');
      const uniqueId = `expense_remind_${year}_${month}_${date}_${hourStr}`;

      // Kiểm tra nếu đã có thông báo cho mốc giờ này trong danh sách đã tải
      if (notificationsRef.current.some((n: any) => n.id === uniqueId)) {
        return;
      }

      try {
        const notifRef = doc(db, `users/${user.uid}/notifications`, uniqueId);
        await setDoc(notifRef, {
          type: 'expense_reminder',
          studentName: 'Hệ thống',
          message: `Đã đến lúc (${currentHour}h) cập nhật chi tiêu hôm nay của bạn! Nhấn vào đây để cập nhật ngay.`,
          timestamp: now.toISOString(),
          read: false,
          route: 'personal_finance'
        }, { merge: true });
      } catch (error) {
        console.error("Error checking/triggering background notification:", error);
      }
    };

    // Run once immediately on mount/config-load
    checkAndTriggerNotification();

    // Then run every 60 seconds
    const interval = setInterval(checkAndTriggerNotification, 60000);
    return () => clearInterval(interval);
  }, [user, notificationConfig]);

  const toggleSound = () => {
    const nextVal = !soundEnabled;
    soundEffects.setEnabled(nextVal);
    setSoundEnabled(nextVal);
    if (nextVal) {
      soundEffects.playSuccess();
      toast.success('Đã bật hiệu ứng âm thanh 🔊');
    } else {
      soundEffects.playClick();
      toast.info('Đã tắt hiệu ứng âm thanh 🔇');
    }
  };

  const confirmNotificationPayment = async (notification: any) => {
    if (!user) return;
    try {
      setIsProcessing(true);
      // 1. Mark classes as paid and write finance history record
      await markClassesAsPaid(
        notification.studentId, 
        notification.classIds, 
        notification.studentName, 
        notification.amount, 
        notification.classesCount
      );

      // 2. Update notification status to 'approved'
      const notificationRef = doc(db, `users/${user.uid}/notifications`, notification.id);
      await setDoc(notificationRef, { status: 'approved' }, { merge: true });
      
      // 3. Create real-time notification for student
      await createStudentNotification(
        user.uid,
        notification.studentId,
        'Học phí đã được xác nhận ✅',
        `TutorFlow đã xác nhận bạn đóng thành công học phí ${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(notification.amount)} cho ${notification.classesCount} buổi học.`,
        'payment'
      );

      toast.success('Đã xác nhận đóng học phí thành công!');
    } catch (error) {
      console.error("Error confirming notification payment:", error);
      toast.error('Có lỗi xảy ra khi xác nhận thanh toán');
    } finally {
      setIsProcessing(false);
    }
  };

  const deleteNotification = async (notification: any) => {
    if (!user) return;
    try {
      // Set status to 'rejected'
      const notificationRef = doc(db, `users/${user.uid}/notifications`, notification.id);
      await setDoc(notificationRef, { status: 'rejected' }, { merge: true });

      // Create real-time notification for student
      await createStudentNotification(
        user.uid,
        notification.studentId,
        'Yêu cầu học phí bị từ chối ❌',
        `TutorFlow từ chối xác nhận thanh toán số tiền ${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(notification.amount)}. Vui lòng kiểm tra lại nội dung chuyển khoản hoặc liên hệ TutorFlow.`,
        'payment'
      );

      toast.success('Đã từ chối/hủy yêu cầu thanh toán');
    } catch (error) {
      console.error("Error rejecting notification:", error);
      toast.error('Có lỗi xảy ra khi hủy yêu cầu');
    }
  };

  const markNotificationAsRead = async (id: string) => {
    if (!user) return;
    try {
      const ref = doc(db, `users/${user.uid}/notifications`, id);
      await setDoc(ref, { read: true }, { merge: true });
    } catch (e) {
      console.error("Error marking notification read:", e);
    }
  };

  const markAllNotificationsAsRead = async () => {
    if (!user) return;
    try {
      const batch = writeBatch(db);
      notifications.forEach(n => {
        if (!n.read) {
          const ref = doc(db, `users/${user.uid}/notifications`, n.id);
          batch.update(ref, { read: true });
        }
      });
      await batch.commit();
      toast.success('Đã đánh dấu tất cả là đã đọc!');
    } catch (e) {
      console.error("Error marking all read:", e);
    }
  };

  const deleteNotificationDoc = async (id: string) => {
    if (!user) return;
    try {
      const ref = doc(db, `users/${user.uid}/notifications`, id);
      await deleteDoc(ref);
      toast.success('Đã xóa thông báo khỏi danh sách');
    } catch (e) {
      console.error("Error deleting notification doc:", e);
      toast.error('Có lỗi xảy ra khi xóa thông báo');
    }
  };

  const fetchWithTimeout = <T,>(promise: Promise<T>, ms = 12000): Promise<T> => {
    return Promise.race([
      promise,
      new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Network query timeout')), ms))
    ]);
  };

  const safeGetDocs = async (queryRef: any) => {
    try {
      return await fetchWithTimeout(getDocs(queryRef), 12000);
    } catch (err: any) {
      try {
        const cacheSnap = await getDocsFromCache(queryRef);
        if (cacheSnap && !cacheSnap.empty) return cacheSnap;
      } catch (cacheErr) {}
      console.warn("Could not get docs from network or cache, falling back to empty snapshot with error flag:", err?.message);
      return { docs: [], empty: true, size: 0, _isFallbackError: true } as any;
    }
  };

  const safeGetDoc = async (docRef: any) => {
    try {
      return await fetchWithTimeout(getDoc(docRef), 12000);
    } catch (err: any) {
      try {
        const cacheSnap = await getDocFromCache(docRef);
        if (cacheSnap && cacheSnap.exists()) return cacheSnap;
      } catch (cacheErr) {}
      console.warn("Could not get doc from network or cache, falling back to empty doc with error flag:", err?.message);
      return { exists: () => false, data: () => undefined, _isFallbackError: true } as any;
    }
  };

  const fetchData = async (uid: string) => {
    try {
      localStorage.setItem(FAST_CACHE_KEYS.lastUid, uid);
    } catch (e) {}

    // 1. FAST PATH: Instant local cache hydration (< 50ms)
    // Renders data on screen immediately while background network query fetches remote updates
    let hasLoadedFromCache = false;
    try {
      const [cachedStudents, cachedClasses, cachedGroups, cachedTx, cachedHistory, cachedGoals, cachedSalary, cachedSettings, cachedProfile] = await Promise.all([
        getDocsFromCache(collection(db, `users/${uid}/students`)).catch(() => null),
        getDocsFromCache(collection(db, `users/${uid}/classes`)).catch(() => null),
        getDocsFromCache(collection(db, `users/${uid}/groups`)).catch(() => null),
        getDocsFromCache(collection(db, `users/${uid}/transactions`)).catch(() => null),
        getDocsFromCache(collection(db, `users/${uid}/financeHistory`)).catch(() => null),
        getDocsFromCache(collection(db, `users/${uid}/goals`)).catch(() => null),
        getDocsFromCache(collection(db, `users/${uid}/salarySlips`)).catch(() => null),
        getDocFromCache(doc(db, `users/${uid}/settings/finance`)).catch(() => null),
        getDocFromCache(doc(db, `users/${uid}/profile/info`)).catch(() => null)
      ]);

      const localCachedGroups = localStorage.getItem('tutorflow_groups');
      if (localCachedGroups) {
        try {
          const parsedG = JSON.parse(localCachedGroups);
          if (Array.isArray(parsedG) && parsedG.length > 0) setGroups(parsedG);
        } catch (e) {}
      }

      if (cachedStudents && cachedClasses && (!cachedStudents.empty || !cachedClasses.empty || (cachedTx && !cachedTx.empty))) {
        if (cachedProfile && cachedProfile.exists()) {
          setDisplayName(cachedProfile.data().displayName || '');
          setShowOnboarding(false);
        }
        setStudents(cachedStudents.docs.map(d => d.data() as Student));
        setClasses(cachedClasses.docs.map(d => d.data() as ClassSession));
        if (cachedGroups) setGroups(cachedGroups.docs.map(d => d.data() as StudentGroup));
        if (cachedTx) setTransactions(cachedTx.docs.map(d => d.data() as Transaction));
        if (cachedHistory) setFinanceHistory(cachedHistory.docs.map(d => d.data() as FinanceHistoryRecord));
        if (cachedGoals) setGoals(cachedGoals.docs.map(d => d.data() as Goal));
        if (cachedSalary) setSalarySlips(cachedSalary.docs.map(d => d.data() as SalarySlip));
        if (cachedSettings && cachedSettings.exists()) {
          setInitialBalance(cachedSettings.data().initialBalance || { cash: 0, banking: 0 });
        }
        // Cache hydrated! Let user interact with the dashboard immediately without skeleton
        setLoadingData(false);
        hasLoadedFromCache = true;
        setShowSplash(false);
      }
    } catch (cacheErr) {
      console.log('Cache hydration skipped:', cacheErr);
    }

    if (!hasLoadedFromCache && students.length === 0 && classes.length === 0) {
      setLoadingData(true);
    }

    try {
      console.log('Fetching data for user:', uid);
      const [studentsSnap, classesSnap, groupsSnap, transactionsSnap, historySnap, goalsSnap, salarySlipsSnap, settingsSnap, profileSnap] = await Promise.all([
        safeGetDocs(collection(db, `users/${uid}/students`)),
        safeGetDocs(collection(db, `users/${uid}/classes`)),
        safeGetDocs(collection(db, `users/${uid}/groups`)),
        safeGetDocs(collection(db, `users/${uid}/transactions`)),
        safeGetDocs(collection(db, `users/${uid}/financeHistory`)),
        safeGetDocs(collection(db, `users/${uid}/goals`)),
        safeGetDocs(collection(db, `users/${uid}/salarySlips`)),
        safeGetDoc(doc(db, `users/${uid}/settings/finance`)),
        safeGetDoc(doc(db, `users/${uid}/profile/info`))
      ]);
      console.log('Successfully fetched all data snaps');
      
      const studentsData = studentsSnap.docs.map(doc => doc.data() as Student);
      let classesData = classesSnap.docs.map(doc => doc.data() as ClassSession);
      const groupsData = groupsSnap.docs.map(doc => {
        const g = doc.data() as StudentGroup;
        return {
          ...g,
          studentIds: Array.from(new Set((g.studentIds || []).filter(Boolean)))
        };
      });

      const hasExistingData = studentsData.length > 0 || classesData.length > 0 || groupsData.length > 0 || !transactionsSnap.empty || !historySnap.empty || !goalsSnap.empty || !salarySlipsSnap.empty;
      const isLocallyOnboarded = localStorage.getItem(`tutorflow_onboarded_${uid}`) === 'true';
      const hasExistingName = Boolean(displayName || user?.displayName);

      if (profileSnap.exists()) {
        const profileData = profileSnap.data();
        const profileName = profileData?.displayName || '';
        if (profileName) {
          setDisplayName(profileName);
        }
        setShowOnboarding(false);
        try { localStorage.setItem(`tutorflow_onboarded_${uid}`, 'true'); } catch (e) {}
      } else if (hasExistingData || hasExistingName || isLocallyOnboarded) {
        // Tài khoản đã có dữ liệu hoặc đã từng tạo thông tin từ thiết bị khác -> Tuyệt đối KHÔNG hiển thị onboarding
        setShowOnboarding(false);
        const fallbackName = displayName || user?.displayName || 'Giáo viên';
        setDisplayName(fallbackName);
        try {
          localStorage.setItem(`tutorflow_onboarded_${uid}`, 'true');
          writeFastCache(FAST_CACHE_KEYS.profile(uid), { displayName: fallbackName, onboarded: true });
        } catch (e) {}
        // Tự động đồng bộ và lưu hồ sơ lên Firestore để các thiết bị khác luôn tìm thấy profileSnap.exists()
        setDoc(doc(db, `users/${uid}/profile/info`), { displayName: fallbackName, onboarded: true }, { merge: true }).catch(() => {});
      } else {
        // Chỉ người dùng thực sự mới (0 học viên, 0 buổi học, 0 giao dịch và chưa có tên) mới cần qua onboarding
        setShowOnboarding(true);
      }
      
      // Resolve chunked quizzes
      classesData = await resolveChunkedQuizzes(classesData, uid, db, getDocs, collection);

      // Auto-healing: Dọn dẹp bất kỳ buổi học nhóm nào bị ghi nhận trùng lặp cho cùng một học viên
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
          duplicateClassIds.forEach(dupId => {
            cleanupBatch.delete(doc(db, `users/${uid}/classes`, dupId));
          });
          cleanupBatch.commit().then(() => {
            toast.info(`Đã tự động dọn dẹp ${duplicateClassIds.length} buổi học nhóm bị ghi nhận trùng, số tiền học phí đã được chuẩn hóa!`);
          }).catch(err => console.error("Error auto-cleaning duplicate classes:", err));
        } catch (e) {}
      }

      const transactionsData = transactionsSnap.docs.map(doc => doc.data() as Transaction);
      const historyData = historySnap.docs.map(doc => doc.data() as FinanceHistoryRecord);
      const goalsData = goalsSnap.docs.map(doc => doc.data() as Goal);
      const salarySlipsData = salarySlipsSnap.docs.map(doc => doc.data() as SalarySlip);
      const settingsData = settingsSnap.exists() ? settingsSnap.data() : { initialBalance: { cash: 0, banking: 0 } };
      
      // Bảo vệ dữ liệu: Chỉ cập nhật và ghi đè khi truy vấn thành công thực tế, không ghi đè rỗng khi gặp lỗi timeout mạng
      const isStudentsErr = (studentsSnap as any)._isFallbackError;
      const isClassesErr = (classesSnap as any)._isFallbackError;
      const isGroupsErr = (groupsSnap as any)._isFallbackError;
      const isTxErr = (transactionsSnap as any)._isFallbackError;
      const isHistoryErr = (historySnap as any)._isFallbackError;
      const isGoalsErr = (goalsSnap as any)._isFallbackError;
      const isSalaryErr = (salarySlipsSnap as any)._isFallbackError;

      if (studentsData.length > 0 || !isStudentsErr) {
        setStudents(studentsData);
        if (studentsData.length > 0) {
          writeFastCache(FAST_CACHE_KEYS.students(uid), studentsData);
        }
      }

      if (classesData.length > 0 || !isClassesErr) {
        setClasses(classesData);
        if (classesData.length > 0) {
          const sanitizedClasses = classesData.map(c => {
            if (c.homeworkFile?.data && c.homeworkFile.data.length > 50000) {
              return { ...c, homeworkFile: { ...c.homeworkFile, data: '' } };
            }
            return c;
          });
          writeFastCache(FAST_CACHE_KEYS.classes(uid), sanitizedClasses);
        }
      }

      if (groupsData.length > 0 || !isGroupsErr) {
        setGroups(groupsData);
        try {
          localStorage.setItem('tutorflow_groups', JSON.stringify(groupsData));
        } catch (e) {}
        if (groupsData.length > 0) {
          writeFastCache(FAST_CACHE_KEYS.groups(uid), groupsData);
        }
      }

      if (transactionsData.length > 0 || !isTxErr) {
        setTransactions(transactionsData);
        if (transactionsData.length > 0) {
          writeFastCache(FAST_CACHE_KEYS.transactions(uid), transactionsData);
        }
      }

      if (historyData.length > 0 || !isHistoryErr) {
        setFinanceHistory(historyData);
        if (historyData.length > 0) {
          writeFastCache(FAST_CACHE_KEYS.financeHistory(uid), historyData);
        }
      }

      if (goalsData.length > 0 || !isGoalsErr) {
        setGoals(goalsData);
        if (goalsData.length > 0) {
          writeFastCache(FAST_CACHE_KEYS.goals(uid), goalsData);
        }
      }

      if (salarySlipsData.length > 0 || !isSalaryErr) {
        setSalarySlips(salarySlipsData);
        if (salarySlipsData.length > 0) {
          writeFastCache(FAST_CACHE_KEYS.salarySlips(uid), salarySlipsData);
        }
      }

      if (settingsSnap.exists() || !(settingsSnap as any)._isFallbackError) {
        setInitialBalance(settingsData.initialBalance || { cash: 0, banking: 0 });
        writeFastCache(FAST_CACHE_KEYS.settings(uid), settingsData.initialBalance || { cash: 0, banking: 0 });
      }

      if (profileSnap.exists()) {
        writeFastCache(FAST_CACHE_KEYS.profile(uid), profileSnap.data());
      }

      // Migration logic from localStorage to Firestore
      try {
        let madeChanges = false;
        const batch = writeBatch(db);

        if (studentsData.length === 0) {
          const localStudents = localStorage.getItem('tutorflow_students');
          if (localStudents) {
            const items = JSON.parse(localStudents) as Student[];
            if (Array.isArray(items) && items.length > 0) {
              items.forEach(item => {
                batch.set(doc(db, `users/${uid}/students`, item.id), item);
              });
              setStudents(items);
              madeChanges = true;
            }
          }
        }

        if (classesData.length === 0) {
          const localClasses = localStorage.getItem('tutorflow_classes');
          if (localClasses) {
            const items = JSON.parse(localClasses) as ClassSession[];
            if (Array.isArray(items) && items.length > 0) {
              items.forEach(item => {
                batch.set(doc(db, `users/${uid}/classes`, item.id), item);
              });
              setClasses(items);
              madeChanges = true;
            }
          }
        }

        if (groupsData.length === 0) {
          const localGroups = localStorage.getItem('tutorflow_groups');
          if (localGroups) {
            try {
              const items = JSON.parse(localGroups) as StudentGroup[];
              if (Array.isArray(items) && items.length > 0) {
                items.forEach(item => {
                  batch.set(doc(db, `users/${uid}/groups`, item.id), item);
                });
                setGroups(items);
                madeChanges = true;
              }
            } catch (e) {}
          }
        }

        if (historyData.length === 0) {
          const localHistory = localStorage.getItem('tutorflow_finance_history') || localStorage.getItem('pf_finance_history');
          if (localHistory) {
            const items = JSON.parse(localHistory) as FinanceHistoryRecord[];
            if (Array.isArray(items) && items.length > 0) {
              items.forEach(item => {
                batch.set(doc(db, `users/${uid}/financeHistory`, item.id), item);
              });
              setFinanceHistory(items);
              madeChanges = true;
            }
          }
        }

        if (salarySlipsData.length === 0) {
          const localSlips = localStorage.getItem('tutorflow_salary_slips');
          if (localSlips) {
            const items = JSON.parse(localSlips) as SalarySlip[];
            if (Array.isArray(items) && items.length > 0) {
              items.forEach(item => {
                batch.set(doc(db, `users/${uid}/salarySlips`, item.id), item);
              });
              setSalarySlips(items);
              madeChanges = true;
            }
          }
        }

        if (transactionsData.length === 0) {
          const localTxs = localStorage.getItem('tutorflow_transactions') || localStorage.getItem('pf_transactions') || localStorage.getItem('transactions');
          if (localTxs) {
            const txs = JSON.parse(localTxs) as Transaction[];
            if (Array.isArray(txs) && txs.length > 0) {
              txs.forEach(tx => {
                batch.set(doc(db, `users/${uid}/transactions`, tx.id), tx);
              });
              setTransactions(txs);
              madeChanges = true;
            }
          }
        }

        if (goalsData.length === 0) {
          const localGoals = localStorage.getItem('tutorflow_goals') || localStorage.getItem('pf_goals') || localStorage.getItem('goals');
          if (localGoals) {
            const gs = JSON.parse(localGoals) as Goal[];
            if (Array.isArray(gs) && gs.length > 0) {
              gs.forEach(g => {
                batch.set(doc(db, `users/${uid}/goals`, g.id), g);
              });
              setGoals(gs);
              madeChanges = true;
            }
          }
        }

        if (!settingsSnap.exists() || typeof settingsSnap.data().initialBalance === 'number') {
          const localBalance = localStorage.getItem('tutorflow_initial_balance') || localStorage.getItem('pf_initial_balance') || localStorage.getItem('initial_balance');
          let balanceVal = 0;
          if (localBalance) {
            const num = Number(localBalance);
            if (!isNaN(num)) balanceVal = num;
          } else if (settingsSnap.exists() && typeof settingsSnap.data().initialBalance === 'number') {
            balanceVal = settingsSnap.data().initialBalance;
          }
          
          if (balanceVal !== 0 || !settingsSnap.exists()) {
            batch.set(doc(db, `users/${uid}/settings/finance`), { 
              initialBalance: { cash: balanceVal, banking: 0 } 
            });
            setInitialBalance({ cash: balanceVal, banking: 0 });
            madeChanges = true;
          }
        }

        if (madeChanges) {
          await batch.commit();
          console.log("Successfully migrated local data to Firestore.");
        }
      } catch (migrateError) {
        console.error("Error during migration:", migrateError);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoadingData(false);
      setShowSplash(false);
    }
  };

  const handleLogout = async () => {
    try {
      localStorage.removeItem(FAST_CACHE_KEYS.lastUid);
      await signOut(auth);
      toast.success('Signed out successfully');
    } catch (error) {
      console.error("Error signing out:", error);
      toast.error('An error occurred while signing out');
    }
  };

  // Helper to deep clean undefined values from objects/arrays for Firestore
  const deepClean = useCallback((obj: any): any => {
    if (obj === undefined) return null;
    if (obj === null) return null;
    if (Array.isArray(obj)) {
      return obj.map(v => deepClean(v));
    }
    if (typeof obj === 'object') {
      const cleaned: any = {};
      for (const [key, val] of Object.entries(obj)) {
        if (val !== undefined) {
          cleaned[key] = deepClean(val);
        }
      }
      return cleaned;
    }
    return obj;
  }, []);

  // CRUD for Students
  const addStudent = useCallback(async (student: Student) => {
    if (!user) return;
    try {
      const cleanStudent = deepClean(student);
      await setDoc(doc(db, `users/${user.uid}/students`, student.id), cleanStudent);
      setStudents(prev => {
        const next = [...prev, student];
        writeFastCache(FAST_CACHE_KEYS.students(user.uid), next);
        return next;
      });
      toast.success('Student added successfully');
    } catch (error) {
      console.error("Error adding student:", error);
      toast.error('An error occurred while adding student');
    }
  }, [user, deepClean]);

  const updateStudent = useCallback(async (student: Student, quiet = false) => {
    if (!user) return;
    try {
      const cleanStudent = deepClean(student);
      await setDoc(doc(db, `users/${user.uid}/students`, student.id), cleanStudent);
      setStudents(prev => {
        const next = prev.map(s => s.id === student.id ? student : s);
        writeFastCache(FAST_CACHE_KEYS.students(user.uid), next);
        return next;
      });
      if (!quiet) {
        toast.success('Student updated successfully');
      }
    } catch (error) {
      console.error("Error updating student:", error);
      if (!quiet) {
        toast.error('An error occurred while updating student');
      }
    }
  }, [user, deepClean]);

  const deleteStudent = useCallback(async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, `users/${user.uid}/students`, id));
      setStudents(prev => {
        const next = prev.filter(s => s.id !== id);
        writeFastCache(FAST_CACHE_KEYS.students(user.uid), next);
        return next;
      });
      toast.success('Student deleted');
    } catch (error) {
      console.error("Error deleting student:", error);
      toast.error('An error occurred while deleting student');
    }
  }, [user]);

  // CRUD for Groups
  const addGroup = useCallback(async (group: StudentGroup) => {
    if (!user) {
      setGroups(prev => {
        const next = [...prev, group];
        try { localStorage.setItem('tutorflow_groups', JSON.stringify(next)); } catch (e) {}
        return next;
      });
      return;
    }
    try {
      const cleanGroup = deepClean(group);
      await setDoc(doc(db, `users/${user.uid}/groups`, group.id), cleanGroup);
      setGroups(prev => {
        const next = [...prev, group];
        try { localStorage.setItem('tutorflow_groups', JSON.stringify(next)); } catch (e) {}
        return next;
      });
    } catch (error) {
      console.error("Error adding group:", error);
      toast.error('Có lỗi xảy ra khi thêm nhóm');
    }
  }, [user, deepClean]);

  const updateGroup = useCallback(async (group: StudentGroup) => {
    if (!user) {
      setGroups(prev => {
        const next = prev.map(g => g.id === group.id ? group : g);
        try { localStorage.setItem('tutorflow_groups', JSON.stringify(next)); } catch (e) {}
        return next;
      });
      return;
    }
    try {
      const cleanGroup = deepClean(group);
      await setDoc(doc(db, `users/${user.uid}/groups`, group.id), cleanGroup);
      setGroups(prev => {
        const next = prev.map(g => g.id === group.id ? group : g);
        try { localStorage.setItem('tutorflow_groups', JSON.stringify(next)); } catch (e) {}
        return next;
      });
    } catch (error) {
      console.error("Error updating group:", error);
      toast.error('Có lỗi xảy ra khi cập nhật nhóm');
    }
  }, [user, deepClean]);

  const deleteGroup = useCallback(async (groupId: string) => {
    if (!user) {
      setGroups(prev => {
        const next = prev.filter(g => g.id !== groupId);
        try { localStorage.setItem('tutorflow_groups', JSON.stringify(next)); } catch (e) {}
        return next;
      });
      return;
    }
    try {
      await deleteDoc(doc(db, `users/${user.uid}/groups`, groupId));
      setGroups(prev => {
        const next = prev.filter(g => g.id !== groupId);
        try { localStorage.setItem('tutorflow_groups', JSON.stringify(next)); } catch (e) {}
        return next;
      });
    } catch (error) {
      console.error("Error deleting group:", error);
      toast.error('Có lỗi xảy ra khi xóa nhóm');
    }
  }, [user]);

  // CRUD for Classes
  const addClass = useCallback(async (cls: ClassSession, onUploadProgress?: (progress: number) => void) => {
    if (!user) return;
    try {
      let cleanCls = deepClean(cls);

      // Chunk file if needed to prevent 1MB Firestore limit
      if (cleanCls.homeworkFile && cleanCls.homeworkFile.data && cleanCls.homeworkFile.data.startsWith('data:')) {
        const dataStr = cleanCls.homeworkFile.data;
        // Large chunk size (800KB) reduces total writes while staying safely within 1MB limit
        const chunkSize = 800000; 
        const totalChunks = Math.ceil(dataStr.length / chunkSize);
        
        let toastId: any = null;
        toastId = toast.loading(`Bắt đầu xử lý tải lên... (0/${totalChunks} phần)`);

        // Save chunks in batches with a slight delay to allow Firestore stream to clear
        const CHUNKS_PER_BATCH = 1;
        const tasks = [];
        for (let i = 0; i < totalChunks; i++) {
          const chunkData = dataStr.slice(i * chunkSize, (i + 1) * chunkSize);
          tasks.push({ index: i, data: chunkData });
        }

        for (let i = 0; i < tasks.length; i += CHUNKS_PER_BATCH) {
          const batchTasks = tasks.slice(i, i + CHUNKS_PER_BATCH);
          const batch = writeBatch(db);
          
          batchTasks.forEach(task => {
            const docRef = doc(db, `users/${user.uid}/classes/${cls.id}/chunks`, `chunk_${task.index}`);
            batch.set(docRef, {
              chunkIndex: task.index,
              data: task.data
            });
          });
          
          await batch.commit();
          
          const processedChunks = Math.min(tasks.length, i + batchTasks.length);
          const progress = Math.min(100, Math.round((processedChunks / totalChunks) * 100));
          toast.loading(`Đang tải lên... ${progress}% (${processedChunks}/${totalChunks} phần)`, { id: toastId });
          if (onUploadProgress) {
            onUploadProgress(progress);
          }
          // 150ms pause to allow Firestore client outbound write stream buffers to drain
          if (i + CHUNKS_PER_BATCH < tasks.length) {
            await new Promise(resolve => setTimeout(resolve, 150));
          }


        }

        if (toastId) toast.dismiss(toastId);

        // Replace with placeholder
        cleanCls.homeworkFile.data = "chunked";
      }

      // Handle quiz chunking if too large
      if (cleanCls.homeworkQuiz && cleanCls.homeworkQuiz.length > 0) {
        const quizStr = JSON.stringify(cleanCls.homeworkQuiz);
        if (quizStr.length > 800000) {
          const chunkSize = 800000;
          const totalChunks = Math.ceil(quizStr.length / chunkSize);
          let toastId: any = null;
          toastId = toast.loading(`Đang tải lên quiz trực tuyến... (0/${totalChunks} phần)`);
          
          try {
            const chunksRef = collection(db, `users/${user.uid}/classes/${cls.id}/quizChunks`);
            const snapshot = await getDocs(chunksRef);
            if (!snapshot.empty) {
              const batch = writeBatch(db);
              snapshot.docs.forEach(doc => batch.delete(doc.ref));
              await batch.commit();
            }
          } catch (e) {}

          const tasks = [];
          for (let i = 0; i < totalChunks; i++) {
            tasks.push({ index: i, data: quizStr.slice(i * chunkSize, (i + 1) * chunkSize) });
          }

          for (let i = 0; i < tasks.length; i++) {
            const batch = writeBatch(db);
            const docRef = doc(db, `users/${user.uid}/classes/${cls.id}/quizChunks`, `chunk_${tasks[i].index}`);
            batch.set(docRef, { chunkIndex: tasks[i].index, data: tasks[i].data });
            await batch.commit();
            const progress = Math.min(100, Math.round(((i + 1) / totalChunks) * 100));
            toast.loading(`Đang tải lên quiz... ${progress}% (${i + 1}/${totalChunks} phần)`, { id: toastId });
          }
          toast.dismiss(toastId);
          cleanCls.homeworkQuiz = [{ id: 'chunked_quiz', type: 'chunked', originalLength: cleanCls.homeworkQuiz.length }] as any;
        } else {
           try {
              const chunksRef = collection(db, `users/${user.uid}/classes/${cls.id}/quizChunks`);
              const snapshot = await getDocs(chunksRef);
              if (!snapshot.empty) {
                const batch = writeBatch(db);
                snapshot.docs.forEach(doc => batch.delete(doc.ref));
                await batch.commit();
              }
           } catch (e) {}
        }
      }

      await setDoc(doc(db, `users/${user.uid}/classes`, cls.id), cleanCls);
      const memoryCls = { ...cleanCls, homeworkQuiz: cls.homeworkQuiz, homeworkFile: cls.homeworkFile };
      setClasses(prev => {
        const next = [memoryCls, ...prev];
        const sanitized = next.map(c => {
          if (c.homeworkFile?.data && c.homeworkFile.data.length > 50000) {
            return { ...c, homeworkFile: { ...c.homeworkFile, data: '' } };
          }
          return c;
        });
        writeFastCache(FAST_CACHE_KEYS.classes(user.uid), sanitized);
        return next;
      });
    } catch (error) {
      console.error("Error adding class:", error);
      toast.error('An error occurred while adding class');
      throw error;
    }
  }, [user, deepClean]);

  const updateClass = useCallback(async (cls: ClassSession, onUploadProgress?: (progress: number) => void) => {
    if (!user) return;
    try {
      const prevCls = classes.find(c => c.id === cls.id);
      let cleanCls = deepClean(cls);

      // Handle chunking or clearing of files
      if (cleanCls.homeworkFile) {
        if (cleanCls.homeworkFile.data && cleanCls.homeworkFile.data.startsWith('data:')) {
          const dataStr = cleanCls.homeworkFile.data;
          // Large chunk size (800KB) reduces total writes while staying safely within 1MB limit
          const chunkSize = 800000; 
          const totalChunks = Math.ceil(dataStr.length / chunkSize);

          let toastId: any = null;
          toastId = toast.loading(`Bắt đầu xử lý tải lên... (0/${totalChunks} phần)`);

          // Clear previous chunks
          try {
            const chunksRef = collection(db, `users/${user.uid}/classes/${cls.id}/chunks`);
            const snapshot = await getDocs(chunksRef);
            if (!snapshot.empty) {
              const batch = writeBatch(db);
              snapshot.docs.forEach(doc => batch.delete(doc.ref));
              await batch.commit();
            }
          } catch (e) {
            console.warn("Could not clear previous chunks:", e);
          }

          // Save new chunks sequentially with a slight delay
          const CHUNKS_PER_BATCH = 1;
          const tasks = [];
          for (let i = 0; i < totalChunks; i++) {
            const chunkData = dataStr.slice(i * chunkSize, (i + 1) * chunkSize);
            tasks.push({ index: i, data: chunkData });
          }

          for (let i = 0; i < tasks.length; i += CHUNKS_PER_BATCH) {
            const batchTasks = tasks.slice(i, i + CHUNKS_PER_BATCH);
            const batch = writeBatch(db);
            
            batchTasks.forEach(task => {
              const docRef = doc(db, `users/${user.uid}/classes/${cls.id}/chunks`, `chunk_${task.index}`);
              batch.set(docRef, {
                chunkIndex: task.index,
                data: task.data
              });
            });
            
            await batch.commit();
            
            const processedChunks = Math.min(tasks.length, i + batchTasks.length);
            const progress = Math.min(100, Math.round((processedChunks / totalChunks) * 100));
            toast.loading(`Đang tải lên... ${progress}% (${processedChunks}/${totalChunks} phần)`, { id: toastId });
            if (onUploadProgress) {
              onUploadProgress(progress);
            }
            // 150ms pause to allow Firestore client outbound write stream buffers to drain
            if (i + CHUNKS_PER_BATCH < tasks.length) {
              await new Promise(resolve => setTimeout(resolve, 150));
            }


          }

          if (toastId) toast.dismiss(toastId);

          cleanCls.homeworkFile.data = "chunked";
        }
      } else {
        // Clear previous chunks on file removal
        try {
          const chunksRef = collection(db, `users/${user.uid}/classes/${cls.id}/chunks`);
          const snapshot = await getDocs(chunksRef);
          if (!snapshot.empty) {
            const batch = writeBatch(db);
            snapshot.docs.forEach(doc => batch.delete(doc.ref));
            await batch.commit();
          }
        } catch (e) {
          console.warn("Could not clear chunks on file removal:", e);
        }
      }

      // Clear student submission chunks if studentSubmission or studentSubmission.file is removed/falsy
      if (!cleanCls.studentSubmission || !cleanCls.studentSubmission.file) {
        try {
          const studentChunksRef = collection(db, `users/${user.uid}/classes/${cls.id}/studentChunks`);
          const snapshot = await getDocs(studentChunksRef);
          if (!snapshot.empty) {
            const batch = writeBatch(db);
            snapshot.docs.forEach(doc => batch.delete(doc.ref));
            await batch.commit();
          }
        } catch (e) {
          console.warn("Could not clear student chunks on submission removal:", e);
        }
      }

      // Handle quiz chunking if too large
      if (cleanCls.homeworkQuiz && cleanCls.homeworkQuiz.length > 0) {
        const quizStr = JSON.stringify(cleanCls.homeworkQuiz);
        if (quizStr.length > 800000) {
          const chunkSize = 800000;
          const totalChunks = Math.ceil(quizStr.length / chunkSize);
          let toastId: any = null;
          toastId = toast.loading(`Đang tải lên quiz trực tuyến... (0/${totalChunks} phần)`);
          
          try {
            const chunksRef = collection(db, `users/${user.uid}/classes/${cls.id}/quizChunks`);
            const snapshot = await getDocs(chunksRef);
            if (!snapshot.empty) {
              const batch = writeBatch(db);
              snapshot.docs.forEach(doc => batch.delete(doc.ref));
              await batch.commit();
            }
          } catch (e) {}

          const tasks = [];
          for (let i = 0; i < totalChunks; i++) {
            tasks.push({ index: i, data: quizStr.slice(i * chunkSize, (i + 1) * chunkSize) });
          }

          for (let i = 0; i < tasks.length; i++) {
            const batch = writeBatch(db);
            const docRef = doc(db, `users/${user.uid}/classes/${cls.id}/quizChunks`, `chunk_${tasks[i].index}`);
            batch.set(docRef, { chunkIndex: tasks[i].index, data: tasks[i].data });
            await batch.commit();
            const progress = Math.min(100, Math.round(((i + 1) / totalChunks) * 100));
            toast.loading(`Đang tải lên quiz... ${progress}% (${i + 1}/${totalChunks} phần)`, { id: toastId });
          }
          toast.dismiss(toastId);
          cleanCls.homeworkQuiz = [{ id: 'chunked_quiz', type: 'chunked', originalLength: cleanCls.homeworkQuiz.length }] as any;
        } else {
           try {
              const chunksRef = collection(db, `users/${user.uid}/classes/${cls.id}/quizChunks`);
              const snapshot = await getDocs(chunksRef);
              if (!snapshot.empty) {
                const batch = writeBatch(db);
                snapshot.docs.forEach(doc => batch.delete(doc.ref));
                await batch.commit();
              }
           } catch (e) {}
        }
      }

      await setDoc(doc(db, `users/${user.uid}/classes`, cls.id), cleanCls);
      const memoryCls = { ...cleanCls, homeworkQuiz: cls.homeworkQuiz, homeworkFile: cls.homeworkFile };
      setClasses(prev => {
        const next = prev.map(c => c.id === cls.id ? memoryCls : c);
        const sanitized = next.map(c => {
          if (c.homeworkFile?.data && c.homeworkFile.data.length > 50000) {
            return { ...c, homeworkFile: { ...c.homeworkFile, data: '' } };
          }
          return c;
        });
        writeFastCache(FAST_CACHE_KEYS.classes(user.uid), sanitized);
        return next;
      });

      // Trigger student notifications if homework is updated or feedback is added
      if (prevCls) {
        const hasNewHomework = (cls.homeworkFile || (cls.homeworkQuiz && cls.homeworkQuiz.length > 0)) && 
                               (!prevCls.homeworkFile && (!prevCls.homeworkQuiz || prevCls.homeworkQuiz.length === 0));
                               
        const hasNewFeedback = cls.teacherFeedback && 
                               (!prevCls.teacherFeedback || prevCls.teacherFeedback.feedbackAt !== cls.teacherFeedback.feedbackAt);

        if (hasNewHomework) {
          const isFile = !!cls.homeworkFile;
          const title = isFile ? 'Tệp đính kèm mới 📎' : 'Thông tin môn học vừa hoàn thành 📝';
          const message = isFile 
            ? `Tuấn Kiệt vừa gởi tệp đính kèm với môn "${cls.topic || 'Không xác định'}"`
            : `Tuấn Kiệt vừa gởi thông tin môn học vừa hoàn thành "${cls.topic || 'Không xác định'}"`;
          await createStudentNotification(
            user.uid,
            cls.studentId,
            title,
            message,
            'homework',
            cls.id
          );
        }

        if (hasNewFeedback) {
          await createStudentNotification(
            user.uid,
            cls.studentId,
            'Môn học đã được phản hồi ⭐',
            `Môn học ngày ${new Date(cls.date).toLocaleDateString('vi-VN')} đã được phản hồi. Đánh giá: ${cls.teacherFeedback?.grade || 'Đã đánh giá'}. Nhận xét: ${cls.teacherFeedback?.comment || 'Không có'}`,
            'grade',
            cls.id
          );
        }
      }
    } catch (error) {
      console.error("Error updating class:", error);
      toast.error('An error occurred while updating class');
      throw error;
    }
  }, [user, classes]);

  const deleteClass = useCallback(async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, `users/${user.uid}/classes`, id));
      setClasses(prev => {
        const next = prev.filter(c => c.id !== id);
        writeFastCache(FAST_CACHE_KEYS.classes(user.uid), next);
        return next;
      });
      triggerSuccessToast('Đã xóa buổi học thành công', { title: 'Xóa buổi học' });
    } catch (error) {
      console.error("Error deleting class:", error);
      toast.error('An error occurred while deleting class');
    }
  }, [user]);

  // Financial
  const markClassesAsPaid = async (studentId: string, classIds: string[] | undefined, studentName: string, amount: number, unpaidSessions: number) => {
    if (!user) return;
    
    let targetClassIds = classIds || [];
    if (targetClassIds.length === 0) {
      const unpaidClasses = classes.filter(c => c.studentId === studentId && !c.isPaid);
      targetClassIds = unpaidClasses.map(c => c.id);
    }
    
    if (targetClassIds.length === 0) return;

    const batchId = Date.now();
    try {
      const batch = writeBatch(db);
      targetClassIds.forEach(id => {
        const classRef = doc(db, `users/${user.uid}/classes`, id);
        batch.update(classRef, { isPaid: true, paymentBatchId: batchId });
      });

      const newHistoryRecord: FinanceHistoryRecord = {
        id: batchId.toString(),
        timestamp: new Date().toISOString(),
        studentId,
        studentName,
        amount,
        unpaidSessions,
        classIds: targetClassIds
      };
      
      batch.set(doc(db, `users/${user.uid}/financeHistory`, newHistoryRecord.id), newHistoryRecord);
      await batch.commit();
      setClasses(prev => prev.map(c => targetClassIds.includes(c.id) ? { ...c, isPaid: true, paymentBatchId: batchId } : c));
      setFinanceHistory(prev => [newHistoryRecord, ...prev].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
      triggerSuccessToast(`Đã xác nhận thu học phí thành công cho ${studentName}!`, {
        title: 'Thanh toán hoàn tất',
        subText: `${studentName} • ${unpaidSessions} buổi học`
      });
    } catch (error) {
      console.error("Error marking classes as paid:", error);
      toast.error('An error occurred while confirming payment');
    }
  };

  const deleteFinanceHistory = async (batchIdStr: string) => {
    if (!user) return;
    showLoading();
    try {
      const batchId = Number(batchIdStr);
      const classesToUndo = classes.filter(c => c.paymentBatchId === batchId);

      const batch = writeBatch(db);
      classesToUndo.forEach(c => {
        const classRef = doc(db, `users/${user.uid}/classes`, c.id);
        batch.update(classRef, { isPaid: false, paymentBatchId: deleteField() });
      });
      
      const historyRef = doc(db, `users/${user.uid}/financeHistory`, batchIdStr);
      batch.delete(historyRef);

      await batch.commit();

      setClasses(prev => prev.map(c =>
        c.paymentBatchId === batchId ? { ...c, isPaid: false, paymentBatchId: undefined } : c
      ));
      
      setFinanceHistory(prev => prev.filter(h => h.id !== batchIdStr));
      triggerSuccessToast('Đã xóa bản ghi thanh toán và hoàn tác trạng thái buổi học!', { title: 'Hoàn tác thanh toán' });
    } catch (error) {
      console.error("Error deleting finance history:", error);
      toast.error('An error occurred while deleting transaction history');
    } finally {
      hideLoading();
    }
  };

  const undoLastPayment = async (studentId: string) => {
    if (!user) return;
    showLoading();
    try {
      const studentClasses = classes.filter(c => c.studentId === studentId && c.isPaid && c.paymentBatchId);
      if (studentClasses.length === 0) return;

      const latestBatchId = Math.max(...studentClasses.map(c => c.paymentBatchId!));
      const classesToUndo = studentClasses.filter(c => c.paymentBatchId === latestBatchId);

      const batch = writeBatch(db);
      classesToUndo.forEach(c => {
        const classRef = doc(db, `users/${user.uid}/classes`, c.id);
        batch.update(classRef, { isPaid: false, paymentBatchId: deleteField() });
      });
      
      const historyRef = doc(db, `users/${user.uid}/financeHistory`, latestBatchId.toString());
      batch.delete(historyRef);

      await batch.commit();

      setClasses(prev => prev.map(c =>
        c.paymentBatchId === latestBatchId ? { ...c, isPaid: false, paymentBatchId: undefined } : c
      ));
      
      setFinanceHistory(prev => prev.filter(h => h.id !== latestBatchId.toString()));
      triggerSuccessToast('Đã hoàn tác khoản thanh toán gần nhất thành công!', { title: 'Hoàn tác học phí' });
    } catch (error) {
      console.error("Error undoing payment:", error);
      toast.error('An error occurred while reversing payment');
    } finally {
      hideLoading();
    }
  };

  // Personal Finance CRUD
  const addTransaction = async (tx: Transaction) => {
    if (!user) return;
    try {
      await setDoc(doc(db, `users/${user.uid}/transactions`, tx.id), tx);
      setTransactions(prev => [tx, ...prev]);
      toast.success('Transaction added successfully');
    } catch (error) {
      console.error("Error adding transaction:", error);
      toast.error('An error occurred while adding transaction');
    }
  };

  const deleteTransaction = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, `users/${user.uid}/transactions`, id));
      setTransactions(prev => prev.filter(t => t.id !== id));
      toast.success('Transaction deleted');
    } catch (error) {
      console.error("Error deleting transaction:", error);
      toast.error('An error occurred while deleting transaction');
    }
  };

  const addGoal = async (goal: Goal) => {
    if (!user) return;
    try {
      await setDoc(doc(db, `users/${user.uid}/goals`, goal.id), goal);
      setGoals(prev => [...prev, goal]);
      toast.success('Goal added successfully');
    } catch (error) {
      console.error("Error adding goal:", error);
      toast.error('An error occurred while adding goal');
    }
  };

  const updateGoal = async (goal: Goal) => {
    if (!user) return;
    try {
      await setDoc(doc(db, `users/${user.uid}/goals`, goal.id), goal);
      setGoals(prev => prev.map(g => g.id === goal.id ? goal : g));
      toast.success('Goal updated successfully');
    } catch (error) {
      console.error("Error updating goal:", error);
      toast.error('An error occurred while updating goal');
    }
  };

  const deleteGoal = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, `users/${user.uid}/goals`, id));
      setGoals(prev => prev.filter(g => g.id !== id));
      toast.success('Goal deleted');
    } catch (error) {
      console.error("Error deleting goal:", error);
      toast.error('An error occurred while deleting goal');
    }
  };

  const addSalarySlip = async (slip: SalarySlip) => {
    if (!user) return;
    try {
      await setDoc(doc(db, `users/${user.uid}/salarySlips`, slip.id), slip);
      setSalarySlips(prev => [...prev, slip]);
      toast.success('Salary slip added successfully');
    } catch (error) {
      console.error("Error adding salary slip:", error);
      toast.error('An error occurred while adding salary slip');
    }
  };

  const updateSalarySlip = async (slip: SalarySlip) => {
    if (!user) return;
    try {
      await setDoc(doc(db, `users/${user.uid}/salarySlips`, slip.id), slip);
      setSalarySlips(prev => prev.map(s => s.id === slip.id ? slip : s));
      toast.success('Salary slip updated successfully');
    } catch (error) {
      console.error("Error updating salary slip:", error);
      toast.error('An error occurred while updating salary slip');
    }
  };

  const deleteSalarySlip = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, `users/${user.uid}/salarySlips`, id));
      setSalarySlips(prev => prev.filter(s => s.id !== id));
      toast.success('Salary slip deleted');
    } catch (error) {
      console.error("Error deleting salary slip:", error);
      toast.error('An error occurred while deleting salary slip');
    }
  };

  const updateInitialBalance = async (balance: { cash: number; banking: number }) => {
    if (!user) return;
    try {
      await setDoc(doc(db, `users/${user.uid}/settings/finance`), { initialBalance: balance });
      setInitialBalance(balance);
      toast.success('Balance updated successfully');
    } catch (error) {
      console.error("Error updating initial balance:", error);
      toast.error('An error occurred while updating balance');
    }
  };

  const consolidateAndResetBalance = async (newBalances: { cash: number; banking: number }) => {
    if (!user) return;
    try {
      showLoading();
      const batch = writeBatch(db);
      
      transactions.forEach(tx => {
        batch.delete(doc(db, `users/${user.uid}/transactions`, tx.id));
      });
      
      batch.set(doc(db, `users/${user.uid}/settings/finance`), { initialBalance: newBalances }, { merge: true });
      
      await batch.commit();

      setTransactions([]);
      setInitialBalance(newBalances);
      toast.success('Balance consolidated successfully');
      
    } catch (error) {
      console.error("Error consolidating finance:", error);
      toast.error('An error occurred while consolidating balance');
    } finally {
      hideLoading();
    }
  };

  const handleSaveProfile = async (name: string) => {
    if (!user) return;
    try {
      await setDoc(doc(db, `users/${user.uid}/profile/info`), { displayName: name, onboarded: true }, { merge: true });
      if (auth.currentUser && !auth.currentUser.displayName) {
        updateProfile(auth.currentUser, { displayName: name }).catch(() => {});
      }
      setDisplayName(name);
      setShowOnboarding(false);
      try {
        localStorage.setItem(`tutorflow_onboarded_${user.uid}`, 'true');
        writeFastCache(FAST_CACHE_KEYS.profile(user.uid), { displayName: name, onboarded: true });
      } catch (e) {}
    } catch (error) {
      console.error("Error saving profile:", error);
    }
  };

  useEffect(() => {
    // Add global click listener to dismiss toasts
    const handleGlobalClick = () => {
      toast.dismiss();
    };
    
    // Use capture phase to ensure it catches all clicks early
    document.addEventListener('click', handleGlobalClick, { capture: true });
    
    return () => {
      document.removeEventListener('click', handleGlobalClick, { capture: true });
    };
  }, []);

  if (loadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-600"></div>
      </div>
    );
  }

  if (!user) {
    if (isLoggingIn) {
      return <Login onBackToHome={() => setIsLoggingIn(false)} />;
    }
    return (
      <React.Suspense fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="w-10 h-10 border-2 border-sky-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      }>
        <LandingPage onStartLogin={() => setIsLoggingIn(true)} />
      </React.Suspense>
    );
  }

  if (showOnboarding) {
    return <Onboarding onSave={handleSaveProfile} />;
  }

  
  const now = new Date();
  const cutoffDate = new Date(now.getFullYear(), now.getMonth() - 3, 1);
  const activeClasses = classes.filter(c => parseDateSafe(c.date) >= cutoffDate);
  const archivedClasses = classes.filter(c => parseDateSafe(c.date) < cutoffDate);

  return (
    <>
      <AnimatePresence>
        {showSplash && (
          <motion.div 
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, filter: 'blur(10px)', scale: 1.05 }}
            transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="fixed inset-0 min-h-screen flex items-center justify-center bg-slate-50 z-[9999] overflow-hidden"
          >
            {/* Animated Background */}
            <div className="absolute top-0 -left-4 w-96 h-96 bg-sky-300 rounded-full mix-blend-multiply filter blur-[80px] opacity-40 animate-blob pointer-events-none"></div>
            <div className="absolute top-0 -right-4 w-96 h-96 bg-purple-300 rounded-full mix-blend-multiply filter blur-[80px] opacity-40 animate-blob animation-delay-2000 pointer-events-none"></div>
            <div className="absolute -bottom-8 left-20 w-96 h-96 bg-emerald-300 rounded-full mix-blend-multiply filter blur-[80px] opacity-40 animate-blob animation-delay-4000 pointer-events-none"></div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="flex flex-col items-center justify-center relative z-10"
            >
              <div className="relative mb-6">
                <motion.div
                  animate={{ 
                    rotate: [0, 4, -4, 0],
                    scale: [1, 1.04, 1]
                  }}
                  transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                  className="relative z-10"
                >
                  <img 
                    src="/icon.svg" 
                    alt="TutorFlow Logo" 
                    className="w-20 h-20 rounded-[22px] shadow-2xl shadow-indigo-500/25 ring-4 ring-white/80" 
                  />
                </motion.div>
                <div className="absolute inset-0 bg-sky-400 blur-xl opacity-40 -z-10 rounded-full"></div>
              </div>
              
              <div className="h-28 flex items-center justify-center mb-0 overflow-visible relative">
                <div className="relative text-7xl sm:text-[90px] font-['Dancing_Script'] font-bold select-none leading-relaxed py-2 pr-4 pl-2">
                  {/* Invisible placeholder to establish fixed layout boundaries so nothing jumps */}
                  <span className="opacity-0">TutorFlow</span>
                  
                  {/* Fluid slanted wipe effect to trace the cursive letters perfectly */}
                  <motion.div
                    initial={{ clipPath: "polygon(0 0, 0% 0, -10% 100%, 0 100%)" }}
                    animate={{ 
                      clipPath: [
                        "polygon(0 0, 0% 0, -10% 100%, 0 100%)",
                        "polygon(0 0, 20% 0, 10% 100%, 0 100%)",
                        "polygon(0 0, 32% 0, 22% 100%, 0 100%)",
                        "polygon(0 0, 40% 0, 30% 100%, 0 100%)",
                        "polygon(0 0, 50% 0, 40% 100%, 0 100%)",
                        "polygon(0 0, 60% 0, 50% 100%, 0 100%)",
                        "polygon(0 0, 75% 0, 65% 100%, 0 100%)",
                        "polygon(0 0, 82% 0, 72% 100%, 0 100%)",
                        "polygon(0 0, 90% 0, 80% 100%, 0 100%)",
                        "polygon(0 0, 120% 0, 110% 100%, 0 100%)",
                      ]
                    }}
                    transition={{ 
                      duration: 3.5, 
                      times: [0, 0.15, 0.25, 0.33, 0.45, 0.55, 0.73, 0.81, 0.91, 1],
                      ease: "linear", 
                      delay: 0.5 
                    }}
                    className="absolute inset-0 bg-clip-text text-transparent bg-gradient-to-r from-sky-500 to-indigo-500 py-2 pr-4 pl-2 whitespace-nowrap"
                  >
                    TutorFlow
                  </motion.div>
                </div>
              </div>
              
              <motion.p 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.5, duration: 0.8 }}
                className="text-slate-500 font-medium tracking-wide uppercase text-sm mb-10"
              >
                Finance & Student Manager
              </motion.p>
              
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: 200 }}
                transition={{ delay: 1.8, duration: 2.5, ease: "easeInOut" }}
                className="h-1 bg-gradient-to-r from-sky-400 to-indigo-400 rounded-full"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className={`min-h-screen text-slate-900 font-sans relative ${
        themeSettings.activeThemeId === 'national-day' 
          ? 'bg-transparent' 
          : themeSettings.activeThemeId === 'christmas'
            ? 'bg-gradient-to-b from-emerald-50/40 via-teal-50/20 to-slate-50'
            : 'bg-slate-50'
      }`}>
      <Toaster position="top-center" richColors theme="light" />
      <WaterDropletToastContainer />

      {/* Global Theme Backgrounds */}
      {themeSettings.activeThemeId === 'national-day' && (
        <>
          <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-[#da251d]">
            <div className="absolute inset-0 flex items-center justify-center">
              <SharpStar className="w-[120vw] h-[120vw] sm:w-[80vw] sm:h-[80vw] max-w-[1000px] max-h-[1000px] text-[#ffff00] fill-[#ffff00] opacity-30 animate-pulse will-change-[opacity]" style={{ animationDuration: '4s' }} />
            </div>
          </div>
          {themeSettings.enableFireworks === true && (
            <React.Suspense fallback={null}>
              <Fireworks zIndex={40} />
            </React.Suspense>
          )}
        </>
      )}

      {/* Christmas Snowfall & Atmosphere overlay */}
      {themeSettings.activeThemeId === 'christmas' && (
        <React.Suspense fallback={null}>
          <ChristmasAtmosphere 
            subStyle={themeSettings.christmasSubStyle || 'forest-pine'} 
          />
          {themeSettings.enableSnowfall !== false && (
            <Snowfall zIndex={40} density={45} />
          )}
          {themeSettings.enableChristmasMusic !== false && (
            <ChristmasMusicFloatingWidget
              themeSettings={themeSettings}
              setThemeSettings={setThemeSettings}
              onOpenSettings={() => setIsThemeSettingsOpen(true)}
            />
          )}
        </React.Suspense>
      )}

      <nav className="bg-white/85  border-b border-slate-200/50 fixed w-full top-0 z-50 shadow-xs transition-all pt-safe">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16 relative w-full">
            <div className="flex-1 flex items-center justify-start">
              <button 
                onClick={() => window.location.reload()}
                className="cursor-pointer hover:opacity-80 transition-opacity flex bg-transparent outline-none border-none p-0"
              >
                <div className="flex items-center gap-2 m-0 p-2 px-3">
                  <div className="bg-sky-500 text-white p-1.5 rounded-lg shadow-sm">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <span className="text-xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-sky-600 to-indigo-600 tracking-tight">
                    TutorFlow
                  </span>
                </div>
              </button>
            </div>
            
            <div 
              ref={navRef}
              className="flex-shrink-0 hidden sm:flex items-center justify-center pointer-events-auto z-20"
            >
              <div 
                className="flex items-center bg-white/80 backdrop-blur-md border border-slate-200/50 rounded-full shadow-sm p-1.5 gap-1 lg:gap-1.5 transition-all duration-300"
              >
                {(() => {
                  const tabsList = [
                    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                    { id: 'students', label: 'Students', icon: Users },
                    { id: 'classes', label: 'Classes & Services', icon: BookOpen },
                    { id: 'homework', label: 'Homework', icon: FileText },
                    { id: 'booking', label: 'Bookings', icon: CalendarCheck },
                    { id: 'finances', label: 'Finances', icon: DongSign },
                    { id: 'salary', label: 'Salary', icon: Banknote },
                    { id: 'personal_finance', label: 'Income/Expense', icon: Wallet },
                  ];

                  return tabsList.map((tab) => {
                    const isActive = activeTab === tab.id;
                    const isHovered = hoveredTabId === tab.id;
                    const isExpanded = isActive || isHovered;
                    
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        onMouseEnter={() => setHoveredTabId(tab.id)}
                        onMouseLeave={() => setHoveredTabId(null)}
                        className={`relative flex items-center rounded-full text-xs lg:text-sm font-bold transition-all duration-300 ease-out cursor-pointer outline-none border-none bg-transparent origin-center hover:scale-[1.12] hover:-translate-y-0.5 active:scale-95 ${
                          isExpanded ? 'px-4 py-2.5' : 'px-3.5 py-2.5'
                        } ${
                          isActive ? 'text-sky-700' : 'text-slate-500 hover:text-slate-800'
                        }`}
                        title={tab.label}
                      >
                        {isActive && (
                          <motion.div
                            layoutId="activeTabPill"
                            className="absolute inset-0 bg-gradient-to-r from-sky-50 to-indigo-50 rounded-full border border-sky-200/50"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          />
                        )}
                        <span className="relative z-10 flex items-center whitespace-nowrap">
                          <tab.icon className="w-4 h-4 shrink-0" />
                          <span 
                            className={`transition-all duration-300 ease-in-out overflow-hidden flex items-center ${
                              isExpanded 
                                ? 'max-w-40 opacity-100 ml-1.5' 
                                : 'max-w-0 opacity-0 pointer-events-none ml-0'
                            }`}
                          >
                            <span>{tab.label}</span>
                          </span>
                        </span>
                      </button>
                    );
                  });
                })()}
              </div>
            </div>
            
            <div className="flex-1 flex items-center justify-end gap-2.5">
              <motion.button
                whileTap={{ scale: 0.92 }}
                whileHover={{ scale: 1.05 }}
                onClick={toggleSound}
                className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all duration-200 cursor-pointer shadow-xs ${
                  soundEnabled 
                    ? 'bg-sky-50/80 border-sky-100 text-sky-600 hover:bg-sky-100/80' 
                    : 'bg-slate-50 border-slate-200/60 text-slate-400 hover:bg-slate-100'
                }`}
                title={soundEnabled ? "Tắt âm thanh" : "Bật âm thanh"}
              >
                {soundEnabled ? (
                  <Volume2 className="w-5 h-5 animate-pulse-once" />
                ) : (
                  <VolumeX className="w-5 h-5" />
                )}
              </motion.button>

              <NotificationMenu 
                notifications={notifications} 
                onConfirm={confirmNotificationPayment} 
                onDelete={deleteNotification}
                onMarkAsRead={markNotificationAsRead}
                onMarkAllAsRead={markAllNotificationsAsRead}
                onDeleteNotificationDoc={deleteNotificationDoc}
                students={students}
                classes={classes}
                onNotificationClick={async (n) => {
                  if (!n.read) {
                    await markNotificationAsRead(n.id);
                  }
                  if (n.route === 'personal_finance' || n.type === 'expense_reminder') {
                    setActiveTab('personal_finance');
                  } else if (n.type?.startsWith('booking_') || n.route === 'booking') {
                    setActiveTab('booking');
                  } else if (n.type === 'homework_submit' || n.type === 'homework_draft') {
                    setActiveTab('homework');
                  } else if (n.type === 'payment') {
                    setActiveTab('finances');
                  }
                }}
              />
              <UserMenu 
                user={user} 
                handleLogout={handleLogout} 
                onViewHistory={() => setIsGlobalHistoryOpen(true)} 
                onOpenArchive={() => { setActiveTab('classes'); setIsArchiveModalOpen(true); }}
                onOpenHomeworkArchive={() => { setActiveTab('homework'); setIsHomeworkArchiveModalOpen(true); }}
                onShowInstallGuide={handleInstallClick}
                onOpenNotificationSettings={() => setIsNotificationSettingsOpen(true)}
                onOpenSoundSettings={() => setIsSoundSettingsOpen(true)}
                onOpenThemeSettings={() => setIsThemeSettingsOpen(true)}
                onOpenAppUpdate={() => setIsAppUpdateModalOpen(true)}
                onOpenExportData={() => setIsExportDataModalOpen(true)}
              />
            </div>
          </div>
        </div>
        
      </nav>

      {/* Floating Capsule Dock (Mobile) */}
      <nav 
        aria-label="Teacher Mobile Navigation"
        className="sm:hidden fixed bottom-[calc(0.85rem+env(safe-area-inset-bottom,0px))] left-2.5 right-2.5 sm:left-4 sm:right-4 max-w-md mx-auto z-50 pointer-events-auto backdrop-blur-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-white/10 shadow-lg shadow-slate-900/5 rounded-full px-2 py-1.5 transition-all"
      >
        <div className="flex items-center justify-between gap-1 w-full py-0.5 px-0.5">
          {(() => {
            const tabsList = [
              { 
                id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, 
                activePill: 'bg-sky-50 text-sky-600 border border-sky-200',
                activeIconColor: 'text-sky-600',
                inactiveColor: 'text-slate-400 hover:text-slate-600'
              },
              { 
                id: 'students', label: 'Students', icon: Users, 
                activePill: 'bg-purple-50 text-purple-600 border border-purple-200',
                activeIconColor: 'text-purple-600',
                inactiveColor: 'text-slate-400 hover:text-slate-600'
              },
              { 
                id: 'classes', label: 'Classes & Services', icon: BookOpen, 
                activePill: 'bg-teal-50 text-teal-600 border border-teal-200',
                activeIconColor: 'text-teal-600',
                inactiveColor: 'text-slate-400 hover:text-slate-600'
              },
              { 
                id: 'homework', label: 'Homework', icon: FileText, 
                activePill: 'bg-amber-50 text-amber-600 border border-amber-200',
                activeIconColor: 'text-amber-600',
                inactiveColor: 'text-slate-400 hover:text-slate-600'
              },
              { 
                id: 'booking', label: 'Bookings', icon: CalendarCheck, 
                activePill: 'bg-emerald-50 text-emerald-600 border border-emerald-200',
                activeIconColor: 'text-emerald-600',
                inactiveColor: 'text-slate-400 hover:text-slate-600'
              },
              { 
                id: 'finances', label: 'Finances', icon: DongSign, 
                activePill: 'bg-indigo-50 text-indigo-600 border border-indigo-200',
                activeIconColor: 'text-indigo-600',
                inactiveColor: 'text-slate-400 hover:text-slate-600'
              },
              { 
                id: 'salary', label: 'Salary', icon: Banknote, 
                activePill: 'bg-violet-50 text-violet-600 border border-violet-200',
                activeIconColor: 'text-violet-600',
                inactiveColor: 'text-slate-400 hover:text-slate-600'
              },
              { 
                id: 'personal_finance', label: 'Income/Expense', icon: Wallet, 
                activePill: 'bg-rose-50 text-rose-500 border border-rose-200',
                activeIconColor: 'text-rose-500',
                inactiveColor: 'text-slate-400 hover:text-slate-600'
              },
            ];

            return tabsList.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className="relative flex items-center justify-center flex-1 max-w-[42px] min-w-0 aspect-square rounded-full transition-all duration-200 outline-none cursor-pointer"
                  title={tab.label}
                  aria-label={tab.label}
                >
                  {/* Sliding active pill indicator (clean, no glow) */}
                  {isActive && (
                    <motion.div
                      layoutId="activeTeacherMobilePill"
                      className={`absolute inset-0 rounded-full ${tab.activePill}`}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  
                  {/* Icon */}
                  <span className={`relative z-10 flex items-center justify-center transition-colors duration-200 ${
                    isActive ? tab.activeIconColor : tab.inactiveColor
                  }`}>
                    <tab.icon className="w-5 h-5 shrink-0" strokeWidth={isActive ? 2.2 : 1.8} />
                  </span>
                </button>
              );
            });
          })()}
        </div>
      </nav>

      <main 
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-[calc(6.5rem+env(safe-area-inset-top,0px))] sm:pt-[calc(7.5rem+env(safe-area-inset-top,0px))] pb-28 select-text"
      >
        {loadingData ? (
          <div className="py-10">
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Skeleton header */}
              <div className="skeleton h-10 w-1/3"></div>
              <div className="skeleton h-5 w-1/2 opacity-60"></div>
              {/* Skeleton stat cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4">
                <div className="skeleton-card h-40"></div>
                <div className="skeleton-card h-40" style={{ animationDelay: '0.15s' }}></div>
                <div className="skeleton-card h-40" style={{ animationDelay: '0.3s' }}></div>
              </div>
              {/* Skeleton chart panels */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4">
                <div className="skeleton-card h-96"></div>
                <div className="skeleton-card h-96" style={{ animationDelay: '0.2s' }}></div>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative overflow-hidden w-full grid" style={{ gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: '1fr' }}>
            {/* Dashboard Tab */}
            {visitedTabs.has('dashboard') && (
              <motion.div
                initial={false}
                animate={{ 
                  opacity: activeTab === 'dashboard' ? 1 : 0, 
                  x: activeTab === 'dashboard' ? 0 : (direction > 0 ? -20 : 20),
                  display: activeTab === 'dashboard' ? 'block' : 'none' 
                }}
                transition={{ 
                  duration: 0.2, 
                  ease: [0.25, 1, 0.5, 1],
                  display: { delay: activeTab === 'dashboard' ? 0 : 0.2 }
                }}
                className="w-full [grid-area:1/1/2/2]"
              >
                  <Dashboard 
                    students={students} 
                    groups={groups}
                    classes={classes} 
                    salarySlips={salarySlips} 
                    setActiveTab={setActiveTab} 
                    displayName={displayName} 
                    addClass={addClass} 
                    updateStudent={updateStudent}
                    themeSettings={themeSettings}
                    setThemeSettings={setThemeSettings}
                    onOpenThemeSettings={() => setIsThemeSettingsOpen(true)}
                  />
                </motion.div>
            )}

            {/* Students Tab */}
            {visitedTabs.has('students') && (
              <motion.div
                initial={false}
                animate={{ 
                  opacity: activeTab === 'students' ? 1 : 0, 
                  x: activeTab === 'students' ? 0 : (direction > 0 ? -20 : 20),
                  display: activeTab === 'students' ? 'block' : 'none' 
                }}
                transition={{ 
                  duration: 0.2, 
                  ease: [0.25, 1, 0.5, 1],
                  display: { delay: activeTab === 'students' ? 0 : 0.2 }
                }}
                className="w-full [grid-area:1/1/2/2]"
              >
                  <React.Suspense fallback={<div className="skeleton-card h-[600px] w-full rounded-3xl" />}>
                    <StudentManagement 
                      students={students} 
                      groups={groups}
                      addGroup={addGroup}
                      updateGroup={updateGroup}
                      deleteGroup={deleteGroup}
                      addStudent={addStudent} 
                      updateStudent={updateStudent} 
                      deleteStudent={deleteStudent} 
                      classes={classes} 
                      markClassesAsPaid={markClassesAsPaid} 
                      themeSettings={themeSettings}
                      setThemeSettings={setThemeSettings}
                      onOpenThemeSettings={() => setIsThemeSettingsOpen(true)}
                    />
                  </React.Suspense>
                </motion.div>
            )}

            {/* Classes Tab */}
            {visitedTabs.has('classes') && (
              <motion.div
                initial={false}
                animate={{ 
                  opacity: activeTab === 'classes' ? 1 : 0, 
                  x: activeTab === 'classes' ? 0 : (direction > 0 ? -20 : 20),
                  display: activeTab === 'classes' ? 'block' : 'none' 
                }}
                transition={{ 
                  duration: 0.2, 
                  ease: [0.25, 1, 0.5, 1],
                  display: { delay: activeTab === 'classes' ? 0 : 0.2 }
                }}
                className="w-full [grid-area:1/1/2/2]"
              >
                  <React.Suspense fallback={<div className="skeleton-card h-[600px] w-full rounded-3xl" />}>
                    <ClassTracker
                      students={students}
                      groups={groups}
                      classes={activeClasses}
                      archivedClasses={archivedClasses}
                      isArchiveModalOpen={isArchiveModalOpen}
                      onCloseArchiveModal={() => setIsArchiveModalOpen(false)} 
                      addClass={addClass} 
                      updateClass={updateClass} 
                      deleteClass={deleteClass} 
                      themeSettings={themeSettings}
                      setThemeSettings={setThemeSettings}
                      onOpenThemeSettings={() => setIsThemeSettingsOpen(true)}
                    />
                  </React.Suspense>
                </motion.div>
            )}

            {/* Homework Tab */}
            {visitedTabs.has('homework') && (
              <motion.div
                initial={false}
                animate={{ 
                  opacity: activeTab === 'homework' ? 1 : 0, 
                  x: activeTab === 'homework' ? 0 : (direction > 0 ? -20 : 20),
                  display: activeTab === 'homework' ? 'block' : 'none' 
                }}
                transition={{ 
                  duration: 0.2, 
                  ease: [0.25, 1, 0.5, 1],
                  display: { delay: activeTab === 'homework' ? 0 : 0.2 }
                }}
                className="w-full [grid-area:1/1/2/2]"
              >
                  <React.Suspense fallback={<div className="skeleton-card h-[600px] w-full rounded-3xl" />}>
                    <HomeworkManagement 
                      students={students} 
                      classes={classes} 
                      updateClass={updateClass} 
                      addClass={addClass} 
                      themeSettings={themeSettings}
                      setThemeSettings={setThemeSettings}
                      onOpenThemeSettings={() => setIsThemeSettingsOpen(true)}
                      isHomeworkArchiveModalOpen={isHomeworkArchiveModalOpen}
                      onCloseHomeworkArchiveModal={() => setIsHomeworkArchiveModalOpen(false)}
                    />
                  </React.Suspense>
                </motion.div>
            )}

            {/* Booking Tab */}
            {visitedTabs.has('booking') && (
              <motion.div
                initial={false}
                animate={{ 
                  opacity: activeTab === 'booking' ? 1 : 0, 
                  x: activeTab === 'booking' ? 0 : (direction > 0 ? -20 : 20),
                  display: activeTab === 'booking' ? 'block' : 'none' 
                }}
                transition={{ 
                  duration: 0.2, 
                  ease: [0.25, 1, 0.5, 1],
                  display: { delay: activeTab === 'booking' ? 0 : 0.2 }
                }}
                className="w-full [grid-area:1/1/2/2]"
              >
                <React.Suspense fallback={<div className="skeleton-card h-[600px] w-full rounded-3xl" />}>
                  <BookingManager 
                    tutorId={user?.uid || ''} 
                    tutorName={displayName || user?.displayName || 'Giáo viên'} 
                    students={students}
                  />
                </React.Suspense>
              </motion.div>
            )}

            {/* Finances Tab */}
            {visitedTabs.has('finances') && (
              <motion.div
                initial={false}
                animate={{ 
                  opacity: activeTab === 'finances' ? 1 : 0, 
                  x: activeTab === 'finances' ? 0 : (direction > 0 ? -20 : 20),
                  display: activeTab === 'finances' ? 'block' : 'none' 
                }}
                transition={{ 
                  duration: 0.2, 
                  ease: [0.25, 1, 0.5, 1],
                  display: { delay: activeTab === 'finances' ? 0 : 0.2 }
                }}
                className="w-full [grid-area:1/1/2/2]"
              >
                  <React.Suspense fallback={<div className="skeleton-card h-[600px] w-full rounded-3xl" />}>
                    <FinancialTracking 
                      students={students} 
                      classes={classes} 
                      markClassesAsPaid={markClassesAsPaid} 
                      undoLastPayment={undoLastPayment} 
                      themeSettings={themeSettings}
                      setThemeSettings={setThemeSettings}
                      onOpenThemeSettings={() => setIsThemeSettingsOpen(true)}
                    />
                  </React.Suspense>
                </motion.div>
            )}

            {/* Salary Tab */}
            {visitedTabs.has('salary') && (
              <motion.div
                initial={false}
                animate={{ 
                  opacity: activeTab === 'salary' ? 1 : 0, 
                  x: activeTab === 'salary' ? 0 : (direction > 0 ? -20 : 20),
                  display: activeTab === 'salary' ? 'block' : 'none' 
                }}
                transition={{ 
                  duration: 0.2, 
                  ease: [0.25, 1, 0.5, 1],
                  display: { delay: activeTab === 'salary' ? 0 : 0.2 }
                }}
                className="w-full [grid-area:1/1/2/2]"
              >
                  <React.Suspense fallback={<div className="skeleton-card h-[600px] w-full rounded-3xl" />}>
                    <SalaryTracker 
                      salarySlips={salarySlips} 
                      addSalarySlip={addSalarySlip} 
                      updateSalarySlip={updateSalarySlip} 
                      deleteSalarySlip={deleteSalarySlip} 
                      themeSettings={themeSettings}
                      setThemeSettings={setThemeSettings}
                      onOpenThemeSettings={() => setIsThemeSettingsOpen(true)}
                    />
                  </React.Suspense>
                </motion.div>
            )}

            {/* Personal Finance Tab */}
            {visitedTabs.has('personal_finance') && (
              <motion.div
                initial={false}
                animate={{ 
                  opacity: activeTab === 'personal_finance' ? 1 : 0, 
                  x: activeTab === 'personal_finance' ? 0 : (direction > 0 ? -20 : 20),
                  display: activeTab === 'personal_finance' ? 'block' : 'none' 
                }}
                transition={{ 
                  duration: 0.2, 
                  ease: [0.25, 1, 0.5, 1],
                  display: { delay: activeTab === 'personal_finance' ? 0 : 0.2 }
                }}
                className="w-full [grid-area:1/1/2/2]"
              >
                  <React.Suspense fallback={<div className="skeleton-card h-[600px] w-full rounded-3xl" />}>
                    <PersonalFinance 
                      transactions={transactions}
                      financeHistory={financeHistory}
                      goals={goals}
                      initialBalance={initialBalance}
                      addTransaction={addTransaction}
                      deleteTransaction={deleteTransaction}
                      addGoal={addGoal}
                      updateGoal={updateGoal}
                      deleteGoal={deleteGoal}
                      updateInitialBalance={updateInitialBalance}
                      consolidateAndResetBalance={consolidateAndResetBalance}
                      deleteFinanceHistory={deleteFinanceHistory}
                      themeSettings={themeSettings}
                      setThemeSettings={setThemeSettings}
                      onOpenThemeSettings={() => setIsThemeSettingsOpen(true)}
                    />
                  </React.Suspense>
                </motion.div>
            )}
          </div>
        )}

        {/* Theme Settings & Storage Modal */}
        {isThemeSettingsOpen && (
          <React.Suspense fallback={null}>
            <ThemeSettingsModal 
              isOpen={isThemeSettingsOpen} 
              onClose={() => setIsThemeSettingsOpen(false)} 
              themeSettings={themeSettings} 
              setThemeSettings={setThemeSettings} 
              onExportData={() => setIsExportDataModalOpen(true)}
            />
          </React.Suspense>
        )}

        {/* Apple & Desktop Widget Guide Modal */}
        {showInstallGuide && (
          <React.Suspense fallback={null}>
            <PwaWidgetGuideModal 
              isOpen={showInstallGuide} 
              onClose={() => setShowInstallGuide(false)} 
              students={students} 
              classes={classes} 
            />
          </React.Suspense>
        )}

        {/* Version Footer */}
        <footer className="mt-16 pt-6 border-t border-slate-100/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold text-slate-400">
          <p>© 2026 TutorFlow. All rights reserved.</p>
          <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-50 border border-slate-100 rounded-full select-none text-slate-500 hover:bg-slate-100 hover:text-slate-600 transition-all">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Version v1.32.4</span>
          </div>
        </footer>
      </main>

      {/* Global Theme Modal */}
      {/* Global History Modal */}
      <Modal 
        isOpen={isGlobalHistoryOpen} 
        onClose={() => setIsGlobalHistoryOpen(false)} 
        maxWidth="5xl" 
        title="Transaction History"
      >
        <div className="mb-4">
          {financeHistory.length > 0 ? (
            <React.Suspense fallback={<div className="p-8 text-center text-slate-400">Loading history...</div>}>
              <FinanceHistory financeHistory={financeHistory} deleteFinanceHistory={deleteFinanceHistory} />
            </React.Suspense>
          ) : (
            <div className="text-center py-20 bg-sky-50/50 rounded-[32px] border border-sky-100/50 shadow-inner">
              <History className="w-16 h-16 text-sky-200 mx-auto mb-4" />
              <p className="text-sky-800 font-medium text-lg">No transaction history yet.</p>
              <p className="text-sky-600/70 mt-1">History will appear when you confirm tuition collection.</p>
            </div>
          )}
        </div>
      </Modal>

      {isNotificationSettingsOpen && (
        <React.Suspense fallback={null}>
          <NotificationSettingsModal
            isOpen={isNotificationSettingsOpen}
            onClose={() => setIsNotificationSettingsOpen(false)}
            onSendImmediateTest={sendImmediateExpenseReminder}
          />
        </React.Suspense>
      )}

      {isAppUpdateModalOpen && (
        <React.Suspense fallback={null}>
          <AppUpdateModal
            isOpen={isAppUpdateModalOpen}
            onClose={() => setIsAppUpdateModalOpen(false)}
            tutorId={user?.uid}
          />
        </React.Suspense>
      )}

      <AnimatePresence>
        {isSoundSettingsOpen && (
          <React.Suspense fallback={null}>
            <SoundSettingsModal onClose={() => setIsSoundSettingsOpen(false)} />
          </React.Suspense>
        )}
      </AnimatePresence>

      {/* Export Account Data to Excel Modal */}
      {isExportDataModalOpen && (
        <React.Suspense fallback={null}>
          <ExportDataModal
            isOpen={isExportDataModalOpen}
            onClose={() => setIsExportDataModalOpen(false)}
            user={user}
            students={students}
            classes={classes}
            groups={groups}
            transactions={transactions}
            financeHistory={financeHistory}
            salarySlips={salarySlips}
            goals={goals}
            initialBalance={initialBalance}
          />
        </React.Suspense>
      )}


      {/* Global Loading Overlay */}
      {isProcessing && (
        <div id="loading-overlay" className="fixed inset-0 z-[120] flex items-center justify-center bg-sky-900/20 ">
          <div className="flex flex-col items-center bg-white/80 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/60 ">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-sky-200 border-b-sky-600 mb-4"></div>
            <span className="text-sky-950 font-bold tracking-tight">Processing...</span>
          </div>
        </div>
      )}

      {/* Embedded High-end cursor track light */}
    </div>
    </>
  );
}

