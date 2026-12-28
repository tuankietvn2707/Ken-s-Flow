import { setHomeworkArchive } from '../utils/classFirestoreHelpers';
import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import { Student, ClassSession, QuizQuestion } from '../types';
import { auth } from '../firebase';
import { fetchAndHydrateClassDetail } from '../services/tutorDetailService';
import { isClassSummaryStub, RequestSequenceGuard } from '../utils/tutorQueryHelpers';
import { Upload, Plus, Archive } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { Button } from './ui/Button';
import { HomeworkStats } from './homework/HomeworkStats';
import { StudentSelector } from './homework/StudentSelector';
import { soundEffects } from '../utils/soundEffects';
import { isClassHomeworkArchived, parseHomeworkPackageJson } from '../utils/homeworkArchiveUtils';
import HomeworkArchiveModal from './homework/HomeworkArchiveModal';
import NationalDayThemeBanner, { NationalDaySubStyle } from './dashboard/NationalDayThemeBanner';
import TetTabRibbon from './dashboard/TetTabRibbon';
import { ThemeSettings } from './ThemeSettingsModal';
import {
  QUESTION_TYPE_CONFIG,
  normalizeHomeworkText,
  ensureQuizAudioData,
} from './homework/homeworkQuizUtils';
import { AssignHomeworkModal } from './homework/AssignHomeworkModal';
import { HomeworkDetailPanel } from './homework/HomeworkDetailPanel';

export { QUESTION_TYPE_CONFIG };

interface HomeworkManagementProps {
  students: Student[];
  classes: ClassSession[];
  updateClass: (cls: ClassSession) => Promise<void>;
  addClass?: (cls: ClassSession) => Promise<void>;
  themeSettings?: ThemeSettings;
  setThemeSettings?: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  onOpenThemeSettings?: () => void;
  isHomeworkArchiveModalOpen?: boolean;
  onCloseHomeworkArchiveModal?: () => void;
}

