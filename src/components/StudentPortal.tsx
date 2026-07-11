import React, { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import { doc, getDoc, collection, getDocs, query, where, updateDoc, addDoc, onSnapshot, deleteDoc, writeBatch, orderBy } from 'firebase/firestore';
import { Student, ClassSession, PaymentSettings } from '../types';
import { 
  BookOpen, Calendar, CheckCircle2, XCircle, AlertCircle, TrendingUp, 
  Wallet, ChevronLeft, ChevronRight, Paperclip, FileText, Upload, 
  X, Send, Star, MessageSquare, Clock, AlertTriangle, Download, Check,
  QrCode, CreditCard, Copy, ExternalLink, ShieldCheck, Maximize2, Bell, BellOff,
  Eye, EyeOff, Search, Award, Home, ChevronDown, User, MapPin, GraduationCap, Briefcase,
  Camera, Smile, Sparkles, Smartphone, Plus, ArrowUpFromLine, MoreVertical, Mic, Square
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

function AudioRecorder({ 
  onAudioSave, 
  savedAudioBase64, 
  onClearAudio 
}: { 
  onAudioSave: (base64Data: string) => void; 
  savedAudioBase64?: string; 
  onClearAudio?: () => void; 
}) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(savedAudioBase64 || null);
  const [error, setError] = useState<string>('');
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (savedAudioBase64) {
      setAudioUrl(savedAudioBase64);
    } else if (!isRecording) {
      setAudioUrl(null);
    }
  }, [savedAudioBase64]);

  const startRecording = async () => {
    setError('');
    audioChunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);

        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64Data = reader.result as string;
          onAudioSave(base64Data);
        };

        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Lỗi khi truy cập microphone:', err);
      setError('Không thể truy cập microphone. Vui lòng cấp quyền sử dụng microphone trong trình duyệt.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleClear = () => {
    setAudioUrl(null);
    setError('');
    if (onClearAudio) {
      onClearAudio();
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  return (
    <div className="bg-slate-50 border border-slate-150 rounded-2xl p-4 space-y-3 shadow-xs">
      {error && (
        <div className="flex items-center gap-2 p-2.5 bg-rose-50 border border-rose-100 text-rose-700 text-xs font-semibold rounded-xl">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white border border-slate-100 p-3 rounded-xl">
        <div className="flex items-center gap-2.5">
          <div className={`p-2.5 rounded-xl ${isRecording ? 'bg-rose-500 animate-pulse text-white' : 'bg-slate-100 text-slate-500'}`}>
            <Mic className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800">Ghi âm câu trả lời</p>
            <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
              {isRecording ? 'Đang ghi âm...' : audioUrl ? 'Đã lưu bản ghi' : 'Sẵn sàng ghi âm'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isRecording && (
            <span className="text-sm font-black text-rose-500 font-mono tracking-wider mr-2">
              {formatTime(recordingTime)}
            </span>
          )}

          {!isRecording ? (
            <button
              type="button"
              onClick={startRecording}
              className="px-3.5 py-1.5 text-xs font-bold bg-sky-500 hover:bg-sky-600 text-white rounded-lg shadow-sm transition-all flex items-center gap-1 cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" /> Ghi âm mới
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="px-3.5 py-1.5 text-xs font-bold bg-rose-500 hover:bg-rose-600 text-white rounded-lg shadow-sm transition-all flex items-center gap-1 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" /> Dừng lại
            </button>
          )}

          {audioUrl && !isRecording && (
            <button
              type="button"
              onClick={handleClear}
              className="px-3 py-1.5 text-xs font-bold bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 rounded-lg transition-all cursor-pointer border border-slate-200"
            >
              Xóa bản ghi
            </button>
          )}
        </div>
      </div>

      {audioUrl && (
        <div className="bg-sky-50/40 border border-sky-100/60 p-2.5 rounded-xl flex items-center justify-between gap-3">
          <div className="flex-1">
            <audio src={audioUrl} controls className="w-full h-8 custom-audio-player" />
          </div>
          <span className="text-[10px] font-black text-sky-600 uppercase tracking-wide bg-sky-50 px-2 py-1 rounded-md">Bản ghi của bạn</span>
        </div>
      )}
    </div>
  );
}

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
  const [activePortalTab, setActivePortalTab] = useState<'history' | 'homework' | 'payment'>('history');
  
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

  const getHomeworkStatusText = (cls: ClassSession) => {
    const hasQuiz = !!cls.homeworkQuiz && cls.homeworkQuiz.length > 0;
    const hasFile = !!cls.homeworkFile;

    const quizSubmitted = !!cls.studentQuizSubmission && !cls.studentQuizSubmission.isDraft;
    const fileSubmitted = !!cls.studentSubmission && !cls.studentSubmission.isDraft;
    
    const quizDraft = !!cls.studentQuizSubmission && cls.studentQuizSubmission.isDraft;
    const fileDraft = !!cls.studentSubmission && cls.studentSubmission.isDraft;

    if (hasQuiz && hasFile) {
      if (quizSubmitted && fileSubmitted) {
        return { text: 'Đã hoàn thành tất cả', color: 'text-emerald-700 bg-emerald-50 border border-emerald-100' };
      }
      if (quizDraft || fileDraft) {
        return { text: 'Đang làm nháp', color: 'text-amber-700 bg-amber-50 border border-amber-100 font-extrabold' };
      }
      if (quizSubmitted) {
        return { text: 'Đã làm trắc nghiệm (Chưa nộp file)', color: 'text-amber-700 bg-amber-50 border border-amber-100' };
      }
      if (fileSubmitted) {
        return { text: 'Đã nộp file (Chưa làm trắc nghiệm)', color: 'text-amber-700 bg-amber-50 border border-amber-100' };
      }
      return { text: 'Chưa làm bài', color: 'text-rose-700 bg-rose-50 border border-rose-100' };
    }

    if (hasQuiz) {
      if (quizDraft) {
        return { text: 'Bản nháp (Chưa nộp)', color: 'text-amber-700 bg-amber-50 border border-amber-100 font-extrabold animate-pulse' };
      }
      if (quizSubmitted) {
        return { text: `Đã hoàn thành: ${cls.studentQuizSubmission!.score}`, color: 'text-emerald-700 bg-emerald-50 border border-emerald-100' };
      }
      return { text: 'Chưa làm trắc nghiệm', color: 'text-rose-700 bg-rose-50 border border-rose-100' };
    }

    if (hasFile) {
      if (cls.teacherFeedback?.comment || cls.teacherFeedback?.grade) {
        return { text: 'Đã chấm điểm', color: 'text-emerald-700 bg-emerald-50 border border-emerald-100' };
      }
      if (fileDraft) {
        return { text: 'Bản nháp (Chưa nộp)', color: 'text-amber-700 bg-amber-50 border border-amber-100 font-extrabold animate-pulse' };
      }
      if (fileSubmitted) {
        return { text: 'Đã nộp bài làm', color: 'text-sky-700 bg-sky-50 border border-sky-100' };
      }
      return { text: 'Chưa nộp bài', color: 'text-rose-700 bg-rose-50 border border-rose-100' };
    }

    return { text: 'Không có bài tập', color: 'text-slate-500 bg-slate-50 border border-slate-100' };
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
    <div className="min-h-screen bg-[#f8fafc] pb-16 font-sans selection:bg-sky-200 text-slate-800">
      {/* 1. TUTORFLOW MODERN HEADER */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-40 px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          {/* Top Row on Mobile (Brand on left, utilities on right), Flex on Desktop */}
          <div className="flex items-center justify-between w-full md:w-auto">
            {/* Logo & Platform Name */}
            <div className="flex items-center gap-2.5">
              <div className="bg-sky-500 text-white p-1.5 rounded-lg shadow-sm">
                <Wallet className="w-5 h-5" />
              </div>
              <div className="text-left flex items-center gap-2">
                <span className="font-extrabold text-[22px] tracking-tight text-slate-900 bg-gradient-to-r from-sky-500 to-teal-500 bg-clip-text text-transparent">
                  TutorFlow
                </span>
                <span className="text-[10px] font-bold text-sky-600 uppercase tracking-widest leading-none bg-sky-50 px-2 py-1 rounded-md hidden sm:inline-block border border-sky-100">
                  Học viên
                </span>
              </div>
            </div>

            {/* Mobile utilities: aligned beautifully in line with logo */}
            <div className="flex items-center gap-2.5 md:hidden">
              <StudentNotificationBell tutorId={tutorId} studentId={studentId} onNavigateToHomework={handleNavigateToHomework} />
              <div 
                onClick={() => setShowStudentDetailsModal(true)}
                className="w-9 h-9 rounded-full bg-sky-100 border border-sky-200 flex items-center justify-center overflow-hidden shadow-sm select-none cursor-pointer"
                title="Click để xem thông tin chi tiết học sinh"
              >
                <DefaultAvatar gender={student.gender} />
              </div>
            </div>
          </div>

          {/* Interactive Search Box (Full width on mobile, max-w-md on desktop) */}
          <div className="relative w-full md:max-w-md md:mx-4">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Tìm kiếm buổi học, chủ đề..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1); // reset to first page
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

          {/* Desktop Navigation Utilities & Profile */}
          <div className="hidden md:flex items-center gap-4 shrink-0">
            <StudentNotificationBell tutorId={tutorId} studentId={studentId} onNavigateToHomework={handleNavigateToHomework} />
            <div 
              onClick={() => setShowStudentDetailsModal(true)}
              className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
              title="Click để xem thông tin chi tiết học sinh"
            >
              <div className="w-9 h-9 rounded-full bg-sky-100 border border-sky-200 flex items-center justify-center overflow-hidden shadow-sm select-none">
                <DefaultAvatar gender={student.gender} />
              </div>
            </div>
          </div>

        </div>
      </header>

      {/* TABS OVERVIEW (Enhanced Premium Look with Slide LayoutId Animation) */}
      <div className="bg-white border-b border-slate-100 shadow-sm sticky top-[61px] z-30 backdrop-blur-xl bg-white/95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex overflow-x-auto hide-scrollbar gap-3 py-2.5">
            {[
              { id: 'history', label: 'Lịch sử học tập', icon: BookOpen },
              { 
                id: 'homework', 
                label: 'Bài tập về nhà', 
                icon: FileText,
                badge: homeworkSessions.filter(c => !c.studentSubmission && !c.studentQuizSubmission).length
              },
              { id: 'payment', label: 'Thanh toán học phí', icon: CreditCard }
            ].map((tab) => {
              const isActive = activePortalTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActivePortalTab(tab.id as any);
                    setCurrentPage(1);
                    if (tab.id === 'payment') {
                      setShowFee(true);
                    }
                  }}
                  className={`relative px-5 py-2.5 rounded-full text-sm font-bold transition-all whitespace-nowrap flex items-center gap-2 outline-none border-none cursor-pointer ${
                    isActive 
                      ? 'text-sky-500' 
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activePortalTabPill"
                      className="absolute inset-0 bg-sky-50 rounded-full border border-sky-100/50 shadow-xs"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-sky-500' : 'text-slate-400'}`} />
                    <span>{tab.label}</span>
                    {!!tab.badge && tab.badge > 0 && (
                      <span className="ml-1.5 px-2 py-0.5 text-[10px] font-black bg-rose-500 text-white rounded-full leading-none flex items-center justify-center animate-pulse">
                        {tab.badge}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. MAIN BODY WRAPPER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6 mt-6">
        {/* TOP LAYOUT GRID: Left (Student Info), Right (3 Stacked Quick cards) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT COLUMN: Student Profile Detail Card */}
          <div className="lg:col-span-8 bg-white rounded-[32px] p-8 md:p-10 shadow-sm border border-slate-100 text-left">
            <h2 className="font-black text-xl uppercase tracking-tight border-b border-slate-100 pb-5 mb-8 flex items-center gap-2">
              <span className="w-2 h-7 bg-gradient-to-b from-sky-500 to-teal-500 rounded-full"></span>
              <span className="bg-gradient-to-r from-sky-500 to-teal-500 bg-clip-text text-transparent">Thông tin học sinh</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
              
              {/* Photo block */}
              <div className="md:col-span-4 flex flex-col items-center text-center">
                <div 
                  className="w-36 h-48 rounded-[24px] bg-gradient-to-b from-sky-50 to-white border-2 border-slate-200 overflow-hidden relative shadow-md flex flex-col items-center justify-center transition-all duration-300"
                >
                  {/* Styled avatar silhouette */}
                  <div className="text-7xl select-none filter drop-shadow-md w-full h-full flex items-center justify-center">
                    <DefaultAvatar gender={student.gender} />
                  </div>
                </div>
                <div className="flex gap-2 mt-4 justify-center items-center">
                  <button
                    type="button"
                    onClick={() => setShowStudentDetailsModal(true)}
                    className="text-sm font-black text-slate-500 hover:text-sky-500 flex items-center gap-1.5 cursor-pointer transition-colors bg-transparent border-none"
                  >
                    <Eye className="w-4 h-4" /> Chi tiết
                  </button>
                </div>
              </div>

              {/* Data table block */}
              <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6 text-sm md:text-base font-medium text-slate-600">
                <div className="space-y-1.5">
                  <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">
                    Họ tên học sinh
                  </p>
                  <p className="text-slate-900 font-extrabold text-lg md:text-xl">{studentFullName}</p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">
                    Nghề nghiệp / Lớp học
                  </p>
                  <p className="text-slate-800 font-bold">{student.occupation || '—'}</p>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">Giới tính</p>
                    <p className="text-slate-800 font-bold">{student.gender === 'Female' ? 'Nữ' : student.gender === 'Male' ? 'Nam' : (student.gender || '—')}</p>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">Năm sinh</p>
                    <p className="text-slate-800 font-bold">{student.birthYear || '—'}</p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">
                    Trình độ hiện tại
                  </p>
                  <p className="text-amber-800 font-extrabold bg-amber-50 px-3 py-1 rounded-lg border border-amber-100/60 inline-block w-fit">
                    {student.currentLevel || '—'}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">
                    Mục tiêu đầu ra
                  </p>
                  <p className="text-teal-700 font-extrabold bg-teal-50 px-3 py-1 rounded-lg border border-teal-100/60 inline-block w-fit">
                    {student.goal || '—'}
                  </p>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">
                    Lịch học cố định
                  </p>
                  <p className="text-slate-800 font-bold flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 w-fit">
                    <Calendar className="w-5 h-5 text-sky-500" />
                    {student.schedule || '—'}
                  </p>
                </div>
              </div>

            </div>
          </div>

          {/* RIGHT COLUMN: 3 Stacked Status Quick Cards */}
          <div className="lg:col-span-4 flex flex-col gap-6 text-left">
            
            {/* Card 1: Reminders */}
            <motion.div 
              whileHover={{ scale: 1.025, y: -4, transition: { type: "spring", stiffness: 300, damping: 15 } }}
              whileTap={{ scale: 0.985 }}
              className="bg-white/95 border border-white/70 shadow-[0_8px_30px_rgb(0,0,0,0.02)] hover:shadow-[0_12px_40px_rgba(139,92,246,0.1)] rounded-[28px] p-6 flex items-center gap-5 relative overflow-hidden group transition-all"
            >
              <div className="absolute top-0 right-0 w-24 h-24 bg-sky-100/40 rounded-full -mr-6 -mt-6 transition-all group-hover:scale-110 pointer-events-none blur-sm"></div>
              <div className="w-14 h-14 bg-gradient-to-br from-sky-400 to-sky-500 rounded-2xl flex items-center justify-center shrink-0 shadow-md text-white group-hover:rotate-6 transition-transform">
                <Bell className="w-6 h-6" />
              </div>
              <div className="relative z-10">
                <p className="text-3xl font-display font-black text-slate-800 leading-none mb-1">
                  {notifications.filter(n => !n.read).length}
                </p>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  NHẮC NHỞ CHƯA XEM
                </p>
              </div>
              {/* Glare overlay */}
              <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 group-hover:translate-x-full duration-1000 -skew-x-12 translate-x-[-150%] transition-all pointer-events-none z-20"></div>
            </motion.div>

            {/* Card 2: Schedule this week */}
            <motion.div 
              whileHover={{ scale: 1.025, y: -4, transition: { type: "spring", stiffness: 300, damping: 15 } }}
              whileTap={{ scale: 0.985 }}
              className="bg-white/95 border border-white/70 shadow-[0_8px_30px_rgb(0,0,0,0.02)] hover:shadow-[0_12px_40px_rgba(99,102,241,0.1)] rounded-[28px] p-6 flex items-center gap-5 relative overflow-hidden group transition-all"
            >
              <div className="absolute top-0 right-0 w-24 h-24 bg-teal-100/40 rounded-full -mr-6 -mt-6 transition-all group-hover:scale-110 pointer-events-none blur-sm"></div>
              <div className="w-14 h-14 bg-gradient-to-br from-teal-400 to-teal-500 rounded-2xl flex items-center justify-center shrink-0 shadow-md text-white group-hover:rotate-6 transition-transform">
                <Calendar className="w-6 h-6" />
              </div>
              <div className="flex-1 relative z-10">
                <p className="text-3xl font-display font-black text-slate-800 leading-none mb-1">
                  {weeklyEventsCount > 0 ? confirmedWeeklyEventsCount : classesThisWeekCount}
                </p>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  LỊCH HỌC TRONG TUẦN
                </p>
                {weeklyEventsCount > 0 && (
                  <p className="text-[10px] text-teal-500 font-extrabold mt-1">
                    Đã xác nhận: {confirmedWeeklyEventsCount}/{weeklyEventsCount} buổi
                  </p>
                )}
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowWeeklyScheduleModal(true);
                }}
                className="w-10 h-10 rounded-full bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer border-none relative z-10 shadow-sm"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              {/* Glare overlay */}
              <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 group-hover:translate-x-full duration-1000 -skew-x-12 translate-x-[-150%] transition-all pointer-events-none z-20"></div>
            </motion.div>

            {/* Card 3: Test schedule */}
            <motion.div 
              whileHover={{ scale: 1.025, y: -4, transition: { type: "spring", stiffness: 300, damping: 15 } }}
              whileTap={{ scale: 0.985 }}
              className="bg-white/95 border border-white/70 shadow-[0_8px_30px_rgb(0,0,0,0.02)] hover:shadow-[0_12px_40px_rgba(245,158,11,0.1)] rounded-[28px] p-6 flex items-center gap-5 relative overflow-hidden group transition-all"
            >
              <div className="absolute top-0 right-0 w-24 h-24 bg-amber-100/40 rounded-full -mr-6 -mt-6 transition-all group-hover:scale-110 pointer-events-none blur-sm"></div>
              <div className="w-14 h-14 bg-gradient-to-br from-amber-400 to-amber-500 rounded-2xl flex items-center justify-center shrink-0 shadow-md text-white group-hover:rotate-6 transition-transform">
                <Award className="w-6 h-6" />
              </div>
              <div className="flex-1 relative z-10">
                <p className="text-3xl font-display font-black text-slate-800 leading-none mb-1">
                  {pendingExamsCount}
                </p>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  BÀI TẬP CHƯA LÀM
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setActivePortalTab('homework');
                  toast.success('Đã chuyển sang tab Bài tập về nhà!');
                }}
                className="w-10 h-10 rounded-full bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer border-none relative z-10 shadow-sm"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              {/* Glare overlay */}
              <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 group-hover:translate-x-full duration-1000 -skew-x-12 translate-x-[-150%] transition-all pointer-events-none z-20"></div>
            </motion.div>

          </div>

        </div>

        {/* DYNAMIC WEEKLY SCHEDULE CARD - DIRECTLY OUTSIDE FOR PREMIUM CONFIRMATION AND UPGRADE */}
        <div className="bg-white rounded-[32px] p-6 md:p-8 shadow-sm border border-slate-100 text-left mt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-teal-50 text-teal-500 rounded-xl flex items-center justify-center border border-teal-100/50">
                <Calendar className="w-5 h-5 text-teal-500" />
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-800 uppercase tracking-tight">Lịch học tuần này (Google Calendar)</h3>
                <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                  Vui lòng xác nhận sự tham gia của bạn cho mỗi buổi học tuần này
                </p>
              </div>
            </div>
            {/* Week range indicator badge */}
            <div className="px-3.5 py-1.5 bg-teal-50 text-teal-600 text-xs font-black rounded-full border border-teal-100/80 w-fit shrink-0">
              Tuần từ {new Date(currentWeekStart).toLocaleDateString('vi-VN')} - {(() => {
                const end = new Date(currentWeekStart);
                end.setDate(end.getDate() + 6);
                return end.toLocaleDateString('vi-VN');
              })()}
            </div>
          </div>

          {/* Schedule content */}
          {(() => {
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
                {weeklyEvents.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {weeklyEvents.map((event) => {
                      const { dayName, dateStr, timeStr } = formatEventDateTime(event.startDateTime);
                      return (
                        <div 
                          key={event.id}
                          className={`p-5 rounded-2xl border transition-all flex flex-col justify-between gap-4 relative group ${
                            event.confirmed 
                              ? 'bg-emerald-50/20 border-emerald-100 hover:shadow-[0_8px_30px_rgba(16,185,129,0.05)]' 
                              : 'bg-slate-50/50 border-slate-200/60 hover:shadow-[0_8px_30px_rgba(99,102,241,0.05)] shadow-xs'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${
                                event.confirmed 
                                  ? 'bg-emerald-100 text-emerald-600 border-emerald-200' 
                                  : 'bg-teal-50 text-teal-500 border-teal-100'
                              }`}>
                                {event.confirmed ? <Check className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-extrabold text-slate-900 text-sm">{dayName}</span>
                                  <span className="text-[11px] text-slate-400 font-bold">{dateStr}</span>
                                </div>
                                <p className="text-xs text-slate-500 font-bold mt-1 leading-snug">{event.summary}</p>
                              </div>
                            </div>

                            <span className="font-mono text-xs font-extrabold text-teal-600 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-100/50 shrink-0">
                              {timeStr}
                            </span>
                          </div>

                          <div className="flex items-center justify-between border-t border-slate-100 pt-3 mt-1">
                            <div>
                              <span className={`inline-flex items-center gap-1.5 text-xs font-black ${
                                event.confirmed ? 'text-emerald-600' : 'text-amber-600 animate-pulse'
                              }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${event.confirmed ? 'bg-emerald-500' : 'bg-amber-400'}`}></span>
                                {event.confirmed ? 'Đã xác nhận học' : 'Chờ bạn xác nhận'}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleToggleConfirmEvent(event.id, !event.confirmed)}
                              className={`px-4 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer border flex items-center gap-1 shrink-0 ${
                                event.confirmed
                                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-500 border-slate-200'
                                  : 'bg-sky-500 hover:bg-sky-600 text-white border-transparent shadow-md hover:shadow-lg'
                              }`}
                            >
                              {event.confirmed ? (
                                <>Hủy xác nhận</>
                              ) : (
                                <><Check className="w-3.5 h-3.5" /> Xác nhận học</>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200/80">
                    <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3 animate-bounce" />
                    <p className="text-sm font-bold text-slate-600">Chưa có lịch học nào được sắp xếp tuần này</p>
                    <p className="text-xs text-slate-400 mt-1.5 max-w-md mx-auto leading-relaxed">
                      Giáo viên chưa đồng bộ lịch học từ Google Calendar của tuần này hoặc chưa ghép lịch cho bạn. Vui lòng liên hệ giáo viên để được hỗ trợ sắp xếp lịch học.
                    </p>
                  </div>
                )}

                {/* Fixed Schedule Reference Fallback */}
                {student?.schedule && (
                  <div className="bg-slate-50/60 border border-slate-100 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs mt-2">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-sky-500 shrink-0 animate-spin" style={{ animationDuration: '4s' }} />
                      <span className="text-slate-500 font-medium">Khung giờ học cố định đăng ký hệ thống: <strong className="text-slate-700">{student.schedule}</strong></span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowStudentDetailsModal(true)}
                      className="text-[11px] font-extrabold text-sky-500 hover:text-sky-600 bg-transparent border-none cursor-pointer flex items-center gap-0.5 outline-none"
                    >
                      Xem chi tiết hồ sơ <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* 3. CENTER BANNER: Thanh toán trực tuyến Option */}
        {activePortalTab !== 'payment' && (
          <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden mt-2 mb-8">
            <div className="py-6 px-8 flex flex-col sm:flex-row items-center justify-between gap-6 text-left">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-sky-100 text-sky-600 rounded-xl flex items-center justify-center shadow-xs shrink-0">
                  <CreditCard className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-extrabold text-lg text-slate-800 uppercase tracking-tight">Thanh toán học phí trực tuyến</h3>
                  <p className="text-slate-500 text-sm md:text-base mt-0.5">Xem thông báo đóng học phí và lấy mã chuyển khoản QR VietQR tự động nhanh nhất</p>
                </div>
              </div>
              
              <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                <button 
                  type="button"
                  onClick={() => setShowFee(!showFee)}
                  className="px-5 py-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-sm md:text-base font-bold rounded-xl border border-emerald-200 whitespace-nowrap cursor-pointer transition-colors shadow-sm flex items-center gap-2"
                >
                  {unpaidClassesCount > 0 ? (
                    <>
                      Học phí chưa nộp: <span className="font-extrabold">{showFee ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(unpaidTotal) : '****** ₫'}</span>
                      {showFee ? <EyeOff className="w-5 h-5 opacity-70 ml-1" /> : <Eye className="w-5 h-5 opacity-70 ml-1" />}
                    </>
                  ) : 'Đã đóng đủ học phí'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActivePortalTab('payment');
                  }}
                  className="px-6 py-3 bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm md:text-base uppercase tracking-wider rounded-xl transition-all cursor-pointer border-none shadow-md hover:shadow-lg flex items-center gap-2 shrink-0 whitespace-nowrap"
                >
                  Thanh toán ngay ➜
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab Content Area */}

        {/* History Tab (Study History Timeline) */}
        {activePortalTab === 'history' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6 text-left"
          >
            {/* Search and Filters for History */}
            <div className="bg-white rounded-[32px] p-5 border border-slate-100 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="w-10 h-10 bg-sky-50 text-sky-500 rounded-2xl flex items-center justify-center border border-sky-100">
                  <Search className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-800 text-sm uppercase tracking-tight">Tìm kiếm buổi học</h4>
                  <p className="text-[10px] text-slate-400 font-bold">Tra cứu nhanh nội dung và ngày học</p>
                </div>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Nhập tên chủ đề hoặc ngày..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all shadow-xs"
                />
              </div>
            </div>

            {filteredClasses.length === 0 ? (
              <div className="bg-white rounded-[32px] p-16 text-center border border-sky-50 shadow-lg shadow-sky-800/5">
                <BookOpen className="w-16 h-16 text-slate-200 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-slate-700 mb-1">Không tìm thấy buổi học nào</h3>
                <p className="text-sm font-medium text-slate-400 max-w-sm mx-auto">
                  Bạn có thể thay đổi từ khoá tìm kiếm để tra cứu lại lịch sử học tập nhé.
                </p>
              </div>
            ) : (
              <div className="relative border-l-2 border-dashed border-sky-200 pl-6 ml-4 sm:ml-6 space-y-8 py-2">
                {paginatedClasses.map((cls, idx) => {
                  const classIndex = sortedClasses.length - sortedClasses.findIndex(c => c.id === cls.id);
                  const isExam = cls.type === 'exam_solve';
                  const classPrice = isExam 
                    ? (Number(cls.examPrice) || 0) 
                    : ((cls.duration !== undefined ? Number(cls.duration) : 1) * (student.fee || 0));

                  const weekdayName = (() => {
                    const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
                    const d = new Date(cls.date);
                    return isNaN(d.getTime()) ? 'Lịch học' : days[d.getDay()];
                  })();
                  
                  const displayDate = (() => {
                    const d = new Date(cls.date);
                    return isNaN(d.getTime()) ? cls.date : d.toLocaleDateString('vi-VN');
                  })();

                  return (
                    <motion.div
                      key={cls.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="relative"
                    >
                      {/* Timeline Dot Indicator */}
                      <span className="absolute -left-[35px] top-1 w-6 h-6 rounded-full bg-sky-500 text-white border-4 border-white flex items-center justify-center text-[10px] font-black shadow-md shadow-sky-500/20">
                        {classIndex}
                      </span>

                      {/* Card Content */}
                      <div className="bg-white rounded-[32px] p-5 md:p-6 border border-slate-100 shadow-xs hover:shadow-md transition-all">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-50">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] font-extrabold text-sky-500 bg-sky-50 border border-sky-100/50 px-2.5 py-1 rounded-full uppercase tracking-wider">
                              {weekdayName} • {displayDate}
                            </span>
                            {isExam && (
                              <span className="text-[9px] font-black text-amber-700 bg-amber-50 border border-amber-100 px-2 py-0.5 rounded uppercase tracking-wider leading-none">
                                Giải đề thi
                              </span>
                            )}
                            {cls.isSupplementary && (
                              <span className="text-[9px] font-black text-sky-700 bg-sky-50 border border-sky-100 px-2 py-0.5 rounded uppercase tracking-wider leading-none">
                                Bổ trợ miễn phí
                              </span>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-2 shrink-0 self-start md:self-auto">
                            {cls.isPaid ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-black bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100/60">
                                <Check className="w-3.5 h-3.5" /> Đã đóng phí
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-black bg-rose-50 text-rose-600 rounded-lg border border-rose-100/60">
                                <Clock className="w-3.5 h-3.5" /> Chưa đóng phí
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="py-4 text-left">
                          <h4 className="text-base font-extrabold text-slate-800 leading-snug group-hover:text-sky-500 transition-colors">
                            {cls.topic}
                          </h4>
                          {cls.duration !== undefined && (
                            <p className="text-xs text-slate-400 font-semibold mt-1">
                              Thời lượng học: <strong className="text-slate-600 font-bold">{cls.duration} buổi</strong>
                              {!cls.isSupplementary && (
                                <span className="ml-3">
                                  Học phí: <strong className="text-slate-700 font-bold">{showFee ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(classPrice) : '****** ₫'}</strong>
                                </span>
                              )}
                            </p>
                          )}
                        </div>

                        {/* Homework & Quiz actions on the timeline card */}
                        {(cls.homeworkFile || (cls.homeworkQuiz && cls.homeworkQuiz.length > 0)) && (
                          <div className="mt-2 pt-4 border-t border-slate-50 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-500 flex items-center justify-center shadow-xs shrink-0">
                                <FileText className="w-4 h-4" />
                              </div>
                              <div className="text-left">
                                <p className="text-xs font-extrabold text-slate-700">Bài tập về nhà đính kèm</p>
                                <p className="text-[10px] font-bold text-slate-400">
                                  {cls.homeworkFile ? `Tệp đề bài: ${cls.homeworkFile.name}` : `Hệ thống trắc nghiệm: ${cls.homeworkQuiz?.length} câu`}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              {cls.homeworkFile && (
                                <button
                                  type="button"
                                  disabled={downloadingFileId !== null}
                                  onClick={() => handleDownloadHomework(cls)}
                                  className="px-3 py-1.5 bg-sky-500 hover:bg-sky-600 disabled:bg-sky-300 text-white text-[10px] font-extrabold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer border-none transition-colors"
                                >
                                  {downloadingFileId === cls.id ? (
                                    <div className="animate-spin rounded-full h-3 w-3 border-2 border-white/80 border-b-transparent"></div>
                                  ) : (
                                    <Paperclip className="w-3 h-3" />
                                  )}
                                  Tải đề bài
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setActivePortalTab('homework');
                                  setSelectedHomeworkId(cls.id);
                                }}
                                className="px-3 py-1.5 bg-white hover:bg-sky-50 text-sky-500 border border-sky-200 text-[10px] font-extrabold rounded-lg shadow-xs flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                Làm bài / Xem feedback
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* Homework Tab */}
        {activePortalTab === 'homework' && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {homeworkSessions.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-sky-50 shadow-lg shadow-sky-800/5">
                <FileText className="w-16 h-16 text-slate-200 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-slate-700 mb-1">Chưa có bài tập nào</h3>
                <p className="text-sm font-medium text-slate-400 max-w-sm mx-auto">
                  Tuyệt vời! Hiện tại bạn không có bài tập về nhà nào cần hoàn thành.
                </p>
              </div>
            ) : (
              paginatedHomework.map(cls => {
                const isSelectedForSubmit = selectedHomeworkId === cls.id;
                const status = getHomeworkStatusText(cls);
                const hasQuiz = !!cls.homeworkQuiz && cls.homeworkQuiz.length > 0;
                const hasFile = !!cls.homeworkFile;
                const hasFeedback = !!cls.teacherFeedback;
                const isExpanded = expandedHomeworkIds[cls.id] !== undefined
                  ? expandedHomeworkIds[cls.id]
                  : !hasFeedback;
                
                return (
                  <div key={cls.id} id={`homework-card-${cls.id}`} className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                    {/* Header of homework card */}
                    <div 
                      onClick={() => {
                        setExpandedHomeworkIds(prev => ({
                          ...prev,
                          [cls.id]: !isExpanded
                        }));
                      }}
                      className="p-8 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-6 cursor-pointer hover:bg-slate-50/40 transition-colors select-none group"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider ${status.color}`}>
                            {status.text}
                          </span>
                          {hasFeedback && (
                            <span className="px-2 py-1 bg-amber-50 text-amber-700 text-[10px] font-black rounded border border-amber-100 flex items-center gap-1">
                              {isExpanded ? 'Đang mở rộng' : 'Đã chấm • Click để xem chi tiết ⬇'}
                            </span>
                          )}
                        </div>
                        <h4 className="font-extrabold text-xl text-slate-800 mt-3 flex items-center gap-2 flex-wrap">
                          {cls.type === 'exam_solve' && <span className="text-[10px] bg-sky-100 text-sky-600 px-2 py-0.5 rounded uppercase tracking-widest font-black shrink-0">Exam Solve</span>}
                          {hasQuiz && hasFile ? '📝📎' : hasQuiz ? '📝' : '📎'} {cls.topic}
                        </h4>
                        <p className="text-sm font-bold text-slate-400 flex items-center gap-1.5 mt-2">
                          <Calendar className="w-4 h-4" />
                          Học ngày: {new Date(cls.date).toLocaleDateString('vi-VN')} {cls.time ? `• ${cls.time}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        {cls.homeworkFile && (
                          <button
                            type="button"
                            disabled={downloadingFileId !== null}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDownloadHomework(cls);
                            }}
                            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border relative overflow-hidden ${
                              downloadingFileId === cls.id 
                                ? 'text-sky-700 bg-sky-100 border-sky-200 pointer-events-none' 
                                : 'text-sky-600 bg-sky-50 hover:bg-sky-100/65 border-sky-100'
                            }`}
                          >
                            {downloadingFileId === cls.id && (
                              <div className="absolute inset-y-0 left-0 bg-sky-200/50 transition-all duration-200" style={{ width: `${downloadProgress}%` }} />
                            )}
                            <span className="relative flex items-center gap-1.5">
                              {downloadingFileId === cls.id ? (
                                <>
                                  <span className="w-3.5 h-3.5 border-2 border-sky-700 border-t-transparent rounded-full animate-spin shrink-0" />
                                  Đang tải ({downloadProgress}%)
                                </>
                              ) : (
                                <>
                                  <Download className="w-3.5 h-3.5" />
                                  Tải đề bài
                                </>
                              )}
                            </span>
                          </button>
                        )}

                        {hasQuiz && (!cls.studentQuizSubmission || cls.studentQuizSubmission.isDraft) && (!isSelectedForSubmit || activeHomeworkFormType !== 'quiz') && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectHomeworkForSubmission(cls, 'quiz');
                            }}
                            className="px-5 py-2.5 text-sm font-bold text-white bg-teal-500 hover:bg-teal-600 rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-sm"
                          >
                            <Send className="w-4 h-4" />
                            {cls.studentQuizSubmission?.isDraft ? 'Tiếp tục làm bài' : 'Làm bài Online'}
                          </button>
                        )}

                        {hasFile && (!cls.studentSubmission || cls.studentSubmission.isDraft) && (!isSelectedForSubmit || activeHomeworkFormType !== 'file') && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectHomeworkForSubmission(cls, 'file');
                            }}
                            className="px-5 py-2.5 text-sm font-bold text-white bg-sky-500 hover:bg-sky-600 rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-sm"
                          >
                            <Send className="w-4 h-4" />
                            {cls.studentSubmission?.isDraft ? 'Tiếp tục làm/nộp bài' : 'Nộp bài tự luận/file'}
                          </button>
                        )}

                        <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 text-slate-400 group-hover:text-slate-600 transition-colors shrink-0">
                          <ChevronDown className={`w-5 h-5 transform transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                        </div>
                      </div>
                    </div>

                    {/* Content / Submission Detail / Feedback */}
                    <div className={`p-8 bg-slate-50/20 space-y-6 ${isExpanded ? 'block' : 'hidden'}`}>
                      {/* Teacher Feedback if graded */}
                      {cls.teacherFeedback && (
                        <div className="bg-emerald-50/40 border border-emerald-100/50 rounded-2xl p-6 space-y-4">
                          <div className="flex items-center justify-between">
                            <h5 className="text-sm font-black text-emerald-800 uppercase tracking-wider flex items-center gap-2">
                              <Star className="w-5 h-5 text-emerald-600 fill-emerald-500" />
                              Đánh giá của giáo viên
                            </h5>
                            {cls.teacherFeedback.grade && (
                              <span className="px-4 py-1.5 bg-white border border-emerald-200 text-base font-black rounded-xl text-emerald-800">
                                Điểm: {cls.teacherFeedback.grade}
                              </span>
                            )}
                          </div>
                          
                          {cls.teacherFeedback.comment && (
                            <p className="text-base font-medium text-slate-700 whitespace-pre-wrap pl-2 leading-relaxed">
                              "{cls.teacherFeedback.comment}"
                            </p>
                          )}
                          
                          <div className="text-xs font-bold text-emerald-600/80 pl-2">
                            Nhận xét lúc {new Date(cls.teacherFeedback.feedbackAt || '').toLocaleString('vi-VN')}
                          </div>
                        </div>
                      )}

                      {/* Your Submitted answers for standard homework */}
                      {cls.studentSubmission && !cls.studentSubmission.isDraft && !isSelectedForSubmit && (
                        <div className="border border-slate-100 rounded-2xl bg-white/80 backdrop-blur-xl p-4 space-y-3 shadow-sm">
                          <h5 className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <Check className="w-4 h-4 text-sky-500" />
                            Bài làm của bạn đã nộp
                          </h5>

                          {cls.studentSubmission.text && (
                            <div className="text-sm font-medium text-slate-700 whitespace-pre-wrap bg-slate-50 p-3.5 rounded-xl border border-slate-100 leading-relaxed">
                              {cls.studentSubmission.text}
                            </div>
                          )}

                          {cls.studentSubmission.file && (
                            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <FileText className="w-4 h-4 text-sky-500" />
                                <span className="text-xs font-bold text-slate-700 truncate max-w-[150px] sm:max-w-md">
                                  {cls.studentSubmission.file.name}
                                </span>
                              </div>
                              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                                {(cls.studentSubmission.file.size / 1024).toFixed(1)} KB
                              </span>
                            </div>
                          )}

                          {cls.studentSubmission.audio && (
                            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1.5">
                              <div className="flex items-center gap-2">
                                <Mic className="w-4 h-4 text-sky-500" />
                                <span className="text-xs font-bold text-slate-700">File ghi âm lời giải đính kèm</span>
                              </div>
                              <audio src={cls.studentSubmission.audio.data} controls className="w-full h-8" />
                            </div>
                          )}

                          <div className="text-[10px] font-bold text-slate-400">
                            Nộp lúc {new Date(cls.studentSubmission.submittedAt || '').toLocaleString('vi-VN')}
                          </div>
                        </div>
                      )}

                      {/* Your draft answers for standard homework */}
                      {cls.studentSubmission && cls.studentSubmission.isDraft && !isSelectedForSubmit && (
                        <div className="border border-amber-200 rounded-2xl bg-amber-50/25 p-4 space-y-3 shadow-xs">
                          <h5 className="text-xs font-black text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                            <Clock className="w-4 h-4 text-amber-600" />
                            Bản nháp câu trả lời đã lưu tạm
                          </h5>

                          {cls.studentSubmission.text && (
                            <div className="text-sm font-medium text-slate-700 whitespace-pre-wrap bg-white/80 p-3.5 rounded-xl border border-amber-100 leading-relaxed">
                              {cls.studentSubmission.text}
                            </div>
                          )}

                          {cls.studentSubmission.file && (
                            <div className="bg-white/80 p-3 rounded-xl border border-amber-100 flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <FileText className="w-4 h-4 text-amber-600" />
                                <span className="text-xs font-bold text-slate-700 truncate max-w-[150px] sm:max-w-md">
                                  {cls.studentSubmission.file.name}
                                </span>
                              </div>
                              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                                {(cls.studentSubmission.file.size / 1024).toFixed(1)} KB
                              </span>
                            </div>
                          )}

                          {cls.studentSubmission.audio && (
                            <div className="bg-white/80 p-3 rounded-xl border border-amber-100 space-y-1.5">
                              <div className="flex items-center gap-2">
                                <Mic className="w-4 h-4 text-amber-600" />
                                <span className="text-xs font-bold text-slate-700">File ghi âm lời giải đính kèm (Nháp)</span>
                              </div>
                              <audio src={cls.studentSubmission.audio.data} controls className="w-full h-8" />
                            </div>
                          )}

                          <div className="flex justify-between items-center">
                            <div className="text-[10px] font-bold text-amber-600">
                              Lưu tạm lúc {new Date(cls.studentSubmission.submittedAt || '').toLocaleString('vi-VN')}
                            </div>
                            <Button
                              onClick={() => handleSelectHomeworkForSubmission(cls, 'file')}
                              className="px-3 py-1 bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] rounded-lg cursor-pointer"
                            >
                              Tiếp tục chỉnh sửa & Nộp bài
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Display Completed Quiz & Score Details */}
                      {hasQuiz && cls.studentQuizSubmission && !cls.studentQuizSubmission.isDraft && (
                        <div className="border border-slate-100 rounded-2xl bg-white/80 backdrop-blur-xl p-5 space-y-4 shadow-sm">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h5 className="text-xs font-black text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                              <Check className="w-4 h-4 text-emerald-600" />
                              Kết quả bài làm trắc nghiệm ({cls.studentQuizSubmission.score})
                            </h5>
                            <span className="text-[10px] font-bold text-slate-400">
                              Nộp lúc {new Date(cls.studentQuizSubmission.submittedAt || '').toLocaleString('vi-VN')}
                            </span>
                          </div>

                          <div className="space-y-4">
                            {cls.homeworkQuiz!.map((q, qIndex) => {
                              const rawType = q.type || 'multiple-choice';
                              const qType = ['multiple-choice', 'fill-blank', 'cloze', 'essay', 'audio'].includes(rawType) ? rawType : 'multiple-choice';
                              const studentAnswer = cls.studentQuizSubmission?.answers?.[q.id];
                              
                              if (qType === 'multiple-choice') {
                                const isCorrect = studentAnswer === q.correctOptionIndex;
                                return (
                                  <div key={q.id} className={`p-4 rounded-xl border ${isCorrect ? 'bg-emerald-50/10 border-emerald-100' : 'bg-rose-50/10 border-rose-100'}`}>
                                    <p className="text-sm font-bold text-slate-800 flex gap-1.5">
                                      <span className="text-slate-400 font-extrabold">Câu {qIndex + 1}:</span>
                                      <span>{q.questionText}</span>
                                    </p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                                      {(q.options || []).map((opt, oIndex) => {
                                        const label = String.fromCharCode(65 + oIndex);
                                        const isSelected = studentAnswer === oIndex;
                                        const isCorrectOpt = q.correctOptionIndex === oIndex;
                                        
                                        let optStyle = 'border-slate-100 bg-slate-50/50 text-slate-700';
                                        if (isSelected) {
                                          optStyle = isCorrect ? 'border-emerald-500 bg-emerald-500/10 text-emerald-950 font-semibold' : 'border-rose-500 bg-rose-500/10 text-rose-950 font-semibold';
                                        } else if (isCorrectOpt) {
                                          optStyle = 'border-emerald-400 bg-emerald-50/30 text-emerald-800 font-semibold';
                                        }

                                        return (
                                          <div key={oIndex} className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-2 ${optStyle}`}>
                                            <span className={`w-5 h-5 flex items-center justify-center text-[10px] font-black rounded-md shrink-0 ${
                                              isSelected
                                                ? (isCorrect ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white')
                                                : (isCorrectOpt ? 'bg-emerald-500/80 text-white' : 'bg-slate-200 text-slate-600')
                                            }`}>
                                              {label}
                                            </span>
                                            <span className="truncate">{opt}</span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                );
                              } else if (qType === 'fill-blank') {
                                const isCorrect = String(studentAnswer || '').trim().toLowerCase() === String(q.correctText || '').trim().toLowerCase();
                                return (
                                  <div key={q.id} className={`p-4 rounded-xl border ${isCorrect ? 'bg-emerald-50/10 border-emerald-100' : 'bg-rose-50/10 border-rose-100'}`}>
                                    <p className="text-sm font-bold text-slate-800 flex gap-1.5 mb-2">
                                      <span className="text-slate-400 font-extrabold">Câu {qIndex + 1}:</span>
                                      <span>{q.questionText}</span>
                                    </p>
                                    <div className="space-y-1.5 text-xs font-semibold">
                                      <div className={`p-2 rounded-lg border ${isCorrect ? 'bg-emerald-500/5 border-emerald-100 text-emerald-900' : 'bg-rose-500/5 border-rose-100 text-rose-900'}`}>
                                        Câu trả lời của bạn: <span className="font-bold">"{studentAnswer || ''}"</span> {isCorrect ? '✓' : '✗'}
                                      </div>
                                      {!isCorrect && (
                                        <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-800">
                                          Đáp án chính xác: <span className="font-bold">"{q.correctText || ''}"</span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              } else if (qType === 'cloze') {
                                let answersObj: { [key: string]: string } = {};
                                try {
                                  answersObj = JSON.parse(String(studentAnswer || '{}'));
                                } catch (e) {}

                                const text = q.questionText || '';
                                const parts = text.split(/(\[\d+\])/g);
                                const correctAnswers = q.clozeAnswers || [];

                                return (
                                  <div key={q.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50/10 space-y-3">
                                    <p className="text-sm font-bold text-slate-800 flex gap-1.5 mb-2">
                                      <span className="text-slate-400 font-extrabold">Câu {qIndex + 1} (Điền khuyết):</span>
                                    </p>
                                    
                                    <div className="text-sm font-semibold text-slate-700 leading-loose whitespace-pre-wrap bg-white border border-slate-100 p-4 rounded-xl shadow-sm">
                                      {parts.map((part, partIdx) => {
                                        const match = part.match(/^\[(\d+)\]$/);
                                        if (match) {
                                          const blankNum = parseInt(match[1]);
                                          const blankIdx = blankNum - 1;
                                          const studentWord = answersObj[blankIdx] || '';
                                          const correctWord = correctAnswers[blankIdx] || '';
                                          const isCorrect = studentWord.trim().toLowerCase() === correctWord.trim().toLowerCase();

                                          return (
                                            <span key={partIdx} className={`inline-block mx-1.5 my-1 px-2.5 py-1 rounded-lg text-xs font-black border transition-all align-middle shadow-sm ${
                                              isCorrect
                                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                                : 'bg-rose-50 text-rose-800 border-rose-200'
                                            }`}>
                                              <span className="text-[10px] text-slate-400 mr-1">[{blankNum}]</span>
                                              {studentWord || '...'} 
                                              {isCorrect ? (
                                                <span className="ml-1 text-emerald-600 font-extrabold">✓</span>
                                              ) : (
                                                <span className="ml-1 text-rose-600 font-extrabold">✗ (Đúng: {correctWord})</span>
                                              )}
                                            </span>
                                          );
                                        }
                                        return <span key={partIdx}>{part}</span>;
                                      })}
                                    </div>
                                  </div>
                                );
                              } else if (qType === 'audio') {
                                const gradeInfo = cls.studentQuizSubmission?.essayGrades?.[q.id];
                                const hasStatus = gradeInfo !== undefined;
                                const isCorrect = gradeInfo?.isCorrect;
                                const isCorrectPlus = gradeInfo?.isCorrectPlus;
                                const essayComment = gradeInfo?.comment || '';

                                return (
                                  <div key={q.id} className={`p-4 rounded-xl border transition-all duration-300 ${
                                    hasStatus 
                                      ? (isCorrect 
                                          ? (isCorrectPlus ? 'bg-amber-50/10 border-amber-200' : 'bg-emerald-50/10 border-emerald-100')
                                          : 'bg-rose-50/10 border-rose-100')
                                      : 'bg-sky-50/5 border-sky-100'
                                  } space-y-2`}>
                                    <div className="flex items-center justify-between gap-2">
                                      <p className="text-sm font-bold text-slate-800 flex gap-1.5">
                                        <span className="text-slate-400 font-extrabold">Câu {qIndex + 1} (Ghi âm nói):</span>
                                        <span>{q.questionText}</span>
                                      </p>
                                      {hasStatus ? (
                                        isCorrect ? (
                                          isCorrectPlus ? (
                                            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-700 text-[9px] font-black uppercase tracking-wider">
                                              Đúng + ⚠
                                            </span>
                                          ) : (
                                            <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase tracking-wider">
                                              Đúng ✓
                                            </span>
                                          )
                                        ) : (
                                          <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[9px] font-black uppercase tracking-wider">
                                            Sai ✗
                                          </span>
                                        )
                                      ) : (
                                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[9px] font-bold uppercase tracking-wider">
                                          Chờ chấm
                                        </span>
                                      )}
                                    </div>
                                    <div className="p-3 bg-white rounded-lg border border-slate-100 text-xs font-medium text-slate-700 flex flex-col gap-2">
                                      {studentAnswer ? (
                                        <audio src={String(studentAnswer)} controls className="w-full h-8" />
                                      ) : (
                                        <span className="text-slate-400 italic">Chưa ghi âm câu trả lời</span>
                                      )}
                                    </div>
                                    
                                    {hasStatus ? (
                                      <div className={`mt-2 p-2.5 rounded-lg text-xs leading-relaxed ${
                                        isCorrect 
                                          ? (isCorrectPlus ? 'bg-amber-50 text-amber-800 border border-amber-100' : 'bg-emerald-50 text-emerald-800 border border-emerald-100')
                                          : 'bg-rose-50 text-rose-800 border border-rose-100'
                                      }`}>
                                        <span className="font-bold block mb-0.5">Nhận xét của giáo viên:</span>
                                        <span className="italic">{essayComment || (isCorrect ? (isCorrectPlus ? 'Câu trả lời đúng, có một vài lưu ý nhỏ cần khắc phục.' : 'Tuyệt vời! Câu trả lời hoàn toàn chính xác.') : 'Chưa chính xác. Cần chú ý sửa lại bài.')}</span>
                                      </div>
                                    ) : (
                                      <div className="mt-2 text-[10px] font-bold text-sky-500 flex items-center gap-1 bg-sky-50 px-2 py-1 rounded-md w-fit">
                                        <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse"></span>
                                        Đang chờ giáo viên chấm điểm trực tiếp và nhận xét
                                      </div>
                                    )}
                                  </div>
                                );
                              } else {
                                // Essay
                                const gradeInfo = cls.studentQuizSubmission?.essayGrades?.[q.id];
                                const hasStatus = gradeInfo !== undefined;
                                const isCorrect = gradeInfo?.isCorrect;
                                const isCorrectPlus = gradeInfo?.isCorrectPlus;
                                const essayComment = gradeInfo?.comment || '';

                                return (
                                  <div key={q.id} className={`p-4 rounded-xl border transition-all duration-300 ${
                                    hasStatus 
                                      ? (isCorrect 
                                          ? (isCorrectPlus ? 'bg-amber-50/10 border-amber-200' : 'bg-emerald-50/10 border-emerald-100')
                                          : 'bg-rose-50/10 border-rose-100')
                                      : 'bg-sky-50/5 border-sky-100'
                                  } space-y-2`}>
                                    <div className="flex items-center justify-between gap-2">
                                      <p className="text-sm font-bold text-slate-800 flex gap-1.5">
                                        <span className="text-slate-400 font-extrabold">Câu {qIndex + 1} (Tự luận):</span>
                                        <span>{q.questionText}</span>
                                      </p>
                                      {hasStatus ? (
                                        isCorrect ? (
                                          isCorrectPlus ? (
                                            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-700 text-[9px] font-black uppercase tracking-wider">
                                              Đúng + ⚠
                                            </span>
                                          ) : (
                                            <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase tracking-wider">
                                              Đúng ✓
                                            </span>
                                          )
                                        ) : (
                                          <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[9px] font-black uppercase tracking-wider">
                                            Sai ✗
                                          </span>
                                        )
                                      ) : (
                                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[9px] font-bold uppercase tracking-wider">
                                          Chờ chấm
                                        </span>
                                      )}
                                    </div>
                                    <div className="p-3 bg-white rounded-lg border border-slate-100 text-xs font-medium text-slate-700 whitespace-pre-wrap leading-relaxed">
                                      {String(studentAnswer || 'Chưa có câu trả lời')}
                                    </div>
                                    
                                    {hasStatus ? (
                                      <div className={`mt-2 p-2.5 rounded-lg text-xs leading-relaxed ${
                                        isCorrect 
                                          ? (isCorrectPlus ? 'bg-amber-50 text-amber-800 border border-amber-100' : 'bg-emerald-50 text-emerald-800 border border-emerald-100')
                                          : 'bg-rose-50 text-rose-800 border border-rose-100'
                                      }`}>
                                        <span className="font-bold block mb-0.5">Nhận xét của giáo viên:</span>
                                        <span className="italic">{essayComment || (isCorrect ? (isCorrectPlus ? 'Câu trả lời đúng, có một vài lưu ý nhỏ cần khắc phục.' : 'Tuyệt vời! Câu trả lời hoàn toàn chính xác.') : 'Chưa chính xác. Cần chú ý sửa lại bài.')}</span>
                                      </div>
                                    ) : (
                                      <div className="mt-2 text-[10px] font-bold text-sky-500 flex items-center gap-1 bg-sky-50 px-2 py-1 rounded-md w-fit">
                                        <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse"></span>
                                        Đang chờ giáo viên chấm điểm trực tiếp và nhận xét
                                      </div>
                                    )}
                                  </div>
                                );
                              }
                            })}
                          </div>
                        </div>
                      )}

                      {/* Display Quiz Draft & Continue Controls */}
                      {hasQuiz && cls.studentQuizSubmission && cls.studentQuizSubmission.isDraft && !isSelectedForSubmit && (
                        <div className="border border-amber-200 rounded-2xl bg-amber-50/25 p-5 space-y-4 shadow-xs">
                          <div className="flex items-center justify-between border-b border-amber-100 pb-3">
                            <h5 className="text-xs font-black text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                              <Clock className="w-4 h-4 text-amber-600" />
                              Bản nháp trắc nghiệm đã lưu tạm
                            </h5>
                            <span className="text-[10px] font-bold text-amber-500">
                              Lưu nháp lúc {new Date(cls.studentQuizSubmission.submittedAt || '').toLocaleString('vi-VN')}
                            </span>
                          </div>

                          <div className="text-xs font-bold text-amber-700/80 leading-relaxed">
                            Bạn đã chọn đáp án tạm thời cho một số câu hỏi trong bài trắc nghiệm này. Bài làm của bạn chưa được gửi chính thức đến giáo viên.
                          </div>

                          <div className="flex justify-end pt-2">
                            <button
                              type="button"
                              onClick={() => handleSelectHomeworkForSubmission(cls, 'quiz')}
                              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                            >
                              <Send className="w-3.5 h-3.5" />
                              Tiếp tục làm & Nộp bài
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Interactive submission form */}
                      {isSelectedForSubmit && (
                        <motion.div 
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="bg-white/80 backdrop-blur-xl border border-sky-100 rounded-2xl p-5 space-y-4 shadow-sm"
                        >
                          <div className="flex items-center justify-between">
                            <h5 className="text-sm font-black text-slate-800 flex items-center gap-1.5">
                              <Send className="w-4 h-4 text-sky-500" />
                              {activeHomeworkFormType === 'quiz' ? 'Làm bài thi Trắc nghiệm' : 'Trình bày bài làm của bạn'}
                            </h5>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedHomeworkId(null);
                                setActiveHomeworkFormType(null);
                              }}
                              className="w-7 h-7 bg-slate-50 border border-slate-100 text-slate-400 hover:text-slate-600 rounded-lg flex items-center justify-center transition-all cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          {activeHomeworkFormType === 'quiz' ? (
                            /* Multiple-choice quiz answering form */
                            <div className="space-y-4">
                              {cls.homeworkQuiz!.map((q, qIndex) => {
                                const rawType = q.type || 'multiple-choice';
                                const currentType = ['multiple-choice', 'fill-blank', 'cloze', 'essay', 'audio'].includes(rawType) ? rawType : 'multiple-choice';
                                const selectedOpt = quizAnswers[q.id];
                                const currentTextValue = quizAnswers[q.id] || '';
                                return (
                                  <div key={q.id} className="border border-slate-100 bg-slate-50/20 p-4 rounded-xl space-y-3">
                                    <p className="text-sm font-bold text-slate-800 flex gap-1.5">
                                      <span className="text-sky-500 font-extrabold">Câu {qIndex + 1}:</span>
                                      <span>{q.questionText}</span>
                                    </p>

                                    {currentType === 'multiple-choice' && (
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        {(q.options || ['', '', '', '']).map((opt, oIndex) => {
                                          const label = String.fromCharCode(65 + oIndex);
                                          const isActive = selectedOpt === oIndex;
                                          return (
                                            <button
                                              key={oIndex}
                                              type="button"
                                              onClick={() => {
                                                setQuizAnswers(prev => ({ ...prev, [q.id]: oIndex }));
                                              }}
                                              className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-2 transition-all cursor-pointer text-left ${
                                                isActive
                                                  ? 'border-sky-500 bg-sky-50 text-sky-950 font-bold shadow-sm'
                                                  : 'border-slate-100 bg-white text-slate-700 hover:border-slate-200 hover:bg-slate-50/50'
                                              }`}
                                            >
                                              <span className={`w-5 h-5 flex items-center justify-center text-[10px] font-black rounded-md shrink-0 ${
                                                isActive ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-500'
                                              }`}>
                                                {label}
                                              </span>
                                              <span className="truncate">{opt}</span>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    )}

                                    {currentType === 'fill-blank' && (
                                      <div className="space-y-1">
                                        <input
                                          type="text"
                                          placeholder="Nhập câu trả lời của bạn..."
                                          value={String(currentTextValue)}
                                          onChange={(e) => {
                                            const text = e.target.value;
                                            setQuizAnswers(prev => ({ ...prev, [q.id]: text }));
                                          }}
                                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-400 transition-all bg-white font-medium"
                                        />
                                      </div>
                                    )}

                                    {currentType === 'cloze' && (
                                      <div className="space-y-3">
                                        {/* Cloze Text Parser */}
                                        <div className="text-sm font-semibold text-slate-700 leading-loose whitespace-pre-wrap bg-slate-50 border border-slate-100 p-4 rounded-xl">
                                          {(() => {
                                            const text = q.questionText || '';
                                            const parts = text.split(/(\[\d+\])/g);
                                            let answersObj: { [key: string]: string } = {};
                                            try {
                                              answersObj = JSON.parse(String(currentTextValue || '{}'));
                                            } catch (e) {}

                                            return parts.map((part, partIdx) => {
                                              const match = part.match(/^\[(\d+)\]$/);
                                              if (match) {
                                                const blankNum = parseInt(match[1]);
                                                const blankIdx = blankNum - 1;
                                                const selectedWord = answersObj[blankIdx] || '';
                                                
                                                return (
                                                  <span key={partIdx} className="inline-block mx-1.5 my-1 align-middle">
                                                    <select
                                                      value={selectedWord}
                                                      onChange={(e) => {
                                                        const word = e.target.value;
                                                        const newObj = { ...answersObj, [blankIdx]: word };
                                                        setQuizAnswers(prev => ({ ...prev, [q.id]: JSON.stringify(newObj) }));
                                                      }}
                                                      className={`h-8 px-2 rounded-lg border text-xs font-black focus:outline-none transition-all cursor-pointer ${
                                                        selectedWord
                                                          ? 'border-sky-300 bg-sky-50 text-sky-950 font-extrabold'
                                                          : 'border-slate-300 bg-white text-slate-400 font-bold'
                                                      }`}
                                                    >
                                                      <option value="">Chọn từ [{blankNum}]...</option>
                                                      {(q.options || []).map((word, wIdx) => (
                                                        <option key={wIdx} value={word}>
                                                          {word}
                                                        </option>
                                                      ))}
                                                    </select>
                                                  </span>
                                                );
                                              }
                                              return <span key={partIdx}>{part}</span>;
                                            });
                                          })()}
                                        </div>

                                        {/* Word Bank Display */}
                                        <div className="space-y-1.5 mt-2">
                                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Hộp từ vựng gợi ý (Word Bank)</div>
                                          <div className="flex flex-wrap gap-1.5 p-3 bg-white border border-slate-100 rounded-xl shadow-sm">
                                            {(q.options || []).length === 0 ? (
                                              <span className="text-xs text-slate-400 font-semibold italic">Không có từ gợi ý trong hộp</span>
                                            ) : (
                                              (q.options || []).map((word, wIdx) => {
                                                let answersObj: { [key: string]: string } = {};
                                                try {
                                                  answersObj = JSON.parse(String(currentTextValue || '{}'));
                                                } catch (e) {}
                                                const isUsed = Object.values(answersObj).includes(word);
                                                
                                                return (
                                                  <span 
                                                    key={wIdx} 
                                                    className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-all ${
                                                      isUsed 
                                                        ? 'bg-slate-50 text-slate-300 border-slate-100 line-through' 
                                                        : 'bg-sky-50/70 text-sky-600 border-sky-100/60 font-extrabold'
                                                    }`}
                                                  >
                                                    {word}
                                                  </span>
                                                );
                                              })
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    )}

                                    {currentType === 'essay' && (
                                      <div className="space-y-1">
                                        <textarea
                                          placeholder="Nhập bài làm tự luận chi tiết của bạn tại đây..."
                                          value={String(currentTextValue)}
                                          onChange={(e) => {
                                            const text = e.target.value;
                                            setQuizAnswers(prev => ({ ...prev, [q.id]: text }));
                                          }}
                                          rows={4}
                                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-400 transition-all bg-white font-medium resize-y"
                                        />
                                      </div>
                                    )}

                                    {currentType === 'audio' && (
                                      <div className="space-y-1">
                                        <AudioRecorder
                                          onAudioSave={(base64Data) => {
                                            setQuizAnswers(prev => ({ ...prev, [q.id]: base64Data }));
                                          }}
                                          savedAudioBase64={String(currentTextValue)}
                                          onClearAudio={() => {
                                            setQuizAnswers(prev => ({ ...prev, [q.id]: '' }));
                                          }}
                                        />
                                      </div>
                                    )}
                                  </div>
                                );
                              })}

                              {fileError && (
                                <p className="text-xs font-bold text-rose-500 flex items-center gap-1">
                                  <AlertTriangle className="w-3.5 h-3.5" /> {fileError}
                                </p>
                              )}

                              <div className="flex items-center justify-between gap-2.5 pt-2">
                                {autoSaveStatus !== 'idle' ? (
                                  <div className="flex items-center gap-1.5 text-[11px] font-bold">
                                    {autoSaveStatus === 'saving' && (
                                      <>
                                        <span className="w-3 h-3 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                                        <span className="text-amber-600 animate-pulse">Đang tự động lưu nháp...</span>
                                      </>
                                    )}
                                    {autoSaveStatus === 'saved' && (
                                      <>
                                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                                        <span className="text-emerald-500">Đã tự động lưu nháp</span>
                                      </>
                                    )}
                                    {autoSaveStatus === 'error' && (
                                      <>
                                        <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                                        <span className="text-rose-500">Lỗi tự động lưu</span>
                                      </>
                                    )}
                                  </div>
                                ) : <div />}
                                <div className="flex justify-end gap-2.5">
                                  <button
                                    type="button"
                                    onClick={() => handleSubmitQuiz(cls, true)}
                                    disabled={submittingAnswer}
                                    className="rounded-xl px-4 py-2 bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                                  >
                                    <Clock className="w-3.5 h-3.5" />
                                    Lưu nháp tạm thời
                                  </button>
                                  <Button
                                    onClick={() => handleSubmitQuiz(cls, false)}
                                    disabled={submittingAnswer}
                                    className="rounded-xl px-5 bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    {submittingAnswer ? 'Đang nộp...' : 'Nộp bài chính thức'}
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            /* Traditional file & textarea homework submission */
                            <div className="space-y-4">
                              <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-500">Lời giải / Câu trả lời</label>
                                <textarea
                                  rows={4}
                                  placeholder="Nhập nội dung bài làm hoặc ghi chú lời giải của bạn vào đây..."
                                  value={answerText}
                                  onChange={e => setAnswerText(e.target.value)}
                                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-400 transition-all resize-none"
                                />
                              </div>

                              {/* Audio Recorder Section */}
                              <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                                  <Mic className="w-3.5 h-3.5 text-sky-500" />
                                  Ghi âm lời giải trực tiếp (Tùy chọn)
                                </label>
                                <AudioRecorder
                                  onAudioSave={(base64Data) => {
                                    setAnswerAudio({
                                      name: `ghi_am_${Date.now()}.webm`,
                                      size: Math.round(base64Data.length * 0.75),
                                      data: base64Data
                                    });
                                  }}
                                  savedAudioBase64={answerAudio?.data || ''}
                                  onClearAudio={() => {
                                    setAnswerAudio(null);
                                  }}
                                />
                              </div>

                              {/* Upload Section */}
                              <div className="space-y-2">
                                <label className="text-xs font-extrabold text-slate-500 flex items-center gap-1.5">
                                  <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                                  Tệp đính kèm lời giải (Word, PDF, ảnh, zip... Max 50MB)
                                </label>

                                {!answerFile ? (
                                  <motion.div
                                    onDragOver={(e: React.DragEvent) => {
                                      e.preventDefault();
                                      setIsDragging(true);
                                    }}
                                    onDragLeave={() => setIsDragging(false)}
                                    onDrop={(e: React.DragEvent) => {
                                      e.preventDefault();
                                      setIsDragging(false);
                                      const file = e.dataTransfer.files?.[0];
                                      if (file) handleFileChange(file);
                                    }}
                                    onClick={() => fileInputRef.current?.click()}
                                    animate={{
                                      borderRadius: isDragging ? "30% 70% 70% 30% / 30% 30% 70% 70%" : "16px",
                                      scale: isDragging ? 1.03 : 1,
                                      borderColor: isDragging ? "#8b5cf6" : "#ddd6fe",
                                      backgroundColor: isDragging ? "rgba(139, 92, 246, 0.08)" : "rgba(245, 243, 255, 0.2)",
                                    }}
                                    transition={{ type: "spring", stiffness: 200, damping: 15 }}
                                    className="w-full relative flex flex-col items-center justify-center gap-3 border-2 border-dashed rounded-2xl py-8 px-4 text-center cursor-pointer group bg-transparent focus:outline-none overflow-hidden"
                                  >
                                    <input
                                      type="file"
                                      ref={fileInputRef}
                                      onChange={e => {
                                        const file = e.target.files?.[0];
                                        if (file) handleFileChange(file);
                                      }}
                                      className="hidden"
                                      accept=".doc,.docx,.pdf,.png,.jpg,.jpeg,.txt,.zip"
                                    />
                                    {isDragging && (
                                      <motion.div 
                                        className="absolute inset-0 bg-sky-400/10 pointer-events-none"
                                        animate={{ scale: [0.9, 1.2], opacity: [0.5, 0] }}
                                        transition={{ repeat: Infinity, duration: 1.5, ease: "easeOut" }}
                                      />
                                    )}
                                    <div className={`p-4 rounded-full transition-transform ${isDragging ? "bg-sky-100 scale-110" : "bg-sky-50 group-hover:scale-110"} duration-300`}>
                                      <Upload className="w-6 h-6 text-sky-500 shrink-0" />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                      <span className="text-sm font-bold text-slate-700">
                                        {isDragging ? "Thả tệp của bạn tại đây..." : "Chọn hoặc Kéo thả tệp vào đây"}
                                      </span>
                                      <span className="text-[10px] font-semibold text-slate-400">
                                        Hỗ trợ tải lên tài liệu và ảnh lời giải của bạn
                                      </span>
                                    </div>
                                  </motion.div>
                                ) : (
                                  <div className="space-y-3">
                                    <motion.div 
                                      initial={{ opacity: 0, scale: 0.95, y: 10 }}
                                      animate={{ opacity: 1, scale: 1, y: 0 }}
                                      className="relative bg-gradient-to-r from-sky-50/50 to-teal-50/50 border border-sky-100 rounded-2xl p-4 flex items-center justify-between gap-3 min-w-0 shadow-sm"
                                    >
                                      <div className="flex items-center gap-3 min-w-0">
                                        <div className="p-2.5 bg-sky-500 rounded-xl text-white shadow-md shadow-sky-500/20">
                                          <FileText className="w-5 h-5 shrink-0" />
                                        </div>
                                        <div className="flex flex-col min-w-0">
                                          <span className="text-xs font-black text-slate-800 truncate">{answerFile.name}</span>
                                          <span className="text-[10px] font-bold text-slate-400">
                                            {(answerFile.size / 1024).toFixed(1)} KB • Sẵn sàng nộp bài
                                          </span>
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-1 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => setAnswerFile(null)}
                                          className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 p-2 rounded-xl transition-all cursor-pointer border-none bg-transparent"
                                        >
                                          <X className="w-4 h-4" />
                                        </button>
                                      </div>
                                    </motion.div>
                                    
                                    {uploadProgress !== null && (
                                      <div className="space-y-2 p-3 bg-gradient-to-r from-sky-50/40 to-teal-50/40 rounded-2xl border border-sky-100 shadow-sm mt-3 relative overflow-hidden">
                                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 via-teal-500 to-sky-400 animate-shimmer" style={{ backgroundSize: "200% 100%" }} />
                                        <div className="flex justify-between items-center text-xs">
                                          <span className="font-extrabold text-sky-700 flex items-center gap-1.5">
                                            <span className="w-2 h-2 rounded-full bg-sky-500 animate-ping"></span>
                                            Đang gửi lời giải mượt mà...
                                          </span>
                                          <span className="font-mono font-black text-sky-500">{uploadProgress}%</span>
                                        </div>
                                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden relative">
                                          <motion.div 
                                            className="bg-gradient-to-r from-sky-400 to-teal-500 h-full rounded-full"
                                            initial={{ width: 0 }}
                                            animate={{ width: `${uploadProgress}%` }}
                                            transition={{ duration: 0.1 }}
                                          />
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {fileError && (
                                  <p className="text-xs font-bold text-rose-500 flex items-center gap-1">
                                    <AlertTriangle className="w-3.5 h-3.5" /> {fileError}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center justify-between gap-2.5 pt-2">
                                {autoSaveStatus !== 'idle' ? (
                                  <div className="flex items-center gap-1.5 text-[11px] font-bold">
                                    {autoSaveStatus === 'saving' && (
                                      <>
                                        <span className="w-3 h-3 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                                        <span className="text-amber-600 animate-pulse">Đang tự động lưu nháp...</span>
                                      </>
                                    )}
                                    {autoSaveStatus === 'saved' && (
                                      <>
                                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                                        <span className="text-emerald-500">Đã tự động lưu nháp</span>
                                      </>
                                    )}
                                    {autoSaveStatus === 'error' && (
                                      <>
                                        <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                                        <span className="text-rose-500">Lỗi tự động lưu</span>
                                      </>
                                    )}
                                  </div>
                                ) : <div />}
                                <div className="flex justify-end gap-2.5">
                                  <button
                                    type="button"
                                    onClick={() => handleSubmitAnswer(cls, true)}
                                    disabled={submittingAnswer}
                                    className="rounded-xl px-4 py-2 bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                                  >
                                    <Clock className="w-3.5 h-3.5" />
                                    Lưu nháp tạm thời
                                  </button>
                                  <Button
                                    onClick={() => handleSubmitAnswer(cls, false)}
                                    disabled={submittingAnswer}
                                    className="rounded-xl px-5 bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm"
                                  >
                                    <Send className="w-3.5 h-3.5" />
                                    {submittingAnswer ? 'Đang nộp...' : 'Nộp bài chính thức'}
                                  </Button>
                                </div>
                              </div>
                            </div>
                          )}
                        </motion.div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </motion.div>
        )}

        {activePortalTab === 'payment' && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-[32px] border border-slate-100 shadow-sm p-8 space-y-8 text-left"
          >
            <div className="border-b border-slate-100 pb-5">
              <h3 className="font-extrabold text-2xl text-slate-800">CỔNG THANH TOÁN HỌC PHÍ</h3>
              <p className="text-slate-500 text-base mt-1.5">Thông tin chi tiết học phí và mã chuyển khoản tự động VietQR.</p>
            </div>

            {paymentSettings && paymentSettings.bankId && paymentSettings.accountNo && paymentSettings.accountName && paymentSettings.enabled !== false ? (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                
                {/* Information form */}
                <div className="md:col-span-7 space-y-5">
                  <div className="flex items-center gap-3 text-[#154398]">
                    <ShieldCheck className="w-7 h-7 text-[#154398]" />
                    <span className="font-extrabold text-base uppercase tracking-wider">Cổng VietQR Chuyển Khoản Trực Tuyến An Toàn</span>
                  </div>
                  <p className="text-base text-slate-500 leading-relaxed font-medium">
                    Quét mã QR bằng ứng dụng ngân hàng di động bất kỳ để tự động điền STK, Số tiền học phí {showFee ? `(${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(unpaidTotal)})` : ''} và Nội dung chuyển khoản. Hoặc chuyển tay:
                  </p>

                  <div className="space-y-4 bg-slate-50 p-6 rounded-[24px] border border-slate-200 shadow-sm">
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
                      <span className="text-slate-500">Số tiền học phí</span>
                      <div className="flex items-center gap-3">
                        <span className="text-[#154398] font-black text-xl">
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

                {/* QR Code column */}
                <div className="md:col-span-5 flex flex-col items-center justify-center text-center">
                  <div className="bg-white p-6 rounded-[24px] border border-slate-200 shadow-md flex flex-col items-center max-w-[280px] w-full">
                    <div 
                      className="relative group cursor-zoom-in overflow-hidden rounded-xl w-full flex justify-center bg-slate-50"
                      onClick={() => setZoomedQr(true)}
                    >
                      <img
                        src={`https://img.vietqr.io/image/${getVietQrBankId(paymentSettings.bankId)}-${paymentSettings.accountNo}-${paymentSettings.qrTemplate}.png?${unpaidTotal > 0 ? `amount=${unpaidTotal}&` : ''}addInfo=${encodeURIComponent(getTransferNote())}&accountName=${encodeURIComponent(paymentSettings.accountName)}`}
                        alt="VietQR Payment Code"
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
                  Giáo viên/Tutor của bạn chưa kích hoạt tính năng thanh toán trực tuyến hoặc chưa điền thông tin tài khoản ngân hàng. Vui lòng liên hệ trực tiếp để hoàn thành học phí!
                </p>
              </div>
            )}

            {/* Submitting confirm notifications */}
            {paymentSettings && paymentSettings.enabled !== false && (
              <div className="border-t border-slate-100 mt-8 pt-6 flex flex-col items-center text-center">
                {pendingNotification ? (
                  <div className="bg-amber-50 border border-amber-200/50 rounded-2xl p-5 max-w-lg w-full flex items-start gap-4 text-left">
                    <Clock className="w-6 h-6 text-amber-500 shrink-0 mt-0.5 animate-spin" />
                    <div>
                      <h4 className="text-sm font-extrabold text-amber-800 uppercase tracking-wider mb-1">Yêu cầu xác nhận đang được xử lý</h4>
                      <p className="text-base text-amber-700 font-semibold">
                        Bạn đã báo chuyển khoản số tiền học phí <span className="font-black">{showFee ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(pendingNotification.amount) : '****** ₫'}</span> thành công.
                      </p>
                      <p className="text-sm text-slate-500 mt-2 font-medium leading-relaxed">
                        Hệ thống đã chuyển thông tin tới Giáo viên. Vui lòng đợi trong giây lát khi giáo viên kiểm tra và cập nhật học phí!
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="max-w-lg w-full">
                    <p className="text-sm text-slate-400 font-medium mb-4">
                      Nếu bạn đã chuyển khoản thành công bằng ứng dụng ngân hàng, vui lòng nhấn nút bên dưới để gửi tin nhắn báo nhanh cho giáo viên xác nhận học phí cho bạn:
                    </p>
                    <button
                      type="button"
                      onClick={handleConfirmPayment}
                      disabled={submittingPayment || unpaidTotal === 0}
                      className={`w-full py-3.5 rounded-2xl font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer border-none ${
                        unpaidTotal === 0
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
                          : 'bg-[#154398] hover:bg-blue-800 text-white shadow-sky-600/10 hover:scale-[1.01]'
                      }`}
                    >
                      {submittingPayment ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white/80 border-b-transparent"></div>
                          Đang gửi yêu cầu...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4.5 h-4.5" />
                          Xác nhận tôi đã hoàn tất chuyển khoản
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}

        {/* Pagination Section */}
        {activePortalTab !== 'payment' && totalPages > 1 && (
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

        {/* 4. TUTORFLOW STUDENT PROFILE MODAL */}
        {showStudentDetailsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60  z-[9999] flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setShowStudentDetailsModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              transition={{ type: "spring", duration: 0.5, bounce: 0.2 }}
              className="bg-white rounded-[32px] max-w-2xl w-full relative shadow-[0_20px_50px_rgba(0,0,0,0.1)] border border-slate-100 overflow-hidden text-left flex flex-col my-8"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header: Gentle & Soft Pastel design */}
              <div className="p-6 md:p-8 flex items-center justify-between relative border-b border-slate-100/80 bg-sky-50/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-sky-100 text-sky-600 shrink-0">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-black text-lg md:text-xl tracking-tight text-sky-950">
                      Thông Tin Học Viên Chi Tiết
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-0.5 tracking-wide">
                      Hệ thống quản lý học tập và phát triển năng lực
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowStudentDetailsModal(false)}
                  className="p-2 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-full transition-all border-none bg-transparent cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Content: Clean cards with soft pastel vibes */}
              <div className="p-6 md:p-8 space-y-6 max-h-[70vh] overflow-y-auto bg-slate-50/40">
                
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

              </div>

              {/* Modal Footer */}
              <div className="bg-slate-50 border-t border-slate-100 p-5 flex justify-between gap-3 rounded-b-[32px] items-center">
                <button
                  type="button"
                  onClick={() => {
                    setShowStudentDetailsModal(false);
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
                  onClick={() => setShowStudentDetailsModal(false)}
                  className="px-6 py-3 bg-slate-200 hover:bg-slate-300 text-slate-700 hover:text-slate-800 text-xs font-bold rounded-2xl transition-all cursor-pointer border-none shadow-xs"
                >
                  Đóng hồ sơ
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
      
      {/* Version Footer */}
      <footer className="max-w-7xl mx-auto mt-16 pt-8 pb-12 border-t border-slate-200/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold text-slate-400">
        <p>© 2026 TutorFlow. Được gửi từ <span className="font-bold text-slate-500">TutorFlow Platform</span>.</p>
        <div className="flex items-center gap-1.5 px-3 py-1 bg-white border border-slate-200/50 rounded-full select-none text-slate-500 hover:bg-slate-50 hover:text-slate-600 transition-all">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Version v1.6.0</span>
        </div>
      </footer>
    </div>
  );
}

function StudentNotificationBell({ tutorId, studentId, onNavigateToHomework }: { tutorId: string, studentId: string, onNavigateToHomework?: (classId: string) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const menuRef = useRef<HTMLDivElement>(null);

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
      }));
      setNotifications(data);
    }, (error) => {
      console.error("Error watching student notifications:", error);
    });
    return () => unsubscribe();
  }, [tutorId, studentId]);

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
            className="absolute right-0 mt-2 w-[calc(100vw-32px)] max-w-[384px] bg-white/95 backdrop-blur-xl rounded-2xl shadow-xl border border-sky-100 overflow-hidden flex flex-col origin-top-right transform text-left"
          >
            <div className="px-4 py-3 border-b border-sky-100 bg-sky-50/50 flex items-center justify-between">
              <span className="font-bold text-xs text-sky-900 uppercase tracking-wider">Thông báo của bạn</span>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
