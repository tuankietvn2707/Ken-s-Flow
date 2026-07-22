interface Props { tutorId: string; studentId: string; }
import { ClientNotificationBell } from "./student-portal/ClientNotificationBell";
import { DefaultAvatar } from "./ui/DefaultAvatar";
import React, { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import { useSystemNotifications } from '../hooks/useSystemNotifications';
import { doc, collection, getDocs, query, where, addDoc, onSnapshot, deleteDoc, writeBatch, orderBy, updateDoc } from 'firebase/firestore';
import { Student, ClassSession, PaymentSettings } from '../types';
import { 
  BookOpen, ArrowUp, Calendar, AlertCircle, Wallet, ChevronLeft, ChevronRight, FileText, 
  Clock, AlertTriangle, Download, Check, CreditCard, Copy, ShieldCheck, Maximize2, Bell,
  Eye, EyeOff, Search, Home, ChevronDown, User, MapPin, Briefcase, Sparkles, Smartphone, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from './ui/Button';
import { toast } from 'sonner';
import { downloadBase64File } from '../lib/utils';
import { soundEffects } from '../utils/soundEffects';


export default function ClientPortal({ tutorId, studentId }: Props) {
  const [student, setStudent] = useState<Student | null>(null);
  const [classes, setClasses] = useState<ClassSession[]>([]);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings | null>(null);
  const [paymentError, setPaymentError] = useState<string>('');
  const [showPaymentDetails, setShowPaymentDetails] = useState(false);
  const [showFee, setShowFee] = useState(false);
  const [zoomedQr, setZoomedQr] = useState(false);
  const [pendingNotification, setPendingNotification] = useState<any>(null);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [activePortalTab, setActivePortalTab] = useState<'history' | 'payment'>('history');
  const [visitedPortalTabs, setVisitedPortalTabs] = useState<Set<string>>(new Set(['history']));
  const isInitialPortalTabMount = useRef(true);
  const { permission: sysPermission, requestPermission: requestSysPermission, sendTestNotification: sendSysTestNotification } = useSystemNotifications();

  useEffect(() => {
    if (isInitialPortalTabMount.current) {
      isInitialPortalTabMount.current = false;
    } else {
      soundEffects.playTab();
    }
    setVisitedPortalTabs((prev) => {
      if (prev.has(activePortalTab)) return prev;
      const newSet = new Set(prev);
      newSet.add(activePortalTab);
      return newSet;
    });
  }, [activePortalTab]);

  const [showScrollTop, setShowScrollTop] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [showStudentDetailsModal, setShowStudentDetailsModal] = useState(false);
  const [showWeeklyScheduleModal, setShowWeeklyScheduleModal] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);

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

  const CLASSES_PER_PAGE = 5;

  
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
        setError('Không tìm thấy thông tin đối tác khách hàng. Liên kết có thể không hợp lệ.');
        setLoading(false);
        return;
      }
      const data = snap.data() as Student;
      setStudent(data);
      
      const title = `TutorFlow Client - ${data.name}`;
      document.title = title;
      const metaAppTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
      if (metaAppTitle) {
        metaAppTitle.setAttribute('content', title);
      }
      
      setLoading(false);
    }, (err) => {
      console.error("Error watching student:", err);
      setError('Lỗi khi kết nối dữ liệu khách hàng.');
      setLoading(false);
    });

    // 2. Listen to Payment Settings
    const paymentRef = doc(db, `users/${tutorId}/settings/payment`);
    const unsubPayment = onSnapshot(paymentRef, (snap) => {
      if (snap.exists()) {
        setPaymentSettings(snap.data() as PaymentSettings);
        setPaymentError('');
      } else {
        setPaymentError('Cấu hình thanh toán chưa được cài đặt.');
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

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500"></div>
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
            className="px-6 py-3 bg-sky-500 hover:bg-sky-600 text-white rounded-xl font-medium transition-colors"
          >
            Quay lại trang chủ
          </button>
        </div>
      </div>
    );
  }

  const studentFullName = student.lastName && student.firstName ? `${student.lastName} ${student.firstName}` : (student.name || '');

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
      vtb: 'ICB',
      acb: 'ACB',
      tpb: 'TPB',
      vpb: 'VPB',
      shb: 'SHB',
      stb: 'STB',
      vba: 'VBA',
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
      a.download = `vietqr_${student?.name || 'khach_hang'}.png`;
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
        studentName: studentFullName || 'Khách hàng',
        type: 'payment',
        message: `${studentFullName || 'Khách hàng'} đã báo chuyển khoản thanh toán số tiền ${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(unpaidTotal || 0)} cho ${unpaidClassesCount} buổi học/phiên dịch vụ.`,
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
      
      toast.success('Đã gửi thông báo xác nhận thanh toán dịch vụ thành công tới đối tác!');
    } catch (err: any) {
      console.error("Error confirming payment:", err);
      toast.error('Gửi thông báo thất bại: ' + (err?.message || String(err)));
    } finally {
      setSubmittingPayment(false);
    }
  };

  const filteredClasses = sortedClasses.filter(cls => 
    cls.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
    cls.date.includes(searchQuery)
  );

  const totalPages = Math.ceil(filteredClasses.length / CLASSES_PER_PAGE);
  const paginatedClasses = filteredClasses.slice((currentPage - 1) * CLASSES_PER_PAGE, currentPage * CLASSES_PER_PAGE);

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
      const toastId = toast.loading('Đang chuẩn bị tải tệp về: 0%');
      setDownloadProgress(20);
      toast.loading('Đang tải tệp về: 20%', { id: toastId });
      
      try {
        setTimeout(() => {
          setDownloadProgress(70);
          toast.loading('Đang tải tệp về: 70%', { id: toastId });
          
          setTimeout(() => {
            setDownloadProgress(100);
            try {
              downloadBase64File(cls.homeworkFile!.data, cls.homeworkFile!.name);
              toast.dismiss(toastId);
              toast.success('Tải tệp xuống thành công!');
            } catch (err) {
              console.error("Download failed:", err);
              toast.dismiss(toastId);
              toast.error('Lỗi khi tải tệp.');
            } finally {
              setDownloadingFileId(null);
              setDownloadProgress(0);
            }
          }, 300);
        }, 300);
      } catch (err) {
        console.error("Error in download flow:", err);
        toast.dismiss(toastId);
        setDownloadingFileId(null);
        setDownloadProgress(0);
      }
    }
  };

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

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-16 font-sans selection:bg-sky-100 text-slate-800">
      {/* 1. TUTORFLOW MODERN HEADER */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 px-4 py-3 shadow-xs pt-safe">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          <div className="flex items-center justify-between w-full md:w-auto">
            <div className="flex items-center gap-2.5">
              <div className="bg-sky-500 text-white p-1.5 rounded-lg shadow-sm">
                <Wallet className="w-5 h-5" />
              </div>
              <div className="text-left flex items-center gap-2">
                <span className="font-extrabold text-[22px] tracking-tight text-slate-900 bg-gradient-to-r from-sky-500 to-teal-500 bg-clip-text text-transparent">
                  TutorFlow
                </span>
                <span className="text-[10px] font-bold text-sky-700 uppercase tracking-widest leading-none bg-sky-50 px-2 py-1 rounded-md hidden sm:inline-block border border-sky-100">
                  Khách hàng
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 md:hidden">
              <ClientNotificationBell tutorId={tutorId} studentId={studentId} />
              <div 
                onClick={() => setShowStudentDetailsModal(true)}
                className="w-9 h-9 rounded-full bg-sky-100 border border-sky-200 flex items-center justify-center overflow-hidden shadow-sm select-none cursor-pointer"
                title="Click để xem thông tin chi tiết khách hàng"
              >
                <DefaultAvatar gender={student.gender} />
              </div>
            </div>
          </div>

          <div className="relative w-full md:max-w-md md:mx-4">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Tìm kiếm dịch vụ, chủ đề..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-full text-sm font-medium focus:outline-none focus:bg-white focus:border-sky-500 transition-all text-slate-700 placeholder-slate-400 shadow-sm"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 font-bold text-xs bg-transparent border-none"
              >
                Xóa
              </button>
            )}
          </div>

          <div className="hidden md:flex items-center gap-4 shrink-0">
            <ClientNotificationBell tutorId={tutorId} studentId={studentId} />
            <div 
              onClick={() => setShowStudentDetailsModal(true)}
              className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
              title="Click để xem thông tin chi tiết khách hàng"
            >
              <div className="w-9 h-9 rounded-full bg-sky-100 border border-sky-200 flex items-center justify-center overflow-hidden shadow-sm select-none">
                <DefaultAvatar gender={student.gender} />
              </div>
            </div>
          </div>

        </div>
      </header>

      {/* TABS OVERVIEW */}
      <div className="bg-white border-b border-slate-100 shadow-xs sticky top-[calc(61px+env(safe-area-inset-top,0px))] z-30 backdrop-blur-xl bg-white/95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex gap-3 py-2.5">
            {[
              { id: 'history', label: 'Lịch sử dịch vụ', icon: BookOpen },
              { id: 'payment', label: 'Thanh toán phí dịch vụ', icon: CreditCard }
            ].map((tab) => {
              const isActive = activePortalTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActivePortalTab(tab.id as any);
                    if (tab.id === 'payment') {
                      setShowFee(true);
                    }
                  }}
                  className={`relative px-5 py-2.5 rounded-full text-sm font-bold transition-all whitespace-nowrap flex items-center gap-2 outline-none border-none cursor-pointer ${
                    isActive 
                      ? 'text-sky-600' 
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeClientTabPill"
                      className="absolute inset-0 bg-sky-50 rounded-full border border-sky-100/50 shadow-xs"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-sky-600' : 'text-slate-400'}`} />
                    <span>{tab.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* MAIN BODY WRAPPER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6 mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT COLUMN: Client Profile Card */}
          <div className="lg:col-span-8 bg-white rounded-[32px] p-8 md:p-10 shadow-sm border border-slate-100 text-left">
            <h2 className="font-black text-xl uppercase tracking-tight border-b border-slate-100 pb-5 mb-8 flex items-center gap-2">
              <span className="w-2 h-7 bg-gradient-to-b from-sky-400 to-teal-400 rounded-full"></span>
              <span className="bg-gradient-to-r from-sky-500 to-teal-500 bg-clip-text text-transparent">Thông tin khách hàng</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
              
              <div className="md:col-span-4 flex flex-col items-center text-center">
                <div className="w-36 h-48 rounded-[24px] bg-gradient-to-b from-sky-50 to-white border-2 border-slate-200 overflow-hidden relative shadow-md flex flex-col items-center justify-center">
                  <div className="text-7xl select-none filter drop-shadow-md w-full h-full flex items-center justify-center">
                    <DefaultAvatar gender={student.gender} />
                  </div>
                </div>
                <div className="flex gap-2 mt-4 justify-center items-center">
                  <button
                    type="button"
                    onClick={() => setShowStudentDetailsModal(true)}
                    className="text-sm font-black text-slate-500 hover:text-sky-600 flex items-center gap-1.5 cursor-pointer transition-colors bg-transparent border-none"
                  >
                    <Eye className="w-4 h-4" /> Chi tiết đối tác
                  </button>
                </div>
              </div>

              <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6 text-sm md:text-base font-medium text-slate-600">
                <div className="space-y-1.5">
                  <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">
                    Họ tên khách hàng
                  </p>
                  <p className="text-slate-900 font-extrabold text-lg md:text-xl">{studentFullName}</p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">
                    Nghề nghiệp / Lĩnh vực
                  </p>
                  <p className="text-slate-800 font-bold">{student.occupation || '—'}</p>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">Giới tính</p>
                    <p className="text-slate-800 font-bold">{student.gender === 'Female' || student.gender === 'Nữ' ? 'Nữ' : student.gender === 'Nam' || student.gender === 'Nam' ? 'Nam' : (student.gender || '—')}</p>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">Năm sinh</p>
                    <p className="text-slate-800 font-bold">{student.birthYear || '—'}</p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">
                    Dịch vụ đăng ký
                  </p>
                  <p className="text-sky-800 font-extrabold bg-sky-50 px-3 py-1 rounded-lg border border-sky-100 inline-block w-fit">
                    {student.currentLevel || 'Dịch vụ TutorFlow'}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">
                    Yêu cầu / Định hướng
                  </p>
                  <p className="text-slate-800 font-bold line-clamp-2" title={student.targetOutput || '—'}>
                    {student.targetOutput || '—'}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">
                    Lịch làm việc định kỳ
                  </p>
                  <div className="flex items-center gap-1.5">
                    <p className="text-slate-800 font-bold truncate max-w-[200px]">
                      {student.fixedSchedule || '—'}
                    </p>
                    {student.fixedSchedule && (
                      <button
                        type="button"
                        onClick={() => setShowWeeklyScheduleModal(true)}
                        className="text-xs font-bold text-sky-600 hover:text-sky-800 underline bg-transparent border-none cursor-pointer p-0 ml-1 whitespace-nowrap"
                      >
                        Xem lịch
                      </button>
                    )}
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* RIGHT COLUMN: Quick status cards */}
          <div className="lg:col-span-4 space-y-6 w-full text-left">
            <motion.div 
              whileHover={{ scale: 1.025, y: -4, transition: { type: "spring", stiffness: 300, damping: 15 } }}
              whileTap={{ scale: 0.985 }}
              onClick={() => setShowWeeklyScheduleModal(true)}
              className="bg-white/95 border border-white/70 shadow-[0_8px_30px_rgb(0,0,0,0.02)] hover:shadow-[0_12px_40px_rgba(245,158,11,0.1)] rounded-[28px] p-6 flex items-center gap-5 relative overflow-hidden group transition-all cursor-pointer"
            >
              <div className="absolute top-0 right-0 w-24 h-24 bg-amber-100/40 rounded-full -mr-6 -mt-6 transition-all group-hover:scale-110 pointer-events-none blur-sm"></div>
              <div className="w-14 h-14 bg-gradient-to-br from-amber-400 to-amber-500 rounded-2xl flex items-center justify-center shrink-0 shadow-md text-white group-hover:rotate-6 transition-transform">
                <Calendar className="w-6 h-6" />
              </div>
              <div className="relative z-10">
                <p className="text-slate-400 font-black uppercase tracking-widest text-[10px] sm:text-xs">Lịch làm việc tuần này</p>
                <p className="text-xl sm:text-2xl font-display font-black text-slate-800 mt-0.5">{classesThisWeekCount} buổi làm việc</p>
              </div>
              {/* Glare overlay */}
              <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 group-hover:translate-x-full duration-1000 -skew-x-12 translate-x-[-150%] transition-all pointer-events-none z-20"></div>
            </motion.div>

            {/* Application Pinning Info Box */}
            <motion.div 
              whileHover={{ scale: 1.025, y: -4, transition: { type: "spring", stiffness: 300, damping: 15 } }}
              whileTap={{ scale: 0.985 }}
              className="bg-white/95 border border-white/70 shadow-[0_8px_30px_rgb(0,0,0,0.02)] hover:shadow-[0_12px_40px_rgba(16,185,129,0.1)] rounded-[28px] p-6 relative overflow-hidden group transition-all"
            >
              <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-100/40 rounded-full -mr-6 -mt-6 transition-all group-hover:scale-110 pointer-events-none blur-sm"></div>
              <div className="flex items-start gap-4 relative z-10">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-500 flex items-center justify-center shrink-0 text-white shadow-md group-hover:rotate-6 transition-transform">
                  <Smartphone className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <p className="text-slate-400 font-black uppercase tracking-widest text-[10px] sm:text-xs">Trải nghiệm ứng dụng</p>
                  <h4 className="text-base font-display font-black text-slate-800 mt-0.5">Ghim vào màn hình chính</h4>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed font-medium">
                    Cài đặt phím tắt cổng khách hàng ra màn hình chính để sử dụng mượt mà không cần mở trình duyệt.
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleInstallClick();
                    }}
                    className="mt-3.5 py-2 px-4 bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-600 hover:to-teal-600 text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 transition-all shadow-sm cursor-pointer border-none"
                  >
                    Cài đặt ứng dụng ➜
                  </button>
                </div>
              </div>
              {/* Glare overlay */}
              <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 group-hover:translate-x-full duration-1000 -skew-x-12 translate-x-[-150%] transition-all pointer-events-none z-20"></div>
            </motion.div>
          </div>

        </div>

        {/* PAY FEE ACTION BANNER */}
        {unpaidClassesCount > 0 && activePortalTab !== 'payment' && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-[32px] p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 text-left">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0 animate-pulse">
                <CreditCard className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-extrabold text-lg text-emerald-950">Thanh toán phí dịch vụ trực tuyến</h4>
                <p className="text-slate-600 text-xs md:text-sm mt-0.5">Xem thông báo thanh toán và quét mã VietQR tự động nhanh nhất.</p>
              </div>
            </div>
            <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end shrink-0">
              <button 
                type="button"
                onClick={() => setShowFee(!showFee)}
                className="px-4 py-3 bg-white hover:bg-slate-50 text-emerald-700 text-xs md:text-sm font-bold rounded-xl border border-emerald-200 whitespace-nowrap cursor-pointer transition-colors shadow-xs flex items-center gap-2"
              >
                Phí chưa đóng: <span className="font-extrabold">{showFee ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(unpaidTotal) : '****** ₫'}</span>
                {showFee ? <EyeOff className="w-4 h-4 opacity-70" /> : <Eye className="w-4 h-4 opacity-70" />}
              </button>
              <button
                type="button"
                onClick={() => setActivePortalTab('payment')}
                className="px-5 py-3 bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs md:text-sm uppercase tracking-wider rounded-xl transition-all cursor-pointer border-none shadow-md"
              >
                Thanh toán ngay ➜
              </button>
            </div>
          </div>
        )}

        {/* TAB CONTENTS */}

        {/* History Tab */}
        {visitedPortalTabs.has('history') && (
          <div className={activePortalTab === 'history' ? "block" : "hidden"}>
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: activePortalTab === 'history' ? 1 : 0, y: activePortalTab === 'history' ? 0 : 10 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="bg-white rounded-[32px] shadow-sm border border-slate-100 overflow-hidden"
            >
             <div className="p-8 border-b border-slate-100 bg-slate-50/40">
               <h3 className="font-black text-2xl"><span className="bg-gradient-to-r from-sky-500 to-teal-500 bg-clip-text text-transparent">Lịch sử dịch vụ</span></h3>
               <p className="text-slate-500 text-base mt-2">Danh sách chi tiết các buổi làm việc và tài liệu đính kèm.</p>
             </div>
             
             {sortedClasses.length === 0 ? (
               <div className="p-16 text-center">
                 <BookOpen className="w-16 h-16 text-slate-200 mx-auto mb-4" />
                 <p className="text-slate-500 font-medium text-lg">Chưa có lịch sử làm việc nào được ghi nhận.</p>
               </div>
             ) : (
               <div className="p-8 md:p-12">
                 <div className="relative border-l-2 border-slate-200 ml-4 md:ml-40 my-6 pl-8 space-y-14">
                   {paginatedClasses.map((cls) => (
                     <div key={cls.id} className="relative group text-left">
                       <div className="absolute -left-[39px] top-1.5 flex items-center justify-center">
                         <span className={`w-4 h-4 rounded-full border-4 border-white shadow-sm flex items-center justify-center ${
                           cls.isPaid 
                             ? 'bg-emerald-500 ring-4 ring-emerald-50' 
                             : 'bg-amber-500 ring-4 ring-amber-50'
                         }`} />
                       </div>

                       <div className="md:absolute md:right-[calc(100%+48px)] md:top-1.5 md:w-32 text-left md:text-right font-semibold text-xs text-slate-400 mb-3 md:mb-0">
                         <span className="block text-slate-700 font-extrabold text-base md:text-lg">
                           {new Date(cls.date).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' })}
                         </span>
                         <span className="block text-xs uppercase font-black tracking-wider text-slate-400 mt-1">
                           Năm {new Date(cls.date).getFullYear()}
                         </span>
                       </div>

                       <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 p-8 text-left">
                         <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                           <h4 className="font-extrabold text-xl text-slate-800 group-hover:text-sky-600 transition-colors flex items-center gap-2">
                             {cls.type === 'exam_solve' && <span className="text-[10px] bg-sky-100 text-sky-700 px-2 py-0.5 rounded uppercase tracking-widest font-black shrink-0">Exam Solve</span>}
                             {cls.topic}
                           </h4>
                           <div className="flex items-center gap-2 self-start sm:self-auto">
                             {cls.isPaid ? (
                               <span className="px-3.5 py-1.5 text-xs font-black bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100 flex items-center gap-1.5"><Check className="w-4 h-4"/> ĐÃ HOÀN THÀNH</span>
                             ) : (
                               <span className="px-3.5 py-1.5 text-xs font-black bg-amber-50 text-amber-600 rounded-lg border border-amber-100 flex items-center gap-1.5"><Clock className="w-4 h-4"/> CHỜ THANH TOÁN</span>
                             )}
                           </div>
                         </div>

                         {cls.homeworkFile && (
                           <div className="mt-6 bg-sky-50/50 border border-sky-100/60 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 overflow-hidden">
                             <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1 w-full">
                               <div className="p-3 bg-white text-sky-600 rounded-xl border border-sky-100 shadow-sm shrink-0">
                                 <FileText className="w-5 h-5 sm:w-6 sm:h-6" />
                               </div>
                               <div className="min-w-0 flex-1">
                                 <p className="text-[10px] sm:text-xs font-bold text-sky-600/80 uppercase tracking-widest mb-1 truncate">📁 Tệp đính kèm / Attachment</p>
                                 <p className="text-sm sm:text-base font-extrabold text-sky-950 truncate max-w-full">{cls.homeworkFile.name}</p>
                                 <p className="text-[10px] sm:text-xs font-semibold text-slate-400 mt-0.5">
                                   {(cls.homeworkFile.size / 1024).toFixed(1)} KB • {cls.homeworkFile.name.split('.').pop()?.toUpperCase()}
                                 </p>
                               </div>
                             </div>
                             <button
                               type="button"
                               disabled={downloadingFileId !== null}
                               onClick={() => handleDownloadHomework(cls)}
                               className={`px-4 sm:px-5 py-2.5 text-xs font-extrabold text-white rounded-xl shadow-sm hover:shadow-md transition-all flex items-center gap-1.5 self-stretch md:self-auto justify-center cursor-pointer shrink-0 border-none relative overflow-hidden ${
                                 downloadingFileId === cls.id ? 'bg-sky-700 pointer-events-none' : 'bg-sky-500 hover:bg-sky-600'
                               }`}
                             >
                               {downloadingFileId === cls.id && (
                                 <div className="absolute inset-y-0 left-0 bg-sky-500/40 transition-all duration-200" style={{ width: `${downloadProgress}%` }} />
                               )}
                               <span className="relative flex items-center gap-1.5 whitespace-nowrap">
                                 {downloadingFileId === cls.id ? 'Đang tải...' : (
                                   <>
                                     <Download className="w-4 h-4" /> Tải tệp đính kèm
                                   </>
                                 )}
                               </span>
                             </button>
                           </div>
                         )}

                         {cls.teacherFeedback && (
                           <div className="mt-6 bg-emerald-50/40 border border-emerald-100/50 rounded-2xl p-5">
                             <h5 className="text-xs font-black text-emerald-800 uppercase tracking-wider mb-2">Nhận xét của đối tác</h5>
                             <p className="text-sm font-medium text-slate-700 whitespace-pre-wrap pl-1 leading-relaxed">
                               "{cls.teacherFeedback.comment || 'Đã chấm điểm/phê duyệt.'}"
                             </p>
                           </div>
                         )}
                       </div>
                     </div>
                   ))}
                 </div>

                 {/* Pagination controls */}
                 {totalPages > 1 && (
                   <div className="flex items-center justify-between border-t border-slate-100 pt-6 mt-10">
                     <button
                       type="button"
                       onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                       disabled={currentPage === 1}
                       className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-50 cursor-pointer"
                     >
                       <ChevronLeft className="w-5 h-5" />
                     </button>
                     <span className="text-sm font-bold text-slate-500">
                       Trang {currentPage} / {totalPages}
                     </span>
                     <button
                       type="button"
                       onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                       disabled={currentPage === totalPages}
                       className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-50 cursor-pointer"
                     >
                       <ChevronRight className="w-5 h-5" />
                     </button>
                   </div>
                 )}
               </div>
             )}
            </motion.div>
          </div>
        )}

        {/* Payment Tab */}
        {visitedPortalTabs.has('payment') && (
          <div className={activePortalTab === 'payment' ? "block" : "hidden"}>
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: activePortalTab === 'payment' ? 1 : 0, y: activePortalTab === 'payment' ? 0 : 10 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="bg-white rounded-[32px] border border-slate-100 shadow-sm p-8 space-y-8 text-left"
            >
             <div className="border-b border-slate-100 pb-5">
               <h3 className="font-extrabold text-2xl"><span className="bg-gradient-to-r from-sky-500 to-teal-500 bg-clip-text text-transparent">CỔNG THANH TOÁN PHÍ DỊCH VỤ</span></h3>
               <p className="text-slate-500 text-base mt-1.5">Thông tin chi tiết phí dịch vụ và mã chuyển khoản tự động VietQR.</p>
             </div>

            {paymentSettings && paymentSettings.bankId && paymentSettings.accountNo && paymentSettings.accountName && paymentSettings.enabled !== false ? (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                
                <div className="md:col-span-7 space-y-5">
                  <div className="flex items-center gap-3 text-sky-700">
                    <ShieldCheck className="w-7 h-7 text-sky-600" />
                    <span className="font-extrabold text-base uppercase tracking-wider">Cổng VietQR Chuyển Khoản Trực Tuyến An Toàn</span>
                  </div>
                  <p className="text-base text-slate-500 leading-relaxed font-medium">
                    Quét mã QR bằng ứng dụng ngân hàng di động bất kỳ để tự động điền STK, Số tiền phí dịch vụ {showFee ? `(${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(unpaidTotal)})` : ''} và Nội dung chuyển khoản. Hoặc chuyển tay:
                  </p>

                  <div className="space-y-4 bg-slate-50 p-6 rounded-[24px] border border-slate-200 shadow-sm text-left">
                    <div className="flex items-center justify-between text-base font-bold py-2 border-b border-slate-200">
                      <span className="text-slate-500">Ngân hàng</span>
                      <span className="text-slate-800 uppercase font-black text-lg">{paymentSettings.bankName}</span>
                    </div>
                    <div className="flex items-center justify-between text-base font-bold py-2 border-b border-slate-200">
                      <span className="text-slate-500">Số tài khoản</span>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-800 font-mono tracking-wider font-extrabold text-lg">{paymentSettings.accountNo}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(paymentSettings.accountNo || '');
                            toast.success('Đã sao chép số tài khoản!');
                          }}
                          className="p-2 text-sky-600 hover:bg-sky-100 rounded-lg transition-colors cursor-pointer border-none bg-transparent"
                        >
                          <Copy className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-base font-bold py-2 border-b border-slate-200">
                      <span className="text-slate-500">Chủ tài khoản</span>
                      <span className="text-slate-800 uppercase font-black text-lg">{paymentSettings.accountName}</span>
                    </div>
                    <div className="flex items-center justify-between text-base font-bold py-2 border-b border-slate-200">
                      <span className="text-slate-500">Số tiền phí dịch vụ</span>
                      <div className="flex items-center gap-3">
                        <span className="text-sky-700 font-black text-xl">
                          {showFee ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(unpaidTotal) : '****** ₫'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowFee(!showFee)}
                          className="p-2 text-slate-400 hover:bg-slate-200 hover:text-slate-600 rounded-lg transition-colors cursor-pointer border-none bg-slate-100 shadow-xs"
                        >
                          {showFee ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-base font-bold py-2">
                      <span className="text-slate-500">Nội dung CK</span>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-800 font-mono bg-white px-4 py-1.5 rounded-lg border border-slate-200 text-base font-bold shadow-sm">{getTransferNote()}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(getTransferNote());
                            toast.success('Đã sao chép nội dung chuyển khoản!');
                          }}
                          className="p-1.5 text-sky-600 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer border-none bg-transparent"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                </div>

                <div className="md:col-span-5 flex flex-col items-center justify-center text-center">
                  <div className="bg-white p-6 rounded-[24px] border border-slate-200 shadow-md flex flex-col items-center max-w-[280px] w-full">
                    <div 
                      className="relative group cursor-zoom-in overflow-hidden rounded-xl w-full flex justify-center bg-slate-50"
                      onClick={() => setZoomedQr(true)}
                    >
                      <img
                        src={`https://img.vietqr.io/image/${getVietQrBankId(paymentSettings.bankId)}-${paymentSettings.accountNo}-${paymentSettings.qrTemplate}.png?${unpaidTotal > 0 ? `amount=${unpaidTotal}&` : ''}addInfo=${encodeURIComponent(getTransferNote())}&accountName=${encodeURIComponent(paymentSettings.accountName)}`}
                        alt="VietQR Payment"
                        className="w-48 h-48 object-contain transition-transform group-hover:scale-105 duration-200"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center text-white rounded-xl">
                        <Maximize2 className="w-6 h-6" />
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-3 w-full">
                      <button
                        type="button"
                        onClick={() => setZoomedQr(true)}
                        className="flex-1 py-2 px-3 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 transition-colors border border-slate-200 cursor-pointer"
                      >
                        <Maximize2 className="w-4 h-4" /> Phóng to
                      </button>
                      <button
                        type="button"
                        onClick={downloadQrCode}
                        className="flex-1 py-2 px-3 bg-[#10b981] hover:bg-emerald-100 text-[#064e3b] rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 transition-colors border border-emerald-200 cursor-pointer"
                      >
                        <Download className="w-4 h-4" /> Tải về
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-center p-10 bg-amber-50/60 rounded-[24px] border border-dashed border-amber-200 w-full">
                <AlertTriangle className="w-14 h-14 text-amber-500 mb-4 animate-bounce" />
                <h3 className="text-base font-extrabold text-amber-800 uppercase tracking-wider mb-2">Cấu hình thanh toán chưa hoàn thành</h3>
                <p className="text-sm text-amber-700 max-w-lg leading-relaxed font-semibold">
                  Đối tác chưa kích hoạt tính năng thanh toán trực tuyến hoặc chưa điền thông tin tài khoản ngân hàng. Vui lòng liên hệ trực tiếp để hoàn thành phí dịch vụ!
                </p>
              </div>
            )}

            {paymentSettings && paymentSettings.bankId && paymentSettings.accountNo && paymentSettings.accountName && paymentSettings.enabled !== false && (
              <div className="border-t border-slate-100 pt-6 mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-slate-500 text-sm font-medium">
                  {pendingNotification ? (
                    <span className="text-amber-600 font-bold flex items-center gap-2">
                      <Clock className="w-5 h-5 animate-spin" />
                      Yêu cầu xác nhận chuyển khoản {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(pendingNotification.amount)} đang chờ giáo viên phê duyệt...
                    </span>
                  ) : unpaidTotal === 0 ? (
                    <span className="text-emerald-600 font-bold flex items-center gap-1.5">
                      <Check className="w-5 h-5" /> Bạn đã hoàn thành tất cả các khoản phí!
                    </span>
                  ) : (
                    <span>Sau khi chuyển khoản thành công, hãy nhấn nút bên phải để thông báo nhanh cho đối tác.</span>
                  )}
                </div>
                {unpaidTotal > 0 && !pendingNotification && (
                  <Button
                    type="button"
                    disabled={submittingPayment}
                    onClick={handleConfirmPayment}
                    className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm uppercase rounded-xl transition-all tracking-wider cursor-pointer border-none shadow-sm flex items-center justify-center gap-2"
                  >
                    {submittingPayment ? 'Đang gửi...' : 'Xác nhận đã chuyển khoản ➜'}
                  </Button>
                )}
              </div>
            )}
            </motion.div>
          </div>
        )}

      </div>

      {/* FOOTER */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 mt-16 pt-8 border-t border-slate-200/80 text-center flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold text-slate-400">
        <p>© 2026 TutorFlow. Tất cả quyền lợi được bảo lưu.</p>
        <div className="flex items-center gap-1 bg-white px-3 py-1.5 rounded-full border border-slate-200/60 shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Version v1.10.10</span>
        </div>
      </footer>

      {/* MODALS */}
      <AnimatePresence>
        {/* Detail Modal */}
        {showStudentDetailsModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-[32px] max-w-2xl w-full p-8 md:p-10 shadow-2xl relative border border-slate-100 text-left"
            >
              <button
                type="button"
                onClick={() => setShowStudentDetailsModal(false)}
                className="absolute right-5 top-5 p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all cursor-pointer border-none bg-transparent"
              >
                <X className="w-6 h-6" />
              </button>

              <h3 className="text-xl font-black border-b border-slate-100 pb-5 mb-8 flex items-center gap-2">
                <span className="w-1.5 h-6 bg-gradient-to-b from-sky-400 to-teal-400 rounded-full"></span>
                <span className="bg-gradient-to-r from-sky-500 to-teal-500 bg-clip-text text-transparent">HỒ SƠ KHÁCH HÀNG CHI TIẾT</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Họ tên khách hàng</h4>
                  <p className="text-base font-extrabold text-slate-800">{studentFullName}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Email</h4>
                  <p className="text-base font-bold text-slate-700">{student.email || '—'}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Số điện thoại</h4>
                  <p className="text-base font-bold text-slate-700">{student.phone || '—'}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Địa chỉ</h4>
                  <p className="text-base font-bold text-slate-700 flex items-center gap-1"><MapPin className="w-4 h-4 text-slate-400" /> {student.address || '—'}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Nghề nghiệp / Lĩnh vực</h4>
                  <p className="text-base font-bold text-slate-700"><Briefcase className="w-4 h-4 inline mr-1 text-slate-400" /> {student.occupation || '—'}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Dịch vụ đang đăng ký</h4>
                  <p className="text-base font-extrabold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded border border-sky-100 inline-block">{student.currentLevel || 'Dịch vụ TutorFlow'}</p>
                </div>
                <div className="md:col-span-2">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Mục tiêu & Định hướng</h4>
                  <p className="text-sm font-semibold text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-100 leading-relaxed whitespace-pre-wrap">{student.targetOutput || '—'}</p>
                </div>
                <div className="md:col-span-2">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Lịch làm việc cố định</h4>
                  <p className="text-sm font-bold text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center gap-2"><Calendar className="w-4 h-4 text-sky-500" /> {student.fixedSchedule || '—'}</p>
                </div>
                <div className="md:col-span-2">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Mô tả chi tiết / Ghi chú</h4>
                  <p className="text-sm font-semibold text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-100 leading-relaxed whitespace-pre-wrap">{student.notes || '—'}</p>
                </div>
                
                {/* Mobile Notification & Background Sync Card */}
                <div className="md:col-span-2 bg-gradient-to-tr from-sky-50 to-indigo-50/40 p-5 rounded-2xl border border-sky-100 space-y-4 text-left">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center border border-sky-200/40 shrink-0">
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-xs text-slate-900 uppercase tracking-tight">KÍCH HOẠT THÔNG BÁO & CHẠY NGẦM TRÊN ĐIỆN THOẠI</h4>
                      <p className="text-[10px] text-slate-500 font-semibold leading-tight">Yêu cầu quyền để kích hoạt menu Thông báo trong Cài đặt iOS/Android</p>
                    </div>
                  </div>
                  
                  <div className="text-xs text-slate-600 leading-relaxed space-y-1.5 font-semibold">
                    <p>
                      💡 <strong>Mẹo cho thiết bị iPhone/iPad:</strong> iOS sẽ ẩn hoàn toàn mục "Thông báo" và "Làm mới ứng dụng trong nền" cho đến khi bạn yêu cầu quyền lần đầu.
                    </p>
                    <p>
                      Hãy nhấn nút dưới đây để cấp quyền và nhận thông báo đẩy tức thì từ hệ thống!
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await requestSysPermission();
                        if (res === 'granted') {
                          sendSysTestNotification();
                          alert('Cấp quyền thành công! Đã gửi thông báo thử nghiệm. Bạn có thể kiểm tra Cài đặt của iPhone ngay bây giờ!');
                        } else {
                          alert('Chưa bật được thông báo. Vui lòng kiểm tra quyền cài đặt trình duyệt hoặc hệ thống.');
                        }
                      }}
                      className="flex-1 py-2.5 px-4 bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-xs rounded-xl transition-all shadow-xs cursor-pointer border-none text-center"
                    >
                      {sysPermission === 'granted' ? '🔔 Gửi thông báo thử nghiệm' : '✨ Yêu cầu quyền thông báo'}
                    </button>
                    {sysPermission === 'granted' && (
                      <div className="flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-xl text-xs font-black">
                        <Check className="w-4 h-4" /> Đã cấp quyền
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* Weekly Schedule Modal */}
        {showWeeklyScheduleModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-[32px] max-w-4xl w-full p-8 md:p-10 shadow-2xl relative border border-slate-100 text-left"
            >
              <button
                type="button"
                onClick={() => setShowWeeklyScheduleModal(false)}
                className="absolute right-5 top-5 p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all cursor-pointer border-none bg-transparent"
              >
                <X className="w-6 h-6" />
              </button>

              <h3 className="text-xl font-black border-b border-slate-100 pb-5 mb-8 flex items-center gap-2">
                <span className="w-1.5 h-6 bg-gradient-to-b from-sky-400 to-teal-400 rounded-full"></span>
                <span className="bg-gradient-to-r from-sky-500 to-teal-500 bg-clip-text text-transparent">LỊCH LÀM VIỆC ĐỊNH KỲ HÀNG TUẦN</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
                {['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'].map((day) => {
                  const scheduleText = student.fixedSchedule || '';
                  const hasDay = scheduleText.toLowerCase().includes(day.toLowerCase());
                  
                  return (
                    <div 
                      key={day} 
                      className={`p-4 rounded-2xl border transition-all text-center flex flex-col items-center justify-center min-h-[140px] ${
                        hasDay 
                          ? 'bg-sky-50/50 border-sky-200 text-sky-950 shadow-xs' 
                          : 'bg-slate-50/40 border-slate-200 text-slate-400'
                      }`}
                    >
                      <span className="text-xs uppercase font-black tracking-wider block mb-2">{day}</span>
                      {hasDay ? (
                        <>
                          <div className="w-2 h-2 rounded-full bg-sky-500 mb-2 animate-pulse"></div>
                          <p className="text-xs font-extrabold leading-relaxed">Có lịch làm việc</p>
                          <span className="text-[10px] opacity-70 mt-1 block">Xác nhận trực tiếp</span>
                        </>
                      ) : (
                        <span className="text-xs font-semibold opacity-60">Trống</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Actual Sync Events Section */}
              <div className="mt-8 pt-6 border-t border-slate-100">
                <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-sky-500" />
                  Lịch học/làm việc thực tế tuần này (Từ giáo viên)
                </h4>

                {(() => {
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

                  const currentWeekStart = getWeekStart(new Date());
                  const activeSyncedEvents = (student?.syncedEvents || []).filter(e => e.weekStart === currentWeekStart && e.confirmed);

                  const formatEventDateTime = (startDateTimeStr: string) => {
                    if (!startDateTimeStr) return { dayName: 'Lịch học', dateStr: '', timeStr: '' };
                    const d = new Date(startDateTimeStr);
                    const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
                    const dayName = days[d.getDay()];
                    const dateStr = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
                    const timeStr = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
                    return { dayName, dateStr, timeStr };
                  };

                  if (activeSyncedEvents.length === 0) {
                    return (
                      <div className="p-4 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        <p className="text-xs font-bold text-slate-500">Chưa có lịch học thực tế nào được chốt tuần này</p>
                        <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">
                          Lịch học cụ thể được giáo viên sắp xếp sẽ hiển thị tự động tại đây.
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {activeSyncedEvents.map((event) => {
                        const { dayName, dateStr, timeStr } = formatEventDateTime(event.startDateTime);
                        return (
                          <div 
                            key={event.id}
                            className="bg-emerald-50/20 border border-emerald-100 rounded-2xl p-4 flex items-center justify-between gap-3 transition-all"
                          >
                            <div className="min-w-0 flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                                <ShieldCheck className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-extrabold text-slate-800 text-xs">{dayName}</span>
                                  <span className="text-[9px] text-slate-400 font-bold bg-slate-100 px-1 py-0.5 rounded-md">{dateStr}</span>
                                </div>
                                <p className="text-xs text-slate-500 font-medium truncate mt-0.5">{event.summary}</p>
                              </div>
                            </div>
                            <div className="shrink-0 flex flex-col items-end">
                              <span className="font-mono text-xs font-extrabold text-sky-800 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-100">
                                {timeStr}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </motion.div>
          </div>
        )}

        {/* Zoomed QR Modal */}
        {zoomedQr && paymentSettings && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-[32px] p-6 max-w-sm w-full shadow-2xl relative text-center"
            >
              <button
                type="button"
                onClick={() => setZoomedQr(false)}
                className="absolute right-4 top-4 p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all cursor-pointer border-none bg-transparent"
              >
                <X className="w-5 h-5" />
              </button>

              <h4 className="text-sm font-black text-slate-800 mb-4 mt-2">MÃ QR THANH TOÁN VIETQR CHUẨN</h4>
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 inline-block">
                <img
                  src={`https://img.vietqr.io/image/${getVietQrBankId(paymentSettings.bankId)}-${paymentSettings.accountNo}-${paymentSettings.qrTemplate}.png?${unpaidTotal > 0 ? `amount=${unpaidTotal}&` : ''}addInfo=${encodeURIComponent(getTransferNote())}&accountName=${encodeURIComponent(paymentSettings.accountName)}`}
                  alt="VietQR Zoomed"
                  className="w-72 h-72 object-contain mx-auto"
                  referrerPolicy="no-referrer"
                />
              </div>
              <p className="text-xs text-slate-500 font-bold mt-4 leading-relaxed px-4">
                Quét bằng app ngân hàng bất kỳ để hoàn thành chuyển khoản an toàn.
              </p>
            </motion.div>
          </div>
        )}

        {/* PWA Installation Guide Modal */}
        {showInstallGuide && (
          <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-[32px] max-w-lg w-full p-8 shadow-2xl relative border border-slate-100 text-left"
            >
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                className="absolute right-5 top-5 p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all cursor-pointer border-none bg-transparent"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-lg font-black text-slate-900 border-b border-slate-100 pb-4 mb-6 flex items-center gap-2">
                HƯỚNG DẪN CÀI ĐẶT ỨNG DỤNG (PWA)
              </h3>

              {/* Tabs inside modal */}
              <div className="flex border-b border-slate-100 mb-6 gap-2">
                {['ios', 'android', 'desktop'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setInstallActiveTab(tab as any)}
                    className={`pb-2.5 px-4 text-xs font-extrabold capitalize border-b-2 transition-all cursor-pointer bg-transparent ${
                      installActiveTab === tab 
                        ? 'border-sky-500 text-sky-500' 
                        : 'border-transparent text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    {tab === 'ios' ? 'iOS (iPhone/iPad)' : tab === 'android' ? 'Android' : 'Máy tính / PC'}
                  </button>
                ))}
              </div>

              <div className="space-y-4 text-sm font-semibold text-slate-600">
                {installActiveTab === 'ios' && (
                  <ol className="list-decimal pl-5 space-y-2.5 leading-relaxed">
                    <li>Mở trình duyệt <strong className="text-slate-900">Safari</strong> trên iPhone của bạn.</li>
                    <li>Nhấn vào biểu tượng <strong className="text-slate-900">Chia sẻ (Share)</strong> (hình vuông có mũi tên lên) ở thanh công cụ dưới cùng.</li>
                    <li>Cuộn xuống và chọn <strong className="text-slate-900">"Thêm vào MH chính" (Add to Home Screen)</strong>.</li>
                    <li>Nhấn <strong className="text-slate-900">"Thêm" (Add)</strong> ở góc trên bên phải để hoàn tất.</li>
                  </ol>
                )}

                {installActiveTab === 'android' && (
                  <ol className="list-decimal pl-5 space-y-2.5 leading-relaxed">
                    <li>Mở trình duyệt <strong className="text-slate-900">Google Chrome</strong> trên điện thoại Android của bạn.</li>
                    <li>Nhấn vào biểu tượng <strong className="text-slate-900">Ba dấu chấm dọc</strong> ở góc trên bên phải.</li>
                    <li>Chọn <strong className="text-slate-900">"Cài đặt ứng dụng" (Install app)</strong> hoặc <strong className="text-slate-900">"Thêm vào MH chính"</strong>.</li>
                    <li>Xác nhận <strong className="text-slate-900">"Cài đặt"</strong> để hoàn tất.</li>
                  </ol>
                )}

                {installActiveTab === 'desktop' && (
                  <ol className="list-decimal pl-5 space-y-2.5 leading-relaxed">
                    <li>Mở trình duyệt <strong className="text-slate-900">Google Chrome / Microsoft Edge</strong> trên PC của bạn.</li>
                    <li>Nhìn lên thanh địa chỉ (URL), bạn sẽ thấy biểu tượng <strong className="text-slate-900">Cài đặt (hình máy tính kèm mũi tên tải xuống)</strong> ở góc phải.</li>
                    <li>Click vào biểu tượng đó và chọn <strong className="text-slate-900">"Cài đặt" (Install)</strong>.</li>
                    <li>Biểu tượng phím tắt TutorFlow sẽ tự động xuất hiện trên màn hình Desktop của bạn.</li>
                  </ol>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                className="mt-8 w-full py-3 bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-sm rounded-xl transition-colors shadow-xs cursor-pointer border-none text-center"
              >
                Đồng ý, tôi đã hiểu!
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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

