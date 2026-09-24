import React, { useState, useEffect, useRef } from 'react';
import { Student, StudentGroup, ClassSession, parseDateSafe, QuizQuestion, formatVND } from '../types';
import { Plus, X, Edit2, Trash2, AlertTriangle, Calendar, CheckCircle2, AlertCircle, Upload, FileText, Paperclip, HelpCircle, Check, List, Sparkles, Download, Banknote, Archive, Users, Layers } from 'lucide-react';
import { db, auth } from '../firebase';
import { collection, getDocs } from 'firebase/firestore';
import { toast } from 'sonner';
import { downloadBase64File, safeAtob, formatFileSize, calculateQuizSize } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { createPortal } from 'react-dom';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { Textarea } from './ui/Textarea';
import { Card, CardHeader, CardTitle, CardContent } from './ui/Card';
import { Modal } from './ui/Modal';
import { Badge } from './ui/Badge';
import { NumberTicker } from './ui/NumberTicker';
import { soundEffects } from '../utils/soundEffects';
import { ThemeSettings } from './ThemeSettingsModal';
import NationalDayThemeBanner, { NationalDaySubStyle } from './dashboard/NationalDayThemeBanner';

interface ClassTrackerProps {
  students: Student[];
  groups?: StudentGroup[];
  classes: ClassSession[];
  archivedClasses?: ClassSession[];
  isArchiveModalOpen?: boolean;
  onCloseArchiveModal?: () => void;
  addClass: (cls: ClassSession, onUploadProgress?: (progress: number) => void) => Promise<void> | void;
  updateClass: (cls: ClassSession, onUploadProgress?: (progress: number) => void) => Promise<void> | void;
  deleteClass: (id: string) => Promise<void> | void;
  themeSettings?: ThemeSettings;
  setThemeSettings?: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  onOpenThemeSettings?: () => void;
}

