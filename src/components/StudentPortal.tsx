import React, { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import { doc, getDoc, collection, getDocs, query, where, updateDoc, addDoc, onSnapshot, deleteDoc, writeBatch, orderBy } from 'firebase/firestore';
import { Student, ClassSession, PaymentSettings, formatVND } from '../types';
import { 
  BookOpen, Target, Gem, Shield, Calendar, CheckCircle2, XCircle, AlertCircle, TrendingUp, 
  Wallet, ChevronLeft, ChevronRight, Paperclip, FileText, Upload, 
  X, Send, Star, MessageSquare, Clock, AlertTriangle, Download, Check,
  QrCode, CreditCard, Copy, ExternalLink, ShieldCheck, Maximize2, Bell, BellOff,
  Eye, EyeOff, Search, Award, Home, ChevronDown, User, MapPin, GraduationCap, Briefcase,
  Camera, ArrowUp, Smile, Sparkles, Smartphone, Plus, ArrowUpFromLine, MoreVertical, Mic, Square,
  Flame, Trophy, Coins
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend 
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from './ui/Button';
import { type ClassValue, clsx } from "clsx"
import { toast } from 'sonner';
import { downloadBase64File } from '../lib/utils';
import ClientPortal from './ClientPortal';
import { HistoryTab } from './student-portal/HistoryTab';
import { PaymentTab } from './student-portal/PaymentTab';
import { HomeworkTab } from './student-portal/HomeworkTab';
import { DuolingoQuiz } from './student-portal/DuolingoQuiz';
import { MascotOwl } from './student-portal/MascotOwl';
import { useSystemNotifications } from '../hooks/useSystemNotifications';


const DefaultAvatar = ({ gender }: { gender?: string }) => {
  const isFemale = gender === 'Nữ';
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full bg-[#e9ebee] overflow-hidden" preserveAspectRatio="xMidYMid meet">
      <path d="M50 55c-15.5 0-28 12.5-28 28v17h56V83c0-15.5-12.5-28-28-28z" fill="#ffffff" />
      <path d="M50 51c11 0 20-9 20-20S61 11 50 11 30 20 30 31s9 20 20 20z" fill="#ffffff" />
      {isFemale && (
        <path d="M50 10C35 10 24 22 24 36c0 10 5 18 12 23-2-5-2-10-2-15 0-10 7-18 16-18s16 8 16 18c0 5 0 10-2 15 7-5 12-13 12-23 0-14-11-26-26-26z" fill="#ffffff" />
      )}
    </svg>
  );
};

interface Props {
  tutorId: string;
  studentId: string;
}

export default function StudentPortal({ tutorId, studentId }: Props) {
  const [student, setStudent] = useState<Student | null>(null);
  const [classes, setClasses] = useState<ClassSession[]>([]);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings | null>(null);
  const [paymentError, setPaymentError] = useState<string>('');
  const [showPaymentDetails, setShowPaymentDetails] = useState(false);
  const [showFee, setShowFee] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [zoomedQr, setZoomedQr] = useState(false);
  const [pendingNotification, setPendingNotification] = useState<any>(null);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [activePortalTab, setActivePortalTab] = useState<'home' | 'history' | 'homework' | 'payment' | 'profile'>('home');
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
      window.scrollTo(0, run);
      if (timeElapsed < duration) {
        requestAnimationFrame(animation);
      } else {
        window.scrollTo(0, 0);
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

    setLoading(true);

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
        setPaymentSettings(snap.data() as PaymentSettings);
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
    const unsubClasses = onSnapshot(classesQuery, (snap) => {
      const classesData = snap.docs.map(doc => {
        const data = doc.data() as ClassSession;
        return {
          ...data,
          id: data.id || doc.id
        };
      });
      // Sort descending by date
      classesData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setClasses(classesData);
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

  const handleAutoSaveDraft = async (cls: ClassSession, currentText: string, currentQuizAnswers: any) => {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    try {
      const classRef = doc(db, `users/${tutorId}/classes`, cls.id);
      
      if (cls.homeworkQuiz && cls.homeworkQuiz.length > 0) {
        // Quiz auto-save
        const quizSubmission = {
          answers: currentQuizAnswers,
          submittedAt: new Date().toISOString(),
          score: 'Bản nháp',
          isDraft: true
        };
        
        await updateDoc(classRef, {
          studentQuizSubmission: quizSubmission
        });

        setClasses(prev => prev.map(c => c.id === cls.id ? {
          ...c,
          studentQuizSubmission: quizSubmission
        } : c));
      } else {
        // Traditional auto-save
        const submission = {
          text: currentText.trim(),
          submittedAt: new Date().toISOString(),
          isDraft: true,
          file: answerFile,
          audio: answerAudio
        };

        await updateDoc(classRef, {
          studentSubmission: submission
        });

        setClasses(prev => prev.map(c => c.id === cls.id ? {
          ...c,
          studentSubmission: submission
        } : c));
      }
      setAutoSaveStatus('saved');
      setTimeout(() => setAutoSaveStatus('idle'), 3000);
    } catch (err) {
      console.error('Error auto-saving draft:', err);
      setAutoSaveStatus('error');
    } finally {
      isSavingRef.current = false;
    }
  };

  useEffect(() => {
    if (!selectedHomeworkId) {
      setAutoSaveStatus('idle');
      return;
    }
    const cls = classes.find(c => c.id === selectedHomeworkId);
    if (!cls) return;

    const isQuiz = !!cls.homeworkQuiz && cls.homeworkQuiz.length > 0;
    if (isQuiz) {
      if (cls.studentQuizSubmission && !cls.studentQuizSubmission.isDraft) return;
    } else {
      if (cls.studentSubmission && !cls.studentSubmission.isDraft) return;
    }

    if (!isQuiz && !answerText.trim() && !answerFile && !answerAudio) return;
    if (isQuiz && Object.keys(quizAnswers).length === 0) return;

    setAutoSaveStatus('saving');
    const timer = setTimeout(() => {
      handleAutoSaveDraft(cls, answerText, quizAnswers);
    }, 2000);

    return () => clearTimeout(timer);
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

  const studentFullName = student.lastName && student.firstName ? `${student.lastName} ${student.firstName}` : (student.name || '');

  const currentWeekStart = getWeekStart(new Date());
  const weeklyEvents = (student?.syncedEvents || []).filter(e => e.weekStart === currentWeekStart);
  const confirmedWeeklyEvents = weeklyEvents.filter(e => e.confirmed);
  const weeklyEventsCount = weeklyEvents.length;
  const confirmedWeeklyEventsCount = confirmedWeeklyEvents.length;

  const sortedClasses = [...classes].filter(c => !c.isSupplementary).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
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

  const getTransferNote = () => {
    if (!paymentSettings || !student) return '';
    const template = paymentSettings.transferNoteTemplate || 'TTHocphi [Tên học sinh]';
    return template.replace(/\[Tên học sinh\]/g, studentFullName)
                   .normalize("NFD")
                   .replace(/[\u0300-\u036f]/g, "")
                   .replace(/đ/g, 'd')
                   .replace(/Đ/g, 'D')
                   .replace(/[^a-zA-Z0-9 ]/g, '')
                   .toUpperCase();
  };

  const downloadQrCode = async () => {
    if (!paymentSettings) return;
    const qrUrl = `https://img.vietqr.io/image/${getVietQrBankId(paymentSettings.bankId)}-${paymentSettings.accountNo}-${paymentSettings.qrTemplate}.png?${unpaidTotal > 0 ? `amount=${unpaidTotal}&` : ''}addInfo=${encodeURIComponent(getTransferNote())}&accountName=${encodeURIComponent(paymentSettings.accountName)}`;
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

  // Download tracking
  const handleDownloadHomework = async (cls: ClassSession) => {
    if (!cls.homeworkFile) return;

    setDownloadingFileId(cls.id);
    setDownloadProgress(0);

    if (cls.homeworkFile.data === 'chunked') {
      const toastId = toast.loading('Đang chuẩn bị tải tệp về: 0%');
      let progress = 0;
      const interval = setInterval(() => {
        progress += Math.floor(Math.random() * 15) + 5;
        if (progress > 95) progress = 95;
        setDownloadProgress(progress);
        toast.loading(`Đang tải tệp về: ${progress}%`, { id: toastId });
      }, 150);

      try {
        const chunksRef = collection(db, `users/${tutorId}/classes/${cls.id}/chunks`);
        const snapshot = await getDocs(chunksRef);
        clearInterval(interval);
        
        setDownloadProgress(98);
        toast.loading(`Đang xử lý tệp: 98%`, { id: toastId });
        
        let sortedChunks = snapshot.docs.map(d => d.data());
        sortedChunks.sort((a, b) => a.chunkIndex - b.chunkIndex);
        
        const fullBase64 = sortedChunks.map(c => c.data).join('');
        
        setDownloadProgress(100);
        downloadBase64File(fullBase64, cls.homeworkFile.name);
        
        toast.dismiss(toastId);
        toast.success('Tải tệp xuống thành công!');
      } catch (error) {
        clearInterval(interval);
        console.error("Error downloading chunked file:", error);
        toast.dismiss(toastId);
        toast.error('Lỗi khi tải tệp. Vui lòng thử lại.');
      } finally {
        setTimeout(() => {
          setDownloadingFileId(null);
          setDownloadProgress(0);
        }, 500);
      }
    } else {
      const toastId = toast.loading('Đang chuẩn bị tải tệp về...');
      
      try {
        downloadBase64File(cls.homeworkFile!.data, cls.homeworkFile!.name);
        toast.dismiss(toastId);
        toast.success('Tải tệp xuống thành công!');
      } catch (error) {
        console.error("Error doing direct download:", error);
        toast.dismiss(toastId);
        toast.error('Lỗi khi tải tệp.');
      } finally {
        setDownloadingFileId(null);
        setDownloadProgress(0);
      }
    }
  };

  // Answer File Upload Handler
  const handleFileChange = (file: File) => {
    setFileError('');
    
    // Limit file size to 50MB due to Firestore document limits
    const MAX_SIZE = 50 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      setFileError('File vượt quá giới hạn 50MB. Vui lòng tải lên file nhỏ hơn.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAnswerFile({
          name: file.name,
          type: file.type,
          size: file.size,
          data: reader.result
        });
      } else {
        setFileError('Đọc file thất bại. Vui lòng thử lại.');
      }
    };
    reader.onerror = () => {
      setFileError('Đọc file thất bại. Vui lòng thử lại.');
    };
    reader.readAsDataURL(file);
  };

  const handleSelectHomeworkForSubmission = (cls: ClassSession, type: 'file' | 'quiz') => {
    setSelectedHomeworkId(cls.id);
    setActiveHomeworkFormType(type);
    if (type === 'quiz' && cls.homeworkQuiz) {
      const initial: { [key: string]: number | string } = {};
      cls.homeworkQuiz.forEach(q => {
        const qType = q.type || 'multiple-choice';
        if (qType === 'cloze') {
          initial[q.id] = cls.studentQuizSubmission?.answers?.[q.id] ?? '{}';
        } else if (qType === 'fill-blank' || qType === 'essay' || qType === 'audio') {
          initial[q.id] = cls.studentQuizSubmission?.answers?.[q.id] ?? '';
        } else {
          initial[q.id] = cls.studentQuizSubmission?.answers?.[q.id] ?? -1;
        }
      });
      setQuizAnswers(initial);
    } else {
      setAnswerText(cls.studentSubmission?.text || '');
      setAnswerFile(cls.studentSubmission?.file || null);
      setAnswerAudio(cls.studentSubmission?.audio || null);
    }
    setFileError('');
  };

  const createTutorNotification = async (cls: ClassSession, type: 'homework_submit' | 'homework_draft', hasFile?: boolean) => {
    try {
      const notificationData = {
        studentId,
        studentName: student?.name || 'Học sinh',
        type: type,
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
    if (!isDraft && !answerText.trim() && !answerFile && !answerAudio) {
      setFileError('Vui lòng điền câu trả lời, ghi âm hoặc đính kèm file bài làm.');
      return;
    }

    setSubmittingAnswer(true);
    try {
      const classRef = doc(db, `users/${tutorId}/classes`, cls.id);
      
      const submission: any = {
        text: answerText.trim(),
        submittedAt: new Date().toISOString(),
        isDraft: isDraft,
        audio: answerAudio
      };
      
      let toastId: any = null;
      if (answerFile) {
        if (answerFile.data && answerFile.data.startsWith('data:')) {
          const dataStr = answerFile.data;
          
          // Large chunk size (800KB) reduces total writes while staying safely within 1MB limit
          const chunkSize = 800000;
          const totalChunks = Math.ceil(dataStr.length / chunkSize);
          
          toastId = toast.loading(`Bắt đầu xử lý tải lên... (0/${totalChunks} phần)`);
          setUploadProgress(0);
          
          // Clear previous chunks if any
          try {
            const chunksRef = collection(db, `users/${tutorId}/classes/${cls.id}/studentChunks`);
            const snapshot = await getDocs(chunksRef);
            if (!snapshot.empty) {
              const batch = writeBatch(db);
              snapshot.docs.forEach(d => batch.delete(d.ref));
              await batch.commit();
            }
          } catch (e) {
            console.warn("Could not clear previous student chunks:", e);
          }

          const CHUNKS_PER_BATCH = 1;
          const tasks = [];
          for (let i = 0; i < totalChunks; i++) {
            tasks.push({ index: i, data: dataStr.slice(i * chunkSize, (i + 1) * chunkSize) });
          }

          for (let i = 0; i < tasks.length; i += CHUNKS_PER_BATCH) {
            const batchTasks = tasks.slice(i, i + CHUNKS_PER_BATCH);
            const batch = writeBatch(db);
            
            batchTasks.forEach(task => {
              const docRef = doc(db, `users/${tutorId}/classes/${cls.id}/studentChunks`, `chunk_${task.index}`);
              batch.set(docRef, {
                chunkIndex: task.index,
                data: task.data
              });
            });
            
            await batch.commit();
            
            const processedChunks = Math.min(tasks.length, i + batchTasks.length);
            const progress = Math.min(100, Math.round((processedChunks / totalChunks) * 100));
            toast.loading(`Đang tải lên... ${progress}% (${processedChunks}/${totalChunks} phần)`, { id: toastId });
          // 150ms pause to allow Firestore client outbound write stream buffers to drain
          if (i + CHUNKS_PER_BATCH < tasks.length) {
            await new Promise(resolve => setTimeout(resolve, 150));
          }
            setUploadProgress(progress);


          }

          submission.file = { ...answerFile, data: 'chunked' };
        } else {
          submission.file = answerFile;
        }
      } else {
        // Clear previous chunks if file was removed
        try {
          const chunksRef = collection(db, `users/${tutorId}/classes/${cls.id}/studentChunks`);
          const snapshot = await getDocs(chunksRef);
          if (!snapshot.empty) {
            const batch = writeBatch(db);
            snapshot.docs.forEach(d => batch.delete(d.ref));
            await batch.commit();
          }
        } catch (e) {}
      }

      await updateDoc(classRef, {
        studentSubmission: submission
      });
      
      if (toastId) toast.dismiss(toastId);

      // Send notification to tutor
      await createTutorNotification(cls, isDraft ? 'homework_draft' : 'homework_submit', !!answerFile);

      // Update local state
      setClasses(prev => prev.map(c => c.id === cls.id ? {
        ...c,
        studentSubmission: submission
      } : c));

      setSelectedHomeworkId(null);
      setActiveHomeworkFormType(null);
      setAnswerText('');
      setAnswerFile(null);
      setAnswerAudio(null);
      toast.success(isDraft ? 'Đã lưu bản nháp thành công!' : 'Đã nộp bài thành công!');
    } catch (err: any) {
      console.error('Error submitting answer:', err);
      let errMsg = err?.message || '';
      if (!errMsg && typeof err === 'object') {
        try { errMsg = JSON.stringify(err); } catch(e) {}
      }
      setFileError('Có lỗi xảy ra khi xử lý: ' + (errMsg || 'Vui lòng thử lại.'));
    } finally {
      setSubmittingAnswer(false);
      setUploadProgress(null);
    }
  };

  const handleSubmitQuiz = async (cls: ClassSession, isDraft: boolean = false) => {
    if (!cls.homeworkQuiz) return;
    
    if (!isDraft) {
      // Check if all questions are answered
      const unanswered = cls.homeworkQuiz.filter(q => {
        const qType = q.type || 'multiple-choice';
        if (qType === 'multiple-choice') {
          return quizAnswers[q.id] === undefined || quizAnswers[q.id] === -1;
        } else if (qType === 'cloze') {
          const val = quizAnswers[q.id];
          try {
            const obj = JSON.parse(String(val || '{}'));
            const expectedCount = (q.clozeAnswers || []).length;
            for (let i = 0; i < expectedCount; i++) {
              if (!obj[i] || String(obj[i]).trim() === '') {
                return true; // unanswered
              }
            }
            return false;
          } catch (e) {
            return true;
          }
        } else {
          const val = quizAnswers[q.id];
          return val === undefined || val === null || String(val).trim() === '';
        }
      });

      if (unanswered.length > 0) {
        setFileError('Vui lòng hoàn thành tất cả câu hỏi trước khi nộp bài.');
        return;
      }
    }

    setSubmittingAnswer(true);
    setFileError('');
    try {
      const classRef = doc(db, `users/${tutorId}/classes`, cls.id);
      
      let quizSubmission: any;
      let autoFeedback: any = null;

      if (isDraft) {
        quizSubmission = {
          answers: quizAnswers,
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
            const studentAns = String(quizAnswers[q.id] || '').trim().toLowerCase();
            const correctAns = String(q.correctText || '').trim().toLowerCase();
            if (studentAns === correctAns) {
              correctCount++;
            }
          } else if (qType === 'cloze') {
            const val = quizAnswers[q.id];
            try {
              const obj = JSON.parse(String(val || '{}'));
              const answers = q.clozeAnswers || [];
              answers.forEach((correctAns, idx) => {
                gradableCount++;
                const studentWord = String(obj[idx] || '').trim().toLowerCase();
                const correctWord = String(correctAns || '').trim().toLowerCase();
                if (studentWord === correctWord) {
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

        const totalCount = cls.homeworkQuiz.length;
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
          answers: quizAnswers,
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

      const updateData: any = {
        studentQuizSubmission: quizSubmission
      };
      if (autoFeedback) {
        updateData.teacherFeedback = autoFeedback;
      }

      await updateDoc(classRef, updateData);

      // Send notification to tutor
      await createTutorNotification(cls, isDraft ? 'homework_draft' : 'homework_submit');

      // Update local state
      setClasses(prev => prev.map(c => c.id === cls.id ? {
        ...c,
        studentQuizSubmission: quizSubmission,
        ...(autoFeedback ? { teacherFeedback: autoFeedback } : {})
      } : c));

      setSelectedHomeworkId(null);
      setActiveHomeworkFormType(null);
      toast.success(isDraft ? 'Đã lưu bản nháp thành công!' : 'Đã nộp bài thành công!');
    } catch (err: any) {
      console.error('Error submitting quiz answers:', err);
      setFileError('Có lỗi xảy ra khi xử lý. Vui lòng thử lại.');
    } finally {
      setSubmittingAnswer(false);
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
    <div className="min-h-screen bg-[#f8fafc] pb-28 sm:pb-16 font-sans selection:bg-sky-200 text-slate-800">
      {/* 1. TUTORFLOW PREMIUM CLEAN & STURDY WHITE HEADER */}
      <header className="bg-white border-b-2 border-slate-200/80 sticky top-0 z-40 px-4 md:px-6 py-3.5 md:py-4 shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 w-full">
          
          {/* LEFT: Logo & Brand */}
          <div className="flex items-center gap-2 shrink-0 md:w-1/4 justify-start">
            <div className="bg-sky-50 border border-sky-200 p-1.5 rounded-xl shadow-xs">
              <Wallet className="w-5 h-5 text-sky-500 animate-pulse" />
            </div>
            <div className="text-left hidden md:block">
              <span className="font-black text-xl tracking-tight bg-gradient-to-r from-sky-500 to-indigo-600 bg-clip-text text-transparent font-display block leading-none">
                TutorFlow
              </span>
            </div>
          </div>

          {/* CENTER: Desktop Navigation Bar */}
          <div className="hidden md:flex flex-1 items-center justify-center pointer-events-auto z-20">
            <div className="flex items-center bg-slate-50 border border-slate-200/80 rounded-full shadow-inner p-1.5 gap-1 transition-all duration-300">
              {[
                { id: 'home', icon: Home, label: 'Trang chủ', color: 'text-sky-700', activeBg: 'from-sky-50 to-indigo-50 border-sky-200/50', badgeColor: 'bg-sky-500' },
                { id: 'history', icon: BookOpen, label: 'Lịch sử', color: 'text-amber-700', activeBg: 'from-amber-50 to-orange-50 border-amber-200/50', badgeColor: 'bg-amber-500' },
                { id: 'homework', icon: Target, label: 'Bài tập', badge: homeworkSessions.filter(c => !c.studentSubmission && !c.studentQuizSubmission).length, color: 'text-indigo-700', activeBg: 'from-indigo-50 to-violet-50 border-indigo-200/50', badgeColor: 'bg-indigo-500' },
                { id: 'payment', icon: Gem, label: 'Thanh toán', color: 'text-emerald-700', activeBg: 'from-emerald-50 to-teal-50 border-emerald-200/50', badgeColor: 'bg-emerald-500' },
                { id: 'profile', icon: User, label: 'Hồ sơ', color: 'text-rose-700', activeBg: 'from-rose-50 to-pink-50 border-rose-200/50', badgeColor: 'bg-rose-500' }
              ].map(tab => {
                const isActive = activePortalTab === tab.id;
                const isHovered = hoveredTabId === tab.id;
                const isExpanded = isActive || isHovered;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActivePortalTab(tab.id as any);
                      setCurrentPage(1);
                      if (tab.id === 'payment') setShowFee(true);
                    }}
                    onMouseEnter={() => setHoveredTabId(tab.id)}
                    onMouseLeave={() => setHoveredTabId(null)}
                    className={`relative flex items-center rounded-full text-xs lg:text-sm font-extrabold transition-all duration-300 ease-out cursor-pointer outline-none border-none bg-transparent origin-center hover:scale-[1.08] hover:-translate-y-0.5 active:scale-95 ${
                      isExpanded ? 'px-4 py-2' : 'px-3 py-2'
                    } ${
                      isActive ? tab.color : 'text-slate-500 hover:text-slate-800'
                    }`}
                    title={tab.label}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activePortalTabPill"
                        className={`absolute inset-0 bg-gradient-to-r ${tab.activeBg} rounded-full border shadow-[0_2px_12px_rgba(14,165,233,0.08)]`}
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10 flex items-center whitespace-nowrap">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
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
                    {tab.badge ? (
                      <span className={`absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black shadow-sm text-white ${tab.badgeColor}`}>
                        {tab.badge > 9 ? '9+' : tab.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Stats & Notifications & Profile */}
          <div className="flex items-center gap-2 md:gap-2.5 shrink-0 md:w-1/4 justify-end">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <div className="flex items-center gap-1 bg-emerald-50 border border-emerald-100 px-2 md:px-2.5 py-1 rounded-full cursor-pointer hover:bg-emerald-100 hover:scale-105 active:scale-95 transition-all shadow-xs" title="Tiến độ bài tập">
                <Shield className="w-4 h-4 md:w-5 md:h-5 text-emerald-500 fill-emerald-500" />
                <span className="text-xs md:text-sm font-black text-emerald-700">{completedHomeworkCount}/{totalHomeworkCount}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 border-l border-slate-100 pl-2">
              <StudentNotificationBell tutorId={tutorId} studentId={studentId} onNavigateToHomework={handleNavigateToHomework} />
              <div 
                onClick={() => setActivePortalTab('profile')}
                className="flex items-center gap-2 cursor-pointer group"
                title="Hồ sơ học viên"
              >
                <div className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-slate-50 border-2 border-slate-200 flex items-center justify-center overflow-hidden shadow-sm select-none group-hover:border-sky-500 transition-all">
                  {student && <DefaultAvatar gender={student.gender} />}
                </div>
              </div>
            </div>
          </div>

        </div>
      </header>

      {/* HOME TAB CONTENT */}
      {activePortalTab === 'home' && (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          
          {/* A. WELCOME GREETING BANNER */}
          <div className="bg-gradient-to-r from-sky-400 to-indigo-500 rounded-3xl p-6 text-white shadow-md relative overflow-hidden flex flex-col md:flex-row items-center gap-6 border-b-4 border-indigo-600">
            {/* Background elements */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10" />
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full blur-xl -ml-6 -mb-6" />
            
            <div className="relative shrink-0 bg-white/20 p-4 rounded-2xl border-2 border-white/30 shadow-inner text-4xl">
              🎓
            </div>

            <div className="flex-1 text-center md:text-left space-y-2">
              <h3 className="text-xl font-extrabold tracking-tight">
                {`Chào mừng ${student?.name || 'học viên'} quay trở lại!`}
              </h3>
              <p className="text-sm font-medium text-white/90 leading-relaxed">
                Chúc bạn có một ngày học tập thật hiệu quả và tràn đầy năng lượng! Hãy khám phá bài tập và lịch sử học tập của bạn ở bên dưới nhé. ✨
              </p>
            </div>
          </div>

          {/* D. SEARCH BOX & PROGRESS ROW */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center border-t border-slate-100 pt-5 mt-2">
            {/* Search */}
            <div className="md:col-span-6 relative w-full">
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                placeholder="Tìm kiếm chủ đề, bài tập..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-11 pr-12 py-2.5 bg-white hover:bg-slate-50 focus:bg-white border-2 border-slate-200/90 focus:border-sky-500 text-slate-800 rounded-2xl text-sm font-extrabold transition-all placeholder-slate-400 outline-none shadow-xs"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 font-extrabold text-xs bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg border-none"
                >
                  Xóa
                </button>
              )}
            </div>

            {/* Progress Gauge */}
            <div className="md:col-span-6 flex items-center justify-between sm:justify-end gap-4 bg-slate-50 border-2 border-slate-200/90 p-2.5 rounded-2xl shadow-xs">
              <div className="text-left">
                <p className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest leading-none">LỘ TRÌNH ĐĂNG KÝ</p>
                <p className="text-xs sm:text-sm font-black text-slate-800 mt-1">Trình độ: <span className="text-sky-600">{student?.currentLevel || 'Tiêu chuẩn'}</span></p>
                <p className="text-[11px] text-slate-500 font-bold mt-0.5">{completedHomeworkCount}/{totalHomeworkCount} nhiệm vụ học tập</p>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="22" cy="22" r="18" stroke="#e2e8f0" strokeWidth="4" fill="transparent" />
                    <circle cx="22" cy="22" r="18" stroke="#0ea5e9" strokeWidth="4" fill="transparent" 
                      strokeDasharray={2 * Math.PI * 18}
                      strokeDashoffset={2 * Math.PI * 18 * (1 - homeworkProgressPercent / 100)}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute text-[10px] font-black text-slate-700">{homeworkProgressPercent}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* E. ACTION BUTTONS */}
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => {
                setActivePortalTab('history');
                setCurrentPage(1);
              }}
              className="bg-sky-500 text-white border-2 border-sky-600 shadow-[0_4px_0_0_#0284c7] active:translate-y-[4px] active:shadow-none hover:-translate-y-[1px] hover:shadow-[0_5px_0_0_#0284c7] px-4 py-5 rounded-2xl font-black uppercase tracking-wider text-xs sm:text-sm transition-all flex flex-col items-center justify-center gap-3 animate-pulse"
            >
              <BookOpen className="w-8 h-8 text-sky-100" />
              <span>Lịch sử học tập</span>
            </button>
            
            <button
              onClick={() => {
                setActivePortalTab('homework');
                setCurrentPage(1);
              }}
              className="bg-white text-slate-700 border-2 border-slate-200 shadow-[0_4px_0_0_#cbd5e1] active:translate-y-[4px] active:shadow-none hover:-translate-y-[1px] hover:shadow-[0_5px_0_0_#cbd5e1] px-4 py-5 rounded-2xl font-black uppercase tracking-wider text-xs sm:text-sm transition-all flex flex-col items-center justify-center gap-3 relative"
            >
              <FileText className="w-8 h-8 text-slate-400" />
              <span>Bài tập về nhà</span>
              {homeworkSessions.filter(c => !c.studentSubmission && !c.studentQuizSubmission).length > 0 && (
                <span className="absolute -top-2 -right-2 w-7 h-7 bg-rose-500 border-2 border-white rounded-full flex items-center justify-center text-[11px] font-black text-white animate-bounce">
                  {homeworkSessions.filter(c => !c.studentSubmission && !c.studentQuizSubmission).length}
                </span>
              )}
            </button>
          </div>



          {/* G. SYNCHRONIZED STUDENT INFO CARD */}
          <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-6 w-2 h-8 bg-sky-500 rounded-b-md"></div>
            <h3 className="text-[13px] font-black text-sky-600 uppercase tracking-widest pl-5 mb-6">Thông Tin Học Sinh</h3>
            <div className="flex flex-col sm:flex-row items-center gap-6 mt-2">
              <div className="w-24 h-30 bg-gradient-to-b from-slate-50 to-slate-100 border-2 border-slate-200 rounded-2xl flex items-center justify-center text-5xl shadow-inner relative overflow-hidden shrink-0">
                {student && <DefaultAvatar gender={student.gender} />}
              </div>
              <div className="text-center sm:text-left space-y-1">
                <h4 className="text-xl font-black text-slate-900 tracking-tight">{studentFullName}</h4>
                <p className="text-xs text-slate-500 font-bold bg-slate-50 inline-block px-3 py-1 rounded-full border border-slate-200">
                  {student?.currentLevel || 'Trình độ Tiêu chuẩn'}
                </p>
                <div className="text-xs font-semibold text-slate-500 mt-1">
                  Mã học viên: <span className="font-mono text-slate-700">{studentId}</span>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mt-8">
              <div className="bg-sky-50 border-2 border-sky-100/60 p-4 rounded-2xl text-center">
                <p className="text-[10px] text-sky-600 font-black uppercase tracking-widest">Học phí đồng bộ</p>
                <p className="text-sm font-black text-sky-900 mt-1">
                  {student?.fee ? formatVND(student.fee) : '300.000'}đ<span className="text-[9px] text-sky-700 font-bold">/buổi</span>
                </p>
              </div>
              <div className="bg-emerald-50 border-2 border-emerald-100/60 p-4 rounded-2xl text-center">
                <p className="text-[10px] text-emerald-600 font-black uppercase tracking-widest">Trạng thái</p>
                <p className="text-sm font-black text-emerald-900 mt-1">Học chính thức</p>
              </div>
            </div>
          </div>

        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6 mt-6">
        {/* Tab Content Area */}

        {/* History Tab (Study History Timeline) */}
        {activePortalTab === 'history' && (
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
        )}

        {/* Homework Tab */}
        {activePortalTab === 'homework' && (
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
            handleFileChange={handleFileChange}
            fileInputRef={fileInputRef}
            expandedHomeworkIds={expandedHomeworkIds}
            setExpandedHomeworkIds={setExpandedHomeworkIds}
          />
        )}

        {activePortalTab === 'payment' && (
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
          />
        )}

        
        {/* Profile Tab */}
        {activePortalTab === 'profile' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-32">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-sky-100 text-sky-600 shrink-0">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-black text-xl tracking-tight text-sky-950">
                  Thông Tin Học Viên
                </h3>
                <p className="text-xs text-slate-500 font-medium tracking-wide">
                  Hồ sơ cá nhân và lộ trình học tập
                </p>
              </div>
            </div>
            
            {/* Top overview card */}
                <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.01)] flex flex-col sm:flex-row items-center gap-6">
                  <div 
                    className="w-28 h-36 bg-gradient-to-b from-slate-50 to-slate-100 border-2 border-slate-100 rounded-2xl overflow-hidden flex items-center justify-center text-6xl shrink-0 shadow-xs relative ring-4 ring-slate-50"
                  >
                    <span className="select-none filter drop-shadow-xs w-full h-full flex items-center justify-center">
                      <DefaultAvatar gender={student.gender} />
                    </span>
                  </div>
                  
                  <div className="text-center sm:text-left space-y-2 flex-1">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <span className="px-2.5 py-1 text-[10px] font-extrabold uppercase rounded-lg tracking-wider border bg-sky-50 text-sky-700 border-sky-100/60 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-500 inline-block"></span>
                        Học viên chính thức
                      </span>
                    </div>
                    <h4 className="text-2xl font-black text-slate-900 leading-tight tracking-tight">{studentFullName}</h4>
                    <p className="text-sm text-slate-500 font-bold flex items-center justify-center sm:justify-start gap-1.5">
                      <Briefcase className="w-4 h-4 text-slate-400" />
                      Nghề nghiệp: 
                      <span className="text-slate-800 font-extrabold">{student.occupation || 'Chưa cập nhật'}</span>
                    </p>
                  </div>
                </div>

                {/* Styled Columns Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Left Column Card: Cooperation & Basic Info */}
                  <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.01)] space-y-4">
                    <h5 className="font-extrabold text-xs px-3 py-1.5 rounded-xl inline-flex items-center gap-2 bg-sky-50 text-sky-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400"></span>
                      Thông Tin Đào Tạo
                    </h5>

                    <div className="space-y-3.5 text-sm">
                      <div className="flex justify-between items-center py-1 border-b border-slate-50">
                        <span className="text-slate-400 font-bold">Trạng thái</span>
                        <span className="font-extrabold px-2.5 py-0.5 rounded-full text-xs bg-sky-50 text-sky-600">
                          Học chính thức
                        </span>
                      </div>
                      <div className="flex justify-between items-center py-1 border-b border-slate-50">
                        <span className="text-slate-400 font-bold">Mã đối tác</span>
                        <span className="text-slate-800 font-mono font-bold">TF-{student.id.substring(0, 8).toUpperCase()}</span>
                      </div>
                      <div className="flex justify-between items-center py-1">
                        <span className="text-slate-400 font-bold">Phân nhóm</span>
                        <span className="text-slate-900 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4 text-sky-500" />
                          Lớp Chuyên Sâu
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right Column Card: Personal Details & Custom Badges */}
                  <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.01)] space-y-4">
                    <h5 className="font-extrabold text-xs px-3 py-1.5 rounded-xl inline-flex items-center gap-2 bg-teal-50 text-teal-600">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-400"></span>
                      Thông Tin Cá Nhân
                    </h5>

                    <div className="space-y-3.5 text-sm">
                      <div className="flex justify-between items-center py-1 border-b border-slate-50">
                        <span className="text-slate-400 font-bold">Năm sinh / Giới tính</span>
                        <span className="text-slate-800 font-bold">
                          {student.birthYear || '—'} / {student.gender === 'Female' ? 'Nữ' : student.gender === 'Male' ? 'Nam' : (student.gender || '—')}
                        </span>
                      </div>
                      <div className="flex justify-between items-center py-1 border-b border-slate-50">
                        <span className="text-slate-400 font-bold">
                          Trình độ hiện tại
                        </span>
                        <span className="font-extrabold px-2.5 py-0.5 rounded-full text-xs bg-amber-50 text-amber-600">
                          {student.currentLevel || '—'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center py-1">
                        <span className="text-slate-400 font-bold">
                          Mục tiêu
                        </span>
                        <span className="font-extrabold px-2.5 py-0.5 rounded-full text-xs bg-teal-50 text-teal-500">
                          {student.goal || '—'}
                        </span>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Schedule & Description Notes: Full Width Luxury Card */}
                <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.01)] space-y-4 text-slate-700">
                  <h6 className="font-extrabold text-xs px-3 py-1.5 rounded-xl inline-flex items-center gap-2 bg-slate-100/80 text-slate-700">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    Lịch trình & Định hướng thống nhất
                  </h6>
                  <div className="flex items-center gap-3 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                    <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0 border border-sky-100/60">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                        Lịch học cố định hàng tuần
                      </p>
                      <p className="text-sm font-extrabold text-slate-800 mt-0.5">
                        {student.schedule || 'Thống nhất theo từng buổi'}
                      </p>
                    </div>
                  </div>
                  
                  {student.notes && (
                    <div className="pt-2">
                      <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider mb-2">
                        Định hướng chương trình học
                      </p>
                      <div className="bg-slate-50/40 p-4 rounded-2xl border border-slate-100/60 text-xs md:text-sm text-slate-600 font-medium leading-relaxed italic relative pl-8">
                        <span className="absolute left-3 top-3 text-2xl text-teal-200/80 font-serif leading-none select-none">“</span>
                        {student.notes}
                        <span className="absolute right-3 bottom-1 text-2xl text-teal-200/80 font-serif leading-none select-none">”</span>
                      </div>
                    </div>
                  )}
                </div>


                {/* Footer and controls */}
                <div className="bg-slate-50 border-t border-slate-100 p-5 flex justify-between gap-3 rounded-b-[32px] items-center">
                  <button
                    type="button"
                    onClick={() => {
                      handleInstallClick();
                    }}
                    className="flex items-center gap-2 px-4 py-3 text-sky-600 bg-sky-50 hover:bg-sky-100 rounded-2xl transition-all cursor-pointer font-bold text-xs"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span className="hidden sm:inline">Hướng dẫn cài đặt & sử dụng</span>
                    <span className="sm:hidden">HD Cài đặt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePortalTab('home')}
                    className="px-6 py-3 bg-slate-200 hover:bg-slate-300 text-slate-700 hover:text-slate-800 text-xs font-bold rounded-2xl transition-all cursor-pointer border-none shadow-xs"
                  >
                    Quay lại Trang Chủ
                  </button>
                </div>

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
                src={`https://img.vietqr.io/image/${getVietQrBankId(paymentSettings.bankId)}-${paymentSettings.accountNo}-${paymentSettings.qrTemplate}.png?${unpaidTotal > 0 ? `amount=${unpaidTotal}&` : ''}addInfo=${encodeURIComponent(getTransferNote())}&accountName=${encodeURIComponent(paymentSettings.accountName)}`}
                alt="VietQR Payment Code Large"
                className="w-72 h-72 object-contain rounded-xl border border-slate-100 shadow-inner"
              />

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
            className="fixed inset-0 bg-black/60  z-[9999] flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setShowWeeklyScheduleModal(false)}
          >
            <motion.div
              initial={{ scale: 0.93, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.93, y: 15 }}
              className="bg-white rounded-2xl max-w-xl w-full relative shadow-2xl border border-slate-200 overflow-hidden text-left flex flex-col my-8"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-slate-900 to-sky-600 text-white p-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center border border-white/20">
                    <Calendar className="w-5 h-5 text-yellow-300" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base tracking-tight uppercase">Thời khóa biểu tuần này</h3>
                    <p className="text-[10px] text-sky-200 uppercase font-bold tracking-wider">Cơ sở dữ liệu lịch học đồng bộ thực tế</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowWeeklyScheduleModal(false)}
                  className="p-1.5 hover:bg-white/10 text-white/80 hover:text-white rounded-full transition-colors border-none bg-transparent cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto text-slate-600">
                <div className="text-xs font-semibold bg-sky-50 border border-sky-100/60 p-3 rounded-xl text-sky-800 leading-relaxed">
                  Lịch học của bạn đã được giáo viên sắp xếp và xác nhận chính thức trên hệ thống.
                </div>

                {(() => {
                  const currentWeekStart = getWeekStart(new Date());
                  const activeSyncedEvents = (student?.syncedEvents || []).filter(e => e.weekStart === currentWeekStart && e.confirmed);
                  
                  const formatEventDateTime = (startDateTimeStr: string) => {
                    if (!startDateTimeStr) return { dayName: 'Lịch học', dateStr: '', timeStr: '' };
                    const d = new Date(startDateTimeStr);
                    const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
                    const dayName = days[d.getDay()];
                    const dateStr = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
                    const timeStr = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
                    return { dayName, dateStr, timeStr };
                  };

                  return (
                    <div className="space-y-4">
                      {activeSyncedEvents.length > 0 ? (
                        <div className="space-y-3">
                          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                            Lịch học tuần này ({new Date(currentWeekStart).toLocaleDateString('vi-VN')} - đã xác nhận)
                          </div>
                          <div className="divide-y divide-slate-100 border border-slate-200/60 rounded-2xl overflow-hidden bg-white shadow-xs">
                            {activeSyncedEvents.map((event) => {
                              const { dayName, dateStr, timeStr } = formatEventDateTime(event.startDateTime);
                              return (
                                <div 
                                  key={event.id} 
                                  className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors gap-4 bg-emerald-50/10"
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                                      <ShieldCheck className="w-4 h-4" />
                                    </div>
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-2">
                                        <span className="font-extrabold text-slate-900 text-sm">{dayName}</span>
                                        <span className="text-[11px] text-slate-400 font-bold">{dateStr}</span>
                                      </div>
                                      <p className="text-xs text-slate-500 font-medium truncate mt-0.5">{event.summary}</p>
                                    </div>
                                  </div>
                                  <div className="flex flex-col items-end shrink-0">
                                    <span className="font-mono text-sm font-extrabold text-[#154398] bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-100/50">
                                      {timeStr}
                                    </span>
                                    <span className="text-[10px] text-emerald-600 font-bold mt-1 flex items-center gap-0.5">
                                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                                      Đã xác nhận
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="p-6 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                          <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                          <p className="text-xs font-bold text-slate-500">Chưa có lịch học nào được chốt tuần này</p>
                          <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">Khi giáo viên sắp xếp và xác nhận lịch học, thông tin chi tiết sẽ tự động cập nhật tại đây.</p>
                        </div>
                      )}

                      {/* General Schedule breakdown fallback / original info */}
                      {student?.schedule && (
                        <div className="space-y-2 mt-4 pt-4 border-t border-slate-100">
                          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                            Khung giờ đăng ký cố định
                          </div>
                          <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between text-xs">
                            <div>
                              <p className="text-slate-400 font-bold uppercase tracking-wider text-[9px] mb-1">Hình thức giảng dạy</p>
                              <p className="text-slate-800 font-extrabold text-sm">Học trực tiếp (1 kèm 1)</p>
                            </div>
                            <span className="px-3 py-1 bg-sky-100 text-sky-800 font-bold rounded-lg border border-sky-200">
                              Active
                            </span>
                          </div>

                          <div className="divide-y divide-slate-100 border border-slate-200/60 rounded-xl overflow-hidden bg-white/85">
                            {student.schedule.split(',').map((time, idx) => {
                              const standardDays = ['Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'Chủ Nhật'];
                              const displayDay = standardDays[idx] || `Buổi ${idx + 1}`;
                              return (
                                <div key={idx} className="p-3.5 flex items-center justify-between hover:bg-slate-50 text-xs">
                                  <div className="flex items-center gap-2.5">
                                    <span className="w-8 h-8 rounded-full bg-[#154398]/10 text-[#154398] flex items-center justify-center font-black">
                                      {idx === 6 ? 'CN' : idx + 2}
                                    </span>
                                    <div>
                                      <p className="font-bold text-slate-800">Thứ {displayDay} hàng tuần</p>
                                      <p className="text-[10px] text-slate-400 font-medium">Khung giờ học đăng ký mặc định</p>
                                    </div>
                                  </div>
                                  <span className="font-mono text-xs font-extrabold text-[#154398]">{time.trim()}</span>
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
              <div className="bg-slate-50 border-t border-slate-200 p-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowWeeklyScheduleModal(false)}
                  className="px-5 py-2.5 bg-[#154398] hover:bg-blue-800 text-white text-xs font-bold rounded-xl transition-all cursor-pointer border-none"
                >
                  Đóng thời khóa biểu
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
      
            {/* BOTTOM NAV BAR (Duolingo Style for Mobile) */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 bg-white border-t-2 border-slate-200/80 z-50 flex items-center justify-around pb-safe pt-2 px-2 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
        {[
          { id: 'home', icon: Home, label: 'Trang chủ', color: 'text-sky-500', bg: 'bg-sky-50', border: 'border-sky-200', fill: 'fill-sky-100' },
          { id: 'history', icon: BookOpen, label: 'Lịch sử', color: 'text-amber-500', bg: 'bg-amber-50', border: 'border-amber-200', fill: 'fill-amber-100' },
          { id: 'homework', icon: Target, label: 'Bài tập', badge: homeworkSessions.filter(c => !c.studentSubmission && !c.studentQuizSubmission).length, color: 'text-indigo-500', bg: 'bg-indigo-50', border: 'border-indigo-200', fill: 'fill-indigo-100' },
          { id: 'payment', icon: Gem, label: 'Thanh toán', color: 'text-emerald-500', bg: 'bg-emerald-50', border: 'border-emerald-200', fill: 'fill-emerald-100' },
          { id: 'profile', icon: User, label: 'Hồ sơ', color: 'text-rose-500', bg: 'bg-rose-50', border: 'border-rose-200', fill: 'fill-rose-100' }
        ].map(tab => {
          const isActive = activePortalTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActivePortalTab(tab.id as any);
                setCurrentPage(1);
                if (tab.id === 'payment') setShowFee(true);
              }}
              className="flex flex-col items-center justify-center p-1 relative w-full max-w-[76px] transition-transform active:scale-90"
            >
              <div className={`p-2.5 rounded-[20px] transition-all border-2 ${isActive ? `${tab.bg} ${tab.border} shadow-[0_2px_0_0_rgba(0,0,0,0.05)]` : 'border-transparent bg-transparent hover:bg-slate-50'}`}>
                <Icon className={`w-8 h-8 ${isActive ? `${tab.color} ${tab.fill} stroke-[2.5]` : 'text-slate-400 stroke-[2.5]'}`} />
              </div>
              
              {!!tab.badge && tab.badge > 0 && (
                <span className="absolute top-1 right-2 w-4 h-4 bg-rose-500 border-2 border-white rounded-full flex items-center justify-center text-[8px] font-black text-white animate-bounce">
                  {tab.badge}
                </span>
              )}
            </button>
          )
        })}
      </nav>
      
{/* Version Footer */}
      <footer className="max-w-7xl mx-auto mt-16 pt-8 pb-12 border-t border-slate-200/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold text-slate-400">
        <p>© 2026 TutorFlow. Được gửi từ <span className="font-bold text-slate-500">TutorFlow Platform</span>.</p>
        <div className="flex items-center gap-1.5 px-3 py-1 bg-white border border-slate-200/50 rounded-full select-none text-slate-500 hover:bg-slate-50 hover:text-slate-600 transition-all">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Version v1.5.9</span>
        </div>
      </footer>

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

function StudentNotificationBell({ tutorId, studentId, onNavigateToHomework }: { tutorId: string, studentId: string, onNavigateToHomework?: (classId: string) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const menuRef = useRef<HTMLDivElement>(null);

  // System notification integrations
  const { permission, isSupported, isPwa, requestPermission, sendNotification, sendTestNotification } = useSystemNotifications();
  const [bellTab, setBellTab] = useState<'list' | 'settings'>('list');
  const [countdown, setCountdown] = useState<number | null>(null);
  
  const prevIdsRef = useRef<Set<string>>(new Set());
  const isFirstLoadRef = useRef(true);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!tutorId || !studentId) return;
    const q = query(
      collection(db, `users/${tutorId}/students/${studentId}/notifications`),
      orderBy('timestamp', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as any[];

      // Fire real system notifications for new unread notifications on the fly!
      if (!isFirstLoadRef.current) {
        data.forEach(n => {
          if (!n.read && !prevIdsRef.current.has(n.id)) {
            const isRecent = n.timestamp && (Date.now() - new Date(n.timestamp).getTime() < 120000); // within last 2 mins
            if (isRecent) {
              sendNotification(
                n.title || 'TutorFlow - Thông báo mới 🔔',
                n.message || 'Bạn vừa nhận được một cập nhật mới từ giáo viên.'
              );
            }
          }
        });
      } else {
        isFirstLoadRef.current = false;
      }

      prevIdsRef.current = new Set(data.map(n => n.id));
      setNotifications(data);
    }, (error) => {
      console.error("Error watching student notifications:", error);
    });
    return () => unsubscribe();
  }, [tutorId, studentId, sendNotification]);

  // Test notification scheduler with state feedback
  const handleTriggerTest = () => {
    setCountdown(5);
    toast.success('Đang lên lịch! Hãy khóa màn hình hoặc tắt app để nhận thông báo sau 5 giây.');
    
    let currentCount = 5;
    const timer = setInterval(() => {
      currentCount--;
      setCountdown(currentCount);
      if (currentCount <= 0) {
        clearInterval(timer);
        setCountdown(null);
        sendTestNotification(0);
      }
    }, 1000);
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleMarkAsRead = async (id: string) => {
    try {
      const ref = doc(db, `users/${tutorId}/students/${studentId}/notifications`, id);
      await updateDoc(ref, { read: true });
    } catch (e) {
      console.error("Error marking student notification read:", e);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      const batch = writeBatch(db);
      notifications.forEach(n => {
        if (!n.read) {
          const ref = doc(db, `users/${tutorId}/students/${studentId}/notifications`, n.id);
          batch.update(ref, { read: true });
        }
      });
      await batch.commit();
      toast.success('Đã đánh dấu tất cả thông báo là đã đọc');
    } catch (e) {
      console.error("Error marking all read:", e);
    }
  };

  const handleDeleteNotification = async (id: string) => {
    try {
      const ref = doc(db, `users/${tutorId}/students/${studentId}/notifications`, id);
      await deleteDoc(ref);
      toast.success('Đã xóa thông báo');
    } catch (e) {
      console.error("Error deleting student notification:", e);
    }
  };

  return (
    <div className="relative z-50" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 font-bold flex items-center justify-center transition-all relative cursor-pointer outline-none"
      >
        <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white rounded-full text-[10px] font-extrabold flex items-center justify-center border border-white animate-bounce">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute right-[-48px] sm:right-0 mt-3 w-[calc(100vw-32px)] max-w-[384px] z-50 bg-white/95 backdrop-blur-xl rounded-2xl shadow-xl border border-sky-100 overflow-hidden flex flex-col origin-top-right transform text-left"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-sky-100 bg-sky-50/50 flex items-center justify-between">
              <span className="font-bold text-xs text-sky-900 uppercase tracking-wider">Thông báo của bạn</span>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && bellTab === 'list' && (
                  <button
                    type="button"
                    onClick={handleMarkAllAsRead}
                    className="text-[10px] font-bold text-sky-600 hover:text-sky-800 bg-white hover:bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-100 transition-all cursor-pointer outline-none"
                  >
                    Đọc tất cả
                  </button>
                )}
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-white px-2 py-1 rounded-full border border-sky-100/50 shrink-0">
                  {notifications.length} tổng số
                </span>
              </div>
            </div>

            {/* Tab Selection Row */}
            <div className="grid grid-cols-2 border-b border-slate-100 bg-slate-50/40">
              <button
                type="button"
                onClick={() => setBellTab('list')}
                className={`py-2 px-3 text-center text-xs font-bold transition-all cursor-pointer border-none flex items-center justify-center gap-1.5 ${
                  bellTab === 'list' 
                    ? 'border-b-2 border-sky-500 text-sky-600 bg-white' 
                    : 'text-slate-500 hover:text-slate-800 bg-transparent'
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Trong ứng dụng ({unreadCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setBellTab('settings')}
                className={`py-2 px-3 text-center text-xs font-bold transition-all cursor-pointer border-none flex items-center justify-center gap-1.5 ${
                  bellTab === 'settings' 
                    ? 'border-b-2 border-sky-500 text-sky-600 bg-white' 
                    : 'text-slate-500 hover:text-slate-800 bg-transparent'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Thông báo điện thoại</span>
                {permission !== 'granted' && isSupported && (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                )}
              </button>
            </div>

            {bellTab === 'settings' ? (
              <div className="p-4 space-y-4 max-h-[380px] overflow-y-auto">
                <div className="text-center space-y-1">
                  <p className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">Nhận thông báo ngoài màn hình khóa</p>
                  <p className="text-[11px] text-slate-500 font-medium">Bật thông báo đẩy hệ thống giống như ứng dụng di động thông thường</p>
                </div>

                {/* Status Indicator */}
                <div className="p-3.5 rounded-2xl border flex items-center gap-3 bg-slate-50 border-slate-200">
                  <div className={`p-2 rounded-xl shrink-0 ${
                    permission === 'granted' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                    permission === 'denied' ? 'bg-rose-50 text-rose-600 border border-rose-100' :
                    'bg-amber-50 text-amber-600 border border-amber-100'
                  }`}>
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="text-left space-y-0.5">
                    <p className="text-xs font-bold text-slate-800">Trạng thái thông báo đẩy</p>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                        permission === 'granted' ? 'bg-emerald-100 text-emerald-800' :
                        permission === 'denied' ? 'bg-rose-100 text-rose-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>
                        {permission === 'granted' ? 'Đã cho phép' :
                         permission === 'denied' ? 'Đã chặn' :
                         'Chưa cấu hình'}
                      </span>
                      {isPwa && (
                        <span className="bg-sky-100 text-sky-800 text-[9px] font-black px-1.5 py-0.5 rounded-full">
                          PWA Mode
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="space-y-2">
                  {permission !== 'granted' ? (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await requestPermission();
                        if (res === 'granted') {
                          toast.success('Bật thông báo hệ thống thành công!');
                        } else if (res === 'denied') {
                          toast.error('Bạn đã chặn thông báo. Vui lòng đặt lại quyền trên trình duyệt để tiếp tục.');
                        }
                      }}
                      className="w-full py-2.5 px-4 bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-600 hover:to-teal-600 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 shadow-md shadow-sky-500/10 cursor-pointer border-none transition-all active:scale-95"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      BẬT THÔNG BÁO NGAY
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={countdown !== null}
                      onClick={handleTriggerTest}
                      className={`w-full py-2.5 px-4 font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 border cursor-pointer transition-all active:scale-95 ${
                        countdown !== null 
                          ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                          : 'bg-white hover:bg-slate-50 text-sky-600 border-sky-100 hover:border-sky-200'
                      }`}
                    >
                      <Bell className={`w-3.5 h-3.5 ${countdown !== null ? 'animate-bounce text-slate-400' : 'text-sky-500'}`} />
                      {countdown !== null ? `Gửi thử sau ${countdown}giây...` : 'GỬI THỬ THÔNG BÁO ĐẨY'}
                    </button>
                  )}
                </div>

                {/* Warning message for lockscreen test */}
                {countdown !== null && (
                  <p className="text-[10px] text-amber-600 font-bold bg-amber-50 p-2 rounded-lg border border-amber-100 text-center animate-pulse">
                    ⚠️ KHÓA MÀN HÌNH HOẶC THOÁT APP NGAY để xem thông báo tự động xuất hiện trên trung tâm thông báo điện thoại!
                  </p>
                )}

                {/* Mini guide inside settings */}
                <div className="space-y-2.5 pt-2.5 border-t border-slate-100 text-left">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-sky-500" /> HƯỚNG DẪN THIẾT BỊ
                  </p>
                  
                  <div className="space-y-1 bg-sky-50/50 p-2.5 rounded-xl border border-sky-100/30">
                    <p className="text-[11px] font-bold text-slate-800 flex items-center gap-1">
                      📱 Thiết bị Apple (iOS 16.4+):
                    </p>
                    <p className="text-[10px] text-slate-600 leading-normal font-medium">
                      Bắt buộc phải ghim ứng dụng ra <strong className="text-sky-600">Màn hình chính</strong> trước, sau đó mở app từ MH chính và nhấn <strong className="text-slate-800">Bật thông báo</strong> mới có thể nhận thông báo hệ thống ngoài màn hình khóa.
                    </p>
                  </div>

                  <div className="space-y-1 bg-teal-50/30 p-2.5 rounded-xl border border-teal-100/20">
                    <p className="text-[11px] font-bold text-slate-800 flex items-center gap-1">
                      🤖 Android:
                    </p>
                    <p className="text-[10px] text-slate-600 leading-normal font-medium">
                      Chỉ cần bấm <strong className="text-teal-600">"Cho phép"</strong>. Khuyến khích cài đặt phím tắt PWA ngoài màn hình chính để hệ thống định tuyến thông báo ổn định nhất.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto divide-y divide-slate-50 relative">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
                    <BellOff className="w-8 h-8 text-slate-300 animate-pulse" />
                    <p className="text-xs font-medium">Chưa có thông báo nào!</p>
                  </div>
                ) : (
                  notifications.map((n) => {
                    const dateStr = n.timestamp ? new Date(n.timestamp).toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'}) + ' ' + new Date(n.timestamp).toLocaleDateString('vi-VN') : '';
                    const hasClassId = !!n.classId;

                    const handleNotificationClick = () => {
                      if (hasClassId && onNavigateToHomework) {
                        if (!n.read) {
                          handleMarkAsRead(n.id);
                        }
                        onNavigateToHomework(n.classId);
                        setIsOpen(false);
                      }
                    };

                    return (
                      <div 
                        key={n.id} 
                        onClick={handleNotificationClick}
                        className={`p-4 transition-all duration-200 flex flex-col gap-1.5 relative group ${
                          !n.read ? 'bg-sky-50/10' : ''
                        } ${hasClassId ? 'cursor-pointer hover:bg-sky-50/30' : 'hover:bg-slate-50/60'}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2">
                            <span className={`w-2 h-2 mt-1.5 rounded-full shrink-0 ${!n.read ? 'bg-sky-500 animate-pulse shadow-sm shadow-sky-500/50' : 'bg-slate-300'}`} />
                            <div>
                              <p className="text-xs font-extrabold text-slate-800">
                                {n.title}
                              </p>
                              <p className="text-[10px] text-slate-400 font-medium mt-0.5">{dateStr}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {!n.read && (
                              <button
                                type="button"
                                title="Đánh dấu đã đọc"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMarkAsRead(n.id);
                                }}
                                className="p-1 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded transition-colors cursor-pointer border-none bg-transparent outline-none flex items-center justify-center"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              title="Xóa thông báo"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteNotification(n.id);
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer border-none bg-transparent outline-none flex items-center justify-center"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="text-[11px] text-slate-600 font-medium leading-relaxed pl-4">
                          {n.message}
                        </div>

                        {hasClassId && (
                          <div className="pl-4 text-[10px] font-bold text-sky-600 flex items-center gap-0.5 group-hover:text-sky-700 transition-colors mt-0.5">
                            Xem chi tiết <span className="translate-x-0 group-hover:translate-x-0.5 transition-transform">→</span>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
