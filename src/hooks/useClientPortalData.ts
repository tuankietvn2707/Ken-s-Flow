import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { db } from '../firebase';
import { useSystemNotifications } from './useSystemNotifications';
import { doc, collection, getDocs, query, where, addDoc, onSnapshot } from 'firebase/firestore';
import { Student, ClassSession, PaymentSettings, compareClassesDescending } from '../types';
import { toast } from 'sonner';
import { downloadBase64File, resolveChunkedQuizzes } from '../lib/utils';
import { soundEffects } from '../utils/soundEffects';
import {
  syncStudentPortalPwaState,
  prepareStudentPortalUrlForHomeScreenPin,
} from '../utils/studentPortalPwa';
import { getVietQrBankId } from '../components/student-portal/StudentPortalUtils';
import { calculateSessionFee } from '../utils/financialCalculations';
import { toLightweightClassSummary } from '../utils/tutorQueryHelpers';
import { sanitizeStudentForCache } from '../utils/appCache';
import { pruneCacheKeysByPrefix, safeSetCacheItem } from '../utils/storageHygiene';

export type ClientTabType = 'history' | 'payment';

const CLIENT_TAB_TITLES: Record<ClientTabType, string> = {
  history: 'Lịch sử dịch vụ | Cổng Khách Hàng',
  payment: 'Thanh toán & Chi phí | Cổng Khách Hàng',
};

const parseClientTabFromUrl = (): ClientTabType => {
  if (typeof window === 'undefined') return 'history';
  const params = new URLSearchParams(window.location.search);
  const tabParam = params.get('tab')?.toLowerCase();
  if (tabParam) {
    if (['payment', 'pay', 'thanh-toan', 'chi-phi', 'bill', 'invoice'].includes(tabParam)) {
      return 'payment';
    }
    if (['history', 'sessions', 'classes', 'lich-su', 'dich-vu'].includes(tabParam)) {
      return 'history';
    }
  }
  const pathParts = window.location.pathname.split('/').filter(Boolean);
  if (pathParts.length >= 4) {
    const subSegment = pathParts[3].toLowerCase();
    if (['payment', 'pay', 'thanh-toan', 'chi-phi', 'bill', 'invoice'].includes(subSegment)) {
      return 'payment';
    }
    if (['history', 'sessions', 'classes', 'lich-su', 'dich-vu'].includes(subSegment)) {
      return 'history';
    }
  }
  return 'history';
};

