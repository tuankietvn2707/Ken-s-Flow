import { portalLoader, needsDetail } from '../lib/portalHomework';
import { commitSubmission, createAttachmentCache, prepareSubmission } from '../lib/homeworkSubmissions';
import { isQuizMarker } from '../lib/homeworkStorage';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { doc, collection, updateDoc, addDoc } from 'firebase/firestore';
import { toast } from 'sonner';
import { db } from '../firebase';
import { Student, ClassSession, PaymentSettings } from '../types';
import { isSlotOwnedByStudent } from '../services/bookingService';
import { getStudentBookingWindow } from '../utils/bookingScheduleUtils';
import { BookingSystemConfig, TimeSlot } from '../types/booking';
import { prepareStudentPortalUrlForHomeScreenPin } from '../utils/studentPortalPwa';
import { calculateSessionFee } from '../utils/financialCalculations';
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
  const loadHomework = useMemo(() => portalLoader(db, tutorId), [tutorId, studentId]);
  const [activeQuizClass, setActiveQuizClass] = useState<ClassSession | null>(null);
  const opening = useRef(false);
  const currentClasses = useRef(classes);
  useEffect(() => {
    currentClasses.current = classes;
    return () => { currentClasses.current = []; };
  }, [classes]);
  const formRef = useRef<{
    cls: ClassSession; kind: 'quiz' | 'file'; busy: boolean;
    cache: ReturnType<typeof createAttachmentCache>; queue: Promise<void>;
  } | null>(null);
  const fileRead = useRef(0);
  const studentTouchStartRef = useRef<{ x: number; y: number; time: number; valid: boolean }>({
    x: 0,
    y: 0,
    time: 0,
    valid: false,
  });

  function persistForm(form: NonNullable<typeof formRef.current>, draft: boolean, automatic: boolean) {
    const { kind, cache } = form;
    const key = kind === 'quiz' ? 'studentQuizSubmission' : 'studentSubmission';
    const run = async () => {
      if (automatic && (form.busy || form !== formRef.current)) return;
      const cls = form.cls;
      const submittedAt = new Date().toISOString();
      const input = kind === 'quiz'
        ? { answers:quizAnswers, submittedAt, score:'Bản nháp', isDraft:draft }
        : { text:answerText.trim(), submittedAt, isDraft:draft, file:answerFile, audio:answerAudio };
      const prepared = await prepareSubmission(db,tutorId,cls.id,kind,input,cache,
        automatic ? undefined : setUploadProgress);
      if (kind === 'quiz' && !draft) {
        if (!cls.homeworkQuiz?.length || isQuizMarker(cls.homeworkQuiz)) throw new Error('Chưa tải đủ đề.');
        const grade = await gradeQuizSubmissionViaServer(cls.homeworkQuiz as ProtectedQuizQuestion[],
          prepared.answers,cls.id,studentId);
        if (!grade.serverGradingSignature || !grade.scoreStr) throw new Error('Chưa nhận được điểm. Vui lòng thử lại.');
        prepared.score = grade.scoreStr;
        prepared.serverGradingSignature = grade.serverGradingSignature;
      }
      if (automatic && (form.busy || form !== formRef.current)) return;
      const saved = await commitSubmission(db,tutorId,cls,kind,sanitizeForFirestore(prepared));
      // Advance the expected revision even if the realtime listener is delayed.
      form.cls = {...cls, [key]:saved};
    };
    const result = form.queue.then(run);
    form.queue = result.catch(() => {});
    return result;
  }

  useEffect(() => {
    const form = formRef.current;
    if (!selectedHomeworkId || !form || !activeHomeworkFormType) {
      formRef.current = null;
      setActiveQuizClass(null);
      fileRead.current++;
      setAutoSaveStatus('idle');
      return;
    }
    if (form.kind !== activeHomeworkFormType || selectedHomeworkId !== form.cls.id || form.busy) return;
    const savedFileDraft = form.cls.studentSubmission;
    if (form.kind === 'file' && !answerText.trim() && !answerFile && !answerAudio) return;
    if (form.kind === 'file' && (savedFileDraft?.text || '') === answerText.trim() &&
        (savedFileDraft?.file ?? null) === answerFile && (savedFileDraft?.audio ?? null) === answerAudio) return;
    if (form.kind === 'quiz' && JSON.stringify(quizAnswers) === JSON.stringify(form.cls.studentQuizSubmission?.answers)) return;
    if (form.kind === 'quiz' && !Object.values(quizAnswers).some(v => v !== '' && v !== -1 && v !== '{}')) return;
    let current = true;
    setAutoSaveStatus('idle');
    const timer = setTimeout(async () => {
      if (form.busy) return;
      setAutoSaveStatus('saving');
      try {
        await persistForm(form,true,true);
        if (current && !form.busy) setAutoSaveStatus('saved');
      } catch (err) {
        if (current && !form.busy) setAutoSaveStatus('error');
      }
    },2200);
    return () => { current = false; clearTimeout(timer); };
  }, [answerText, quizAnswers, selectedHomeworkId, answerFile, answerAudio, tutorId, activeHomeworkFormType]);

  useEffect(() => {
    if (!selectedHomeworkId || (autoSaveStatus === 'saved' && !submittingAnswer)) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload',warn);
    return () => window.removeEventListener('beforeunload',warn);
  }, [selectedHomeworkId,autoSaveStatus,submittingAnswer]);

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
    () => classes.filter((c) => !c.isSupplementary),
    [classes]
  );

  const unpaidClassesCount = useMemo(
    () =>
      classes
        .filter((c) => !c.isPaid && !c.isSupplementary)
        .reduce((sum, c) => sum + (c.duration !== undefined ? Number(c.duration) : 1), 0),
    [classes]
  );

  const unpaidTotal = useMemo(() => {
    if (!student) return 0;
    return classes
      .filter((c) => !c.isPaid)
      .reduce((sum, c) => sum + calculateSessionFee(c, student), 0);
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
          (cls.topic || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (cls.date || '').includes(searchQuery)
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
    const {profileAvatar, ...progress} = updated;
    setStudent({...updated, profileAvatar: student?.profileAvatar});
    if (tutorId && studentId) {
      try {
        await updateDoc(
          doc(db, `users/${tutorId}/students`, studentId),
          JSON.parse(JSON.stringify(progress))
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
    const generation = ++fileRead.current;
    const reader = new FileReader();
    setSubmittingAnswer(true);
    reader.onloadend = () => { if (generation === fileRead.current) setSubmittingAnswer(false); };
    reader.onload = () => {
      if (generation !== fileRead.current || formRef.current?.busy) return;
      if (typeof reader.result === 'string') {
        setAnswerFile({ name: file.name, type: file.type, size: file.size, data: reader.result });
      } else {
        setFileError('Đọc file thất bại. Vui lòng thử lại.');
      }
    };
    reader.onerror = () => setFileError('Đọc file thất bại. Vui lòng thử lại.');
    reader.readAsDataURL(file);
  };

  const revealFileForm = (id: string) => {
    const index = homeworkSessions.findIndex(item => item.id === id);
    if (index >= 0) setCurrentPage(Math.floor(index / STUDENT_CLASSES_PER_PAGE) + 1);
    setExpandedHomeworkIds(prev => ({...prev, [id]: true}));
    setActivePortalTab('homework');
  };

  const openHomework = async (source: ClassSession, type: 'file' | 'quiz', withdraw = false) => {
    if (opening.current || submittingAnswer || formRef.current?.busy) return;
    if (selectedHomeworkId) {
      if (activeHomeworkFormType === 'file') revealFileForm(selectedHomeworkId);
      if (selectedHomeworkId !== source.id || type !== activeHomeworkFormType)
        toast.info('Hãy đóng bài hiện tại trước khi mở bài khác.');
      return;
    }
    const submission = type === 'quiz' ? source.studentQuizSubmission : source.studentSubmission;
    if (submission && '__isSummary' in submission && submission.__isSummary) {
      toast.info('Đang đồng bộ bài làm. Hãy thử lại sau giây lát.');
      return;
    }
    opening.current = true;
    const notice = needsDetail(source, type) ? toast.loading('Đang tải bài…') : undefined;
    try {
      let cls = await loadHomework(source, type);
      if (!currentClasses.current.includes(source))
        throw new Error('Bài đã được cập nhật trong khi tải. Hãy mở lại bài.');
      if (withdraw) {
        const key = type === 'quiz' ? 'studentQuizSubmission' : 'studentSubmission';
        const result = await commitSubmission(db, tutorId, cls, type, {}, true);
        cls = {...cls, [key]: {...cls[key], isDraft: true, revision: result.revision}};
        toast.success('Đã rút bài. Bạn có thể chỉnh sửa và nộp lại.');
      }
      startForm(cls, type);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Chưa mở được bài. Hãy thử lại.');
    } finally {
      opening.current = false;
      if (notice !== undefined) toast.dismiss(notice);
    }
  };

  const handleSelectHomeworkForSubmission = (cls: ClassSession, type: 'file' | 'quiz') =>
    openHomework(cls, type);

  const startForm = (cls: ClassSession, type: 'file' | 'quiz') => {
    if (submittingAnswer || formRef.current?.busy) return;
    if ((cls as any).__recordingUnavailable || (type === 'quiz' && isQuizMarker(cls.homeworkQuiz)) ||
        (type === 'file' && (cls.studentSubmission?.file?.data === 'deferred' || (cls.studentSubmission as any)?.__isSummary))) {
      toast.error('Bài chưa tải đủ. Hãy kiểm tra mạng và mở lại bài.');
      return;
    }
    fileRead.current++;
    formRef.current = {cls,kind:type,cache:createAttachmentCache({tutor: tutorId, cls}),queue:Promise.resolve(),busy:false};
    setActiveQuizClass(type === 'quiz' ? cls : null);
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
      revealFileForm(cls.id);
      setAnswerText(cls.studentSubmission?.text || '');
      setAnswerFile(cls.studentSubmission?.file || null);
      setAnswerAudio(cls.studentSubmission?.audio || null);
    }
    setFileError('');
  };

  const finishForm = async (cls: ClassSession, kind: 'quiz'|'file', draft: boolean) => {
    const form = formRef.current;
    if (!form || form.cls.id !== cls.id || form.kind !== kind || form.busy) return;
    if (kind === 'file' && !answerText.trim() && !answerFile && !answerAudio) {
      setFileError('Hãy nhập câu trả lời, ghi âm hoặc đính kèm tệp.');
      return;
    }
    form.busy = true;
    setSubmittingAnswer(true);
    setFileError('');
    try {
      await persistForm(form,draft,false);
      if (form === formRef.current) {
        setSelectedHomeworkId(null);
        setActiveHomeworkFormType(null);
        setAnswerText('');
        setAnswerFile(null);
        setAnswerAudio(null);
        setQuizAnswers({});
        formRef.current = null;
      }
      toast.success(draft ? 'Đã lưu bản nháp thành công!' : 'Đã nộp bài thành công!');
      void createStudentTutorNotification(tutorId,studentId,student?.name || 'Học sinh',cls,
        draft ? 'homework_draft' : 'homework_submit',kind === 'file' && !!answerFile);
    } catch (err: any) {
      const message = err?.message || 'Chưa lưu được bài. Vui lòng giữ trang này và thử lại.';
      setFileError(message);
      setAutoSaveStatus('error');
      toast.error(message);
    } finally {
      form.busy = false;
      setSubmittingAnswer(false);
      setUploadProgress(null);
    }
  };
  const handleSubmitAnswer = (cls: ClassSession, draft = false) => finishForm(cls,'file',draft);
  const handleSubmitQuiz = (cls: ClassSession, draft = false) => finishForm(cls,'quiz',draft);

  const handleWithdrawSubmission = (cls: ClassSession, type: 'file' | 'quiz') =>
    openHomework(cls, type, true);

  const handleNavigateToHomework = (classId: string) => {
    setActivePortalTab('homework');
    const targetIndex = homeworkSessions.findIndex((s) => s.id === classId);
    if (targetIndex !== -1) {
      setExpandedHomeworkIds(prev => ({...prev, [classId]: true}));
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
    loadHomework,
    activeQuizClass,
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
