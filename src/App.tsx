import { resolveChunkedQuizzes } from './lib/utils';
import { NotificationMenu } from "./components/layout/NotificationMenu";
import { UserMenu } from "./components/layout/UserMenu";
import Onboarding from "./components/Onboarding";
import { TabButton, MobileTabButton } from "./components/ui/TabButton";
import { DongSign } from "./components/ui/DongSign";
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Student, ClassSession, Transaction, Goal, FinanceHistoryRecord, SalarySlip, parseDateSafe } from './types';
import { Users, BookOpen, LayoutDashboard, LogOut, Wallet, History, Banknote, ChevronDown, X, Image as ImageIcon, Play, Pause, FileText, Bell, BellOff, Check, Lock, Smartphone, Plus, ArrowUpFromLine, MoreVertical, Download, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { soundEffects } from './utils/soundEffects';
import { auth, db, setCachedAccessToken } from './firebase';
import { onAuthStateChanged, signOut, User, updatePassword } from 'firebase/auth';
import { collection, getDocs, doc, setDoc, deleteDoc, writeBatch, deleteField, getDoc, onSnapshot, query, orderBy, addDoc } from 'firebase/firestore';
import { Toaster, toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { useSystemNotifications } from './hooks/useSystemNotifications';

// Eagerly loaded components for better performance
import Dashboard from './components/Dashboard';

// Lazy loaded components to reduce initial bundle size
const StudentManagement = React.lazy(() => import('./components/StudentManagement'));
const ClassTracker = React.lazy(() => import('./components/ClassTracker'));
const HomeworkManagement = React.lazy(() => import('./components/HomeworkManagement'));
const FinancialTracking = React.lazy(() => import('./components/FinancialTracking'));
const SalaryTracker = React.lazy(() => import('./components/SalaryTracker'));
const PersonalFinance = React.lazy(() => import('./components/PersonalFinance'));

import Login from './components/Login';
import LandingPage from './components/LandingPage';

import { Button } from './components/ui/Button';
import { Input } from './components/ui/Input';
import { Modal } from './components/ui/Modal';
import FinanceHistory from './components/FinanceHistory';
import NotificationSettingsModal from './components/NotificationSettingsModal';
import { SoundSettingsModal } from './components/SoundSettingsModal';
import { ThemeSettingsModal, ThemeSettings } from './components/ThemeSettingsModal';
import { AppUpdateModal } from './components/AppUpdateModal';
import Fireworks from './components/dashboard/Fireworks';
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


const tabOrder = ['dashboard', 'students', 'classes', 'homework', 'finances', 'salary', 'personal_finance'];

export default function App() {
  const [soundEnabled, setSoundEnabled] = useState(soundEffects.isEnabled());
  const [isSoundSettingsOpen, setIsSoundSettingsOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState<string>('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [showSplash, setShowSplash] = useState(true);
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
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => setFontLoaded(true))
        .catch(() => setFontLoaded(true));
    } else {
      setFontLoaded(true);
    }
  }, []);
  
  useEffect(() => {
    // Thiết lập thời gian tối thiểu 2 giây
    minTimerRef.current = setTimeout(() => {
      setMinTimeElapsed(true);
    }, 2000);

    // Thiết lập thời gian tối đa 4 giây (fallback)
    maxTimerRef.current = setTimeout(() => {
      setShowSplash(false);
    }, 4000);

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
  
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassSession[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [financeHistory, setFinanceHistory] = useState<FinanceHistoryRecord[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [salarySlips, setSalarySlips] = useState<SalarySlip[]>([]);
  const [initialBalance, setInitialBalance] = useState<{ cash: number; banking: number }>({ cash: 0, banking: 0 });
  const [notifications, setNotifications] = useState<any[]>([]);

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
  
  const [activeTab, setActiveTabState] = useState('dashboard');
  const [visitedTabs, setVisitedTabs] = useState<Set<string>>(new Set(['dashboard']));
  const [direction, setDirection] = useState(1); // 1 = forward, -1 = backward

  const setActiveTab = useCallback((newTab: string | ((prev: string) => string)) => {
    soundEffects.playTab();
    setActiveTabState((prevActive) => {
      const resolvedTab = typeof newTab === 'function' ? newTab(prevActive) : newTab;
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
      
      return resolvedTab;
    });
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
  const [isNotificationSettingsOpen, setIsNotificationSettingsOpen] = useState(false);
  const [isAppUpdateModalOpen, setIsAppUpdateModalOpen] = useState(false);
  const [isThemeSettingsOpen, setIsThemeSettingsOpen] = useState(false);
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
  const [loadingData, setLoadingData] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const showLoading = () => setIsProcessing(true);
  const hideLoading = () => setIsProcessing(false);

  useEffect(() => {
    // Dự phòng 4.5 giây để tránh ứng dụng bị kẹt màn hình tải vô hạn trên mobile webview/webview cũ
    const authTimeout = setTimeout(() => {
      console.warn("Firebase Auth listener timed out. Forcing loadingAuth to false.");
      setLoadingAuth(false);
    }, 4500);

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      clearTimeout(authTimeout);
      setUser(currentUser);
      if (!currentUser) {
        setCachedAccessToken(null);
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
      fetchData(user.uid);
    } else {
      setStudents([]);
      setClasses([]);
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
      setNotifications(data);
    }, (error) => {
      console.error("Error watching notifications:", error);
    });
    return () => unsubscribe();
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

      try {
        // Let's check if this notification already exists
        const notifRef = doc(db, `users/${user.uid}/notifications`, uniqueId);
        const notifSnap = await getDoc(notifRef);

        if (!notifSnap.exists()) {
          // It doesn't exist, so create it!
          await setDoc(notifRef, {
            type: 'expense_reminder',
            studentName: 'Hệ thống',
            message: `Đã đến lúc (${currentHour}h) cập nhật chi tiêu hôm nay của bạn! Nhấn vào đây để cập nhật ngay.`,
            timestamp: now.toISOString(),
            read: false,
            route: 'personal_finance'
          });
        }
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

  const fetchData = async (uid: string) => {
    setLoadingData(true);
    try {
      console.log('Fetching data for user:', uid);
      const [studentsSnap, classesSnap, transactionsSnap, historySnap, goalsSnap, salarySlipsSnap, settingsSnap, profileSnap] = await Promise.all([
        getDocs(collection(db, `users/${uid}/students`)).catch(e => { console.error('Error fetching students:', e); throw e; }),
        getDocs(collection(db, `users/${uid}/classes`)).catch(e => { console.error('Error fetching classes:', e); throw e; }),
        getDocs(collection(db, `users/${uid}/transactions`)).catch(e => { console.error('Error fetching transactions:', e); throw e; }),
        getDocs(collection(db, `users/${uid}/financeHistory`)).catch(e => { console.error('Error fetching financeHistory:', e); throw e; }),
        getDocs(collection(db, `users/${uid}/goals`)).catch(e => { console.error('Error fetching goals:', e); throw e; }),
        getDocs(collection(db, `users/${uid}/salarySlips`)).catch(e => { console.error('Error fetching salarySlips:', e); throw e; }),
        getDoc(doc(db, `users/${uid}/settings/finance`)).catch(e => { console.error('Error fetching settings/finance:', e); throw e; }),
        getDoc(doc(db, `users/${uid}/profile/info`)).catch(e => { console.error('Error fetching profile/info:', e); throw e; })
      ]);
      console.log('Successfully fetched all data snaps');
      
      if (profileSnap.exists()) {
        setDisplayName(profileSnap.data().displayName || '');
        setShowOnboarding(false);
      } else {
        setShowOnboarding(true);
      }
      const studentsData = studentsSnap.docs.map(doc => doc.data() as Student);
      let classesData = classesSnap.docs.map(doc => doc.data() as ClassSession);
      
      // Resolve chunked quizzes
      classesData = await resolveChunkedQuizzes(classesData, uid, db, getDocs, collection);

      const transactionsData = transactionsSnap.docs.map(doc => doc.data() as Transaction);
      const historyData = historySnap.docs.map(doc => doc.data() as FinanceHistoryRecord);
      const goalsData = goalsSnap.docs.map(doc => doc.data() as Goal);
      const salarySlipsData = salarySlipsSnap.docs.map(doc => doc.data() as SalarySlip);
      const settingsData = settingsSnap.exists() ? settingsSnap.data() : { initialBalance: { cash: 0, banking: 0 } };
      
      setStudents(studentsData);
      setClasses(classesData);
      setTransactions(transactionsData);
      setFinanceHistory(historyData);
      setGoals(goalsData);
      setSalarySlips(salarySlipsData);
      setInitialBalance(settingsData.initialBalance || { cash: 0, banking: 0 });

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
    }
  };

  const handleLogout = async () => {
    try {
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
      setStudents(prev => [...prev, student]);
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
      setStudents(prev => prev.map(s => s.id === student.id ? student : s));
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
      setStudents(prev => prev.filter(s => s.id !== id));
      toast.success('Student deleted');
    } catch (error) {
      console.error("Error deleting student:", error);
      toast.error('An error occurred while deleting student');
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
      setClasses(prev => [cleanCls, ...prev]);
      toast.success('Class added successfully');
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
      setClasses(prev => prev.map(c => c.id === cls.id ? cleanCls : c));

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

      toast.success('Class updated successfully');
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
      setClasses(prev => prev.filter(c => c.id !== id));
      toast.success('Class deleted');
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
      toast.success('Payment confirmed');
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
      toast.success('Transaction history deleted and related payment reversed');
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
      toast.success('Last payment reversed');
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
      await setDoc(doc(db, `users/${user.uid}/profile/info`), { displayName: name });
      setDisplayName(name);
      setShowOnboarding(false);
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
    return <LandingPage onStartLogin={() => setIsLoggingIn(true)} />;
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
              <div className="bg-sky-500 text-white p-4 rounded-2xl shadow-lg mb-6 ring-4 ring-sky-100 relative">
                <motion.div
                  animate={{ 
                    rotate: [0, 10, -10, 0],
                    scale: [1, 1.1, 1]
                  }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                >
                  <Wallet className="w-12 h-12" />
                </motion.div>
                <div className="absolute inset-0 bg-sky-400  opacity-50 -z-10 rounded-full"></div>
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

      <div className={`min-h-screen text-slate-900 font-sans relative ${themeSettings.activeThemeId === 'national-day' ? 'bg-transparent' : 'bg-slate-50'}`}>
      <Toaster position="top-center" richColors theme="light" />

      {/* Global Theme Backgrounds */}
      {themeSettings.activeThemeId === 'national-day' && (
        <>
          <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-[#da251d]">
            <div className="absolute inset-0 flex items-center justify-center">
              <SharpStar className="w-[120vw] h-[120vw] sm:w-[80vw] sm:h-[80vw] max-w-[1000px] max-h-[1000px] text-[#ffff00] fill-[#ffff00] opacity-30 animate-pulse will-change-[opacity]" style={{ animationDuration: '4s' }} />
            </div>
          </div>
          {themeSettings.enableFireworks === true && <Fireworks zIndex={40} />}
        </>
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
                            className="absolute inset-0 bg-gradient-to-r from-sky-50 to-indigo-50 rounded-full border border-sky-200/50 shadow-[0_2px_12px_rgba(14,165,233,0.08)]"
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
                  if (n.route === 'personal_finance') {
                    setActiveTab('personal_finance');
                  }
                }}
              />
              <UserMenu 
                user={user} 
                handleLogout={handleLogout} 
                onViewHistory={() => setIsGlobalHistoryOpen(true)} 
                onOpenArchive={() => { setActiveTab('classes'); setIsArchiveModalOpen(true); }}
                onShowInstallGuide={handleInstallClick}
                onOpenNotificationSettings={() => setIsNotificationSettingsOpen(true)}
                onOpenSoundSettings={() => setIsSoundSettingsOpen(true)}
                onOpenThemeSettings={() => setIsThemeSettingsOpen(true)}
                onOpenAppUpdate={() => setIsAppUpdateModalOpen(true)}
              />
            </div>
          </div>
        </div>
        
      </nav>

      {/* Mobile Bottom Navigation Bar */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 px-2 py-3 pb-6 shadow-[0_-10px_30px_rgba(0,0,0,0.05)] flex items-center justify-around gap-1.5">
        {(() => {
          const tabsList = [
            { 
              id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, 
              inactiveClasses: 'bg-rose-50 text-rose-500 border-rose-200 shadow-[0_3px_0_0_#fecdd3]',
              activeClasses: 'bg-rose-500 text-white border-rose-600 shadow-[0_4px_0_0_#e11d48] -translate-y-1 mb-1' 
            },
            { 
              id: 'students', label: 'Students', icon: Users, 
              inactiveClasses: 'bg-amber-50 text-amber-500 border-amber-200 shadow-[0_3px_0_0_#fde68a]',
              activeClasses: 'bg-amber-500 text-white border-amber-600 shadow-[0_4px_0_0_#d97706] -translate-y-1 mb-1' 
            },
            { 
              id: 'classes', label: 'Classes & Services', icon: BookOpen, 
              inactiveClasses: 'bg-emerald-50 text-emerald-500 border-emerald-200 shadow-[0_3px_0_0_#a7f3d0]',
              activeClasses: 'bg-emerald-500 text-white border-emerald-600 shadow-[0_4px_0_0_#059669] -translate-y-1 mb-1' 
            },
            { 
              id: 'homework', label: 'Homework', icon: FileText, 
              inactiveClasses: 'bg-sky-50 text-sky-500 border-sky-200 shadow-[0_3px_0_0_#bae6fd]',
              activeClasses: 'bg-sky-500 text-white border-sky-600 shadow-[0_4px_0_0_#0284c7] -translate-y-1 mb-1' 
            },
            { 
              id: 'finances', label: 'Finances', icon: DongSign, 
              inactiveClasses: 'bg-indigo-50 text-indigo-500 border-indigo-200 shadow-[0_3px_0_0_#c7d2fe]',
              activeClasses: 'bg-indigo-500 text-white border-indigo-600 shadow-[0_4px_0_0_#4f46e5] -translate-y-1 mb-1' 
            },
            { 
              id: 'salary', label: 'Salary', icon: Banknote, 
              inactiveClasses: 'bg-purple-50 text-purple-500 border-purple-200 shadow-[0_3px_0_0_#e9d5ff]',
              activeClasses: 'bg-purple-500 text-white border-purple-600 shadow-[0_4px_0_0_#9333ea] -translate-y-1 mb-1' 
            },
            { 
              id: 'personal_finance', label: 'Income/Expense', icon: Wallet, 
              inactiveClasses: 'bg-pink-50 text-pink-500 border-pink-200 shadow-[0_3px_0_0_#fbcfe8]',
              activeClasses: 'bg-pink-500 text-white border-pink-600 shadow-[0_4px_0_0_#db2777] -translate-y-1 mb-1' 
            },
          ];

          return tabsList.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center justify-center rounded-[14px] transition-all duration-200 active:scale-95 outline-none border-2 p-2.5 flex-1 min-w-[42px] max-w-[50px] ${
                  isActive ? tab.activeClasses : tab.inactiveClasses
                }`}
                title={tab.label}
              >
                <span className="relative z-10 flex items-center justify-center">
                  <tab.icon className="w-[22px] h-[22px]" strokeWidth={isActive ? 2.5 : 2} />
                </span>
              </button>
            );
          });
        })()}
      </div>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-[calc(6.5rem+env(safe-area-inset-top,0px))] sm:pt-[calc(7.5rem+env(safe-area-inset-top,0px))] pb-28">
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
                animate={{ opacity: activeTab === 'dashboard' ? 1 : 0, display: activeTab === 'dashboard' ? 'block' : 'none' }}
                transition={{ 
                  duration: 0.25, 
                  ease: "easeInOut",
                  display: { delay: activeTab === 'dashboard' ? 0 : 0.25 }
                }}
                className="w-full [grid-area:1/1/2/2]"
              >
                  <Dashboard 
                    students={students} 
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
                animate={{ opacity: activeTab === 'students' ? 1 : 0, display: activeTab === 'students' ? 'block' : 'none' }}
                transition={{ 
                  duration: 0.25, 
                  ease: "easeInOut",
                  display: { delay: activeTab === 'students' ? 0 : 0.25 }
                }}
                className="w-full [grid-area:1/1/2/2]"
              >
                  <React.Suspense fallback={<div className="skeleton-card h-[600px] w-full rounded-3xl" />}>
                    <StudentManagement 
                      students={students} 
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
                animate={{ opacity: activeTab === 'classes' ? 1 : 0, display: activeTab === 'classes' ? 'block' : 'none' }}
                transition={{ 
                  duration: 0.25, 
                  ease: "easeInOut",
                  display: { delay: activeTab === 'classes' ? 0 : 0.25 }
                }}
                className="w-full [grid-area:1/1/2/2]"
              >
                  <React.Suspense fallback={<div className="skeleton-card h-[600px] w-full rounded-3xl" />}>
                    <ClassTracker
                      students={students}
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
                animate={{ opacity: activeTab === 'homework' ? 1 : 0, display: activeTab === 'homework' ? 'block' : 'none' }}
                transition={{ 
                  duration: 0.25, 
                  ease: "easeInOut",
                  display: { delay: activeTab === 'homework' ? 0 : 0.25 }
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
                    />
                  </React.Suspense>
                </motion.div>
            )}

            {/* Finances Tab */}
            {visitedTabs.has('finances') && (
              <motion.div
                initial={false}
                animate={{ opacity: activeTab === 'finances' ? 1 : 0, display: activeTab === 'finances' ? 'block' : 'none' }}
                transition={{ 
                  duration: 0.25, 
                  ease: "easeInOut",
                  display: { delay: activeTab === 'finances' ? 0 : 0.25 }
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
                animate={{ opacity: activeTab === 'salary' ? 1 : 0, display: activeTab === 'salary' ? 'block' : 'none' }}
                transition={{ 
                  duration: 0.25, 
                  ease: "easeInOut",
                  display: { delay: activeTab === 'salary' ? 0 : 0.25 }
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
                animate={{ opacity: activeTab === 'personal_finance' ? 1 : 0, display: activeTab === 'personal_finance' ? 'block' : 'none' }}
                transition={{ 
                  duration: 0.25, 
                  ease: "easeInOut",
                  display: { delay: activeTab === 'personal_finance' ? 0 : 0.25 }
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
        <ThemeSettingsModal 
          isOpen={isThemeSettingsOpen} 
          onClose={() => setIsThemeSettingsOpen(false)} 
          themeSettings={themeSettings} 
          setThemeSettings={setThemeSettings} 
        />

        {/* Guide Modal to Add to Home Screen (Ghim màn hình chính) */}
        <AnimatePresence>
          {showInstallGuide && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-950/40 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto"
              onClick={() => setShowInstallGuide(false)}
            >
              <motion.div
                initial={{ scale: 0.95, y: 15, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                exit={{ scale: 0.95, y: 15, opacity: 0 }}
                transition={{ type: "spring", duration: 0.45 }}
                className="bg-white rounded-[28px] max-w-lg w-full shadow-[0_24px_50px_rgba(0,0,0,0.12)] border border-slate-100 overflow-hidden text-left flex flex-col my-8"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header */}
                <div className="p-6 bg-gradient-to-tr from-sky-50 to-indigo-50/70 border-b border-slate-100/80 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center border border-sky-200/50">
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-base text-slate-900">Ghim vào Màn hình chính</h3>
                      <p className="text-xs text-slate-500 font-medium">Trải nghiệm cổng Quản lý như một ứng dụng thực thụ</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowInstallGuide(false)}
                    className="p-2 hover:bg-slate-200/50 text-slate-400 hover:text-slate-600 rounded-full transition-all border-none bg-transparent cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Body */}
                <div className="p-6 space-y-5">
                  {/* Custom system tabs */}
                  <div className="grid grid-cols-3 gap-1 bg-slate-100/80 p-1 rounded-2xl">
                    {[
                      { id: 'ios', label: 'iPhone/iPad' },
                      { id: 'android', label: 'Android' },
                      { id: 'desktop', label: 'Máy tính' }
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setInstallActiveTab(tab.id as any)}
                        className={`py-2 px-3 text-xs font-bold rounded-xl transition-all cursor-pointer border-none ${
                          installActiveTab === tab.id 
                            ? 'bg-white text-sky-600 shadow-xs' 
                            : 'text-slate-500 hover:text-slate-800 bg-transparent'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Steps Description based on current system */}
                  <div className="bg-slate-50/50 rounded-2xl p-5 border border-slate-100">
                    {installActiveTab === 'ios' && (
                      <div className="space-y-4">
                        <p className="text-xs text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-lg font-bold border border-indigo-100/50 inline-block">
                          Dành cho trình duyệt Safari trên iOS
                        </p>
                        <div className="space-y-3.5 text-xs text-slate-600 leading-relaxed">
                          <div className="flex gap-3">
                            <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">1</span>
                            <p>Mở trang web này bằng trình duyệt <strong className="text-slate-800">Safari</strong> trên iPhone/iPad của bạn.</p>
                          </div>
                          <div className="flex gap-3">
                            <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">2</span>
                            <p>Nhấp vào nút <strong className="text-slate-800">Chia sẻ</strong> <ArrowUpFromLine className="w-4 h-4 text-sky-500 inline mx-0.5" /> ở thanh công cụ dưới màn hình.</p>
                          </div>
                          <div className="flex gap-3">
                            <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">3</span>
                            <p>Cuộn xuống và chọn <strong className="text-slate-800">"Thêm vào MH chính" (Add to Home Screen)</strong> <Plus className="w-4 h-4 text-slate-700 inline mx-0.5 bg-slate-200 rounded p-0.5" />.</p>
                          </div>
                          <div className="flex gap-3">
                            <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">4</span>
                            <p>Chọn <strong className="text-slate-800">"Thêm" (Add)</strong> ở góc trên bên phải để hoàn tất ghim ứng dụng.</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {installActiveTab === 'android' && (
                      <div className="space-y-4">
                        <p className="text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg font-bold border border-emerald-100/50 inline-block">
                          Dành cho trình duyệt Chrome trên Android
                        </p>
                        <div className="space-y-3.5 text-xs text-slate-600 leading-relaxed">
                          <div className="flex gap-3">
                            <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">1</span>
                            <p>Mở trang web bằng trình duyệt <strong className="text-slate-800">Chrome</strong> trên điện thoại Android của bạn.</p>
                          </div>
                          <div className="flex gap-3">
                            <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">2</span>
                            <p>Nhấp vào biểu tượng <strong className="text-slate-800">3 dấu chấm</strong> <MoreVertical className="w-4 h-4 text-slate-600 inline mx-0.5" /> ở góc phải phía trên.</p>
                          </div>
                          <div className="flex gap-3">
                            <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">3</span>
                            <p>Chọn <strong className="text-slate-800">"Thêm vào Màn hình chính"</strong> hoặc <strong className="text-slate-800">"Cài đặt ứng dụng"</strong> <Download className="w-4 h-4 text-slate-600 inline mx-0.5" />.</p>
                          </div>
                          <div className="flex gap-3">
                            <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">4</span>
                            <p>Nhấn <strong className="text-slate-800">Xác nhận / Cài đặt</strong> để hệ thống tự động ghim biểu tượng ra màn hình.</p>
                          </div>
                        </div>

                        {deferredPrompt && (
                          <div className="pt-3 border-t border-slate-100 flex justify-center">
                            <button
                              onClick={() => {
                                setShowInstallGuide(false);
                                handleInstallClick();
                              }}
                              className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-bold rounded-xl text-xs shadow-md shadow-sky-500/10 hover:shadow-lg transition-all border-none cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Cài đặt nhanh tự động ngay
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {installActiveTab === 'desktop' && (
                      <div className="space-y-4">
                        <p className="text-xs text-sky-700 bg-sky-50 px-3 py-1.5 rounded-lg font-bold border border-sky-100/50 inline-block">
                          Dành cho máy tính (Chrome, Edge, Cốc Cốc)
                        </p>
                        <div className="space-y-3.5 text-xs text-slate-600 leading-relaxed">
                          <div className="flex gap-3">
                            <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">1</span>
                            <p>Click biểu tượng <strong className="text-slate-800">Cài đặt ứng dụng</strong> (hình chiếc máy tính có mũi tên tải xuống) trên thanh địa chỉ.</p>
                          </div>
                          <div className="flex gap-3">
                            <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">2</span>
                            <p>Hoặc nhấp vào <strong className="text-slate-800">3 dấu chấm cài đặt</strong> ở góc trên bên phải trình duyệt.</p>
                          </div>
                          <div className="flex gap-3">
                            <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">3</span>
                            <p>Chọn <strong className="text-slate-800">"Lưu và chia sẻ" (Save and Share)</strong> &gt; <strong className="text-slate-800">"Cài đặt ứng dụng TutorFlow..."</strong>.</p>
                          </div>
                          <div className="flex gap-3">
                            <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">4</span>
                            <p>Bấm nút <strong className="text-slate-800">Cài đặt (Install)</strong> trong popup hiện ra.</p>
                          </div>
                        </div>

                        {deferredPrompt && (
                          <div className="pt-3 border-t border-slate-100 flex justify-center">
                            <button
                              onClick={() => {
                                setShowInstallGuide(false);
                                handleInstallClick();
                              }}
                              className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-bold rounded-xl text-xs shadow-md shadow-sky-500/10 hover:shadow-lg transition-all border-none cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Cài đặt nhanh tự động ngay
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Additional advice */}
                  <div className="p-4 bg-sky-50/40 rounded-2xl border border-sky-100/50 flex gap-3 text-xs text-sky-800">
                    <Sparkles className="w-5 h-5 text-sky-500 shrink-0" />
                    <p className="leading-relaxed">
                      Sau khi ghim, bạn có thể click vào biểu tượng <strong className="text-sky-900">TutorFlow</strong> trực tiếp ngoài màn hình để mở cổng quản lý ngay lập tức mà không cần nhập địa chỉ web nữa!
                    </p>
                  </div>
                </div>

                {/* Footer */}
                <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowInstallGuide(false)}
                    className="px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl transition-all cursor-pointer border-none"
                  >
                    Đã hiểu
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Version Footer */}
        <footer className="mt-16 pt-6 border-t border-slate-100/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold text-slate-400">
          <p>© 2026 TutorFlow. Tất cả quyền lợi được bảo lưu.</p>
          <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-50 border border-slate-100 rounded-full select-none text-slate-500 hover:bg-slate-100 hover:text-slate-600 transition-all">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Version v1.19.3</span>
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
            <FinanceHistory financeHistory={financeHistory} deleteFinanceHistory={deleteFinanceHistory} />
          ) : (
            <div className="text-center py-20 bg-sky-50/50 rounded-[32px] border border-sky-100/50 shadow-inner">
              <History className="w-16 h-16 text-sky-200 mx-auto mb-4" />
              <p className="text-sky-800 font-medium text-lg">No transaction history yet.</p>
              <p className="text-sky-600/70 mt-1">History will appear when you confirm tuition collection.</p>
            </div>
          )}
        </div>
      </Modal>

      <NotificationSettingsModal
        isOpen={isNotificationSettingsOpen}
        onClose={() => setIsNotificationSettingsOpen(false)}
        onSendImmediateTest={sendImmediateExpenseReminder}
      />

      <AppUpdateModal
        isOpen={isAppUpdateModalOpen}
        onClose={() => setIsAppUpdateModalOpen(false)}
        tutorId={user?.uid}
      />

      <AnimatePresence>
        {isSoundSettingsOpen && (
          <SoundSettingsModal onClose={() => setIsSoundSettingsOpen(false)} />
        )}
      </AnimatePresence>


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