const HomeworkManagement: React.FC<HomeworkManagementProps> = ({
  students,
  classes: initialClasses,
  updateClass,
  addClass,
  themeSettings,
  setThemeSettings,
  onOpenThemeSettings,
  isHomeworkArchiveModalOpen,
  onCloseHomeworkArchiveModal,
}) => {
  const [localSubStyle, setLocalSubStyle] = useState<NationalDaySubStyle>('classic-red');
  const isNationalDayActive = themeSettings
    ? themeSettings.activeThemeId === 'national-day' && themeSettings.isNationalDayEnabled
    : false;
  const isTetActive = themeSettings?.activeThemeId === 'tet';
  const currentSubStyle = themeSettings ? themeSettings.subStyle : localSubStyle;

  const [archiveOverrides, setArchiveOverrides] = useState<Record<string,boolean>>({});
  const classes = useMemo(() => initialClasses.map(c =>
    archiveOverrides[c.id] === undefined ? c :
      {...c,isHomeworkArchived:archiveOverrides[c.id],isHomeworkActive:!archiveOverrides[c.id]}
  ),[initialClasses,archiveOverrides]);
  const changeArchive = async (id:string,archived:boolean) => {
    await setHomeworkArchive(id,archived);
    setArchiveOverrides(prev => ({...prev,[id]:archived}));
  };
  const [isArchiveModalOpenInternal, setIsArchiveModalOpenInternal] = useState(false);
  const isArchiveOpen = isHomeworkArchiveModalOpen || isArchiveModalOpenInternal;
  const handleCloseArchive = () => {
    if (onCloseHomeworkArchiveModal) onCloseHomeworkArchiveModal();
    setIsArchiveModalOpenInternal(false);
  };

  const importFileInputRef = useRef<HTMLInputElement>(null);

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignStudentId, setAssignStudentId] = useState('');
  const [assignTopic, setAssignTopic] = useState('');
  const [assignFile, setAssignFile] = useState<{ name: string; type: string; size: number; data: string } | null>(null);
  const [assignError, setAssignError] = useState('');

  const [quizGenFile, setQuizGenFile] = useState<{ name: string; data: string; type: string } | null>(null);
  const quizGenFileInputRef = useRef<HTMLInputElement>(null);
  const [quizQuestionCount, setQuizQuestionCount] = useState<number>(5);
  const [quizSourceText, setQuizSourceText] = useState('');

  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [, setHasHomeworkQuiz] = useState(false);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);

  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [grade, setGrade] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'reviewed' | 'no_submission'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [essayGrades, setEssayGrades] = useState<{
    [qId: string]: { isCorrect: boolean; isCorrectPlus?: boolean; comment?: string };
  }>({});

  const [isEditing, setIsEditing] = useState(false);
  const [editTopic, setEditTopic] = useState('');
  const [, setEditFile] = useState<{ name: string; type: string; size: number; data: string } | null>(null);
  const [editFileError, setEditFileError] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [resolvedClassMap, setResolvedClassMap] = useState<Record<string, ClassSession>>({});
  const [isLoadingSelectedClass, setIsLoadingSelectedClass] = useState(false);
  const [selectedClassError, setSelectedClassError] = useState<string | null>(null);
  const detailGuardRef = useRef(new RequestSequenceGuard());

  useEffect(() => {
    return () => {
      detailGuardRef.current.invalidate();
    };
  }, []);

  const handleImportHomeworkFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = parseHomeworkPackageJson(content);

        setAssignTopic(parsed.topic || '');
        setQuizQuestions(parsed.questions || []);
        if (parsed.questions.length > 0) setHasHomeworkQuiz(true);
        if (parsed.homeworkFile) setAssignFile(parsed.homeworkFile);
        setAssignError('');
        setShowAssignModal(true);

        soundEffects.playSuccess();
        toast.success(
          `Đã tải lên file đề bài "${file.name}"! Nạp thành công ${parsed.questions.length} câu hỏi mà không cần gọi AI.`
        );
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Lỗi khi đọc file bài tập JSON.';
        console.error(err);
        toast.error(msg);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSubStyleChange = (newStyle: NationalDaySubStyle) => {
    if (setThemeSettings) {
      setThemeSettings((prev) => {
        const updated = { ...prev, subStyle: newStyle };
        localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
        return updated;
      });
    } else {
      setLocalSubStyle(newStyle);
    }
  };

  const handleGenerateQuiz = async () => {
    setIsGeneratingQuiz(true);
    setAssignError('');
    const currentTopic = isEditing ? editTopic : assignTopic;
    try {
      let payloadFileData = quizGenFile?.data;
      let payloadFileType = quizGenFile?.type;

      if (!payloadFileData && quizSourceText.trim()) {
        payloadFileData =
          'data:text/plain;charset=utf-8;base64,' + btoa(unescape(encodeURIComponent(quizSourceText.trim())));
        payloadFileType = 'text/plain';
      }

      const response = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: currentTopic,
          fileData: payloadFileData,
          fileType: payloadFileType,
          count: quizQuestionCount,
        }),
      });

      const responseText = await response.text();
      let responseData: any;
      try {
        responseData = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Máy chủ phản hồi lỗi (${response.status || 'non-JSON'}): ${responseText.slice(0, 180)}...`
        );
      }

      if (!response.ok) {
        throw new Error(responseData?.error || 'Failed to generate quiz');
      }

      const rawList = Array.isArray(responseData)
        ? responseData
        : Array.isArray(responseData?.questions)
          ? responseData.questions
          : [];

      const newQuestions = rawList.map((q: any) => {
        let opts = q.options;
        const qType = q.type || 'multiple-choice';
        let qText = q.questionText || '';
        if (qType === 'ordering') {
          if (!opts || opts.length === 0) {
            const text = q.correctText || '';
            opts = text
              .split(/\s+/)
              .map((w: string) =>
                w.trim().replace(/^[.,/#!$%^&*;:{}=\-_`~()?]+|[.,/#!$%^&*;:{}=\-_`~()?]+$/g, '')
              )
              .filter((w: string) => w !== '');
          }
        } else if (qType === 'multiple-choice') {
          opts = q.options || ['', '', '', ''];
        } else if (qType === 'listen-fill') {
          opts = [];
          if (!qText || qText === 'Lắng nghe và sắp xếp các từ thành câu đúng:') {
            qText = 'Lắng nghe và chép lại câu tiếng Anh chính xác:';
          }
        } else {
          opts = q.options || [];
        }
        return {
          id: crypto.randomUUID(),
          type: qType,
          questionText: qText,
          options: opts,
          correctOptionIndex: q.correctOptionIndex || 0,
          correctText: q.correctText || '',
          clozeAnswers: q.clozeAnswers || [],
          explanation: q.explanation || '',
          audioData: q.audioData || undefined,
        };
      });

      setQuizQuestions((prev) => [...prev, ...newQuestions]);
      toast.success('Đã tạo thành công câu hỏi bằng AI!');
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Lỗi tạo quiz';
      console.error('AI Generation error:', error);
      setAssignError(msg);
      toast.error(msg);
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const studentMap = useMemo(() => {
    const map = new Map<string, Student>();
    students.forEach((s) => map.set(s.id, s));
    return map;
  }, [students]);

  const { activeHomeworkSessions, archivedHomeworkSessions } = useMemo(() => {
    const active: ClassSession[] = [];
    const archived: ClassSession[] = [];
    for (const cls of classes) {
      const student = studentMap.get(cls.studentId);
      if (student?.role === 'client') continue;
      const hasHw = !!cls.homeworkFile || (!!cls.homeworkQuiz && cls.homeworkQuiz.length > 0);
      if (!hasHw) continue;
      if (isClassHomeworkArchived(cls)) archived.push(cls);
      else active.push(cls);
    }
    return { activeHomeworkSessions: active, archivedHomeworkSessions: archived };
  }, [classes, studentMap]);

  const homeworkSessions = activeHomeworkSessions;

  const getStudentName = useCallback(
    (id: string) => {
      const student = studentMap.get(id);
      return student ? student.name : 'Unknown Student';
    },
    [studentMap]
  );

  const calculateQuizScore = (
    cls: ClassSession,
    currentEssayGrades: { [qId: string]: { isCorrect: boolean; comment?: string } }
  ) => {
    if (!cls.homeworkQuiz || !cls.studentQuizSubmission) return '';

    let correctCount = 0;
    let totalPointsCount = 0;

    cls.homeworkQuiz.forEach((q) => {
      const qType = q.type || 'multiple-choice';
      if (qType === 'multiple-choice') {
        totalPointsCount++;
        if (cls.studentQuizSubmission?.answers?.[q.id] === q.correctOptionIndex) correctCount++;
      } else if (qType === 'fill-blank' || qType === 'ordering' || qType === 'listen-fill') {
        totalPointsCount++;
        const studentAns = normalizeHomeworkText(String(cls.studentQuizSubmission?.answers?.[q.id] || ''));
        const correctAns = normalizeHomeworkText(String(q.correctText || ''));
        if (studentAns === correctAns) correctCount++;
      } else if (qType === 'cloze') {
        const answersObjStr = cls.studentQuizSubmission?.answers?.[q.id];
        let answersObj: { [key: string]: string } = {};
        try {
          answersObj = JSON.parse(String(answersObjStr || '{}'));
        } catch {}
        (q.clozeAnswers || []).forEach((correctAns, idx) => {
          totalPointsCount++;
          const studentWord = normalizeHomeworkText(String(answersObj[idx] || ''));
          const correctWord = normalizeHomeworkText(String(correctAns || ''));
          if (studentWord === correctWord) correctCount++;
        });
      } else if (qType === 'essay' || qType === 'audio') {
        totalPointsCount++;
        if (currentEssayGrades[q.id]?.isCorrect) correctCount++;
      }
    });

    return `${correctCount}/${totalPointsCount}`;
  };

  const handleUpdateEssayGrade = useCallback(
    (qId: string, isCorrect: boolean, isCorrectPlus = false, questionComment?: string) => {
      setEssayGrades((prev) => {
        const updatedGrades = {
          ...prev,
          [qId]: {
            isCorrect,
            isCorrectPlus,
            comment: questionComment !== undefined ? questionComment : prev[qId]?.comment || '',
          },
        };

        if (questionComment === undefined) {
          const cls = selectedClassId ? resolvedClassMap[selectedClassId] : undefined;
          if (cls) {
            setGrade(calculateQuizScore(cls, updatedGrades));
          }
        }
        return updatedGrades;
      });
    },
    [resolvedClassMap, selectedClassId]
  );

  const loadSelectedClassDetail = useCallback(async (cls: ClassSession) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const seq = detailGuardRef.current.next();
    setIsLoadingSelectedClass(true);
    setSelectedClassError(null);
    try {
      const hydrated = await fetchAndHydrateClassDetail(uid, cls.id, cls);
      if (!detailGuardRef.current.isCurrent(seq) || !hydrated) return;
      setResolvedClassMap({ [cls.id]: hydrated });
      setComment(hydrated.teacherFeedback?.comment || '');
      setGrade(hydrated.teacherFeedback?.grade || '');
      setEssayGrades((hydrated.studentQuizSubmission as any)?.essayGrades || {});
    } catch (err) {
      if (!detailGuardRef.current.isCurrent(seq)) return;
      setSelectedClassError(err instanceof Error ? err.message : 'Không thể tải chi tiết bài tập.');
    } finally {
      if (detailGuardRef.current.isCurrent(seq)) {
        setIsLoadingSelectedClass(false);
      }
    }
  }, []);

  const handleSelectClass = useCallback(
    (cls: ClassSession) => {
      setSelectedClassId(cls.id);
      setComment(cls.teacherFeedback?.comment || '');
      setGrade(cls.teacherFeedback?.grade || '');
      setEssayGrades((cls.studentQuizSubmission as any)?.essayGrades || {});
      setIsEditing(false);
      setShowDeleteConfirm(false);
      setEditTopic('');
      setEditFile(null);
      setQuizSourceText('');
      setQuizGenFile(null);
      setEditFileError('');
      void loadSelectedClassDetail(cls);
    },
    [loadSelectedClassDetail]
  );

  const handleStartEdit = () => {
    const baseCls = classes.find((c) => c.id === selectedClassId);
    const cls = selectedClassId ? resolvedClassMap[selectedClassId] || baseCls : baseCls;
    if (!cls) return;
    setEditTopic(cls.topic);
    setEditFile(cls.homeworkFile || null);
    setQuizQuestions(cls.homeworkQuiz || []);
    setEditFileError('');
    setIsEditing(true);
    setShowDeleteConfirm(false);
  };

  const handleSaveEdit = async () => {
    const cls = classes.find((c) => c.id === selectedClassId);
    if (!cls) return;
    if (!editTopic.trim()) {
      setEditFileError('Vui lòng nhập chủ đề.');
      return;
    }
    if (quizQuestions.length === 0) {
      setEditFileError('Vui lòng thêm ít nhất một câu hỏi trắc nghiệm.');
      return;
    }

    setSubmitting(true);
    try {
      const processedQuiz = await ensureQuizAudioData(quizQuestions);
      await updateClass({ ...cls, topic: editTopic.trim(), homeworkQuiz: processedQuiz });
      soundEffects.playSuccess();
      setIsEditing(false);
      toast.success('Cập nhật bài tập thành công!');
    } catch (error) {
      console.error('Error updating homework:', error);
      setEditFileError('Có lỗi xảy ra khi cập nhật.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForceSubmit = async (cls: ClassSession) => {
    setSubmitting(true);
    try {
      const updatedClass = { ...cls };

      if (cls.homeworkQuiz && cls.homeworkQuiz.length > 0) {
        const draftAnswers = cls.studentQuizSubmission?.answers || {};
        let correctCount = 0;
        let gradableCount = 0;
        let hasEssay = false;

        cls.homeworkQuiz.forEach((q) => {
          const qType = q.type || 'multiple-choice';
          if (qType === 'multiple-choice') {
            gradableCount++;
            if (draftAnswers[q.id] === q.correctOptionIndex) correctCount++;
          } else if (qType === 'fill-blank' || qType === 'ordering' || qType === 'listen-fill') {
            gradableCount++;
            if (
              normalizeHomeworkText(String(draftAnswers[q.id] || '')) ===
              normalizeHomeworkText(String(q.correctText || ''))
            ) {
              correctCount++;
            }
          } else if (qType === 'cloze') {
            try {
              const obj = JSON.parse(String(draftAnswers[q.id] || '{}'));
              (q.clozeAnswers || []).forEach((correctAns, idx) => {
                gradableCount++;
                if (
                  normalizeHomeworkText(String(obj[idx] || '')) ===
                  normalizeHomeworkText(String(correctAns || ''))
                ) {
                  correctCount++;
                }
              });
            } catch {
              gradableCount += (q.clozeAnswers || []).length;
            }
          } else if (qType === 'essay' || qType === 'audio') {
            hasEssay = true;
          }
        });

        const scoreStr = gradableCount > 0 ? `${correctCount}/${gradableCount}` : '0/0';
        const commentStr = hasEssay
          ? `Hệ thống tự động chấm: Đúng ${correctCount}/${gradableCount} câu (trắc nghiệm & điền từ). Phần tự luận & ghi âm đang chờ giáo viên chấm.`
          : `Hệ thống tự động chấm: Đúng ${correctCount}/${gradableCount} câu. (Gia sư yêu cầu nộp bài)`;

        updatedClass.studentQuizSubmission = {
          answers: draftAnswers,
          submittedAt: new Date().toISOString(),
          score: scoreStr,
          isDraft: false,
          revision: cls.studentQuizSubmission?.revision,
          isForceSubmitted: true,
        };

        updatedClass.teacherFeedback = {
          comment: commentStr,
          grade: scoreStr,
          feedbackAt: new Date().toISOString(),
          isAutoGraded: true,
        };
      } else {
        updatedClass.studentSubmission = {
          ...cls.studentSubmission,
          text: cls.studentSubmission?.text || 'Không có câu trả lời (Gia sư yêu cầu nộp bài)',
          file: cls.studentSubmission?.file || null,
          submittedAt: new Date().toISOString(),
          isDraft: false,
          isForceSubmitted: true,
        };
      }

      await updateClass(updatedClass);
      toast.success('Đã bắt buộc nộp bài thành công!');
    } catch (error) {
      console.error('Error force submitting homework:', error);
      toast.error('Có lỗi xảy ra khi bắt buộc nộp bài.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteHomework = async () => {
    const cls = classes.find((c) => c.id === selectedClassId);
    if (!cls) return;
    setSubmitting(true);
    try {
      await updateClass({
        ...cls,
        homeworkFile: null as any,
        homeworkDownloaded: null as any,
        homeworkDownloadedAt: null as any,
        homeworkQuiz: null as any,
        studentQuizSubmission: null as any,
        studentSubmission: null as any,
        teacherFeedback: null as any,
      });
      soundEffects.playDelete();
      setSelectedClassId(null);
      setShowDeleteConfirm(false);
    } catch (error) {
      console.error('Error deleting homework:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturnSubmission = async (cls: ClassSession) => {
    if (
      !window.confirm(
        'Bạn có chắc chắn muốn trả lại bài làm để học sinh làm lại? Học sinh sẽ có thể tiếp tục làm và sửa lại bài.'
      )
    ) {
      return;
    }
    setSubmitting(true);
    try {
      const updatedClass: ClassSession = { ...cls };
      if (updatedClass.studentQuizSubmission) {
        updatedClass.studentQuizSubmission = {
          ...updatedClass.studentQuizSubmission,
          isDraft: true,
          score: 'Bản nháp',
        };
      }
      if (updatedClass.studentSubmission) {
        updatedClass.studentSubmission = {
          ...updatedClass.studentSubmission,
          isDraft: true,
        };
      }
      await updateClass(updatedClass);
      soundEffects.playQuizComplete();
      toast.success('Đã trả lại bài làm cho học viên thành công!');
    } catch (error) {
      console.error('Error returning submission:', error);
      toast.error('Lỗi khi trả lại bài làm.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveFeedback = async (cls: ClassSession) => {
    setSubmitting(true);
    try {
      await updateClass({
        ...cls,
        studentQuizSubmission: cls.studentQuizSubmission
          ? {
              ...cls.studentQuizSubmission,
              essayGrades,
              score: grade.trim(),
            }
          : undefined,
        teacherFeedback: {
          comment: comment.trim(),
          grade: grade.trim(),
          feedbackAt: new Date().toISOString(),
        },
      });
      soundEffects.playSuccess();
    } catch (error) {
      console.error('Error saving feedback:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const getSubmissionStatus = useCallback((cls: ClassSession): 'pending' | 'reviewed' | 'no_submission' => {
    const isQuiz = !!cls.homeworkQuiz && cls.homeworkQuiz.length > 0;
    if (isQuiz) {
      if (!cls.studentQuizSubmission || cls.studentQuizSubmission.isDraft) return 'no_submission';
      const hasEssay = cls.homeworkQuiz.some(q => q.needsReview || q.type === 'essay' || q.type === 'audio');
      if (hasEssay && cls.teacherFeedback?.isAutoGraded) return 'pending';
      return 'reviewed';
    }
    if (!cls.studentSubmission || cls.studentSubmission.isDraft) return 'no_submission';
    if (
      cls.teacherFeedback &&
      !cls.teacherFeedback.isAutoGraded &&
      (cls.teacherFeedback.comment || cls.teacherFeedback.grade)
    ) {
      return 'reviewed';
    }
    return 'pending';
  }, []);

  const filteredSessions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return homeworkSessions.filter((cls) => {
      if (query) {
        const studentName = getStudentName(cls.studentId).toLowerCase();
        const topic = cls.topic.toLowerCase();
        if (!studentName.includes(query) && !topic.includes(query)) return false;
      }
      if (filterStatus === 'all') return true;
      return getSubmissionStatus(cls) === filterStatus;
    });
  }, [homeworkSessions, searchQuery, filterStatus, getStudentName, getSubmissionStatus]);

  const selectedClass = useMemo(() => {
    if (!selectedClassId) return undefined;
    const base = classes.find((c) => c.id === selectedClassId);
    const resolved = resolvedClassMap[selectedClassId];
    if (!base) return resolved;
    if (!resolved) return base;
    return isClassSummaryStub(base) ? { ...base, ...resolved } : { ...resolved, ...base };
  }, [classes, resolvedClassMap, selectedClassId]);

  const { totalHomeworks, pendingHomeworks, reviewedHomeworks, noSubmissionHomeworks } = useMemo(() => {
    let pending = 0;
    let reviewed = 0;
    let noSub = 0;
    for (const cls of homeworkSessions) {
      const st = getSubmissionStatus(cls);
      if (st === 'pending') pending++;
      else if (st === 'reviewed') reviewed++;
      else noSub++;
    }
    return {
      totalHomeworks: homeworkSessions.length,
      pendingHomeworks: pending,
      reviewedHomeworks: reviewed,
      noSubmissionHomeworks: noSub,
    };
  }, [homeworkSessions, getSubmissionStatus]);

  return (
    <div className={`space-y-6 relative z-0 px-1 sm:px-2 pt-1 ${isTetActive ? 'tet-tab-page' : ''}`}>
      {!isNationalDayActive && !isTetActive && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-gradient-to-b from-sky-400/15 via-indigo-400/10 to-transparent rounded-full pointer-events-none -z-10 blur-3xl" />
      )}

      {isNationalDayActive && (
        <NationalDayThemeBanner
          subStyle={currentSubStyle}
          onChangeSubStyle={handleSubStyleChange}
          onOpenThemeSettings={onOpenThemeSettings}
        />
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
        className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4"
      >
        <div className="flex flex-col gap-1 items-start min-w-0">
          {isTetActive && (
            <TetTabRibbon
              label="Tết Đinh Mùi 2027 · Bài Tập Về Nhà"
              onOpenThemeSettings={onOpenThemeSettings}
            />
          )}
          <h1
            className={`text-2xl sm:text-4xl font-extrabold tracking-tight pb-0.5 ${
              isNationalDayActive
                ? 'text-[#ffff00] font-black drop-shadow-md'
                : isTetActive
                ? 'tet-tab-heading'
                : 'animate-rainbow-text text-3d-premium'
            }`}
          >
            {isTetActive ? (
              <>
                <span>Homework Management</span>
                <img src="/don-loc/xuan/mai-vang.svg" alt="" aria-hidden="true" />
              </>
            ) : (
              'Homework Management'
            )}
          </h1>
          <p
            className={`font-medium text-sm sm:text-base ${
              isNationalDayActive
                ? 'text-white/90 drop-shadow-sm'
                : isTetActive
                ? 'text-[#785b46]'
                : 'text-slate-600'
            }`}
          >
            Giao bài tập, chấm điểm và phản hồi trực tiếp cho học viên
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full xl:w-auto justify-start xl:justify-end">
          <input
            type="file"
            ref={importFileInputRef}
            accept=".json"
            className="hidden"
            onChange={handleImportHomeworkFile}
          />

          <Button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              importFileInputRef.current?.click();
            }}
            className={`flex items-center gap-2 font-black h-11 px-4 sm:px-5 text-xs sm:text-sm rounded-2xl border-2 border-b-[5px] active:border-b-[2px] active:translate-y-[3px] transition-all duration-75 select-none shrink-0 ${
              isNationalDayActive
                ? 'text-amber-200 bg-red-950/80 hover:bg-red-900 border-red-800 border-b-red-900'
                : isTetActive
                ? 'text-[#146554] bg-[#eef8f1] hover:bg-[#e1f4e7] border-[#9fd4b9] border-b-[#146554]'
                : 'text-sky-800 bg-sky-50/90 hover:bg-sky-100 border-sky-200 border-b-sky-300'
            }`}
            title="Tải lên file bài tập (.json) đã có sẵn để giao bài ngay không cần tạo lại bằng AI"
          >
            <Upload className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${isTetActive ? 'text-[#146554]' : 'text-sky-600'}`} />
            <span>Upload File Đề Bài</span>
          </Button>

          <Button
            type="button"
            onClick={() => {
              soundEffects.playOpen();
              setIsArchiveModalOpenInternal(true);
            }}
            className={`flex items-center gap-2 font-black h-11 px-4 sm:px-5 text-xs sm:text-sm rounded-2xl border-2 border-b-[5px] active:border-b-[2px] active:translate-y-[3px] transition-all duration-75 select-none shrink-0 ${
              isNationalDayActive
                ? 'text-amber-200 bg-amber-950/80 hover:bg-amber-900 border-amber-800 border-b-amber-900'
                : isTetActive
                ? 'text-[#8e4511] bg-[#fff5d9] hover:bg-[#ffebb5] border-[#e7ae5e] border-b-[#b87324]'
                : 'text-amber-800 bg-amber-50/90 hover:bg-amber-100 border-amber-200 border-b-amber-300'
            }`}
            title="Xem các bài tập cũ hơn 1 tháng đã được tự động lưu trữ"
          >
            <Archive className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${isTetActive ? 'text-[#97500e]' : 'text-amber-600'}`} />
            <span>Kho Lưu Trữ ({archivedHomeworkSessions.length})</span>
          </Button>

          <Button
            type="button"
            onClick={() => {
              soundEffects.playOpen();
              setAssignStudentId('');
              setAssignTopic('');
              setAssignFile(null);
              setQuizQuestions([]);
              setQuizSourceText('');
              setHasHomeworkQuiz(false);
              setAssignError('');
              setShowAssignModal(true);
            }}
            className={`flex items-center gap-2 ${
              isNationalDayActive
                ? 'text-[#ffff00] bg-[#da251d] hover:bg-[#eb2d25] hover:border-[#ffff00] hover:shadow-[0_0_15px_rgba(255,255,0,0.6)] border-[#b01e18] border-b-[#8a1713] shadow-[#da251d]/20'
                : isTetActive
                ? 'text-[#fff7dc] bg-gradient-to-b from-[#c32b19] to-[#a11d14] hover:from-[#d43522] hover:to-[#b32218] border-[#e7ae5e] border-b-[#7c160e] shadow-[#aa291c]/20'
                : 'text-white bg-sky-500 hover:bg-sky-400 border-sky-600 border-b-sky-700 shadow-sky-500/15'
            } font-black h-11 px-4 sm:px-5 text-xs sm:text-sm rounded-2xl border-2 border-b-[5px] active:border-b-[2px] active:translate-y-[3px] transition-all duration-75 select-none shrink-0`}
          >
            <Plus className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span>Giao bài tập bổ sung</span>
          </Button>
        </div>
      </motion.div>

      <div
        className={
          isTetActive
            ? 'rounded-[28px] border border-[#e7c488]/80 bg-gradient-to-b from-[#fffbf0]/85 to-[#fff5dd]/70 p-2.5 sm:p-3.5 shadow-[0_8px_28px_rgba(153,41,19,0.06)]'
            : ''
        }
      >
        <HomeworkStats
          totalHomeworks={totalHomeworks}
          pendingHomeworks={pendingHomeworks}
          reviewedHomeworks={reviewedHomeworks}
          noSubmissionHomeworks={noSubmissionHomeworks}
          isNationalDayTheme={isNationalDayActive}
          isTetTheme={isTetActive}
          filterStatus={filterStatus}
          onSelectFilter={setFilterStatus}
        />
      </div>

      {archivedHomeworkSessions.length > 0 && (
        <div
          className={`rounded-2xl p-3 px-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs shadow-2xs border ${
            isTetActive
              ? 'bg-[#fff5dc]/90 border-[#e7c488] text-[#6d3914]'
              : 'bg-amber-50/70 border-amber-200/80 text-amber-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Archive className={`w-4 h-4 shrink-0 ${isTetActive ? 'text-[#aa291c]' : 'text-amber-600'}`} />
            <span>
              Đang hiển thị <b>{activeHomeworkSessions.length} bài tập</b> trong 30 ngày gần nhất. Đã tự động lưu trữ{' '}
              <b>{archivedHomeworkSessions.length} bài tập cũ hơn 1 tháng</b> để chống giật lag.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEffects.playOpen();
              setIsArchiveModalOpenInternal(true);
            }}
            className={`px-3 py-1 font-bold rounded-lg border shadow-2xs transition-colors shrink-0 cursor-pointer ${
              isTetActive
                ? 'text-[#aa291c] bg-[#fffdf7] hover:bg-[#ffefc8] border-[#e7ae5e]'
                : 'text-amber-800 bg-white hover:bg-amber-100 border-amber-300'
            }`}
          >
            Mở Kho Lưu Trữ Bài Tập
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className={`lg:col-span-5 space-y-4 ${isTetActive ? 'tet-harmonized-panel' : ''}`}>
          <StudentSelector
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            filterStatus={filterStatus}
            setFilterStatus={setFilterStatus}
            filteredSessions={filteredSessions}
            selectedClassId={selectedClassId}
            handleSelectClass={handleSelectClass}
            getSubmissionStatus={getSubmissionStatus}
            getStudentName={getStudentName}
          />
        </div>

        <div className={`lg:col-span-7 space-y-3 ${isTetActive ? 'tet-harmonized-panel' : ''}`}>
          {isLoadingSelectedClass && (
            <div className="px-4 py-2.5 bg-sky-50 text-sky-700 text-xs font-semibold rounded-2xl border border-sky-200 flex items-center gap-2">
              <div className="w-3.5 h-3.5 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
              <span>Đang tải câu hỏi & dữ liệu chi tiết buổi học...</span>
            </div>
          )}
          {selectedClassError && selectedClass && (
            <div className="px-4 py-2.5 bg-rose-50 text-rose-700 text-xs font-semibold rounded-2xl border border-rose-200 flex items-center justify-between gap-2">
              <span>{selectedClassError}</span>
              <button
                type="button"
                onClick={() => void loadSelectedClassDetail(selectedClass)}
                className="underline font-bold cursor-pointer bg-transparent border-none text-rose-700"
              >
                Thử lại
              </button>
            </div>
          )}
          {!isLoadingSelectedClass && !selectedClassError && <HomeworkDetailPanel
            selectedClass={selectedClass}
            studentName={selectedClass ? getStudentName(selectedClass.studentId) : ''}
            isEditing={isEditing}
            setIsEditing={setIsEditing}
            showDeleteConfirm={showDeleteConfirm}
            setShowDeleteConfirm={setShowDeleteConfirm}
            editTopic={editTopic}
            setEditTopic={setEditTopic}
            editFileError={editFileError}
            quizQuestions={quizQuestions}
            setQuizQuestions={setQuizQuestions}
            quizGenFile={quizGenFile}
            setQuizGenFile={setQuizGenFile}
            quizGenFileInputRef={quizGenFileInputRef}
            quizQuestionCount={quizQuestionCount}
            setQuizQuestionCount={setQuizQuestionCount}
            quizSourceText={quizSourceText}
            setQuizSourceText={setQuizSourceText}
            isGeneratingQuiz={isGeneratingQuiz}
            onGenerateQuiz={handleGenerateQuiz}
            submitting={submitting}
            downloadingFileId={downloadingFileId}
            setDownloadingFileId={setDownloadingFileId}
            downloadProgress={downloadProgress}
            setDownloadProgress={setDownloadProgress}
            essayGrades={essayGrades}
            onUpdateEssayGrade={handleUpdateEssayGrade}
            onForceSubmit={handleForceSubmit}
            onReturnSubmission={handleReturnSubmission}
            onStartEdit={handleStartEdit}
            onSaveEdit={handleSaveEdit}
            onDeleteHomework={handleDeleteHomework}
            onArchiveClass={async (cls) => {
              try { await changeArchive(cls.id,true); }
              catch { toast.error('Không lưu được trạng thái. Hãy thử lại.'); return; }
              toast.success('Đã chuyển bài tập này vào Kho lưu trữ!');
            }}
            comment={comment}
            setComment={setComment}
            grade={grade}
            setGrade={setGrade}
            onSaveFeedback={handleSaveFeedback}
          />}
        </div>
      </div>

      <AssignHomeworkModal
        isOpen={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        students={students}
        addClass={addClass}
        assignStudentId={assignStudentId}
        setAssignStudentId={setAssignStudentId}
        assignTopic={assignTopic}
        setAssignTopic={setAssignTopic}
        assignFile={assignFile}
        setAssignFile={setAssignFile}
        assignError={assignError}
        setAssignError={setAssignError}
        quizQuestions={quizQuestions}
        setQuizQuestions={setQuizQuestions}
        setHasHomeworkQuiz={setHasHomeworkQuiz}
        quizGenFile={quizGenFile}
        setQuizGenFile={setQuizGenFile}
        quizGenFileInputRef={quizGenFileInputRef}
        quizQuestionCount={quizQuestionCount}
        setQuizQuestionCount={setQuizQuestionCount}
        quizSourceText={quizSourceText}
        setQuizSourceText={setQuizSourceText}
        isGeneratingQuiz={isGeneratingQuiz}
        onGenerateQuiz={handleGenerateQuiz}
        submitting={submitting}
        setSubmitting={setSubmitting}
        onImportJsonClick={() => importFileInputRef.current?.click()}
      />

      <HomeworkArchiveModal
        isOpen={isArchiveOpen}
        onClose={handleCloseArchive}
        classes={classes}
        students={students}
        updateClass={updateClass}
        onRestore={(id) => changeArchive(id,false)}
        onSelectClassForGrading={(cls) => handleSelectClass(cls)}
        onImportHomeworkForAssign={(data) => {
          setAssignTopic(data.topic || '');
          setQuizQuestions(data.questions || []);
          if (data.questions.length > 0) setHasHomeworkQuiz(true);
          if (data.file) setAssignFile(data.file);
          setShowAssignModal(true);
        }}
      />
    </div>
  );
};

export default React.memo(HomeworkManagement);
