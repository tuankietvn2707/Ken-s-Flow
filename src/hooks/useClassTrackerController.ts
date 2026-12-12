import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Student,
  StudentGroup,
  ClassSession,
  parseDateSafe,
  QuizQuestion,
  compareClassesDescending,
} from '../types';
import { db, auth } from '../firebase';
import { collection, getCountFromServer, getDocs, query, where } from 'firebase/firestore';
import { toast } from 'sonner';
import { triggerSuccessToast } from '../components/ui/WaterDropletToast';
import { downloadBase64File } from '../lib/utils';
import { soundEffects } from '../utils/soundEffects';
import { fetchAndHydrateClassDetail } from '../services/tutorDetailService';
import { calculateSessionFee } from '../utils/financialCalculations';
import { RequestSequenceGuard } from '../utils/tutorQueryHelpers';
import {
  ClassFormData,
  formatThousandSeparator,
} from '../components/class-tracker/classTrackerUtils';

const DEFAULT_FORM_DATA: ClassFormData = {
  studentId: '',
  type: 'class',
  date: new Date().toISOString().split('T')[0],
  time: '',
  topic: '',
  duration: '1',
  unitFee: '',
  examPrice: '',
  strengths: '',
  weaknesses: '',
  mistakes: '',
  remedies: '',
  nextLessonPrep: '',
};

interface UseClassTrackerControllerParams {
  students: Student[];
  groups?: StudentGroup[];
  classes: ClassSession[];
  allClasses?: ClassSession[];
  archivedClasses?: ClassSession[];
  addClass: (cls: ClassSession, onUploadProgress?: (progress: number) => void) => Promise<void> | void;
  updateClass: (
    cls: ClassSession,
    onUploadProgress?: (progress: number) => void
  ) => Promise<void> | void;
  deleteClass: (id: string) => Promise<void> | void;
}

