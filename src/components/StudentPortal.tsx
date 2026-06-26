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
  Camera, Smile, Sparkles
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend 
} from 'recharts';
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
  const [showFee, setShowFee] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [zoomedQr, setZoomedQr] = useState(false);
  const [pendingNotification, setPendingNotification] = useState<any>(null);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [activePortalTab, setActivePortalTab] = useState<'history' | 'homework'>('history');
  
  // Custom states matching Dong Thap University portal features
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('HK3 (2025 - 2026)');
  const [selectedCourseSemester, setSelectedCourseSemester] = useState('HK3 (2025 - 2026)');
  const [showStudentDetailsModal, setShowStudentDetailsModal] = useState(false);
  const [showWeeklyScheduleModal, setShowWeeklyScheduleModal] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [avatarStyle, setAvatarStyle] = useState('avataaars');
  const [selectedAvatarUrl, setSelectedAvatarUrl] = useState('');
  const [seedList, setSeedList] = useState(['Felix', 'Mimi', 'Jasper', 'Zoey', 'Coco', 'Oscar', 'Buster', 'Bella', 'Abby', 'Simba', 'Loki', 'Daisy']);

  const generateNewSeeds = () => {
    setSeedList(Array.from({length: 12}, () => Math.random().toString(36).substring(2, 8)));
  };

  useEffect(() => {
    if (showAvatarPicker && student) {
      setSelectedAvatarUrl(student.avatar?.startsWith('http') ? student.avatar : `https://api.dicebear.com/9.x/avataaars/svg?seed=${student.name || 'Felix'}`);
    }
  }, [showAvatarPicker, student]);
  const [notifications, setNotifications] = useState<any[]>([]);
  
  // Homework submission states
  const [selectedHomeworkId, setSelectedHomeworkId] = useState<string | null>(null);
  const [activeHomeworkFormType, setActiveHomeworkFormType] = useState<'file' | 'quiz' | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [answerFile, setAnswerFile] = useState<{ name: string, type: string, size: number, data: string } | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<{ [questionId: string]: number | string }>({});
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

  const updateStudentAvatar = async (newAvatar: string) => {
    try {
      const studentRef = doc(db, `users/${tutorId}/students/${studentId}`);
      await updateDoc(studentRef, { avatar: newAvatar });
      toast.success('Đã cập nhật ảnh đại diện mới!', {
        description: `Hình nền: ${newAvatar}`,
      });
    } catch (err) {
      console.error("Error updating student avatar:", err);
      toast.error('Không thể lưu ảnh đại diện mới');
    }
  };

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
  const homeworkSessions = classes.filter(cls => (!!cls.homeworkFile || (!!cls.homeworkQuiz && cls.homeworkQuiz.length > 0)) && !cls.isHomeworkDraft);

  // Filter classes based on search query for topics
  const filteredClasses = sortedClasses.filter(cls => 
    cls.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
    cls.date.includes(searchQuery)
  );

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
      const initial: { [key: string]: number | string } = {};
      cls.homeworkQuiz.forEach(q => {
        const qType = q.type || 'multiple-choice';
        if (qType === 'cloze') {
          initial[q.id] = cls.studentQuizSubmission?.answers?.[q.id] ?? '{}';
        } else {
          initial[q.id] = cls.studentQuizSubmission?.answers?.[q.id] ?? -1;
        }
      });
      setQuizAnswers(initial);
    } else {
      setAnswerText(cls.studentSubmission?.text || '');
      setAnswerFile(cls.studentSubmission?.file || null);
    }
    setFileError('');
  };

  const handleSubmitAnswer = async (cls: ClassSession, isDraft: boolean = false) => {
    if (!isDraft && !answerText.trim() && !answerFile) {
      setFileError('Vui lòng điền câu trả lời hoặc đính kèm file bài làm.');
      return;
    }

    setSubmittingAnswer(true);
    try {
      const classRef = doc(db, `users/${tutorId}/classes`, cls.id);
      
      const submission: any = {
        text: answerText.trim(),
        submittedAt: new Date().toISOString(),
        isDraft: isDraft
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

  return (
    <div className="min-h-screen bg-[#f0f4f9] pb-16 font-sans selection:bg-sky-200 text-slate-800">
      {/* 1. TUTORFLOW MODERN HEADER */}
      <header className="bg-white/90  border-b border-slate-200/80 sticky top-0 z-40 shadow-xs px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Logo & Platform Name */}
          <div className="flex items-center gap-2.5">
            <div className="bg-sky-500 text-white p-2 rounded-xl shadow-md shadow-sky-500/20">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div className="text-left">
              <span className="font-extrabold text-xl tracking-tight text-slate-900 bg-gradient-to-r from-slate-900 to-sky-600 bg-clip-text text-transparent">
                TutorFlow
              </span>
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block leading-none mt-0.5">
                Cổng thông tin học sinh
              </span>
            </div>
          </div>

          {/* Interactive Search Box */}
          <div className="relative max-w-md w-full md:mx-4">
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
              className="w-full pl-10 pr-4 py-2 bg-[#f1f5f9] border border-transparent rounded-full text-xs font-medium focus:outline-none focus:bg-white focus:border-sky-500 transition-all text-slate-700 placeholder-slate-400 shadow-inner"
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

          {/* Navigation Utilities & Profile */}
          <div className="flex items-center justify-between md:justify-end gap-4 shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
            {/* Trang chủ link */}
            <button 
              onClick={() => {
                setSearchQuery('');
                setActivePortalTab('history');
                setCurrentPage(1);
                toast.success('Đã làm mới về trang chủ');
              }}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-sky-600 transition-colors cursor-pointer bg-transparent border-none"
            >
              <Home className="w-4 h-4 text-slate-400" />
              <span>Trang chủ</span>
            </button>

            {/* News Bell count matching unread notifications */}
            <div className="flex items-center gap-1">
              <span className="text-xs font-bold text-slate-600 hidden sm:inline">Tin tức</span>
              <StudentNotificationBell tutorId={tutorId} studentId={studentId} />
            </div>

            {/* Student Dropdown / Profile */}
            <div 
              onClick={() => setShowStudentDetailsModal(true)}
              className="flex items-center gap-2 pl-2 border-l border-slate-200 cursor-pointer hover:opacity-80 transition-opacity"
              title="Click để xem thông tin chi tiết học sinh"
            >
              <div className="w-8 h-8 rounded-full bg-sky-100 border border-sky-200 flex items-center justify-center overflow-hidden font-bold text-sky-700 text-sm shadow-xs select-none">
                {student.avatar?.startsWith('http') ? (
                  <img src={student.avatar} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  student.avatar || (student.gender === 'Nữ' ? '👩‍🎓' : '👨‍🎓')
                )}
              </div>
              <div className="text-left hidden sm:block">
                <p className="text-[10px] font-semibold text-slate-400 leading-none">Học sinh</p>
                <p className="text-xs font-extrabold text-slate-800 leading-tight mt-0.5">{student.name}</p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </div>
          </div>

        </div>
      </header>

      {/* 2. MAIN BODY WRAPPER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6 mt-6">
        {/* TOP LAYOUT GRID: Left (Student Info), Right (3 Stacked Quick cards) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT COLUMN: Student Profile Detail Card */}
          <div className="lg:col-span-8 bg-white rounded-2xl p-6 shadow-xs border border-slate-200/80 text-left">
            <h2 className="text-slate-800 font-black text-base uppercase tracking-tight border-b border-slate-100 pb-3 mb-5 flex items-center gap-2">
              <span className="w-1.5 h-5 bg-sky-500 rounded-full"></span>
              Thông tin học sinh
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              
              {/* Photo & Trigger block */}
              <div className="md:col-span-4 flex flex-col items-center text-center">
                <div 
                  onClick={() => setShowAvatarPicker(true)}
                  className="w-32 h-40 rounded-2xl bg-gradient-to-b from-sky-50 to-white border-2 border-slate-200 overflow-hidden relative shadow-md flex flex-col items-center justify-center group cursor-pointer hover:border-sky-400 hover:shadow-lg hover:shadow-sky-500/5 transition-all duration-300"
                  title="Nhấp để thay đổi ảnh đại diện đáng yêu"
                >
                  <div className="absolute inset-0 bg-sky-600/0 group-hover:bg-sky-600/5 transition-colors duration-300"></div>
                  
                  {/* Styled avatar silhouette or avatar */}
                  <div className="text-6xl select-none filter drop-shadow-md transform group-hover:scale-110 transition-transform duration-300 w-full h-full flex items-center justify-center">
                    {student.avatar?.startsWith('http') ? (
                      <img src={student.avatar} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      student.avatar || (student.gender === 'Nữ' ? '👩‍🎓' : '👨‍🎓')
                    )}
                  </div>
                  
                  {/* Edit overlay */}
                  <div className="absolute bottom-2 right-2 bg-sky-500 text-white p-1.5 rounded-xl shadow-md transform translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                    <Camera className="w-3.5 h-3.5" />
                  </div>

                  <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-sky-600 bg-sky-50 border border-sky-100 px-1.5 py-0.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
                    Đổi ảnh đại diện
                  </span>
                </div>
                <div className="flex gap-2 mt-3 justify-center items-center">
                  <button
                    type="button"
                    onClick={() => setShowStudentDetailsModal(true)}
                    className="text-xs font-black text-slate-500 hover:text-sky-600 flex items-center gap-1 cursor-pointer transition-colors bg-transparent border-none"
                  >
                    <Eye className="w-4 h-4" /> Chi tiết
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => setShowAvatarPicker(true)}
                    className="text-xs font-black text-sky-600 hover:text-sky-700 flex items-center gap-1 cursor-pointer transition-colors bg-transparent border-none"
                  >
                    <Smile className="w-4 h-4" /> Đổi ảnh
                  </button>
                </div>
              </div>

              {/* Data table block */}
              <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-xs font-medium text-slate-600">
                <div className="space-y-1">
                  <p className="text-slate-400 font-semibold uppercase tracking-wider text-[9px]">Họ tên học sinh</p>
                  <p className="text-slate-900 font-extrabold text-sm">{student.name}</p>
                </div>

                <div className="space-y-1">
                  <p className="text-slate-400 font-semibold uppercase tracking-wider text-[9px]">Nghề nghiệp / Lớp học</p>
                  <p className="text-slate-800 font-bold">{student.occupation || '—'}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-slate-400 font-semibold uppercase tracking-wider text-[9px]">Giới tính</p>
                    <p className="text-slate-800 font-bold">{student.gender || 'Nam'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-slate-400 font-semibold uppercase tracking-wider text-[9px]">Năm sinh</p>
                    <p className="text-slate-800 font-bold">{student.birthYear || '—'}</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-slate-400 font-semibold uppercase tracking-wider text-[9px]">Trình độ hiện tại</p>
                  <p className="text-amber-800 font-extrabold bg-amber-50 px-2.5 py-0.5 rounded border border-amber-100/60 inline-block w-fit">
                    {student.currentLevel || '—'}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-slate-400 font-semibold uppercase tracking-wider text-[9px]">Mục tiêu đầu ra</p>
                  <p className="text-indigo-800 font-extrabold bg-indigo-50 px-2.5 py-0.5 rounded border border-indigo-100/60 inline-block w-fit">
                    {student.goal || '—'}
                  </p>
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <p className="text-slate-400 font-semibold uppercase tracking-wider text-[9px]">Lịch học cố định</p>
                  <p className="text-slate-800 font-bold text-xs flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-sky-500" />
                    {student.schedule || '—'}
                  </p>
                </div>
              </div>

            </div>
          </div>

          {/* RIGHT COLUMN: 3 Stacked Status Quick Cards */}
          <div className="lg:col-span-4 flex flex-col gap-4 text-left">
            
            {/* Card 1: Reminders */}
            <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-4 shadow-xs border border-slate-200/80 flex items-center justify-between hover:border-sky-200 transition-colors group">
              <div className="space-y-1 text-left">
                <p className="text-slate-400 font-bold uppercase tracking-wider text-[9px] leading-tight">Nhắc nhở mới, chưa xem</p>
                <p className="text-3xl font-black text-slate-800 leading-none">
                  {notifications.filter(n => !n.read).length}
                </p>
                <button
                  onClick={() => {
                    toast.info('Xem chi tiết các nhắc nhở tại chuông thông báo góc trên bên phải!');
                  }}
                  className="text-[10px] font-bold text-sky-600 hover:text-sky-800 text-left cursor-pointer transition-colors flex items-center gap-0.5 mt-2 bg-transparent border-none"
                >
                  Xem chi tiết →
                </button>
              </div>
              <div className="w-12 h-12 bg-[#f1f5f9] group-hover:bg-sky-50 rounded-full flex items-center justify-center shadow-xs transition-colors shrink-0">
                <Bell className="w-5 h-5 text-slate-500 group-hover:text-sky-600 transition-colors" />
              </div>
            </div>

            {/* Card 2: Schedule this week */}
            <div className="bg-[#e0f2fe]/60 rounded-2xl p-4 shadow-xs border border-sky-100/80 flex items-center justify-between hover:bg-[#e0f2fe]/90 transition-colors group">
              <div className="space-y-1 text-left">
                <p className="text-sky-700 font-bold uppercase tracking-wider text-[9px] leading-tight">Lịch học trong tuần</p>
                <p className="text-3xl font-black text-sky-900 leading-none">{classesThisWeekCount}</p>
                <button
                  onClick={() => setShowWeeklyScheduleModal(true)}
                  className="text-[10px] font-bold text-sky-700 hover:text-sky-900 text-left cursor-pointer transition-colors flex items-center gap-0.5 mt-2 bg-transparent border-none"
                >
                  Xem chi tiết →
                </button>
              </div>
              <div className="w-12 h-12 bg-white/80 backdrop-blur-xl rounded-full flex items-center justify-center shadow-xs shrink-0">
                <Calendar className="w-5 h-5 text-sky-600" />
              </div>
            </div>

            {/* Card 3: Test schedule */}
            <div className="bg-[#fef3c7]/60 rounded-2xl p-4 shadow-xs border border-amber-100/80 flex items-center justify-between hover:bg-[#fef3c7]/90 transition-colors group">
              <div className="space-y-1 text-left">
                <p className="text-amber-800 font-bold uppercase tracking-wider text-[9px] leading-tight">Bài tập / Lịch thi chưa làm</p>
                <p className="text-3xl font-black text-amber-900 leading-none">{pendingExamsCount}</p>
                <button
                  onClick={() => {
                    setActivePortalTab('homework');
                    toast.success('Đã chuyển sang tab Bài tập về nhà!');
                  }}
                  className="text-[10px] font-bold text-amber-800 hover:text-amber-950 text-left cursor-pointer transition-colors flex items-center gap-0.5 mt-2 bg-transparent border-none"
                >
                  Xem chi tiết →
                </button>
              </div>
              <div className="w-12 h-12 bg-white/80 backdrop-blur-xl rounded-full flex items-center justify-center shadow-xs shrink-0">
                <Award className="w-5 h-5 text-amber-600" />
              </div>
            </div>

          </div>

        </div>

        {/* 3. CENTER BANNER: Thanh toán trực tuyến Option */}
        <div className="bg-white/80 backdrop-blur-xl rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <button
            type="button"
            onClick={() => {
              setShowPaymentDetails(!showPaymentDetails);
              if (!showPaymentDetails) {
                setShowFee(true);
              }
            }}
            className="w-full py-4 px-6 hover:bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-4 transition-all text-left cursor-pointer bg-transparent border-none"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#154398]/10 text-[#154398] rounded-xl flex items-center justify-center shadow-xs shrink-0">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-800 uppercase tracking-tight">Thanh toán học phí trực tuyến</h3>
                <p className="text-slate-500 text-xs">Xem thông báo đóng học phí và lấy mã chuyển khoản QR VietQR tự động nhanh nhất</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-lg border border-emerald-100">
                {unpaidClassesCount > 0 ? `Học phí chưa nộp: ${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(unpaidTotal)}` : 'Đã đóng đủ học phí'}
              </span>
              <span className="text-[#154398] font-bold text-xs uppercase tracking-wider flex items-center gap-1">
                {showPaymentDetails ? 'Thu nhỏ' : 'Mở cổng thanh toán'}
                <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${showPaymentDetails ? 'rotate-180' : ''}`} />
              </span>
            </div>
          </button>

          {/* Expanded Online Payment Details Accordion */}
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
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center text-left">
                    
                    {/* Information form */}
                    <div className="md:col-span-7 space-y-3.5">
                      <div className="flex items-center gap-2 text-[#154398]">
                        <ShieldCheck className="w-5 h-5 text-[#154398]" />
                        <span className="font-extrabold text-xs uppercase tracking-wider">Cổng VietQR Chuyển Khoản Trực Tuyến An Toàn</span>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed font-medium">
                        Quét mã QR bằng ứng dụng ngân hàng di động bất kỳ để tự động hóa điền STK, Số tiền học phí ({new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(unpaidTotal)}) và Nội dung chuyển khoản. Hoặc chuyển tay:
                      </p>

                      <div className="space-y-2 bg-white/80 backdrop-blur-xl p-4 rounded-xl border border-slate-200 shadow-inner">
                        <div className="flex items-center justify-between text-xs font-bold py-1 border-b border-slate-50">
                          <span className="text-slate-400">Ngân hàng</span>
                          <span className="text-slate-800 uppercase font-black">{paymentSettings.bankName}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs font-bold py-1 border-b border-slate-50">
                          <span className="text-slate-400">Số tài khoản</span>
                          <div className="flex items-center gap-1">
                            <span className="text-slate-800 font-mono tracking-wider font-extrabold text-sm">{paymentSettings.accountNo}</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(paymentSettings.accountNo || '');
                                toast.success('Đã sao chép số tài khoản!');
                              }}
                              className="p-1 text-sky-600 hover:bg-sky-50 rounded transition-colors cursor-pointer border-none bg-transparent"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-xs font-bold py-1 border-b border-slate-50">
                          <span className="text-slate-400">Chủ tài khoản</span>
                          <span className="text-slate-800 uppercase font-black">{paymentSettings.accountName}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs font-bold py-1 border-b border-slate-50">
                          <span className="text-slate-400">Số tiền học phí</span>
                          <span className="text-emerald-700 font-black text-sm">{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(unpaidTotal)}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs font-bold py-1">
                          <span className="text-slate-400">Nội dung CK</span>
                          <div className="flex items-center gap-1">
                            <span className="text-slate-800 font-mono bg-slate-100 px-2 py-0.5 rounded border border-slate-200 text-xs font-bold">{getTransferNote()}</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(getTransferNote());
                                toast.success('Đã sao chép nội dung chuyển khoản!');
                              }}
                              className="p-1 text-sky-600 hover:bg-sky-50 rounded transition-colors cursor-pointer border-none bg-transparent"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>

                    </div>

                    {/* QR Code column */}
                    <div className="md:col-span-5 flex flex-col items-center justify-center text-center">
                      <div className="bg-white/80 backdrop-blur-xl p-4 rounded-2xl border border-slate-200 shadow-md flex flex-col items-center max-w-[220px] w-full">
                        <div 
                          className="relative group cursor-zoom-in overflow-hidden rounded-lg w-full flex justify-center bg-slate-50"
                          onClick={() => setZoomedQr(true)}
                        >
                          <img
                            src={`https://img.vietqr.io/image/${getVietQrBankId(paymentSettings.bankId)}-${paymentSettings.accountNo}-${paymentSettings.qrTemplate}.png?${unpaidTotal > 0 ? `amount=${unpaidTotal}&` : ''}addInfo=${encodeURIComponent(getTransferNote())}&accountName=${encodeURIComponent(paymentSettings.accountName)}`}
                            alt="VietQR Payment Code"
                            className="w-40 h-40 object-contain transition-transform group-hover:scale-105 duration-200"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center text-white rounded-lg">
                            <Maximize2 className="w-5 h-5" />
                          </div>
                        </div>

                        <div className="mt-3 flex items-center gap-2 w-full">
                          <button
                            type="button"
                            onClick={() => setZoomedQr(true)}
                            className="flex-1 py-1.5 px-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-colors border border-slate-200 cursor-pointer"
                          >
                            <Maximize2 className="w-3 h-3" /> Phóng to
                          </button>
                          <button
                            type="button"
                            onClick={downloadQrCode}
                            className="flex-1 py-1.5 px-2 bg-[#10b981] hover:bg-emerald-100 text-[#064e3b] rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-colors border border-emerald-200 cursor-pointer"
                          >
                            <Download className="w-3 h-3" /> Tải về
                          </button>
                        </div>
                      </div>
                    </div>

                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center text-center p-8 bg-amber-50/60 rounded-2xl border border-dashed border-amber-200 w-full">
                    <AlertTriangle className="w-12 h-12 text-amber-500 mb-3 animate-bounce" />
                    <h3 className="text-sm font-extrabold text-amber-800 uppercase tracking-wider mb-1">Cấu hình thanh toán chưa hoàn thành</h3>
                    <p className="text-xs text-amber-700 max-w-lg leading-relaxed font-semibold">
                      Giáo viên/Tutor của bạn chưa kích hoạt tính năng thanh toán trực tuyến hoặc chưa điền thông tin tài khoản ngân hàng. Vui lòng liên hệ trực tiếp để hoàn thành học phí!
                    </p>
                  </div>
                )}

                {/* Submitting confirm notifications */}
                {paymentSettings && paymentSettings.enabled !== false && (
                  <div className="border-t border-slate-200 mt-6 pt-5 flex flex-col items-center text-center">
                    {pendingNotification ? (
                      <div className="bg-amber-50 border border-amber-200/50 rounded-2xl p-4 max-w-lg w-full flex items-start gap-3 text-left">
                        <Clock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5 animate-spin" />
                        <div>
                          <h4 className="text-xs font-extrabold text-amber-800 uppercase tracking-wider mb-1">Yêu cầu xác nhận đang được xử lý</h4>
                          <p className="text-xs text-amber-700 font-semibold">
                            Bạn đã báo chuyển khoản số tiền học phí <span className="font-bold">{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(pendingNotification.amount)}</span> thành công.
                          </p>
                          <p className="text-[11px] text-slate-500 mt-1 font-medium leading-relaxed">
                            Hệ thống đã chuyển thông tin tới Giáo viên. Vui lòng đợi trong giây lát khi giáo viên kiểm tra và cập nhật học phí!
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="max-w-lg w-full">
                        <p className="text-xs text-slate-400 font-medium mb-3">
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
          </AnimatePresence>
        </div>

        {/* Tab Selection */}
        <div className="flex bg-white/80 backdrop-blur-xl p-1.5 rounded-2xl border border-slate-100 shadow-sm max-w-md">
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
            className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-lg shadow-sky-900/5 border border-sky-50 overflow-hidden"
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
                  <div key={cls.id} className="bg-white/80 backdrop-blur-xl rounded-3xl border border-sky-50 shadow-lg shadow-sky-900/5 overflow-hidden">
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

                        {hasQuiz && (!cls.studentQuizSubmission || cls.studentQuizSubmission.isDraft) && (!isSelectedForSubmit || activeHomeworkFormType !== 'quiz') && (
                          <button
                            type="button"
                            onClick={() => handleSelectHomeworkForSubmission(cls, 'quiz')}
                            className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                          >
                            <Send className="w-4 h-4" />
                            {cls.studentQuizSubmission?.isDraft ? 'Tiếp tục làm bài' : 'Làm bài Online'}
                          </button>
                        )}

                        {hasFile && (!cls.studentSubmission || cls.studentSubmission.isDraft) && (!isSelectedForSubmit || activeHomeworkFormType !== 'file') && (
                          <button
                            type="button"
                            onClick={() => handleSelectHomeworkForSubmission(cls, 'file')}
                            className="px-4 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                          >
                            <Send className="w-4 h-4" />
                            {cls.studentSubmission?.isDraft ? 'Tiếp tục làm/nộp bài' : 'Nộp bài tự luận/file'}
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
                      {cls.studentSubmission && !cls.studentSubmission.isDraft && !isSelectedForSubmit && (
                        <div className="border border-slate-100 rounded-2xl bg-white/80 backdrop-blur-xl p-4 space-y-3 shadow-sm">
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
                              const qType = ['multiple-choice', 'fill-blank', 'cloze', 'essay'].includes(rawType) ? rawType : 'multiple-choice';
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
                              } else {
                                // Essay
                                return (
                                  <div key={q.id} className="p-4 rounded-xl border border-sky-100 bg-sky-50/5">
                                    <p className="text-sm font-bold text-slate-800 flex gap-1.5 mb-2">
                                      <span className="text-slate-400 font-extrabold">Câu {qIndex + 1} (Tự luận):</span>
                                      <span>{q.questionText}</span>
                                    </p>
                                    <div className="p-3 bg-white rounded-lg border border-slate-100 text-xs font-medium text-slate-700 whitespace-pre-wrap leading-relaxed">
                                      {String(studentAnswer || 'Chưa có câu trả lời')}
                                    </div>
                                    <div className="mt-2 text-[10px] font-bold text-sky-600 flex items-center gap-1">
                                      <span className="w-1.5 h-1.5 rounded-full bg-sky-500"></span>
                                      Giáo viên chấm điểm và nhận xét riêng cho phần tự luận này
                                    </div>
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
                                const rawType = q.type || 'multiple-choice';
                                const currentType = ['multiple-choice', 'fill-blank', 'cloze', 'essay'].includes(rawType) ? rawType : 'multiple-choice';
                                const selectedOpt = quizAnswers[q.id];
                                const currentTextValue = quizAnswers[q.id] || '';
                                return (
                                  <div key={q.id} className="border border-slate-100 bg-slate-50/20 p-4 rounded-xl space-y-3">
                                    <p className="text-sm font-bold text-slate-800 flex gap-1.5">
                                      <span className="text-sky-600 font-extrabold">Câu {qIndex + 1}:</span>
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
                                                        : 'bg-sky-50/70 text-sky-700 border-sky-100/60 font-extrabold'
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
                                  </div>
                                );
                              })}

                              {fileError && (
                                <p className="text-xs font-bold text-rose-500 flex items-center gap-1">
                                  <AlertTriangle className="w-3.5 h-3.5" /> {fileError}
                                </p>
                              )}

                              <div className="flex justify-end gap-2.5 pt-2">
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
                                  className="rounded-xl px-5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  {submittingAnswer ? 'Đang nộp...' : 'Nộp bài chính thức'}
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

                              <div className="flex justify-end gap-2.5 pt-2">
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
                                  className="rounded-xl px-5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  {submittingAnswer ? 'Đang nộp...' : 'Nộp bài chính thức'}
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
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 bg-white/80 backdrop-blur-xl rounded-3xl border border-sky-50 shadow-sm">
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
              initial={{ scale: 0.93, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.93, y: 15 }}
              className="bg-white rounded-2xl max-w-2xl w-full relative shadow-2xl border border-slate-200 overflow-hidden text-left flex flex-col my-8"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-slate-900 via-sky-800 to-sky-600 text-white p-5 flex items-center justify-between relative">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center border border-white/20">
                    <GraduationCap className="w-6 h-6 text-sky-300" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base tracking-tight uppercase">Hồ sơ học sinh chi tiết</h3>
                    <p className="text-[10px] text-sky-200 uppercase font-bold tracking-wider">Cổng thông tin học tập TutorFlow</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowStudentDetailsModal(false)}
                  className="p-1.5 hover:bg-white/10 text-white/80 hover:text-white rounded-full transition-colors border-none bg-transparent cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
                
                {/* Top overview row */}
                <div className="flex flex-col sm:flex-row items-center gap-5 pb-5 border-b border-slate-100">
                  <div 
                    onClick={() => {
                      setShowStudentDetailsModal(false);
                      setShowAvatarPicker(true);
                    }}
                    className="w-24 h-32 bg-slate-50 border border-slate-200 rounded-xl overflow-hidden flex items-center justify-center text-5xl shrink-0 shadow-xs relative cursor-pointer group hover:border-sky-400 transition-colors"
                    title="Click để đổi ảnh đại diện"
                  >
                    <div className="absolute inset-0 bg-sky-600/5 group-hover:bg-sky-600/10 transition-colors"></div>
                    <span className="select-none filter drop-shadow-sm transform group-hover:scale-105 transition-transform w-full h-full flex items-center justify-center">
                      {student.avatar?.startsWith('http') ? (
                        <img src={student.avatar} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        student.avatar || (student.gender === 'Nữ' ? '👩‍🎓' : '👨‍🎓')
                      )}
                    </span>
                    <span className="absolute bottom-1 right-1 bg-sky-500 text-white p-1 rounded-lg text-[8px] opacity-0 group-hover:opacity-100 transition-opacity">
                      <Camera className="w-2.5 h-2.5" />
                    </span>
                  </div>
                  
                  <div className="text-center sm:text-left space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <span className="px-2.5 py-1 bg-sky-100 text-sky-800 text-[9px] font-black uppercase rounded-md tracking-wider">
                        Đang theo học
                      </span>
                    </div>
                    <h4 className="text-xl font-black text-slate-800 leading-tight">{student.name}</h4>
                    <p className="text-xs text-slate-500 font-bold">{student.occupation || '—'}</p>
                  </div>
                </div>

                {/* Info grids */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-600">
                  
                  {/* Left Column: Academic block */}
                  <div className="space-y-4">
                    <h5 className="font-extrabold text-xs text-sky-600 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-1.5">
                      <span className="w-1 h-3.5 bg-sky-500 rounded-full"></span>
                      Lộ trình đào tạo
                    </h5>

                    <div className="space-y-3 font-medium">
                      <div className="flex justify-between py-1.5 border-b border-slate-50">
                        <span className="text-slate-400 font-semibold">Trạng thái</span>
                        <span className="text-emerald-700 font-bold">Đang học chính thức</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-slate-50">
                        <span className="text-slate-400 font-semibold">Vai trò</span>
                        <span className="text-slate-800 font-bold">Học sinh</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-slate-50">
                        <span className="text-slate-400 font-semibold">Lớp học / Nghề nghiệp</span>
                        <span className="text-slate-900 font-bold">{student.occupation || '—'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Personal & Goals block */}
                  <div className="space-y-4">
                    <h5 className="font-extrabold text-xs text-sky-600 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-1.5">
                      <span className="w-1 h-3.5 bg-sky-500 rounded-full"></span>
                      Thông tin cá nhân & Mục tiêu
                    </h5>

                    <div className="space-y-3 font-medium">
                      <div className="flex justify-between py-1.5 border-b border-slate-50">
                        <span className="text-slate-400 font-semibold">Giới tính</span>
                        <span className="text-slate-800 font-bold">{student.gender || 'Nam'}</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-slate-50">
                        <span className="text-slate-400 font-semibold">Năm sinh</span>
                        <span className="text-slate-800 font-bold">{student.birthYear || '—'}</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-slate-50">
                        <span className="text-slate-400 font-semibold">Trình độ hiện tại</span>
                        <span className="text-amber-800 font-extrabold bg-amber-50 px-2 py-0.5 rounded border border-amber-100">
                          {student.currentLevel || '—'}
                        </span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-slate-50">
                        <span className="text-slate-400 font-semibold">Mục tiêu đầu ra</span>
                        <span className="text-indigo-800 font-extrabold bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                          {student.goal || '—'}
                        </span>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Schedule & Notes */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2.5 text-slate-600">
                  <h6 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Lịch học & Phân bổ thời gian</h6>
                  <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-sky-600" />
                    Lịch học cố định: <span className="font-black text-sky-600">{student.schedule || 'Thứ 2, Thứ 4 (18:00 - 19:30)'}</span>
                  </p>
                  {student.notes && (
                    <div className="pt-2 border-t border-slate-200/60 text-xs text-slate-500 font-medium">
                      <span className="font-extrabold text-slate-700 block mb-0.5">Mô tả định hướng chương trình học tập:</span>
                      "{student.notes}"
                    </div>
                  )}
                </div>

              </div>

              {/* Modal Footer */}
              <div className="bg-slate-50 border-t border-slate-200 p-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowStudentDetailsModal(false)}
                  className="px-5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer border-none"
                >
                  Đóng hồ sơ
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* AVATAR PICKER MODAL */}
        {showAvatarPicker && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/65  z-[9999] flex items-center justify-center p-4"
            onClick={() => setShowAvatarPicker(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-white rounded-3xl max-w-3xl w-full relative shadow-2xl border border-slate-100 overflow-hidden text-left flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-sky-600 to-sky-500 text-white p-5 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="bg-white/10 p-2 rounded-xl border border-white/20">
                    <Smile className="w-5 h-5 text-sky-100" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base tracking-tight uppercase">Tạo Avatar Của Bạn</h3>
                    <p className="text-[10px] text-sky-100 uppercase font-bold tracking-wider">Cá nhân hóa hồ sơ học tập</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowAvatarPicker(false)}
                  className="w-8 h-8 rounded-full hover:bg-white/15 text-white flex items-center justify-center transition-colors border-none bg-transparent cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="flex flex-col md:flex-row h-[500px]">
                {/* Preview Panel */}
                <div className="w-full md:w-2/5 bg-slate-50 border-b md:border-b-0 md:border-r border-slate-200 flex flex-col items-center justify-center p-6">
                  <div className="w-48 h-48 rounded-full bg-white shadow-md border-4 border-white overflow-hidden mb-6 flex items-center justify-center relative">
                    {selectedAvatarUrl ? (
                      <img 
                        src={selectedAvatarUrl} 
                        alt="Preview" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-4xl text-slate-300">?</span>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      if (selectedAvatarUrl) {
                        updateStudentAvatar(selectedAvatarUrl);
                        setShowAvatarPicker(false);
                      }
                    }}
                    disabled={!selectedAvatarUrl}
                    className="w-full py-3 bg-sky-500 hover:bg-sky-600 disabled:bg-sky-300 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-md transition-colors cursor-pointer border-none"
                  >
                    Lưu Cập Nhật Avatar
                  </button>
                </div>

                {/* Builder Options Panel */}
                <div className="w-full md:w-3/5 flex flex-col h-full bg-white">
                  {/* Style Tabs */}
                  <div className="flex overflow-x-auto border-b border-slate-100 hide-scrollbar shrink-0">
                    {[
                      { id: 'avataaars', name: 'Người' },
                      { id: 'adventurer', name: 'Phiêu lưu' },
                      { id: 'fun-emoji', name: 'Dễ thương' },
                      { id: 'bottts', name: 'Robot' },
                      { id: 'micah', name: 'Nghệ thuật' }
                    ].map((style) => (
                      <button
                        key={style.id}
                        onClick={() => {
                          setAvatarStyle(style.id);
                          generateNewSeeds(); // generate new seeds when style changes to give fresh options
                        }}
                        className={`px-4 py-3 text-xs font-bold whitespace-nowrap transition-colors border-b-2 border-none cursor-pointer outline-none flex-1 ${avatarStyle === style.id ? 'border-sky-500 text-sky-600 bg-sky-50/50' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
                      >
                        {style.name}
                      </button>
                    ))}
                  </div>

                  {/* Seed Grid */}
                  <div className="p-4 overflow-y-auto flex-1 grid grid-cols-3 sm:grid-cols-4 gap-3 content-start">
                    {seedList.map(seed => {
                      const url = `https://api.dicebear.com/9.x/${avatarStyle}/svg?seed=${seed}`;
                      return (
                        <button
                          key={seed}
                          onClick={() => setSelectedAvatarUrl(url)}
                          className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer bg-transparent outline-none ${selectedAvatarUrl === url ? 'border-sky-500 bg-sky-50 ring-2 ring-sky-200 shadow-sm scale-105' : 'border-slate-200 hover:border-sky-300 hover:bg-slate-50'}`}
                        >
                          <img src={url} alt={seed} className="w-12 h-12 object-contain" />
                        </button>
                      );
                    })}
                  </div>

                  {/* Randomize Button */}
                  <div className="p-4 border-t border-slate-100 bg-slate-50 shrink-0">
                    <button
                      onClick={generateNewSeeds}
                      className="w-full py-2.5 bg-white border border-slate-200 hover:border-sky-300 hover:bg-sky-50 text-slate-700 font-bold rounded-xl shadow-sm transition-colors cursor-pointer text-sm flex items-center justify-center gap-2"
                    >
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      Tạo 12 lựa chọn ngẫu nhiên khác
                    </button>
                  </div>
                </div>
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
                  Lịch học của bạn được đồng bộ tự động dựa trên thời gian biểu đã đăng ký với giáo viên. Vui lòng tham gia đúng giờ để đạt kết quả tốt nhất!
                </div>

                <div className="space-y-3">
                  {/* General Schedule card */}
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between text-xs">
                    <div>
                      <p className="text-slate-400 font-bold uppercase tracking-wider text-[9px] mb-1">Hình thức giảng dạy</p>
                      <p className="text-slate-800 font-extrabold text-sm">Học trực tiếp (1 kèm 1)</p>
                    </div>
                    <span className="px-3 py-1 bg-sky-100 text-sky-800 font-bold rounded-lg border border-sky-200">
                      Active
                    </span>
                  </div>

                  {/* Day breakdown */}
                  <div className="divide-y divide-slate-100 border border-slate-200/60 rounded-xl overflow-hidden bg-white/80 backdrop-blur-xl">
                    <div className="p-3.5 flex items-center justify-between hover:bg-slate-50 text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-full bg-[#154398]/10 text-[#154398] flex items-center justify-center font-black">2</span>
                        <div>
                          <p className="font-bold text-slate-800">Thứ Hai hàng tuần</p>
                          <p className="text-[10px] text-slate-400 font-medium">Buổi học lý thuyết trọng tâm</p>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-extrabold text-[#154398]">{student.schedule ? student.schedule.split(',')[0] || '18:00 - 19:30' : '18:00 - 19:30'}</span>
                    </div>

                    <div className="p-3.5 flex items-center justify-between hover:bg-slate-50 text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-full bg-[#154398]/10 text-[#154398] flex items-center justify-center font-black">4</span>
                        <div>
                          <p className="font-bold text-slate-800">Thứ Tư hàng tuần</p>
                          <p className="text-[10px] text-slate-400 font-medium">Buổi học thực hành, sửa bài tập nâng cao</p>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-extrabold text-[#154398]">{student.schedule ? student.schedule.split(',')[1] || '18:00 - 19:30' : '18:00 - 19:30'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="bg-slate-50 border-t border-slate-200 p-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowWeeklyScheduleModal(false)}
                  className="px-5 py-2.5 bg-[#154398] hover:bg-blue-800 text-white text-xs font-bold rounded-xl transition-all cursor-pointer border-none"
                >
                  Xác nhận lịch học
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
            className="absolute right-0 mt-2 w-80 sm:w-96 bg-white/95 backdrop-blur-xl rounded-2xl shadow-xl border border-sky-100 overflow-hidden flex flex-col origin-top-right transform text-left"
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
                  return (
                    <div key={n.id} className={`p-4 transition-colors hover:bg-slate-50/60 flex flex-col gap-1.5 relative group ${!n.read ? 'bg-sky-50/10' : ''}`}>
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
