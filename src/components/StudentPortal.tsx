import React, { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import { doc, getDoc, collection, getDocs, query, where, updateDoc, addDoc, onSnapshot, deleteDoc, writeBatch, orderBy } from 'firebase/firestore';
import { Student, ClassSession, PaymentSettings } from '../types';
import { 
  BookOpen, Calendar, CheckCircle2, XCircle, AlertCircle, TrendingUp, 
  Wallet, ChevronLeft, ChevronRight, Paperclip, FileText, Upload, 
  X, Send, Star, MessageSquare, Clock, AlertTriangle, Download, Check,
  QrCode, CreditCard, Copy, ExternalLink, ShieldCheck, Maximize2, Bell, BellOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from './ui/Button';
import { toast } from 'sonner';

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
  const [showDebug, setShowDebug] = useState(false);
  const [zoomedQr, setZoomedQr] = useState(false);
  const [pendingNotification, setPendingNotification] = useState<any>(null);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [activePortalTab, setActivePortalTab] = useState<'history' | 'homework'>('history');
  
  // Homework submission states
  const [selectedHomeworkId, setSelectedHomeworkId] = useState<string | null>(null);
  const [activeHomeworkFormType, setActiveHomeworkFormType] = useState<'file' | 'quiz' | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [answerFile, setAnswerFile] = useState<{ name: string, type: string, size: number, data: string } | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<{ [questionId: string]: number }>({});
  const [fileError, setFileError] = useState('');
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      setStudent(snap.data() as Student);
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
        const matched = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))[0];
        setPendingNotification(matched);
      } else {
        setPendingNotification(null);
      }
    }, (err) => {
      console.error("Error watching pending notification:", err);
    });

    return () => {
      unsubStudent();
      unsubPayment();
      unsubClasses();
      unsubPending();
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

  const sortedClasses = [...classes].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const unpaidClassesCount = classes.filter(c => !c.isPaid).length;
  const unpaidTotal = unpaidClassesCount * (student.fee || 0);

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
    return template.replace(/\[Tên học sinh\]/g, student.name)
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
        studentName: student.name,
        amount: unpaidTotal,
        transferNote: getTransferNote(),
        timestamp: new Date().toISOString(),
        status: 'pending',
        classesCount: unpaidClassesCount,
        classIds: classIds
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
  const homeworkSessions = classes.filter(cls => !!cls.homeworkFile || (!!cls.homeworkQuiz && cls.homeworkQuiz.length > 0));

  const totalPages = activePortalTab === 'history' 
    ? Math.ceil(sortedClasses.length / CLASSES_PER_PAGE)
    : Math.ceil(homeworkSessions.length / CLASSES_PER_PAGE);

  const paginatedClasses = sortedClasses.slice((currentPage - 1) * CLASSES_PER_PAGE, currentPage * CLASSES_PER_PAGE);
  const paginatedHomework = homeworkSessions.slice((currentPage - 1) * CLASSES_PER_PAGE, currentPage * CLASSES_PER_PAGE);

  // Download tracking
  const handleDownloadHomework = async (cls: ClassSession) => {
    if (!cls.homeworkFile) return;
    // Trigger download
    const link = document.createElement('a');
    link.href = cls.homeworkFile.data;
    link.download = cls.homeworkFile.name;
    link.click();
  };

  // Answer File Upload Handler
  const handleFileChange = (file: File) => {
    setFileError('');
    
    // Limit file size to 2MB due to Firestore document limits
    const MAX_SIZE = 2 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      setFileError('File vượt quá giới hạn 2MB. Vui lòng tải lên file nhỏ hơn.');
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
      const initial: { [key: string]: number } = {};
      cls.homeworkQuiz.forEach(q => {
        initial[q.id] = cls.studentQuizSubmission?.answers?.[q.id] ?? -1;
      });
      setQuizAnswers(initial);
    } else {
      setAnswerText(cls.studentSubmission?.text || '');
      setAnswerFile(cls.studentSubmission?.file || null);
    }
    setFileError('');
  };

  const handleSubmitAnswer = async (cls: ClassSession) => {
    if (!answerText.trim() && !answerFile) {
      setFileError('Vui lòng điền câu trả lời hoặc đính kèm file bài làm.');
      return;
    }

    setSubmittingAnswer(true);
    try {
      const classRef = doc(db, `users/${tutorId}/classes`, cls.id);
      
      const submission: any = {
        text: answerText.trim(),
        submittedAt: new Date().toISOString()
      };
      
      if (answerFile) {
        submission.file = answerFile;
      }

      await updateDoc(classRef, {
        studentSubmission: submission
      });

      // Update local state
      setClasses(prev => prev.map(c => c.id === cls.id ? {
        ...c,
        studentSubmission: submission
      } : c));

      setSelectedHomeworkId(null);
      setActiveHomeworkFormType(null);
      setAnswerText('');
      setAnswerFile(null);
    } catch (err: any) {
      console.error('Error submitting answer:', err);
      let errMsg = err?.message || '';
      if (!errMsg && typeof err === 'object') {
        try { errMsg = JSON.stringify(err); } catch(e) {}
      }
      setFileError('Có lỗi xảy ra khi nộp bài: ' + (errMsg || 'Vui lòng thử lại.'));
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const handleSubmitQuiz = async (cls: ClassSession) => {
    if (!cls.homeworkQuiz) return;
    
    // Check if all questions are answered
    const unanswered = cls.homeworkQuiz.filter(q => quizAnswers[q.id] === undefined || quizAnswers[q.id] === -1);
    if (unanswered.length > 0) {
      setFileError('Vui lòng hoàn thành tất cả câu hỏi trước khi nộp bài.');
      return;
    }

    setSubmittingAnswer(true);
    setFileError('');
    try {
      const classRef = doc(db, `users/${tutorId}/classes`, cls.id);
      
      let correctCount = 0;
      cls.homeworkQuiz.forEach(q => {
        if (quizAnswers[q.id] === q.correctOptionIndex) {
          correctCount++;
        }
      });
      const totalCount = cls.homeworkQuiz.length;
      const scoreStr = `${correctCount}/${totalCount}`;

      const quizSubmission = {
        answers: quizAnswers,
        submittedAt: new Date().toISOString(),
        score: scoreStr
      };

      const autoFeedback = {
        comment: `Hệ thống tự động chấm: Đúng ${correctCount}/${totalCount} câu.`,
        grade: scoreStr,
        feedbackAt: new Date().toISOString()
      };

      await updateDoc(classRef, {
        studentQuizSubmission: quizSubmission,
        teacherFeedback: autoFeedback
      });

      // Update local state
      setClasses(prev => prev.map(c => c.id === cls.id ? {
        ...c,
        studentQuizSubmission: quizSubmission,
        teacherFeedback: autoFeedback
      } : c));

      setSelectedHomeworkId(null);
      setActiveHomeworkFormType(null);
    } catch (err: any) {
      console.error('Error submitting quiz answers:', err);
      setFileError('Có lỗi xảy ra khi nộp bài trắc nghiệm. Vui lòng thử lại.');
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const getHomeworkStatusText = (cls: ClassSession) => {
    const hasQuiz = !!cls.homeworkQuiz && cls.homeworkQuiz.length > 0;
    const hasFile = !!cls.homeworkFile;

    const quizSubmitted = !!cls.studentQuizSubmission;
    const fileSubmitted = !!cls.studentSubmission;

    if (hasQuiz && hasFile) {
      if (quizSubmitted && fileSubmitted) {
        return { text: 'Đã hoàn thành tất cả', color: 'text-emerald-700 bg-emerald-50 border border-emerald-100' };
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
      if (quizSubmitted) {
        return { text: `Đã hoàn thành: ${cls.studentQuizSubmission!.score}`, color: 'text-emerald-700 bg-emerald-50 border border-emerald-100' };
      }
      return { text: 'Chưa làm trắc nghiệm', color: 'text-rose-700 bg-rose-50 border border-rose-100' };
    }

    if (hasFile) {
      if (cls.teacherFeedback?.comment || cls.teacherFeedback?.grade) {
        return { text: 'Đã chấm điểm', color: 'text-emerald-700 bg-emerald-50 border border-emerald-100' };
      }
      if (fileSubmitted) {
        return { text: 'Đã nộp bài làm', color: 'text-sky-700 bg-sky-50 border border-sky-100' };
      }
      return { text: 'Chưa nộp bài', color: 'text-rose-700 bg-rose-50 border border-rose-100' };
    }

    return { text: 'Không có bài tập', color: 'text-slate-500 bg-slate-50 border border-slate-100' };
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-12 font-sans selection:bg-sky-200">
      {/* Cover / Header section */}
      <div className="bg-gradient-to-r from-sky-600 to-indigo-600 text-white pt-12 pb-24 px-4 sm:px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay"></div>
        
        {/* Floating Bell Icon on Top Right */}
        <div className="absolute top-4 right-4 z-30">
          <StudentNotificationBell tutorId={tutorId} studentId={studentId} />
        </div>

        <div className="max-w-4xl mx-auto relative z-10 text-center">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center justify-center p-3 bg-white/20 backdrop-blur-md rounded-2xl mb-4"
          >
            <BookOpen className="w-8 h-8 text-white" />
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-4xl font-bold mb-2 tracking-tight"
          >
            Cổng Thông Tin Học Viên
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-sky-100 font-medium text-lg"
          >
            Chào mừng {student.name}!
          </motion.p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 -mt-16 relative z-20 space-y-6">
        {/* Tuition summary */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-3xl p-6 shadow-lg shadow-sky-900/5 border border-sky-50 flex flex-col gap-6"
        >
          <div className="flex flex-col md:flex-row items-center gap-6 w-full">
            <div className="flex-1 text-center md:text-left">
              <h2 className="text-slate-500 font-semibold uppercase tracking-wider text-xs mb-1">Học phí chưa thanh toán</h2>
              <div className="text-4xl font-extrabold text-slate-800">
                {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(unpaidTotal)}
              </div>
            </div>
            <div className="h-16 w-px bg-slate-100 hidden md:block"></div>
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-center w-full sm:w-auto text-center">
              <div className="bg-sky-50 rounded-2xl p-4 min-w-[120px] w-full sm:w-auto">
                <div className="text-sky-800 font-bold text-2xl">{unpaidClassesCount}</div>
                <div className="text-sky-600/80 text-[10px] uppercase font-bold mt-0.5">Buổi chưa đóng</div>
              </div>

              <button
                type="button"
                onClick={() => setShowPaymentDetails(!showPaymentDetails)}
                className="flex items-center justify-center gap-2 px-5 py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-bold text-sm shadow-md shadow-emerald-500/20 transition-all hover:scale-[1.02] cursor-pointer w-full sm:w-auto"
              >
                <QrCode className="w-5 h-5" />
                {showPaymentDetails ? 'Ẩn thông tin thanh toán' : 'Thanh toán ngay'}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {showPaymentDetails && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="bg-slate-50/70 rounded-2xl p-6 border border-slate-100 overflow-hidden text-left"
              >
                {paymentSettings && paymentSettings.bankId && paymentSettings.accountNo && paymentSettings.accountName && paymentSettings.enabled !== false ? (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                    {/* Text and fields */}
                    <div className="md:col-span-7 space-y-4">
                      <div className="flex items-center gap-2 text-emerald-700">
                        <ShieldCheck className="w-5 h-5 text-emerald-500" />
                        <span className="font-bold text-xs uppercase tracking-wider">Cổng chuyển khoản / VietQR An Toàn</span>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed font-medium">Học viên quét mã QR bên phải bằng bất kỳ ứng dụng ngân hàng nào để tự động điền STK, Số tiền và Nội dung chuyển khoản. Hoặc chuyển khoản thủ công theo thông tin dưới đây:</p>
                      
                      <div className="space-y-2.5 pt-1">
                        {/* Bank Name */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-white rounded-xl border border-slate-100/80 text-xs font-bold text-slate-700">
                          <span className="text-slate-400">Ngân hàng</span>
                          <span className="text-slate-800 uppercase sm:text-right mt-1 sm:mt-0 font-extrabold">{paymentSettings.bankName}</span>
                        </div>

                        {/* Account Number */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-white rounded-xl border border-slate-100/80 text-xs font-bold text-slate-700">
                          <span className="text-slate-400">Số tài khoản</span>
                          <div className="flex items-center gap-2 mt-1 sm:mt-0">
                            <span className="text-slate-800 font-mono text-sm tracking-wider font-extrabold">{paymentSettings.accountNo}</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(paymentSettings.accountNo || '');
                                toast.success('Đã sao chép số tài khoản!');
                              }}
                              className="p-1 text-sky-600 hover:bg-sky-50 rounded-lg transition-colors border-none outline-none cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Account Name */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-white rounded-xl border border-slate-100/80 text-xs font-bold text-slate-700">
                          <span className="text-slate-400">Chủ tài khoản</span>
                          <span className="text-slate-800 uppercase sm:text-right mt-1 sm:mt-0 font-extrabold">{paymentSettings.accountName}</span>
                        </div>

                        {/* Amount */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-white rounded-xl border border-slate-100/80 text-xs font-bold text-slate-700">
                          <span className="text-slate-400">Số tiền cần chuyển</span>
                          {unpaidTotal > 0 ? (
                            <span className="text-emerald-600 sm:text-right mt-1 sm:mt-0 font-extrabold text-sm">{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(unpaidTotal)}</span>
                          ) : (
                            <span className="text-slate-500 sm:text-right mt-1 sm:mt-0 font-extrabold text-xs">Học viên tự nhập khi chuyển khoản</span>
                          )}
                        </div>

                        {/* Note */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-white rounded-xl border border-slate-100/80 text-xs font-bold text-slate-700">
                          <span className="text-slate-400">Nội dung chuyển khoản</span>
                          <div className="flex items-center gap-2 mt-1 sm:mt-0">
                            <span className="text-slate-800 font-mono tracking-wide bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100 font-extrabold text-xs">{getTransferNote()}</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(getTransferNote());
                                toast.success('Đã sao chép nội dung chuyển khoản!');
                              }}
                              className="p-1 text-sky-600 hover:bg-sky-50 rounded-lg transition-colors border-none outline-none cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* QR Code column */}
                    <div className="md:col-span-5 flex flex-col items-center justify-center p-2">
                      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/60 shadow-md text-center flex flex-col items-center max-w-[220px] w-full">
                        <div 
                          className="relative group cursor-zoom-in overflow-hidden rounded-lg w-full flex justify-center"
                          onClick={() => setZoomedQr(true)}
                        >
                          <img
                            src={`https://img.vietqr.io/image/${getVietQrBankId(paymentSettings.bankId)}-${paymentSettings.accountNo}-${paymentSettings.qrTemplate}.png?${unpaidTotal > 0 ? `amount=${unpaidTotal}&` : ''}addInfo=${encodeURIComponent(getTransferNote())}&accountName=${encodeURIComponent(paymentSettings.accountName)}`}
                            alt="VietQR Payment Code"
                            className="w-40 h-40 object-contain transition-transform group-hover:scale-105 duration-200"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center text-white rounded-lg">
                            <Maximize2 className="w-5 h-5" />
                          </div>
                        </div>

                        <div className="mt-3 flex items-center gap-2 w-full">
                          <button
                            type="button"
                            onClick={() => setZoomedQr(true)}
                            className="flex-1 py-1.5 px-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-colors border border-slate-100 cursor-pointer outline-none"
                          >
                            <Maximize2 className="w-3 h-3" /> Phóng to
                          </button>
                          <button
                            type="button"
                            onClick={downloadQrCode}
                            className="flex-1 py-1.5 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-colors border border-emerald-100/50 cursor-pointer outline-none"
                          >
                            <Download className="w-3 h-3" /> Tải về
                          </button>
                        </div>

                        <div className="mt-2.5 flex items-center gap-1 text-[10px] font-bold text-emerald-600 uppercase tracking-wider">
                          <QrCode className="w-3.5 h-3.5 animate-pulse" /> Quét mã để trả học phí
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 mt-6 pt-5 flex flex-col items-center text-center">
                    {pendingNotification ? (
                      <div className="bg-amber-50 border border-amber-200/50 rounded-2xl p-4 max-w-lg w-full flex items-start gap-3 text-left">
                        <Clock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5 animate-spin" />
                        <div>
                          <h4 className="text-xs font-extrabold text-amber-800 uppercase tracking-wider mb-1">Đang chờ giáo viên xác nhận</h4>
                          <p className="text-xs text-amber-700 font-medium">
                            Bạn đã báo chuyển khoản số tiền <span className="font-bold">{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(pendingNotification.amount)}</span> thành công.
                          </p>
                          <p className="text-[11px] text-slate-500 mt-1 font-medium leading-relaxed">
                            Giáo viên đang kiểm tra tài khoản và sẽ cập nhật trạng thái học phí của bạn sớm nhất!
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="max-w-lg w-full">
                        <p className="text-xs text-slate-400 font-medium mb-3">
                          Sau khi đã hoàn tất chuyển khoản thành công trên ứng dụng ngân hàng, vui lòng nhấn nút dưới đây để thông báo tự động cho giáo viên xác nhận nhanh nhất!
                        </p>
                        <button
                          type="button"
                          onClick={handleConfirmPayment}
                          disabled={submittingPayment || unpaidTotal === 0}
                          className={`w-full py-3.5 rounded-2xl font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer border-none outline-none ${
                            unpaidTotal === 0
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
                              : 'bg-sky-600 hover:bg-sky-700 text-white shadow-sky-600/10 hover:scale-[1.01]'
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
                              Xác nhận tôi đã chuyển khoản học phí
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </>
                ) : (
                  <div className="flex flex-col items-center justify-center text-center p-8 bg-amber-50/60 rounded-2xl border border-dashed border-amber-200">
                    <AlertTriangle className="w-12 h-12 text-amber-500 mb-3 animate-bounce" />
                    <h3 className="text-sm font-extrabold text-amber-800 uppercase tracking-wider mb-2">Chưa thể thanh toán qua VietQR tự động</h3>
                    <p className="text-xs text-amber-700/90 max-w-lg leading-relaxed font-semibold">
                      Giáo viên của bạn chưa hoàn tất cấu hình hoặc chưa kích hoạt thông tin nhận học phí (Ngân hàng, STK, Tên chủ thẻ) trên hệ thống.
                    </p>
                    <p className="text-xs text-slate-500 max-w-lg leading-relaxed font-medium mt-2">
                      Quý phụ huynh/học viên vui lòng báo với giáo viên của mình mở tab <strong className="text-sky-600">"Tài chính"</strong> trong ứng dụng quản lý lớp học và điền thông tin vào mục <strong className="text-sky-600">"Thông tin tài khoản nhận học phí"</strong>, sau đó nhấn Lưu. Mã QR thanh toán sẽ lập tức tự động hiển thị tại đây!
                    </p>
                    
                    <button
                      type="button"
                      onClick={() => setShowDebug(!showDebug)}
                      className="mt-4 px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer border-none outline-none"
                    >
                      {showDebug ? 'Ẩn thông tin kỹ thuật' : 'Xem thông tin gỡ lỗi kỹ thuật'}
                    </button>

                    {showDebug && (
                      <div className="mt-3 p-4 bg-white border border-amber-200/60 rounded-xl text-left max-w-md w-full shadow-sm">
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">Thông tin liên kết & dữ liệu cấu hình:</p>
                        <div className="space-y-1.5 text-[10px] font-mono text-slate-600">
                          <div><strong>Tutor ID (Giáo viên):</strong> <span className="text-slate-800 select-all font-bold">{tutorId}</span></div>
                          <div><strong>Student ID (Học viên):</strong> <span className="text-slate-800 select-all font-bold">{studentId}</span></div>
                          <div><strong>Cấu hình loaded:</strong> {paymentSettings ? <span className="text-emerald-600 font-bold">Thành công</span> : <span className="text-rose-500 font-bold">Chưa tìm thấy</span>}</div>
                          {paymentError && <div className="text-red-500 font-bold bg-red-50 p-1.5 rounded border border-red-100 break-all"><strong>Lỗi tải:</strong> {paymentError}</div>}
                          {paymentSettings && (
                            <>
                              <div><strong>Ngân hàng ID:</strong> "{paymentSettings.bankId || 'Trống'}"</div>
                              <div><strong>Tên ngân hàng:</strong> "{paymentSettings.bankName || 'Trống'}"</div>
                              <div><strong>Số tài khoản:</strong> "{paymentSettings.accountNo || 'Trống'}"</div>
                              <div><strong>Chủ tài khoản:</strong> "{paymentSettings.accountName || 'Trống'}"</div>
                              <div><strong>Trạng thái (enabled):</strong> {paymentSettings.enabled !== false ? <span className="text-emerald-600 font-bold">Kích hoạt (True)</span> : <span className="text-rose-500 font-bold">Tắt (False)</span>}</div>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Tab Selection */}
        <div className="flex bg-white/80 p-1.5 rounded-2xl border border-slate-100 shadow-sm max-w-md">
          <button
            onClick={() => setActivePortalTab('history')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activePortalTab === 'history'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Lịch sử học tập
          </button>
          <button
            onClick={() => setActivePortalTab('homework')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-1.5 ${
              activePortalTab === 'homework'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Bài tập về nhà
            {homeworkSessions.filter(c => !c.studentSubmission).length > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            )}
          </button>
        </div>

        {/* History Tab */}
        {activePortalTab === 'history' ? (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl shadow-lg shadow-sky-900/5 border border-sky-50 overflow-hidden"
          >
             <div className="p-6 border-b border-slate-100">
               <h3 className="font-bold text-xl text-slate-800">Lịch sử học tập</h3>
               <p className="text-slate-500 text-sm mt-1">Danh sách các buổi học và đánh giá từ giáo viên.</p>
             </div>
             
             {sortedClasses.length === 0 ? (
               <div className="p-12 text-center">
                 <BookOpen className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                 <p className="text-slate-500 font-medium">Chưa có buổi học nào được ghi nhận.</p>
               </div>
             ) : (
               <>
                 <div className="divide-y divide-slate-100">
                  {paginatedClasses.map(cls => (
                    <div key={cls.id} className="p-6 hover:bg-slate-50 transition-colors">
                      <div className="flex flex-col md:flex-row md:items-start gap-4">
                        
                        <div className="md:w-32 flex-shrink-0">
                          <div className="font-bold text-slate-800 mb-1">
                            {new Date(cls.date).toLocaleDateString('vi-VN')}
                          </div>
                          <div className="flex items-center gap-1.5 text-sm font-medium">
                            {cls.isPaid ? (
                              <span className="text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-4 h-4"/> Đã đóng</span>
                            ) : (
                               <span className="text-amber-600 flex items-center gap-1"><AlertCircle className="w-4 h-4"/> Chưa đóng</span>
                            )}
                          </div>
                        </div>

                        <div className="flex-1">
                          <h4 className="font-bold text-lg text-slate-800 mb-2">{cls.topic}</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                             {cls.strengths && (
                               <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100">
                                 <p className="font-semibold text-emerald-800 mb-1">Điểm mạnh:</p>
                                 <p className="text-slate-700">{cls.strengths}</p>
                               </div>
                             )}
                             {cls.weaknesses && (
                               <div className="bg-amber-50/50 p-3 rounded-xl border border-amber-100">
                                 <p className="font-semibold text-amber-800 mb-1">Cần cải thiện:</p>
                                 <p className="text-slate-700">{cls.weaknesses}</p>
                               </div>
                             )}
                             {cls.mistakes && (
                               <div className="bg-red-50/50 p-3 rounded-xl border border-red-100">
                                 <p className="font-semibold text-red-800 mb-1">Lỗi sai:</p>
                                 <p className="text-slate-700">{cls.mistakes}</p>
                               </div>
                             )}
                             {cls.remedies && (
                               <div className="bg-sky-50/50 p-3 rounded-xl border border-sky-100">
                                 <p className="font-semibold text-sky-800 mb-1">Cách khắc phục:</p>
                                 <p className="text-slate-700">{cls.remedies}</p>
                               </div>
                             )}
                          </div>

                          {cls.homeworkFile && (
                            <div className="mt-4 bg-sky-50/80 border border-sky-100 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                              <div className="flex items-center gap-3">
                                <div className="p-2.5 bg-white text-sky-600 rounded-xl border border-sky-100 shadow-sm shrink-0">
                                  <FileText className="w-5 h-5" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-sky-600/80 uppercase tracking-widest mb-0.5">📚 Bài tập về nhà / Homework</p>
                                  <p className="text-sm font-extrabold text-sky-950 truncate max-w-[200px] sm:max-w-md">{cls.homeworkFile.name}</p>
                                  <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
                                    {(cls.homeworkFile.size / 1024).toFixed(1)} KB • {cls.homeworkFile.name.split('.').pop()?.toUpperCase()}
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDownloadHomework(cls)}
                                className="px-4 py-2.5 text-xs font-extrabold text-white bg-sky-600 hover:bg-sky-700 rounded-xl shadow-sm transition-all flex items-center gap-1.5 self-stretch sm:self-auto justify-center cursor-pointer shrink-0"
                              >
                                <Paperclip className="w-3.5 h-3.5" /> Tải bài tập về
                              </button>
                            </div>
                          )}
                        </div>

                      </div>
                    </div>
                  ))}
                 </div>
               </>
             )}
          </motion.div>
        ) : (
          /* Homework Tab */
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {homeworkSessions.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-sky-50 shadow-lg shadow-sky-900/5">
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
                
                return (
                  <div key={cls.id} className="bg-white rounded-3xl border border-sky-50 shadow-lg shadow-sky-900/5 overflow-hidden">
                    {/* Header of homework card */}
                    <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <span className={`px-2.5 py-1 rounded-xl text-[11px] font-black uppercase tracking-wider ${status.color}`}>
                          {status.text}
                        </span>
                        <h4 className="font-extrabold text-lg text-slate-800 mt-2 flex items-center gap-2">
                          {hasQuiz && hasFile ? '📝📎' : hasQuiz ? '📝' : '📎'} {cls.topic}
                        </h4>
                        <p className="text-xs font-bold text-slate-400 flex items-center gap-1 mt-1">
                          <Calendar className="w-3.5 h-3.5" />
                          Học ngày: {new Date(cls.date).toLocaleDateString('vi-VN')} {cls.time ? `• ${cls.time}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {cls.homeworkFile && (
                          <button
                            type="button"
                            onClick={() => handleDownloadHomework(cls)}
                            className="px-4 py-2 text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100/65 border border-sky-100 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <Download className="w-4 h-4" /> Tải đề bài
                          </button>
                        )}

                        {hasQuiz && !cls.studentQuizSubmission && (!isSelectedForSubmit || activeHomeworkFormType !== 'quiz') && (
                          <button
                            type="button"
                            onClick={() => handleSelectHomeworkForSubmission(cls, 'quiz')}
                            className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                          >
                            <Send className="w-4 h-4" />
                            Làm bài trắc nghiệm
                          </button>
                        )}

                        {hasFile && !cls.studentSubmission && (!isSelectedForSubmit || activeHomeworkFormType !== 'file') && (
                          <button
                            type="button"
                            onClick={() => handleSelectHomeworkForSubmission(cls, 'file')}
                            className="px-4 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                          >
                            <Send className="w-4 h-4" />
                            Nộp bài tự luận/file
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Content / Submission Detail / Feedback */}
                    <div className="p-6 bg-slate-50/20 space-y-4">
                      {/* Teacher Feedback if graded */}
                      {cls.teacherFeedback && (
                        <div className="bg-emerald-50/40 border border-emerald-100/50 rounded-2xl p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <h5 className="text-xs font-black text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                              <Star className="w-4 h-4 text-emerald-600 fill-emerald-500" />
                              Đánh giá của giáo viên
                            </h5>
                            {cls.teacherFeedback.grade && (
                              <span className="px-3 py-1 bg-white border border-emerald-200 text-sm font-black rounded-xl text-emerald-800">
                                Điểm: {cls.teacherFeedback.grade}
                              </span>
                            )}
                          </div>
                          
                          {cls.teacherFeedback.comment && (
                            <p className="text-sm font-medium text-slate-700 whitespace-pre-wrap pl-1">
                              "{cls.teacherFeedback.comment}"
                            </p>
                          )}
                          
                          <div className="text-[10px] font-bold text-emerald-600/80 pl-1">
                            Nhận xét lúc {new Date(cls.teacherFeedback.feedbackAt || '').toLocaleString('vi-VN')}
                          </div>
                        </div>
                      )}

                      {/* Your Submitted answers for standard homework */}
                      {cls.studentSubmission && !isSelectedForSubmit && (
                        <div className="border border-slate-100 rounded-2xl bg-white p-4 space-y-3 shadow-sm">
                          <h5 className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <Check className="w-4 h-4 text-sky-600" />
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
                                <FileText className="w-4 h-4 text-sky-600" />
                                <span className="text-xs font-bold text-slate-700 truncate max-w-[150px] sm:max-w-md">
                                  {cls.studentSubmission.file.name}
                                </span>
                              </div>
                              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                                {(cls.studentSubmission.file.size / 1024).toFixed(1)} KB
                              </span>
                            </div>
                          )}

                          <div className="text-[10px] font-bold text-slate-400">
                            Nộp lúc {new Date(cls.studentSubmission.submittedAt || '').toLocaleString('vi-VN')}
                          </div>
                        </div>
                      )}

                      {/* Display Completed Quiz & Score Details */}
                      {hasQuiz && cls.studentQuizSubmission && (
                        <div className="border border-slate-100 rounded-2xl bg-white p-5 space-y-4 shadow-sm">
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
                              const studentAnswer = cls.studentQuizSubmission?.answers?.[q.id];
                              const isCorrect = studentAnswer === q.correctOptionIndex;
                              return (
                                <div key={q.id} className={`p-4 rounded-xl border ${isCorrect ? 'bg-emerald-50/10 border-emerald-100' : 'bg-rose-50/10 border-rose-100'}`}>
                                  <p className="text-sm font-bold text-slate-800 flex gap-1.5">
                                    <span className="text-slate-400 font-extrabold">Câu {qIndex + 1}:</span>
                                    <span>{q.questionText}</span>
                                  </p>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                                    {q.options.map((opt, oIndex) => {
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
                            })}
                          </div>
                        </div>
                      )}

                      {/* Interactive submission form */}
                      {isSelectedForSubmit && (
                        <motion.div 
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="bg-white border border-sky-100 rounded-2xl p-5 space-y-4 shadow-sm"
                        >
                          <div className="flex items-center justify-between">
                            <h5 className="text-sm font-black text-slate-800 flex items-center gap-1.5">
                              <Send className="w-4 h-4 text-sky-600" />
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
                                const selectedOpt = quizAnswers[q.id];
                                return (
                                  <div key={q.id} className="border border-slate-100 bg-slate-50/20 p-4 rounded-xl space-y-3">
                                    <p className="text-sm font-bold text-slate-800 flex gap-1.5">
                                      <span className="text-sky-600 font-extrabold">Câu {qIndex + 1}:</span>
                                      <span>{q.questionText}</span>
                                    </p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                      {q.options.map((opt, oIndex) => {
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
                                  </div>
                                );
                              })}

                              {fileError && (
                                <p className="text-xs font-bold text-rose-500 flex items-center gap-1">
                                  <AlertTriangle className="w-3.5 h-3.5" /> {fileError}
                                </p>
                              )}

                              <div className="flex justify-end pt-2">
                                <Button
                                  onClick={() => handleSubmitQuiz(cls)}
                                  disabled={submittingAnswer}
                                  className="rounded-xl px-5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  {submittingAnswer ? 'Đang chấm điểm...' : 'Nộp bài trắc nghiệm'}
                                </Button>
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

                              {/* Upload Section */}
                              <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-500 flex items-center gap-1">
                                  <Paperclip className="w-3.5 h-3.5" />
                                  Đính kèm file lời giải (Word, PDF, ảnh... Max 2MB)
                                </label>

                                {!answerFile ? (
                                  <div
                                    onClick={() => fileInputRef.current?.click()}
                                    className="border-2 border-dashed border-sky-100 hover:border-sky-300 rounded-xl p-4 bg-sky-50/10 hover:bg-sky-50/30 transition-all text-center cursor-pointer group"
                                  >
                                    <input
                                      type="file"
                                      ref={fileInputRef}
                                      onChange={e => {
                                        const file = e.target.files?.[0];
                                        if (file) handleFileChange(file);
                                      }}
                                      className="hidden"
                                      accept=".doc,.docx,.pdf,.png,.jpg,.jpeg,.txt"
                                    />
                                    <div className="flex flex-col items-center justify-center gap-1">
                                      <Upload className="w-5 h-5 text-sky-500 group-hover:scale-110 transition-transform" />
                                      <p className="text-xs font-bold text-slate-600">Chọn file hoặc kéo thả vào đây</p>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="bg-sky-50/35 border border-sky-100 rounded-xl p-3 flex items-center justify-between">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <FileText className="w-4 h-4 text-sky-600 shrink-0" />
                                      <span className="text-xs font-bold text-slate-700 truncate max-w-[200px]">{answerFile.name}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className="text-[10px] font-semibold text-slate-400">
                                        {(answerFile.size / 1024).toFixed(1)} KB
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setAnswerFile(null)}
                                        className="text-rose-500 hover:bg-rose-50 p-1 rounded-lg transition-all cursor-pointer"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {fileError && (
                                  <p className="text-xs font-bold text-rose-500 flex items-center gap-1">
                                    <AlertTriangle className="w-3.5 h-3.5" /> {fileError}
                                  </p>
                                )}
                              </div>

                              <div className="flex justify-end pt-2">
                                <Button
                                  onClick={() => handleSubmitAnswer(cls)}
                                  disabled={submittingAnswer}
                                  className="rounded-xl px-5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  {submittingAnswer ? 'Đang nộp...' : 'Gửi bài làm'}
                                </Button>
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

        {/* Pagination Section */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 bg-white rounded-3xl border border-sky-50 shadow-sm">
            <div className="text-xs sm:text-sm text-slate-500">
              Hiển thị <span className="font-semibold text-slate-700">{((currentPage - 1) * CLASSES_PER_PAGE) + 1}</span> - <span className="font-semibold text-slate-700">{Math.min(currentPage * CLASSES_PER_PAGE, activePortalTab === 'history' ? sortedClasses.length : homeworkSessions.length)}</span> trong tổng số <span className="font-semibold text-slate-700">{activePortalTab === 'history' ? sortedClasses.length : homeworkSessions.length}</span> mục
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
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-4"
            onClick={() => setZoomedQr(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white p-6 rounded-3xl max-w-sm w-full relative shadow-2xl flex flex-col items-center"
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
      </AnimatePresence>
      
      <div className="mt-12 text-center text-slate-400 text-sm pb-8">
        Được gửi từ <span className="font-semibold text-slate-500">TutorFlow</span>
      </div>
    </div>
  );
}

function StudentNotificationBell({ tutorId, studentId }: { tutorId: string, studentId: string }) {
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
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/20 text-white font-bold flex items-center justify-center transition-all focus:outline-none focus:ring-2 focus:ring-white/50 focus:ring-offset-2 relative cursor-pointer outline-none"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white rounded-full text-[10px] font-extrabold flex items-center justify-center border border-white animate-bounce">
            {unreadCount}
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
            className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-sky-100 overflow-hidden z-50 flex flex-col origin-top-right transform text-left"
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

            <div className="max-h-96 overflow-y-auto divide-y divide-slate-50">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
                  <BellOff className="w-8 h-8 text-slate-300 animate-pulse" />
                  <p className="text-xs font-medium">Chưa có thông báo nào!</p>
                </div>
              ) : (
                notifications.map((n) => {
                  const dateStr = n.timestamp ? new Date(n.timestamp).toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'}) + ' ' + new Date(n.timestamp).toLocaleDateString('vi-VN') : '';
                  return (
                    <div key={n.id} className={`p-4 transition-colors hover:bg-slate-50/60 flex flex-col gap-1.5 relative group ${!n.read ? 'bg-sky-50/10' : ''}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          <span className={`w-2 h-2 mt-1.5 rounded-full shrink-0 ${!n.read ? 'bg-sky-500 animate-pulse' : 'bg-slate-300'}`} />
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
                              onClick={() => handleMarkAsRead(n.id)}
                              className="p-1 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded transition-colors cursor-pointer border-none bg-transparent outline-none flex items-center justify-center"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            title="Xóa thông báo"
                            onClick={() => handleDeleteNotification(n.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer border-none bg-transparent outline-none flex items-center justify-center"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-600 font-medium leading-relaxed pl-4">
                        {n.message}
                      </div>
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
