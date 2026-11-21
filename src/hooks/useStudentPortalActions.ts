import React, { useState, useEffect, useRef, useMemo } from 'react';
import { doc, collection, updateDoc, addDoc } from 'firebase/firestore';
import { toast } from 'sonner';
import { db } from '../firebase';
import { Student, ClassSession, PaymentSettings, compareClassesDescending } from '../types';
import { isSlotOwnedByStudent } from '../services/bookingService';
import { getStudentBookingWindow } from '../utils/bookingScheduleUtils';
import { BookingSystemConfig, TimeSlot } from '../types/booking';
import { prepareStudentPortalUrlForHomeScreenPin } from '../utils/studentPortalPwa';
import {
  PortalTabType,
  STUDENT_PORTAL_TAB_ORDER,
  getVietQrBankId,
  buildStudentTransferNote,
  sanitizeForFirestore,
} from '../components/student-portal/StudentPortalUtils';
import {
  downloadStudentHomeworkFile,
  createStudentTutorNotification,
  uploadStudentChunkedAnswerFile,
  gradeStudentQuizSubmission,
  saveAutoDraftSubmission,
} from '../components/student-portal/studentHomeworkActions';
import {
  gradeQuizSubmissionViaServer,
  ProtectedQuizQuestion,
} from '../utils/quizSecurityUtils';
import { QR_SESSION_SECONDS, STUDENT_CLASSES_PER_PAGE } from './useStudentPortalSync';

interface UseStudentPortalActionsParams {
  tutorId: string;
  studentId: string;
  student: Student | null;
  setStudent: React.Dispatch<React.SetStateAction<Student | null>>;
  classes: ClassSession[];
  setClasses: React.Dispatch<React.SetStateAction<ClassSession[]>>;
  paymentSettings: PaymentSettings | null;
  studentFullName: string;
  qrNonce: number;
  setQrNonce: React.Dispatch<React.SetStateAction<number>>;
  setIsQrExpired: React.Dispatch<React.SetStateAction<boolean>>;
  setIsQrRefreshing: React.Dispatch<React.SetStateAction<boolean>>;
  qrSecondsRef: React.MutableRefObject<number>;
  setPendingNotification: React.Dispatch<React.SetStateAction<any>>;
  bookingConfig: BookingSystemConfig;
  currentBookingTime: Date;
  tutorSlots: TimeSlot[];
  activePortalTab: PortalTabType;
  setActivePortalTab: (
    newTab: PortalTabType | ((prev: PortalTabType) => PortalTabType),
    pushHistory?: boolean
  ) => void;
  currentPage: number;
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  isThemeSettingsOpen: boolean;
  deferredPrompt: any;
  setDeferredPrompt: React.Dispatch<React.SetStateAction<any>>;
  setShowInstallGuide: React.Dispatch<React.SetStateAction<boolean>>;
  setIsStandalonePwa: React.Dispatch<React.SetStateAction<boolean>>;
  selectedHomeworkId: string | null;
  setSelectedHomeworkId: React.Dispatch<React.SetStateAction<string | null>>;
  activeHomeworkFormType: 'file' | 'quiz' | null;
  setActiveHomeworkFormType: React.Dispatch<React.SetStateAction<'file' | 'quiz' | null>>;
}

