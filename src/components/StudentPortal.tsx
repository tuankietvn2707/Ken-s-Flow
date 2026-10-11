interface Props { tutorId: string; studentId: string; }
import { StudentNotificationBell } from "./student-portal/StudentNotificationBell";
import { SparkleIcon } from './SparkleIcon';
import { DefaultAvatar } from "./ui/DefaultAvatar";
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { db } from '../firebase';
import { doc, getDoc, collection, getDocs, query, where, updateDoc, addDoc, onSnapshot, deleteDoc, writeBatch, orderBy, runTransaction } from 'firebase/firestore';
import { Student, ClassSession, PaymentSettings, formatVND, compareClassesDescending } from '../types';
import { 
  BookOpen, Target, Gem, Shield, Calendar, CalendarCheck, CheckCircle2, XCircle, AlertCircle, TrendingUp, 
  Wallet, ChevronLeft, ChevronRight, Paperclip, FileText, Upload, 
  X, Send, Star, MessageSquare, Clock, AlertTriangle, Download, Check,
  QrCode, CreditCard, Copy, ExternalLink, ShieldCheck, Maximize2, Bell, BellOff,
  Eye, EyeOff, Search, Award, Home, ChevronDown, User, MapPin, GraduationCap, Briefcase,
  Camera, ArrowUp, ArrowRight, Smile, Sparkles, Smartphone, Plus, ArrowUpFromLine, MoreVertical, Mic, Square,
  Flame, Trophy, Coins, Volume2, DollarSign, Activity, Lock, Palette
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend 
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from './ui/Button';
import { type ClassValue, clsx } from "clsx"
import { toast } from 'sonner';
import { WaterDropletToastContainer } from './ui/WaterDropletToast';
import { downloadBase64File, resolveChunkedQuizzes } from '../lib/utils';
import { downloadUnifiedFile } from '../lib/fileReader';
import { soundEffects } from '../utils/soundEffects';
import ClientPortal from './ClientPortal';
import { DashboardTab } from './student-portal/DashboardTab';
import { ProfileTab } from './student-portal/ProfileTab';

import { HistoryTab } from './student-portal/HistoryTab';
import { PaymentTab } from './student-portal/PaymentTab';
import { HomeworkTab } from './student-portal/HomeworkTab';
import { StudentBooking } from './student-portal/StudentBooking';
import { DuolingoQuiz } from './student-portal/DuolingoQuiz';
import { MascotOwl } from './student-portal/MascotOwl';
import { useSystemNotifications } from '../hooks/useSystemNotifications';
import { ThemeSettingsModal, ThemeSettings } from './ThemeSettingsModal';
import { StudentAppUpdateBanner } from './student-portal/StudentAppUpdateBanner';
import { SharpStar } from './dashboard/NationalDayThemeBanner';
import Fireworks from './dashboard/Fireworks';
import Snowfall from './dashboard/Snowfall';
import ChristmasAtmosphere from './dashboard/ChristmasAtmosphere';
import ChristmasMusicFloatingWidget from './dashboard/ChristmasMusicFloatingWidget';
import { christmasMusic } from '../utils/christmasMusic';
import { subscribeBookingSystemConfig, subscribeTimeSlotsByTutor, isSlotOwnedByStudent } from '../services/bookingService';
import {
  getStudentBookingWindow,
  getWeekBookingStatus,
  getNextWeekInfo,
  getWeekInfoFromDate,
} from '../utils/bookingScheduleUtils';
import { BookingSystemConfig, DEFAULT_BOOKING_SYSTEM_CONFIG, TimeSlot } from '../types/booking';



export default function StudentPortal({ tutorId, studentId }: Props) {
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
      if (cached) return JSON.parse(cached);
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
  const [paymentError, setPaymentError] = useState<string>('');
  const [showPaymentDetails, setShowPaymentDetails] = useState(false);
  const [showFee, setShowFee] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [zoomedQr, setZoomedQr] = useState(false);
  const QR_SESSION_SECONDS = 300;
  const [qrNonce, setQrNonce] = useState<number>(() => Date.now());
  const [isQrExpired, setIsQrExpired] = useState<boolean>(false);
  const [isQrRefreshing, setIsQrRefreshing] = useState<boolean>(false);
  const qrSecondsRef = useRef<number>(QR_SESSION_SECONDS);
  const [pendingNotification, setPendingNotification] = useState<any>(null);

  // Lắng nghe cấu hình Đặt lịch Real-time từ Giáo viên để hiển thị ngay trên Trang Chủ và Tab Đặt Lịch
  const [bookingConfig, setBookingConfig] = useState<BookingSystemConfig>(DEFAULT_BOOKING_SYSTEM_CONFIG);
  const [currentBookingTime, setCurrentBookingTime] = useState<Date>(new Date());

  useEffect(() => {
    // Chỉ cập nhật thời gian khi màn hình/tab đang hoạt động để tiết kiệm pin & CPU cho thiết bị
    const updateTime = () => {
      if (!document.hidden) {
        setCurrentBookingTime(new Date());
      }
    };
    const timer = setInterval(updateTime, 5000);
    const handleVisibility = () => {
      if (!document.hidden) {
        setCurrentBookingTime(new Date());
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  useEffect(() => {
    if (!tutorId) return;
    const unsub = subscribeBookingSystemConfig(tutorId, (cfg) => {
      setBookingConfig(cfg);
    });
    return () => unsub();
  }, [tutorId]);

  // Lắng nghe toàn bộ ca học của gia sư để lọc ra các ca mà học viên này đã đặt
  const [tutorSlots, setTutorSlots] = useState<TimeSlot[]>([]);
  useEffect(() => {
    if (!tutorId) return;
    const unsub = subscribeTimeSlotsByTutor(tutorId, (slots) => {
      setTutorSlots(slots);
    });
    return () => unsub();
  }, [tutorId]);

  const bookingWindow = useMemo(
    () => getStudentBookingWindow(currentBookingTime, bookingConfig),
    [currentBookingTime, bookingConfig]
  );

  const studentFullName = student?.lastName && student?.firstName 
    ? `${student.lastName} ${student.firstName}` 
    : (student?.name || '');

  const studentAliases = useMemo(() => Array.from(new Set([
    student?.name,
    studentFullName,
    student?.firstName,
    student?.lastName,
    student?.classCode,
    student?.phone,
    student?.id,
    studentId,
  ].filter(Boolean) as string[])), [student, studentFullName, studentId]);

  // Lấy các ca học mà học viên đã đăng ký từ hệ thống Đặt lịch ca học (time_slots)
  const studentBookedSlots = useMemo(() => {
    if (!student) return [];
    return tutorSlots.filter(s => 
      s.status === 'booked' && 
      isSlotOwnedByStudent(s, studentId, studentFullName, { aliases: studentAliases })
    );
  }, [tutorSlots, studentId, studentFullName, studentAliases, student]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (qrSecondsRef.current <= 1) {
        setIsQrExpired(true);
        clearInterval(timer);
        return;
      }
      qrSecondsRef.current -= 1;
      
      // Direct DOM updates to avoid re-rendering StudentPortal
      const timeEl = document.getElementById('student-qr-time');
      if (timeEl) {
        const mins = Math.floor(qrSecondsRef.current / 60);
        const secs = qrSecondsRef.current % 60;
        timeEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      }
      const progressEl = document.getElementById('student-qr-progress');
      if (progressEl) {
        progressEl.style.width = `${(qrSecondsRef.current / QR_SESSION_SECONDS) * 100}%`;
        progressEl.className = `h-full transition-all duration-1000 ${qrSecondsRef.current < 60 ? 'bg-rose-500' : qrSecondsRef.current < 120 ? 'bg-amber-500' : 'bg-emerald-500'}`;
      }
      const minEl = document.getElementById('student-qr-min');
      if (minEl) {
        minEl.textContent = Math.ceil(qrSecondsRef.current / 60).toString();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleRefreshQr = (isAuto = false) => {
    setIsQrRefreshing(true);
    setQrNonce(Date.now());
    qrSecondsRef.current = QR_SESSION_SECONDS;
    setIsQrExpired(false);

    if (isAuto) {
      toast.info('Đã tự động cập nhật mã QR động bảo mật mới!');
    } else {
      toast.success('Đã làm mới mã QR động thành công!');
    }

    setTimeout(() => {
      setIsQrRefreshing(false);
    }, 400);
  };
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [loading, setLoading] = useState<boolean>(() => !student);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  type PortalTabType = 'home' | 'booking' | 'history' | 'homework' | 'payment' | 'profile';

  const parsePortalTabFromUrl = (): PortalTabType => {
    if (typeof window === 'undefined') return 'home';

    // 1. Check query param ?tab=
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab')?.toLowerCase();
    if (tabParam) {
      if (['booking', 'bookings', 'dat-lich'].includes(tabParam)) return 'booking';
      if (['history', 'classes', 'sessions', 'lich-su'].includes(tabParam)) return 'history';
      if (['homework', 'assignments', 'bai-tap'].includes(tabParam)) return 'homework';
      if (['payment', 'payments', 'tuition', 'thanh-toan', 'hoc-phi'].includes(tabParam)) return 'payment';
      if (['profile', 'account', 'ho-so'].includes(tabParam)) return 'profile';
      if (['home', 'dashboard', 'trang-chu'].includes(tabParam)) return 'home';
    }

    // 2. Check path sub-segments: e.g. /shared/:tutorId/:studentId/:tab
    const pathParts = window.location.pathname.split('/').filter(Boolean);
    if (pathParts.length >= 4) {
      const subSegment = pathParts[3].toLowerCase();
      if (['booking', 'bookings', 'dat-lich'].includes(subSegment)) return 'booking';
      if (['history', 'classes', 'sessions', 'lich-su'].includes(subSegment)) return 'history';
      if (['homework', 'assignments', 'bai-tap'].includes(subSegment)) return 'homework';
      if (['payment', 'payments', 'tuition', 'thanh-toan', 'hoc-phi'].includes(subSegment)) return 'payment';
      if (['profile', 'account', 'ho-so'].includes(subSegment)) return 'profile';
      if (['home', 'dashboard', 'trang-chu'].includes(subSegment)) return 'home';
    }

    return 'home';
  };

  const studentTabOrder: PortalTabType[] = ['home', 'booking', 'history', 'homework', 'payment', 'profile'];
  const initialPortalTab = useMemo(() => parsePortalTabFromUrl(), []);
  const [activePortalTab, setActivePortalTabState] = useState<PortalTabType>(initialPortalTab);
  const [visitedPortalTabs, setVisitedPortalTabs] = useState<Set<string>>(() => new Set([initialPortalTab]));
  const [portalDirection, setPortalDirection] = useState<number>(1);

  const getPortalBasePath = useCallback(() => {
    if (typeof window === 'undefined') return `/shared/${tutorId}/${studentId}`;
    const parts = window.location.pathname.split('/').filter(Boolean);
    if (parts.length >= 3) {
      return `/${parts[0]}/${parts[1]}/${parts[2]}`;
    }
    return `/shared/${tutorId}/${studentId}`;
  }, [tutorId, studentId]);

  const PORTAL_TAB_TITLES: Record<PortalTabType, string> = {
    home: 'Trang chủ | Cổng Học Viên',
    booking: 'Đặt lịch học | Cổng Học Viên',
    history: 'Lịch sử buổi học | Cổng Học Viên',
    homework: 'Bài tập về nhà | Cổng Học Viên',
    payment: 'Học phí & Thanh toán | Cổng Học Viên',
    profile: 'Hồ sơ cá nhân | Cổng Học Viên',
  };

  const setActivePortalTab = useCallback((newTab: PortalTabType | ((prev: PortalTabType) => PortalTabType), pushHistory = true) => {
    soundEffects.playTab();
    setActivePortalTabState((prev) => {
      const targetTab = typeof newTab === 'function' ? newTab(prev) : newTab;
      if (targetTab === prev) return prev;

      const prevIdx = studentTabOrder.indexOf(prev);
      const newIdx = studentTabOrder.indexOf(targetTab);
      if (prevIdx !== -1 && newIdx !== -1) {
        setPortalDirection(newIdx >= prevIdx ? 1 : -1);
      }

      setVisitedPortalTabs((prevSet) => {
        if (prevSet.has(targetTab)) return prevSet;
        const nextSet = new Set(prevSet);
        nextSet.add(targetTab);
        return nextSet;
      });

      if (pushHistory && typeof window !== 'undefined') {
        const basePath = getPortalBasePath();
        const targetPath = targetTab === 'home' ? basePath : `${basePath}/${targetTab}`;
        const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
        if (currentPath !== targetPath) {
          window.history.pushState({ portalTab: targetTab }, '', targetPath + window.location.search);
        }
        const studentSuffix = student?.name ? ` - ${student.name}` : '';
        document.title = (PORTAL_TAB_TITLES[targetTab] || 'Cổng Học Viên') + studentSuffix;
      }

      return targetTab;
    });
  }, [getPortalBasePath, student?.name]);

  // Sync initial URL and listen to popstate (browser back/forward)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const currentTab = parsePortalTabFromUrl();
    const basePath = getPortalBasePath();
    const targetPath = currentTab === 'home' ? basePath : `${basePath}/${currentTab}`;
    window.history.replaceState({ portalTab: currentTab }, '', targetPath + window.location.search);
    const studentSuffix = student?.name ? ` - ${student.name}` : '';
    document.title = (PORTAL_TAB_TITLES[currentTab] || 'Cổng Học Viên') + studentSuffix;

    const handlePopState = (e: PopStateEvent) => {
      const targetTab = (e.state?.portalTab as PortalTabType) || parsePortalTabFromUrl();
      setActivePortalTabState(targetTab);
      setVisitedPortalTabs((prev) => {
        if (prev.has(targetTab)) return prev;
        const nextSet = new Set(prev);
        nextSet.add(targetTab);
        return nextSet;
      });
      const sSuffix = student?.name ? ` - ${student.name}` : '';
      document.title = (PORTAL_TAB_TITLES[targetTab] || 'Cổng Học Viên') + sSuffix;
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [getPortalBasePath, student?.name]);

  // Touch swipe gesture navigation for Student Portal
  const studentTouchStartRef = useRef<{ x: number; y: number; time: number; valid: boolean }>({ x: 0, y: 0, time: 0, valid: false });

  const handleStudentTouchStart = (e: React.TouchEvent) => {
    // Disable swiping if quiz is open, submitting homework, modal open, or multi-touch
    if (
      selectedHomeworkId !== null || 
      activeHomeworkFormType !== null || 
      isThemeSettingsOpen || 
      showStudentDetailsModal ||
      showWeeklyScheduleModal ||
      e.touches.length !== 1
    ) {
      studentTouchStartRef.current.valid = false;
      return;
    }

    const touch = e.touches[0];
    const target = touch.target as HTMLElement | null;

    // Check if target is inside an interactive element, input, button, slider or horizontal scroll container
    let curr = target;
    while (curr && curr !== document.body) {
      if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(curr.tagName)) {
        studentTouchStartRef.current.valid = false;
        return;
      }
      if (curr.getAttribute('role') === 'dialog' || curr.getAttribute('role') === 'slider') {
        studentTouchStartRef.current.valid = false;
        return;
      }
      if (curr.dataset?.noSwipe || curr.classList.contains('no-swipe')) {
        studentTouchStartRef.current.valid = false;
        return;
      }
      if (curr.scrollWidth > curr.clientWidth + 8 && (getComputedStyle(curr).overflowX === 'auto' || getComputedStyle(curr).overflowX === 'scroll')) {
        studentTouchStartRef.current.valid = false;
        return;
      }
      curr = curr.parentElement;
    }

    studentTouchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
      valid: true
    };
  };

  const handleStudentTouchEnd = (e: React.TouchEvent) => {
    if (!studentTouchStartRef.current.valid) return;
    studentTouchStartRef.current.valid = false;

    if (e.changedTouches.length === 0) return;
    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - studentTouchStartRef.current.x;
    const deltaY = touch.clientY - studentTouchStartRef.current.y;
    const deltaTime = Date.now() - studentTouchStartRef.current.time;

    // Criteria: |deltaX| > 65px and |deltaX| > |deltaY| * 1.5, within 800ms
    if (deltaTime <= 800 && Math.abs(deltaX) > 65 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
      const currentIndex = studentTabOrder.indexOf(activePortalTab);
      if (currentIndex === -1) return;

      if (deltaX < -65) {
        // Swipe Left: Next Tab
        if (currentIndex < studentTabOrder.length - 1) {
          const nextTab = studentTabOrder[currentIndex + 1];
          setActivePortalTab(nextTab);
          setCurrentPage(1);
          if (nextTab === 'payment') setShowFee(true);
        }
      } else if (deltaX > 65) {
        // Swipe Right: Previous Tab
        if (currentIndex > 0) {
          const prevTab = studentTabOrder[currentIndex - 1];
          setActivePortalTab(prevTab);
          setCurrentPage(1);
          if (prevTab === 'payment') setShowFee(true);
        }
      }
    }
  };

  // Theme Settings state for Student Portal (Bắt buộc trở về Theme Standard Tiêu Chuẩn)
  const [isThemeSettingsOpen, setIsThemeSettingsOpen] = useState(false);
  const [themeSettings, setThemeSettings] = useState<ThemeSettings>(() => {
    const standardTheme: ThemeSettings = {
      isNationalDayEnabled: false,
      subStyle: 'classic-red',
      activeThemeId: 'default',
      enableFireworks: false
    };
    try {
      const isForcedStandard = localStorage.getItem('tutorflow_student_theme_forced_standard_v1');
      if (!isForcedStandard) {
        localStorage.setItem('tutorflow_student_theme_forced_standard_v1', 'true');
        localStorage.setItem('tutorflow_student_theme_settings', JSON.stringify(standardTheme));
        return standardTheme;
      }
      const saved = localStorage.getItem('tutorflow_student_theme_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {}
    return standardTheme;
  });

  useEffect(() => {
    try {
      localStorage.setItem('tutorflow_student_theme_settings', JSON.stringify(themeSettings));
    } catch (e) {}
  }, [themeSettings]);

  const isNationalDayActive = themeSettings.isNationalDayEnabled;
  const isChristmasActive = themeSettings.activeThemeId === 'christmas';

  // Auto-play Christmas background music for Student Portal when enabled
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
    themeSettings.customChristmasMusicData
  ]);



  const [hoveredTabId, setHoveredTabId] = useState<string | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  
  // Gamified student properties with fallback to mock/local calculations if not in db
  const completedHomeworkCount = classes.filter(c => (c.studentSubmission && !c.studentSubmission.isDraft) || (c.studentQuizSubmission && !c.studentQuizSubmission.isDraft)).length;
  const totalHomeworkCount = classes.filter(c => c.homeworkFile || (c.homeworkQuiz && c.homeworkQuiz.length > 0)).length || 1;
  const homeworkProgressPercent = Math.min(100, Math.round((completedHomeworkCount / totalHomeworkCount) * 100));

  const xp = student?.xp !== undefined ? student.xp : (completedHomeworkCount * 15);
  const gems = student?.gems !== undefined ? student.gems : (completedHomeworkCount * 10);
  const streak = student?.streak !== undefined ? student.streak : 1;
  const selectedMascot = (student?.selectedMascot as 'owl' | 'dolphin' | 'parrot') || 'owl';
  const unlockedAccessories = student?.unlockedAccessories || ['default'];
  const activeAccessory = student?.activeAccessory || 'none';

  const getLevelInfo = (xpVal: number) => {
    const level = Math.floor(xpVal / 50) + 1;
    const currentXpInLevel = xpVal % 50;
    const nextLevelXp = 50;
    const percent = Math.min(100, Math.round((currentXpInLevel / nextLevelXp) * 100));
    
    const titles = [
      'Mầm Non Phản Xạ 🪵',
      'Tân Binh Học Hỏi 🌱',
      'Chiến Binh Từ Vựng ⚔️',
      'Thầy Đội Ngữ Pháp 🎓',
      'Nhà Thông Thái 🦉',
      'Đại Sứ Anh Ngữ ✨',
      'Huyền Thoại TutorFlow 🏆'
    ];
    const title = titles[Math.min(titles.length - 1, level - 1)];
    
    return { level, title, currentXpInLevel, nextLevelXp, percent };
  };

  const levelInfo = getLevelInfo(xp);

  const awardXpAndGems = async (xpReward: number, gemsReward: number, successMessage?: string) => {
    if (!student || !tutorId || !studentId) return;
    
    const newXp = xp + xpReward;
    const newGems = gems + gemsReward;
    
    try {
      const studentRef = doc(db, `users/${tutorId}/students`, studentId);
      await updateDoc(studentRef, {
        xp: newXp,
        gems: newGems
      });
      
      setStudent(prev => prev ? { ...prev, xp: newXp, gems: newGems } : null);
      
      toast.success(
        <div className="flex flex-col gap-1 text-left">
          <p className="font-extrabold text-slate-900">{successMessage || 'Chúc mừng bạn đã hoàn thành nhiệm vụ!'}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="flex items-center gap-1 bg-sky-100 text-sky-700 px-2.5 py-1 rounded-xl text-xs font-black">
              +{xpReward} XP ⚡
            </span>
            <span className="flex items-center gap-1 bg-amber-100 text-amber-700 px-2.5 py-1 rounded-xl text-xs font-black">
              +{gemsReward} Đá quý 💎
            </span>
          </div>
        </div>,
        { duration: 4000 }
      );
    } catch (err) {
      console.error('Error awarding XP/Gems:', err);
    }
  };

  const buyAccessory = async (id: string, price: number, name: string, emoji: string) => {
    if (!student || !tutorId || !studentId) return;
    
    if (gems < price) {
      toast.error('Bạn không đủ Đá quý để mua vật phẩm này! Hãy học tập chăm chỉ hơn nhé! 💎');
      return;
    }
    
    if (unlockedAccessories.includes(id)) {
      toast.error('Bạn đã sở hữu vật phẩm này rồi!');
      return;
    }
    
    const newGems = gems - price;
    const newUnlocked = [...unlockedAccessories, id];
    
    try {
      const studentRef = doc(db, `users/${tutorId}/students`, studentId);
      await updateDoc(studentRef, {
        gems: newGems,
        unlockedAccessories: newUnlocked
      });
      
      setStudent(prev => prev ? { ...prev, gems: newGems, unlockedAccessories: newUnlocked } : null);
      toast.success(`Mua thành công ${name} ${emoji}! -${price} 💎`);
    } catch (err) {
      console.error('Error buying accessory:', err);
      toast.error('Có lỗi xảy ra khi mua vật phẩm.');
    }
  };

  const equipAccessory = async (id: string) => {
    if (!student || !tutorId || !studentId) return;
    
    try {
      const studentRef = doc(db, `users/${tutorId}/students`, studentId);
      await updateDoc(studentRef, {
        activeAccessory: id
      });
      
      setStudent(prev => prev ? { ...prev, activeAccessory: id } : null);
      toast.success(id === 'none' ? 'Đã gỡ trang bị.' : 'Đã trang bị vật phẩm thành công! 🥳');
    } catch (err) {
      console.error('Error equipping accessory:', err);
      toast.error('Có lỗi xảy ra khi trang bị.');
    }
  };

  const changeMascot = async (species: 'owl' | 'dolphin' | 'parrot') => {
    if (!student || !tutorId || !studentId) return;
    
    try {
      const studentRef = doc(db, `users/${tutorId}/students`, studentId);
      await updateDoc(studentRef, {
        selectedMascot: species
      });
      
      setStudent(prev => prev ? { ...prev, selectedMascot: species } : null);
      toast.success(`Đã đổi bạn đồng hành thành ${species === 'owl' ? 'Cú Duo 🦉' : species === 'dolphin' ? 'Cá heo thông thái 🐬' : 'Vẹt sắc màu 🦜'}!`);
    } catch (err) {
      console.error('Error changing mascot:', err);
      toast.error('Có lỗi xảy ra khi đổi bạn đồng hành.');
    }
  };

  const claimQuestReward = async (questId: string, xpReward: number, gemsReward: number) => {
    if (!student || !tutorId || !studentId) return;
    
    const claimed = student.claimedQuests || [];
    if (claimed.includes(questId)) {
      toast.error('Bạn đã nhận phần thưởng này rồi!');
      return;
    }
    
    const newXp = xp + xpReward;
    const newGems = gems + gemsReward;
    const newClaimed = [...claimed, questId];
    
    try {
      const studentRef = doc(db, `users/${tutorId}/students`, studentId);
      await updateDoc(studentRef, {
        xp: newXp,
        gems: newGems,
        claimedQuests: newClaimed
      });
      
      setStudent(prev => prev ? { ...prev, xp: newXp, gems: newGems, claimedQuests: newClaimed } : null);
      
      toast.success(
        <div className="flex flex-col gap-1 text-left">
          <p className="font-extrabold text-emerald-700">🎉 Đã nhận thưởng thành công!</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="flex items-center gap-1 bg-sky-100 text-sky-700 px-2.5 py-1 rounded-xl text-xs font-black">
              +{xpReward} XP ⚡
            </span>
            <span className="flex items-center gap-1 bg-amber-100 text-amber-700 px-2.5 py-1 rounded-xl text-xs font-black">
              +{gemsReward} Đá quý 💎
            </span>
          </div>
        </div>
      );
    } catch (err) {
      console.error('Error claiming quest reward:', err);
      toast.error('Có lỗi xảy ra khi nhận phần thưởng.');
    }
  };

  const MascotWithAccessory = ({ species, accessory, size = 120 }: { species: 'owl' | 'dolphin' | 'parrot', accessory: string, size?: number }) => {
    return (
      <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
        <MascotOwl species={species} state="excited" size={size} />
        
        {/* Accessories Overlay */}
        {accessory === 'crown' && (
          <span className="absolute -top-1 left-1/2 -translate-x-1/2 text-4xl select-none filter drop-shadow-md animate-bounce">
            👑
          </span>
        )}
        {accessory === 'glasses' && (
          <span className="absolute top-[35%] left-1/2 -translate-x-1/2 text-3xl select-none filter drop-shadow-xs">
            👓
          </span>
        )}
        {accessory === 'headset' && (
          <span className="absolute top-[28%] left-1/2 -translate-x-1/2 text-4xl select-none filter drop-shadow-md">
            🎧
          </span>
        )}
        {accessory === 'wizard' && (
          <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-5xl select-none filter drop-shadow-md">
            🧙
          </span>
        )}
        {accessory === 'sparkles' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="absolute top-1 left-2 text-xl animate-ping">✨</span>
            <span className="absolute bottom-1 right-2 text-xl animate-ping delay-300">✨</span>
            <span className="absolute top-2 right-1 text-sm animate-pulse">✨</span>
          </div>
        )}
      </div>
    );
  };
  
  // Custom states matching Dong Thap University portal features
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('HK3 (2025 - 2026)');
  const [selectedCourseSemester, setSelectedCourseSemester] = useState('HK3 (2025 - 2026)');
  const [showStudentDetailsModal, setShowStudentDetailsModal] = useState(false);
  const [showWeeklyScheduleModal, setShowWeeklyScheduleModal] = useState(false);
  const [modalScheduleWeekFilter, setModalScheduleWeekFilter] = useState<'current' | 'target'>('current');
  const [notifications, setNotifications] = useState<any[]>([]);
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const [expandedHomeworkIds, setExpandedHomeworkIds] = useState<Record<string, boolean>>({});
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const [schedulePage, setSchedulePage] = useState(1);
  const [scheduleSearch, setScheduleSearch] = useState('');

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

  const { permission: sysPermission, requestPermission: requestSysPermission, sendTestNotification: sendSysTestNotification } = useSystemNotifications();

  
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    const startPosition = window.pageYOffset;
    const distance = -startPosition;
    const duration = 1000; // 1 second duration
    let start = null;

    // easeInOutQuart - bắt chớn chậm, tăng tốc ở giữa, chậm lại lúc cuối
    const ease = (t, b, c, d) => {
      t /= d / 2;
      if (t < 1) return c / 2 * t * t * t * t + b;
      t -= 2;
      return -c / 2 * (t * t * t * t - 2) + b;
    };

    const animation = (currentTime) => {
      if (start === null) start = currentTime;
      const timeElapsed = currentTime - start;
      const run = ease(timeElapsed, startPosition, distance, duration);
      const isWebView = document.documentElement.classList.contains('is-webview');
      const scrollContainer = isWebView ? document.getElementById('root') : window;
      if (scrollContainer) {
        scrollContainer.scrollTo(0, run);
      }
      if (timeElapsed < duration) {
        requestAnimationFrame(animation);
      } else {
        if (scrollContainer) scrollContainer.scrollTo(0, 0);
      }
    };
    
    requestAnimationFrame(animation);
  };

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

  // Homework submission states
  const [selectedHomeworkId, setSelectedHomeworkId] = useState<string | null>(null);
  const [activeHomeworkFormType, setActiveHomeworkFormType] = useState<'file' | 'quiz' | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [answerFile, setAnswerFile] = useState<{ name: string, type: string, size: number, data: string } | null>(null);
  const [answerAudio, setAnswerAudio] = useState<{ name: string, size: number, data: string } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<{ [questionId: string]: number | string }>({});
  const [fileError, setFileError] = useState('');
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isSavingRef = useRef(false);
  const originalExistingFileRef = useRef<{ name: string, type: string, size: number, data: string } | null>(null);
  const originalExistingAudioRef = useRef<{ name: string, size: number, data: string } | null>(null);
  // GIAI ĐOẠN 2C.2A.3 & 2C.2A.4: Race Condition & Revision Lifecycle Protections (React & Firestore levels)
  const isSubmittingMapRef = useRef<{ [classId: string]: boolean }>({});
  const autoSaveEpochMapRef = useRef<{ [classId: string]: number }>({});
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const currentBaseRevisionRef = useRef<{ [classId: string]: number }>({});
  const pendingAutoSaveMapRef = useRef<{ [classId: string]: boolean }>({});

  // Keyboard navigation for active portal tabs (disabled when actively working on homework or quiz)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) {
        return;
      }

      // 100% block shortcuts if user is currently working on an assignment or quiz
      if (selectedHomeworkId !== null || activeHomeworkFormType !== null) {
        return;
      }

      const activeEl = document.activeElement;
      if (activeEl) {
        const tagName = activeEl.tagName.toLowerCase();
        const isEditable = activeEl.getAttribute('contenteditable') === 'true' || 
                           activeEl.closest('[contenteditable="true"]') !== null;
        if (tagName === 'input' || tagName === 'textarea' || tagName === 'select' || isEditable) {
          return;
        }
      }

      const key = e.key;
      if (key === '1') {
        e.preventDefault();
        setActivePortalTab('history');
      } else if (key === '2') {
        e.preventDefault();
        setActivePortalTab('homework');
      } else if (key === '3') {
        e.preventDefault();
        setActivePortalTab('payment');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedHomeworkId, activeHomeworkFormType]);

  const getWeekStart = (d: Date) => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(date.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    
    const year = monday.getFullYear();
    const month = String(monday.getMonth() + 1).padStart(2, '0');
    const dayStr = String(monday.getDate()).padStart(2, '0');
    return `${year}-${month}-${dayStr}`;
  };

  const handleToggleConfirmEvent = async (eventId: string, confirmed: boolean) => {
    if (!student || !tutorId || !studentId) return;
    
    const updatedEvents = (student.syncedEvents || []).map(e => {
      if (e.id === eventId) {
        return {
          ...e,
          confirmed,
          confirmedAt: confirmed ? new Date().toISOString() : ''
        };
      }
      return e;
    });
    
    try {
      const studentRef = doc(db, `users/${tutorId}/students`, studentId);
      await updateDoc(studentRef, { syncedEvents: updatedEvents });
      
      // Create a real-time notification for the tutor
      const matchedEvent = (student.syncedEvents || []).find(e => e.id === eventId);
      const notificationsRef = collection(db, `users/${tutorId}/notifications`);
      const studentName = student.lastName && student.firstName ? `${student.lastName} ${student.firstName}` : (student.name || 'Học viên');
      await addDoc(notificationsRef, {
        studentId,
        studentName,
        type: 'schedule_confirm',
        message: `${studentName} đã ${confirmed ? 'xác nhận tham gia' : 'hủy xác nhận tham gia'} buổi học: ${matchedEvent?.summary || 'Buổi học'}.`,
        confirmed: confirmed,
        eventId: eventId,
        eventSummary: matchedEvent?.summary || 'Buổi học',
        eventTime: matchedEvent?.startDateTime || '',
        timestamp: new Date().toISOString(),
        status: 'pending',
        read: false
      });

      toast.success(confirmed ? 'Xác nhận tham gia buổi học thành công!' : 'Đã hủy xác nhận tham gia.');
    } catch (err) {
      console.error('Error confirming event:', err);
      toast.error('Có lỗi xảy ra khi cập nhật trạng thái.');
    }
  };

  const CLASSES_PER_PAGE = 5;

  useEffect(() => {
    setCurrentPage(1);
  }, [studentId, activePortalTab]);

  useEffect(() => {
    if (!tutorId || !studentId) return;

    if (!student) {
      setLoading(true);
    }

    // 1. Listen to Student Profile
    const studentRef = doc(db, `users/${tutorId}/students`, studentId);
    const unsubStudent = onSnapshot(studentRef, (snap) => {
      if (!snap.exists()) {
        setError('Không tìm thấy thông tin học viên. Liên kết có thể không hợp lệ.');
        setLoading(false);
        return;
      }
      const data = snap.data() as Student;
      setStudent(data);
      try {
        localStorage.setItem(`tutorflow_cache_student_${studentId}`, JSON.stringify(data));
      } catch {}
      
      // Update the document title so that when "Add to Home Screen" is used, it pre-fills the name
      const title = `TutorFlow - ${data.name}`;
      document.title = title;
      const metaAppTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
      if (metaAppTitle) {
        metaAppTitle.setAttribute('content', title);
      }
      
      setLoading(false);
    }, (err) => {
      console.error("Error watching student:", err);
      setError('Lỗi khi kết nối dữ liệu học viên.');
      setLoading(false);
    });

    // 2. Listen to Payment Settings
    const paymentRef = doc(db, `users/${tutorId}/settings/payment`);
    const unsubPayment = onSnapshot(paymentRef, (snap) => {
      if (snap.exists()) {
        const pSettings = snap.data() as PaymentSettings;
        setPaymentSettings(pSettings);
        try {
          localStorage.setItem(`tutorflow_cache_payment_${tutorId}`, JSON.stringify(pSettings));
        } catch {}
        setPaymentError('');
      } else {
        setPaymentError('Payment settings document does not exist.');
      }
    }, (err) => {
      console.error("Error watching payment settings:", err);
      setPaymentError(`Lỗi tải cấu hình thanh toán. Chi tiết: ${err.message}`);
    });

    // 3. Listen to Classes
    const classesRef = collection(db, `users/${tutorId}/classes`);
    const classesQuery = query(classesRef, where('studentId', '==', studentId));
    const unsubClasses = onSnapshot(classesQuery, async (snap) => {
      let classesData = snap.docs.map(doc => {
        const data = doc.data() as ClassSession;
        return {
          ...data,
          id: data.id || doc.id
        };
      });
      // Sort descending by date & time
      classesData.sort(compareClassesDescending);
      
      // Resolve chunked quizzes
      classesData = await resolveChunkedQuizzes(classesData, tutorId, db, getDocs, collection);
      
      setClasses(classesData);
      try {
        localStorage.setItem(`tutorflow_cache_classes_${studentId}`, JSON.stringify(classesData));
      } catch {}
    }, (err) => {
      console.error("Error watching classes:", err);
    });

    // 4. Listen to pending payment notification
    const notificationsRef = collection(db, `users/${tutorId}/notifications`);
    const pendingQuery = query(notificationsRef, where('studentId', '==', studentId), where('status', '==', 'pending'));
    const unsubPending = onSnapshot(pendingQuery, (snap) => {
      if (!snap.empty) {
        const matched = snap.docs.map(doc => ({ id: doc.id, ...doc.data() as any })).find(n => !n.type || n.type === 'payment');
        if (matched) {
          setPendingNotification(matched);
        } else {
          setPendingNotification(null);
        }
      } else {
        setPendingNotification(null);
      }
    }, (err) => {
      console.error("Error watching pending notification:", err);
    });

    // 5. Listen to Student Notifications
    const studentNotificationsRef = collection(db, `users/${tutorId}/students/${studentId}/notifications`);
    const unsubStudentNotifications = onSnapshot(studentNotificationsRef, (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setNotifications(data);
    }, (err) => {
      console.error("Error watching student notifications in portal:", err);
    });

    return () => {
      unsubStudent();
      unsubPayment();
      unsubClasses();
      unsubPending();
      unsubStudentNotifications();
    };
  }, [tutorId, studentId]);

  const sanitizeForFirestore = (data: any): any => {
    if (data === undefined) return null;
    if (data === null || typeof data !== 'object') return data;
    if (Array.isArray(data)) {
      return data.map(item => sanitizeForFirestore(item)).filter(item => item !== undefined);
    }
    const sanitized: Record<string, any> = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        sanitized[key] = sanitizeForFirestore(value);
      }
    }
    return sanitized;
  };

  const handleAutoSaveDraft = async (
    cls: ClassSession,
    currentText: string,
    currentQuizAnswers: any,
    callingEpoch?: number,
    baseRevision?: number
  ) => {
    const classId = cls.id;
    // 1. React-Level Guards
    // Tuyệt đối không auto-save nếu buổi học này đang trong tiến trình nộp chính thức
    if (isSubmittingMapRef.current[classId]) {
      return;
    }
    // Epoch guard: nếu epoch đã thay đổi (người dùng chuyển bài hoặc vừa bấm nộp), hủy callback
    if (callingEpoch !== undefined && autoSaveEpochMapRef.current[classId] !== callingEpoch) {
      return;
    }
    if (isSavingRef.current) {
      pendingAutoSaveMapRef.current[classId] = true;
      return;
    }
    isSavingRef.current = true;

    try {
      const classRef = doc(db, `users/${tutorId}/classes`, classId);
      const isQuiz = !!cls.homeworkQuiz && cls.homeworkQuiz.length > 0;

      // Xác định expectedRevision dựa trên baseRevision truyền vào hoặc ref đã ghi nhận
      const expectedRevision = baseRevision !== undefined 
        ? baseRevision 
        : (currentBaseRevisionRef.current[classId] ?? (
            isQuiz 
              ? (cls.studentQuizSubmission?.revision ?? 0) 
              : (cls.studentSubmission?.revision ?? 0)
          ));

      let transactionResult: {
        status: 'saved' | 'aborted_already_submitted' | 'aborted_not_found' | 'aborted_revision_conflict' | 'skipped_audio_too_large';
        updatedData?: any;
        newRevision?: number;
      } = { status: 'saved' };

      // 2. Firestore-Level Protection (runTransaction)
      // Sử dụng transaction nguyên tử để đọc document buổi học hiện tại từ server trước khi ghi
      await runTransaction(db, async (transaction) => {
        const classSnap = await transaction.get(classRef);
        if (!classSnap.exists()) {
          transactionResult = { status: 'aborted_not_found' };
          return;
        }

        const serverData = classSnap.data() as ClassSession;

        if (isQuiz) {
          const serverQuiz = serverData.studentQuizSubmission;
          // Quy tắc H: Kiểm tra bài nộp legacy và official
          // Nếu isDraft === false hoặc (submittedAt và isDraft !== true) -> Đã nộp chính thức!
          const isQuizOfficiallySubmitted = !!(
            serverQuiz &&
            (serverQuiz.isDraft === false || (serverQuiz.submittedAt && serverQuiz.isDraft !== true))
          );

          if (isQuizOfficiallySubmitted) {
            transactionResult = { status: 'aborted_already_submitted' };
            return; // Dừng transaction, không ghi đè bản nháp lên bài chính thức
          }

          // GIAI ĐOẠN 2C.2A.4: Kiểm tra Submission Revision
          const currentServerRevision = typeof serverQuiz?.revision === 'number' && serverQuiz.revision >= 0
            ? serverQuiz.revision
            : 0;

          if (currentServerRevision !== expectedRevision) {
            // Revision mismatch! Một auto-save mới hơn, hoặc nộp/rút bài đã commit trên máy chủ
            transactionResult = { status: 'aborted_revision_conflict' };
            return;
          }

          const nextRevision = currentServerRevision + 1;

          const safeAnswers = Object.fromEntries(
            Object.entries(currentQuizAnswers || {}).filter(([_, v]) => v !== undefined)
          );

          const mergedQuizSubmission = {
            ...(serverQuiz || {}),
            answers: safeAnswers,
            submittedAt: new Date().toISOString(),
            score: 'Bản nháp',
            isDraft: true,
            revision: nextRevision
          };

          transaction.update(classRef, {
            studentQuizSubmission: sanitizeForFirestore(mergedQuizSubmission)
          });
          transactionResult = { status: 'saved', updatedData: mergedQuizSubmission, newRevision: nextRevision };
        } else {
          const serverSub = serverData.studentSubmission;
          // Quy tắc H: Kiểm tra bài nộp legacy và official
          const isSubOfficiallySubmitted = !!(
            serverSub &&
            (serverSub.isDraft === false || (serverSub.submittedAt && serverSub.isDraft !== true))
          );

          if (isSubOfficiallySubmitted) {
            transactionResult = { status: 'aborted_already_submitted' };
            return; // Dừng transaction, bảo toàn 100% bài chính thức
          }

          // GIAI ĐOẠN 2C.2A.4: Kiểm tra Submission Revision
          const currentServerRevision = typeof serverSub?.revision === 'number' && serverSub.revision >= 0
            ? serverSub.revision
            : 0;

          if (currentServerRevision !== expectedRevision) {
            // Revision mismatch! Một auto-save mới hơn, hoặc nộp/rút bài đã commit trên máy chủ
            transactionResult = { status: 'aborted_revision_conflict' };
            return;
          }

          const nextRevision = currentServerRevision + 1;

          const MAX_SAFE_AUDIO_BASE64_LENGTH = 650000;
          const isAudioTooLarge = !!(answerAudio && answerAudio.data && answerAudio.data.length > MAX_SAFE_AUDIO_BASE64_LENGTH);

          // Quy tắc J: Ưu tiên file và audio đọc hợp lệ trong transaction (serverSub)
          const serverFile = serverSub?.file || null;
          const localStoredFile = originalExistingFileRef.current;
          let safeFileToSave: any = serverFile || localStoredFile || null;

          if (answerFile) {
            if ((serverFile && answerFile.name === serverFile.name && answerFile.size === serverFile.size) ||
                (localStoredFile && answerFile.name === localStoredFile.name && answerFile.size === localStoredFile.size)) {
              safeFileToSave = serverFile || localStoredFile;
            } else if (answerFile.data === 'chunked') {
              safeFileToSave = serverFile || answerFile;
            } else if (!answerFile.data?.startsWith('data:')) {
              safeFileToSave = serverFile || answerFile;
            } else {
              // File mới dạng Base64 -> Giữ file đã lưu an toàn từ server, không lưu inline Base64 mới vào doc
              safeFileToSave = serverFile || localStoredFile;
            }
          }

          // Quy tắc J: Ưu tiên audio đọc từ server nếu audio mới bị quá giới hạn
          const serverAudio = serverSub?.audio || null;
          const localStoredAudio = originalExistingAudioRef.current;
          let safeAudioToSave: any = null;

          if (isAudioTooLarge) {
            safeAudioToSave = serverAudio || localStoredAudio || null;
          } else if (answerAudio) {
            safeAudioToSave = answerAudio;
          } else {
            safeAudioToSave = null;
          }

          // Quy tắc I & K: Không xóa trường khác ngoài payload cần cập nhật
          const mergedSubmission = {
            ...(serverSub || {}),
            text: currentText.trim(),
            submittedAt: new Date().toISOString(),
            isDraft: true,
            revision: nextRevision,
            file: safeFileToSave,
            audio: safeAudioToSave
          };

          transaction.update(classRef, {
            studentSubmission: sanitizeForFirestore(mergedSubmission)
          });
          transactionResult = {
            status: isAudioTooLarge ? 'skipped_audio_too_large' : 'saved',
            updatedData: mergedSubmission,
            newRevision: nextRevision
          };
        }
      });

      // Quy tắc G: Side effects (setState, toast) chạy sau khi transaction đã commit
      // Kiểm tra lại React guard sau transaction
      if (isSubmittingMapRef.current[classId] ||
          (callingEpoch !== undefined && autoSaveEpochMapRef.current[classId] !== callingEpoch)) {
        return;
      }

      if (transactionResult.status === 'aborted_already_submitted') {
        // Máy chủ xác nhận bài đã nộp chính thức -> Không hạ cấp state local
        setAutoSaveStatus('idle');
        return;
      }

      if (transactionResult.status === 'aborted_revision_conflict') {
        // Xung đột phiên bản: Bản nháp này cũ hơn bản nháp hoặc trạng thái trên server
        // KHÔNG xóa văn bản đang nhập của học sinh, thông báo trạng thái
        console.warn(`[AutoSave] Revision conflict on class ${classId}: expected revision ${expectedRevision}`);
        setAutoSaveStatus('error');
        setFileError('Có sự thay đổi mới hơn trên hệ thống. Dữ liệu văn bản bạn vừa nhập vẫn được giữ nguyên.');
        return;
      }

      if (transactionResult.status === 'saved' || transactionResult.status === 'skipped_audio_too_large') {
        // Cập nhật currentBaseRevisionRef
        if (transactionResult.newRevision !== undefined) {
          currentBaseRevisionRef.current[classId] = transactionResult.newRevision;
        }

        setClasses(prev => prev.map(c => {
          if (c.id !== classId) return c;
          if (isQuiz) {
            return { ...c, studentQuizSubmission: transactionResult.updatedData };
          } else {
            return { ...c, studentSubmission: transactionResult.updatedData };
          }
        }));

        if (transactionResult.status === 'skipped_audio_too_large') {
          setAutoSaveStatus('error');
          setFileError('Bản nháp văn bản đã được cập nhật, nhưng tệp ghi âm chưa thể tự động lưu vì kích thước quá dài (>1-2 phút). Vui lòng thu âm ngắn hơn.');
        } else {
          setAutoSaveStatus('saved');
          setTimeout(() => {
            setAutoSaveStatus(prev => prev === 'saved' ? 'idle' : prev);
          }, 3000);
        }
      }
    } catch (err) {
      console.error('Error auto-saving draft via transaction:', err);
      // Quy tắc L: Nếu transaction thất bại khi offline, giữ nội dung đang nhập, không báo "Đã lưu"
      setAutoSaveStatus('error');
    } finally {
      isSavingRef.current = false;
      // Nếu có thay đổi mới dồn toa trong lúc đang lưu, kích hoạt lại một chu kỳ lưu
      if (pendingAutoSaveMapRef.current[classId]) {
        pendingAutoSaveMapRef.current[classId] = false;
        // Kiểm tra điều kiện trước khi trigger lại
        if (!isSubmittingMapRef.current[classId] && selectedHomeworkId === classId) {
          const latestCls = classes.find(c => c.id === classId);
          if (latestCls) {
            const currentEpoch = autoSaveEpochMapRef.current[classId] || 0;
            const latestBaseRev = currentBaseRevisionRef.current[classId];
            handleAutoSaveDraft(latestCls, answerText, quizAnswers, currentEpoch, latestBaseRev);
          }
        }
      }
    }
  };

  const handleUpdateStudentFromPortal = async (updated: Student) => {
    setStudent(updated);
    if (tutorId && studentId) {
      try {
        const studentRef = doc(db, `users/${tutorId}/students`, studentId);
        const cleanData = JSON.parse(JSON.stringify(updated));
        await updateDoc(studentRef, cleanData);
      } catch (e) {
        console.error('Error updating student from portal:', e);
      }
    }
  };

  useEffect(() => {
    if (!selectedHomeworkId) {
      setAutoSaveStatus('idle');
      return;
    }
    const currentClassId = selectedHomeworkId;
    const cls = classes.find(c => c.id === currentClassId);
    if (!cls) return;

    // React-level check: Không kích hoạt auto-save nếu bài tập đang được submit
    if (isSubmittingMapRef.current[currentClassId]) {
      return;
    }

    const isQuiz = !!cls.homeworkQuiz && cls.homeworkQuiz.length > 0;
    if (isQuiz) {
      if (cls.studentQuizSubmission && !cls.studentQuizSubmission.isDraft) return;
    } else {
      if (cls.studentSubmission && !cls.studentSubmission.isDraft) return;
    }

    if (!isQuiz && !answerText.trim() && !answerFile && !answerAudio) return;
    if (isQuiz && Object.keys(quizAnswers).length === 0) return;

    setAutoSaveStatus('saving');

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    const scheduledEpoch = autoSaveEpochMapRef.current[currentClassId] || 0;
    const scheduledBaseRev = currentBaseRevisionRef.current[currentClassId];

    autoSaveTimerRef.current = setTimeout(() => {
      // Re-verify guards before firing callback
      if (isSubmittingMapRef.current[currentClassId]) return;
      if (autoSaveEpochMapRef.current[currentClassId] !== scheduledEpoch) return;
      if (selectedHomeworkId !== currentClassId) return;

      handleAutoSaveDraft(cls, answerText, quizAnswers, scheduledEpoch, scheduledBaseRev);
    }, 2000);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
    };
  }, [answerText, quizAnswers, selectedHomeworkId, answerFile, answerAudio]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-600"></div>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-xl border border-red-100 max-w-md w-full text-center">
          <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">Không thể truy cập</h2>
          <p className="text-slate-600 mb-6">{error}</p>
          <button 
            onClick={() => window.location.href = '/'}
            className="px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-medium transition-colors"
          >
            Quay lại trang chủ
          </button>
        </div>
      </div>
    );
  }

  if (student.role === 'client') {
    return <ClientPortal tutorId={tutorId} studentId={studentId} />;
  }

  const currentWeekStart = getWeekStart(new Date());
  const weeklyEvents = (student?.syncedEvents || []).filter(e => e.weekStart === currentWeekStart);
  const confirmedWeeklyEvents = weeklyEvents.filter(e => e.confirmed);
  const weeklyEventsCount = weeklyEvents.length;
  const confirmedWeeklyEventsCount = confirmedWeeklyEvents.length;

  const sortedClasses = [...classes].filter(c => !c.isSupplementary).sort(compareClassesDescending);
  const unpaidClassesCount = classes.filter(c => !c.isPaid).reduce((sum, c) => sum + (c.duration !== undefined ? Number(c.duration) : 1), 0);
  
  const unpaidTotal = classes.filter(c => !c.isPaid).reduce((sum, c) => {
    if (c.type === 'exam_solve') {
      return sum + (Number(c.examPrice) || 0);
    }
    return sum + ((c.duration !== undefined ? Number(c.duration) : 1) * (student.fee || 0));
  }, 0);

  const getVietQrBankId = (id: string): string => {
    const mapping: { [key: string]: string } = {
      mbbank: 'MB',
      tcb: 'TCB',
      vcb: 'VCB',
      bidv: 'BIDV',
      vtb: 'ICB', // VietinBank is ICB in VietQR
      acb: 'ACB',
      tpb: 'TPB',
      vpb: 'VPB',
      shb: 'SHB',
      stb: 'STB',
      vba: 'VBA', // Agribank is VBA in VietQR
      vib: 'VIB',
      hdb: 'HDB',
      msb: 'MSB',
      ocb: 'OCB',
    };
    return mapping[id.toLowerCase()] || id.toUpperCase();
  };

  const getTransferNote = (suffix?: string) => {
    if (!paymentSettings || !student) return '';
    const template = paymentSettings.transferNoteTemplate || 'TTHocphi [Tên học sinh]';
    let base = template.replace(/\[Tên học sinh\]/g, studentFullName)
                   .normalize("NFD")
                   .replace(/[\u0300-\u036f]/g, "")
                   .replace(/đ/g, 'd')
                   .replace(/Đ/g, 'D')
                   .replace(/[^a-zA-Z0-9 ]/g, '')
                   .toUpperCase();
    if (suffix) {
      base += ` ${suffix}`;
    }
    return base;
  };

  const downloadQrCode = async () => {
    if (!paymentSettings) return;
    const qrUrl = `https://img.vietqr.io/image/${getVietQrBankId(paymentSettings.bankId)}-${paymentSettings.accountNo}-${paymentSettings.qrTemplate}.png?${unpaidTotal > 0 ? `amount=${unpaidTotal}&` : ''}addInfo=${encodeURIComponent(getTransferNote(qrNonce.toString().slice(-4)))}&accountName=${encodeURIComponent(paymentSettings.accountName)}&t=${qrNonce}`;
    try {
      const response = await fetch(qrUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vietqr_${student?.name || 'hoc_phi'}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success('Đã tải mã QR xuống!');
    } catch (err) {
      console.error('CORS download failed, opening in new tab:', err);
      window.open(qrUrl, '_blank');
      toast.success('Đã mở ảnh mã QR ở tab mới. Bạn có thể nhấn giữ hoặc click chuột phải để lưu!');
    }
  };

  const handleConfirmPayment = async () => {
    if (unpaidTotal === 0 || !student) return;
    
    setSubmittingPayment(true);
    try {
      const unpaidClasses = classes.filter(c => !c.isPaid);
      const classIds = unpaidClasses.map(c => c.id);

      const notificationData = {
        studentId,
        studentName: studentFullName || 'Học viên',
        type: 'payment',
        message: `${studentFullName || 'Học viên'} đã báo chuyển khoản học phí số tiền ${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(unpaidTotal || 0)} cho ${unpaidClassesCount} buổi học.`,
        amount: unpaidTotal || 0,
        transferNote: getTransferNote() || 'THANH TOAN',
        timestamp: new Date().toISOString(),
        status: 'pending',
        classesCount: Number(unpaidClassesCount) || 0,
        classIds: classIds || []
      };

      const notificationsRef = collection(db, `users/${tutorId}/notifications`);
      const docRef = await addDoc(notificationsRef, notificationData);
      
      setPendingNotification({
        id: docRef.id,
        ...notificationData
      });
      
      toast.success('Đã gửi thông báo chuyển khoản học phí thành công tới giáo viên!');
    } catch (err: any) {
      console.error("Error confirming payment:", err);
      toast.error('Gửi thông báo thất bại: ' + (err?.message || String(err)));
    } finally {
      setSubmittingPayment(false);
    }
  };

  // Homework list
  const homeworkSessions = classes.filter(cls => (!!cls.homeworkFile || (!!cls.homeworkQuiz && cls.homeworkQuiz.length > 0)) && !cls.isHomeworkDraft);

  // Filter classes for the main Schedule Table based on scheduleSearch and statusFilter
  const scheduleFilteredClasses = sortedClasses.filter(cls => {
    const matchesSearch = cls.topic.toLowerCase().includes(scheduleSearch.toLowerCase()) || cls.date.includes(scheduleSearch);
    if (statusFilter === 'all') return matchesSearch;
    if (statusFilter === 'paid') return matchesSearch && cls.isPaid;
    if (statusFilter === 'unpaid') return matchesSearch && !cls.isPaid;
    return matchesSearch;
  });

  const scheduleTotalPages = Math.ceil(scheduleFilteredClasses.length / CLASSES_PER_PAGE);
  const schedulePaginatedClasses = scheduleFilteredClasses.slice((schedulePage - 1) * CLASSES_PER_PAGE, schedulePage * CLASSES_PER_PAGE);

  const filteredClasses = sortedClasses.filter(cls => {
    const matchesSearch = cls.topic.toLowerCase().includes(searchQuery.toLowerCase()) || cls.date.includes(searchQuery);
    return matchesSearch;
  });

  const totalPages = activePortalTab === 'history' 
    ? Math.ceil(filteredClasses.length / CLASSES_PER_PAGE)
    : Math.ceil(homeworkSessions.length / CLASSES_PER_PAGE);

  const paginatedClasses = filteredClasses.slice((currentPage - 1) * CLASSES_PER_PAGE, currentPage * CLASSES_PER_PAGE);
  const paginatedHomework = homeworkSessions.slice((currentPage - 1) * CLASSES_PER_PAGE, currentPage * CLASSES_PER_PAGE);

  // Custom calculations for stats cards matching DTHU style
  const getClassesThisWeek = () => {
    const now = new Date();
    const currentDay = now.getDay();
    const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + distanceToMonday);
    monday.setHours(0, 0, 0, 0);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);

    return classes.filter(cls => {
      if (cls.isSupplementary) return false;
      const clsDate = new Date(cls.date);
      return clsDate >= monday && clsDate <= sunday;
    });
  };
  const classesThisWeek = getClassesThisWeek();
  const classesThisWeekCount = classesThisWeek.length;

  const pendingExamsCount = classes.filter(cls => 
    cls.homeworkQuiz && cls.homeworkQuiz.length > 0 && !cls.studentQuizSubmission
  ).length;

  // Download tracking with Unified File Reader (Giai đoạn 2C.2B)
  const handleDownloadHomework = async (cls: ClassSession) => {
    if (!cls.homeworkFile) return;

    setDownloadingFileId(cls.id);
    setDownloadProgress(0);
    const toastId = toast.loading('Đang chuẩn bị tải tệp về: 0%');

    try {
      const result = await downloadUnifiedFile(
        db,
        tutorId,
        cls.id,
        cls.homeworkFile,
        'chunks',
        (percent) => {
          setDownloadProgress(percent);
          toast.loading(`Đang tải tệp về: ${percent}%`, { id: toastId });
        }
      );

      toast.dismiss(toastId);
      if (result.success) {
        if (result.warning) {
          toast.success('Tải tệp xuống thành công!');
          console.warn('[UnifiedFileReader]', result.warning);
        } else {
          toast.success('Tải tệp xuống thành công!');
        }
      } else {
        toast.error(result.error?.message || 'Lỗi khi tải tệp.');
      }
    } catch (error) {
      console.error("Error downloading homework file via UnifiedFileReader:", error);
      toast.dismiss(toastId);
      toast.error('Lỗi khi tải tệp. Vui lòng thử lại.');
    } finally {
      setTimeout(() => {
        setDownloadingFileId(null);
        setDownloadProgress(0);
      }, 500);
    }
  };

  // Answer File Upload Handler (Giai đoạn 2C.2A.1)
  const handleFileChange = (_file: File) => {
    // Ngăn chặn nạp file mới vào state và tạm dừng chức năng để bảo vệ tuyệt đối các chunk cũ
    setFileError('Chức năng tải lên tệp mới đang tạm dừng để nâng cấp hệ thống lưu trữ đa phiên bản an toàn (Versioned Storage). Quý học viên vui lòng trình bày lời giải qua ô văn bản hoặc ghi âm trực tiếp.');
    toast.error('Chức năng tải tệp mới đang tạm dừng để nâng cấp bảo vệ dữ liệu.');
  };

  const handleSelectHomeworkForSubmission = (cls: ClassSession, type: 'file' | 'quiz') => {
    // Clear any pending auto-save timer when selecting homework
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    // Advance epoch so previous pending auto-saves for this or other classes cannot fire
    autoSaveEpochMapRef.current[cls.id] = (autoSaveEpochMapRef.current[cls.id] || 0) + 1;

    setSelectedHomeworkId(cls.id);
    setActiveHomeworkFormType(type);
    if (type === 'quiz' && cls.homeworkQuiz) {
      const initial: { [key: string]: number | string } = {};
      cls.homeworkQuiz.forEach(q => {
        const qType = q.type || 'multiple-choice';
        if (qType === 'cloze') {
          initial[q.id] = cls.studentQuizSubmission?.answers?.[q.id] ?? '{}';
        } else if (qType === 'fill-blank' || qType === 'essay' || qType === 'audio' || qType === 'ordering' || qType === 'listen-fill') {
          initial[q.id] = cls.studentQuizSubmission?.answers?.[q.id] ?? '';
        } else {
          initial[q.id] = cls.studentQuizSubmission?.answers?.[q.id] ?? -1;
        }
      });
      setQuizAnswers(initial);
      originalExistingFileRef.current = null;
      originalExistingAudioRef.current = null;
      // Khởi tạo baseRevision cho chu kỳ làm quiz (mặc định 0 nếu legacy)
      currentBaseRevisionRef.current[cls.id] = typeof cls.studentQuizSubmission?.revision === 'number' && cls.studentQuizSubmission.revision >= 0
        ? cls.studentQuizSubmission.revision
        : 0;
    } else {
      setAnswerText(cls.studentSubmission?.text || '');
      const existingFile = cls.studentSubmission?.file || null;
      originalExistingFileRef.current = existingFile;
      setAnswerFile(existingFile);
      const existingAudio = cls.studentSubmission?.audio || null;
      originalExistingAudioRef.current = existingAudio;
      setAnswerAudio(existingAudio);
      // Khởi tạo baseRevision cho chu kỳ làm bài tự luận (mặc định 0 nếu legacy)
      currentBaseRevisionRef.current[cls.id] = typeof cls.studentSubmission?.revision === 'number' && cls.studentSubmission.revision >= 0
        ? cls.studentSubmission.revision
        : 0;
    }
    setFileError('');
  };

  const createTutorNotification = async (cls: ClassSession, type: 'homework_submit' | 'homework_draft', hasFile?: boolean) => {
    try {
      const studentName = student?.name || 'Học sinh';
      const notificationData = {
        studentId,
        studentName,
        type: type,
        message: `${studentName} đã ${type === 'homework_submit' ? 'nộp bài tập' : 'lưu nháp bài tập'} cho chủ đề: ${cls.topic || 'Chưa rõ'}.`,
        timestamp: new Date().toISOString(),
        status: 'pending',
        read: false,
        classId: cls.id,
        topic: cls.topic,
        hasFile: !!hasFile
      };
      const notificationsRef = collection(db, `users/${tutorId}/notifications`);
      await addDoc(notificationsRef, notificationData);
    } catch (err) {
      console.error('Error creating tutor notification:', err);
    }
  };

  const handleSubmitAnswer = async (cls: ClassSession, isDraft: boolean = false) => {
    const existingStoredFile = originalExistingFileRef.current || cls.studentSubmission?.file || null;
    const hasExistingFile = !!existingStoredFile;
    if (!isDraft && !answerText.trim() && !answerFile && !answerAudio && !hasExistingFile) {
      setFileError('Vui lòng điền câu trả lời, ghi âm hoặc đính kèm file bài làm.');
      return;
    }

    // SAFETY GUARD 1 (Giai đoạn 2C.2A.2 - Legacy File Submission Compatibility):
    const isExistingFileMatch = !!(
      answerFile &&
      existingStoredFile &&
      answerFile.name === existingStoredFile.name &&
      answerFile.size === existingStoredFile.size &&
      (
        answerFile.data === existingStoredFile.data ||
        answerFile.type === existingStoredFile.type
      )
    );

    const isNewFileUpload = !!(
      answerFile &&
      !isExistingFileMatch &&
      (
        (answerFile.data && answerFile.data.startsWith('data:')) ||
        (answerFile as any).isNewUpload === true
      )
    );

    if (isNewFileUpload) {
      setFileError('Chức năng tải lên tệp mới đang tạm dừng để nâng cấp bảo vệ dữ liệu (Giai đoạn 2C.2A.2). Vui lòng gửi bài làm bằng văn bản hoặc ghi âm trực tiếp.');
      toast.error('Chức năng đính kèm tệp mới đang tạm dừng để nâng cấp an toàn. Dữ liệu chưa lưu được giữ nguyên.');
      return;
    }

    // SAFETY GUARD 2 (2C.2A.1 & 2C.2A.2): Giới hạn kích thước Base64 âm thanh
    const MAX_SAFE_AUDIO_BASE64_LENGTH = 650000;
    if (answerAudio && answerAudio.data && answerAudio.data.length > MAX_SAFE_AUDIO_BASE64_LENGTH) {
      setFileError('Bản ghi âm vượt quá giới hạn an toàn của hệ thống (tối đa ~1-2 phút). Vui lòng thu âm ngắn hơn hoặc trình bày bằng văn bản để đảm bảo không mất dữ liệu.');
      toast.error('Bản ghi âm quá lớn. Vui lòng ghi âm ngắn hơn.');
      return;
    }

    // GIAI ĐOẠN 2C.2A.3: React-level race condition protection
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    isSubmittingMapRef.current[cls.id] = true;
    autoSaveEpochMapRef.current[cls.id] = (autoSaveEpochMapRef.current[cls.id] || 0) + 1;

    setSubmittingAnswer(true);
    setFileError('');

    try {
      const classRef = doc(db, `users/${tutorId}/classes`, cls.id);
      let committedSubmission: any = null;

      // GIAI ĐOẠN 2C.2A.3: Firestore-level Atomic Transaction
      // Đọc trạng thái máy chủ mới nhất và cập nhật nguyên tử, triệt tiêu mọi khả năng race condition với auto-save
      await runTransaction(db, async (transaction) => {
        const classSnap = await transaction.get(classRef);
        if (!classSnap.exists()) {
          throw new Error('Buổi học không tồn tại trên hệ thống.');
        }

        const serverData = classSnap.data() as ClassSession;
        const serverSub = serverData.studentSubmission;

        // Ưu tiên đọc file và audio hợp lệ từ server
        const serverFile = serverSub?.file || null;
        const localStoredFile = originalExistingFileRef.current;
        let preservedFile: any = null;

        if (answerFile) {
          if (isExistingFileMatch) {
            preservedFile = serverFile || localStoredFile || answerFile;
          } else if (answerFile.data === 'chunked') {
            preservedFile = serverFile || answerFile;
          } else if (localStoredFile && answerFile.name === localStoredFile.name) {
            preservedFile = serverFile || localStoredFile;
          } else if (serverFile && answerFile.name === serverFile.name) {
            preservedFile = serverFile;
          } else {
            preservedFile = answerFile;
          }
        } else if (serverFile || localStoredFile) {
          preservedFile = serverFile || localStoredFile;
        }

        const safeAudio = answerAudio || null;

        // GIAI ĐOẠN 2C.2A.4: Submission Revision Increment
        const currentServerRev = typeof serverSub?.revision === 'number' && serverSub.revision >= 0
          ? serverSub.revision
          : 0;
        const nextRev = currentServerRev + 1;

        committedSubmission = {
          ...(serverSub || {}),
          text: answerText.trim(),
          submittedAt: new Date().toISOString(),
          isDraft: isDraft,
          revision: nextRev,
          file: preservedFile,
          audio: safeAudio
        };

        transaction.update(classRef, {
          studentSubmission: sanitizeForFirestore(committedSubmission)
        });
      });

      // GIAI ĐOẠN 2C.2A.4: Cập nhật baseRevision ref theo revision vừa commit
      if (committedSubmission?.revision !== undefined) {
        currentBaseRevisionRef.current[cls.id] = committedSubmission.revision;
      }

      // Transaction commit thành công! Thực hiện các side effects
      await createTutorNotification(cls, isDraft ? 'homework_draft' : 'homework_submit', !!committedSubmission?.file);

      // Cập nhật local state
      setClasses(prev => prev.map(c => c.id === cls.id ? {
        ...c,
        studentSubmission: committedSubmission
      } : c));

      // Reset form biểu mẫu khi thành công
      originalExistingFileRef.current = null;
      originalExistingAudioRef.current = null;
      setSelectedHomeworkId(null);
      setActiveHomeworkFormType(null);
      setAnswerText('');
      setAnswerFile(null);
      setAnswerAudio(null);
      setAutoSaveStatus('idle');
      toast.success(isDraft ? 'Đã lưu bản nháp thành công!' : 'Đã nộp bài thành công!');
    } catch (err: any) {
      console.error('Error submitting answer via transaction:', err);
      // Khi nộp thất bại: GIỮ NGUYÊN BIỂU MẪU và cho phép học sinh thử lại
      isSubmittingMapRef.current[cls.id] = false;
      let errMsg = err?.message || '';
      if (!errMsg && typeof err === 'object') {
        try { errMsg = JSON.stringify(err); } catch(e) {}
      }
      setFileError('Có lỗi xảy ra khi nộp bài: ' + (errMsg || 'Vui lòng thử lại. Dữ liệu bài làm của bạn vẫn được giữ nguyên.'));
      toast.error('Nộp bài không thành công. Bài làm của bạn chưa bị mất, vui lòng thử lại.');
    } finally {
      setSubmittingAnswer(false);
      isSubmittingMapRef.current[cls.id] = false;
      setUploadProgress(null);
    }
  };

  const handleSubmitQuiz = async (cls: ClassSession, isDraft: boolean = false) => {
    if (!cls.homeworkQuiz) return;

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    isSubmittingMapRef.current[cls.id] = true;
    autoSaveEpochMapRef.current[cls.id] = (autoSaveEpochMapRef.current[cls.id] || 0) + 1;

    setSubmittingAnswer(true);
    setFileError('');

    try {
      const classRef = doc(db, `users/${tutorId}/classes`, cls.id);

      const safeAnswers = Object.fromEntries(
        Object.entries(quizAnswers).filter(([_, v]) => v !== undefined)
      );

      let quizSubmission: any;
      let autoFeedback: any = null;

      if (isDraft) {
        quizSubmission = {
          answers: safeAnswers,
          submittedAt: new Date().toISOString(),
          score: 'Bản nháp',
          isDraft: true
        };
      } else {
        let correctCount = 0;
        let gradableCount = 0;
        let hasEssay = false;

        cls.homeworkQuiz.forEach(q => {
          const qType = q.type || 'multiple-choice';
          if (qType === 'multiple-choice') {
            gradableCount++;
            if (quizAnswers[q.id] === q.correctOptionIndex) {
              correctCount++;
            }
          } else if (qType === 'fill-blank') {
            gradableCount++;
            const studentAns = String(quizAnswers[q.id] || '').trim();
            const correctAns = String(q.correctText || '').trim();
            const normalize = (str: string) => str.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_~()?]/g, "").replace(/\s+/g, " ").trim();
            if (normalize(studentAns) === normalize(correctAns)) {
              correctCount++;
            }
          } else if (qType === 'ordering' || qType === 'listen-fill') {
            gradableCount++;
            const studentAns = String(quizAnswers[q.id] || '').trim();
            const correctAns = String(q.correctText || '').trim();
            const normalize = (str: string) => str.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_~()?]/g, "").replace(/\s+/g, " ").trim();
            if (normalize(studentAns) === normalize(correctAns)) {
              correctCount++;
            }
          } else if (qType === 'cloze') {
            const val = quizAnswers[q.id];
            try {
              const obj = JSON.parse(String(val || '{}'));
              const answers = q.clozeAnswers || [];
              answers.forEach((correctAns, idx) => {
                gradableCount++;
                const studentWord = String(obj[idx] || '').trim();
                const correctWord = String(correctAns || '').trim();
                const normalize = (str: string) => str.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_~()?]/g, "").replace(/\s+/g, " ").trim();
                if (normalize(studentWord) === normalize(correctWord)) {
                  correctCount++;
                }
              });
            } catch (e) {
              gradableCount += (q.clozeAnswers || []).length;
            }
          } else if (qType === 'essay') {
            hasEssay = true;
          }
        });

        let scoreStr = '';
        let commentStr = '';

        if (gradableCount > 0) {
          scoreStr = `${correctCount}/${gradableCount}`;
          commentStr = hasEssay
            ? `Hệ thống tự động chấm: Đúng ${correctCount}/${gradableCount} câu (trắc nghiệm & điền từ). Phần tự luận đang chờ giáo viên chấm.`
            : `Hệ thống tự động chấm: Đúng ${correctCount}/${gradableCount} câu.`;
        } else {
          scoreStr = 'Đã nộp tự luận';
          commentStr = 'Bài làm tự luận đã được ghi nhận và đang chờ giáo viên đánh giá.';
        }

        quizSubmission = {
          answers: safeAnswers,
          submittedAt: new Date().toISOString(),
          score: scoreStr,
          isDraft: false
        };

        autoFeedback = {
          comment: commentStr,
          grade: scoreStr,
          feedbackAt: new Date().toISOString(),
          isAutoGraded: true
        };
      }

      // GIAI ĐOẠN 2C.2A.3 & 2C.2A.4: Firestore-level Atomic Transaction cho Quiz
      let committedQuizSub: any = null;
      await runTransaction(db, async (transaction) => {
        const classSnap = await transaction.get(classRef);
        if (!classSnap.exists()) {
          throw new Error('Buổi học không tồn tại trên hệ thống.');
        }

        const serverData = classSnap.data() as ClassSession;
        const serverQuiz = serverData.studentQuizSubmission;

        const currentServerRev = typeof serverQuiz?.revision === 'number' && serverQuiz.revision >= 0
          ? serverQuiz.revision
          : 0;
        const nextRev = currentServerRev + 1;

        committedQuizSub = {
          ...(serverQuiz || {}),
          ...quizSubmission,
          revision: nextRev
        };

        const updateData: any = {
          studentQuizSubmission: sanitizeForFirestore(committedQuizSub)
        };
        if (autoFeedback) {
          updateData.teacherFeedback = sanitizeForFirestore(autoFeedback);
        }

        transaction.update(classRef, updateData);
      });

      // GIAI ĐOẠN 2C.2A.4: Cập nhật baseRevision ref theo revision vừa commit
      if (committedQuizSub?.revision !== undefined) {
        currentBaseRevisionRef.current[cls.id] = committedQuizSub.revision;
      }

      // Side-effects sau khi transaction thành công
      await createTutorNotification(cls, isDraft ? 'homework_draft' : 'homework_submit');

      setClasses(prev => prev.map(c => c.id === cls.id ? {
        ...c,
        studentQuizSubmission: quizSubmission,
        ...(autoFeedback ? { teacherFeedback: autoFeedback } : {})
      } : c));

      setSelectedHomeworkId(null);
      setActiveHomeworkFormType(null);
      setAutoSaveStatus('idle');
      toast.success(isDraft ? 'Đã lưu bản nháp thành công!' : 'Đã nộp bài thành công!');
    } catch (err: any) {
      console.error('Error submitting quiz answers via transaction:', err);
      isSubmittingMapRef.current[cls.id] = false;
      setFileError('Có lỗi xảy ra khi xử lý: ' + (err?.message || 'Vui lòng thử lại. Dữ liệu trắc nghiệm của bạn vẫn được giữ nguyên.'));
      toast.error('Nộp bài trắc nghiệm không thành công. Vui lòng thử lại.');
    } finally {
      setSubmittingAnswer(false);
      isSubmittingMapRef.current[cls.id] = false;
    }
  };

  const handleWithdrawSubmission = async (cls: ClassSession, type: 'file' | 'quiz') => {
    try {
      const classRef = doc(db, `users/${tutorId}/classes`, cls.id);
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
      isSubmittingMapRef.current[cls.id] = false;
      autoSaveEpochMapRef.current[cls.id] = (autoSaveEpochMapRef.current[cls.id] || 0) + 1;

      let updatedCls: ClassSession = cls;

      // GIAI ĐOẠN 2C.2A.4: Sử dụng runTransaction nguyên tử để rút bài và tăng revision
      await runTransaction(db, async (transaction) => {
        const classSnap = await transaction.get(classRef);
        if (!classSnap.exists()) {
          throw new Error('Buổi học không tồn tại trên hệ thống.');
        }

        const serverData = classSnap.data() as ClassSession;

        if (type === 'quiz') {
          const serverQuiz = serverData.studentQuizSubmission;
          if (!serverQuiz) return;

          const currentRev = typeof serverQuiz.revision === 'number' && serverQuiz.revision >= 0
            ? serverQuiz.revision
            : 0;
          const nextRev = currentRev + 1;

          const updatedQuizSub = {
            ...serverQuiz,
            isDraft: true,
            score: 'Bản nháp',
            revision: nextRev
          };

          transaction.update(classRef, {
            studentQuizSubmission: sanitizeForFirestore(updatedQuizSub)
          });

          updatedCls = {
            ...serverData,
            studentQuizSubmission: updatedQuizSub
          };
        } else {
          const serverSub = serverData.studentSubmission;
          if (!serverSub) return;

          const currentRev = typeof serverSub.revision === 'number' && serverSub.revision >= 0
            ? serverSub.revision
            : 0;
          const nextRev = currentRev + 1;

          const updatedSub = {
            ...serverSub,
            isDraft: true,
            revision: nextRev
          };

          transaction.update(classRef, {
            studentSubmission: sanitizeForFirestore(updatedSub)
          });

          updatedCls = {
            ...serverData,
            studentSubmission: updatedSub
          };
        }
      });

      // Cập nhật local state
      setClasses(prev => prev.map(c => c.id === cls.id ? updatedCls : c));

      if (type === 'quiz') {
        toast.success('Đã rút lại bài trắc nghiệm! Bạn có thể chỉnh sửa và nộp lại.');
        handleSelectHomeworkForSubmission(updatedCls, 'quiz');
      } else {
        toast.success('Đã rút lại bài nộp tự luận! Bạn có thể chỉnh sửa và nộp lại.');
        handleSelectHomeworkForSubmission(updatedCls, 'file');
      }
    } catch (err: any) {
      console.error('Error withdrawing submission via transaction:', err);
      toast.error('Có lỗi khi rút bài nộp: ' + (err?.message || 'Vui lòng thử lại.'));
    }
  };

  const handleNavigateToHomework = (classId: string) => {
    // 1. Change tab to homework
    setActivePortalTab('homework');
    // 2. Find index of classId in homeworkSessions
    const targetIndex = homeworkSessions.findIndex(s => s.id === classId);
    if (targetIndex !== -1) {
      // 3. Set page to the correct one
      const targetPage = Math.floor(targetIndex / CLASSES_PER_PAGE) + 1;
      setCurrentPage(targetPage);
      // 4. Scroll to card
      setTimeout(() => {
        const element = document.getElementById(`homework-card-${classId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          // Highlight it briefly with a sky ring
          element.classList.add('ring-4', 'ring-sky-500/50', 'transition-all', 'duration-500');
          setTimeout(() => {
            element.classList.remove('ring-4', 'ring-sky-500/50');
          }, 3000);
        }
      }, 300);
    }
  };

  return (
    <div 
      onTouchStart={handleStudentTouchStart}
      onTouchEnd={handleStudentTouchEnd}
      style={{ fontFamily: "'Nunito', sans-serif" }} 
      className={`min-h-screen pb-28 sm:pb-16 selection:bg-[#3D8BFF]/20 relative transition-colors duration-300 ${
      isNationalDayActive 
        ? 'bg-[#da251d] text-white' 
        : 'bg-[#F7FAFF] bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-sky-50/40 via-[#F7FAFF] to-[#F7FAFF] text-[#1B2745]'
    }`}>
      <WaterDropletToastContainer />
      {/* Global Theme Backgrounds for National Day */}
      {isNationalDayActive && (
        <>
          <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-[#da251d]">
            <div className="absolute inset-0 flex items-center justify-center">
              <SharpStar className="w-[120vw] h-[120vw] sm:w-[80vw] sm:h-[80vw] max-w-[1000px] max-h-[1000px] text-[#ffff00] fill-[#ffff00] opacity-30 animate-pulse" style={{ animationDuration: '4s' }} />
            </div>
          </div>
          {themeSettings.enableFireworks !== false && <Fireworks zIndex={1} />}
        </>
      )}

      {/* Global Theme Backgrounds for Christmas */}
      {isChristmasActive && (
        <>
          <ChristmasAtmosphere 
            subStyle={themeSettings.christmasSubStyle || 'forest-pine'} 
          />
          {themeSettings.enableSnowfall !== false && (
            <Snowfall zIndex={40} density={40} />
          )}
          {themeSettings.enableChristmasMusic !== false && (
            <ChristmasMusicFloatingWidget
              themeSettings={themeSettings}
              setThemeSettings={setThemeSettings}
              onOpenSettings={() => setIsThemeSettingsOpen(true)}
            />
          )}
        </>
      )}

      {/* 1. TUTORFLOW PREMIUM HEADER */}
      <header className={`sticky top-0 z-40 relative flex items-center justify-between h-16 px-6 shadow-xs pt-safe transition-all ${
        isNationalDayActive 
          ? 'bg-[#da251d]/95 backdrop-blur-xl border-b-2 border-[#ffc107]/40 text-white' 
          : 'bg-white border-b border-slate-100'
      }`}>
        <div className="relative flex items-center justify-between h-full w-full max-w-7xl mx-auto">
          
          {/* LEFT: Logo & Brand */}
          <div className="flex items-center gap-2.5 shrink-0 justify-start z-10">
            <div className={`p-1 rounded-xl shadow-xs border overflow-hidden ${
              isNationalDayActive ? 'bg-[#ffff00] border-[#ffc107] p-1.5' : 'bg-white border-sky-100'
            }`}>
              {isNationalDayActive ? (
                <SharpStar className="w-5 h-5 text-[#da251d] fill-[#da251d] animate-pulse" />
              ) : (
                <img src="/icon.svg" alt="TutorFlow Logo" className="w-6 h-6 rounded-lg object-contain" />
              )}
            </div>
            <div className="text-left hidden md:block">
              <span className={`font-black text-xl tracking-tight font-display block leading-none ${
                isNationalDayActive 
                  ? 'text-[#ffff00] drop-shadow-md' 
                  : 'bg-gradient-to-r from-sky-500 to-indigo-600 bg-clip-text text-transparent'
              }`}>
                TutorFlow
              </span>
              {isNationalDayActive && (
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200 block mt-0.5">
                  Cổng Học Viên 🇻🇳 2/9
                </span>
              )}
            </div>
          </div>

          {/* CENTER: Absolute Centered Desktop Navigation Bar Pill */}
          <nav 
            aria-label="Student navigation bar"
            className={`hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 p-1.5 rounded-full border shadow-sm pointer-events-auto z-20 ${
              isNationalDayActive 
                ? 'bg-red-950/80 backdrop-blur-md border-[#ffc107]/40 shadow-red-950/30' 
                : 'bg-slate-50/90 backdrop-blur-md border-slate-200/70 shadow-sm'
            }`}
          >
            {[
              { id: 'home', icon: Home, label: 'Trang chủ' },
              { id: 'booking', icon: CalendarCheck, label: 'Đặt lịch' },
              { id: 'history', icon: BookOpen, label: 'Lịch sử' },
              { id: 'homework', icon: Target, label: 'Bài tập', badge: homeworkSessions.filter(c => !c.studentSubmission && !c.studentQuizSubmission).length },
              { id: 'payment', icon: Gem, label: 'Thanh toán' },
              { id: 'profile', icon: User, label: 'Hồ sơ' }
            ].map(tab => {
              const isActive = activePortalTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActivePortalTab(tab.id as any);
                    setCurrentPage(1);
                    if (tab.id === 'payment') setShowFee(true);
                  }}
                  className={`relative flex items-center justify-center w-10 h-10 rounded-full transition-all duration-200 cursor-pointer outline-none ${
                    isActive 
                      ? isNationalDayActive
                        ? 'bg-[#ffff00] text-[#da251d]'
                        : 'bg-sky-500 text-white' 
                      : isNationalDayActive
                        ? 'text-amber-100 hover:bg-red-900/60 hover:text-white'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-white/80'
                  }`}
                  title={tab.label}
                  aria-label={tab.label}
                >
                  <Icon className="w-5 h-5 shrink-0 stroke-[2.2] m-auto" />
                  {!!tab.badge && tab.badge > 0 && (
                    <span className={`absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center text-[9px] font-black border-2 border-white shadow-xs ${
                      isNationalDayActive ? 'bg-[#ffff00] text-[#da251d]' : 'bg-rose-500 text-white'
                    }`}>
                      {tab.badge > 9 ? '9+' : tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* RIGHT: Stats & Notifications & Profile */}
          <div className="flex items-center gap-2 md:gap-2.5 shrink-0 justify-end z-10">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <div className={`flex items-center gap-1 px-2 md:px-2.5 py-1 rounded-full cursor-pointer transition-all shadow-xs ${
                isNationalDayActive
                  ? 'bg-red-950/70 border border-[#ffc107]/50 text-[#ffff00] hover:bg-red-900'
                  : 'bg-emerald-50 border border-emerald-100 text-emerald-700 hover:bg-emerald-100'
              }`} title="Tiến độ bài tập">
                <Shield className={`w-4 h-4 md:w-5 md:h-5 ${isNationalDayActive ? 'text-[#ffff00] fill-[#ffff00]' : 'text-emerald-500 fill-emerald-500'}`} />
                <span className="text-xs md:text-sm font-black">{completedHomeworkCount}/{totalHomeworkCount}</span>
              </div>
            </div>

            <div className={`flex items-center gap-2 pl-2 border-l ${isNationalDayActive ? 'border-red-800/60' : 'border-slate-100'}`}>
              <StudentNotificationBell tutorId={tutorId} studentId={studentId} onNavigateToHomework={handleNavigateToHomework} />
              
              {/* Avatar Button: Clicking opens Theme Settings Modal */}
              <div 
                onClick={() => setIsThemeSettingsOpen(true)}
                className="flex items-center gap-1.5 cursor-pointer group relative"
                title="Cài đặt Theme & Hồ sơ học viên"
              >
                <div className={`w-8 h-8 md:w-9 md:h-9 rounded-full flex items-center justify-center overflow-hidden shadow-md select-none group-hover:scale-105 transition-all relative ${
                  isNationalDayActive
                    ? 'bg-red-900 border-2 border-[#ffc107] ring-2 ring-[#ffff00]/50'
                    : 'bg-slate-50 border-2 border-slate-200 group-hover:border-sky-500'
                }`}>
                  {student && <DefaultAvatar gender={student.gender} />}
                  {isNationalDayActive && (
                    <div className="absolute -bottom-0.5 -right-0.5 bg-[#ffff00] text-[#da251d] text-[8px] font-black rounded-full w-3.5 h-3.5 flex items-center justify-center border border-[#da251d]">
                      ★
                    </div>
                  )}
                </div>
                {/* Palette icon indicator */}
                <div className={`p-1 rounded-full shadow-xs ${
                  isNationalDayActive ? 'bg-[#ffff00] text-[#da251d]' : 'bg-slate-100 text-slate-600 group-hover:bg-sky-50 group-hover:text-sky-600'
                }`}>
                  <Palette className="w-3.5 h-3.5 stroke-[2.5]" />
                </div>
              </div>
            </div>
          </div>

        </div>
      </header>

      {/* HOME TAB CONTENT */}
      {visitedPortalTabs.has('home') && (
        <div className={activePortalTab === 'home' ? "block relative z-10" : "hidden"}>
          <motion.div
            initial={false}
            animate={{ 
              opacity: activePortalTab === 'home' ? 1 : 0, 
              x: activePortalTab === 'home' ? 0 : (portalDirection > 0 ? -20 : 20) 
            }}
            transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
            className="w-full"
          >
            <DashboardTab
              student={student}
              studentId={studentId}
              studentFullName={studentFullName}
              setShowWeeklyScheduleModal={setShowWeeklyScheduleModal}
              getWeekStart={getWeekStart}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              setCurrentPage={setCurrentPage}
              setActivePortalTab={setActivePortalTab}
              homeworkSessions={homeworkSessions}
              classes={classes}
              formatVND={formatVND}
              isNationalDayTheme={isNationalDayActive}
              subStyle={themeSettings.subStyle}
              onChangeSubStyle={(style) => {
                setThemeSettings(prev => ({
                  ...prev,
                  subStyle: style,
                  isNationalDayEnabled: true,
                  activeThemeId: 'national-day'
                }));
              }}
              onOpenThemeSettings={() => setIsThemeSettingsOpen(true)}
              bookingConfig={bookingConfig}
              bookingWindow={bookingWindow}
              studentBookedSlots={studentBookedSlots}
            />
          </motion.div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6 mt-6 relative z-20">
        {/* Tab Content Area */}

        {/* Booking Tab (Self-Service Slot Booking) */}
        {visitedPortalTabs.has('booking') && (
          <div className={activePortalTab === 'booking' ? "block" : "hidden"}>
            <motion.div
              initial={false}
              animate={{ 
                opacity: activePortalTab === 'booking' ? 1 : 0, 
                x: activePortalTab === 'booking' ? 0 : (portalDirection > 0 ? -20 : 20) 
              }}
              transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
              className="w-full"
            >
              <StudentBooking
                tutorId={tutorId}
                studentId={studentId}
                studentName={studentFullName}
                studentAliases={studentAliases}
                studentColor={student?.customColor || student?.color}
              />
            </motion.div>
          </div>
        )}

        {/* History Tab (Study History Timeline) */}
        {visitedPortalTabs.has('history') && (
          <div className={activePortalTab === 'history' ? "block" : "hidden"}>
            <motion.div
              initial={false}
              animate={{ 
                opacity: activePortalTab === 'history' ? 1 : 0, 
                x: activePortalTab === 'history' ? 0 : (portalDirection > 0 ? -20 : 20) 
              }}
              transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
              className="w-full"
            >
              <HistoryTab
                filteredClasses={filteredClasses}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                setCurrentPage={setCurrentPage}
                paginatedClasses={paginatedClasses}
                sortedClasses={sortedClasses}
                student={student}
                showFee={showFee}
                downloadingFileId={downloadingFileId}
                handleDownloadHomework={handleDownloadHomework}
                setActivePortalTab={setActivePortalTab}
                setSelectedHomeworkId={setSelectedHomeworkId}
              />
            </motion.div>
          </div>
        )}

        {/* Homework Tab */}
        {visitedPortalTabs.has('homework') && (
          <div className={activePortalTab === 'homework' ? "block" : "hidden"}>
            <motion.div
              initial={false}
              animate={{ 
                opacity: activePortalTab === 'homework' ? 1 : 0, 
                x: activePortalTab === 'homework' ? 0 : (portalDirection > 0 ? -20 : 20) 
              }}
              transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
              className="w-full"
            >
              <HomeworkTab
                homeworkSessions={homeworkSessions}
                paginatedHomework={paginatedHomework}
                selectedHomeworkId={selectedHomeworkId}
                setSelectedHomeworkId={setSelectedHomeworkId}
                activeHomeworkFormType={activeHomeworkFormType}
                setActiveHomeworkFormType={setActiveHomeworkFormType}
                answerText={answerText}
                setAnswerText={setAnswerText}
                answerFile={answerFile}
                setAnswerFile={setAnswerFile}
                answerAudio={answerAudio}
                setAnswerAudio={setAnswerAudio}
                isDragging={isDragging}
                setIsDragging={setIsDragging}
                quizAnswers={quizAnswers}
                setQuizAnswers={setQuizAnswers}
                fileError={fileError}
                setFileError={setFileError}
                submittingAnswer={submittingAnswer}
                uploadProgress={uploadProgress}
                autoSaveStatus={autoSaveStatus}
                downloadingFileId={downloadingFileId}
                downloadProgress={downloadProgress}
                handleDownloadHomework={handleDownloadHomework}
                handleSelectHomeworkForSubmission={handleSelectHomeworkForSubmission}
                handleSubmitQuiz={handleSubmitQuiz}
                handleSubmitAnswer={handleSubmitAnswer}
                handleWithdrawSubmission={handleWithdrawSubmission}
                handleFileChange={handleFileChange}
                fileInputRef={fileInputRef}
                expandedHomeworkIds={expandedHomeworkIds}
                setExpandedHomeworkIds={setExpandedHomeworkIds}
                isNationalDayTheme={isNationalDayActive}
              />
            </motion.div>
          </div>
        )}

        {/* Payment Tab */}
        {visitedPortalTabs.has('payment') && (
          <div className={activePortalTab === 'payment' ? "block" : "hidden"}>
            <motion.div
              initial={false}
              animate={{ 
                opacity: activePortalTab === 'payment' ? 1 : 0, 
                x: activePortalTab === 'payment' ? 0 : (portalDirection > 0 ? -20 : 20) 
              }}
              transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
              className="w-full"
            >
              <PaymentTab
                paymentSettings={paymentSettings}
                student={student}
                showFee={showFee}
                setShowFee={setShowFee}
                unpaidTotal={unpaidTotal}
                getVietQrBankId={getVietQrBankId}
                getTransferNote={getTransferNote}
                setZoomedQr={setZoomedQr}
                downloadQrCode={downloadQrCode}
                pendingNotification={pendingNotification}
                handleConfirmPayment={handleConfirmPayment}
                submittingPayment={submittingPayment}
                qrNonce={qrNonce}
                isExpired={isQrExpired}
                isRefreshing={isQrRefreshing}
                secondsRemaining={qrSecondsRef.current} /* not used reactively anymore */
                handleRefreshQr={handleRefreshQr}
                isNationalDayTheme={isNationalDayActive}
              />
            </motion.div>
          </div>
        )}

        {/* Profile Tab */}
        {visitedPortalTabs.has('profile') && (
          <div className={activePortalTab === 'profile' ? "block" : "hidden"}>
            <motion.div
              initial={false}
              animate={{ 
                opacity: activePortalTab === 'profile' ? 1 : 0, 
                x: activePortalTab === 'profile' ? 0 : (portalDirection > 0 ? -20 : 20) 
              }}
              transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
              className="w-full"
            >
            <ProfileTab
              student={student}
              studentFullName={studentFullName}
              sysPermission={sysPermission}
              requestSysPermission={requestSysPermission}
              sendSysTestNotification={sendSysTestNotification}
              handleInstallClick={handleInstallClick}
              setActivePortalTab={setActivePortalTab}
              onUpdateStudent={handleUpdateStudentFromPortal}
              isNationalDayTheme={isNationalDayActive}
            />

            </motion.div>
          </div>
        )}

        {/* Pagination Section */}
        {!['payment', 'home', 'profile'].includes(activePortalTab) && totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 bg-white/80 backdrop-blur-xl rounded-3xl border border-sky-50 shadow-sm">
            <div className="text-xs sm:text-sm text-slate-500">
              Hiển thị <span className="font-semibold text-slate-700">{((currentPage - 1) * CLASSES_PER_PAGE) + 1}</span> - <span className="font-semibold text-slate-700">{Math.min(currentPage * CLASSES_PER_PAGE, activePortalTab === 'history' ? filteredClasses.length : homeworkSessions.length)}</span> trong tổng số <span className="font-semibold text-slate-700">{activePortalTab === 'history' ? filteredClasses.length : homeworkSessions.length}</span> mục
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:pointer-events-none transition-colors flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline font-medium">Trước</span>
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                      currentPage === page
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:pointer-events-none transition-colors flex items-center gap-1"
              >
                <span className="hidden sm:inline font-medium">Sau</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Zoomed QR Modal */}
      <AnimatePresence>
        {zoomedQr && paymentSettings && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80  z-[9999] flex items-center justify-center p-4"
            onClick={() => setZoomedQr(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white/80 backdrop-blur-xl p-6 rounded-3xl max-w-sm w-full relative shadow-2xl flex flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setZoomedQr(false)}
                className="absolute top-4 right-4 p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-full transition-colors border-none outline-none cursor-pointer flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider mb-4 mt-2">Mã QR Thanh Toán</h3>
              
              <img
                src={`https://img.vietqr.io/image/${getVietQrBankId(paymentSettings.bankId)}-${paymentSettings.accountNo}-${paymentSettings.qrTemplate}.png?${unpaidTotal > 0 ? `amount=${unpaidTotal}&` : ''}addInfo=${encodeURIComponent(getTransferNote(qrNonce.toString().slice(-4)))}&accountName=${encodeURIComponent(paymentSettings.accountName)}&t=${qrNonce}`}
                alt="VietQR Payment Code Large"
                className={`w-72 h-72 object-contain rounded-xl border border-slate-100 shadow-inner ${isQrExpired ? 'filter blur-md opacity-20' : ''}`}
              />
              {isQrExpired && (
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-10">
                  <div className="bg-slate-900/90 text-rose-300 px-6 py-4 rounded-2xl flex flex-col items-center text-center backdrop-blur-sm shadow-xl">
                    <Lock className="w-8 h-8 mb-3 opacity-80" />
                    <p className="font-bold text-lg text-rose-200">Mã QR đã hết hạn!</p>
                    <p className="text-sm text-slate-300 mt-2 max-w-[250px]">Đóng để tải lại mã QR động bảo mật mới.</p>
                  </div>
                </div>
              )}

              <p className="text-xs text-slate-500 text-center font-medium mt-4 px-2 leading-relaxed">
                Quét mã bằng ứng dụng ngân hàng của bạn, hoặc tải xuống điện thoại để thanh toán nhanh chóng.
              </p>

              <div className="mt-5 flex gap-3 w-full">
                <button
                  type="button"
                  onClick={() => setZoomedQr(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer border-none outline-none"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={downloadQrCode}
                  className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-500/10 flex items-center justify-center gap-1.5 transition-colors cursor-pointer border-none outline-none"
                >
                  <Download className="w-4 h-4" /> Tải xuống máy
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* 5. WEEKLY SCHEDULE MODAL */}
        {showWeeklyScheduleModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-md z-[9999] flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setShowWeeklyScheduleModal(false)}
          >
            <motion.div
              initial={{ scale: 0.92, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.92, y: 20, opacity: 0 }}
              transition={{ type: "spring", duration: 0.4 }}
              className={
                isNationalDayActive
                  ? "bg-gradient-to-br from-red-950 via-red-900 to-amber-950 text-white rounded-[32px] max-w-2xl w-full relative shadow-[0_25px_60px_-15px_rgba(180,20,20,0.5)] border-2 border-[#ffc107] border-b-[8px] border-b-amber-600 overflow-hidden text-left flex flex-col my-6 mx-auto"
                  : "bg-white rounded-[32px] max-w-2xl w-full relative shadow-[0_25px_60px_-15px_rgba(0,0,0,0.25)] border-2 border-slate-200 border-b-[8px] border-b-slate-300 overflow-hidden text-left flex flex-col my-6 mx-auto"
              }
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className={
                isNationalDayActive
                  ? "bg-gradient-to-r from-red-950 via-red-900 to-amber-950 text-white p-5 sm:p-6 border-b-4 border-b-amber-600 flex items-center justify-between relative overflow-hidden shrink-0"
                  : "bg-gradient-to-r from-[#154398] via-[#2563EB] to-[#3D8BFF] text-white p-5 sm:p-6 border-b-4 border-b-blue-900 flex items-center justify-between relative overflow-hidden shrink-0"
              }>
                {/* Glow background accent */}
                <div className={
                  isNationalDayActive
                    ? "absolute -right-8 -bottom-8 w-36 h-36 bg-[#ffff00]/15 rounded-full blur-2xl pointer-events-none"
                    : "absolute -right-8 -bottom-8 w-36 h-36 bg-white/15 rounded-full blur-2xl pointer-events-none"
                } />

                <div className="flex items-center gap-3.5 relative z-10 min-w-0">
                  <div className={
                    isNationalDayActive
                      ? "w-12 h-12 rounded-2xl bg-[#ffff00]/20 backdrop-blur-md flex items-center justify-center border-2 border-[#ffc107]/70 text-[#ffff00] shadow-inner shrink-0"
                      : "w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center border-2 border-white/30 text-yellow-300 shadow-inner shrink-0"
                  }>
                    <Calendar className="w-6 h-6 stroke-[2.5]" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className={`font-black text-base sm:text-xl tracking-wide uppercase leading-tight truncate ${
                        isNationalDayActive ? 'text-[#ffff00] drop-shadow-sm' : 'text-white'
                      }`}>
                        Thời khóa biểu tuần này {isNationalDayActive ? '🇻🇳' : ''}
                      </h3>
                    </div>
                    <p className={`text-xs font-bold mt-1 flex items-center gap-1.5 ${
                      isNationalDayActive ? 'text-amber-200/90' : 'text-sky-100/90'
                    }`}>
                      <span className={`w-2 h-2 rounded-full animate-pulse ${
                        isNationalDayActive ? 'bg-[#ffff00]' : 'bg-emerald-400'
                      }`} />
                      Cơ sở dữ liệu lịch học đồng bộ thực tế
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowWeeklyScheduleModal(false)}
                  className={
                    isNationalDayActive
                      ? "w-10 h-10 rounded-2xl bg-red-900/80 hover:bg-red-800 text-amber-200 hover:text-white flex items-center justify-center transition-all border-2 border-[#ffc107]/60 border-b-3 border-b-amber-600 active:translate-y-0.5 cursor-pointer shrink-0 ml-2 shadow-sm"
                      : "w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all border-2 border-white/20 border-b-3 border-b-white/30 active:translate-y-0.5 cursor-pointer shrink-0 ml-2 shadow-sm"
                  }
                  title="Đóng thời khóa biểu"
                >
                  <X className="w-5 h-5 stroke-[2.5]" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-5 sm:p-6 space-y-5 max-h-[72vh] overflow-y-auto custom-scrollbar">
                {/* Notification Banner */}
                <div className={
                  isNationalDayActive
                    ? "bg-gradient-to-r from-red-900/60 via-red-950/70 to-amber-950/60 border-2 border-[#ffc107]/60 border-b-4 border-b-amber-600/80 p-4 rounded-2xl text-amber-100 flex items-start gap-3 shadow-sm"
                    : "bg-gradient-to-r from-sky-50 to-blue-50/80 border-2 border-sky-200 border-b-4 border-b-sky-300 p-4 rounded-2xl text-sky-950 flex items-start gap-3 shadow-xs"
                }>
                  <div className={
                    isNationalDayActive
                      ? "w-8 h-8 rounded-xl bg-[#ffff00]/20 text-[#ffff00] border border-[#ffc107]/50 flex items-center justify-center shrink-0 mt-0.5 font-bold"
                      : "w-8 h-8 rounded-xl bg-sky-100 text-sky-700 border border-sky-200 flex items-center justify-center shrink-0 mt-0.5 font-bold"
                  }>
                    <Sparkles className="w-4 h-4 stroke-[2.5]" />
                  </div>
                  <div className="min-w-0">
                    <h4 className={`text-xs font-black uppercase tracking-wider mb-0.5 ${
                      isNationalDayActive ? 'text-[#ffff00]' : 'text-sky-900'
                    }`}>
                      Lịch học chính thức
                    </h4>
                    <p className={`text-xs sm:text-sm font-semibold leading-relaxed ${
                      isNationalDayActive ? 'text-amber-100' : 'text-sky-900'
                    }`}>
                      Lịch học của bạn đã được giáo viên sắp xếp và xác nhận chính thức trên hệ thống. Thông tin được cập nhật trực tiếp theo thời gian thực.
                    </p>
                  </div>
                </div>

                {/* Events & Schedule List */}
                {(() => {
                  const currentWeekStart = getWeekStart(new Date());
                  const currentWeekObj = getWeekInfoFromDate(new Date(), new Date());
                  const nextWeekObj = getNextWeekInfo(currentWeekObj);
                  const nextWeekBookingStatus = getWeekBookingStatus(nextWeekObj, currentBookingTime, bookingConfig);
                  const targetWeekStart = nextWeekObj.startDateStr;
                  const isTargetWeekAvailable = true;
                  const effectiveModalWeekStart = (modalScheduleWeekFilter === 'target' && targetWeekStart) ? targetWeekStart : currentWeekStart;
                  const isViewingTargetWeek = modalScheduleWeekFilter === 'target' && isTargetWeekAvailable;
                  const activeSyncedEvents = (student?.syncedEvents || []).filter(e => e.weekStart === effectiveModalWeekStart && e.confirmed);

                  // Chuyển đổi các ca học đã đăng ký từ cổng đặt lịch thành event để hiển thị trên bảng lịch
                  const activeBookedSlotsAsEvents = (studentBookedSlots || [])
                    .filter(s => {
                      const slotWeekStart = getWeekStart(new Date(s.date));
                      return slotWeekStart === effectiveModalWeekStart;
                    })
                    .map(s => ({
                      id: s.id,
                      summary: s.notes ? `${s.notes} (Đã đăng ký)` : 'Ca học đã đăng ký',
                      startDateTime: `${s.date}T${s.startTime}:00`,
                      endDateTime: `${s.date}T${s.endTime}:00`,
                      confirmed: true,
                      weekStart: effectiveModalWeekStart,
                      isBookingSlot: true
                    }));

                  const combinedModalEvents = (() => {
                    const list = [...activeSyncedEvents];
                    for (const b of activeBookedSlotsAsEvents) {
                      if (!list.some(e => e.startDateTime === b.startDateTime)) {
                        list.push(b as any);
                      }
                    }
                    return list.sort((a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime());
                  })();

                  const formatEventDateTime = (startDateTimeStr: string) => {
                    if (!startDateTimeStr) return { dayName: 'Lịch học', dayShort: 'L', dateStr: '', timeStr: '' };
                    const d = new Date(startDateTimeStr);
                    const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
                    const shortDays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
                    const dayName = days[d.getDay()];
                    const dayShort = shortDays[d.getDay()];
                    const dateStr = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
                    const timeStr = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
                    return { dayName, dayShort, dateStr, timeStr };
                  };

                  return (
                    <div className="space-y-6">
                      {/* SECTION 1: Synced Confirmed Events for Selected Week */}
                      <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <h4 className={`text-xs font-black uppercase tracking-wider flex items-center gap-2 ${
                            isNationalDayActive ? 'text-amber-200' : 'text-slate-500'
                          }`}>
                            <CalendarCheck className={`w-4 h-4 ${isNationalDayActive ? 'text-[#ffff00]' : 'text-sky-600'}`} />
                            {isViewingTargetWeek 
                              ? `Lịch học tuần sau - Tuần ${nextWeekObj.weekNumber} (Đã chốt)` 
                              : `Lịch học tuần này (${new Date(currentWeekStart).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })} - Đã chốt)`}
                          </h4>

                          <div className="flex items-center gap-2">
                            {isTargetWeekAvailable && (
                              <div className={`p-0.5 rounded-xl flex items-center gap-1 border ${
                                isNationalDayActive ? 'bg-red-950/70 border-[#ffc107]/40' : 'bg-slate-100 border-slate-200'
                              }`}>
                                <button
                                  type="button"
                                  onClick={() => setModalScheduleWeekFilter('current')}
                                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                                    modalScheduleWeekFilter === 'current'
                                      ? (isNationalDayActive ? 'bg-[#ffff00] text-red-950 shadow-xs' : 'bg-white text-slate-800 shadow-xs')
                                      : (isNationalDayActive ? 'text-amber-100 hover:text-white' : 'text-slate-600 hover:text-slate-900')
                                  }`}
                                >
                                  Tuần Này
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setModalScheduleWeekFilter('target')}
                                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                                    modalScheduleWeekFilter === 'target'
                                      ? (isNationalDayActive ? 'bg-[#ffff00] text-red-950 shadow-xs' : 'bg-emerald-600 text-white shadow-xs')
                                      : (isNationalDayActive ? 'text-amber-100 hover:text-white' : 'text-slate-600 hover:text-slate-900')
                                  }`}
                                >
                                  <span>Tuần Sau</span>
                                  {nextWeekBookingStatus.isOpen && (
                                    <span className={`w-1.5 h-1.5 rounded-full ${modalScheduleWeekFilter === 'target' ? 'bg-white' : 'bg-emerald-500'}`} />
                                  )}
                                </button>
                              </div>
                            )}

                            <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${
                              isNationalDayActive
                                ? 'bg-red-900/80 text-[#ffff00] border-[#ffc107]/50'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}>
                              {combinedModalEvents.length} buổi học
                            </span>
                          </div>
                        </div>

                        {combinedModalEvents.length > 0 ? (
                          <div className="space-y-3">
                            {combinedModalEvents.map((event) => {
                              const { dayName, dayShort, dateStr, timeStr } = formatEventDateTime(event.startDateTime);
                              return (
                                <div
                                  key={event.id}
                                  className={
                                    isNationalDayActive
                                      ? "p-4 bg-gradient-to-r from-red-950 via-red-900 to-amber-950 rounded-2xl border-2 border-[#ffc107]/70 border-b-4 border-b-amber-600/90 shadow-md flex items-center justify-between gap-4 text-white hover:border-[#ffc107] transition-all"
                                      : "p-4 bg-white rounded-2xl border-2 border-emerald-200 border-b-4 border-b-emerald-300/90 shadow-xs flex items-center justify-between gap-4 hover:border-emerald-300 transition-all"
                                  }
                                >
                                  <div className="flex items-center gap-3.5 min-w-0">
                                    <div className={
                                      isNationalDayActive
                                        ? "w-12 h-12 rounded-2xl bg-gradient-to-b from-red-800 to-amber-800 text-[#ffff00] flex flex-col items-center justify-center font-black border-2 border-[#ffc107] border-b-3 border-b-amber-900 shadow-sm shrink-0"
                                        : "w-12 h-12 rounded-2xl bg-gradient-to-b from-emerald-500 to-teal-600 text-white flex flex-col items-center justify-center font-black border-2 border-emerald-400 border-b-3 border-b-emerald-700 shadow-sm shrink-0"
                                    }>
                                      <span className="text-xs leading-none uppercase">{dayShort}</span>
                                      <span className="text-[10px] opacity-90 font-mono mt-0.5">{dateStr.slice(0, 5)}</span>
                                    </div>
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-2">
                                        <span className={`font-black text-sm sm:text-base ${
                                          isNationalDayActive ? 'text-white' : 'text-slate-900'
                                        }`}>{dayName}</span>
                                        <span className={`text-xs font-bold ${
                                          isNationalDayActive ? 'text-amber-200/80' : 'text-slate-400'
                                        }`}>{dateStr}</span>
                                      </div>
                                      <p className={`text-xs font-bold truncate mt-0.5 ${
                                        isNationalDayActive ? 'text-amber-100' : 'text-slate-600'
                                      }`}>{event.summary || 'Lịch học với giáo viên'}</p>
                                    </div>
                                  </div>

                                  <div className="flex flex-col items-end shrink-0 gap-1">
                                    <span className={
                                      isNationalDayActive
                                        ? "font-mono text-xs sm:text-sm font-black text-[#ffff00] bg-red-950 px-3 py-1 rounded-xl border-2 border-[#ffc107]/60 border-b-3 border-b-amber-600 shadow-xs"
                                        : "font-mono text-xs sm:text-sm font-black text-[#154398] bg-blue-50 px-3 py-1 rounded-xl border-2 border-blue-200 border-b-3 border-b-blue-300 shadow-xs"
                                    }>
                                      {timeStr}
                                    </span>
                                    <span className={`text-[10px] font-black flex items-center gap-1 ${
                                      isNationalDayActive ? 'text-[#ffff00]' : 'text-emerald-600'
                                    }`}>
                                      <CheckCircle2 className={`w-3 h-3 ${isNationalDayActive ? 'text-[#ffff00]' : 'text-emerald-500'}`} />
                                      Đã xác nhận
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className={
                            isNationalDayActive
                              ? "p-6 sm:p-8 text-center bg-red-950/50 rounded-2xl border-2 border-dashed border-amber-500/50 space-y-2 text-amber-100"
                              : "p-6 sm:p-8 text-center bg-slate-50/80 rounded-2xl border-2 border-dashed border-slate-300 space-y-2"
                          }>
                            <Calendar className={`w-10 h-10 mx-auto mb-1 ${
                              isNationalDayActive ? 'text-[#ffff00]/70' : 'text-slate-300'
                            }`} />
                            <p className={`text-sm font-black ${
                              isNationalDayActive ? 'text-[#ffff00]' : 'text-slate-700'
                            }`}>
                              {isViewingTargetWeek
                                ? `Chưa có lịch học nào được chốt cho Tuần ${nextWeekObj.weekNumber}`
                                : 'Chưa có lịch học nào được chốt tuần này'}
                            </p>
                            <p className={`text-xs font-medium max-w-md mx-auto leading-relaxed ${
                              isNationalDayActive ? 'text-amber-200/80' : 'text-slate-500'
                            }`}>
                              {isViewingTargetWeek
                                ? (nextWeekBookingStatus.isOpen
                                    ? 'Cổng đăng ký ca học tuần sau đang mở! Hãy đăng ký ca học mong muốn để giáo viên sắp xếp và chốt lịch.'
                                    : nextWeekBookingStatus.message)
                                : 'Khi giáo viên sắp xếp và xác nhận lịch học, thông tin chi tiết sẽ tự động cập nhật ngay tại đây.'}
                            </p>
                            {isViewingTargetWeek && (
                              <button
                                type="button"
                                onClick={() => {
                                  setShowWeeklyScheduleModal(false);
                                  setActivePortalTab('booking');
                                  setCurrentPage(1);
                                }}
                                className={`mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-xs ${
                                  isNationalDayActive
                                    ? 'bg-[#ffff00] text-[#da251d] hover:bg-yellow-300'
                                    : nextWeekBookingStatus.isOpen
                                    ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-600/20'
                                    : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-600/20'
                                }`}
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>
                                  {nextWeekBookingStatus.isOpen
                                    ? `Đăng ký ca học Tuần ${nextWeekObj.weekNumber} ngay`
                                    : `Xem trước lịch Tuần ${nextWeekObj.weekNumber} (Mở 20:00 T7)`}
                                </span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* SECTION 2: Fixed Registered Schedule Breakdown */}
                      {student?.schedule && (
                        <div className={`space-y-3 pt-4 border-t ${
                          isNationalDayActive ? 'border-amber-500/30' : 'border-slate-200'
                        }`}>
                          <h4 className={`text-xs font-black uppercase tracking-wider flex items-center gap-2 ${
                            isNationalDayActive ? 'text-amber-200' : 'text-slate-500'
                          }`}>
                            <Clock className={`w-4 h-4 ${isNationalDayActive ? 'text-[#ffff00]' : 'text-sky-600'}`} />
                            Khung giờ đăng ký cố định hàng tuần
                          </h4>

                          {/* Teaching Format Info Banner */}
                          <div className={
                            isNationalDayActive
                              ? "p-4 bg-red-950/80 border-2 border-amber-500/50 border-b-4 border-b-amber-600 rounded-2xl flex items-center justify-between text-xs"
                              : "p-4 bg-slate-50 border-2 border-slate-200 border-b-4 border-b-slate-300 rounded-2xl flex items-center justify-between text-xs"
                          }>
                            <div>
                              <p className={`font-bold uppercase tracking-wider text-[10px] mb-0.5 ${
                                isNationalDayActive ? 'text-amber-200/80' : 'text-slate-400'
                              }`}>Hình thức giảng dạy</p>
                              <p className={`font-black text-sm ${
                                isNationalDayActive ? 'text-white' : 'text-slate-800'
                              }`}>Học trực tiếp (1 kèm 1 với giáo viên)</p>
                            </div>
                            <span className={
                              isNationalDayActive
                                ? "px-3 py-1 bg-[#ffff00] text-red-950 font-black rounded-xl border border-amber-500 text-xs shadow-xs"
                                : "px-3 py-1 bg-sky-100 text-sky-800 font-black rounded-xl border border-sky-200 text-xs shadow-xs"
                            }>
                              Đang áp dụng
                            </span>
                          </div>

                          {/* Schedule List */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {student.schedule.split(',').map((time, idx) => {
                              const standardDays = ['Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'Chủ Nhật'];
                              const displayDay = standardDays[idx] || `Buổi ${idx + 1}`;
                              return (
                                <div
                                  key={idx}
                                  className={
                                    isNationalDayActive
                                      ? "p-3.5 bg-red-900/50 border-2 border-amber-500/40 border-b-3 border-b-amber-600/70 rounded-2xl flex items-center justify-between text-xs shadow-xs text-white hover:border-[#ffc107] transition-all"
                                      : "p-3.5 bg-white border-2 border-slate-200 border-b-3 border-b-slate-300 rounded-2xl flex items-center justify-between text-xs shadow-xs hover:border-sky-300 transition-all"
                                  }
                                >
                                  <div className="flex items-center gap-3">
                                    <span className={
                                      isNationalDayActive
                                        ? "w-8 h-8 rounded-xl bg-[#ffff00]/20 text-[#ffff00] border border-[#ffc107]/50 flex items-center justify-center font-black text-xs shrink-0"
                                        : "w-8 h-8 rounded-xl bg-[#154398]/10 text-[#154398] border border-blue-200/60 flex items-center justify-center font-black text-xs shrink-0"
                                    }>
                                      {idx === 6 ? 'CN' : `T${idx + 2}`}
                                    </span>
                                    <div>
                                      <p className={`font-black ${
                                        isNationalDayActive ? 'text-white' : 'text-slate-800'
                                      }`}>Thứ {displayDay}</p>
                                      <p className={`text-[10px] font-medium ${
                                        isNationalDayActive ? 'text-amber-200/80' : 'text-slate-400'
                                      }`}>Khung giờ mặc định</p>
                                    </div>
                                  </div>
                                  <span className={
                                    isNationalDayActive
                                      ? "font-mono text-xs font-black text-[#ffff00] bg-red-950 px-2.5 py-1 rounded-lg border border-amber-500/40"
                                      : "font-mono text-xs font-black text-[#154398] bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-100"
                                  }>
                                    {time.trim()}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Modal Footer */}
              <div className={
                isNationalDayActive
                  ? "bg-red-950 border-t-2 border-amber-500/40 p-4 sm:px-6 flex items-center justify-between shrink-0"
                  : "bg-slate-50 border-t-2 border-slate-200 p-4 sm:px-6 flex items-center justify-between shrink-0"
              }>
                <div className={`hidden sm:flex items-center gap-2 text-xs font-bold ${
                  isNationalDayActive ? 'text-amber-200/80' : 'text-slate-500'
                }`}>
                  <ShieldCheck className={`w-4 h-4 ${isNationalDayActive ? 'text-[#ffff00]' : 'text-emerald-500'}`} />
                  <span>Dữ liệu được cập nhật bởi Giáo viên</span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowWeeklyScheduleModal(false)}
                  className={
                    isNationalDayActive
                      ? "w-full sm:w-auto px-6 py-3 bg-[#ffff00] hover:bg-yellow-300 text-red-950 text-xs sm:text-sm font-black rounded-2xl transition-all cursor-pointer border-2 border-[#ffc107] border-b-[5px] border-b-amber-600 shadow-md active:translate-y-1 active:border-b-2 flex items-center justify-center gap-2"
                      : "w-full sm:w-auto px-6 py-3 bg-[#154398] hover:bg-blue-800 text-white text-xs sm:text-sm font-black rounded-2xl transition-all cursor-pointer border-2 border-blue-900 border-b-[5px] border-b-blue-950 shadow-md active:translate-y-1 active:border-b-2 flex items-center justify-center gap-2"
                  }
                >
                  <span>Đóng thời khóa biểu</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
              <div className="p-6 bg-gradient-to-tr from-sky-50 to-teal-50/70 border-b border-slate-100/80 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center border border-sky-200/50">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900">Ghim vào Màn hình chính</h3>
                    <p className="text-xs text-slate-500 font-medium">Trải nghiệm cổng Học viên như một ứng dụng thực thụ</p>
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
                      <p className="text-xs text-teal-600 bg-teal-50 px-3 py-1.5 rounded-lg font-bold border border-teal-100/50 inline-block">
                        Dành cho trình duyệt Safari trên iOS
                      </p>
                      <div className="space-y-3.5 text-xs text-slate-600 leading-relaxed">
                        <div className="flex gap-3">
                          <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">1</span>
                          <p>Mở cổng này bằng trình duyệt <strong className="text-slate-800">Safari</strong> trên iPhone/iPad của bạn.</p>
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
                          <p>Mở cổng bằng trình duyệt <strong className="text-slate-800">Chrome</strong> trên điện thoại Android của bạn.</p>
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
                            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-sky-500 to-teal-500 text-white font-bold rounded-xl text-xs shadow-md shadow-sky-500/10 hover:shadow-lg transition-all border-none cursor-pointer"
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
                            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-sky-500 to-teal-500 text-white font-bold rounded-xl text-xs shadow-md shadow-sky-500/10 hover:shadow-lg transition-all border-none cursor-pointer"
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

      {/* Fullscreen Interactive Quiz Overlay at Root Level to avoid list-item rendering jitters */}
      <AnimatePresence>
        {activePortalTab === 'homework' && activeHomeworkFormType === 'quiz' && selectedHomeworkId && (
          (() => {
            const activeQuizClass = classes.find(c => c.id === selectedHomeworkId);
            if (!activeQuizClass) return null;
            return (
              <DuolingoQuiz
                cls={activeQuizClass}
                quizAnswers={quizAnswers}
                setQuizAnswers={setQuizAnswers}
                handleSubmitQuiz={handleSubmitQuiz}
                submittingAnswer={submittingAnswer}
                autoSaveStatus={autoSaveStatus}
                fileError={fileError}
                setFileError={setFileError}
                onClose={() => {
                  setSelectedHomeworkId(null);
                  setActiveHomeworkFormType(null);
                }}
              />
            );
          })()
        )}
      </AnimatePresence>
      
      {/* Floating Capsule Dock (Mobile) */}
      {!activeHomeworkFormType && !selectedHomeworkId && (
        <nav 
          aria-label="Student Mobile Navigation"
          className={`sm:hidden fixed bottom-[calc(0.85rem+env(safe-area-inset-bottom,0px))] left-2.5 right-2.5 sm:left-4 sm:right-4 max-w-md mx-auto z-50 pointer-events-auto backdrop-blur-xl border rounded-full px-2 py-1.5 transition-all shadow-lg shadow-slate-900/5 ${
            isNationalDayActive
              ? 'bg-red-950/90 border-[#ffc107]/40 text-white'
              : 'bg-white/90 dark:bg-slate-900/90 border-slate-200/80 dark:border-white/10'
          }`}
        >
          <div className="flex items-center justify-around w-full py-0.5 px-0.5">
            {[
              { 
                id: 'home', icon: Home, label: 'Trang chủ', 
                activePill: isNationalDayActive ? 'bg-[#ffff00]/95 text-[#da251d] border border-[#ffc107]' : 'bg-sky-50 text-sky-600 border border-sky-200',
                activeIconColor: isNationalDayActive ? 'text-[#da251d]' : 'text-sky-600',
                inactiveColor: isNationalDayActive ? 'text-amber-200/70 hover:text-white' : 'text-slate-400 hover:text-slate-600'
              },
              { 
                id: 'booking', icon: CalendarCheck, label: 'Đặt lịch', 
                activePill: isNationalDayActive ? 'bg-amber-400/95 text-red-950 border border-amber-300' : 'bg-emerald-50 text-emerald-600 border border-emerald-200',
                activeIconColor: isNationalDayActive ? 'text-red-950' : 'text-emerald-600',
                inactiveColor: isNationalDayActive ? 'text-amber-200/70 hover:text-white' : 'text-slate-400 hover:text-slate-600'
              },
              { 
                id: 'history', icon: BookOpen, label: 'Lịch sử', 
                activePill: isNationalDayActive ? 'bg-amber-300/95 text-red-950 border border-amber-200' : 'bg-teal-50 text-teal-600 border border-teal-200',
                activeIconColor: isNationalDayActive ? 'text-red-950' : 'text-teal-600',
                inactiveColor: isNationalDayActive ? 'text-amber-200/70 hover:text-white' : 'text-slate-400 hover:text-slate-600'
              },
              { 
                id: 'homework', icon: Target, label: 'Bài tập', 
                badge: homeworkSessions.filter(c => !c.studentSubmission && !c.studentQuizSubmission).length,
                activePill: isNationalDayActive ? 'bg-yellow-300/95 text-red-950 border border-yellow-200' : 'bg-amber-50 text-amber-600 border border-amber-200',
                activeIconColor: isNationalDayActive ? 'text-red-950' : 'text-amber-600',
                inactiveColor: isNationalDayActive ? 'text-amber-200/70 hover:text-white' : 'text-slate-400 hover:text-slate-600'
              },
              { 
                id: 'payment', icon: Gem, label: 'Thanh toán', 
                activePill: isNationalDayActive ? 'bg-emerald-400/95 text-red-950 border border-emerald-300' : 'bg-rose-50 text-rose-500 border border-rose-200',
                activeIconColor: isNationalDayActive ? 'text-red-950' : 'text-rose-500',
                inactiveColor: isNationalDayActive ? 'text-amber-200/70 hover:text-white' : 'text-slate-400 hover:text-slate-600'
              },
              { 
                id: 'profile', icon: User, label: 'Hồ sơ', 
                activePill: isNationalDayActive ? 'bg-rose-300/95 text-red-950 border border-rose-200' : 'bg-purple-50 text-purple-600 border border-purple-200',
                activeIconColor: isNationalDayActive ? 'text-red-950' : 'text-purple-600',
                inactiveColor: isNationalDayActive ? 'text-amber-200/70 hover:text-white' : 'text-slate-400 hover:text-slate-600'
              }
            ].map(tab => {
              const isActive = activePortalTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActivePortalTab(tab.id as any);
                    setCurrentPage(1);
                    if (tab.id === 'payment') setShowFee(true);
                  }}
                  className="relative flex items-center justify-center flex-1 max-w-[44px] min-w-0 aspect-square rounded-full transition-all duration-200 outline-none cursor-pointer"
                  title={tab.label}
                  aria-label={tab.label}
                >
                  {/* Sliding active pill indicator (clean, no glow) */}
                  {isActive && (
                    <motion.div
                      layoutId="activeStudentMobilePill"
                      className={`absolute inset-0 rounded-full ${tab.activePill}`}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}

                  {/* Icon & Badge */}
                  <span className={`relative z-10 flex items-center justify-center transition-colors duration-200 ${
                    isActive ? tab.activeIconColor : tab.inactiveColor
                  }`}>
                    <Icon className="w-5 h-5 shrink-0" strokeWidth={isActive ? 2.2 : 1.8} />
                    {!!tab.badge && tab.badge > 0 && (
                      <span className="absolute -top-1 -right-1.5 min-w-[15px] h-3.5 px-0.5 bg-rose-500 border border-white rounded-full flex items-center justify-center text-[8px] font-black text-white shadow-xs">
                        {tab.badge > 9 ? '9+' : tab.badge}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
      
      {/* Version Footer */}
      <footer className="max-w-7xl mx-auto mt-16 pt-8 pb-12 border-t border-slate-200/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold text-slate-400">
        <p>© 2026 TutorFlow. Được gửi từ <span className="font-bold text-slate-500">TutorFlow Platform</span>.</p>
        <div className="flex items-center gap-1.5 px-3 py-1 bg-white border border-slate-200/50 rounded-full select-none text-slate-500 hover:bg-slate-50 hover:text-slate-600 transition-all">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Version v1.32.7</span>
        </div>
      </footer>

      {/* Student Real-time App Update Notification Modal */}
      <StudentAppUpdateBanner tutorId={tutorId} currentAppVersion="v1.32.7" />

      {/* Theme Settings Modal for Student Portal */}
      <ThemeSettingsModal
        isOpen={isThemeSettingsOpen}
        onClose={() => setIsThemeSettingsOpen(false)}
        themeSettings={themeSettings}
        setThemeSettings={setThemeSettings}
        studentName={student?.name}
        onNavigateToProfile={() => {
          setActivePortalTab('profile');
          setIsThemeSettingsOpen(false);
        }}
      />

      {/* Scroll to Top Button (Mobile) */}
      <AnimatePresence>
        {false && (
          <motion.button
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.8 }}
            transition={{ duration: 0.2 }}
            onClick={scrollToTop}
            className="sm:hidden fixed bottom-24 right-4 z-40 w-12 h-12 bg-sky-500 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-sky-600 transition-colors border-2 border-white"
          >
            <ArrowUp className="w-6 h-6" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

