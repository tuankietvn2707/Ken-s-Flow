import { createPortal } from 'react-dom';
import React, { useState, useRef } from 'react';
import { Student, ClassSession, QuizQuestion } from '../types';
import { Volume2, BookOpen, Calendar, CheckCircle2, AlertCircle, FileText, Paperclip, Check, Send, Download, HelpCircle, Star, Pencil, Trash2, X, Upload, Sparkles, Plus, Clock, Mic, RotateCcw, Edit3, ArrowLeftRight, PenTool, Headphones, FileUp, Archive } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { downloadBase64File, safeAtob, formatFileSize, calculateQuizSize } from '../lib/utils';
import { Button } from './ui/Button';
import { NumberTicker } from './ui/NumberTicker';
import RichTextEditor from './ui/RichTextEditor';
import { auth, db, storage } from '../firebase';
import { addDoc, collection, getDocs } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { HomeworkStats } from './homework/HomeworkStats';
import { StudentSelector } from './homework/StudentSelector';
import { soundEffects } from '../utils/soundEffects';
import { playTextToSpeech } from '../utils/audioUtils';
import { HomeworkTextEditor } from './homework/HomeworkTextEditor';
import { isClassHomeworkArchived, exportHomeworkPackage, exportQuizQuestionsPackage, parseHomeworkPackageJson } from '../utils/homeworkArchiveUtils';
import HomeworkArchiveModal from './homework/HomeworkArchiveModal';

import NationalDayThemeBanner, { NationalDaySubStyle } from './dashboard/NationalDayThemeBanner';
import { ThemeSettings } from './ThemeSettingsModal';

export const QUESTION_TYPE_CONFIG: Record<string, {
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bgCard: string;
  borderCard: string;
  badgeBg: string;
  badgeText: string;
  numberBg: string;
  activeBtnBg: string;
  defaultPrompt?: string;
}> = {
  'multiple-choice': {
    label: 'Trắc nghiệm',
    shortLabel: 'Trắc nghiệm',
    icon: CheckCircle2,
    color: 'sky',
    bgCard: 'bg-sky-50/30 border-sky-200/90 hover:border-sky-300',
    borderCard: 'border-sky-200',
    badgeBg: 'bg-sky-100 text-sky-800 border-sky-200',
    badgeText: 'text-sky-800',
    numberBg: 'bg-sky-600 text-white',
    activeBtnBg: 'bg-sky-600 text-white border-sky-600 shadow-xs'
  },
  'fill-blank': {
    label: 'Điền từ',
    shortLabel: 'Điền từ',
    icon: Edit3,
    color: 'emerald',
    bgCard: 'bg-emerald-50/30 border-emerald-200/90 hover:border-emerald-300',
    borderCard: 'border-emerald-200',
    badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    badgeText: 'text-emerald-800',
    numberBg: 'bg-emerald-600 text-white',
    activeBtnBg: 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
  },
  'cloze': {
    label: 'Đoạn văn điền từ',
    shortLabel: 'Đoạn văn',
    icon: FileText,
    color: 'purple',
    bgCard: 'bg-purple-50/30 border-purple-200/90 hover:border-purple-300',
    borderCard: 'border-purple-200',
    badgeBg: 'bg-purple-100 text-purple-800 border-purple-200',
    badgeText: 'text-purple-800',
    numberBg: 'bg-purple-600 text-white',
    activeBtnBg: 'bg-purple-600 text-white border-purple-600 shadow-xs'
  },
  'ordering': {
    label: 'Sắp xếp câu',
    shortLabel: 'Sắp xếp',
    icon: ArrowLeftRight,
    color: 'amber',
    bgCard: 'bg-amber-50/30 border-amber-200/90 hover:border-amber-300',
    borderCard: 'border-amber-200',
    badgeBg: 'bg-amber-100 text-amber-800 border-amber-200',
    badgeText: 'text-amber-800',
    numberBg: 'bg-amber-600 text-white',
    activeBtnBg: 'bg-amber-600 text-white border-amber-600 shadow-xs'
  },
  'essay': {
    label: 'Tự luận',
    shortLabel: 'Tự luận',
    icon: PenTool,
    color: 'teal',
    bgCard: 'bg-teal-50/30 border-teal-200/90 hover:border-teal-300',
    borderCard: 'border-teal-200',
    badgeBg: 'bg-teal-100 text-teal-800 border-teal-200',
    badgeText: 'text-teal-800',
    numberBg: 'bg-teal-600 text-white',
    activeBtnBg: 'bg-teal-600 text-white border-teal-600 shadow-xs'
  },
  'audio': {
    label: 'Ghi âm',
    shortLabel: 'Ghi âm',
    icon: Mic,
    color: 'rose',
    bgCard: 'bg-rose-50/30 border-rose-200/90 hover:border-rose-300',
    borderCard: 'border-rose-200',
    badgeBg: 'bg-rose-100 text-rose-800 border-rose-200',
    badgeText: 'text-rose-800',
    numberBg: 'bg-rose-600 text-white',
    activeBtnBg: 'bg-rose-600 text-white border-rose-600 shadow-xs'
  },
  'listen-fill': {
    label: 'Nghe & Chép chính tả',
    shortLabel: 'Nghe & Chép',
    icon: Headphones,
    color: 'indigo',
    bgCard: 'bg-indigo-50/30 border-indigo-200/90 hover:border-indigo-300',
    borderCard: 'border-indigo-200',
    badgeBg: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    badgeText: 'text-indigo-800',
    numberBg: 'bg-indigo-600 text-white',
    activeBtnBg: 'bg-indigo-600 text-white border-indigo-600 shadow-xs',
    defaultPrompt: 'Lắng nghe và chép lại câu tiếng Anh chính xác:'
  }
};

const normalizeText = (text: string) => {
  return text.trim().toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()?"']/g, "").replace(/\s{2,}/g, " ");
};