export function useStudentPortalActions({
  tutorId,
  studentId,
  student,
  setStudent,
  classes,
  setClasses,
  paymentSettings,
  studentFullName,
  qrNonce,
  setQrNonce,
  setIsQrExpired,
  setIsQrRefreshing,
  qrSecondsRef,
  setPendingNotification,
  bookingConfig,
  currentBookingTime,
  tutorSlots,
  activePortalTab,
  setActivePortalTab,
  currentPage,
  setCurrentPage,
  isThemeSettingsOpen,
  deferredPrompt,
  setDeferredPrompt,
  setShowInstallGuide,
  setIsStandalonePwa,
  selectedHomeworkId,
  setSelectedHomeworkId,
  activeHomeworkFormType,
  setActiveHomeworkFormType,
}: UseStudentPortalActionsParams) {
  const [showFee, setShowFee] = useState(false);
  const [zoomedQr, setZoomedQr] = useState(false);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showWeeklyScheduleModal, setShowWeeklyScheduleModal] = useState(false);
  const [modalScheduleWeekFilter, setModalScheduleWeekFilter] = useState<'current' | 'target'>(
    'current'
  );
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const [expandedHomeworkIds, setExpandedHomeworkIds] = useState<Record<string, boolean>>({});

  const [answerText, setAnswerText] = useState('');
  const [answerFile, setAnswerFile] = useState<{
    name: string;
    type: string;
    size: number;
    data: string;
  } | null>(null);
  const [answerAudio, setAnswerAudio] = useState<{
    name: string;
    size: number;
    data: string;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<{ [questionId: string]: number | string }>({});
  const [fileError, setFileError] = useState('');
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>(
    'idle'
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isSavingRef = useRef(false);
  const classesRef = useRef(classes);
  classesRef.current = classes;
  const lastSavedDraftSignatureRef = useRef<string>('');
  const studentTouchStartRef = useRef<{ x: number; y: number; time: number; valid: boolean }>({
    x: 0,
    y: 0,
    time: 0,
    valid: false,
  });

  useEffect(() => {
    if (!selectedHomeworkId) {
      lastSavedDraftSignatureRef.current = '';
      setAutoSaveStatus('idle');
      return;
    }
    const cls = classesRef.current.find((c) => c.id === selectedHomeworkId);
    if (!cls) return;

    const isQuiz = !!cls.homeworkQuiz && cls.homeworkQuiz.length > 0;
    if (isQuiz) {
      if (cls.studentQuizSubmission && !cls.studentQuizSubmission.isDraft) return;
    } else {
      if (cls.studentSubmission && !cls.studentSubmission.isDraft) return;
    }

    if (!isQuiz && !answerText.trim() && !answerFile && !answerAudio) return;
    if (isQuiz && Object.keys(quizAnswers).length === 0) return;

    const draftSignature = JSON.stringify({
      id: selectedHomeworkId,
      isQuiz,
      text: isQuiz ? '' : answerText,
      quiz: isQuiz ? quizAnswers : null,
      file: answerFile ? `${answerFile.name}:${answerFile.size}` : null,
      audio: answerAudio ? `${answerAudio.name}:${answerAudio.size}` : null,
    });

    if (draftSignature === lastSavedDraftSignatureRef.current) {
      return;
    }

    const timer = setTimeout(async () => {
      if (isSavingRef.current) return;
      const latestCls = classesRef.current.find((c) => c.id === selectedHomeworkId);
      if (!latestCls) return;

      isSavingRef.current = true;
      setAutoSaveStatus('saving');
      try {
        const result = await saveAutoDraftSubmission(
          tutorId,
          latestCls,
          answerText,
          quizAnswers,
          answerFile,
          answerAudio
        );
        lastSavedDraftSignatureRef.current = draftSignature;
        if (result.type === 'quiz') {
          setClasses((prev) =>
            prev.map((c) =>
              c.id === latestCls.id ? { ...c, studentQuizSubmission: result.quizSubmission } : c
            )
          );
        } else {
          setClasses((prev) =>
            prev.map((c) =>
              c.id === latestCls.id ? { ...c, studentSubmission: result.submission } : c
            )
          );
        }
        setAutoSaveStatus('saved');
        setTimeout(() => setAutoSaveStatus((prev) => (prev === 'saved' ? 'idle' : prev)), 2500);
      } catch (err) {
        console.error('Error auto-saving draft:', err);
        setAutoSaveStatus('error');
      } finally {
        isSavingRef.current = false;
      }
    }, 2200);

    return () => clearTimeout(timer);
  }, [answerText, quizAnswers, selectedHomeworkId, answerFile, answerAudio, tutorId, setClasses]);

  const bookingWindow = useMemo(
    () => getStudentBookingWindow(currentBookingTime, bookingConfig),
    [currentBookingTime, bookingConfig]
  );

  const studentAliases = useMemo(
    () =>
      Array.from(
        new Set(
          [
            student?.name,
            studentFullName,
            student?.firstName,
            student?.lastName,
            student?.classCode,
            student?.phone,
            student?.id,
            studentId,
          ].filter(Boolean) as string[]
        )
      ),
    [student, studentFullName, studentId]
  );

  const studentBookedSlots = useMemo(() => {
    if (!student) return [];
    return tutorSlots.filter(
      (s) =>
        s.status === 'booked' &&
        isSlotOwnedByStudent(s, studentId, studentFullName, { aliases: studentAliases })
    );
  }, [tutorSlots, studentId, studentFullName, studentAliases, student]);

  const completedHomeworkCount = useMemo(
    () =>
      classes.filter(
        (c) =>
          (c.studentSubmission && !c.studentSubmission.isDraft) ||
          (c.studentQuizSubmission && !c.studentQuizSubmission.isDraft)
      ).length,
    [classes]
  );

  const totalHomeworkCount = useMemo(
    () =>
      classes.filter((c) => c.homeworkFile || (c.homeworkQuiz && c.homeworkQuiz.length > 0))
        .length || 1,
    [classes]
  );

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
      .reduce((sum, c) => {
        if (c.type === 'exam_solve') return sum + (Number(c.examPrice) || 0);
        return sum + (c.duration !== undefined ? Number(c.duration) : 1) * (student.fee || 0);
      }, 0);
  }, [classes, student]);

  const getTransferNote = (suffix?: string) =>
    buildStudentTransferNote(paymentSettings, student, studentFullName, suffix);

  const handleRefreshQr = (isAuto = false) => {
    setIsQrRefreshing(true);
    setQrNonce(Date.now());
    qrSecondsRef.current = QR_SESSION_SECONDS;
    setIsQrExpired(false);
    toast[isAuto ? 'info' : 'success'](
      isAuto
        ? 'Đã tự động cập nhật mã QR động bảo mật mới!'
        : 'Đã làm mới mã QR động thành công!'
    );
    setTimeout(() => setIsQrRefreshing(false), 400);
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
      const unpaidClasses = classes.filter((c) => !c.isPaid);
      const classIds = unpaidClasses.map((c) => c.id);
      const notificationData = {
        studentId,
        studentName: studentFullName || 'Học viên',
        type: 'payment',
        message: `${studentFullName || 'Học viên'} đã báo chuyển khoản học phí số tiền ${new Intl.NumberFormat(
          'vi-VN',
          { style: 'currency', currency: 'VND' }
        ).format(unpaidTotal || 0)} cho ${unpaidClassesCount} buổi học.`,
        amount: unpaidTotal || 0,
        transferNote: getTransferNote() || 'THANH TOAN',
        timestamp: new Date().toISOString(),
        status: 'pending',
        classesCount: Number(unpaidClassesCount) || 0,
        classIds: classIds || [],
      };
      const docRef = await addDoc(
        collection(db, `users/${tutorId}/notifications`),
        notificationData
      );
      setPendingNotification({ id: docRef.id, ...notificationData });
      toast.success('Đã gửi thông báo chuyển khoản học phí thành công tới giáo viên!');
    } catch (err: any) {
      console.error('Error confirming payment:', err);
      toast.error('Gửi thông báo thất bại: ' + (err?.message || String(err)));
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleInstallClick = async () => {
    prepareStudentPortalUrlForHomeScreenPin(tutorId, studentId, studentFullName || student?.name);
    if (deferredPrompt) {
      deferredPrompt.prompt();
      try {
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
          setDeferredPrompt(null);
          setIsStandalonePwa(true);
          toast.success('Đang ghim Cổng Học Viên vào màn hình chính!');
        }
      } catch (err) {
        console.error('PWA Installation failed', err);
      }
    } else {
      setShowInstallGuide(true);
    }
  };

  const homeworkSessions = useMemo(
    () =>
      classes.filter(
        (cls) =>
          (!!cls.homeworkFile ||
            (!!cls.homeworkQuiz && cls.homeworkQuiz.length > 0) ||
            (!!cls.homework && cls.homework.trim().length > 0)) &&
          !cls.isHomeworkDraft
      ),
    [classes]
  );

  const filteredClasses = useMemo(
    () =>
      sortedClasses.filter(
        (cls) =>
          cls.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
          cls.date.includes(searchQuery)
      ),
    [sortedClasses, searchQuery]
  );

  const totalPages =
    activePortalTab === 'history'
      ? Math.ceil(filteredClasses.length / STUDENT_CLASSES_PER_PAGE)
      : Math.ceil(homeworkSessions.length / STUDENT_CLASSES_PER_PAGE);

  const paginatedClasses = filteredClasses.slice(
    (currentPage - 1) * STUDENT_CLASSES_PER_PAGE,
    currentPage * STUDENT_CLASSES_PER_PAGE
  );
  const paginatedHomework = homeworkSessions.slice(
    (currentPage - 1) * STUDENT_CLASSES_PER_PAGE,
    currentPage * STUDENT_CLASSES_PER_PAGE
  );
  const pendingHomeworkBadgeCount = homeworkSessions.filter(
    (c) => !c.studentSubmission && !c.studentQuizSubmission
  ).length;

  const handleUpdateStudentFromPortal = async (updated: Student) => {
    setStudent(updated);
    if (tutorId && studentId) {
      try {
        await updateDoc(
          doc(db, `users/${tutorId}/students`, studentId),
          JSON.parse(JSON.stringify(updated))
        );
      } catch (e) {
        console.error('Error updating student from portal:', e);
      }
    }
  };

  const handleDownloadHomework = (cls: ClassSession) =>
    downloadStudentHomeworkFile(
      tutorId,
      cls,
      (p) => setDownloadProgress(p ?? 0),
      setDownloadingFileId
    );

  const handleFileChange = (file: File) => {
    setFileError('');
    if (file.size > 50 * 1024 * 1024) {
      setFileError('File vượt quá giới hạn 50MB. Vui lòng tải lên file nhỏ hơn.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAnswerFile({ name: file.name, type: file.type, size: file.size, data: reader.result });
      } else {
        setFileError('Đọc file thất bại. Vui lòng thử lại.');
      }
    };
    reader.onerror = () => setFileError('Đọc file thất bại. Vui lòng thử lại.');
    reader.readAsDataURL(file);
  };

  const handleSelectHomeworkForSubmission = (cls: ClassSession, type: 'file' | 'quiz') => {
    setSelectedHomeworkId(cls.id);
    setActiveHomeworkFormType(type);
    if (type === 'quiz' && cls.homeworkQuiz) {
      const initial: { [key: string]: number | string } = {};
      cls.homeworkQuiz.forEach((q) => {
        const qType = q.type || 'multiple-choice';
        if (qType === 'cloze') {
          initial[q.id] = cls.studentQuizSubmission?.answers?.[q.id] ?? '{}';
        } else if (['fill-blank', 'essay', 'audio', 'ordering', 'listen-fill'].includes(qType)) {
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
      setActivePortalTab('homework');
    }
    setFileError('');
  };

  const handleSubmitAnswer = async (cls: ClassSession, isDraft: boolean = false) => {
    if (!isDraft && !answerText.trim() && !answerFile && !answerAudio) {
      setFileError('Vui lòng điền câu trả lời, ghi âm hoặc đính kèm file bài làm.');
      return;
    }

    setSubmittingAnswer(true);
    try {
      const classRef = doc(db, `users/${tutorId}/classes`, cls.id);
      const { savedFile, toastId } = await uploadStudentChunkedAnswerFile(
        tutorId,
        cls.id,
        answerFile,
        setUploadProgress
      );

      const submission: any = {
        text: answerText.trim(),
        submittedAt: new Date().toISOString(),
        isDraft,
        audio: answerAudio || null,
        ...(savedFile ? { file: savedFile } : {}),
      };

      await updateDoc(classRef, { studentSubmission: sanitizeForFirestore(submission) });
      if (toastId) toast.dismiss(toastId);

      setClasses((prev) =>
        prev.map((c) => (c.id === cls.id ? { ...c, studentSubmission: submission } : c))
      );
      setSelectedHomeworkId(null);
      setActiveHomeworkFormType(null);
      setAnswerText('');
      setAnswerFile(null);
      setAnswerAudio(null);
      toast.success(isDraft ? 'Đã lưu bản nháp thành công!' : 'Đã nộp bài thành công!');

      // Gửi thông báo cho giáo viên ở nền để không làm chậm thao tác đóng form
      void createStudentTutorNotification(
        tutorId,
        studentId,
        student?.name || 'Học sinh',
        cls,
        isDraft ? 'homework_draft' : 'homework_submit',
        !!answerFile
      );
    } catch (err: any) {
      console.error('Error submitting answer:', err);
      let errMsg = err?.message || '';
      if (!errMsg && typeof err === 'object') {
        try {
          errMsg = JSON.stringify(err);
        } catch {}
      }
      setFileError('Có lỗi xảy ra khi xử lý: ' + (errMsg || 'Vui lòng thử lại.'));
    } finally {
      setSubmittingAnswer(false);
      setUploadProgress(null);
    }
  };

  const handleSubmitQuiz = async (cls: ClassSession, isDraft: boolean = false) => {
    if (!cls.homeworkQuiz || submittingAnswer) return;
    setSubmittingAnswer(true);
    setFileError('');
    try {
      const classRef = doc(db, `users/${tutorId}/classes`, cls.id);
      let quizSubmission: any;
      let autoFeedback: any = null;
      let revealedQuestions: any[] | null = null;

      if (isDraft) {
        const safeAnswers = Object.fromEntries(
          Object.entries(quizAnswers).filter(([_, v]) => v !== undefined)
        );
        quizSubmission = {
          answers: safeAnswers,
          submittedAt: new Date().toISOString(),
          score: 'Bản nháp',
          isDraft: true,
        };
      } else {
        const hasSealedQuestions = cls.homeworkQuiz.some((q) => {
          const pq = q as ProtectedQuizQuestion;
          return (
            Boolean(pq.serverVaultToken) &&
            typeof q.correctOptionIndex !== 'number' &&
            !q.correctText &&
            (!Array.isArray(q.clozeAnswers) || q.clozeAnswers.length === 0)
          );
        });

        if (hasSealedQuestions) {
          const safeAnswers: Record<string, number | string> = Object.fromEntries(
            Object.entries(quizAnswers).filter(
              (entry): entry is [string, number | string] => entry[1] !== undefined
            )
          );
          const serverGrade = await gradeQuizSubmissionViaServer(
            cls.homeworkQuiz as ProtectedQuizQuestion[],
            safeAnswers,
            cls.id,
            studentId
          );
          quizSubmission = {
            answers: safeAnswers,
            submittedAt: new Date().toISOString(),
            score: serverGrade.scoreStr,
            isDraft: false,
            serverGradingSignature: serverGrade.serverGradingSignature,
          };
          autoFeedback = {
            comment: serverGrade.commentStr,
            grade: serverGrade.scoreStr,
            feedbackAt: new Date().toISOString(),
            isAutoGraded: true,
          };
          if (Array.isArray(serverGrade.revealedQuestions) && serverGrade.revealedQuestions.length > 0) {
            revealedQuestions = serverGrade.revealedQuestions;
          }
        } else {
          const graded = gradeStudentQuizSubmission(cls, quizAnswers);
          quizSubmission = graded.quizSubmission;
          autoFeedback = graded.autoFeedback;
        }
      }

      const updateData: any = { studentQuizSubmission: quizSubmission };
      if (autoFeedback) updateData.teacherFeedback = autoFeedback;
      if (revealedQuestions) updateData.homeworkQuiz = revealedQuestions;

      await updateDoc(classRef, sanitizeForFirestore(updateData));

      setClasses((prev) =>
        prev.map((c) =>
          c.id === cls.id
            ? {
                ...c,
                studentQuizSubmission: quizSubmission,
                ...(autoFeedback ? { teacherFeedback: autoFeedback } : {}),
                ...(revealedQuestions ? { homeworkQuiz: revealedQuestions } : {}),
              }
            : c
        )
      );

      setSelectedHomeworkId(null);
      setActiveHomeworkFormType(null);
      toast.success(isDraft ? 'Đã lưu bản nháp thành công!' : 'Đã nộp bài thành công!');

      // Gửi thông báo cho giáo viên ở nền để không làm chậm trải nghiệm nộp bài
      void createStudentTutorNotification(
        tutorId,
        studentId,
        student?.name || 'Học sinh',
        cls,
        isDraft ? 'homework_draft' : 'homework_submit'
      );
    } catch (err: any) {
      console.error('Error submitting quiz answers:', err);
      setFileError(
        'Có lỗi xảy ra khi xử lý: ' +
          (err?.message || 'Vui lòng thử lại. Có thể do kích thước file ghi âm quá lớn.')
      );
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const handleWithdrawSubmission = async (cls: ClassSession, type: 'file' | 'quiz') => {
    try {
      const classRef = doc(db, `users/${tutorId}/classes`, cls.id);
      if (type === 'quiz' && cls.studentQuizSubmission) {
        const updatedSubmission = {
          ...cls.studentQuizSubmission,
          isDraft: true,
          score: 'Bản nháp',
        };
        await updateDoc(classRef, { studentQuizSubmission: updatedSubmission });
        setClasses((prev) =>
          prev.map((c) => (c.id === cls.id ? { ...c, studentQuizSubmission: updatedSubmission } : c))
        );
        toast.success('Đã rút lại bài trắc nghiệm! Bạn có thể chỉnh sửa và nộp lại.');
        handleSelectHomeworkForSubmission(cls, 'quiz');
      } else if (type === 'file' && cls.studentSubmission) {
        const updatedSubmission = { ...cls.studentSubmission, isDraft: true };
        await updateDoc(classRef, { studentSubmission: updatedSubmission });
        setClasses((prev) =>
          prev.map((c) => (c.id === cls.id ? { ...c, studentSubmission: updatedSubmission } : c))
        );
        toast.success('Đã rút lại bài nộp tự luận! Bạn có thể chỉnh sửa và nộp lại.');
        handleSelectHomeworkForSubmission(cls, 'file');
      }
    } catch (err: any) {
      console.error('Error withdrawing submission:', err);
      toast.error('Có lỗi khi rút bài nộp: ' + (err?.message || 'Vui lòng thử lại.'));
    }
  };

  const handleNavigateToHomework = (classId: string) => {
    setActivePortalTab('homework');
    const targetIndex = homeworkSessions.findIndex((s) => s.id === classId);
    if (targetIndex !== -1) {
      const targetPage = Math.floor(targetIndex / STUDENT_CLASSES_PER_PAGE) + 1;
      setCurrentPage(targetPage);
      setTimeout(() => {
        const element = document.getElementById(`homework-card-${classId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          element.classList.add('ring-4', 'ring-sky-500/50', 'transition-all', 'duration-500');
          setTimeout(() => element.classList.remove('ring-4', 'ring-sky-500/50'), 3000);
        }
      }, 300);
    }
  };

  const handleStudentTouchStart = (e: React.TouchEvent) => {
    if (
      selectedHomeworkId !== null ||
      activeHomeworkFormType !== null ||
      isThemeSettingsOpen ||
      showWeeklyScheduleModal ||
      e.touches.length !== 1
    ) {
      studentTouchStartRef.current.valid = false;
      return;
    }

    const touch = e.touches[0];
    let curr = touch.target as HTMLElement | null;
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
      if (
        curr.scrollWidth > curr.clientWidth + 8 &&
        (getComputedStyle(curr).overflowX === 'auto' ||
          getComputedStyle(curr).overflowX === 'scroll')
      ) {
        studentTouchStartRef.current.valid = false;
        return;
      }
      curr = curr.parentElement;
    }

    studentTouchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
      valid: true,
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

    if (
      deltaTime <= 800 &&
      Math.abs(deltaX) > 65 &&
      Math.abs(deltaX) > Math.abs(deltaY) * 1.5
    ) {
      const currentIndex = STUDENT_PORTAL_TAB_ORDER.indexOf(activePortalTab);
      if (currentIndex === -1) return;

      if (deltaX < -65 && currentIndex < STUDENT_PORTAL_TAB_ORDER.length - 1) {
        const nextTab = STUDENT_PORTAL_TAB_ORDER[currentIndex + 1];
        setActivePortalTab(nextTab);
        setCurrentPage(1);
        if (nextTab === 'payment') setShowFee(true);
      } else if (deltaX > 65 && currentIndex > 0) {
        const prevTab = STUDENT_PORTAL_TAB_ORDER[currentIndex - 1];
        setActivePortalTab(prevTab);
        setCurrentPage(1);
        if (prevTab === 'payment') setShowFee(true);
      }
    }
  };

  return {
    showFee,
    setShowFee,
    zoomedQr,
    setZoomedQr,
    submittingPayment,
    searchQuery,
    setSearchQuery,
    showWeeklyScheduleModal,
    setShowWeeklyScheduleModal,
    modalScheduleWeekFilter,
    setModalScheduleWeekFilter,
    downloadingFileId,
    downloadProgress,
    expandedHomeworkIds,
    setExpandedHomeworkIds,
    answerText,
    setAnswerText,
    answerFile,
    setAnswerFile,
    answerAudio,
    setAnswerAudio,
    isDragging,
    setIsDragging,
    quizAnswers,
    setQuizAnswers,
    fileError,
    setFileError,
    submittingAnswer,
    uploadProgress,
    autoSaveStatus,
    fileInputRef,
    bookingWindow,
    studentAliases,
    studentBookedSlots,
    completedHomeworkCount,
    totalHomeworkCount,
    sortedClasses,
    unpaidTotal,
    getTransferNote,
    handleRefreshQr,
    downloadQrCode,
    handleConfirmPayment,
    handleInstallClick,
    homeworkSessions,
    filteredClasses,
    totalPages,
    paginatedClasses,
    paginatedHomework,
    pendingHomeworkBadgeCount,
    handleUpdateStudentFromPortal,
    handleDownloadHomework,
    handleFileChange,
    handleSelectHomeworkForSubmission,
    handleSubmitAnswer,
    handleSubmitQuiz,
    handleWithdrawSubmission,
    handleNavigateToHomework,
    handleStudentTouchStart,
    handleStudentTouchEnd,
  };
}