export const useClassTrackerController = ({
  students,
  groups = [],
  classes,
  allClasses,
  archivedClasses = [],
  addClass,
  updateClass,
  deleteClass,
}: UseClassTrackerControllerParams) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterMonth, setFilterMonth] = useState<string>('all');
  const [filterYear, setFilterYear] = useState<string>(new Date().getFullYear().toString());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [formError, setFormError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isArchiveLoaded, setIsArchiveLoaded] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unpaid' | 'paid' | 'group' | 'exam'>(
    'all'
  );
  const [formData, setFormData] = useState<ClassFormData>(DEFAULT_FORM_DATA);

  const [homeworkFile, setHomeworkFile] = useState<{
    name: string;
    type: string;
    size: number;
    data: string;
  } | null>(null);
  const [hasHomeworkFile, setHasHomeworkFile] = useState(false);
  const [hasHomeworkQuiz, setHasHomeworkQuiz] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [fileError, setFileError] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);
  const [isLoadingClassDetail, setIsLoadingClassDetail] = useState(false);
  const [classDetailError, setClassDetailError] = useState<string | null>(null);
  const detailGuardRef = useRef(new RequestSequenceGuard());
  const [serverTotals, setServerTotals] = useState<{ total?: number; paid?: number }>({});

  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    let cancelled = false;
    const classesCol = collection(db, `users/${uid}/classes`);
    Promise.all([
      getCountFromServer(query(classesCol)),
      getCountFromServer(query(classesCol, where('isPaid', '==', true))),
    ])
      .then(([allAgg, paidAgg]) => {
        if (cancelled) return;
        setServerTotals({
          total: allAgg.data().count,
          paid: paidAgg.data().count,
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [classes.length]);

  const selectedStudentForForm = students.find((s) => s.id === formData.studentId);
  const isClientForForm = selectedStudentForForm?.role === 'client';

  const getStudentName = (id: string, cls?: ClassSession) => {
    const student = students.find((s) => s.id === id);
    const baseName = student?.name || 'Unknown Student';
    if (cls?.groupName) {
      return `${baseName} (👥 ${cls.groupName})`;
    }
    return baseName;
  };

  const getStudentRole = (id: string) => students.find((s) => s.id === id)?.role;

  const handleFileChange = (file: File) => {
    setFileError('');
    const MAX_SIZE = 50 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      setFileError('File vượt quá 50MB. Vui lòng chọn file nhỏ hơn.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.warning('Tải lên file lớn có thể gây chậm trình duyệt.');
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setHomeworkFile({
          name: file.name,
          type: file.type,
          size: file.size,
          data: reader.result,
        });
      } else {
        setFileError('Failed to read file. Please try again.');
      }
    };
    reader.onerror = () => setFileError('Failed to read file. Please try again.');
    reader.readAsDataURL(file);
  };

  const handleDownloadFile = async () => {
    if (!homeworkFile) return;
    if (homeworkFile.data === 'chunked' && editingId) {
      const toastId = toast.loading('Đang chuẩn bị tải tệp về, vui lòng chờ...');
      try {
        setIsDownloading(true);
        const currentUser = auth.currentUser;
        if (!currentUser) throw new Error('Chưa đăng nhập');
        const chunksRef = collection(
          db,
          `users/${currentUser.uid}/classes/${editingId}/chunks`
        );
        const snapshot = await getDocs(chunksRef);
        const sortedChunks = snapshot.docs.map((d) => d.data());
        sortedChunks.sort((a, b) => a.chunkIndex - b.chunkIndex);
        downloadBase64File(sortedChunks.map((c) => c.data).join(''), homeworkFile.name);
        toast.dismiss(toastId);
        toast.success('Tải tệp xuống thành công!');
      } catch (error) {
        console.error('Error downloading chunks in ClassTracker:', error);
        toast.dismiss(toastId);
        toast.error('Lỗi khi tải tệp.');
      } finally {
        setIsDownloading(false);
      }
    } else if (homeworkFile.data && homeworkFile.data !== 'chunked') {
      try {
        downloadBase64File(homeworkFile.data, homeworkFile.name);
      } catch (error) {
        console.error('Error direct downloading:', error);
        toast.error('Lỗi khi tải tệp.');
      }
    }
  };

  const closeForm = () => {
    detailGuardRef.current.invalidate();
    setIsFormOpen(false);
    setTimeout(() => {
      setEditingId(null);
      setFormError('');
      setClassDetailError(null);
      setIsLoadingClassDetail(false);
      setFormData({ ...DEFAULT_FORM_DATA, date: new Date().toISOString().split('T')[0] });
      setHomeworkFile(null);
      setHasHomeworkFile(false);
      setHasHomeworkQuiz(false);
      setQuizQuestions([]);
      setUploadProgress(null);
    }, 250);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formData.studentId) {
      setFormError('Please select a student.');
      return;
    }
    if (!formData.date) {
      setFormError('Please select a specific date.');
      return;
    }
    if (!formData.topic.trim()) {
      setFormError('Please enter a topic.');
      return;
    }
    if (!formData.duration || Number(formData.duration) <= 0) {
      setFormError('Please enter a valid duration.');
      return;
    }

    setIsSubmitting(true);
    try {
      const isGroup = formData.studentId.startsWith('group_');
      const groupId = isGroup ? formData.studentId.replace('group_', '') : undefined;
      const targetGroup = isGroup ? (groups || []).find((g) => g.id === groupId) : undefined;
      const parsedUnitFee = formData.unitFee.trim()
        ? Number(formData.unitFee.replace(/[^0-9]/g, ''))
        : undefined;

      if (editingId) {
        const existingCls = classes.find((c) => c.id === editingId);
        if (!existingCls) {
          setIsSubmitting(false);
          return;
        }

        if (existingCls.groupSessionId) {
          const linked = classes.filter((c) => c.groupSessionId === existingCls.groupSessionId);
          const didChangeUnitFee =
            parsedUnitFee !== undefined && parsedUnitFee !== existingCls.unitFee;
          for (let i = 0; i < linked.length; i++) {
            const item = linked[i];
            const payload: any = {
              ...item,
              studentId: item.studentId,
              groupId: targetGroup ? targetGroup.id : item.groupId,
              groupName: targetGroup ? targetGroup.name : item.groupName,
              type: 'class',
              date: formData.date,
              time: formData.time,
              topic: formData.topic,
              duration: Number(formData.duration),
              unitFee: didChangeUnitFee ? parsedUnitFee : item.unitFee,
              strengths: formData.strengths,
              weaknesses: formData.weaknesses,
              mistakes: formData.mistakes,
              remedies: formData.remedies,
              nextLessonPrep: formData.nextLessonPrep,
              homeworkFile: hasHomeworkFile ? homeworkFile || null : null,
              homeworkQuiz:
                hasHomeworkQuiz && quizQuestions.length > 0 ? quizQuestions : null,
            };
            await updateClass(
              payload,
              i === 0 ? (progress) => setUploadProgress(progress) : undefined
            );
          }
          closeForm();
          triggerSuccessToast('Đã lưu thay đổi cho cả nhóm thành công!', {
            subText: `${formData.topic || 'Buổi học'} • ${existingCls.groupName || 'Nhóm'} (${linked.length} học viên)`,
          });
        } else {
          const finalStudentId = isGroup
            ? targetGroup?.studentIds?.includes(existingCls.studentId)
              ? existingCls.studentId
              : targetGroup?.studentIds?.[0] || existingCls.studentId
            : formData.studentId;

          const payload: any = {
            ...existingCls,
            studentId: finalStudentId,
            groupId: isGroup ? targetGroup?.id : undefined,
            groupName: isGroup ? targetGroup?.name : undefined,
            type: formData.type || 'class',
            examPrice:
              formData.type === 'exam_solve'
                ? Number(formData.examPrice.toString().replace(/,/g, ''))
                : undefined,
            date: formData.date,
            time: formData.time,
            topic: formData.topic,
            duration: formData.type === 'exam_solve' ? 1 : Number(formData.duration),
            unitFee:
              formData.type === 'exam_solve'
                ? undefined
                : parsedUnitFee !== undefined
                  ? parsedUnitFee
                  : existingCls.unitFee,
            strengths: formData.strengths,
            weaknesses: formData.weaknesses,
            mistakes: formData.mistakes,
            remedies: formData.remedies,
            nextLessonPrep: formData.nextLessonPrep,
            homeworkFile: hasHomeworkFile ? homeworkFile || null : null,
            homeworkQuiz: isClientForForm
              ? null
              : hasHomeworkQuiz && quizQuestions.length > 0
                ? quizQuestions
                : null,
          };
          if (hasHomeworkFile && homeworkFile?.data?.startsWith('data:')) {
            setUploadProgress(0);
          }
          await updateClass(payload, (progress) => setUploadProgress(progress));
          closeForm();
          triggerSuccessToast('Đã lưu thay đổi thành công!', {
            subText: formData.topic || 'Buổi học',
          });
        }
      } else if (isGroup && targetGroup) {
        const uniqueMemberIds = Array.from(
          new Set((targetGroup.studentIds || []).filter(Boolean))
        );
        if (uniqueMemberIds.length === 0) {
          setFormError(
            'Nhóm học này chưa có học viên nào. Vui lòng thêm học viên vào nhóm trước.'
          );
          setIsSubmitting(false);
          return;
        }
        const groupSessionId = `gs_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const nowIso = new Date().toISOString();
        for (let i = 0; i < uniqueMemberIds.length; i++) {
          const mId = uniqueMemberIds[i];
          const memberFee = students.find((s) => s.id === mId)?.fee || 0;
          const studentPayload: any = {
            id: crypto.randomUUID(),
            studentId: mId,
            groupId: targetGroup.id,
            groupName: targetGroup.name,
            groupSessionId,
            type: 'class',
            date: formData.date,
            time: formData.time,
            topic: formData.topic,
            duration: Number(formData.duration),
            unitFee: parsedUnitFee !== undefined ? parsedUnitFee : memberFee,
            isPaid: false,
            createdAt: nowIso,
            strengths: formData.strengths,
            weaknesses: formData.weaknesses,
            mistakes: formData.mistakes,
            remedies: formData.remedies,
            nextLessonPrep: formData.nextLessonPrep,
            homeworkFile: hasHomeworkFile ? homeworkFile || null : null,
            homeworkQuiz: hasHomeworkQuiz && quizQuestions.length > 0 ? quizQuestions : null,
          };
          await addClass(
            studentPayload,
            i === 0 ? (progress) => setUploadProgress(progress) : undefined
          );
        }
        closeForm();
        triggerSuccessToast('Đã ghi nhận buổi học thành công!', {
          subText: `Nhóm ${targetGroup.name} (${uniqueMemberIds.length} học viên)`,
        });
      } else {
        const payload: any = {
          id: crypto.randomUUID(),
          studentId: formData.studentId,
          type: formData.type || 'class',
          examPrice:
            formData.type === 'exam_solve'
              ? Number(formData.examPrice.toString().replace(/,/g, ''))
              : undefined,
          date: formData.date,
          time: formData.time,
          topic: formData.topic,
          duration: formData.type === 'exam_solve' ? 1 : Number(formData.duration),
          unitFee:
            formData.type === 'exam_solve'
              ? undefined
              : parsedUnitFee !== undefined
                ? parsedUnitFee
                : selectedStudentForForm?.fee || 0,
          isPaid: false,
          createdAt: new Date().toISOString(),
          strengths: formData.strengths,
          weaknesses: formData.weaknesses,
          mistakes: formData.mistakes,
          remedies: formData.remedies,
          nextLessonPrep: formData.nextLessonPrep,
          homeworkFile: hasHomeworkFile ? homeworkFile || null : null,
          homeworkQuiz: isClientForForm
            ? null
            : hasHomeworkQuiz && quizQuestions.length > 0
              ? quizQuestions
              : null,
        };
        if (hasHomeworkFile && homeworkFile?.data?.startsWith('data:')) {
          setUploadProgress(0);
        }
        await addClass(payload, (progress) => setUploadProgress(progress));
        closeForm();
        triggerSuccessToast('Đã ghi nhận buổi học thành công!', {
          subText: `${formData.topic || 'Buổi học'} • ${getStudentName(formData.studentId)}`,
        });
      }
      soundEffects.playSuccess();
    } catch (error) {
      console.error('Error saving class:', error);
      toast.error('Đã xảy ra lỗi khi lưu buổi học. Vui lòng kiểm tra mạng và thử lại.');
    } finally {
      setIsSubmitting(false);
      setUploadProgress(null);
    }
  };

  const hydrateClassOnEdit = useCallback(async (cls: ClassSession) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const seq = detailGuardRef.current.next();
    setIsLoadingClassDetail(true);
    setClassDetailError(null);
    try {
      const hydrated = await fetchAndHydrateClassDetail(uid, cls.id, cls);
      if (!detailGuardRef.current.isCurrent(seq) || !hydrated) return;
      setHomeworkFile(hydrated.homeworkFile || null);
      setQuizQuestions(hydrated.homeworkQuiz || []);
      setHasHomeworkFile(!!hydrated.homeworkFile);
      setHasHomeworkQuiz(Boolean(hydrated.homeworkQuiz && hydrated.homeworkQuiz.length > 0));
      setFormData((prev) => ({
        ...prev,
        strengths: hydrated.strengths || prev.strengths,
        weaknesses: hydrated.weaknesses || prev.weaknesses,
        mistakes: hydrated.mistakes || prev.mistakes,
        remedies: hydrated.remedies || prev.remedies,
        nextLessonPrep: hydrated.nextLessonPrep || prev.nextLessonPrep,
      }));
    } catch (err) {
      if (!detailGuardRef.current.isCurrent(seq)) return;
      setClassDetailError(err instanceof Error ? err.message : 'Không thể tải chi tiết buổi học.');
    } finally {
      if (detailGuardRef.current.isCurrent(seq)) {
        setIsLoadingClassDetail(false);
      }
    }
  }, []);

  const editClass = (cls: ClassSession) => {
    soundEffects.playOpen();
    const effectiveStudentId = cls.groupId ? `group_${cls.groupId}` : cls.studentId;
    setFormData({
      studentId: effectiveStudentId,
      type: cls.type || 'class',
      examPrice: cls.examPrice ? formatThousandSeparator(cls.examPrice) : '',
      date: cls.date,
      time: cls.time || '',
      topic: cls.topic,
      duration: cls.duration.toString(),
      unitFee:
        cls.unitFee !== undefined && cls.unitFee !== null
          ? formatThousandSeparator(cls.unitFee)
          : '',
      strengths: cls.strengths || '',
      weaknesses: cls.weaknesses || '',
      mistakes: cls.mistakes || '',
      remedies: cls.remedies || '',
      nextLessonPrep: cls.nextLessonPrep || '',
    });
    setHomeworkFile(cls.homeworkFile || null);
    setQuizQuestions(cls.homeworkQuiz || []);
    setHasHomeworkFile(!!cls.homeworkFile);
    setHasHomeworkQuiz(Boolean(cls.homeworkQuiz && cls.homeworkQuiz.length > 0));
    setEditingId(cls.id);
    setIsFormOpen(true);
    void hydrateClassOnEdit(cls);
  };

  const confirmDelete = async () => {
    if (!confirmDeleteId) return;
    setIsDeleting(true);
    try {
      const classToDelete = classes.find((c) => c.id === confirmDeleteId);
      if (classToDelete?.groupSessionId) {
        const linked = classes.filter((c) => c.groupSessionId === classToDelete.groupSessionId);
        for (const cls of linked) {
          await deleteClass(cls.id);
        }
        toast.success(`Đã xóa buổi học của cả nhóm (${linked.length} học viên)`);
      } else {
        await deleteClass(confirmDeleteId);
      }
      soundEffects.playDelete();
    } finally {
      setConfirmDeleteId(null);
      setIsDeleting(false);
    }
  };

  const filterCounts = useMemo(() => {
    const periodClasses = classes.filter((cls) => {
      if (cls.isSupplementary) return false;
      const classDate = parseDateSafe(cls.date);
      if (isNaN(classDate.getTime())) return false;
      const classMonth = (classDate.getMonth() + 1).toString();
      const classYear = classDate.getFullYear().toString();
      return (
        (filterMonth === 'all' || classMonth === filterMonth) &&
        (filterYear === 'all' || classYear === filterYear)
      );
    });

    return {
      all: periodClasses.length,
      unpaid: periodClasses.filter((c) => !c.isPaid).length,
      paid: periodClasses.filter((c) => c.isPaid).length,
      group: periodClasses.filter((c) => c.groupId || c.groupName).length,
      exam: periodClasses.filter((c) => c.type === 'exam_solve').length,
    };
  }, [classes, filterMonth, filterYear]);

  const sortedClasses = useMemo(() => {
    return [...classes]
      .filter((cls) => {
        if (cls.isSupplementary) return false;
        const classDate = parseDateSafe(cls.date);
        if (isNaN(classDate.getTime())) return false;
        const classMonth = (classDate.getMonth() + 1).toString();
        const classYear = classDate.getFullYear().toString();
        if (
          (filterMonth !== 'all' && classMonth !== filterMonth) ||
          (filterYear !== 'all' && classYear !== filterYear)
        ) {
          return false;
        }
        if (statusFilter === 'unpaid' && cls.isPaid) return false;
        if (statusFilter === 'paid' && !cls.isPaid) return false;
        if (statusFilter === 'group' && !cls.groupId && !cls.groupName) return false;
        if (statusFilter === 'exam' && cls.type !== 'exam_solve') return false;

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const student = students.find((s) => s.id === cls.studentId);
          const studentName = (student?.name || '').toLowerCase();
          const topic = (cls.topic || '').toLowerCase();
          const groupName = (cls.groupName || '').toLowerCase();
          if (!studentName.includes(q) && !topic.includes(q) && !groupName.includes(q)) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => compareClassesDescending(a, b));
  }, [classes, filterMonth, filterYear, statusFilter, searchQuery, students]);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    setCurrentPage(1);
  }, [filterMonth, filterYear, statusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(sortedClasses.length / itemsPerPage));
  const paginatedClasses = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedClasses.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedClasses, currentPage, itemsPerPage]);

  const availableYears = useMemo(() => {
    const years = Array.from(
      new Set(
        classes
          .map((c) => {
            const d = parseDateSafe(c.date);
            return isNaN(d.getTime()) ? '' : d.getFullYear().toString();
          })
          .filter((y): y is string => Boolean(y))
      )
    ).sort((a, b) => b.localeCompare(a));
    if (!years.includes(new Date().getFullYear().toString())) {
      years.push(new Date().getFullYear().toString());
      years.sort((a, b) => b.localeCompare(a));
    }
    return years;
  }, [classes]);

  const kpiSourceClasses = useMemo(() => {
    const combined =
      allClasses && allClasses.length > 0 ? allClasses : [...classes, ...archivedClasses];
    return combined.filter((c) => !c.isSupplementary);
  }, [allClasses, classes, archivedClasses]);

  const totalClassesRecorded = Math.max(kpiSourceClasses.length, serverTotals.total ?? 0);
  const totalPaidClasses = Math.max(
    kpiSourceClasses.filter((c) => c.isPaid).length,
    serverTotals.paid ?? 0
  );
  const totalUnpaidClasses = kpiSourceClasses.filter((c) => !c.isPaid).length;

  const totalCollectedRevenue = useMemo(() => {
    return kpiSourceClasses.reduce((sum, cls) => {
      if (!cls.isPaid || cls.isSupplementary) return sum;
      const student = students.find((s) => s.id === cls.studentId);
      return sum + calculateSessionFee(cls, student);
    }, 0);
  }, [kpiSourceClasses, students]);

  return {
    isFormOpen,
    setIsFormOpen,
    editingId,
    filterMonth,
    setFilterMonth,
    filterYear,
    setFilterYear,
    isSubmitting,
    uploadProgress,
    formError,
    confirmDeleteId,
    setConfirmDeleteId,
    isDeleting,
    isArchiveLoaded,
    setIsArchiveLoaded,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    formData,
    setFormData,
    homeworkFile,
    setHomeworkFile,
    hasHomeworkFile,
    setHasHomeworkFile,
    fileError,
    setFileError,
    isDownloading,
    isLoadingClassDetail,
    classDetailError,
    hydrateClassOnEdit,
    isClientForForm,
    getStudentName,
    getStudentRole,
    handleFileChange,
    handleDownloadFile,
    closeForm,
    handleSubmit,
    editClass,
    confirmDelete,
    filterCounts,
    sortedClasses,
    currentPage,
    setCurrentPage,
    itemsPerPage,
    totalPages,
    paginatedClasses,
    availableYears,
    totalClassesRecorded,
    totalPaidClasses,
    totalUnpaidClasses,
    totalCollectedRevenue,
  };
};