const ensureQuizAudioData = async (questions: QuizQuestion[]): Promise<QuizQuestion[]> => {
  if (!questions || questions.length === 0) return questions;
  
  const processedQuestions = [];
  
  for (const q of questions) {
    const textToPlay = q.correctText || q.questionText;
    let currentAudioData = q.audioData;
    
    if ((q.type === 'listen-fill' || q.type === 'audio') && textToPlay && !currentAudioData) {
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: textToPlay, gender: 'Female' })
        });
        if (res.ok) {
          const data = await res.json();
          if (data.audioData) {
            currentAudioData = data.audioData;
          }
        }
      } catch (e) {
        console.warn('Could not pre-generate audio for question:', e);
      }
      // Add a small delay to avoid rate limits
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    if (currentAudioData && currentAudioData.startsWith('data:audio')) {
      try {
        let base64String = currentAudioData;
        if (base64String.startsWith('data:audio/mp3;base64,')) {
          base64String = base64String.replace('data:audio/mp3;base64,', '');
        } else if (base64String.startsWith('data:audio/mpeg;base64,')) {
          base64String = base64String.replace('data:audio/mpeg;base64,', '');
        } else if (base64String.startsWith('data:audio/webm;base64,')) {
          base64String = base64String.replace('data:audio/webm;base64,', '');
        }
        
        // Support for generic data uri without explicit mimetype in replace
        const parts = currentAudioData.split(',');
        if (parts.length === 2 && parts[0].includes('base64')) {
           base64String = parts[1];
        }
        
        const byteCharacters = atob(base64String);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'audio/mp3' });
        
        const storageRef = ref(storage, `quiz_audio/${Date.now()}_${Math.random().toString(36).substring(7)}.mp3`);
        const snapshot = await uploadBytes(storageRef, blob);
        const downloadUrl = await getDownloadURL(snapshot.ref);
        
        processedQuestions.push({ ...q, audioData: downloadUrl });
        continue;
      } catch (uploadError) {
        console.error('Error uploading TTS audio to Storage:', uploadError);
        processedQuestions.push({ ...q, audioData: currentAudioData });
        continue;
      }
    }
    
    processedQuestions.push({ ...q, audioData: currentAudioData });
  }
  
  return processedQuestions;
};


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
  classes, 
  updateClass, 
  addClass, 
  themeSettings, 
  setThemeSettings, 
  onOpenThemeSettings,
  isHomeworkArchiveModalOpen,
  onCloseHomeworkArchiveModal
}: HomeworkManagementProps) => {
  const [localSubStyle, setLocalSubStyle] = useState<NationalDaySubStyle>('classic-red');
  const isNationalDayActive = themeSettings ? themeSettings.isNationalDayEnabled : true;
  const currentSubStyle = themeSettings ? themeSettings.subStyle : localSubStyle;

  // Homework Archive Modal state
  const [isArchiveModalOpenInternal, setIsArchiveModalOpenInternal] = useState(false);
  const isArchiveOpen = isHomeworkArchiveModalOpen || isArchiveModalOpenInternal;
  const handleCloseArchive = () => {
    if (onCloseHomeworkArchiveModal) onCloseHomeworkArchiveModal();
    setIsArchiveModalOpenInternal(false);
  };

  const importFileInputRef = useRef<HTMLInputElement>(null);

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
        if (parsed.questions.length > 0) {
          setHasHomeworkQuiz(true);
        }
        if (parsed.homeworkFile) {
          setAssignFile(parsed.homeworkFile);
        }
        setAssignError('');
        setShowAssignModal(true);

        soundEffects.playSuccess();
        toast.success(`Đã tải lên file đề bài "${file.name}"! Nạp thành công ${parsed.questions.length} câu hỏi mà không cần gọi AI.`);
      } catch (err: any) {
        console.error(err);
        toast.error(err.message || 'Lỗi khi đọc file bài tập JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSubStyleChange = (newStyle: NationalDaySubStyle) => {
    if (setThemeSettings) {
      setThemeSettings(prev => {
        const updated = { ...prev, subStyle: newStyle };
        localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
        return updated;
      });
    } else {
      setLocalSubStyle(newStyle);
    }
  };

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignStudentId, setAssignStudentId] = useState('');
  const [assignTopic, setAssignTopic] = useState('');
  const [assignFile, setAssignFile] = useState<{ name: string, type: string, size: number, data: string } | null>(null);
  const [assignError, setAssignError] = useState('');

  // AI Quiz Generation states for Assign Modal
  const [quizGenFile, setQuizGenFile] = useState<{ name: string, data: string, type: string } | null>(null);
  const quizGenFileInputRef = useRef<HTMLInputElement>(null);
  const [quizQuestionCount, setQuizQuestionCount] = useState<number>(5);
  const [quizSourceText, setQuizSourceText] = useState('');

  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [hasHomeworkQuiz, setHasHomeworkQuiz] = useState(false);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);

  
  const handleGenerateQuiz = async () => {
    setIsGeneratingQuiz(true);
    setAssignError('');
    const currentTopic = isEditing ? editTopic : assignTopic;
    try {
      let payloadFileData = quizGenFile?.data;
      let payloadFileType = quizGenFile?.type;
      
      if (!payloadFileData && quizSourceText.trim()) {
        payloadFileData = 'data:text/plain;charset=utf-8;base64,' + btoa(unescape(encodeURIComponent(quizSourceText.trim())));
        payloadFileType = 'text/plain';
      }

      const response = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          topic: currentTopic,
          fileData: payloadFileData,
          fileType: payloadFileType,
          count: quizQuestionCount
        })
      });

      const responseText = await response.text();
      let responseData;
      try {
        responseData = JSON.parse(responseText);
      } catch (e) {
        throw new Error(`Phản hồi từ server không hợp lệ (Không phải JSON): ${responseText.slice(0, 200)}...`);
      }

      if (!response.ok) {
        throw new Error(responseData?.error || 'Failed to generate quiz');
      }

      const generatedQuestions = responseData;
      
      const newQuestions = generatedQuestions.map((q: any) => {
        let opts = q.options;
        const qType = q.type || 'multiple-choice';
        let qText = q.questionText || '';
        if (qType === 'ordering') {
          if (!opts || opts.length === 0) {
            const text = q.correctText || '';
            opts = text.split(/\s+/).map((w: string) => w.trim().replace(/^[.,\/#!$%\^&\*;:{}=\-_`~()?]+|[.,\/#!$%\^&\*;:{}=\-_`~()?]+$/g, "")).filter((w: string) => w !== '');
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
          audioData: q.audioData || undefined
        };
      });

      setQuizQuestions(prev => [...prev, ...newQuestions]);
      toast.success('Đã tạo thành công câu hỏi bằng AI!');
    } catch (error: any) {
      console.error("AI Generation error:", error);
      setAssignError(error.message);
      toast.error(error.message);
    } finally {
      setIsGeneratingQuiz(false);
    }
  };



  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [grade, setGrade] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'reviewed' | 'no_submission'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [essayGrades, setEssayGrades] = useState<{ [qId: string]: { isCorrect: boolean, isCorrectPlus?: boolean, comment?: string } }>({});

  // Editing and Deleting State
  const [isEditing, setIsEditing] = useState(false);
  const [editTopic, setEditTopic] = useState('');
  const [editFile, setEditFile] = useState<{ name: string, type: string, size: number, data: string } | null>(null);
  const [editFileError, setEditFileError] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  // Find class sessions with assigned homework (only for students, not clients)
  // Split into active (past 30 days) and archived (> 30 days) to prevent any UI lag!
  const isArchived = (cls: ClassSession) => isClassHomeworkArchived(cls);

  const activeHomeworkSessions = classes.filter(cls => {
    const student = students.find(s => s.id === cls.studentId);
    const isClient = student?.role === 'client';
    if (isClient) return false;
    const hasHw = !!cls.homeworkFile || (!!cls.homeworkQuiz && cls.homeworkQuiz.length > 0);
    if (!hasHw) return false;
    return !isArchived(cls);
  });

  const archivedHomeworkSessions = classes.filter(cls => {
    const student = students.find(s => s.id === cls.studentId);
    const isClient = student?.role === 'client';
    if (isClient) return false;
    const hasHw = !!cls.homeworkFile || (!!cls.homeworkQuiz && cls.homeworkQuiz.length > 0);
    if (!hasHw) return false;
    return isArchived(cls);
  });

  // Active sessions are used for the main page
  const homeworkSessions = activeHomeworkSessions;

  const getStudentName = (id: string) => {
    const student = students.find(s => s.id === id);
    return student ? student.name : 'Unknown Student';
  };

  const calculateQuizScore = (cls: ClassSession, currentEssayGrades: { [qId: string]: { isCorrect: boolean, comment?: string } }) => {
    if (!cls.homeworkQuiz || !cls.studentQuizSubmission) return '';
    
    let correctCount = 0;
    let totalPointsCount = 0;
    
    cls.homeworkQuiz.forEach(q => {
      const qType = q.type || 'multiple-choice';
      if (qType === 'multiple-choice') {
        totalPointsCount++;
        const studentAns = cls.studentQuizSubmission?.answers?.[q.id];
        if (studentAns === q.correctOptionIndex) {
          correctCount++;
        }
      } else if (qType === 'fill-blank' || qType === 'ordering' || qType === 'listen-fill') {
        totalPointsCount++;
        const studentAns = normalizeText(String(cls.studentQuizSubmission?.answers?.[q.id] || ''));
        const correctAns = normalizeText(String(q.correctText || ''));
        if (studentAns === correctAns) {
          correctCount++;
        }
      } else if (qType === 'cloze') {
        const answersObjStr = cls.studentQuizSubmission?.answers?.[q.id];
        let answersObj: { [key: string]: string } = {};
        try {
          answersObj = JSON.parse(String(answersObjStr || '{}'));
        } catch (e) {}
        const correctAnswers = q.clozeAnswers || [];
        correctAnswers.forEach((correctAns, idx) => {
          totalPointsCount++;
          const studentWord = normalizeText(String(answersObj[idx] || ''));
          const correctWord = normalizeText(String(correctAns || ''));
          if (studentWord === correctWord) {
            correctCount++;
          }
        });
      } else if (qType === 'essay' || qType === 'audio') {
        totalPointsCount++;
        const gradeInfo = currentEssayGrades[q.id];
        if (gradeInfo?.isCorrect) {
          correctCount++;
        }
      }
    });

    return `${correctCount}/${totalPointsCount}`;
  };

  const handleUpdateEssayGrade = (qId: string, isCorrect: boolean, isCorrectPlus: boolean = false, questionComment?: string) => {
    const updatedGrades = {
      ...essayGrades,
      [qId]: {
        isCorrect,
        isCorrectPlus,
        comment: questionComment !== undefined ? questionComment : (essayGrades[qId]?.comment || '')
      }
    };
    setEssayGrades(updatedGrades);
    
    const cls = classes.find(c => c.id === selectedClassId);
    if (cls) {
      const newScore = calculateQuizScore(cls, updatedGrades);
      setGrade(newScore);
    }
  };

  const handleSelectClass = (cls: ClassSession) => {
    setSelectedClassId(cls.id);
    setComment(cls.teacherFeedback?.comment || '');
    setGrade(cls.teacherFeedback?.grade || '');
    // Load essayGrades if available from studentQuizSubmission
    setEssayGrades((cls.studentQuizSubmission as any)?.essayGrades || {});
    setIsEditing(false);
    setShowDeleteConfirm(false);
    setEditTopic('');
    setEditFile(null);
    setQuizSourceText('');
    setQuizGenFile(null);
    setEditFileError('');
  };

  const handleEditFileChange = (file: File) => {
    setEditFileError('');
    // Increase size limit to 50MB to align with ClassTracker
    const MAX_SIZE = 50 * 1024 * 1024; // 50MB
    if (file.size > MAX_SIZE) {
      setEditFileError('File vượt quá giới hạn 50MB. Vui lòng chọn file nhỏ hơn.');
      return;
    }
    
    toast.promise(
      (async () => {
        const storageRef = ref(storage, `homework_files/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`);
        const snapshot = await uploadBytes(storageRef, file);
        const downloadUrl = await getDownloadURL(snapshot.ref);
        setEditFile({
          name: file.name,
          type: file.type,
          size: file.size,
          data: downloadUrl
        });
      })(),
      {
        loading: 'Đang tải file lên...',
        success: 'Tải file lên thành công!',
        error: 'Lỗi khi tải file. Vui lòng thử lại.'
      }
    );
  };

  const handleStartEdit = () => {
    const cls = classes.find(c => c.id === selectedClassId);
    if (!cls) return;
    setEditTopic(cls.topic);
    setEditFile(cls.homeworkFile || null);
    setQuizQuestions(cls.homeworkQuiz || []);
    setEditFileError('');
    setIsEditing(true);
    setShowDeleteConfirm(false);
  };

  const handleSaveEdit = async () => {
    const cls = classes.find(c => c.id === selectedClassId);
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
      const updatedClass: ClassSession = {
        ...cls,
        topic: editTopic.trim(),
        homeworkQuiz: processedQuiz
      };
      await updateClass(updatedClass);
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
      let updatedClass = { ...cls };

      if (cls.homeworkQuiz && cls.homeworkQuiz.length > 0) {
        // Quiz force submit
        const draftAnswers = cls.studentQuizSubmission?.answers || {};
        
        let correctCount = 0;
        let gradableCount = 0;
        let hasEssay = false;

        cls.homeworkQuiz.forEach(q => {
          const qType = q.type || 'multiple-choice';
          if (qType === 'multiple-choice') {
            gradableCount++;
            if (draftAnswers[q.id] === q.correctOptionIndex) {
              correctCount++;
            }
          } else if (qType === 'fill-blank' || qType === 'ordering' || qType === 'listen-fill') {
            gradableCount++;
            const studentAns = normalizeText(String(draftAnswers[q.id] || ''));
            const correctAns = normalizeText(String(q.correctText || ''));
            if (studentAns === correctAns) {
              correctCount++;
            }
          } else if (qType === 'cloze') {
            const val = draftAnswers[q.id];
            try {
              const obj = JSON.parse(String(val || '{}'));
              const answers = q.clozeAnswers || [];
              answers.forEach((correctAns, idx) => {
                gradableCount++;
                const studentWord = normalizeText(String(obj[idx] || ''));
                const correctWord = normalizeText(String(correctAns || ''));
                if (studentWord === correctWord) {
                  correctCount++;
                }
              });
            } catch (e) {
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
          isForceSubmitted: true
        };

        updatedClass.teacherFeedback = {
          comment: commentStr,
          grade: scoreStr,
          feedbackAt: new Date().toISOString(),
          isAutoGraded: true
        };
      } else {
        // Traditional force submit
        updatedClass.studentSubmission = {
          text: cls.studentSubmission?.text || 'Không có câu trả lời (Gia sư yêu cầu nộp bài)',
          file: cls.studentSubmission?.file || null,
          submittedAt: new Date().toISOString(),
          isDraft: false,
          isForceSubmitted: true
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
    const cls = classes.find(c => c.id === selectedClassId);
    if (!cls) return;
    setSubmitting(true);
    try {
      const updatedClass: ClassSession = {
        ...cls,
        homeworkFile: null as any,
        homeworkDownloaded: null as any,
        homeworkDownloadedAt: null as any,
        homeworkQuiz: null as any,
        studentQuizSubmission: null as any,
        studentSubmission: null as any,
        teacherFeedback: null as any
      };
      await updateClass(updatedClass);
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
    if (!window.confirm("Bạn có chắc chắn muốn trả lại bài làm để học sinh làm lại? Học sinh sẽ có thể tiếp tục làm và sửa lại bài.")) {
      return;
    }
    setSubmitting(true);
    try {
      const updatedClass: ClassSession = { ...cls };
      
      if (updatedClass.studentQuizSubmission) {
        updatedClass.studentQuizSubmission = {
          ...updatedClass.studentQuizSubmission,
          isDraft: true,
          score: 'Bản nháp'
        };
      }
      if (updatedClass.studentSubmission) {
        updatedClass.studentSubmission = {
          ...updatedClass.studentSubmission,
          isDraft: true
        };
      }
      
      await updateClass(updatedClass);
      soundEffects.playQuizComplete();
      toast.success('Đã trả lại bài làm cho học viên thành công!');
    } catch (error) {
      console.error("Error returning submission:", error);
      toast.error('Lỗi khi trả lại bài làm.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveFeedback = async (cls: ClassSession) => {
    setSubmitting(true);
    try {
      const updatedClass: ClassSession = {
        ...cls,
        studentQuizSubmission: cls.studentQuizSubmission ? {
          ...cls.studentQuizSubmission,
          essayGrades: essayGrades,
          score: grade.trim()
        } : undefined,
        teacherFeedback: {
          comment: comment.trim(),
          grade: grade.trim(),
          feedbackAt: new Date().toISOString()
        }
      };
      await updateClass(updatedClass);
      soundEffects.playSuccess();
    } catch (error) {
      console.error('Error saving feedback:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const getSubmissionStatus = (cls: ClassSession) => {
    const isQuiz = !!cls.homeworkQuiz && cls.homeworkQuiz.length > 0;
    if (isQuiz) {
      if (!cls.studentQuizSubmission || cls.studentQuizSubmission.isDraft) return 'no_submission';
      const hasEssay = cls.homeworkQuiz.some(q => q.type === 'essay' || q.type === 'audio');
      if (hasEssay && cls.teacherFeedback?.isAutoGraded) {
        return 'pending';
      }
      return 'reviewed';
    }
    if (!cls.studentSubmission || cls.studentSubmission.isDraft) return 'no_submission';
    if (cls.teacherFeedback && !cls.teacherFeedback.isAutoGraded && (cls.teacherFeedback.comment || cls.teacherFeedback.grade)) return 'reviewed';
    return 'pending';
  };

  // Filter and search
  const filteredSessions = homeworkSessions.filter(cls => {
    const studentName = getStudentName(cls.studentId).toLowerCase();
    const topic = cls.topic.toLowerCase();
    const query = searchQuery.toLowerCase();
    const matchesSearch = studentName.includes(query) || topic.includes(query);

    const status = getSubmissionStatus(cls);
    if (filterStatus === 'all') return matchesSearch;
    return status === filterStatus && matchesSearch;
  });

  const selectedClass = classes.find(c => c.id === selectedClassId);

  const totalHomeworks = homeworkSessions.length;
  const pendingHomeworks = homeworkSessions.filter(cls => getSubmissionStatus(cls) === 'pending').length;
  const reviewedHomeworks = homeworkSessions.filter(cls => getSubmissionStatus(cls) === 'reviewed').length;
  const noSubmissionHomeworks = homeworkSessions.filter(cls => getSubmissionStatus(cls) === 'no_submission').length;

  return (
    <div className="space-y-6 relative z-0 px-1 sm:px-2 pt-1">
      {/* Background Ambient Glows depending on theme */}
      {!isNationalDayActive && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-gradient-to-b from-sky-400/15 via-indigo-400/10 to-transparent rounded-full pointer-events-none -z-10 blur-3xl"></div>
      )}

      {/* 2/9 National Day Theme Header Banner */}
      {isNationalDayActive && (
        <NationalDayThemeBanner 
          subStyle={currentSubStyle}
          onChangeSubStyle={handleSubStyleChange}
          onOpenThemeSettings={onOpenThemeSettings}
        />
      )}

      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.1 }}
        className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
      >
        <div className="flex flex-col gap-1 items-start">
          <h1 className={`text-3xl sm:text-4xl font-extrabold tracking-tight pb-1 ${isNationalDayActive ? 'text-[#ffff00] font-black drop-shadow-md' : 'animate-rainbow-text text-3d-premium'}`}>
            Homework Management
          </h1>
          <p className={`font-medium text-lg ${isNationalDayActive ? 'text-white/90 drop-shadow-sm' : 'text-slate-600'}`}>Assign and grade homework directly</p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-start sm:justify-end flex-wrap sm:flex-nowrap">
          <input
            type="file"
            ref={importFileInputRef}
            accept=".json"
            className="hidden"
            onChange={handleImportHomeworkFile}
          />

          {/* Import Homework JSON button */}
          <Button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              importFileInputRef.current?.click();
            }}
            className={`flex items-center gap-2 font-black h-12 px-5 rounded-2xl border-2 border-b-[6px] active:border-b-[2px] active:translate-y-[4px] transition-all duration-75 select-none shrink-0 ${
              isNationalDayActive 
                ? 'text-amber-200 bg-red-950/80 hover:bg-red-900 border-red-800 border-b-red-900' 
                : 'text-sky-800 bg-sky-50/90 hover:bg-sky-100 border-sky-200 border-b-sky-300'
            }`}
            title="Tải lên file bài tập (.json) đã có sẵn để giao bài ngay không cần tạo lại bằng AI"
          >
            <Upload className="w-5 h-5 shrink-0 text-sky-600" />
            <span>Upload File Đề Bài</span>
          </Button>

          {/* Homework Archive quick access button */}
          <Button
            type="button"
            onClick={() => {
              soundEffects.playOpen();
              setIsArchiveModalOpenInternal(true);
            }}
            className={`flex items-center gap-2 font-black h-12 px-5 rounded-2xl border-2 border-b-[6px] active:border-b-[2px] active:translate-y-[4px] transition-all duration-75 select-none shrink-0 ${
              isNationalDayActive 
                ? 'text-amber-200 bg-amber-950/80 hover:bg-amber-900 border-amber-800 border-b-amber-900' 
                : 'text-amber-800 bg-amber-50/90 hover:bg-amber-100 border-amber-200 border-b-amber-300'
            }`}
            title="Xem các bài tập cũ hơn 1 tháng đã được tự động lưu trữ"
          >
            <Archive className="w-5 h-5 shrink-0 text-amber-600" />
            <span>Kho Lưu Trữ ({archivedHomeworkSessions.length})</span>
          </Button>

          {/* Assign Supplementary Homework button */}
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
                : 'text-white bg-sky-500 hover:bg-sky-400 border-sky-600 border-b-sky-700 shadow-sky-500/15'
            } font-black h-12 px-6 rounded-2xl border-2 border-b-[6px] active:border-b-[2px] active:translate-y-[4px] transition-all duration-75 select-none shrink-0`}
          >
            <Plus className="w-5 h-5 shrink-0" />
            <span>Assign Supplementary Homework</span>
          </Button>
        </div>
      </motion.div>

      {/* 3D KPI Cards */}
      <HomeworkStats
        totalHomeworks={totalHomeworks}
        pendingHomeworks={pendingHomeworks}
        reviewedHomeworks={reviewedHomeworks}
        noSubmissionHomeworks={noSubmissionHomeworks}
        isNationalDayTheme={isNationalDayActive}
      />

      {/* Optimization Notice Banner */}
      {archivedHomeworkSessions.length > 0 && (
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3 px-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-amber-900 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <Archive className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Đang hiển thị <b>{activeHomeworkSessions.length} bài tập</b> trong 30 ngày gần nhất. Đã tự động lưu trữ <b>{archivedHomeworkSessions.length} bài tập cũ hơn 1 tháng</b> để chống giật lag.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEffects.playOpen();
              setIsArchiveModalOpenInternal(true);
            }}
            className="px-3 py-1 font-bold text-amber-800 bg-white hover:bg-amber-100 rounded-lg border border-amber-300 shadow-2xs transition-colors shrink-0 cursor-pointer"
          >
            Mở Kho Lưu Trữ Bài Tập
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: List of assignments */}
        <div className="lg:col-span-5 space-y-4">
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

        {/* Right column: Details and Feedback */}
        <div className="lg:col-span-7">
          {selectedClass ? (
            <motion.div
              layoutId={`detail-${selectedClass.id}`}
              className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.02)] rounded-[32px] p-6 space-y-6 relative overflow-hidden"
            >
              <div className="bg-noise rounded-[32px]"></div>
              <div className="relative z-10 flex flex-col gap-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-slate-100 pb-5">
                <div>
                  <span className="text-xs font-black text-sky-600 uppercase tracking-widest">Chi tiết bài tập</span>
                  <h3 className="text-xl font-extrabold text-slate-800 mt-0.5">{getStudentName(selectedClass.studentId)}</h3>
                  <p className="text-xs font-semibold text-slate-400 mt-1 flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    Buổi học: {new Date(selectedClass.date).toLocaleDateString('vi-VN')} Chủ đề: "{selectedClass.topic}"
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {selectedClass.homeworkFile && (
                    <button
                      type="button"
                      disabled={downloadingFileId !== null}
                      onClick={async () => {
                        if (!selectedClass.homeworkFile) return;
                        if (selectedClass.homeworkFile.data === 'chunked') {
                          const tutorId = auth.currentUser?.uid;
                          if (!tutorId) {
                            toast.error('Không tìm thấy thông tin gia sư.');
                            return;
                          }
                          setDownloadingFileId('homework_file');
                          setDownloadProgress(0);
                          const toastId = toast.loading('Đang chuẩn bị tải tệp về: 0%');
                          let progress = 0;
                          let interval: any = null;
                          interval = setInterval(() => {
                            progress += Math.floor(Math.random() * 15) + 5;
                            if (progress > 95) progress = 95;
                            setDownloadProgress(progress);
                            toast.loading(`Đang tải tệp về: ${progress}%`, { id: toastId });
                          }, 150);

                          try {
                            const chunksRef = collection(db, `users/${tutorId}/classes/${selectedClass.id}/chunks`);
                            const snapshot = await getDocs(chunksRef);
                            if (interval) clearInterval(interval);
                            
                            setDownloadProgress(98);
                            toast.loading(`Đang xử lý tệp: 98%`, { id: toastId });
                            
                            let sortedChunks = snapshot.docs.map(d => d.data());
                            sortedChunks.sort((a, b) => a.chunkIndex - b.chunkIndex);
                            const fullBase64 = sortedChunks.map(c => c.data).join('');
                            
                            setDownloadProgress(100);
                            downloadBase64File(fullBase64, selectedClass.homeworkFile.name);
                            
                            toast.dismiss(toastId);
                            toast.success('Tải tệp xuống thành công!');
                          } catch (error) {
                            if (interval) clearInterval(interval);
                            console.error("Error downloading chunks:", error);
                            toast.dismiss(toastId);
                            toast.error('Lỗi khi tải tệp.');
                          } finally {
                            if (interval) clearInterval(interval);
                            setTimeout(() => {
                              setDownloadingFileId(null);
                              setDownloadProgress(0);
                            }, 500);
                          }
                        } else {
                          try {
                            downloadBase64File(selectedClass.homeworkFile.data, selectedClass.homeworkFile.name);
                          } catch (error) {
                            console.error("Error downloading file:", error);
                            toast.error('Lỗi khi tải tệp.');
                          }
                        }
                      }}
                      className={`px-3.5 py-1.5 text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer relative overflow-hidden ${
                        downloadingFileId === 'homework_file'
                          ? 'text-sky-800 bg-sky-100 border border-sky-200 pointer-events-none'
                          : 'text-sky-700 bg-sky-50 hover:bg-sky-100/65 border border-sky-100'
                      }`}
                    >
                      {downloadingFileId === 'homework_file' && (
                        <div className="absolute inset-y-0 left-0 bg-sky-200/50 transition-all duration-200" style={{ width: `${downloadProgress}%` }} />
                      )}
                      <span className="relative flex items-center gap-1.5">
                        {downloadingFileId === 'homework_file' ? (
                          <>
                            <span className="w-3.5 h-3.5 border-2 border-sky-700 border-t-transparent rounded-full animate-spin shrink-0" />
                            Đang tải ({downloadProgress}%)
                          </>
                        ) : (
                          <>
                            <Download className="w-3.5 h-3.5" /> Đề bài gốc
                          </>
                        )}
                      </span>
                    </button>
                  )}

                  {!isEditing && (
                    <>
                      <button
                        type="button"
                        onClick={() => exportHomeworkPackage(selectedClass, getStudentName(selectedClass.studentId))}
                        className="px-3.5 py-1.5 text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100/65 border border-sky-100 rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                        title="Xuất file bài tập (.json) để lưu trữ hoặc dùng lại"
                      >
                        <Download className="w-3.5 h-3.5" /> Xuất file (.json)
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          soundEffects.playClick();
                          await updateClass({ ...selectedClass, isHomeworkArchived: true, isHomeworkActive: false });
                          toast.success('Đã chuyển bài tập này vào Kho lưu trữ!');
                        }}
                        className="px-3.5 py-1.5 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100/65 border border-amber-100 rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                        title="Chuyển bài tập này vào Kho lưu trữ"
                      >
                        <Archive className="w-3.5 h-3.5" /> Lưu trữ
                      </button>
                      <button
                        type="button"
                        onClick={handleStartEdit}
                        className="px-3.5 py-1.5 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100/65 border border-amber-100 rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(true)}
                        className="px-3.5 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100/65 border border-rose-100 rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Xoá
                      </button>
                    </>
                  )}
                </div>
              </div>

              {showDeleteConfirm && (
                <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in zoom-in-95 duration-200">
                  <div className="flex items-center gap-2.5">
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-rose-900">Xác nhận xoá bài tập này?</p>
                      <p className="text-xs font-medium text-rose-700">Thao tác này sẽ xoá đề bài và các bài nộp liên quan của học sinh.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className="px-3 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-700 bg-white border border-slate-200 rounded-xl shadow-sm transition-all cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      onClick={handleDeleteHomework}
                      disabled={submitting}
                      className="px-3 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-sm transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> {submitting ? 'Đang xoá...' : 'Xoá ngay'}
                    </button>
                  </div>
                </div>
              )}

              {/* Assignment details or editing form */}
              {isEditing ? (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">Chỉnh sửa bài tập</h4>
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500">Chủ đề bài học (Tên bài tập)</label>
                      <input
                        type="text"
                        value={editTopic}
                        onChange={e => setEditTopic(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-400 transition-all"
                        placeholder="Nhập tên bài tập hoặc chủ đề..."
                      />
                    </div>

                      <div className="space-y-4 border border-sky-100/50 rounded-2xl p-4 bg-sky-50/10 max-h-[450px] overflow-y-auto">
                        <div className="flex flex-col gap-2.5 bg-white/90 backdrop-blur-xl p-3 rounded-2xl border border-sky-100/50 sticky top-0 z-10 shadow-sm sm:flex-row sm:justify-between sm:items-center">
                          <div className="flex justify-between items-center w-full sm:w-auto gap-2">
                            <label className="text-xs font-black text-sky-950 uppercase tracking-wide flex items-center gap-1.5">
                              <FileText className="w-4 h-4 text-sky-600" />
                              <span>Câu hỏi ({quizQuestions.length})</span>
                            </label>
                            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs select-none">
                              <Sparkles className="w-2.5 h-2.5 text-emerald-600" />
                              Gemini 3.8 Flash • Free
                            </span>
                            
                            <button
                              type="button"
                              onClick={() => {
                                setQuizQuestions(prev => [
                                  ...prev,
                                  {
                                    id: crypto.randomUUID(),
                                    questionText: '',
                                    type: 'multiple-choice',
                                    options: ['', '', '', ''],
                                    correctOptionIndex: 0
                                  }
                                ]);
                              }}
                              className="sm:hidden px-2 py-1 text-[10px] font-black uppercase text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-all flex items-center gap-1 cursor-pointer shadow-xs border-none"
                            >
                              <Plus className="w-3 h-3" /> Thêm câu
                            </button>
                          </div>
                          
                          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-start sm:justify-end">
                            <input
                              type="file"
                              ref={quizGenFileInputRef}
                              className="hidden"
                              accept=".pdf,image/*,.docx,.txt"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const reader = new FileReader();
                                  reader.onload = (event) => {
                                    setQuizGenFile({
                                      name: file.name,
                                      type: file.type,
                                      data: event.target?.result as string
                                    });
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                            />
                            
                            {quizGenFile && (
                              <div className="flex items-center gap-1 bg-sky-50 border border-sky-100 px-2 py-1 rounded-xl text-[10px] text-sky-700">
                                <span className="truncate max-w-[80px] font-semibold">{quizGenFile.name}</span>
                                <button type="button" onClick={() => setQuizGenFile(null)} className="text-rose-500 hover:text-rose-700 bg-transparent border-none p-0 cursor-pointer"><X className="w-3 h-3" /></button>
                              </div>
                            )}
                            
                            <div className="flex items-center gap-1 bg-white border border-slate-200 px-2.5 py-1 rounded-xl shadow-xs">
                              <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider select-none">Số câu:</span>
                              <input
                                type="number"
                                min={1}
                                max={50}
                                value={quizQuestionCount}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value, 10);
                                  setQuizQuestionCount(isNaN(val) ? 5 : val);
                                }}
                                className="bg-transparent text-slate-800 text-[11px] font-black focus:outline-none w-8 text-center border-none p-0 focus:ring-0"
                              />
                            </div>
                            
                            <button
                              type="button"
                              onClick={() => {
                                if (!quizGenFile && !quizSourceText.trim()) {
                                  quizGenFileInputRef.current?.click();
                                } else {
                                  handleGenerateQuiz();
                                }
                              }}
                              disabled={isGeneratingQuiz}
                              className="px-2.5 py-1.5 text-[11px] font-bold text-sky-700 bg-sky-100 hover:bg-sky-200 disabled:opacity-50 rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-sm border-none"
                            >
                              <Sparkles className={`w-3.5 h-3.5 ${isGeneratingQuiz ? 'animate-spin' : ''}`} /> 
                              {isGeneratingQuiz ? 'Đang tạo...' : ((quizGenFile || quizSourceText.trim()) ? 'Tạo Quiz AI' : 'Chọn file AI')}
                            </button>
                            
                            {!quizGenFile && !quizSourceText.trim() && (
                              <button
                                type="button"
                                onClick={handleGenerateQuiz}
                                disabled={isGeneratingQuiz || !editTopic}
                                className="px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 bg-indigo-100 hover:bg-indigo-200 disabled:opacity-50 rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-sm border-none"
                              >
                                <Sparkles className={`w-3.5 h-3.5 ${isGeneratingQuiz ? 'animate-spin' : ''}`} /> 
                                Tạo từ Chủ đề
                              </button>
                            )}
                            {false && (
                              <button
                                type="button"
                                onClick={handleGenerateQuiz}
                                disabled={isGeneratingQuiz || !editTopic}
                                className="px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 bg-indigo-100 hover:bg-indigo-200 disabled:opacity-50 rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-sm border-none"
                              >
                                <Sparkles className={`w-3.5 h-3.5 ${isGeneratingQuiz ? 'animate-spin' : ''}`} /> 
                                Tạo từ Chủ đề
                              </button>
                            )}
                            
                            <button
                              type="button"
                              onClick={() => {
                                setQuizQuestions(prev => [
                                  ...prev,
                                  {
                                    id: crypto.randomUUID(),
                                    questionText: '',
                                    type: 'multiple-choice',
                                    options: ['', '', '', ''],
                                    correctOptionIndex: 0
                                  }
                                ]);
                              }}
                              className="hidden sm:flex px-2.5 py-1.5 text-[11px] font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-all items-center gap-1 cursor-pointer shadow-sm border-none"
                            >
                              <Plus className="w-3.5 h-3.5" /> Thêm câu hỏi
                            </button>
                          </div>
                        </div>



                        {quizQuestions.length === 0 ? (
                          <div className="space-y-3">
                            <HomeworkTextEditor
                              value={quizSourceText}
                              onChange={setQuizSourceText}
                              title="Dán văn bản để AI tạo đề"
                              minHeight="min-h-[120px]"
                            />
                            
                            <div className="flex items-center gap-2 px-4">
                              <div className="flex-1 h-px bg-sky-200/50"></div>
                              <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider">Hoặc đính kèm file</span>
                              <div className="flex-1 h-px bg-sky-200/50"></div>
                            </div>
                            
                            <div 
                              className="border-2 border-dashed border-sky-200 bg-white rounded-2xl p-4 text-center text-slate-400 relative hover:bg-sky-50 transition-colors group cursor-pointer"
                              onDragOver={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                const file = e.dataTransfer.files?.[0];
                                if (file) {
                                  const reader = new FileReader();
                                  reader.onload = (event) => {
                                    setQuizGenFile({
                                      name: file.name,
                                      type: file.type,
                                      data: event.target?.result as string
                                    });
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                              onClick={() => quizGenFileInputRef.current?.click()}
                            >
                              <HelpCircle className="w-6 h-6 text-sky-300 mx-auto mb-1.5 group-hover:text-sky-500 transition-colors" />
                              <p className="text-[11px] font-bold text-sky-900/80 group-hover:text-sky-700 transition-colors">Tải lên file (Word, PDF, Ảnh)</p>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {quizQuestions.map((q, qIndex) => {
                              const currentType = q.type || 'multiple-choice';
                              const typeConfig = QUESTION_TYPE_CONFIG[currentType] || QUESTION_TYPE_CONFIG['multiple-choice'];
                              const TypeIcon = typeConfig.icon;
                              return (
                                <div key={q.id} className={`${typeConfig.bgCard} ${typeConfig.borderCard} border rounded-xl p-3 relative space-y-2.5 shadow-xs transition-all`}>
                                  <div className="flex justify-between items-center border-b border-slate-100 pb-1.5">
                                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${typeConfig.numberBg}`}>
                                      <TypeIcon className="w-3 h-3" />
                                      Câu {qIndex + 1}: {typeConfig.label}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setQuizQuestions(prev => prev.filter((_, idx) => idx !== qIndex));
                                      }}
                                      className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer border-none bg-transparent"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>

                                  <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400">Loại câu hỏi</label>
                                    <div className="grid grid-cols-2 sm:grid-cols-7 gap-1">
                                      {Object.entries(QUESTION_TYPE_CONFIG).map(([typeId, cfg]) => {
                                        const isSelected = currentType === typeId;
                                        const ItemIcon = cfg.icon;
                                        return (
                                          <button
                                            key={typeId}
                                            type="button"
                                            onClick={() => {
                                              setQuizQuestions(prev => prev.map((item, idx) => {
                                                if (idx === qIndex) {
                                                  let qText = item.questionText;
                                                  if (typeId === 'listen-fill') {
                                                    if (!qText || qText === 'Lắng nghe và sắp xếp các từ thành câu đúng:') {
                                                      qText = 'Lắng nghe và chép lại câu tiếng Anh chính xác:';
                                                    }
                                                  }
                                                  return {
                                                    ...item,
                                                    type: typeId as any,
                                                    questionText: qText,
                                                    options: typeId === 'multiple-choice' 
                                                      ? (item.options || ['', '', '', '']) 
                                                      : (typeId === 'cloze' || typeId === 'ordering') 
                                                        ? (item.options || []) 
                                                        : [],
                                                    correctOptionIndex: typeId === 'multiple-choice' ? (item.correctOptionIndex ?? 0) : undefined,
                                                    correctText: (typeId === 'fill-blank' || typeId === 'ordering' || typeId === 'listen-fill' || typeId === 'audio') ? (item.correctText ?? '') : undefined,
                                                    clozeAnswers: typeId === 'cloze' ? (item.clozeAnswers || ['']) : undefined
                                                  };
                                                }
                                                return item;
                                              }));
                                            }}
                                            className={`py-1 px-1.5 rounded-lg border text-[10px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                                              isSelected 
                                                ? cfg.activeBtnBg 
                                                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                                            }`}
                                          >
                                            <ItemIcon className="w-3 h-3 shrink-0" />
                                            <span className="truncate">{cfg.shortLabel}</span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                      <label className="text-[10px] font-bold text-slate-400">
                                        {currentType === 'cloze' 
                                          ? 'Đoạn văn đề bài (Sử dụng [1], [2]... để làm ô trống)' 
                                          : currentType === 'audio' 
                                            ? 'Nội dung đề bài Speaking (Part 2 - Hỗ trợ xuống dòng & Cue card)' 
                                            : currentType === 'essay' 
                                              ? 'Nội dung đề bài tự luận' 
                                              : currentType === 'listen-fill' 
                                                ? 'Nội dung câu hỏi (Mặc định: Lắng nghe và chép lại câu tiếng Anh chính xác)' 
                                                : 'Nội dung câu hỏi'}
                                      </label>
                                      {currentType === 'audio' && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const template = `Describe a memorable journey you have made.\nYou should say:\n• Where you went\n• How you traveled\n• Why you went there\nand explain why this journey was so memorable to you.`;
                                            setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, questionText: template } : item));
                                          }}
                                          className="text-[10px] font-black text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 px-2 py-0.5 rounded-md border border-sky-200 transition-colors cursor-pointer"
                                        >
                                          ✨ Chèn mẫu Speaking Part 2
                                        </button>
                                      )}
                                    </div>
                                    {currentType === 'cloze' || currentType === 'audio' || currentType === 'essay' ? (
                                      <textarea
                                        placeholder={
                                          currentType === 'audio'
                                            ? `Ví dụ Speaking Part 2:\nDescribe a memorable journey you have made.\nYou should say:\n• Where you went\n• How you traveled\n• Why you went there\nand explain why this journey was so memorable to you.`
                                            : currentType === 'essay'
                                              ? 'Nhập nội dung đề bài tự luận...'
                                              : 'London is the [1] of England...'
                                        }
                                        value={q.questionText}
                                        onChange={(e) => {
                                          const text = e.target.value;
                                          setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, questionText: text } : item));
                                        }}
                                        rows={currentType === 'audio' ? 5 : 3}
                                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-sky-400 bg-white/80 resize-y whitespace-pre-wrap leading-relaxed"
                                      />
                                    ) : (
                                      <input
                                        type="text"
                                        placeholder={currentType === 'listen-fill' ? 'Lắng nghe và chép lại câu tiếng Anh chính xác:' : 'Ví dụ: Tính 2 + 2 = ?'}
                                        value={q.questionText}
                                        onChange={(e) => {
                                          const text = e.target.value;
                                          setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, questionText: text } : item));
                                        }}
                                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-sky-400 bg-white/80"
                                      />
                                    )}
                                  </div>

                                  {currentType === 'multiple-choice' && (
                                    <div className="space-y-1.5">
                                      <label className="text-[10px] font-bold text-slate-400">Các đáp án lựa chọn & Chọn đáp án ĐÚNG</label>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        {(q.options || ['', '', '', '']).map((opt, oIndex) => {
                                          const label = String.fromCharCode(65 + oIndex);
                                          const isCorrect = q.correctOptionIndex === oIndex;
                                          return (
                                            <div key={oIndex} className="flex items-center gap-1.5">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, correctOptionIndex: oIndex } : item));
                                                }}
                                                className={`w-6 h-6 shrink-0 text-[10px] font-black rounded-lg border transition-all flex items-center justify-center cursor-pointer border-solid ${
                                                  isCorrect 
                                                    ? 'bg-emerald-500 text-white border-emerald-500 shadow-xs' 
                                                    : 'bg-white text-slate-500 border-slate-200'
                                                }`}
                                              >
                                                {label}
                                              </button>
                                              <input
                                                type="text"
                                                placeholder={`Đáp án ${label}...`}
                                                value={opt}
                                                onChange={(e) => {
                                                  const text = e.target.value;
                                                  setQuizQuestions(prev => prev.map((item, idx) => {
                                                    if (idx === qIndex) {
                                                      const newOpts = [...(item.options || ['', '', '', ''])];
                                                      newOpts[oIndex] = text;
                                                      return { ...item, options: newOpts };
                                                    }
                                                    return item;
                                                    }));
                                                }}
                                                className={`w-full px-2 py-1 rounded-lg border text-[11px] font-semibold focus:outline-none transition-all ${
                                                  isCorrect 
                                                    ? 'border-emerald-200 bg-emerald-50/10 text-emerald-950 font-bold' 
                                                    : 'border-slate-200 bg-white'
                                                }`}
                                              />
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}

                                  {currentType === 'fill-blank' && (
                                    <div className="space-y-1">
                                      <label className="text-[10px] font-bold text-emerald-600">Đáp án chính xác (Điền từ)</label>
                                      <input
                                        type="text"
                                        placeholder="Nhập đáp án đúng..."
                                        value={q.correctText || ''}
                                        onChange={(e) => {
                                          const text = e.target.value;
                                          setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, correctText: text } : item));
                                        }}
                                        className="w-full px-3 py-2 rounded-xl border border-emerald-200 text-xs font-semibold focus:outline-none bg-emerald-50/5 text-emerald-950"
                                      />
                                    </div>
                                  )}

                                  {(currentType === 'ordering' || currentType === 'listen-fill') && (
                                    <div className="space-y-3 border border-indigo-100 bg-indigo-50/10 rounded-2xl p-4">
                                      <div className="bg-indigo-50/50 border border-indigo-100 p-3 rounded-xl">
                                        <p className="text-xs font-bold text-indigo-900 flex items-center gap-1">
                                          <HelpCircle className="w-4 h-4 text-indigo-600 shrink-0" />
                                          Hướng dẫn {currentType === 'ordering' ? 'Sắp xếp câu (Ordering)' : 'Nghe & Chép chính tả (Listen & Dictate)'}
                                        </p>
                                        <p className="text-[10.5px] text-indigo-700/90 font-medium mt-1 leading-relaxed">
                                          {currentType === 'ordering' ? 'Nhập câu dịch tiếng Việt ở mục Nội dung câu hỏi. Nhập câu tiếng Anh hoàn chỉnh, chính xác ở ô dưới đây. Hệ thống sẽ tự động tách câu thành các từ xáo trộn để học viên sắp xếp.' : 'Hệ thống sẽ tự động chuyển câu tiếng Anh bên dưới thành âm thanh giọng đọc AI (TTS) khi học sinh làm bài. Học sinh nghe audio và chép lại câu tiếng Anh chính xác.'}
                                        </p>
                                      </div>
                                      {currentType === 'listen-fill' && (
                                        <div className="flex items-center justify-between bg-sky-50 border border-sky-200/80 p-3 rounded-xl mb-3">
                                          <div className="flex items-center gap-2 text-sky-900 text-xs font-bold">
                                            <Volume2 className="w-4 h-4 text-sky-600 shrink-0 animate-pulse" />
                                            <span>Âm thanh AI:</span>
                                          </div>
                                          <div className="flex gap-2">
                                            <button
                                              type="button"
                                              onClick={async () => {
                                                const newAudio = await playTextToSpeech(q.correctText || '', 1.0, q.audioData);
                                                if (newAudio && !q.audioData && typeof newAudio === 'string' && !newAudio.startsWith('blob:')) {
                                                  // Only set state if we got back a base64 string or url we want to save, but playTextToSpeech already plays it and returning blob doesn't need save to db necessarily, though wait, we are trying to ensure all data is in Storage when assigning. So ensureQuizAudioData will handle this when Assigning homework. For now we just let it be.
                                                  setQuizQuestions(prev => prev.map(item => item.id === q.id ? { ...item, audioData: newAudio } : item));
                                                }
                                              }}
                                              disabled={!q.correctText}
                                              className="px-3 py-1.5 bg-sky-500 hover:bg-sky-600 disabled:opacity-40 text-white font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
                                            >
                                              <Volume2 className="w-3.5 h-3.5" />
                                              ▶ Nghe thử
                                            </button>
                                            <button
                                              type="button"
                                              onClick={async () => {
                                                const newAudio = await playTextToSpeech(q.correctText || '', 0.5, q.audioData);
                                                if (newAudio && !q.audioData && typeof newAudio === 'string' && !newAudio.startsWith('blob:')) {
                                                  setQuizQuestions(prev => prev.map(item => item.id === q.id ? { ...item, audioData: newAudio } : item));
                                                }
                                              }}
                                              disabled={!q.correctText}
                                              className="px-2.5 py-1.5 bg-sky-100 hover:bg-sky-200 disabled:opacity-40 text-sky-700 font-bold text-xs rounded-lg transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                                            >
                                              🐢 Chậm
                                            </button>
                                          </div>
                                        </div>
                                      )}
                                      <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-indigo-600">Đáp án tiếng Anh chính xác</label>
                                        <input
                                          type="text"
                                          placeholder="Ví dụ: I would like to order a cup of tea."
                                          value={q.correctText || ''}
                                          onChange={(e) => {
                                            const text = e.target.value;
                                            const words = currentType === 'ordering'
                                              ? text.split(/\s+/).map(w => w.trim().replace(/^[.,\/#!$%\^&\*;:{}=\-_`~()?]+|[.,\/#!$%\^&\*;:{}=\-_`~()?]+$/g, "")).filter(w => w !== '')
                                              : [];
                                            setQuizQuestions(prev => prev.map((item, idx) => {
                                              if (idx === qIndex) {
                                                return { ...item, correctText: text, options: words };
                                              }
                                              return item;
                                            }));
                                          }}
                                          className="w-full px-3 py-2 rounded-xl border border-indigo-200 text-xs font-semibold focus:outline-none focus:border-indigo-400 bg-white text-slate-950"
                                        />
                                      </div>

                                      {currentType === 'ordering' && (
                                        <div className="space-y-1">
                                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                            Các từ trong hộp xáo trộn ({ (q.options || []).length } từ)
                                          </label>
                                          <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 rounded-xl border border-slate-100">
                                            {(q.options || []).length === 0 ? (
                                              <span className="text-[10px] text-slate-400 italic">Nhập đáp án tiếng Anh để tự động tạo hộp từ...</span>
                                            ) : (
                                              (q.options || []).map((word, wIdx) => (
                                                <span key={wIdx} className="px-2.5 py-1 bg-white border border-slate-200 text-xs font-bold text-indigo-950 rounded-lg shadow-2xs">
                                                  {word}
                                                </span>
                                              ))
                                            )}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {currentType === 'cloze' && (
                                    <div className="space-y-2 border border-sky-100 bg-sky-50/10 rounded-xl p-2.5">
                                      <div className="flex items-center justify-between">
                                        <label className="text-[10px] font-bold text-slate-500">Danh sách Đáp án đúng</label>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setQuizQuestions(prev => prev.map((item, idx) => {
                                              if (idx === qIndex) {
                                                return {
                                                  ...item,
                                                  clozeAnswers: [...(item.clozeAnswers || ['']), '']
                                                };
                                              }
                                              return item;
                                            }));
                                          }}
                                          className="text-[10px] font-bold text-sky-600 hover:underline flex items-center gap-0.5 border-none bg-transparent cursor-pointer"
                                        >
                                          <Plus className="w-3 h-3" /> Thêm ô
                                        </button>
                                      </div>
                                      {(q.clozeAnswers || ['']).map((ans, aIndex) => (
                                        <div key={aIndex} className="flex items-center gap-1.5">
                                          <span className="w-5 h-5 shrink-0 bg-sky-100 text-sky-850 text-[9px] font-black rounded flex items-center justify-center">
                                            [{aIndex + 1}]
                                          </span>
                                          <input
                                            type="text"
                                            placeholder={`Đáp án ô [${aIndex + 1}]...`}
                                            value={ans}
                                            onChange={(e) => {
                                              const text = e.target.value;
                                              setQuizQuestions(prev => prev.map((item, idx) => {
                                                if (idx === qIndex) {
                                                  const newAnswers = [...(item.clozeAnswers || [''])];
                                                  newAnswers[aIndex] = text;
                                                  return { ...item, clozeAnswers: newAnswers };
                                                }
                                                return item;
                                              }));
                                            }}
                                            className="w-full px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold"
                                          />
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setQuizQuestions(prev => prev.map((item, idx) => {
                                                if (idx === qIndex) {
                                                  const newAnswers = (item.clozeAnswers || ['']).filter((_, aIdx) => aIdx !== aIndex);
                                                  return { ...item, clozeAnswers: newAnswers.length > 0 ? newAnswers : [''] };
                                                }
                                                return item;
                                              }));
                                            }}
                                            className="text-rose-500 hover:text-rose-700 font-bold text-xs p-1 cursor-pointer border-none bg-transparent"
                                          >
                                            <X className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  <div className="space-y-1.5 mt-3 pt-3 border-t border-slate-100">
                                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Giải thích đáp án</label>
                                    <textarea
                                      placeholder="Giải thích chi tiết tại sao đáp án lại đúng..."
                                      value={q.explanation || ''}
                                      onChange={(e) => {
                                        const text = e.target.value;
                                        setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, explanation: text } : item));
                                      }}
                                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-sky-400 bg-slate-50 min-h-[60px]"
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                    {editFileError && (
                      <p className="text-xs font-bold text-rose-500 mt-1 flex items-center gap-1 animate-pulse">
                        <AlertCircle className="w-3.5 h-3.5" />
                        {editFileError}
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 transition-all cursor-pointer border-none bg-transparent"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveEdit}
                      disabled={submitting}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 transition-all flex items-center gap-1 cursor-pointer border-none"
                    >
                      {submitting ? 'Đang lưu...' : 'Lưu thay đổi'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* If it is file homework */}
                  {selectedClass.homeworkFile && (
                    <div>
                      <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2">Đề bài đã giao:</h4>
                      <div className="bg-slate-50/50 rounded-2xl p-4 border border-slate-100 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="p-2 bg-white text-sky-600 rounded-xl border border-sky-100 shadow-sm">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-slate-700">{selectedClass.homeworkFile.name}</span>
                            <span className="text-[10px] font-semibold text-slate-400 mt-0.5">
                              Dung lượng: {formatFileSize(selectedClass.homeworkFile.size, selectedClass.homeworkFile.data)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* If it is multiple-choice or other online quiz types */}
                  {selectedClass.homeworkQuiz && selectedClass.homeworkQuiz.length > 0 && (
                    <div>
                      <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2">Đề bài tập trực tuyến ({selectedClass.homeworkQuiz.length} câu - {formatFileSize(calculateQuizSize(selectedClass.homeworkQuiz))}):</h4>
                      <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                        {selectedClass.homeworkQuiz.map((q, qIndex) => {
                          const qType = q.type || 'multiple-choice';
                          return (
                            <div key={q.id} className="bg-slate-50/50 rounded-xl p-3 border border-slate-100 space-y-1">
                              <p className="text-xs font-bold text-slate-700">Câu {qIndex + 1}: {q.questionText}</p>
                              
                              {qType === 'multiple-choice' && (
                                <div className="grid grid-cols-2 gap-2 mt-1">
                                  {(q.options || []).map((opt, oIndex) => (
                                    <div key={oIndex} className={`text-[10px] px-2 py-1 rounded border ${q.correctOptionIndex === oIndex ? 'bg-emerald-50 text-emerald-800 border-emerald-200 font-bold' : 'bg-white text-slate-500 border-slate-100'}`}>
                                      {String.fromCharCode(65 + oIndex)}. {opt} {q.correctOptionIndex === oIndex && '✓'}
                                    </div>
                                  ))}
                                </div>
                              )}

                              {(qType === 'fill-blank' || qType === 'ordering' || qType === 'listen-fill') && (
                                <div className="text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-100 px-2 py-1 rounded w-fit font-bold mt-1">
                                  Đáp án chính xác: "{q.correctText || ''}"
                                </div>
                              )}

                              {qType === 'cloze' && (
                                <div className="text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-100 px-2 py-1 rounded w-fit font-bold mt-1">
                                  Đáp án điền khuyết: {(q.clozeAnswers || []).map((ans, idx) => `[${idx + 1}] ${ans}`).join(', ')}
                                </div>
                              )}

                              {qType === 'essay' && (
                                <div className="text-[10px] text-sky-800 bg-sky-50 border border-sky-100 px-2 py-1 rounded w-fit font-bold mt-1">
                                  Câu hỏi tự luận (Học sinh trả lời bằng văn bản)
                                </div>
                              )}

                              {qType === 'audio' && (
                                <div className="text-[10px] text-amber-800 bg-amber-50 border border-amber-100 px-2 py-1 rounded w-fit font-bold mt-1">
                                  Câu hỏi ghi âm nói (Học sinh thu âm trực tiếp)
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Student answer/submission section */}
                  <div>
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2">Bài nộp của học sinh:</h4>
                    
                    {/* Display standard file submission */}
                    {selectedClass.homeworkFile && (
                      selectedClass.studentSubmission ? (
                        selectedClass.studentSubmission.isDraft ? (
                          <div className="space-y-4">
                            <div className="bg-amber-50/50 border border-amber-200 rounded-2xl p-4 space-y-3 shadow-xs">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-100 pb-2.5">
                                <p className="text-xs font-black text-amber-800 flex items-center gap-1.5">
                                  <Clock className="w-4 h-4 text-amber-600 animate-pulse" />
                                  Học sinh đang lưu bản nháp (Chưa nộp chính thức)
                                </p>
                                <button
                                  type="button"
                                  onClick={() => handleForceSubmit(selectedClass)}
                                  className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-sm border-none"
                                >
                                  <Send className="w-3.5 h-3.5" /> Bắt buộc nộp bài
                                </button>
                              </div>
                              
                              {selectedClass.studentSubmission.text && (
                                <div className="bg-white rounded-xl p-3 border border-amber-100 space-y-1">
                                  <p className="text-[10px] font-black text-slate-400">Nội dung câu trả lời nháp:</p>
                                  <div className="text-sm font-medium text-slate-600 leading-relaxed">
                                    {(() => {
                                      const htmlStr = String(selectedClass.studentSubmission.text);
                                      const hasHTML = /<[a-z][\s\S]*>/i.test(htmlStr) || htmlStr.includes('&nbsp;') || htmlStr.includes('<br>');
                                      if (hasHTML) {
                                        return <div className="rich-text-content" dangerouslySetInnerHTML={{ __html: htmlStr }} />;
                                      }
                                      return <div className="whitespace-pre-wrap">{htmlStr}</div>;
                                    })()}
                                  </div>
                                </div>
                              )}

                              {selectedClass.studentSubmission.file && (
                                <div className="bg-white rounded-xl p-3 border border-amber-100 flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <Paperclip className="w-4 h-4 text-amber-600" />
                                    <div>
                                      <p className="text-xs font-bold text-slate-700">{selectedClass.studentSubmission.file.name}</p>
                                      <p className="text-[9px] font-semibold text-slate-400">{formatFileSize(selectedClass.studentSubmission.file.size, selectedClass.studentSubmission.file.data)}</p>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (selectedClass.studentSubmission?.file) {
                                        downloadBase64File(selectedClass.studentSubmission.file.data, selectedClass.studentSubmission.file.name);
                                      }
                                    }}
                                    className="px-2.5 py-1.5 bg-amber-50 text-amber-700 rounded-lg text-[10px] font-bold border border-amber-100 hover:bg-amber-100/50 cursor-pointer border-solid"
                                  >
                                    Tải file nháp
                                  </button>
                                </div>
                              )}

                              {selectedClass.studentSubmission.audio && (
                                <div className="bg-white rounded-xl p-3 border border-amber-100 space-y-2">
                                  <div className="flex items-center gap-2">
                                    <Mic className="w-4 h-4 text-amber-600" />
                                    <p className="text-xs font-bold text-slate-700">File ghi âm lời giải đính kèm (Nháp)</p>
                                  </div>
                                  <audio src={selectedClass.studentSubmission.audio.data} controls className="w-full h-8" />
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3.5">
                            {selectedClass.studentSubmission.text && (
                              <div className="bg-slate-50/50 rounded-2xl p-4 border border-slate-100 space-y-1">
                                <p className="text-xs font-bold text-slate-400">Câu trả lời / Trình bày bài làm:</p>
                                <div className="text-sm font-medium text-slate-700 leading-relaxed">
                                  {(() => {
                                    const htmlStr = String(selectedClass.studentSubmission.text);
                                    const hasHTML = /<[a-z][\s\S]*>/i.test(htmlStr) || htmlStr.includes('&nbsp;') || htmlStr.includes('<br>');
                                    if (hasHTML) {
                                      return <div className="rich-text-content" dangerouslySetInnerHTML={{ __html: htmlStr }} />;
                                    }
                                    return <div className="whitespace-pre-wrap">{htmlStr}</div>;
                                  })()}
                                </div>
                              </div>
                            )}

                            {selectedClass.studentSubmission.file && (
                              <div className="bg-emerald-50/30 rounded-2xl p-4 border border-emerald-100/60 flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                  <div className="p-2 bg-white text-emerald-600 rounded-xl border border-emerald-100 shadow-sm">
                                    <Paperclip className="w-4 h-4" />
                                  </div>
                                  <div>
                                    <p className="text-sm font-bold text-slate-800">{selectedClass.studentSubmission.file.name}</p>
                                    <p className="text-[10px] font-semibold text-slate-400/90 mt-0.5">
                                      Dung lượng: {formatFileSize(selectedClass.studentSubmission.file.size, selectedClass.studentSubmission.file.data)}
                                    </p>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  disabled={downloadingFileId !== null}
                                  onClick={async () => {
                                    if (selectedClass.studentSubmission?.file) {
                                      if (selectedClass.studentSubmission.file.data === 'chunked') {
                                        const tutorId = auth.currentUser?.uid;
                                        if (!tutorId) {
                                          toast.error('Không tìm thấy thông tin gia sư.');
                                          return;
                                        }
                                        setDownloadingFileId('student_file');
                                        setDownloadProgress(0);
                                        const toastId = toast.loading('Đang chuẩn bị tải tệp về: 0%');
                                        let progress = 0;
                                        let interval: any = null;
                                        interval = setInterval(() => {
                                          progress += Math.floor(Math.random() * 15) + 5;
                                          if (progress > 95) progress = 95;
                                          setDownloadProgress(progress);
                                          toast.loading(`Đang tải tệp về: ${progress}%`, { id: toastId });
                                        }, 150);

                                        try {
                                          const chunksRef = collection(db, `users/${tutorId}/classes/${selectedClass.id}/studentChunks`);
                                          const snapshot = await getDocs(chunksRef);
                                          if (interval) clearInterval(interval);
                                          
                                          setDownloadProgress(98);
                                          toast.loading(`Đang xử lý tệp: 98%`, { id: toastId });
                                          
                                          let sortedChunks = snapshot.docs.map(d => d.data());
                                          sortedChunks.sort((a, b) => a.chunkIndex - b.chunkIndex);
                                          
                                          const fullBase64 = sortedChunks.map(c => c.data).join('');
                                          
                                          setDownloadProgress(100);
                                          downloadBase64File(fullBase64, selectedClass.studentSubmission.file.name);
                                          
                                          toast.dismiss(toastId);
                                          toast.success('Tải tệp xuống thành công!');
                                        } catch (error) {
                                          if (interval) clearInterval(interval);
                                          console.error("Error downloading chunks:", error);
                                          toast.dismiss(toastId);
                                          toast.error('Lỗi khi tải tệp. Vui lòng thử lại.');
                                        } finally {
                                          if (interval) clearInterval(interval);
                                          setTimeout(() => {
                                            setDownloadingFileId(null);
                                            setDownloadProgress(0);
                                          }, 500);
                                        }
                                      } else {
                                        try {
                                          downloadBase64File(
                                            selectedClass.studentSubmission.file.data,
                                            selectedClass.studentSubmission.file.name
                                          );
                                        } catch (error) {
                                          console.error("Error downloading student submission file:", error);
                                          toast.error("Lỗi khi tải bài nộp.");
                                        }
                                      }
                                    }
                                  }}
                                  className={`px-3.5 py-1.5 text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer relative overflow-hidden ${
                                    downloadingFileId === 'student_file'
                                      ? 'text-emerald-800 bg-emerald-100 border border-emerald-200 pointer-events-none'
                                      : 'text-emerald-700 bg-white border border-emerald-100 hover:bg-emerald-50/50'
                                  }`}
                                >
                                  {downloadingFileId === 'student_file' && (
                                    <div className="absolute inset-y-0 left-0 bg-emerald-200/50 transition-all duration-200" style={{ width: `${downloadProgress}%` }} />
                                  )}
                                  <span className="relative flex items-center gap-1.5">
                                    {downloadingFileId === 'student_file' ? (
                                      <>
                                        <span className="w-3.5 h-3.5 border-2 border-emerald-700 border-t-transparent rounded-full animate-spin shrink-0" />
                                        Đang tải ({downloadProgress}%)
                                      </>
                                    ) : (
                                      <>
                                        <Download className="w-3.5 h-3.5" /> Tải bài nộp
                                      </>
                                    )}
                                  </span>
                                </button>
                              </div>
                            )}

                            {selectedClass.studentSubmission.audio && (
                              <div className="bg-emerald-50/30 rounded-2xl p-4 border border-emerald-100/60 space-y-2">
                                <div className="flex items-center gap-2.5">
                                  <div className="p-2 bg-white text-emerald-600 rounded-xl border border-emerald-100 shadow-sm">
                                    <Mic className="w-4 h-4" />
                                  </div>
                                  <div>
                                    <p className="text-sm font-bold text-slate-800">File ghi âm lời giải của học sinh</p>
                                    <p className="text-[10px] font-semibold text-slate-400/90 mt-0.5">
                                      Dung lượng: {formatFileSize(selectedClass.studentSubmission.audio.size, selectedClass.studentSubmission.audio.data)}
                                    </p>
                                  </div>
                                </div>
                                <audio src={selectedClass.studentSubmission.audio.data} controls className="w-full h-8" />
                              </div>
                            )}

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-4">
                              <div className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" />
                                Đã nộp lúc {new Date(selectedClass.studentSubmission.submittedAt || '').toLocaleString('vi-VN')}
                              </div>
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() => handleReturnSubmission(selectedClass)}
                                className="px-3 py-1.5 bg-amber-50 text-amber-700 rounded-xl text-xs font-bold hover:bg-amber-100 transition-colors border border-amber-200 shadow-sm flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" /> Trả lại bài làm
                              </button>
                            </div>
                          </div>
                        )
                      ) : (
                        <div className="bg-slate-50/30 border border-slate-100 rounded-2xl p-8 text-center text-slate-400">
                          <HelpCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                          <p className="text-sm font-semibold">Học sinh chưa gửi bài làm cho bài tập này.</p>
                        </div>
                      )
                    )}

                    {/* Display multiple-choice submission feedback */}
                    {selectedClass.homeworkQuiz && selectedClass.homeworkQuiz.length > 0 && (
                      selectedClass.studentQuizSubmission ? (
                        selectedClass.studentQuizSubmission.isDraft ? (
                          <div className="space-y-4">
                            <div className="bg-amber-50/50 border border-amber-200 rounded-2xl p-4 space-y-3 shadow-xs">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-100 pb-2.5">
                                <p className="text-xs font-black text-amber-800 flex items-center gap-1.5">
                                  <Clock className="w-4 h-4 text-amber-600 animate-pulse" />
                                  Học sinh đang lưu bản nháp trắc nghiệm trực tuyến
                                </p>
                                <button
                                  type="button"
                                  onClick={() => handleForceSubmit(selectedClass)}
                                  className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-sm border-none"
                                >
                                  <Send className="w-3.5 h-3.5" /> Bắt buộc nộp bài
                                </button>
                              </div>
                              <p className="text-xs font-medium text-amber-900/80">
                                Đã lưu {Object.keys(selectedClass.studentQuizSubmission.answers || {}).length} câu trả lời nháp. Bạn có thể xem trước nội dung nháp bên dưới và yêu cầu nộp bài nếu cần.
                              </p>
                            </div>
                            
                            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                              {selectedClass.homeworkQuiz.map((q, qIndex) => {
                                const qType = q.type || 'multiple-choice';
                                const studentAnswer = selectedClass.studentQuizSubmission?.answers?.[q.id];
                                const hasAnswered = studentAnswer !== undefined && studentAnswer !== '';

                                return (
                                  <div key={q.id} className="p-3 rounded-xl border border-slate-100 bg-white text-xs space-y-2">
                                    <div className="flex justify-between items-center">
                                      <p className="font-bold text-slate-800">
                                        Câu {qIndex + 1}: {q.questionText}
                                      </p>
                                      {hasAnswered ? (
                                        <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">Đã chọn nháp</span>
                                      ) : (
                                        <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded">Chưa chọn</span>
                                      )}
                                    </div>
                                    {qType === 'multiple-choice' ? (
                                      <div className="grid grid-cols-2 gap-2">
                                        {(q.options || []).map((opt, oIndex) => {
                                          const label = String.fromCharCode(65 + oIndex);
                                          const isSelected = studentAnswer === oIndex;
                                          return (
                                            <div key={oIndex} className={`px-2 py-1 rounded border ${isSelected ? 'border-amber-400 bg-amber-50/30 font-bold text-amber-950' : 'border-slate-100 text-slate-500'} flex items-center gap-1.5`}>
                                              <span className={`w-4 h-4 flex items-center justify-center text-[9px] font-black rounded ${isSelected ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                                {label}
                                              </span>
                                              <span className="truncate">{opt}</span>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    ) : (qType === 'fill-blank' || qType === 'ordering' || qType === 'listen-fill') ? (
                                      <div className="p-2 rounded-lg bg-amber-50/20 border border-amber-100 font-bold text-amber-950">
                                        Đáp án nháp: "{studentAnswer || ''}"
                                      </div>
                                    ) : qType === 'audio' ? (
                                      <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-slate-600">
                                        {studentAnswer ? (
                                          <audio src={String(studentAnswer)} controls className="w-full h-8" />
                                        ) : (
                                          <span className="italic text-slate-400">(Chưa có file ghi âm nháp)</span>
                                        )}
                                      </div>
                                    ) : (
                                      <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-slate-600 whitespace-pre-wrap font-medium">
                                        {studentAnswer || '(Chưa điền câu trả lời)'}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-4">
                          <div className="bg-emerald-50/20 border border-emerald-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-black text-emerald-800 flex items-center gap-1">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                Đã hoàn thành bài làm trực tuyến!
                              </p>
                              <div className="space-y-1 mt-1">
                                <p className="text-xs font-semibold text-emerald-600/80">
                                  Kết quả tự động (Trắc nghiệm & Điền từ): <span className="font-extrabold text-base text-emerald-700 bg-emerald-100/50 px-1.5 py-0.5 rounded">{selectedClass.studentQuizSubmission.score}</span>
                                </p>
                                {selectedClass.homeworkQuiz.some(q => q.type === 'essay' || q.type === 'audio') && (
                                  <p className="text-[11px] font-bold text-sky-700 flex items-center gap-1 bg-sky-50 border border-sky-100 px-2 py-1 rounded-lg w-fit mt-1.5 shadow-sm">
                                    <AlertCircle className="w-3.5 h-3.5 text-sky-500" />
                                    Có câu hỏi tự luận hoặc ghi âm cần bạn chấm điểm trực tiếp ở phía dưới.
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2 shrink-0">
                              <span className="text-[10px] font-bold text-slate-400">
                                Nộp lúc: {new Date(selectedClass.studentQuizSubmission.submittedAt).toLocaleString('vi-VN')}
                              </span>
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() => handleReturnSubmission(selectedClass)}
                                className="px-3 py-1.5 bg-amber-50 text-amber-700 rounded-xl text-xs font-bold hover:bg-amber-100 transition-colors border border-amber-200 shadow-sm flex items-center gap-1.5 cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" /> Trả lại bài làm
                              </button>
                            </div>
                          </div>

                          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                            {selectedClass.homeworkQuiz.map((q, qIndex) => {
                              const qType = q.type || 'multiple-choice';
                              const studentAnswer = selectedClass.studentQuizSubmission?.answers?.[q.id];

                              if (qType === 'multiple-choice') {
                                const isCorrect = studentAnswer === q.correctOptionIndex;
                                return (
                                  <div key={q.id} className={`p-3 rounded-xl border text-xs ${isCorrect ? 'bg-emerald-50/10 border-emerald-100' : 'bg-rose-50/10 border-rose-100'}`}>
                                    <p className="font-bold text-slate-800">
                                      Câu {qIndex + 1}: {q.questionText}
                                    </p>
                                    <div className="grid grid-cols-2 gap-2 mt-2">
                                      {(q.options || []).map((opt, oIndex) => {
                                        const label = String.fromCharCode(65 + oIndex);
                                        const isSelected = studentAnswer === oIndex;
                                        const isCorrectOpt = q.correctOptionIndex === oIndex;
                                        
                                        let optStyle = 'border-slate-100 bg-white text-slate-700';
                                        if (isSelected) {
                                          optStyle = isCorrect ? 'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold' : 'border-rose-500 bg-rose-50 text-rose-950 font-bold';
                                        } else if (isCorrectOpt) {
                                          optStyle = 'border-emerald-400 bg-emerald-50/50 text-emerald-800 font-semibold';
                                        }

                                        return (
                                          <div key={oIndex} className={`px-2 py-1 rounded border ${optStyle} flex items-center gap-1.5`}>
                                            <span className={`w-4 h-4 flex items-center justify-center text-[9px] font-black rounded ${
                                              isSelected
                                                ? (isCorrect ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white')
                                                : (isCorrectOpt ? 'bg-emerald-500/80 text-white' : 'bg-slate-200 text-slate-500')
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
                              } else if (qType === 'fill-blank' || qType === 'ordering' || qType === 'listen-fill') {
                                const isCorrect = normalizeText(String(studentAnswer || '')) === normalizeText(String(q.correctText || ''));
                                const typeLabel = qType === 'ordering' ? 'Sắp xếp câu' : (qType === 'listen-fill' ? 'Nghe & Chép' : 'Điền từ');
                                return (
                                  <div key={q.id} className={`p-3 rounded-xl border text-xs ${isCorrect ? 'bg-emerald-50/10 border-emerald-100' : 'bg-rose-50/10 border-rose-100'}`}>
                                    <p className="font-bold text-slate-800 mb-1.5">
                                      Câu {qIndex + 1} ({typeLabel}): {q.questionText}
                                    </p>
                                    {qType === 'listen-fill' && q.audioData && (
                                      <div className="mb-2">
                                        <audio src={q.audioData} controls className="w-full h-8" />
                                      </div>
                                    )}
                                    <div className="space-y-1 text-[11px]">
                                      <div className={`p-2 rounded-lg border ${isCorrect ? 'bg-emerald-500/5 border-emerald-100 text-emerald-950 font-bold' : 'bg-rose-500/5 border-rose-100 text-rose-950 font-bold'}`}>
                                        Học sinh trả lời: "{studentAnswer || ''}" {isCorrect ? '✓' : '✗'}
                                      </div>
                                      {!isCorrect && (
                                        <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-800 font-semibold">
                                          Đáp án đúng: "{q.correctText || ''}"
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
                                  <div key={q.id} className="p-3 rounded-xl border border-slate-100 bg-slate-50/10 text-xs space-y-2">
                                    <p className="font-bold text-slate-800">
                                      Câu {qIndex + 1} (Điền khuyết):
                                    </p>
                                    <div className="text-xs font-semibold text-slate-700 leading-loose whitespace-pre-wrap bg-white border border-slate-100 p-3 rounded-xl">
                                      {parts.map((part, partIdx) => {
                                        const match = part.match(/^\[(\d+)\]$/);
                                        if (match) {
                                          const blankNum = parseInt(match[1]);
                                          const blankIdx = blankNum - 1;
                                          const studentWord = answersObj[blankIdx] || '';
                                          const correctWord = correctAnswers[blankIdx] || '';
                                          const isCorrect = normalizeText(studentWord) === normalizeText(correctWord);

                                          return (
                                            <span key={partIdx} className={`inline-block mx-1 my-0.5 px-2 py-0.5 rounded border transition-all align-middle font-bold ${
                                              isCorrect
                                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                                : 'bg-rose-50 text-rose-800 border-rose-200'
                                            }`}>
                                              <span className="text-[9px] text-slate-400 mr-1">[{blankNum}]</span>
                                              {studentWord || '...'} 
                                              {isCorrect ? (
                                                <span className="ml-1 text-emerald-600">✓</span>
                                              ) : (
                                                <span className="ml-1 text-rose-600">✗ (Đúng: {correctWord})</span>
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
                                // Audio Question
                                const gradeInfo = essayGrades[q.id];
                                const hasStatus = gradeInfo !== undefined;
                                const isCorrect = gradeInfo?.isCorrect;
                                const isCorrectPlus = gradeInfo?.isCorrectPlus;
                                const essayComment = gradeInfo?.comment || '';

                                return (
                                  <div key={q.id} className={`p-4 rounded-2xl border transition-all duration-300 ${
                                    hasStatus 
                                      ? (isCorrect 
                                          ? (isCorrectPlus ? 'bg-amber-50/10 border-amber-200 shadow-xs' : 'bg-emerald-50/10 border-emerald-200 shadow-xs')
                                          : 'bg-rose-50/10 border-rose-200 shadow-xs')
                                      : 'bg-sky-50/5 border-sky-100'
                                  } space-y-3`}>
                                    <div className="flex flex-col gap-2">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-extrabold text-slate-500 text-xs uppercase tracking-wider">
                                          Câu {qIndex + 1} (Ghi âm Speaking Part 2):
                                        </span>
                                        
                                        {/* Mini status badge */}
                                        {hasStatus ? (
                                          isCorrect ? (
                                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${isCorrectPlus ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                              {isCorrectPlus ? 'Đúng + ⚠' : 'Đúng ✓'}
                                            </span>
                                          ) : (
                                            <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                                              Sai ✗
                                            </span>
                                          )
                                        ) : (
                                          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                                            Chưa chấm
                                          </span>
                                        )}
                                      </div>
                                      
                                      <div className="font-bold text-slate-800 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80">
                                        {q.questionText}
                                      </div>
                                    </div>

                                    <div className="p-3 bg-white rounded-xl border border-slate-100 text-slate-700 text-xs sm:text-sm flex flex-col gap-3 shadow-xs">
                                      <div className="flex flex-col gap-1.5">
                                        <p className="text-[10px] font-black text-emerald-500 uppercase tracking-wider">Bản ghi âm bài nói của học sinh:</p>
                                        {studentAnswer ? (
                                          <audio src={String(studentAnswer)} controls className="w-full h-8" />
                                        ) : (
                                          <span className="text-slate-400 italic">Học sinh chưa ghi âm câu trả lời.</span>
                                        )}
                                      </div>
                                    </div>

                                    {/* Interactive Grading Buttons */}
                                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                                      <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest self-center">
                                        Chấm điểm câu này:
                                      </span>
                                      
                                      <div className="flex items-center gap-2">
                                        {/* Button Correct */}
                                        <button
                                          type="button"
                                          onClick={() => handleUpdateEssayGrade(q.id, true, false)}
                                          className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer border-none ${
                                            hasStatus && isCorrect && !isCorrectPlus
                                              ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                                          }`}
                                        >
                                          <Check className="w-3.5 h-3.5" /> Đúng
                                        </button>

                                        {/* Button Correct+ */}
                                         <button
                                           type="button"
                                           onClick={() => handleUpdateEssayGrade(q.id, true, true)}
                                           className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer border-none ${
                                             hasStatus && isCorrect && isCorrectPlus
                                               ? 'bg-amber-500 text-white shadow-sm shadow-amber-500/20'
                                               : 'bg-amber-50 hover:bg-amber-100 text-amber-700'
                                           }`}
                                         >
                                           <Plus className="w-3.5 h-3.5" /> Đúng +
                                         </button>

                                         {/* Button Incorrect */}
                                        <button
                                          type="button"
                                          onClick={() => handleUpdateEssayGrade(q.id, false, false)}
                                          className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer border-none ${
                                            hasStatus && !isCorrect
                                              ? 'bg-rose-600 text-white shadow-sm shadow-rose-600/20'
                                              : 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                                          }`}
                                        >
                                          <X className="w-3.5 h-3.5" /> Sai & Thêm nhận xét
                                        </button>
                                      </div>
                                    </div>

                                    {/* Custom feedback textbox specifically when marked Incorrect */}
                                    {hasStatus && (!isCorrect || isCorrectPlus) && (
                                      <motion.div 
                                        initial={{ opacity: 0, y: -5 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="space-y-1.5 pt-1"
                                      >
                                        <label className={`text-[10px] font-black uppercase tracking-wider ${isCorrectPlus ? 'text-amber-500' : 'text-slate-400'}`}>
                                          Nhận xét / Gợi ý sửa lỗi câu này:
                                        </label>
                                        <RichTextEditor
                                          fontCompact
                                          placeholder={isCorrectPlus ? "Ví dụ: Đúng nhưng phát âm chưa chuẩn..." : "Ví dụ: Sai phát âm từ khóa, ngắt nghỉ chưa tự nhiên..."}
                                          value={essayComment}
                                          onChange={val => handleUpdateEssayGrade(q.id, isCorrect, !!isCorrectPlus, val)}
                                          className={`w-full ${isCorrectPlus ? 'border-amber-200' : 'border-rose-200'}`}
                                          minHeight="60px"
                                        />
                                      </motion.div>
                                    )}
                                  </div>
                                );
                              } else {
                                // Essay Question
                                const gradeInfo = essayGrades[q.id];
                                const hasStatus = gradeInfo !== undefined;
                                const isCorrect = gradeInfo?.isCorrect;
                                const isCorrectPlus = gradeInfo?.isCorrectPlus;
                                const essayComment = gradeInfo?.comment || '';

                                return (
                                  <div key={q.id} className={`p-4 rounded-2xl border transition-all duration-300 ${
                                    hasStatus 
                                      ? (isCorrect 
                                          ? (isCorrectPlus ? 'bg-amber-50/10 border-amber-200 shadow-xs' : 'bg-emerald-50/10 border-emerald-200 shadow-xs')
                                          : 'bg-rose-50/10 border-rose-200 shadow-xs')
                                      : 'bg-sky-50/5 border-sky-100'
                                  } space-y-3`}>
                                    <div className="flex flex-col gap-2">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-extrabold text-slate-500 text-xs uppercase tracking-wider">
                                          Câu {qIndex + 1} (Tự luận):
                                        </span>
                                        
                                        {/* Mini status badge */}
                                        {hasStatus ? (
                                          isCorrect ? (
                                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${isCorrectPlus ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                              {isCorrectPlus ? 'Đúng + ⚠' : 'Đúng ✓'}
                                            </span>
                                          ) : (
                                            <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                                              Sai ✗
                                            </span>
                                          )
                                        ) : (
                                          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                                            Chưa chấm
                                          </span>
                                        )}
                                      </div>
                                      
                                      <div className="font-bold text-slate-800 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80">
                                        {q.questionText}
                                      </div>
                                    </div>

                                    <div className="p-3 bg-white rounded-xl border border-slate-100 text-slate-700 text-xs sm:text-sm leading-relaxed font-semibold shadow-xs">
                                      {(() => {
                                        if (!studentAnswer) return <span className="text-slate-400 italic">Học sinh chưa điền câu trả lời.</span>;
                                        const htmlStr = String(studentAnswer);
                                        const hasHTML = /<[a-z][\s\S]*>/i.test(htmlStr) || htmlStr.includes('&nbsp;') || htmlStr.includes('<br>');
                                        if (hasHTML) {
                                          return <div className="rich-text-content" dangerouslySetInnerHTML={{ __html: htmlStr }} />;
                                        }
                                        return <div className="whitespace-pre-wrap">{htmlStr}</div>;
                                      })()}
                                    </div>

                                    {/* Interactive Grading Buttons */}
                                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                                      <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest self-center">
                                        Chấm điểm câu này:
                                      </span>
                                      
                                      <div className="flex items-center gap-2">
                                        {/* Button Correct */}
                                        <button
                                          type="button"
                                          onClick={() => handleUpdateEssayGrade(q.id, true, false)}
                                          className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer border-none ${
                                            hasStatus && isCorrect && !isCorrectPlus
                                              ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                                          }`}
                                        >
                                          <Check className="w-3.5 h-3.5" /> Đúng
                                        </button>

                                        {/* Button Correct+ */}
                                         <button
                                           type="button"
                                           onClick={() => handleUpdateEssayGrade(q.id, true, true)}
                                           className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer border-none ${
                                             hasStatus && isCorrect && isCorrectPlus
                                               ? 'bg-amber-500 text-white shadow-sm shadow-amber-500/20'
                                               : 'bg-amber-50 hover:bg-amber-100 text-amber-700'
                                           }`}
                                         >
                                           <Plus className="w-3.5 h-3.5" /> Đúng +
                                         </button>

                                         {/* Button Incorrect */}
                                        <button
                                          type="button"
                                          onClick={() => handleUpdateEssayGrade(q.id, false, false)}
                                          className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer border-none ${
                                            hasStatus && !isCorrect
                                              ? 'bg-rose-600 text-white shadow-sm shadow-rose-600/20'
                                              : 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                                          }`}
                                        >
                                          <X className="w-3.5 h-3.5" /> Sai & Thêm nhận xét
                                        </button>
                                      </div>
                                    </div>

                                    {/* Custom feedback textbox specifically when marked Incorrect */}
                                    {hasStatus && (!isCorrect || isCorrectPlus) && (
                                      <motion.div 
                                        initial={{ opacity: 0, y: -5 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="space-y-1.5 pt-1"
                                      >
                                        <label className={`text-[10px] font-black uppercase tracking-wider ${isCorrectPlus ? 'text-amber-500' : 'text-slate-400'}`}>
                                          Nhận xét / Gợi ý sửa lỗi câu này:
                                        </label>
                                        <RichTextEditor
                                          fontCompact
                                          placeholder={isCorrectPlus ? "Ví dụ: Đúng nhưng sai nhỏ lỗi mạo từ..." : "Ví dụ: Sai thì, thiếu mạo từ, hoặc câu chưa chuẩn cú pháp..."}
                                          value={essayComment}
                                          onChange={val => handleUpdateEssayGrade(q.id, isCorrect, !!isCorrectPlus, val)}
                                          className={`w-full ${isCorrectPlus ? 'border-amber-200' : 'border-rose-200'}`}
                                          minHeight="60px"
                                        />
                                      </motion.div>
                                    )}
                                  </div>
                                );
                              }
                            })}
                          </div>
                        </div>
                        )
                      ) : (
                        <div className="bg-slate-50/30 border border-slate-100 rounded-2xl p-8 text-center text-slate-400">
                          <HelpCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                          <p className="text-sm font-semibold">Học sinh chưa nộp bài trắc nghiệm này.</p>
                        </div>
                      )
                    )}
                  </div>

                  {/* Grading and feedback panel */}
                  <div className="pt-4 border-t border-slate-100 space-y-4">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">Đánh giá & Phản hồi của Giáo viên:</h4>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                      <div className="sm:col-span-3 space-y-1.5">
                        <label className="text-xs font-bold text-slate-500">Nhận xét chi tiết (Hỗ trợ xuống dòng, in đậm, nghiêng, cỡ chữ,...)</label>
                        <RichTextEditor
                          value={comment}
                          onChange={setComment}
                          placeholder="Viết nhận xét, hướng dẫn hoặc lời khuyên cho học sinh..."
                          minHeight="110px"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-500">Điểm / Đánh giá</label>
                        <input
                          type="text"
                          placeholder="Ví dụ: 9/10, A+"
                          value={grade}
                          onChange={e => setGrade(e.target.value)}
                          className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-400 transition-all text-center"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <Button
                        onClick={() => handleSaveFeedback(selectedClass)}
                        disabled={submitting}
                        className="rounded-xl px-5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm flex items-center gap-1.5 transition-all shadow-sm"
                      >
                        <Send className="w-4 h-4" />
                        {selectedClass.teacherFeedback ? 'Cập nhật đánh giá' : 'Gửi đánh giá cho học sinh'}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
              </div>
            </motion.div>
          ) : (
            <div className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.02)] rounded-[32px] p-12 text-center text-slate-400 relative overflow-hidden">
              <div className="bg-noise rounded-[32px]"></div>
              <div className="relative z-10">
                <FileText className="w-16 h-16 text-slate-200 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-slate-700 mb-1">Chưa chọn bài tập</h3>
                <p className="text-sm font-medium text-slate-400 max-w-sm mx-auto">
                  Hãy chọn một bài tập từ danh sách bên trái để xem câu trả lời và chấm điểm cho học sinh.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Assign Supplementary Homework Modal */}
      {createPortal(
        <AnimatePresence>
          {showAssignModal && (
            <div className="fixed inset-0 z-[100] flex items-start justify-center p-4 overflow-y-auto sm:p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setShowAssignModal(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white rounded-3xl shadow-2xl p-6 md:p-8 w-full max-w-5xl border border-slate-100 my-4 sm:my-8">
              <div className="flex justify-between items-center mb-5 sticky top-0 bg-white/90 backdrop-blur z-10 py-2 -mt-2">
                <h3 className="text-xl font-extrabold text-slate-800">Assign Supplementary Homework</h3>
                <button onClick={() => setShowAssignModal(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors cursor-pointer border-none bg-transparent">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {assignError && (
                <div className="mb-4 p-3 bg-rose-50 text-rose-600 rounded-xl text-sm font-medium border border-rose-100 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <p>{assignError}</p>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">Student <span className="text-rose-500">*</span></label>
                  <select 
                    value={assignStudentId} 
                    onChange={e => setAssignStudentId(e.target.value)} 
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-colors"
                  >
                    <option value="">Select Student</option>
                    {students.filter(s => s.status !== 'inactive' && s.role !== 'client').map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">Topic <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    value={assignTopic}
                    onChange={e => setAssignTopic(e.target.value)}
                    placeholder="Enter topic..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-colors"
                  />
                </div>

                <div className="space-y-4 border border-sky-100/50 rounded-2xl p-4 bg-sky-50/10">
                  <div className="flex flex-col gap-2.5 bg-white/90 backdrop-blur-xl p-3 rounded-2xl border border-sky-100/50 sticky top-0 z-10 shadow-sm sm:flex-row sm:justify-between sm:items-center">
                      <div className="flex justify-between items-center w-full sm:w-auto gap-2">
                        <label className="text-xs font-black text-sky-950 uppercase tracking-wide flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-sky-600 animate-pulse" />
                          <span>Câu hỏi ({quizQuestions.length})</span>
                        </label>
                        <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs select-none">
                          <Sparkles className="w-2.5 h-2.5 text-emerald-600" />
                          Gemini 3.8 Flash • Free
                        </span>
                        
                        <button
                          type="button"
                          onClick={() => {
                            setQuizQuestions(prev => [
                              ...prev,
                              {
                                id: crypto.randomUUID(),
                                questionText: '',
                                type: 'multiple-choice',
                                options: ['', '', '', ''],
                                correctOptionIndex: 0
                              }
                            ]);
                          }}
                          className="sm:hidden px-2 py-1 text-[10px] font-black uppercase text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-all flex items-center gap-1 cursor-pointer shadow-xs border-none"
                        >
                          <Plus className="w-3 h-3" /> Thêm câu
                        </button>

                        {/* Import / Export JSON buttons in Assign Modal */}
                        <button
                          type="button"
                          onClick={() => importFileInputRef.current?.click()}
                          className="px-2.5 py-1 text-[10px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-2xs"
                          title="Nạp đề bài từ file .json đã lưu"
                        >
                          <Upload className="w-3 h-3 text-indigo-600" /> Nạp file (.json)
                        </button>

                        {quizQuestions.length > 0 && (
                          <button
                            type="button"
                            onClick={() => exportQuizQuestionsPackage(assignTopic, quizQuestions, assignFile)}
                            className="px-2.5 py-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-2xs"
                            title="Xuất các câu hỏi hiện tại ra file .json để tái sử dụng"
                          >
                            <Download className="w-3 h-3 text-emerald-600" /> Xuất file (.json)
                          </button>
                        )}
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-start sm:justify-end">
                        <input
                          type="file"
                          ref={quizGenFileInputRef}
                          className="hidden"
                          accept=".pdf,image/*,.docx,.txt"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                setQuizGenFile({
                                  name: file.name,
                                  type: file.type,
                                  data: event.target?.result as string
                                });
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                        
                        {quizGenFile && (
                          <div className="flex items-center gap-1 bg-sky-50 border border-sky-100 px-2 py-1 rounded-xl text-[10px] text-sky-700">
                            <span className="truncate max-w-[80px] font-semibold">{quizGenFile.name}</span>
                            <button type="button" onClick={() => setQuizGenFile(null)} className="text-rose-500 hover:text-rose-700 bg-transparent border-none p-0 cursor-pointer"><X className="w-3 h-3" /></button>
                          </div>
                        )}
                        
                        <div className="flex items-center gap-1 bg-white border border-slate-200 px-2.5 py-1 rounded-xl shadow-xs">
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider select-none">Số câu:</span>
                          <input
                            type="number"
                            min={1}
                            max={50}
                            value={quizQuestionCount}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10);
                              setQuizQuestionCount(isNaN(val) ? 5 : val);
                            }}
                            className="bg-transparent text-slate-800 text-[11px] font-black focus:outline-none w-8 text-center border-none p-0 focus:ring-0"
                          />
                        </div>
                        
                        <button
                          type="button"
                          onClick={() => {
                            if (!quizGenFile && !quizSourceText.trim()) {
                              quizGenFileInputRef.current?.click();
                            } else {
                              handleGenerateQuiz();
                            }
                          }}
                          disabled={isGeneratingQuiz}
                          className="px-2.5 py-1.5 text-[11px] font-bold text-sky-700 bg-sky-100 hover:bg-sky-200 disabled:opacity-50 rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-sm border-none"
                        >
                          <Sparkles className={`w-3.5 h-3.5 ${isGeneratingQuiz ? 'animate-spin' : ''}`} /> 
                          {isGeneratingQuiz ? 'Đang tạo...' : ((quizGenFile || quizSourceText.trim()) ? 'Tạo Quiz AI' : 'Chọn file AI')}
                        </button>
                        
                        {!quizGenFile && !quizSourceText.trim() && (
                          <button
                            type="button"
                            onClick={handleGenerateQuiz}
                            disabled={isGeneratingQuiz || !assignTopic}
                            className="px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 bg-indigo-100 hover:bg-indigo-200 disabled:opacity-50 rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-sm border-none"
                          >
                            <Sparkles className={`w-3.5 h-3.5 ${isGeneratingQuiz ? 'animate-spin' : ''}`} /> 
                            Tạo từ Chủ đề
                          </button>
                        )}
                        {/* Dummy */}
                        {false && (
                          <button
                            type="button"
                            onClick={handleGenerateQuiz}
                            disabled={isGeneratingQuiz || !assignTopic}
                            className="px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 bg-indigo-100 hover:bg-indigo-200 disabled:opacity-50 rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-sm border-none"
                          >
                            <Sparkles className={`w-3.5 h-3.5 ${isGeneratingQuiz ? 'animate-spin' : ''}`} /> 
                            Tạo từ Chủ đề
                          </button>
                        )}
                        
                        <button
                          type="button"
                          onClick={() => {
                            setQuizQuestions(prev => [
                              ...prev,
                              {
                                id: crypto.randomUUID(),
                                questionText: '',
                                type: 'multiple-choice',
                                options: ['', '', '', ''],
                                correctOptionIndex: 0
                              }
                            ]);
                          }}
                          className="hidden sm:flex px-2.5 py-1.5 text-[11px] font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-all items-center gap-1 cursor-pointer shadow-sm border-none"
                        >
                          <Plus className="w-3.5 h-3.5" /> Thêm câu hỏi
                        </button>
                      </div>
                    </div>



                    {quizQuestions.length === 0 ? (
                      <div className="space-y-3">
                        <HomeworkTextEditor
                          value={quizSourceText}
                          onChange={setQuizSourceText}
                          title="Dán văn bản để AI tạo đề"
                          minHeight="min-h-[120px]"
                        />
                        
                        <div className="flex items-center gap-2 px-4">
                          <div className="flex-1 h-px bg-sky-200/50"></div>
                          <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider">Hoặc đính kèm file</span>
                          <div className="flex-1 h-px bg-sky-200/50"></div>
                        </div>
                        
                        <div 
                          className="border-2 border-dashed border-sky-200 bg-white rounded-2xl p-4 text-center text-slate-400 relative hover:bg-sky-50 transition-colors group cursor-pointer"
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const file = e.dataTransfer.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                setQuizGenFile({
                                  name: file.name,
                                  type: file.type,
                                  data: event.target?.result as string
                                });
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                          onClick={() => quizGenFileInputRef.current?.click()}
                        >
                          <HelpCircle className="w-6 h-6 text-sky-300 mx-auto mb-1.5 group-hover:scale-110 transition-transform" />
                          <p className="text-[11px] font-bold text-sky-900/80 group-hover:text-sky-700 transition-colors">Tải lên file (Word, PDF, Ảnh)</p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {quizQuestions.map((q, qIndex) => {
                          const currentType = q.type || 'multiple-choice';
                          const typeConfig = QUESTION_TYPE_CONFIG[currentType] || QUESTION_TYPE_CONFIG['multiple-choice'];
                          const TypeIcon = typeConfig.icon;
                          return (
                            <div key={q.id} className={`${typeConfig.bgCard} ${typeConfig.borderCard} border rounded-2xl p-4 relative space-y-3 shadow-sm hover:shadow-md transition-all`}>
                              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                                <span className={`px-2.5 py-0.5 rounded-md text-xs font-black uppercase tracking-wider flex items-center gap-1.5 ${typeConfig.numberBg}`}>
                                  <TypeIcon className="w-3.5 h-3.5" />
                                  Câu hỏi {qIndex + 1}: {typeConfig.label} ({formatFileSize(calculateQuizSize([q]))})
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setQuizQuestions(prev => prev.filter((_, idx) => idx !== qIndex));
                                  }}
                                  className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                >
                                  <X className="w-4.5 h-4.5" />
                                </button>
                              </div>

                              <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-400">Loại câu hỏi</label>
                                <div className="grid grid-cols-2 sm:grid-cols-7 gap-1">
                                  {Object.entries(QUESTION_TYPE_CONFIG).map(([typeId, cfg]) => {
                                    const isSelected = currentType === typeId;
                                    const ItemIcon = cfg.icon;
                                    return (
                                      <button
                                        key={typeId}
                                        type="button"
                                        onClick={() => {
                                          setQuizQuestions(prev => prev.map((item, idx) => {
                                            if (idx === qIndex) {
                                              let qText = item.questionText;
                                              if (typeId === 'listen-fill') {
                                                if (!qText || qText === 'Lắng nghe và sắp xếp các từ thành câu đúng:') {
                                                  qText = 'Lắng nghe và chép lại câu tiếng Anh chính xác:';
                                                }
                                              }
                                              return {
                                                ...item,
                                                type: typeId as any,
                                                questionText: qText,
                                                options: typeId === 'multiple-choice' 
                                                  ? (item.options || ['', '', '', '']) 
                                                  : (typeId === 'cloze' || typeId === 'ordering') 
                                                    ? (item.options || []) 
                                                    : [],
                                                correctOptionIndex: typeId === 'multiple-choice' ? (item.correctOptionIndex ?? 0) : undefined,
                                                correctText: (typeId === 'fill-blank' || typeId === 'ordering' || typeId === 'listen-fill' || typeId === 'audio') ? (item.correctText ?? '') : undefined,
                                                clozeAnswers: typeId === 'cloze' ? (item.clozeAnswers || ['']) : undefined
                                              };
                                            }
                                            return item;
                                          }));
                                        }}
                                        className={`py-1 px-1.5 rounded-lg border text-[11px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                                          isSelected 
                                            ? cfg.activeBtnBg 
                                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                                        }`}
                                      >
                                        <ItemIcon className="w-3 h-3 shrink-0" />
                                        <span className="truncate">{cfg.shortLabel}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <label className="text-[11px] font-bold text-slate-400">
                                    {currentType === 'cloze' 
                                      ? 'Đoạn văn đề bài (Dùng ký hiệu [1], [2], [3]... để làm ô trống)' 
                                      : currentType === 'audio' 
                                        ? 'Nội dung đề bài Speaking (Part 2 - Hỗ trợ xuống dòng & Cue card)' 
                                        : currentType === 'essay' 
                                          ? 'Nội dung đề bài tự luận' 
                                          : currentType === 'listen-fill' 
                                            ? 'Nội dung câu hỏi (Mặc định: Lắng nghe và chép lại câu tiếng Anh chính xác)' 
                                            : 'Nội dung câu hỏi'}
                                  </label>
                                  {currentType === 'audio' && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const template = `Describe a memorable journey you have made.\nYou should say:\n• Where you went\n• How you traveled\n• Why you went there\nand explain why this journey was so memorable to you.`;
                                        setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, questionText: template } : item));
                                      }}
                                      className="text-[10px] font-black text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 px-2 py-0.5 rounded-md border border-sky-200 transition-colors cursor-pointer"
                                    >
                                      ✨ Chèn mẫu Speaking Part 2
                                    </button>
                                  )}
                                </div>
                                {currentType === 'cloze' || currentType === 'audio' || currentType === 'essay' ? (
                                  <textarea
                                    placeholder={
                                      currentType === 'audio'
                                        ? `Ví dụ Speaking Part 2:\nDescribe a memorable journey you have made.\nYou should say:\n• Where you went\n• How you traveled\n• Why you went there\nand explain why this journey was so memorable to you.`
                                        : currentType === 'essay'
                                          ? 'Nhập nội dung đề bài tự luận...'
                                          : 'Ví dụ: London is the [1] of England. It is a very [2] and interesting city...'
                                    }
                                    value={q.questionText}
                                    onChange={(e) => {
                                      const text = e.target.value;
                                      setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, questionText: text } : item));
                                    }}
                                    rows={currentType === 'audio' ? 5 : 4}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-400 transition-all bg-white/80 resize-y whitespace-pre-wrap leading-relaxed"
                                  />
                                ) : (
                                  <input
                                    type="text"
                                    placeholder={currentType === 'listen-fill' ? 'Lắng nghe và chép lại câu tiếng Anh chính xác:' : 'Ví dụ: Tính 2 + 2 = ?'}
                                    value={q.questionText}
                                    onChange={(e) => {
                                      const text = e.target.value;
                                      setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, questionText: text } : item));
                                    }}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-400 transition-all bg-white/80"
                                  />
                                )}
                              </div>

                              {currentType === 'multiple-choice' && (
                                <div className="space-y-1.5">
                                  <label className="text-[11px] font-bold text-slate-400">Các đáp án lựa chọn & Chọn đáp án ĐÚNG</label>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {(q.options || ['', '', '', '']).map((opt, oIndex) => {
                                      const label = String.fromCharCode(65 + oIndex); // A, B, C, D
                                      const isCorrect = q.correctOptionIndex === oIndex;
                                      return (
                                        <div key={oIndex} className="flex items-center gap-2">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, correctOptionIndex: oIndex } : item));
                                            }}
                                            className={`w-8 h-8 shrink-0 text-xs font-black rounded-lg border transition-all flex items-center justify-center cursor-pointer ${
                                              isCorrect 
                                                ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm' 
                                                : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                                            }`}
                                          >
                                            {label}
                                          </button>
                                          <input
                                            type="text"
                                            placeholder={`Nhập đáp án ${label}...`}
                                            value={opt}
                                            onChange={(e) => {
                                              const text = e.target.value;
                                              setQuizQuestions(prev => prev.map((item, idx) => {
                                                if (idx === qIndex) {
                                                  const newOpts = [...(item.options || ['', '', '', ''])];
                                                  newOpts[oIndex] = text;
                                                  return { ...item, options: newOpts };
                                                }
                                                return item;
                                              }));
                                            }}
                                            className={`w-full px-3 py-1.5 rounded-xl border text-xs font-semibold focus:outline-none transition-all ${
                                              isCorrect 
                                                ? 'border-emerald-200 bg-emerald-50/10 focus:border-emerald-400 text-emerald-950 font-bold' 
                                                : 'border-slate-200 bg-white focus:border-sky-400'
                                            }`}
                                          />
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {currentType === 'fill-blank' && (
                                <div className="space-y-1.5">
                                  <label className="text-[11px] font-bold text-emerald-600">Đáp án chính xác (Học sinh điền vào để hệ thống tự động chấm)</label>
                                  <input
                                    type="text"
                                    placeholder="Nhập đáp án đúng (ví dụ: Newton, 10, photosynthesis...)"
                                    value={q.correctText || ''}
                                    onChange={(e) => {
                                      const text = e.target.value;
                                      setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, correctText: text } : item));
                                    }}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-100 focus:border-emerald-400 transition-all bg-emerald-50/5 text-emerald-950"
                                  />
                                </div>
                              )}

                              {(currentType === 'ordering' || currentType === 'listen-fill') && (
                                <div className="space-y-3 border border-indigo-100 bg-indigo-50/10 rounded-2xl p-4">
                                  <div className="bg-indigo-50/50 border border-indigo-100 p-3 rounded-xl">
                                    <p className="text-xs font-bold text-indigo-900 flex items-center gap-1">
                                      <HelpCircle className="w-4 h-4 text-indigo-600 shrink-0" />
                                      Hướng dẫn {currentType === 'ordering' ? 'Sắp xếp câu (Ordering)' : 'Nghe & Chép chính tả (Listen & Dictate)'}
                                    </p>
                                    <p className="text-[10.5px] text-indigo-700/90 font-medium mt-1 leading-relaxed">
                                      {currentType === 'ordering' ? 'Nhập câu dịch tiếng Việt ở mục Nội dung câu hỏi. Nhập câu tiếng Anh hoàn chỉnh, chính xác ở ô dưới đây. Hệ thống sẽ tự động tách câu thành các từ xáo trộn để học viên sắp xếp.' : 'Hệ thống sẽ tự động chuyển câu tiếng Anh bên dưới thành âm thanh giọng đọc AI (TTS) khi học sinh làm bài. Học sinh nghe audio và chép lại câu tiếng Anh chính xác.'}
                                    </p>
                                  </div>
                                  {currentType === 'listen-fill' && (
                                    <div className="flex items-center justify-between bg-sky-50 border border-sky-200/80 p-3 rounded-xl mb-3">
                                      <div className="flex items-center gap-2 text-sky-900 text-xs font-bold">
                                        <Volume2 className="w-4 h-4 text-sky-600 shrink-0 animate-pulse" />
                                        <span>Âm thanh AI:</span>
                                      </div>
                                      <div className="flex gap-2">
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            const newAudio = await playTextToSpeech(q.correctText || '', 1.0, q.audioData);
                                            if (newAudio && !q.audioData && typeof newAudio === 'string' && !newAudio.startsWith('blob:')) {
                                              setQuizQuestions(prev => prev.map(item => item.id === q.id ? { ...item, audioData: newAudio } : item));
                                            }
                                          }}
                                          disabled={!q.correctText}
                                          className="px-3 py-1.5 bg-sky-500 hover:bg-sky-600 disabled:opacity-40 text-white font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
                                        >
                                          <Volume2 className="w-3.5 h-3.5" />
                                          ▶ Nghe thử
                                        </button>
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            const newAudio = await playTextToSpeech(q.correctText || '', 0.5, q.audioData);
                                            if (newAudio && !q.audioData && typeof newAudio === 'string' && !newAudio.startsWith('blob:')) {
                                              setQuizQuestions(prev => prev.map(item => item.id === q.id ? { ...item, audioData: newAudio } : item));
                                            }
                                          }}
                                          disabled={!q.correctText}
                                          className="px-2.5 py-1.5 bg-sky-100 hover:bg-sky-200 disabled:opacity-40 text-sky-700 font-bold text-xs rounded-lg transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                                        >
                                          🐢 Chậm
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                  <div className="space-y-1">
                                    <label className="text-[11px] font-bold text-indigo-600">Đáp án tiếng Anh chính xác</label>
                                    <input
                                      type="text"
                                      placeholder="Ví dụ: I would like to order a cup of tea."
                                      value={q.correctText || ''}
                                      onChange={(e) => {
                                        const text = e.target.value;
                                        const words = currentType === 'ordering'
                                          ? text.split(/\s+/).map(w => w.trim().replace(/^[.,\/#!$%\^&\*;:{}=\-_`~()?]+|[.,\/#!$%\^&\*;:{}=\-_`~()?]+$/g, "")).filter(w => w !== '')
                                          : [];
                                        setQuizQuestions(prev => prev.map((item, idx) => {
                                          if (idx === qIndex) {
                                            return { ...item, correctText: text, options: words };
                                          }
                                          return item;
                                        }));
                                      }}
                                      className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 text-sm font-semibold focus:outline-none focus:border-indigo-400 bg-white text-slate-950"
                                    />
                                  </div>

                                  {currentType === 'ordering' && (
                                    <div className="space-y-1">
                                      <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                                        Các từ trong hộp xáo trộn ({ (q.options || []).length } từ)
                                      </label>
                                      <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 rounded-xl border border-slate-100">
                                        {(q.options || []).length === 0 ? (
                                          <span className="text-xs text-slate-400 italic">Nhập đáp án tiếng Anh để tự động tạo hộp từ...</span>
                                        ) : (
                                          (q.options || []).map((word, wIdx) => (
                                            <span key={wIdx} className="px-2.5 py-1 bg-white border border-slate-200 text-xs font-bold text-indigo-950 rounded-lg shadow-2xs">
                                              {word}
                                            </span>
                                          ))
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}

                              {currentType === 'cloze' && (
                                <div className="space-y-4 border border-sky-100 bg-sky-50/10 rounded-2xl p-4">
                                  <div className="bg-sky-50 border border-sky-100 p-3 rounded-xl">
                                    <p className="text-xs font-bold text-sky-850 flex items-center gap-1">
                                      <HelpCircle className="w-4 h-4 text-sky-600 shrink-0" />
                                      Hướng dẫn làm Đoạn văn điền khuyết
                                    </p>
                                    <p className="text-[10.5px] text-sky-700/90 font-medium mt-1 leading-relaxed">
                                      Trong đoạn văn đề bài ở trên, hãy nhập các ký hiệu <span className="font-extrabold text-sky-900 bg-sky-100 px-1 rounded">[1]</span>, <span className="font-extrabold text-sky-900 bg-sky-100 px-1 rounded">[2]</span>, <span className="font-extrabold text-sky-900 bg-sky-100 px-1 rounded">[3]</span>... tại các vị trí bạn muốn tạo ô trống. Sau đó khai báo đáp án đúng cho từng ô trống đó ở bên dưới.
                                    </p>
                                  </div>

                                  <div className="space-y-2.5">
                                    <div className="flex items-center justify-between">
                                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Danh sách Đáp án đúng</label>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setQuizQuestions(prev => prev.map((item, idx) => {
                                            if (idx === qIndex) {
                                              return {
                                                ...item,
                                                clozeAnswers: [...(item.clozeAnswers || ['']), '']
                                              };
                                            }
                                            return item;
                                          }));
                                        }}
                                        className="text-[11px] font-bold text-sky-600 hover:text-sky-700 hover:underline flex items-center gap-1"
                                      >
                                        <Plus className="w-3.5 h-3.5" /> Thêm ô trống
                                      </button>
                                    </div>
                                    {(q.clozeAnswers || ['']).map((ans, aIndex) => (
                                      <div key={aIndex} className="flex items-center gap-2">
                                        <span className="w-6 h-6 shrink-0 bg-sky-100 text-sky-800 text-[10px] font-black rounded flex items-center justify-center">
                                          [{aIndex + 1}]
                                        </span>
                                        <input
                                          type="text"
                                          placeholder={`Nhập đáp án đúng cho ô [${aIndex + 1}]...`}
                                          value={ans}
                                          onChange={(e) => {
                                            const text = e.target.value;
                                            setQuizQuestions(prev => prev.map((item, idx) => {
                                              if (idx === qIndex) {
                                                const newAns = [...(item.clozeAnswers || [''])];
                                                newAns[aIndex] = text;
                                                return { ...item, clozeAnswers: newAns };
                                              }
                                              return item;
                                            }));
                                          }}
                                          className="w-full px-3 py-1.5 rounded-xl border border-sky-200 bg-sky-50/30 text-xs font-semibold focus:outline-none focus:border-sky-400 transition-all"
                                        />
                                        {(q.clozeAnswers || ['']).length > 1 && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setQuizQuestions(prev => prev.map((item, idx) => {
                                                if (idx === qIndex) {
                                                  const newAns = [...(item.clozeAnswers || [''])];
                                                  newAns.splice(aIndex, 1);
                                                  return { ...item, clozeAnswers: newAns };
                                                }
                                                return item;
                                              }));
                                            }}
                                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors shrink-0"
                                          >
                                            <Trash2 className="w-4 h-4" />
                                          </button>
                                        )}
                                      </div>
                                    ))}
                                  </div>

                                  <div className="space-y-1.5 border-t border-sky-100 pt-3">
                                    <div className="flex items-center justify-between">
                                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Hộp từ vựng gợi ý (Options) - Có thể chứa từ nhiễu</label>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setQuizQuestions(prev => prev.map((item, idx) => {
                                            if (idx === qIndex) {
                                              return {
                                                ...item,
                                                options: [...(item.options || []), '']
                                              };
                                            }
                                            return item;
                                          }));
                                        }}
                                        className="text-[11px] font-bold text-sky-600 hover:text-sky-700 hover:underline flex items-center gap-1"
                                      >
                                        <Plus className="w-3.5 h-3.5" /> Thêm từ gợi ý
                                      </button>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                      {(q.options || []).map((opt, oIndex) => (
                                        <div key={oIndex} className="flex items-center gap-1">
                                          <input
                                            type="text"
                                            placeholder="Từ gợi ý..."
                                            value={opt}
                                            onChange={(e) => {
                                              const text = e.target.value;
                                              setQuizQuestions(prev => prev.map((item, idx) => {
                                                if (idx === qIndex) {
                                                  const newOpts = [...(item.options || [])];
                                                  newOpts[oIndex] = text;
                                                  return { ...item, options: newOpts };
                                                }
                                                return item;
                                              }));
                                            }}
                                            className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-sky-400 transition-all"
                                          />
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setQuizQuestions(prev => prev.map((item, idx) => {
                                                if (idx === qIndex) {
                                                  const newOpts = [...(item.options || [])];
                                                  newOpts.splice(oIndex, 1);
                                                  return { ...item, options: newOpts };
                                                }
                                                return item;
                                              }));
                                            }}
                                            className="p-1 text-slate-400 hover:text-rose-500 rounded transition-colors shrink-0"
                                          >
                                            <X className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                    {(!q.options || q.options.length === 0) && (
                                      <p className="text-[10px] text-slate-400 font-medium italic">Không có hộp từ gợi ý (Học sinh sẽ phải tự nghĩ từ để điền)</p>
                                    )}
                                  </div>
                                </div>
                              )}

                                  <div className="space-y-1.5 mt-3 pt-3 border-t border-slate-100">
                                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Giải thích đáp án</label>
                                    <textarea
                                      placeholder="Giải thích chi tiết tại sao đáp án lại đúng..."
                                      value={q.explanation || ''}
                                      onChange={(e) => {
                                        const text = e.target.value;
                                        setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, explanation: text } : item));
                                      }}
                                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-sky-400 bg-slate-50 min-h-[60px]"
                                    />
                                  </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                <div className="flex gap-3 mt-6">
                  <Button variant="outline" className="flex-1" onClick={() => setShowAssignModal(false)}>
                    Cancel
                  </Button>
                  <Button 
                    className="flex-1 bg-sky-600 hover:bg-sky-700 text-white"
                    disabled={submitting}
                    onClick={async () => {
                      if (!assignStudentId) {
                        const msg = 'Please select a student';
                        setAssignError(msg);
                        toast.error(msg);
                        return;
                      }
                      if (!assignTopic.trim()) {
                        const msg = 'Please enter a topic';
                        setAssignError(msg);
                        toast.error(msg);
                        return;
                      }
                      if (!addClass) {
                        const msg = 'System error: addClass missing';
                        setAssignError(msg);
                        toast.error(msg);
                        return;
                      }
                      if (quizQuestions.length === 0) {
                        const msg = 'Vui lòng thêm ít nhất một câu hỏi hoặc dán văn bản bài tập.';
                        setAssignError(msg);
                        toast.error(msg);
                        return;
                      }
                      
                      setSubmitting(true);
                      try {
                        const generateUUID = () => {
                          if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
                            return crypto.randomUUID();
                          }
                          return 'hw_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now().toString(36);
                        };
                        const newHomeworkId = generateUUID();
                        const processedQuiz = await ensureQuizAudioData(quizQuestions);
                        
                        await addClass({
                          id: newHomeworkId,
                          studentId: assignStudentId,
                          date: new Date().toISOString().split('T')[0],
                          time: '',
                          duration: 0,
                          topic: assignTopic,
                          isSupplementary: true,
                          isPaid: true,
                          homeworkQuiz: processedQuiz
                        });
                        
                        if (auth.currentUser) {
                          try {
                            const notificationsRef = collection(db, `users/${auth.currentUser.uid}/students/${assignStudentId}/notifications`);
                            await addDoc(notificationsRef, {
                              title: 'Bài tập mới 📚',
                              message: `Tuấn Kiệt vừa gửi bài tập cho bạn với tựa đề là: "${assignTopic || 'Không xác định'}"`,
                              type: 'homework',
                              timestamp: new Date().toISOString(),
                              read: false,
                              classId: newHomeworkId
                            });
                          } catch (notifErr) {
                            console.error("Error creating student notification:", notifErr);
                          }
                        }
                        
                        setShowAssignModal(false);
                        setAssignStudentId('');
                        setAssignTopic('');
                        setAssignFile(null);
                        setQuizQuestions([]);
                        setHasHomeworkQuiz(false);
                        setQuizGenFile(null);
                        setQuizSourceText('');
                      } catch (err: any) {
                        const msg = err?.message || 'Error creating homework';
                        setAssignError(msg);
                        toast.error(msg);
                      } finally {
                        setSubmitting(false);
                      }
                    }}
                  >
                    {submitting ? 'Assigning...' : 'Assign Homework'}
                  </Button>
                </div>
              </div>
            </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Homework Archive Modal */}
      <HomeworkArchiveModal
        isOpen={isArchiveOpen}
        onClose={handleCloseArchive}
        classes={classes}
        students={students}
        updateClass={updateClass}
        onSelectClassForGrading={(cls) => {
          handleSelectClass(cls);
        }}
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
}

export default React.memo(HomeworkManagement);