export const useClientPortalData = (
  tutorId: string,
  studentId: string,
  initialSynced: boolean = false
) => {
  const [student, setStudent] = useState<Student | null>(() => {
    try {
      const cached = localStorage.getItem(`tutorflow_cache_client_student_${studentId}`);
      if (cached) return JSON.parse(cached);
    } catch {}
    return null;
  });
  const [classes, setClasses] = useState<ClassSession[]>(() => {
    try {
      const cached = localStorage.getItem(`tutorflow_cache_client_classes_${studentId}`);
      if (cached) return JSON.parse(cached);
    } catch {}
    return [];
  });
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings | null>(() => {
    try {
      const cached = localStorage.getItem(`tutorflow_cache_client_payment_${tutorId}`);
      if (cached) return JSON.parse(cached);
    } catch {}
    return null;
  });
  const [, setPaymentError] = useState<string>('');
  const [showFee, setShowFee] = useState(false);
  const [zoomedQr, setZoomedQr] = useState(false);
  const qrSecondsRef = useRef<number>(300);
  const [qrNonce, setQrNonce] = useState<number>(() => Date.now());
  const [isQrExpired, setIsQrExpired] = useState<boolean>(false);
  const [isQrRefreshing, setIsQrRefreshing] = useState<boolean>(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [pendingNotification, setPendingNotification] = useState<any>(null);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [loading, setLoading] = useState<boolean>(() => !initialSynced);
  const [syncSteps, setSyncSteps] = useState({
    student: initialSynced,
    payment: initialSynced,
    classes: initialSynced,
  });
  const [syncStatusText, setSyncStatusText] = useState<string>('Đang đồng bộ dữ liệu đối tác...');
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const initialClientTab = useMemo(() => parseClientTabFromUrl(), []);
  const [activePortalTab, setActivePortalTabState] = useState<ClientTabType>(initialClientTab);
  const [visitedPortalTabs, setVisitedPortalTabs] = useState<Set<string>>(
    () => new Set([initialClientTab])
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [showStudentDetailsModal, setShowStudentDetailsModal] = useState(false);
  const [showWeeklyScheduleModal, setShowWeeklyScheduleModal] = useState(false);
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);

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

  const {
    permission: sysPermission,
    requestPermission: requestSysPermission,
    sendTestNotification: sendSysTestNotification,
  } = useSystemNotifications();

  const CLASSES_PER_PAGE = 5;

  const copyToClipboard = (text: string, label: string, fieldKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldKey);
    toast.success(`Đã sao chép ${label}!`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.hidden) return;
      if (qrSecondsRef.current <= 1) {
        setIsQrExpired(true);
        clearInterval(timer);
        return;
      }
      qrSecondsRef.current -= 1;

      const timeEl = document.getElementById('client-qr-time');
      if (timeEl) {
        const mins = Math.floor(qrSecondsRef.current / 60);
        const secs = qrSecondsRef.current % 60;
        timeEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      }
      const progressEl = document.getElementById('client-qr-progress');
      if (progressEl) {
        progressEl.style.width = `${(qrSecondsRef.current / 300) * 100}%`;
        progressEl.className = `h-full transition-all duration-1000 ${
          qrSecondsRef.current < 60
            ? 'bg-rose-500'
            : qrSecondsRef.current < 120
              ? 'bg-amber-500'
              : 'bg-emerald-500'
        }`;
      }
      const minEl = document.getElementById('client-qr-min');
      if (minEl) minEl.textContent = Math.ceil(qrSecondsRef.current / 60).toString();
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleRefreshClientQr = (isAuto = false) => {
    setIsQrRefreshing(true);
    setQrNonce(Date.now());
    qrSecondsRef.current = 300;
    setIsQrExpired(false);
    toast[isAuto ? 'info' : 'success'](
      isAuto
        ? 'Đã tự động làm mới mã QR động để bảo mật giao dịch!'
        : 'Đã cập nhật mã QR động mới!'
    );
    setTimeout(() => setIsQrRefreshing(false), 400);
  };

  const formatQrTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const getClientBasePath = useCallback(() => {
    if (typeof window === 'undefined') return `/shared/${tutorId}/${studentId}`;
    const parts = window.location.pathname.split('/').filter(Boolean);
    if (parts.length >= 3) return `/${parts[0]}/${parts[1]}/${parts[2]}`;
    return `/shared/${tutorId}/${studentId}`;
  }, [tutorId, studentId]);

  const setActivePortalTab = useCallback(
    (newTab: ClientTabType | ((prev: ClientTabType) => ClientTabType), pushHistory = true) => {
      soundEffects.playTab();
      setActivePortalTabState((prev) => {
        const targetTab = typeof newTab === 'function' ? newTab(prev) : newTab;
        if (targetTab === prev) return prev;

        setVisitedPortalTabs((prevSet) => {
          if (prevSet.has(targetTab)) return prevSet;
          const nextSet = new Set(prevSet);
          nextSet.add(targetTab);
          return nextSet;
        });

        if (pushHistory && typeof window !== 'undefined') {
          const basePath = getClientBasePath();
          const targetPath = targetTab === 'history' ? basePath : `${basePath}/${targetTab}`;
          const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
          if (currentPath !== targetPath) {
            window.history.pushState(
              { clientTab: targetTab },
              '',
              targetPath + window.location.search
            );
          }
          const clientSuffix = student?.name ? ` - ${student.name}` : '';
          document.title = (CLIENT_TAB_TITLES[targetTab] || 'Cổng Khách Hàng') + clientSuffix;
        }
        return targetTab;
      });
    },
    [getClientBasePath, student?.name]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const currentTab = parseClientTabFromUrl();
    const basePath = getClientBasePath();
    const targetPath = currentTab === 'history' ? basePath : `${basePath}/${currentTab}`;
    window.history.replaceState({ clientTab: currentTab }, '', targetPath + window.location.search);
    const clientSuffix = student?.name ? ` - ${student.name}` : '';
    document.title = (CLIENT_TAB_TITLES[currentTab] || 'Cổng Khách Hàng') + clientSuffix;

    const handlePopState = (e: PopStateEvent) => {
      const targetTab = (e.state?.clientTab as ClientTabType) || parseClientTabFromUrl();
      setActivePortalTabState(targetTab);
      setVisitedPortalTabs((prev) => {
        if (prev.has(targetTab)) return prev;
        const nextSet = new Set(prev);
        nextSet.add(targetTab);
        return nextSet;
      });
      const cSuffix = student?.name ? ` - ${student.name}` : '';
      document.title = (CLIENT_TAB_TITLES[targetTab] || 'Cổng Khách Hàng') + cSuffix;
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [getClientBasePath, student?.name]);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallClick = async () => {
    prepareStudentPortalUrlForHomeScreenPin(tutorId, studentId, student?.name);
    if (deferredPrompt) {
      deferredPrompt.prompt();
      try {
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
          setDeferredPrompt(null);
          toast.success('Đang ghim Cổng Khách Hàng vào màn hình chính!');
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
    if (!initialSynced) setLoading(true);

    const unsubStudent = onSnapshot(
      doc(db, `users/${tutorId}/students`, studentId),
      (snap) => {
        if (!snap.exists()) {
          setError('Không tìm thấy thông tin đối tác khách hàng. Liên kết có thể không hợp lệ.');
          setLoading(false);
          return;
        }
        const data = snap.data() as Student;
        setStudent(data);
        const clientStudentKey = `tutorflow_cache_client_student_${studentId}`;
        pruneCacheKeysByPrefix('tutorflow_cache_client_student_', clientStudentKey, 1);
        safeSetCacheItem(clientStudentKey, JSON.stringify(sanitizeStudentForCache(data)));
        syncStudentPortalPwaState(tutorId, studentId, data.name);
        setSyncStatusText('Đã đồng bộ thông tin đối tác...');
        setSyncSteps((prev) => (prev.student ? prev : { ...prev, student: true }));
      },
      (err) => {
        console.error('Error watching student:', err);
        setError('Lỗi khi kết nối dữ liệu khách hàng.');
        setLoading(false);
      }
    );

    const unsubPayment = onSnapshot(
      doc(db, `users/${tutorId}/settings/payment`),
      (snap) => {
        if (snap.exists()) {
          const pSettings = snap.data() as PaymentSettings;
          setPaymentSettings(pSettings);
          safeSetCacheItem(
            `tutorflow_cache_client_payment_${tutorId}`,
            JSON.stringify(pSettings)
          );
          setPaymentError('');
        } else {
          setPaymentError('Cấu hình thanh toán chưa được cài đặt.');
        }
        setSyncStatusText('Đã đồng bộ cấu hình thanh toán...');
        setSyncSteps((prev) => (prev.payment ? prev : { ...prev, payment: true }));
      },
      (err) => {
        console.error('Error watching payment settings:', err);
        setPaymentError(`Lỗi tải cấu hình thanh toán. Chi tiết: ${err.message}`);
        setSyncSteps((prev) => (prev.payment ? prev : { ...prev, payment: true }));
      }
    );

    const classesQuery = query(
      collection(db, `users/${tutorId}/classes`),
      where('studentId', '==', studentId)
    );
    const unsubClasses = onSnapshot(
      classesQuery,
      async (snap) => {
        setSyncStatusText('Đang đồng bộ danh sách dịch vụ & tài liệu...');
        let classesData = snap.docs.map((d) => {
          const data = d.data() as ClassSession;
          return { ...data, id: data.id || d.id };
        });
        classesData.sort(compareClassesDescending);
        classesData = await resolveChunkedQuizzes(classesData, tutorId, db, getDocs, collection);
        setClasses(classesData);
        const clientClassesKey = `tutorflow_cache_client_classes_${studentId}`;
        pruneCacheKeysByPrefix('tutorflow_cache_client_classes_', clientClassesKey, 1);
        safeSetCacheItem(
          clientClassesKey,
          JSON.stringify(classesData.map(toLightweightClassSummary))
        );
        setSyncStatusText('Đồng bộ dữ liệu hoàn tất 100%!');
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

    return () => {
      unsubStudent();
      unsubPayment();
      unsubClasses();
      unsubPending();
    };
  }, [tutorId, studentId, initialSynced]);

  const clientSyncProgress = useMemo(() => {
    let p = 10;
    if (syncSteps.student) p += 30;
    if (syncSteps.payment) p += 25;
    if (syncSteps.classes) p += 35;
    return Math.min(100, p);
  }, [syncSteps]);

  const handleClientSplashComplete = useCallback(() => {
    setTimeout(() => setLoading(false), 260);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSyncSteps({ student: true, payment: true, classes: true });
      setTimeout(() => setLoading(false), 250);
    }, 10000);
    return () => clearTimeout(timer);
  }, []);

  const studentFullName =
    student?.lastName && student?.firstName
      ? `${student.lastName} ${student.firstName}`
      : student?.name || '';

  const sortedClasses = useMemo(
    () => [...classes].filter((c) => !c.isSupplementary).sort(compareClassesDescending),
    [classes]
  );

  const unpaidClassesCount = useMemo(
    () =>
      classes
        .filter((c) => !c.isPaid)
        .reduce((sum, c) => sum + (c.duration !== undefined ? Number(c.duration) : 1), 0),
    [classes]
  );

  const unpaidTotal = useMemo(() => {
    if (!student) return 0;
    return classes
      .filter((c) => !c.isPaid)
      .reduce((sum, c) => sum + calculateSessionFee(c, student), 0);
  }, [classes, student]);

  const getTransferNote = (suffix?: string) => {
    if (!paymentSettings || !student) return '';
    const template = paymentSettings.transferNoteTemplate || 'TTHocphi [Tên học sinh]';
    let base = template
      .replace(/\[Tên học sinh\]/g, studentFullName)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .replace(/[^a-zA-Z0-9 ]/g, '')
      .toUpperCase();
    if (suffix) base += ` ${suffix}`;
    return base;
  };

  const downloadQrCode = async () => {
    if (!paymentSettings) return;
    const qrUrl = `https://img.vietqr.io/image/${getVietQrBankId(
      paymentSettings.bankId
    )}-${paymentSettings.accountNo}-${paymentSettings.qrTemplate}.png?${
      unpaidTotal > 0 ? `amount=${unpaidTotal}&` : ''
    }addInfo=${encodeURIComponent(
      getTransferNote(qrNonce.toString().slice(-4))
    )}&accountName=${encodeURIComponent(paymentSettings.accountName)}&t=${qrNonce}`;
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
      const unpaidClasses = classes.filter((c) => !c.isPaid);
      const notificationData = {
        studentId,
        studentName: studentFullName || 'Khách hàng',
        type: 'payment',
        message: `${studentFullName || 'Khách hàng'} đã báo chuyển khoản thanh toán số tiền ${new Intl.NumberFormat(
          'vi-VN',
          { style: 'currency', currency: 'VND' }
        ).format(unpaidTotal || 0)} cho ${unpaidClassesCount} buổi học/phiên dịch vụ.`,
        amount: unpaidTotal || 0,
        transferNote: getTransferNote(qrNonce.toString().slice(-4)) || 'THANH TOAN',
        timestamp: new Date().toISOString(),
        status: 'pending',
        classesCount: Number(unpaidClassesCount) || 0,
        classIds: unpaidClasses.map((c) => c.id),
      };
      const docRef = await addDoc(
        collection(db, `users/${tutorId}/notifications`),
        notificationData
      );
      setPendingNotification({ id: docRef.id, ...notificationData });
      toast.success('Đã gửi thông báo xác nhận thanh toán dịch vụ thành công tới đối tác!');
    } catch (err: any) {
      console.error('Error confirming payment:', err);
      toast.error('Gửi thông báo thất bại: ' + (err?.message || String(err)));
    } finally {
      setSubmittingPayment(false);
    }
  };

  const filteredClasses = sortedClasses.filter(
    (cls) =>
      cls.topic.toLowerCase().includes(searchQuery.toLowerCase()) || cls.date.includes(searchQuery)
  );
  const totalPages = Math.ceil(filteredClasses.length / CLASSES_PER_PAGE);
  const paginatedClasses = filteredClasses.slice(
    (currentPage - 1) * CLASSES_PER_PAGE,
    currentPage * CLASSES_PER_PAGE
  );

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
        const snapshot = await getDocs(
          collection(db, `users/${tutorId}/classes/${cls.id}/chunks`)
        );
        clearInterval(interval);
        setDownloadProgress(98);
        toast.loading('Đang xử lý tệp: 98%', { id: toastId });
        const sortedChunks = snapshot.docs.map((d) => d.data());
        sortedChunks.sort((a, b) => a.chunkIndex - b.chunkIndex);
        setDownloadProgress(100);
        downloadBase64File(sortedChunks.map((c) => c.data).join(''), cls.homeworkFile.name);
        toast.dismiss(toastId);
        toast.success('Tải tệp xuống thành công!');
      } catch (err) {
        clearInterval(interval);
        console.error('Error downloading chunked file:', err);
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
            console.error('Download failed:', err);
            toast.dismiss(toastId);
            toast.error('Lỗi khi tải tệp.');
          } finally {
            setDownloadingFileId(null);
            setDownloadProgress(0);
          }
        }, 300);
      }, 300);
    }
  };

  const classesThisWeekCount = useMemo(() => {
    const now = new Date();
    const currentDay = now.getDay();
    const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + distanceToMonday);
    monday.setHours(0, 0, 0, 0);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);
    return classes.filter((cls) => {
      if (cls.isSupplementary) return false;
      const clsDate = new Date(cls.date);
      return clsDate >= monday && clsDate <= sunday;
    }).length;
  }, [classes]);

  return {
    student,
    paymentSettings,
    showFee,
    setShowFee,
    zoomedQr,
    setZoomedQr,
    qrSecondsRef,
    qrNonce,
    isQrExpired,
    isQrRefreshing,
    copiedField,
    pendingNotification,
    submittingPayment,
    loading,
    syncStatusText,
    error,
    currentPage,
    setCurrentPage,
    activePortalTab,
    setActivePortalTab,
    visitedPortalTabs,
    searchQuery,
    setSearchQuery,
    showStudentDetailsModal,
    setShowStudentDetailsModal,
    showWeeklyScheduleModal,
    setShowWeeklyScheduleModal,
    downloadingFileId,
    downloadProgress,
    deferredPrompt,
    showInstallGuide,
    setShowInstallGuide,
    installActiveTab,
    setInstallActiveTab,
    sysPermission,
    requestSysPermission,
    sendSysTestNotification,
    copyToClipboard,
    handleRefreshClientQr,
    formatQrTime,
    handleInstallClick,
    clientSyncProgress,
    handleClientSplashComplete,
    studentFullName,
    sortedClasses,
    unpaidClassesCount,
    unpaidTotal,
    getTransferNote,
    downloadQrCode,
    handleConfirmPayment,
    paginatedClasses,
    totalPages,
    handleDownloadHomework,
    classesThisWeekCount,
  };
};