const ClassTracker: React.FC<ClassTrackerProps> = ({ students, groups = [], classes, archivedClasses = [], isArchiveModalOpen, onCloseArchiveModal, addClass, updateClass, deleteClass, themeSettings, setThemeSettings, onOpenThemeSettings }: ClassTrackerProps) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterMonth, setFilterMonth] = useState<string>('all');
  const [filterYear, setFilterYear] = useState<string>(new Date().getFullYear().toString());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [formError, setFormError] = useState('');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isArchiveLoaded, setIsArchiveLoaded] = useState(false);
  
  const avatarColors = [
    'bg-red-50/80 text-red-600',
    'bg-orange-50/80 text-orange-600',
    'bg-amber-50/80 text-amber-600',
    'bg-green-50/80 text-green-600',
    'bg-emerald-50/80 text-emerald-600',
    'bg-teal-50/80 text-teal-600',
    'bg-cyan-50/80 text-cyan-600',
    'bg-blue-50/80 text-blue-600',
    'bg-indigo-50/80 text-indigo-600',
    'bg-violet-50/80 text-violet-600',
    'bg-purple-50/80 text-purple-600',
    'bg-fuchsia-50/80 text-fuchsia-600',
    'bg-pink-50/80 text-pink-600',
    'bg-rose-50/80 text-rose-600'
  ];

  const getStudentColor = (id: string) => {
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    return avatarColors[Math.abs(hash) % avatarColors.length];
  };

  const calculateTimeRange = (startTime: string | undefined, durationSessions: number) => {
    if (!startTime) return '';
    const [hours, minutes] = startTime.split(':').map(Number);
    if (isNaN(hours) || isNaN(minutes)) return startTime;
    
    const totalMinutes = hours * 60 + minutes + (durationSessions * 90);
    const endHours = Math.floor(totalMinutes / 60) % 24;
    const endMinutes = Math.round(totalMinutes % 60);
    
    const pad = (n: number) => n.toString().padStart(2, '0');
    
    return `${startTime} - ${pad(endHours)}:${pad(endMinutes)}`;
  };

  const formatThousandSeparator = (val: string | number | undefined | null) => {
    if (val === undefined || val === null) return '';
    const numStr = val.toString().replace(/[^0-9]/g, '');
    if (!numStr) return '';
    return new Intl.NumberFormat('en-US').format(Number(numStr));
  };
  
  const [formData, setFormData] = useState({
    studentId: '',
    type: 'class' as 'class' | 'exam_solve',
    date: new Date().toISOString().split('T')[0],
    time: '',
    topic: '',
    duration: '1',
    examPrice: '',
    strengths: '',
    weaknesses: '',
    mistakes: '',
    remedies: '',
    nextLessonPrep: ''
  });

  const selectedStudentForForm = students.find(s => s.id === formData.studentId);
  const isClientForForm = selectedStudentForForm?.role === 'client';

  // Custom time picker helpers
  const [timeHour, timeMinute] = formData.time ? formData.time.split(':') : ['', ''];
  const hoursList = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
  const minutesList = Array.from({ length: 12 }, (_, i) => (i * 5).toString().padStart(2, '0'));
  const quickTimes = ["08:00", "09:30", "14:00", "15:30", "18:00", "19:30", "20:00"];

  const handleHourChange = (h: string) => {
    const currentMin = timeMinute || '00';
    setFormData({ ...formData, time: h ? `${h}:${currentMin}` : '' });
  };

  const handleMinuteChange = (m: string) => {
    const currentHour = timeHour || '08';
    setFormData({ ...formData, time: `${currentHour}:${m}` });
  };

  const selectPresetTime = (t: string) => {
    setFormData({ ...formData, time: t });
  };

  const [homeworkFile, setHomeworkFile] = useState<{ name: string, type: string, size: number, data: string } | null>(null);
  const [hasHomeworkFile, setHasHomeworkFile] = useState(false);
  const [hasHomeworkQuiz, setHasHomeworkQuiz] = useState(false);

  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState('');


  const handleFileChange = (file: File) => {
    setFileError('');
    
    // File size validation (limit to 50MB per user request)
    const MAX_SIZE = 50 * 1024 * 1024; // 50MB
    if (file.size > MAX_SIZE) {
      setFileError('File vượt quá 50MB. Vui lòng chọn file nhỏ hơn.');
      return;
    }
    
    // Warning for large files in Base64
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
          data: reader.result
        });
      } else {
        setFileError('Failed to read file. Please try again.');
      }
    };
    reader.onerror = () => {
      setFileError('Failed to read file. Please try again.');
    };
    reader.readAsDataURL(file);
  };

  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownloadFile = async () => {
    if (!homeworkFile) return;
    
    if (homeworkFile.data === 'chunked' && editingId) {
      const toastId = toast.loading('Đang chuẩn bị tải tệp về, vui lòng chờ...');
      try {
        setIsDownloading(true);
        const currentUser = auth.currentUser;
        if (!currentUser) throw new Error("Chưa đăng nhập");
        
        const chunksRef = collection(db, `users/${currentUser.uid}/classes/${editingId}/chunks`);
        const snapshot = await getDocs(chunksRef);
        let sortedChunks = snapshot.docs.map(d => d.data());
        sortedChunks.sort((a, b) => a.chunkIndex - b.chunkIndex);
        
        const fullBase64 = sortedChunks.map(c => c.data).join('');
        
        downloadBase64File(fullBase64, homeworkFile.name);
        
        toast.dismiss(toastId);
        toast.success('Tải tệp xuống thành công!');
      } catch (error) {
        console.error("Error downloading chunks in ClassTracker:", error);
        toast.dismiss(toastId);
        toast.error('Lỗi khi tải tệp.');
      } finally {
        setIsDownloading(false);
      }
    } else if (homeworkFile.data && homeworkFile.data !== 'chunked') {
      try {
        downloadBase64File(homeworkFile.data, homeworkFile.name);
      } catch (error) {
        console.error("Error direct downloading:", error);
        toast.error('Lỗi khi tải tệp.');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    
    // Manual validation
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
      const targetGroup = isGroup ? (groups || []).find(g => g.id === groupId) : undefined;

      if (editingId) {
        const payload: any = {
          ...classes.find(c => c.id === editingId)!,
          studentId: isGroup ? (targetGroup?.studentIds[0] || formData.studentId) : formData.studentId,
          groupId: isGroup ? targetGroup?.id : undefined,
          groupName: isGroup ? targetGroup?.name : undefined,
          type: formData.type || 'class',
          examPrice: formData.type === 'exam_solve' ? Number(formData.examPrice.toString().replace(/,/g, '')) : undefined,
          date: formData.date,
          time: formData.time,
          topic: formData.topic,
          duration: formData.type === 'exam_solve' ? 1 : Number(formData.duration),
          strengths: formData.strengths,
          weaknesses: formData.weaknesses,
          mistakes: formData.mistakes,
          remedies: formData.remedies,
          nextLessonPrep: formData.nextLessonPrep,
          homeworkFile: hasHomeworkFile ? (homeworkFile || null) : null,
          homeworkQuiz: isClientForForm ? null : (hasHomeworkQuiz && quizQuestions.length > 0 ? quizQuestions : null),
        };
        if (hasHomeworkFile && homeworkFile && homeworkFile.data && homeworkFile.data.startsWith('data:')) {
          setUploadProgress(0);
        }
        await updateClass(payload, (progress) => {
          setUploadProgress(progress);
        });
      } else {
        if (isGroup && targetGroup) {
          if (!targetGroup.studentIds || targetGroup.studentIds.length === 0) {
            setFormError('Nhóm học này chưa có học viên nào. Vui lòng thêm học viên vào nhóm trước.');
            setIsSubmitting(false);
            return;
          }
          const groupSessionId = `gs_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
          for (let i = 0; i < targetGroup.studentIds.length; i++) {
            const mId = targetGroup.studentIds[i];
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
              isPaid: false,
              strengths: formData.strengths,
              weaknesses: formData.weaknesses,
              mistakes: formData.mistakes,
              remedies: formData.remedies,
              nextLessonPrep: formData.nextLessonPrep,
              homeworkFile: hasHomeworkFile ? (homeworkFile || null) : null,
              homeworkQuiz: hasHomeworkQuiz && quizQuestions.length > 0 ? quizQuestions : null,
            };
            await addClass(studentPayload, i === 0 ? (progress) => setUploadProgress(progress) : undefined);
          }
          toast.success(`Đã ghi nhận buổi học cho ${targetGroup.studentIds.length} học viên nhóm "${targetGroup.name}"!`);
        } else {
          const payload: any = {
            id: crypto.randomUUID(),
            studentId: formData.studentId,
            type: formData.type || 'class',
            examPrice: formData.type === 'exam_solve' ? Number(formData.examPrice.toString().replace(/,/g, '')) : undefined,
            date: formData.date,
            time: formData.time,
            topic: formData.topic,
            duration: formData.type === 'exam_solve' ? 1 : Number(formData.duration),
            isPaid: false,
            strengths: formData.strengths,
            weaknesses: formData.weaknesses,
            mistakes: formData.mistakes,
            remedies: formData.remedies,
            nextLessonPrep: formData.nextLessonPrep,
            homeworkFile: hasHomeworkFile ? (homeworkFile || null) : null,
            homeworkQuiz: isClientForForm ? null : (hasHomeworkQuiz && quizQuestions.length > 0 ? quizQuestions : null),
          };
          if (hasHomeworkFile && homeworkFile && homeworkFile.data && homeworkFile.data.startsWith('data:')) {
            setUploadProgress(0);
          }
          await addClass(payload, (progress) => {
            setUploadProgress(progress);
          });
        }
      }
      closeForm();
      soundEffects.playSuccess();
    } catch (error) {
      console.error("Error saving class:", error);
      alert("An error occurred while saving. Please check your network and try again.");
    } finally {
      setIsSubmitting(false);
      setUploadProgress(null);
    }
  };

  const editClass = (cls: ClassSession) => {
    soundEffects.playOpen();
    setFormData({
      studentId: cls.studentId,
      type: cls.type || 'class',
      examPrice: cls.examPrice ? formatThousandSeparator(cls.examPrice) : '',
      date: cls.date,
      time: cls.time || '',
      topic: cls.topic,
      duration: cls.duration.toString(),
      strengths: cls.strengths || '',
      weaknesses: cls.weaknesses || '',
      mistakes: cls.mistakes || '',
      remedies: cls.remedies || '',
      nextLessonPrep: cls.nextLessonPrep || ''
    });
    setHomeworkFile(cls.homeworkFile || null);
    setQuizQuestions(cls.homeworkQuiz || []);
    setHasHomeworkFile(!!cls.homeworkFile);
    setHasHomeworkQuiz(cls.homeworkQuiz && cls.homeworkQuiz.length > 0 ? true : false);
    setEditingId(cls.id);
    setIsFormOpen(true);
  };

  const handleDelete = (id: string) => {
    setConfirmDeleteId(id);
  };

  const [isDeleting, setIsDeleting] = useState(false);

  const confirmDelete = async () => {
    if (!confirmDeleteId) return;
    setIsDeleting(true);
    try {
      const classToDelete = classes.find(c => c.id === confirmDeleteId);
      if (classToDelete?.groupSessionId) {
        const linked = classes.filter(c => c.groupSessionId === classToDelete.groupSessionId);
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

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setFormError('');
    setFormData({
      studentId: '',
      type: 'class',
      date: new Date().toISOString().split('T')[0],
      time: '',
      topic: '',
      duration: '1',
      examPrice: '',
      strengths: '',
      weaknesses: '',
      mistakes: '',
      remedies: '',
      nextLessonPrep: ''
    });
    setHomeworkFile(null);
    setHasHomeworkFile(false);
    setHasHomeworkQuiz(false);
    setQuizQuestions([]);
    setUploadProgress(null);
  };

  const getStudentName = (id: string, cls?: ClassSession) => {
    const student = students.find(s => s.id === id);
    const baseName = student?.name || 'Unknown Student';
    if (cls?.groupName) {
      return `${baseName} (👥 ${cls.groupName})`;
    }
    return baseName;
  };

  const getStudentRole = (id: string) => {
    return students.find(s => s.id === id)?.role;
  };

  const sortedClasses = React.useMemo(() => {
    return [...classes]
      .filter(cls => {
        if (cls.isSupplementary) return false;
        const classDate = parseDateSafe(cls.date);
        if (isNaN(classDate.getTime())) return false;
        
        const classMonth = (classDate.getMonth() + 1).toString();
        const classYear = classDate.getFullYear().toString();
        
        const matchMonth = filterMonth === 'all' || classMonth === filterMonth;
        const matchYear = filterYear === 'all' || classYear === filterYear;
        
        return matchMonth && matchYear;
      })
      .sort((a, b) => {
        const dateA = parseDateSafe(a.date).getTime();
        const dateB = parseDateSafe(b.date).getTime();
        return dateB - dateA;
      });
  }, [classes, filterMonth, filterYear]);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    setCurrentPage(1);
  }, [filterMonth, filterYear]);

  const totalPages = Math.max(1, Math.ceil(sortedClasses.length / itemsPerPage));
  const paginatedClasses = React.useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedClasses.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedClasses, currentPage, itemsPerPage]);

  const availableYears = Array.from(new Set(classes.map(c => {
    const d = parseDateSafe(c.date);
    return isNaN(d.getTime()) ? '' : d.getFullYear().toString();
  }).filter((y): y is string => Boolean(y)))).sort((a, b) => b.localeCompare(a));
  if (!availableYears.includes(new Date().getFullYear().toString())) {
    availableYears.push(new Date().getFullYear().toString());
    availableYears.sort((a, b) => b.localeCompare(a));
  }

  // Calculate Classes Bento Stats synced with Dashboard style
  const totalClassesRecorded = classes.length;
  const totalPaidClasses = classes.filter(c => c.isPaid).length;
  const totalUnpaidClasses = classes.filter(c => !c.isPaid).length;

  const totalCollectedRevenue = React.useMemo(() => {
    return classes.reduce((sum, cls) => {
      if (!cls.isPaid) return sum;
      if (cls.type === 'exam_solve') {
        return sum + (cls.examPrice || 0);
      } else {
        const student = students.find(s => s.id === cls.studentId);
        const fee = student ? (student.fee || 0) : 0;
        return sum + (cls.duration * fee);
      }
    }, 0);
  }, [classes, students]);

  const [localSubStyle, setLocalSubStyle] = useState<NationalDaySubStyle>('classic-red');
  const isNationalDayActive = themeSettings ? themeSettings.isNationalDayEnabled : true;
  const currentSubStyle = themeSettings ? themeSettings.subStyle : localSubStyle;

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

  return (
    <div className="space-y-8 pb-10 relative z-0 px-1 sm:px-2 pt-1">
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
          <h1 className={`text-3xl sm:text-4xl font-extrabold tracking-tight pb-1 ${isNationalDayActive ? 'text-[#ffff00] font-black drop-shadow-md' : 'animate-rainbow-text text-3d-premium'}`}>Classes Tracker</h1>
          <p className={`font-medium text-lg ${isNationalDayActive ? 'text-white/90 drop-shadow-sm' : 'text-slate-600'}`}>Manage schedule and payment status</p>
        </div>
        <Button
          onClick={() => { soundEffects.playOpen(); setIsFormOpen(true); }}
          className={`flex items-center gap-2 ${isNationalDayActive ? 'text-[#ffff00] bg-[#da251d] hover:bg-[#eb2d25] hover:border-[#ffff00] hover:shadow-[0_0_15px_rgba(255,255,0,0.6)] border-[#b01e18] border-b-[#8a1713] shadow-[#da251d]/20' : 'text-white bg-sky-500 hover:bg-sky-400 border-sky-600 border-b-sky-700 shadow-sky-500/15'} font-black h-12 px-6 rounded-2xl border-2 border-b-[6px] active:border-b-[2px] active:translate-y-[4px] transition-all duration-75 select-none shrink-0`}
        >
          <Plus className="w-5 h-5 shrink-0" />
          <span>Add Class Record</span>
        </Button>
      </motion.div>

      {/* 3D KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Card 1: Total Classes */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`group bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${isNationalDayActive ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]' : 'hover:border-sky-400 hover:border-b-sky-500 hover:shadow-[0_20px_40px_-10px_rgba(56,189,248,0.25)]'} transition-shadow transition-colors duration-300 rounded-[24px] p-6 flex flex-col justify-between min-h-[140px] overflow-hidden relative cursor-pointer`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNationalDayActive ? 'from-red-200/50 to-red-100/10' : 'from-sky-200/50 to-sky-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>
          
          <div className="flex items-center gap-3 relative z-10">
            <div className={`${isNationalDayActive ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30' : 'bg-gradient-to-br from-sky-400 to-sky-500 text-white border-sky-300/40 group-hover:shadow-sky-500/30'} p-3 rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300`}>
              <Calendar className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className={`text-xs font-black ${isNationalDayActive ? 'text-[#da251d] group-hover:text-[#b01e18]' : 'text-sky-600/90 group-hover:text-sky-700'} uppercase tracking-widest font-mono transition-colors`}>TOTAL SESSIONS</span>
              <span className="block text-[12px] font-bold text-slate-400 group-hover:text-slate-500 mt-0.5 transition-colors">Tổng số buổi dạy</span>
            </div>
          </div>
          <div className="mt-4 flex flex-col items-start gap-2 relative z-10">

            <span className={`text-xs ${isNationalDayActive ? 'text-[#da251d] bg-red-50 group-hover:bg-red-100/90 border-red-100' : 'text-sky-700 bg-sky-50 group-hover:bg-sky-100/90 border-sky-100'} font-extrabold group-hover:scale-105 px-2.5 py-1 rounded-xl border-2 transition-all duration-300`}>Ghi nhận</span>
            <div className="w-full flex justify-end">
<span className={`text-4xl font-black text-slate-800 ${isNationalDayActive ? 'group-hover:text-[#da251d]' : 'group-hover:text-sky-600'} tracking-tight transition-colors duration-300`}>
              <NumberTicker value={totalClassesRecorded} />
            </span>
</div>
</div>
        </motion.div>

        {/* Card 2: Paid Sessions */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`group bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${isNationalDayActive ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]' : 'hover:border-emerald-400 hover:border-b-emerald-500 hover:shadow-[0_20px_40px_-10px_rgba(52,211,153,0.25)]'} transition-shadow transition-colors duration-300 rounded-[24px] p-6 flex flex-col justify-between min-h-[140px] overflow-hidden relative cursor-pointer`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNationalDayActive ? 'from-yellow-200/50 to-yellow-100/10' : 'from-emerald-200/50 to-emerald-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>

          <div className="flex items-center gap-3 relative z-10">
            <div className={`${isNationalDayActive ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30' : 'bg-gradient-to-br from-emerald-400 to-emerald-500 text-white border-emerald-300/40 group-hover:shadow-emerald-500/30'} p-3 rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300`}>
              <CheckCircle2 className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className={`text-xs font-black ${isNationalDayActive ? 'text-[#e5a800] group-hover:text-[#d39e00]' : 'text-emerald-600/90 group-hover:text-emerald-700'} uppercase tracking-widest font-mono transition-colors`}>PAID SESSIONS</span>
              <span className="block text-[12px] font-bold text-slate-400 group-hover:text-slate-500 mt-0.5 transition-colors">Completed payment</span>
            </div>
          </div>
          <div className="mt-4 flex flex-col items-start gap-2 relative z-10">

            <span className={`text-xs ${isNationalDayActive ? 'text-[#d39e00] bg-yellow-50 group-hover:bg-yellow-100/90 border-yellow-100' : 'text-emerald-700 bg-emerald-50 group-hover:bg-emerald-100/90 border-emerald-100'} font-extrabold group-hover:scale-105 px-2.5 py-1 rounded-xl border-2 transition-all duration-300`}>Paid</span>
            <div className="w-full flex justify-end">
<span className={`text-4xl font-black text-slate-800 ${isNationalDayActive ? 'group-hover:text-[#e5a800]' : 'group-hover:text-emerald-600'} tracking-tight transition-colors duration-300`}>
              <NumberTicker value={totalPaidClasses} />
            </span>
</div>
</div>
        </motion.div>

        {/* Card 3: Unpaid Sessions */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`group bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${isNationalDayActive ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]' : 'hover:border-amber-400 hover:border-b-amber-500 hover:shadow-[0_20px_40px_-10px_rgba(251,191,36,0.25)]'} transition-shadow transition-colors duration-300 rounded-[24px] p-6 flex flex-col justify-between min-h-[140px] overflow-hidden relative cursor-pointer`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNationalDayActive ? 'from-red-200/50 to-red-100/10' : 'from-amber-200/50 to-amber-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>

          <div className="flex items-center gap-3 relative z-10">
            <div className={`${isNationalDayActive ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30' : 'bg-gradient-to-br from-amber-400 to-amber-500 text-white border-amber-300/40 group-hover:shadow-amber-500/30'} p-3 rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300`}>
              <AlertCircle className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className={`text-xs font-black ${isNationalDayActive ? 'text-[#da251d] group-hover:text-[#b01e18]' : 'text-amber-600/90 group-hover:text-amber-700'} uppercase tracking-widest font-mono transition-colors`}>UNPAID SESSIONS</span>
              <span className="block text-[12px] font-bold text-slate-400 group-hover:text-slate-500 mt-0.5 transition-colors">Pending collection</span>
            </div>
          </div>
          <div className="mt-4 flex flex-col items-start gap-2 relative z-10">

            <span className={`text-xs ${isNationalDayActive ? 'text-[#da251d] bg-red-50 group-hover:bg-red-100/90 border-red-100' : 'text-amber-700 bg-amber-50 group-hover:bg-amber-100/90 border-amber-100'} font-extrabold group-hover:scale-105 px-2.5 py-1 rounded-xl border-2 transition-all duration-300`}>Pending</span>
            <div className="w-full flex justify-end">
<span className={`text-4xl font-black text-slate-800 ${isNationalDayActive ? 'group-hover:text-[#da251d]' : 'group-hover:text-amber-600'} tracking-tight transition-colors duration-300`}>
              <NumberTicker value={totalUnpaidClasses} />
            </span>
</div>
</div>
        </motion.div>

        {/* Card 4: Total Revenue */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`group bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${isNationalDayActive ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]' : 'hover:border-indigo-400 hover:border-b-indigo-500 hover:shadow-[0_20px_40px_-10px_rgba(99,102,241,0.25)]'} transition-shadow transition-colors duration-300 rounded-[24px] p-6 flex flex-col justify-between min-h-[140px] overflow-hidden relative cursor-pointer`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNationalDayActive ? 'from-yellow-200/50 to-yellow-100/10' : 'from-indigo-200/50 to-indigo-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>

          <div className="flex items-center gap-3 relative z-10">
            <div className={`${isNationalDayActive ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30' : 'bg-gradient-to-br from-indigo-400 to-indigo-500 text-white border-indigo-300/40 group-hover:shadow-indigo-500/30'} p-3 rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300`}>
              <Banknote className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className={`text-xs font-black ${isNationalDayActive ? 'text-[#e5a800] group-hover:text-[#d39e00]' : 'text-indigo-600/90 group-hover:text-indigo-700'} uppercase tracking-widest font-mono transition-colors`}>COLLECTED FEES</span>
              <span className="block text-[12px] font-bold text-slate-400 group-hover:text-slate-500 mt-0.5 transition-colors">Actual revenue collected</span>
            </div>
          </div>
          <div className="mt-4 flex flex-col items-start gap-2 relative z-10">

            <span className={`text-xs ${isNationalDayActive ? 'text-[#d39e00] bg-yellow-50 group-hover:bg-yellow-100/90 border-yellow-100' : 'text-indigo-700 bg-indigo-50 group-hover:bg-indigo-100/90 border-indigo-100'} font-extrabold group-hover:scale-105 px-2.5 py-1 rounded-xl border-2 transition-all duration-300`}>Collected</span>
            <div className="w-full flex justify-end">
<span className={`text-4xl lg:text-4xl font-mono font-black text-slate-800 ${isNationalDayActive ? 'group-hover:text-[#e5a800]' : 'group-hover:text-indigo-600'} tracking-tight transition-colors duration-300`}>
              <NumberTicker value={totalCollectedRevenue} isCurrency />
            </span>
</div>
</div>
        </motion.div>
      </div>

      {createPortal(
        <AnimatePresence>
          {isFormOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
              onClick={closeForm}
            />
            
            {/* Modal Content */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }} 
              animate={{ opacity: 1, scale: 1, y: 0 }} 
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.5, bounce: 0.15 }}
              className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-2xl rounded-[32px] overflow-hidden p-6 sm:p-8 relative w-full max-w-4xl z-10 max-h-[85vh] overflow-y-auto flex flex-col"
            >
              <Button 
                variant="ghost"
                size="icon"
                type="button"
                onClick={closeForm}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 text-sky-400 hover:text-sky-600 hover:bg-slate-100 rounded-2xl w-10 h-10 transition-all duration-300 z-10 cursor-pointer border-none"
              >
                <X className="w-5 h-5" />
              </Button>
              
              <div className="mb-6 flex items-center gap-2 pr-10">
                <Sparkles className="w-5 h-5 text-sky-500 shrink-0" />
                <h2 className="text-xl font-extrabold text-sky-950 tracking-tight">
                  {editingId ? 'Edit Class Details' : 'Add New Class'}
                </h2>
              </div>
              
              <div className="flex-1">
              {formError && (
                <div className="mb-6 p-4 bg-rose-50/80  text-rose-700 text-sm rounded-2xl border border-rose-200/60 shadow-sm animate-pulse-once">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    <span className="font-semibold">{formError}</span>
                  </div>
                </div>
              )}
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="block text-sm font-bold text-sky-900/90 tracking-wide">Student / Client / Group <span className="text-rose-500">*</span></label>
                    {(() => {
                      const groupedStudentIds = new Set((groups || []).flatMap(g => g.studentIds || []));
                      const individualStudents = students.filter(s => s.status !== 'inactive' && !groupedStudentIds.has(s.id));

                      return (
                        <>
                          <Select
                            value={formData.studentId}
                            onChange={e => {
                              const selectedId = e.target.value;
                              if (selectedId.startsWith('group_')) {
                                const gId = selectedId.replace('group_', '');
                                const targetGroup = (groups || []).find(g => g.id === gId);
                                setFormData({
                                  ...formData,
                                  studentId: selectedId,
                                  topic: formData.topic || (targetGroup ? `Lớp ${targetGroup.name}` : ''),
                                  type: 'class'
                                });
                              } else {
                                const selectedStudent = students.find(s => s.id === selectedId);
                                const autoType = selectedStudent?.role === 'client' ? 'exam_solve' : formData.type || 'class';
                                setFormData({
                                  ...formData,
                                  studentId: selectedId,
                                  type: autoType
                                });
                              }
                            }}
                            className="rounded-[16px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11"
                          >
                            <option value="">-- Chọn Học viên hoặc Nhóm học --</option>
                            {groups && groups.length > 0 && (
                              <optgroup label="👥 LỚP HỌC NHÓM (Học phí = Tổng các bạn cộng lại)">
                                {groups.map(g => {
                                  const groupFee = (g.studentIds || []).reduce((sum, sId) => {
                                    const s = students.find(x => x.id === sId);
                                    return sum + (s?.fee || 0);
                                  }, 0);
                                  return (
                                    <option key={`group_${g.id}`} value={`group_${g.id}`}>
                                      👥 {g.name} ({g.studentIds.length} học viên - {formatVND(groupFee)}/buổi)
                                    </option>
                                  );
                                })}
                              </optgroup>
                            )}
                            <optgroup label="👤 HỌC VIÊN KÈM 1-1 (Chưa vào nhóm)">
                              {individualStudents.map(s => (
                                <option key={s.id} value={s.id}>
                                  {s.name} {s.role === 'client' ? '(Khách giải đề)' : `(${formatVND(s.fee)}/buổi)`}
                                </option>
                              ))}
                            </optgroup>
                          </Select>

                          {/* Group selected preview banner */}
                          {formData.studentId.startsWith('group_') && (() => {
                            const gId = formData.studentId.replace('group_', '');
                            const selectedGroup = (groups || []).find(g => g.id === gId);
                            if (!selectedGroup) return null;
                            const memberStudents = (selectedGroup.studentIds || []).map(id => students.find(s => s.id === id)).filter(Boolean) as Student[];
                            const totalGroupFee = memberStudents.reduce((sum, s) => sum + (s.fee || 0), 0);
                            return (
                              <div className="mt-2.5 p-3.5 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 rounded-2xl space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-black text-amber-800 flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                                    Lớp học nhóm: {selectedGroup.name}
                                  </span>
                                  <span className="text-xs font-black font-mono text-amber-700 bg-white px-2.5 py-1 rounded-xl border border-amber-200 shadow-xs">
                                    {formatVND(totalGroupFee)} / buổi
                                  </span>
                                </div>
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  {memberStudents.map(m => (
                                    <span key={m.id} className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-white/90 text-slate-700 border border-amber-100 shadow-2xs">
                                      {m.name}: <span className="font-mono text-emerald-600 font-extrabold">{formatVND(m.fee)}</span>
                                    </span>
                                  ))}
                                </div>
                                <p className="text-[10.5px] text-amber-900/80 font-medium">
                                  ✓ Khi lưu, buổi học sẽ tự động được ghi nhận và tính học phí độc lập cho từng bạn trong nhóm.
                                </p>
                              </div>
                            );
                          })()}
                        </>
                      );
                    })()}
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-sm font-bold text-sky-900/90 tracking-wide">Type <span className="text-rose-500">*</span></label>
                    <Select
                      value={formData.type || 'class'}
                      onChange={e => setFormData({...formData, type: e.target.value as 'class' | 'exam_solve'})}
                      className="rounded-[16px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11"
                    >
                      <option value="class">🎓 Class Session</option>
                      <option value="exam_solve">✍️ Exam Solving Service</option>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-sm font-bold text-sky-900/90 tracking-wide">Select Date <span className="text-rose-500">*</span></label>
                    <Input
                      type="date"
                      value={formData.date}
                      onChange={e => setFormData({...formData, date: e.target.value})}
                      className="rounded-[16px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-sm font-bold text-sky-900/90 tracking-wide">Time (Optional)</label>
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <div className="flex-1">
                          <select
                            value={timeHour}
                            onChange={e => handleHourChange(e.target.value)}
                            className="w-full rounded-[16px] bg-white/80 border border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11 px-3 text-sm font-semibold text-slate-700"
                          >
                            <option value="">Hour</option>
                            {hoursList.map(h => (
                              <option key={h} value={h}>{h} h</option>
                            ))}
                          </select>
                        </div>
                        <span className="text-sky-400 font-extrabold">:</span>
                        <div className="flex-1">
                          <select
                            value={timeMinute}
                            onChange={e => handleMinuteChange(e.target.value)}
                            className="w-full rounded-[16px] bg-white/80 border border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11 px-3 text-sm font-semibold text-slate-700"
                            disabled={!timeHour}
                          >
                            <option value="">Minute</option>
                            {minutesList.map(m => (
                              <option key={m} value={m}>{m} m</option>
                            ))}
                          </select>
                        </div>
                        {formData.time && (
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, time: '' })}
                            className="p-2.5 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-[14px] transition-all cursor-pointer border border-slate-100 shrink-0"
                            title="Clear time"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {quickTimes.map(qt => (
                          <button
                            key={qt}
                            type="button"
                            onClick={() => selectPresetTime(qt)}
                            className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                              formData.time === qt
                                ? 'bg-sky-600 text-white border-sky-600 shadow-sm shadow-sky-200'
                                : 'bg-white hover:bg-sky-50 text-sky-700 border-sky-100 hover:border-sky-200'
                            }`}
                          >
                            {qt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="block text-sm font-bold text-sky-900/90 tracking-wide">
                      {formData.type === 'exam_solve' ? 'Subject / Exam Title' : 'Class Topic'} <span className="text-rose-500">*</span>
                    </label>
                    <Input
                      type="text"
                      placeholder={formData.type === 'exam_solve' ? "E.g., Math Final Exam..." : "E.g., Present Perfect, Speaking..."}
                      value={formData.topic}
                      onChange={e => setFormData({...formData, topic: e.target.value})}
                      className="rounded-[16px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11"
                    />
                  </div>
                  {formData.type === 'exam_solve' ? (
                    <div className="space-y-1.5">
                      <label className="block text-sm font-bold text-sky-900/90 tracking-wide">Exam Solving Price (VND) <span className="text-rose-500">*</span></label>
                      <Input
                        type="text"
                        placeholder="150,000"
                        value={formData.examPrice || ''}
                        onChange={e => setFormData({...formData, examPrice: formatThousandSeparator(e.target.value)})}
                        className="rounded-[16px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11"
                      />
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <label className="block text-sm font-bold text-sky-900/90 tracking-wide">Duration (1 session = 1.5 Hours) <span className="text-rose-500">*</span></label>
                      <Input
                        type="number"
                        min="0.5"
                        step="0.5"
                        value={formData.duration}
                        onChange={e => setFormData({...formData, duration: e.target.value})}
                        className="rounded-[16px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11"
                      />
                    </div>
                  )}
                </div>
                  
                  {formData.type !== 'exam_solve' && (
                    <div className="sm:col-span-2 mt-4 pt-6 border-t border-sky-100/60">
                      <h4 className="text-sm font-extrabold text-sky-600/90 uppercase tracking-widest mb-4">Detailed Evaluation</h4>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="block text-sm font-bold text-sky-900/90 tracking-wide">Strengths</label>
                        <Textarea
                          rows={2}
                          placeholder="What the student did well..."
                          value={formData.strengths}
                          onChange={e => setFormData({...formData, strengths: e.target.value})}
                          className="rounded-[20px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] resize-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-sm font-bold text-sky-900/90 tracking-wide">Weaknesses</label>
                        <Textarea
                          rows={2}
                          placeholder="Areas of improvement..."
                          value={formData.weaknesses}
                          onChange={e => setFormData({...formData, weaknesses: e.target.value})}
                          className="rounded-[20px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] resize-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-sm font-bold text-sky-900/90 tracking-wide">Mistakes</label>
                        <Textarea
                          rows={2}
                          placeholder="Common mistakes..."
                          value={formData.mistakes}
                          onChange={e => setFormData({...formData, mistakes: e.target.value})}
                          className="rounded-[20px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] resize-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-sm font-bold text-sky-900/90 tracking-wide">Remedies</label>
                        <Textarea
                          rows={2}
                          placeholder="Solutions or exercises to fix mistakes..."
                          value={formData.remedies}
                          onChange={e => setFormData({...formData, remedies: e.target.value})}
                          className="rounded-[20px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] resize-none"
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="block text-sm font-bold text-sky-900/90 tracking-wide">Next Lesson Prep</label>
                        <Textarea
                          rows={2}
                          placeholder="To prepare for the next lesson..."
                          value={formData.nextLessonPrep}
                          onChange={e => setFormData({...formData, nextLessonPrep: e.target.value})}
                          className="rounded-[20px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] resize-none"
                        />
                      </div>
                    </div>
                  </div>
                  )}

                  {isClientForForm && (
                    <div className="sm:col-span-2 space-y-3 mt-4">
                      <label className="block text-sm font-bold text-sky-900/90 tracking-wide">
                        File Attachment / Delivery
                      </label>
                      <div className="flex flex-wrap gap-4">
                        <label className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl border transition-all cursor-pointer select-none ${
                          hasHomeworkFile 
                            ? 'bg-sky-50/50 border-sky-200 text-sky-900 shadow-sm' 
                            : 'bg-white border-slate-100 text-slate-500 hover:border-slate-200'
                        }`}>
                          <input
                            type="checkbox"
                            checked={hasHomeworkFile}
                            onChange={(e) => setHasHomeworkFile(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
                          />
                          <div className="text-left">
                            <p className="text-xs font-bold">Attach File (ZIP, PDF, DOC...)</p>
                            <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Supports zip archive format</p>
                          </div>
                        </label>
                      </div>
                    </div>
                  )}

                  {isClientForForm && hasHomeworkFile && (
                      <div className="p-4 bg-sky-50/50 rounded-2xl border border-sky-100">
                        {homeworkFile ? (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-sky-100 shadow-sm">
                              <div className="flex items-center gap-3 overflow-hidden">
                                <div className="w-10 h-10 rounded-lg bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                                  <FileText className="w-5 h-5" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-slate-700 truncate">{homeworkFile.name}</p>
                                  <p className="text-xs text-slate-500">{(homeworkFile.size / 1024 / 1024).toFixed(2)} MB</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={handleDownloadFile}
                                  className="p-2 text-sky-600 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
                                  title="Download this file"
                                  disabled={isDownloading}
                                >
                                  <Download className="w-4 h-4 animate-pulse-subtle" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setHomeworkFile(null);
                                    setFileError('');
                                  }}
                                  className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {uploadProgress !== null && (
                              <div className="space-y-1.5 p-2 bg-white rounded-xl border border-sky-100 shadow-sm">
                                <div className="flex justify-between items-center text-xs">
                                  <span className="font-semibold text-sky-700 flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-ping"></span>
                                    Uploading to system...
                                  </span>
                                  <span className="font-bold text-sky-600">{uploadProgress}%</span>
                                </div>
                                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                  <div 
                                    className="bg-gradient-to-r from-sky-400 to-indigo-500 h-full rounded-full transition-all duration-300 ease-out"
                                    style={{ width: `${uploadProgress}%` }}
                                  ></div>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div>
                            <input 
                              type="file" 
                              id="homework-file-upload" 
                              className="hidden" 
                              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.zip,.rar,.7z"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleFileChange(file);
                              }} 
                            />
                            <label 
                              htmlFor="homework-file-upload"
                              className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-sky-200 rounded-xl cursor-pointer bg-white hover:bg-sky-50/50 hover:border-sky-400 transition-all group"
                            >
                              <div className="w-10 h-10 rounded-full bg-sky-50 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                                <Upload className="w-5 h-5 text-sky-500" />
                              </div>
                              <p className="text-sm font-bold text-sky-900">Click to choose file</p>
                              <p className="text-xs font-semibold text-slate-400 mt-1">PDF, Word, Image, Zip Archive (Max 50MB)</p>
                            </label>
                          </div>
                        )}
                        {fileError && <p className="text-xs font-bold text-rose-500 mt-2">{fileError}</p>}
                      </div>
                    )}
                  
                  {false && (
                    <>
                      <div className="sm:col-span-2 space-y-3 mt-2">
                        <label className="block text-sm font-bold text-sky-900/90 tracking-wide">
                          Homework / Submission Method
                        </label>
                        <div className="flex flex-wrap gap-4">
                          <label className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl border transition-all cursor-pointer select-none ${
                            hasHomeworkQuiz 
                              ? 'bg-sky-50/50 border-sky-200 text-sky-900 shadow-sm' 
                              : 'bg-white border-slate-100 text-slate-500 hover:border-slate-200'
                          }`}>
                            <input
                              type="checkbox"
                              checked={hasHomeworkQuiz}
                              onChange={(e) => setHasHomeworkQuiz(e.target.checked)}
                              className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
                            />
                            <div className="text-left">
                              <p className="text-xs font-bold">Assign online homework</p>
                              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Create multiple choice, cloze & essay questions</p>
                            </div>
                          </label>
                        </div>
                      </div>

                      {hasHomeworkQuiz && (
                        <div className="sm:col-span-2 space-y-4 border border-sky-100/50 rounded-2xl p-4 bg-sky-50/10">
                          <div className="flex justify-between items-center bg-white/80 backdrop-blur-xl p-2.5 rounded-2xl border border-sky-100/50">
                            <label className="block text-sm font-bold text-sky-950 tracking-wide flex items-center gap-1.5">
                              <List className="w-4 h-4 text-sky-600 animate-pulse" />
                              Quiz Questions ({quizQuestions.length})
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                setQuizQuestions(prev => [
                                  ...prev,
                                  {
                                    id: crypto.randomUUID(),
                                    questionText: '',
                                    options: ['', '', '', ''],
                                    correctOptionIndex: 0
                                  }
                                ]);
                              }}
                              className="px-3 py-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-sm"
                            >
                              <Plus className="w-3.5 h-3.5" /> Add question
                            </button>
                          </div>

                          {quizQuestions.length === 0 ? (
                            <div className="border border-dashed border-sky-100 bg-white rounded-2xl p-8 text-center text-slate-400">
                              <HelpCircle className="w-8 h-8 text-sky-300 mx-auto mb-2" />
                              <p className="text-sm font-bold text-sky-900/80">No quiz questions created</p>
                              <p className="text-xs font-semibold text-slate-400 mt-1">Click "Add question" to set up questions.</p>
                            </div>
                          ) : (
                            <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
                              {quizQuestions.map((q, qIndex) => {
                                const currentType = q.type || 'multiple-choice';
                                return (
                                  <div key={q.id} className="bg-white/80 backdrop-blur-xl border border-slate-100 rounded-2xl p-4 relative space-y-3 shadow-sm hover:shadow-md transition-shadow">
                                    <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                                      <span className="text-xs font-black text-sky-700 uppercase tracking-wider">
                                        Câu hỏi {qIndex + 1} - {formatFileSize(calculateQuizSize([q]))}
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
                                      <label className="text-[11px] font-bold text-slate-400">Question Type</label>
                                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                        {[
                                          { id: 'multiple-choice', label: 'Multiple Choice' },
                                          { id: 'fill-blank', label: 'Fill in Blank' },
                                          { id: 'cloze', label: 'Cloze Test' },
                                          { id: 'audio', label: 'Audio/Speaking' },
                                          { id: 'essay', label: 'Essay' }
                                        ].map(type => {
                                          const isSelected = currentType === type.id;
                                          return (
                                            <button
                                              key={type.id}
                                              type="button"
                                              onClick={() => {
                                                setQuizQuestions(prev => prev.map((item, idx) => {
                                                  if (idx === qIndex) {
                                                    return {
                                                      ...item,
                                                      type: type.id as any,
                                                      options: type.id === 'multiple-choice' 
                                                        ? (item.options || ['', '', '', '']) 
                                                        : type.id === 'cloze' 
                                                          ? (item.options || []) 
                                                          : [],
                                                      correctOptionIndex: type.id === 'multiple-choice' ? (item.correctOptionIndex ?? 0) : undefined,
                                                      correctText: type.id === 'fill-blank' ? (item.correctText ?? '') : undefined,
                                                      clozeAnswers: type.id === 'cloze' ? (item.clozeAnswers || ['']) : undefined
                                                    };
                                                  }
                                                  return item;
                                                }));
                                              }}
                                              className={`py-1.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer text-center ${
                                                isSelected 
                                                  ? 'bg-sky-500 text-white border-sky-500 shadow-sm font-extrabold'
                                                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                                              }`}
                                            >
                                              {type.label}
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
                                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-400 transition-all bg-slate-50/30 resize-y whitespace-pre-wrap leading-relaxed"
                                        />
                                      ) : (
                                        <input
                                          type="text"
                                          placeholder="Ví dụ: Tính 2 + 2 = ?"
                                          value={q.questionText}
                                          onChange={(e) => {
                                            const text = e.target.value;
                                            setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, questionText: text } : item));
                                          }}
                                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-400 transition-all bg-slate-50/30"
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

                                          <div className="space-y-2">
                                            {(q.clozeAnswers || ['']).map((ans, ansIndex) => (
                                              <div key={ansIndex} className="flex items-center gap-2">
                                                <span className="text-xs font-black text-sky-700 bg-sky-50 border border-sky-100 rounded-lg w-20 h-9 flex items-center justify-center shrink-0">
                                                  Ô trống [{ansIndex + 1}]
                                                </span>
                                                <input
                                                  type="text"
                                                  value={ans}
                                                  onChange={(e) => {
                                                    const text = e.target.value;
                                                    setQuizQuestions(prev => prev.map((item, idx) => {
                                                      if (idx === qIndex) {
                                                        const newAns = [...(item.clozeAnswers || [''])];
                                                        newAns[ansIndex] = text;
                                                        return { ...item, clozeAnswers: newAns };
                                                      }
                                                      return item;
                                                    }));
                                                  }}
                                                  placeholder="Nhập từ hoặc cụm từ đúng..."
                                                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold focus:outline-none focus:border-sky-400 bg-white"
                                                />
                                                {(q.clozeAnswers || ['']).length > 1 && (
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      setQuizQuestions(prev => prev.map((item, idx) => {
                                                        if (idx === qIndex) {
                                                          const newAns = [...(item.clozeAnswers || [''])];
                                                          newAns.splice(ansIndex, 1);
                                                          return { ...item, clozeAnswers: newAns };
                                                        }
                                                        return item;
                                                      }));
                                                    }}
                                                    className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                                                  >
                                                    <X className="w-4 h-4" />
                                                  </button>
                                                )}
                                              </div>
                                            ))}
                                          </div>
                                        </div>

                                        <div className="space-y-1.5 border-t border-slate-100 pt-3">
                                          <div className="flex items-center justify-between">
                                            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Word Bank Options</label>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const correctWords = q.clozeAnswers || [];
                                                setQuizQuestions(prev => prev.map((item, idx) => {
                                                  if (idx === qIndex) {
                                                    const existing = item.options || [];
                                                    const merged = Array.from(new Set([...existing, ...correctWords])).filter(w => w.trim() !== '');
                                                    return { ...item, options: merged };
                                                  }
                                                  return item;
                                                }));
                                              }}
                                              className="px-2.5 py-1 text-[10px] font-black text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg border border-sky-100 transition-colors cursor-pointer"
                                            >
                                              Sync from correct answers
                                            </button>
                                          </div>
                                          <p className="text-[10px] text-slate-400 font-medium">
                                            Enter words to display in word bank, separated by commas.
                                          </p>
                                          <textarea
                                            value={(q.options || []).join(', ')}
                                            onChange={(e) => {
                                              const words = e.target.value.split(',').map(w => w.trim()).filter(w => w !== '');
                                              setQuizQuestions(prev => prev.map((item, idx) => {
                                                if (idx === qIndex) {
                                                  return { ...item, options: words };
                                                }
                                                return item;
                                              }));
                                            }}
                                            placeholder="Example: capital, beautiful, large, small, river"
                                            rows={2}
                                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold focus:outline-none focus:border-sky-400 bg-white resize-y"
                                          />
                                        </div>
                                      </div>
                                    )}

                                    {currentType === 'essay' && (
                                      <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl text-center">
                                        <p className="text-xs font-bold text-slate-600">Essay / Short Answer Question</p>
                                        <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                                          Students will write their answer directly in the text input. Teachers can review and grade/comment later.
                                        </p>
                                      </div>
                                    )}

                                    {currentType === 'audio' && (
                                      <div className="bg-purple-50 border border-purple-100 p-3 rounded-xl text-center">
                                        <p className="text-xs font-bold text-purple-700">Voice Recording Question (Speaking/Listening)</p>
                                        <p className="text-[10px] text-purple-500 font-semibold mt-0.5">
                                          Students will record their voice audio to complete the exercise. Teachers can listen back, comment, and grade.
                                        </p>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                <div className="flex justify-end pt-6 gap-3 border-t border-sky-100/60">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={closeForm}
                    className="rounded-[16px] border-sky-200 hover:bg-sky-50 font-semibold px-6"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={students.length === 0 || isSubmitting}
                    className="rounded-[16px] bg-gradient-to-r from-sky-400 to-sky-500 hover:from-sky-500 hover:to-sky-600 text-white shadow-[0_4px_16px_rgba(56,189,248,0.3)] hover:shadow-[0_8px_24px_rgba(56,189,248,0.4)] font-semibold px-8"
                  >
                    {isSubmitting && (
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                    )}
                    {editingId ? 'Save Changes' : 'Save'}
                  </Button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
      </AnimatePresence>,
      document.body
    )}

      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.2 }}
        className="bg-white border-2 border-slate-200 border-b-[10px] border-b-slate-300/90 shadow-[0_8px_24px_rgba(0,0,0,0.02)] rounded-[32px] overflow-hidden relative"
      >
        <div className="bg-noise rounded-[32px]"></div>
        <div className="flex flex-col relative z-10">
          <div className="px-8 py-6 border-b border-sky-100/60 bg-white/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h3 className="text-xl font-extrabold text-sky-950 tracking-tight">Recent Classes</h3>
            <div className="flex items-center gap-3 bg-white/80 backdrop-blur-xl  rounded-[20px] p-1.5 border border-white shadow-[0_4px_16px_rgba(14,165,233,0.03)] focus-within:ring-2 focus-within:ring-sky-200 focus-within:shadow-[0_8px_24px_rgba(14,165,233,0.08)] transition-all duration-300">
              <div className="flex items-center pl-3">
                <Calendar className="w-4 h-4 text-sky-500" />
              </div>
              <Select
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="w-[130px] border-none bg-transparent hover:bg-sky-50/50 focus:ring-0 cursor-pointer !h-9 text-sm font-semibold text-sky-950 transition-colors"
                style={{ WebkitAppearance: 'none' }}
              >
                <option value="all">All Months</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                  <option key={month} value={month.toString()}>Month {month}</option>
                ))}
              </Select>
              <div className="w-px h-5 bg-sky-200/50 mx-1"></div>
              <Select
                value={filterYear}
                onChange={(e) => setFilterYear(e.target.value)}
                className="w-[110px] border-none bg-transparent hover:bg-sky-50/50 focus:ring-0 cursor-pointer !h-9 text-sm font-semibold text-sky-950 transition-colors"
                style={{ WebkitAppearance: 'none' }}
              >
                <option value="all">All Years</option>
                {availableYears.map((year: string) => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </Select>
            </div>
          </div>
          {/* Restructured List Layout (Unified Desktop & Mobile, Apple Web Minimalist) */}
          <div className="px-4 sm:px-6 md:px-8 py-4 bg-white flex flex-col gap-2">
            {paginatedClasses.length === 0 ? (
              <div className="py-16 text-center text-sm font-semibold text-slate-500 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200" >
                No classes recorded yet for the selected period.
              </div>
            ) : (
              paginatedClasses.map((cls) => (
                <motion.div
                  key={cls.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
                  transition={{ duration: 0.35, ease: [0.25, 1, 0.5, 1] }}
                  className="group flex flex-col md:flex-row md:items-center justify-between gap-4 py-5 md:py-6 my-2 bg-white border border-transparent rounded-[24px] hover:border-sky-400 hover:border-b-[4px] hover:border-b-sky-500 hover:shadow-[0_20px_40px_-10px_rgba(56,189,248,0.25)] px-4 sm:px-6 md:px-8 transition-all duration-300 cursor-pointer"
                >
                  {/* Left part: Date, Time & Student Info */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 md:gap-5 flex-1 min-w-0 w-full">
                    {/* Date and Time column */}
                    <div className="flex sm:flex-col items-baseline sm:items-start gap-2 sm:gap-0.5 shrink-0 min-w-[125px]">
                      <span className="text-[15px] font-bold text-slate-900 tracking-tight">
                        {!isNaN(parseDateSafe(cls.date).getTime()) 
                          ? parseDateSafe(cls.date).toLocaleDateString('vi-VN') 
                          : 'Invalid date'}
                      </span>
                      {cls.time && (
                        <span className="text-sky-600 text-[11px] font-semibold bg-sky-50/60 border border-sky-100/50 px-2.5 py-0.5 rounded-full whitespace-nowrap">
                          {calculateTimeRange(cls.time, cls.duration)}
                        </span>
                      )}
                    </div>

                    {/* Student Pill */}
                    <div className="shrink-0 flex items-center gap-1.5">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border border-white/50 shadow-sm ${getStudentColor(cls.studentId)}`}>
                        {getStudentName(cls.studentId, cls)}
                      </span>
                      {cls.groupName && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-800 border border-amber-200">
                          <Users className="w-3 h-3 text-amber-600" />
                          Nhóm
                        </span>
                      )}
                    </div>

                    {/* Topic Name & Attachments */}
                    <div className="flex-1 min-w-0 w-full">
                      <div className="flex flex-col gap-1 w-full">
                        <p className="text-[14px] font-semibold text-slate-800 leading-snug">
                          {cls.type === 'exam_solve' && (
                            <span className="inline-block mr-1.5 px-1.5 py-0.5 bg-violet-100 text-violet-700 text-[9px] rounded font-black uppercase tracking-wider">
                              Exam Solve
                            </span>
                          )}
                          {cls.topic}
                        </p>
                        
                        {/* Homework & Attachments indicators */}
                        <div className="flex flex-wrap gap-1.5 mt-0.5">
                          {cls.homeworkQuiz && cls.homeworkQuiz.length > 0 && (
                            <span className="inline-flex items-center text-[10px] px-2 py-0.5 font-bold rounded-md bg-purple-50 text-purple-700 border border-purple-100/60">
                              📝 Quiz ({cls.homeworkQuiz.length} Qs) - {formatFileSize(calculateQuizSize(cls.homeworkQuiz))}
                            </span>
                          )}
                          {cls.homeworkFile && (
                            <span className="inline-flex items-center text-[10px] px-2 py-0.5 font-bold rounded-md bg-blue-50 text-blue-700 border border-blue-100/60">
                              📎 {getStudentRole(cls.studentId) === 'client' ? 'Attachment' : 'Homework file'} ({formatFileSize(cls.homeworkFile.size, cls.homeworkFile.data)})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right part: Duration, Price, Status & Large Touch Actions */}
                  <div className="flex items-center justify-between md:justify-end gap-6 border-t md:border-t-0 border-slate-100 pt-3 md:pt-0 shrink-0">
                    {/* Duration / Price block */}
                    <div className="text-left md:text-right min-w-[110px]">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block md:mb-0.5">
                        Duration / Price
                      </span>
                      <span className="text-[14px] font-bold text-slate-900">
                        {cls.type === 'exam_solve' ? (
                          <span className="text-violet-600 font-bold">
                            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(cls.examPrice || 0)}
                          </span>
                        ) : (
                          <>{cls.duration} <span className="text-slate-500 font-medium text-xs">sessions</span></>
                        )}
                      </span>
                    </div>

                    {/* Status block */}
                    <div className="min-w-[80px]">
                      {cls.isPaid ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                          Paid
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700">
                          <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                          Unpaid
                        </span>
                      )}
                    </div>

                    {/* Touch Optimized Actions (min-width: 44px hit container) */}
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => editClass(cls)} 
                        className="h-11 w-11 text-slate-500 hover:text-slate-800 hover:bg-slate-100 bg-white border border-slate-200/60 shadow-xs rounded-xl flex items-center justify-center cursor-pointer transition-colors active:scale-95"
                        title="Edit"
                      >
                        <Edit2 className="w-4.5 h-4.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(cls.id)} 
                        className="h-11 w-11 text-rose-500 hover:text-rose-600 hover:bg-rose-50 bg-white border border-slate-200/60 shadow-xs rounded-xl flex items-center justify-center cursor-pointer transition-colors active:scale-95"
                        title="Delete"
                      >
                        <Trash2 className="w-4.5 h-4.5" />
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
          
          {totalPages > 1 && (
            <div className="px-8 py-4 border-t border-sky-50 flex items-center justify-between bg-white/80 backdrop-blur-xl  rounded-b-3xl">
              <span className="text-sm font-medium text-sky-900/60">
                Showing {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, sortedClasses.length)} of {sortedClasses.length}
              </span>
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="rounded-xl border-sky-100 text-sky-700 hover:bg-sky-50"
                  size="sm"
                >
                  Previous
                </Button>
                <div className="flex bg-white shadow-sm border border-sky-100 rounded-xl overflow-hidden font-medium text-sm">
                   {Array.from({length: totalPages}, (_, i) => i + 1).map(page => (
                     <button
                       key={page}
                       onClick={() => setCurrentPage(page)}
                       className={`px-3 py-1.5 transition-colors ${currentPage === page ? 'bg-sky-500 text-white font-bold' : 'text-sky-700 hover:bg-sky-50'}`}
                     >
                       {page}
                     </button>
                   ))}
                </div>
                <Button 
                  variant="outline" 
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="rounded-xl border-sky-100 text-sky-700 hover:bg-sky-50"
                  size="sm"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!confirmDeleteId}
        onClose={() => setConfirmDeleteId(null)}
        maxWidth="sm"
        title="Confirm Deletion"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmDeleteId(null)} className="flex-1 font-semibold rounded-[16px]">
              Cancel
            </Button>
            <Button 
              variant="danger" 
              onClick={confirmDelete}
              disabled={isDeleting}
              className="flex-1 font-semibold rounded-[16px]"
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col items-center pt-2 pb-6">
          <div className="flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-rose-50 to-red-50 border border-white shadow-[0_4px_16px_rgba(244,63,94,0.1)] ring-1 ring-rose-100 mb-6 relative">
            <div className="absolute inset-0 bg-rose-400/20 rounded-full animate-ping opacity-50"></div>
            <AlertTriangle className="w-8 h-8 text-rose-500 relative z-10" />
          </div>
          <p className="text-sky-800/90 text-center text-[15px] leading-relaxed max-w-[260px]">
            Are you sure you want to delete this class? This action <span className="font-bold text-rose-600">cannot be undone</span>.
          </p>
        </div>
      </Modal>

      {/* Archive Modal */}
      {createPortal(
        <AnimatePresence>
          {isArchiveModalOpen && onCloseArchiveModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => { if(onCloseArchiveModal) onCloseArchiveModal(); setIsArchiveLoaded(false); }} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white rounded-3xl shadow-2xl p-6 w-full max-w-4xl border border-slate-100 flex flex-col max-h-[85vh]">
              <div className="flex justify-between items-center mb-5 shrink-0">
                <h3 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
                  <Archive className="w-6 h-6 text-indigo-500" />
                  Lưu trữ các lớp cũ (Archive)
                </h3>
                <button onClick={() => { onCloseArchiveModal(); setIsArchiveLoaded(false); }} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors cursor-pointer border-none bg-transparent">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto bg-slate-50/50 rounded-xl p-4 border border-slate-100">
                {!isArchiveLoaded ? (
                  <div className="flex flex-col items-center justify-center h-full py-12">
                    <Archive className="w-16 h-16 text-slate-300 mb-4" />
                    <p className="text-slate-500 mb-6 font-medium text-center max-w-sm">
                      Bạn đang có <strong className="text-indigo-600">{archivedClasses.length}</strong> lớp & dịch vụ đã được đưa vào lưu trữ (hơn 3 tháng).<br/><br/>
                      Lưu trữ giúp giảm thiểu độ lag. Các số liệu tổng vẫn được tính đầy đủ.
                    </p>
                    <button 
                      onClick={() => setIsArchiveLoaded(true)}
                      className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 transition-all active:scale-95 cursor-pointer border-none"
                    >
                      Tải danh sách lưu trữ
                    </button>
                  </div>
                ) : (
                <div className="space-y-3">
                  {archivedClasses.length === 0 ? (
                    <div className="text-center py-10 text-slate-500">Không có lớp nào trong lưu trữ.</div>
                  ) : (
                    archivedClasses.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(cls => {
                      const student = students.find(s => s.id === cls.studentId);
                      return (
                        <div key={cls.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center gap-4 hover:shadow-md transition-shadow">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-bold text-slate-800">{student?.name || 'Unknown'}</span>
                              <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${cls.type === 'exam_solve' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                {cls.type === 'exam_solve' ? 'Giải đề' : 'Buổi học'}
                              </span>
                              <span className="text-xs text-slate-500 flex items-center gap-1">
                                <Calendar className="w-3 h-3"/> {cls.date}
                              </span>
                            </div>
                            <p className="text-sm text-slate-600 font-medium">{cls.topic}</p>
                          </div>
                          <div className="flex items-center gap-4 shrink-0">
                            <div className="text-right">
                              <p className="text-sm font-bold text-slate-700">
                                {cls.type === 'exam_solve' ? formatVND((cls.examPrice || 0) * cls.duration) : (student ? formatVND(student.fee) : '0')}
                              </p>
                              <p className={`text-xs font-bold ${cls.isPaid ? 'text-emerald-600' : 'text-rose-500'}`}>
                                {cls.isPaid ? 'Đã thanh toán' : 'Chưa thanh toán'}
                              </p>
                            </div>
                            <button 
                              onClick={() => {
                                onCloseArchiveModal();
                                setIsArchiveLoaded(false);
                                setEditingId(cls.id); setIsFormOpen(true);
                              }}
                              className="p-2 bg-sky-50 text-sky-600 hover:bg-sky-100 rounded-lg transition-colors"
                              title="Chỉnh sửa"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => {
                                onCloseArchiveModal();
                                setIsArchiveLoaded(false);
                                setConfirmDeleteId(cls.id);
                              }}
                              className="p-2 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg transition-colors"
                              title="Xoá"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body
    )}

    </div>
  );
}
export default React.memo(ClassTracker);
