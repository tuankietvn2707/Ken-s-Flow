import React, { useState, useEffect, useRef } from 'react';
import { Student, StudentGroup, ClassSession, parseDateSafe, QuizQuestion, formatVND, compareClassesDescending } from '../types';
import { Plus, X, Edit2, Trash2, AlertTriangle, Calendar, CheckCircle2, AlertCircle, Upload, FileText, Paperclip, HelpCircle, Check, List, Sparkles, Download, Banknote, Archive, Users, Layers, Search, Clock, ChevronDown, ChevronUp, Sun, Moon, Sunset, RotateCcw, User, ArrowRight, CheckCheck } from 'lucide-react';
import { db, auth } from '../firebase';
import { collection, getDocs } from 'firebase/firestore';
import { toast } from 'sonner';
import { triggerSuccessToast } from './ui/WaterDropletToast';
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
  allClasses?: ClassSession[];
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

const ClassTracker: React.FC<ClassTrackerProps> = ({ students, groups = [], classes, allClasses, archivedClasses = [], isArchiveModalOpen, onCloseArchiveModal, addClass, updateClass, deleteClass, themeSettings, setThemeSettings, onOpenThemeSettings }: ClassTrackerProps) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterMonth, setFilterMonth] = useState<string>('all');
  const [filterYear, setFilterYear] = useState<string>(new Date().getFullYear().toString());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [formError, setFormError] = useState('');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isArchiveLoaded, setIsArchiveLoaded] = useState(false);
  
  // Apple-friendly search & filter states for classes list
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unpaid' | 'paid' | 'group' | 'exam'>('all');
  
  // Apple-friendly student picker combobox state
  const [isStudentPickerOpen, setIsStudentPickerOpen] = useState(false);
  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [studentCategoryFilter, setStudentCategoryFilter] = useState<'all' | 'group' | 'individual' | 'client'>('all');
  const studentPickerRef = useRef<HTMLDivElement>(null);

  // Close student picker on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (studentPickerRef.current && !studentPickerRef.current.contains(e.target as Node)) {
        setIsStudentPickerOpen(false);
      }
    };
    if (isStudentPickerOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isStudentPickerOpen]);
  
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

  // Apple-friendly time picker helpers & presets
  const [timeHour, timeMinute] = formData.time ? formData.time.split(':') : ['', ''];
  const [isTimePickerExpanded, setIsTimePickerExpanded] = useState(false);
  const hoursList = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
  const commonHours = ["07", "08", "09", "10", "11", "13", "14", "15", "16", "17", "18", "19", "20", "21"];
  const minutesList = Array.from({ length: 12 }, (_, i) => (i * 5).toString().padStart(2, '0'));
  const commonMinutes = ["00", "15", "30", "45"];

  // Ca học presets organized by time of day
  const morningPresets = ["07:30", "08:00", "09:30", "10:00"];
  const afternoonPresets = ["13:30", "14:00", "15:30", "16:30"];
  const eveningPresets = ["18:00", "19:30", "20:00", "20:30"];

  const handleHourChange = (h: string) => {
    const currentMin = timeMinute || '00';
    setFormData({ ...formData, time: h ? `${h}:${currentMin}` : '' });
  };

  const handleMinuteChange = (m: string) => {
    const currentHour = timeHour || '08';
    setFormData({ ...formData, time: `${currentHour}:${m}` });
  };

  const adjustHour = (delta: number) => {
    const curH = timeHour ? parseInt(timeHour, 10) : 8;
    const newH = (curH + delta + 24) % 24;
    const curM = timeMinute || '00';
    setFormData({ ...formData, time: `${newH.toString().padStart(2, '0')}:${curM}` });
  };

  const adjustMinute = (delta: number) => {
    const curH = timeHour || '08';
    const curM = timeMinute ? parseInt(timeMinute, 10) : 0;
    const newM = (curM + delta + 60) % 60;
    setFormData({ ...formData, time: `${curH}:${newM.toString().padStart(2, '0')}` });
  };

  const selectPresetTime = (t: string) => {
    setFormData({ ...formData, time: t });
    soundEffects.playClick();
  };

  const setQuickDate = (type: 'today' | 'yesterday' | 'tomorrow') => {
    const d = new Date();
    if (type === 'yesterday') d.setDate(d.getDate() - 1);
    if (type === 'tomorrow') d.setDate(d.getDate() + 1);
    setFormData({ ...formData, date: d.toISOString().split('T')[0] });
    soundEffects.playClick();
  };

  const formatVietnameseDate = (dateStr: string) => {
    const d = parseDateSafe(dateStr);
    if (isNaN(d.getTime())) return { dayOfWeek: '---', dateDisplay: dateStr };
    const shortDays = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
    const dayOfWeek = shortDays[d.getDay()];
    const dateDisplay = `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
    return { dayOfWeek, dateDisplay };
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
        const existingCls = classes.find(c => c.id === editingId);
        if (!existingCls) {
          setIsSubmitting(false);
          return;
        }

        if (existingCls.groupSessionId) {
          // Buổi học theo nhóm: Cập nhật thông tin chung cho tất cả thành viên trong buổi nhóm đó
          // TUYỆT ĐỐI GIỮ NGUYÊN studentId riêng của từng học viên, không được gán đè học viên đầu tiên
          const linked = classes.filter(c => c.groupSessionId === existingCls.groupSessionId);
          for (let i = 0; i < linked.length; i++) {
            const item = linked[i];
            const payload: any = {
              ...item,
              studentId: item.studentId, // Giữ nguyên học viên này
              groupId: targetGroup ? targetGroup.id : item.groupId,
              groupName: targetGroup ? targetGroup.name : item.groupName,
              type: 'class',
              date: formData.date,
              time: formData.time,
              topic: formData.topic,
              duration: Number(formData.duration),
              strengths: formData.strengths,
              weaknesses: formData.weaknesses,
              mistakes: formData.mistakes,
              remedies: formData.remedies,
              nextLessonPrep: formData.nextLessonPrep,
              homeworkFile: hasHomeworkFile ? (homeworkFile || null) : null,
              homeworkQuiz: hasHomeworkQuiz && quizQuestions.length > 0 ? quizQuestions : null,
            };
            await updateClass(payload, i === 0 ? (progress) => setUploadProgress(progress) : undefined);
          }
          closeForm();
          triggerSuccessToast('Đã lưu thay đổi cho cả nhóm thành công!', {
            subText: `${formData.topic || 'Buổi học'} • ${existingCls.groupName || 'Nhóm'} (${linked.length} học viên)`
          });
        } else {
          // Buổi học đơn lẻ: Giữ nguyên studentId của buổi học trừ khi chuyển đổi có chủ đích
          const finalStudentId = isGroup
            ? (targetGroup?.studentIds?.includes(existingCls.studentId) ? existingCls.studentId : (targetGroup?.studentIds?.[0] || existingCls.studentId))
            : formData.studentId;

          const payload: any = {
            ...existingCls,
            studentId: finalStudentId,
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
          closeForm();
          triggerSuccessToast('Đã lưu thay đổi thành công!', {
            subText: formData.topic || 'Buổi học'
          });
        }
      } else {
        if (isGroup && targetGroup) {
          // LỌC TRÙNG LẶP HỌC VIÊN TRONG NHÓM: Đảm bảo 100% không có học viên nào bị ghi nhận 2 lần
          const uniqueMemberIds = Array.from(new Set((targetGroup.studentIds || []).filter(Boolean)));
          if (uniqueMemberIds.length === 0) {
            setFormError('Nhóm học này chưa có học viên nào. Vui lòng thêm học viên vào nhóm trước.');
            setIsSubmitting(false);
            return;
          }
          const groupSessionId = `gs_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
          const nowIso = new Date().toISOString();
          for (let i = 0; i < uniqueMemberIds.length; i++) {
            const mId = uniqueMemberIds[i];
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
              createdAt: nowIso,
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
          closeForm();
          triggerSuccessToast('Đã ghi nhận buổi học thành công!', {
            subText: `Nhóm ${targetGroup.name} (${uniqueMemberIds.length} học viên)`
          });
        } else {
          const nowIso = new Date().toISOString();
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
            createdAt: nowIso,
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
          closeForm();
          triggerSuccessToast('Đã ghi nhận buổi học thành công!', {
            subText: `${formData.topic || 'Buổi học'} • ${getStudentName(formData.studentId)}`
          });
        }
      }
      soundEffects.playSuccess();
    } catch (error) {
      console.error("Error saving class:", error);
      toast.error("Đã xảy ra lỗi khi lưu buổi học. Vui lòng kiểm tra mạng và thử lại.");
    } finally {
      setIsSubmitting(false);
      setUploadProgress(null);
    }
  };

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
    setTimeout(() => {
      setEditingId(null);
      setFormError('');
      setIsStudentPickerOpen(false);
      setStudentSearchQuery('');
      setStudentCategoryFilter('all');
      setIsTimePickerExpanded(false);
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
    }, 250);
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

  // Apple-friendly filter counts for tabs
  const filterCounts = React.useMemo(() => {
    const periodClasses = classes.filter(cls => {
      if (cls.isSupplementary) return false;
      const classDate = parseDateSafe(cls.date);
      if (isNaN(classDate.getTime())) return false;
      const classMonth = (classDate.getMonth() + 1).toString();
      const classYear = classDate.getFullYear().toString();
      return (filterMonth === 'all' || classMonth === filterMonth) && (filterYear === 'all' || classYear === filterYear);
    });

    return {
      all: periodClasses.length,
      unpaid: periodClasses.filter(c => !c.isPaid).length,
      paid: periodClasses.filter(c => c.isPaid).length,
      group: periodClasses.filter(c => c.groupId || c.groupName).length,
      exam: periodClasses.filter(c => c.type === 'exam_solve').length,
    };
  }, [classes, filterMonth, filterYear]);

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
        if (!matchMonth || !matchYear) return false;

        // Status tab filter
        if (statusFilter === 'unpaid' && cls.isPaid) return false;
        if (statusFilter === 'paid' && !cls.isPaid) return false;
        if (statusFilter === 'group' && !cls.groupId && !cls.groupName) return false;
        if (statusFilter === 'exam' && cls.type !== 'exam_solve') return false;

        // Instant search query filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const student = students.find(s => s.id === cls.studentId);
          const studentName = (student?.name || '').toLowerCase();
          const topic = (cls.topic || '').toLowerCase();
          const groupName = (cls.groupName || '').toLowerCase();
          const matches = studentName.includes(q) || topic.includes(q) || groupName.includes(q);
          if (!matches) return false;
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

  // Calculate Classes Bento Stats synced with FinancialTracking & Dashboard (ISS-04)
  const kpiSourceClasses = React.useMemo(() => {
    const combined = allClasses && allClasses.length > 0 ? allClasses : [...classes, ...archivedClasses];
    return combined.filter(c => !c.isSupplementary);
  }, [allClasses, classes, archivedClasses]);

  const totalClassesRecorded = kpiSourceClasses.length;
  const totalPaidClasses = kpiSourceClasses.filter(c => c.isPaid).length;
  const totalUnpaidClasses = kpiSourceClasses.filter(c => !c.isPaid).length;

  const totalCollectedRevenue = React.useMemo(() => {
    return kpiSourceClasses.reduce((sum, cls) => {
      if (!cls.isPaid || cls.isSupplementary) return sum;
      if (cls.type === 'exam_solve') {
        return sum + (cls.examPrice || 0);
      } else {
        const student = students.find(s => s.id === cls.studentId);
        const fee = student ? (student.fee || 0) : 0;
        const duration = cls.duration !== undefined ? Number(cls.duration) : 1;
        return sum + (duration * fee);
      }
    }, 0);
  }, [kpiSourceClasses, students]);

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
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        {/* Card 1: Total Classes */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`group bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${isNationalDayActive ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]' : 'hover:border-sky-400 hover:border-b-sky-500 hover:shadow-[0_20px_40px_-10px_rgba(56,189,248,0.25)]'} transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[115px] sm:min-h-[140px] overflow-hidden relative cursor-pointer`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNationalDayActive ? 'from-red-200/50 to-red-100/10' : 'from-sky-200/50 to-sky-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>
          
          <div className="flex items-center gap-2 sm:gap-3 relative z-10">
            <div className={`${isNationalDayActive ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30' : 'bg-gradient-to-br from-sky-400 to-sky-500 text-white border-sky-300/40 group-hover:shadow-sky-500/30'} p-2 sm:p-3 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}>
              <Calendar className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <span className={`text-[10px] sm:text-xs font-black ${isNationalDayActive ? 'text-[#da251d] group-hover:text-[#b01e18]' : 'text-sky-600/90 group-hover:text-sky-700'} uppercase tracking-wider sm:tracking-widest font-mono transition-colors block truncate`}>TOTAL SESSIONS</span>
              <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 group-hover:text-slate-500 mt-0.5 transition-colors truncate">Tổng số buổi dạy</span>
            </div>
          </div>
          <div className="mt-2.5 sm:mt-4 flex flex-col items-start gap-1.5 sm:gap-2 relative z-10">

            <span className={`text-[10px] sm:text-xs ${isNationalDayActive ? 'text-[#da251d] bg-red-50 group-hover:bg-red-100/90 border-red-100' : 'text-sky-700 bg-sky-50 group-hover:bg-sky-100/90 border-sky-100'} font-extrabold group-hover:scale-105 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2 transition-all duration-300`}>Ghi nhận</span>
            <div className="w-full flex justify-end">
<span className={`text-2xl sm:text-4xl font-black text-slate-800 ${isNationalDayActive ? 'group-hover:text-[#da251d]' : 'group-hover:text-sky-600'} tracking-tight transition-colors duration-300`}>
              <NumberTicker value={totalClassesRecorded} />
            </span>
</div>
</div>
        </motion.div>

        {/* Card 2: Paid Sessions */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`group bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${isNationalDayActive ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]' : 'hover:border-emerald-400 hover:border-b-emerald-500 hover:shadow-[0_20px_40px_-10px_rgba(52,211,153,0.25)]'} transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[115px] sm:min-h-[140px] overflow-hidden relative cursor-pointer`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNationalDayActive ? 'from-yellow-200/50 to-yellow-100/10' : 'from-emerald-200/50 to-emerald-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>

          <div className="flex items-center gap-2 sm:gap-3 relative z-10">
            <div className={`${isNationalDayActive ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30' : 'bg-gradient-to-br from-emerald-400 to-emerald-500 text-white border-emerald-300/40 group-hover:shadow-emerald-500/30'} p-2 sm:p-3 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}>
              <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <span className={`text-[10px] sm:text-xs font-black ${isNationalDayActive ? 'text-[#e5a800] group-hover:text-[#d39e00]' : 'text-emerald-600/90 group-hover:text-emerald-700'} uppercase tracking-wider sm:tracking-widest font-mono transition-colors block truncate`}>PAID SESSIONS</span>
              <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 group-hover:text-slate-500 mt-0.5 transition-colors truncate">Completed payment</span>
            </div>
          </div>
          <div className="mt-2.5 sm:mt-4 flex flex-col items-start gap-1.5 sm:gap-2 relative z-10">

            <span className={`text-[10px] sm:text-xs ${isNationalDayActive ? 'text-[#d39e00] bg-yellow-50 group-hover:bg-yellow-100/90 border-yellow-100' : 'text-emerald-700 bg-emerald-50 group-hover:bg-emerald-100/90 border-emerald-100'} font-extrabold group-hover:scale-105 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2 transition-all duration-300`}>Paid</span>
            <div className="w-full flex justify-end">
<span className={`text-2xl sm:text-4xl font-black text-slate-800 ${isNationalDayActive ? 'group-hover:text-[#e5a800]' : 'group-hover:text-emerald-600'} tracking-tight transition-colors duration-300`}>
              <NumberTicker value={totalPaidClasses} />
            </span>
</div>
</div>
        </motion.div>

        {/* Card 3: Unpaid Sessions */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`group bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${isNationalDayActive ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]' : 'hover:border-amber-400 hover:border-b-amber-500 hover:shadow-[0_20px_40px_-10px_rgba(251,191,36,0.25)]'} transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[115px] sm:min-h-[140px] overflow-hidden relative cursor-pointer`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNationalDayActive ? 'from-red-200/50 to-red-100/10' : 'from-amber-200/50 to-amber-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>

          <div className="flex items-center gap-2 sm:gap-3 relative z-10">
            <div className={`${isNationalDayActive ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30' : 'bg-gradient-to-br from-amber-400 to-amber-500 text-white border-amber-300/40 group-hover:shadow-amber-500/30'} p-2 sm:p-3 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}>
              <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <span className={`text-[10px] sm:text-xs font-black ${isNationalDayActive ? 'text-[#da251d] group-hover:text-[#b01e18]' : 'text-amber-600/90 group-hover:text-amber-700'} uppercase tracking-wider sm:tracking-widest font-mono transition-colors block truncate`}>UNPAID SESSIONS</span>
              <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 group-hover:text-slate-500 mt-0.5 transition-colors truncate">Pending collection</span>
            </div>
          </div>
          <div className="mt-2.5 sm:mt-4 flex flex-col items-start gap-1.5 sm:gap-2 relative z-10">

            <span className={`text-[10px] sm:text-xs ${isNationalDayActive ? 'text-[#da251d] bg-red-50 group-hover:bg-red-100/90 border-red-100' : 'text-amber-700 bg-amber-50 group-hover:bg-amber-100/90 border-amber-100'} font-extrabold group-hover:scale-105 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2 transition-all duration-300`}>Pending</span>
            <div className="w-full flex justify-end">
<span className={`text-2xl sm:text-4xl font-black text-slate-800 ${isNationalDayActive ? 'group-hover:text-[#da251d]' : 'group-hover:text-amber-600'} tracking-tight transition-colors duration-300`}>
              <NumberTicker value={totalUnpaidClasses} />
            </span>
</div>
</div>
        </motion.div>

        {/* Card 4: Total Revenue */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`group bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${isNationalDayActive ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]' : 'hover:border-indigo-400 hover:border-b-indigo-500 hover:shadow-[0_20px_40px_-10px_rgba(99,102,241,0.25)]'} transition-shadow transition-colors duration-300 rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[115px] sm:min-h-[140px] overflow-hidden relative cursor-pointer`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 -translate-x-full group-hover:translate-x-full duration-1000 ease-out transition-all pointer-events-none z-20"></div>
          <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNationalDayActive ? 'from-yellow-200/50 to-yellow-100/10' : 'from-indigo-200/50 to-indigo-100/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg`}></div>

          <div className="flex items-center gap-2 sm:gap-3 relative z-10">
            <div className={`${isNationalDayActive ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30' : 'bg-gradient-to-br from-indigo-400 to-indigo-500 text-white border-indigo-300/40 group-hover:shadow-indigo-500/30'} p-2 sm:p-3 rounded-xl sm:rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}>
              <Banknote className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <span className={`text-[10px] sm:text-xs font-black ${isNationalDayActive ? 'text-[#e5a800] group-hover:text-[#d39e00]' : 'text-indigo-600/90 group-hover:text-indigo-700'} uppercase tracking-wider sm:tracking-widest font-mono transition-colors block truncate`}>COLLECTED FEES</span>
              <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 group-hover:text-slate-500 mt-0.5 transition-colors truncate">Actual revenue collected</span>
            </div>
          </div>
          <div className="mt-2.5 sm:mt-4 flex flex-col items-start gap-1.5 sm:gap-2 relative z-10">

            <span className={`text-[10px] sm:text-xs ${isNationalDayActive ? 'text-[#d39e00] bg-yellow-50 group-hover:bg-yellow-100/90 border-yellow-100' : 'text-indigo-700 bg-indigo-50 group-hover:bg-indigo-100/90 border-indigo-100'} font-extrabold group-hover:scale-105 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2 transition-all duration-300`}>Collected</span>
            <div className="w-full flex justify-end">
<span className={`text-xl sm:text-4xl lg:text-4xl font-mono font-black text-slate-800 ${isNationalDayActive ? 'group-hover:text-[#e5a800]' : 'group-hover:text-indigo-600'} tracking-tight truncate transition-colors duration-300`}>
              <NumberTicker value={totalCollectedRevenue} isCurrency />
            </span>
</div>
</div>
        </motion.div>
      </div>

      {createPortal(
        <AnimatePresence>
          {isFormOpen && (
            <motion.div
              key="class-session-form-modal-wrapper"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
            >
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
              onClick={closeForm}
            />
            
            {/* Modal Content */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }} 
              animate={{ opacity: 1, scale: 1.0 }} 
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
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
                  {/* Apple Searchable Combobox for Student / Group / Client */}
                  <div className="sm:col-span-2 space-y-1.5" ref={studentPickerRef}>
                    <div className="flex items-center justify-between">
                      <label className="block text-sm font-bold text-sky-950 tracking-wide flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-sky-600" />
                        Học viên / Lớp nhóm / Khách hàng <span className="text-rose-500">*</span>
                      </label>
                      {formData.studentId && (
                        <button
                          type="button"
                          onClick={() => setIsStudentPickerOpen(!isStudentPickerOpen)}
                          className="text-xs font-bold text-sky-600 hover:text-sky-800 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" /> Đổi đối tượng khác
                        </button>
                      )}
                    </div>

                    {/* Hidden input for form reliability */}
                    <input type="hidden" name="studentId" value={formData.studentId} />

                    {/* Selected Banner / Card */}
                    {formData.studentId ? (
                      (() => {
                        if (formData.studentId.startsWith('group_')) {
                          const gId = formData.studentId.replace('group_', '');
                          const selectedGroup = (groups || []).find(g => g.id === gId);
                          const memberStudents = (selectedGroup?.studentIds || []).map(id => students.find(s => s.id === id)).filter(Boolean) as Student[];
                          const totalGroupFee = memberStudents.reduce((sum, s) => sum + (s.fee || 0), 0);
                          return (
                            <div className="p-4 bg-gradient-to-r from-amber-50/90 via-orange-50/80 to-amber-50/90 border-2 border-amber-200/90 rounded-[22px] shadow-xs transition-all relative overflow-hidden group">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                  <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-bold shadow-sm shadow-amber-300 shrink-0">
                                    <Users className="w-5 h-5" />
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs font-black px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 uppercase tracking-wider">LỚP NHÓM</span>
                                      <h4 className="text-base font-extrabold text-slate-900">{selectedGroup?.name || 'Lớp nhóm'}</h4>
                                    </div>
                                    <p className="text-xs font-medium text-slate-500 mt-0.5">
                                      {memberStudents.length} học viên trong nhóm
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 pt-2 sm:pt-0 border-amber-100">
                                  <div className="text-left sm:text-right">
                                    <span className="text-[10px] font-bold text-amber-700/80 uppercase tracking-wider block">Tổng học phí nhóm</span>
                                    <span className="text-base font-black text-amber-900 font-mono">{formatVND(totalGroupFee)}/buổi</span>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setIsStudentPickerOpen(!isStudentPickerOpen)}
                                    className="rounded-xl border-amber-300 text-amber-800 hover:bg-amber-100/60 font-bold text-xs h-9"
                                  >
                                    Thay đổi
                                  </Button>
                                </div>
                              </div>

                              {/* Members pills */}
                              <div className="mt-3 pt-3 border-t border-amber-200/70 flex flex-wrap gap-1.5 items-center">
                                <span className="text-[11px] font-bold text-amber-900/70">Thành viên:</span>
                                {memberStudents.map(m => (
                                  <span key={m.id} className="text-xs font-bold px-2.5 py-1 rounded-xl bg-white text-slate-700 border border-amber-200 shadow-2xs flex items-center gap-1.5">
                                    <span>{m.name}</span>
                                    <span className="font-mono text-emerald-600 font-extrabold text-[11px]">({formatVND(m.fee)})</span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          );
                        } else {
                          const student = students.find(s => s.id === formData.studentId);
                          const isClient = student?.role === 'client';
                          return (
                            <div className="p-3.5 sm:p-4 bg-gradient-to-r from-sky-50/80 via-white to-sky-50/40 border-2 border-sky-200/90 rounded-[22px] shadow-xs transition-all flex items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm shadow-xs shrink-0 ${getStudentColor(formData.studentId)}`}>
                                  {student?.name?.charAt(0).toUpperCase() || 'U'}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h4 className="text-base font-extrabold text-slate-900 truncate">{student?.name || 'Học viên'}</h4>
                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${isClient ? 'bg-purple-100 text-purple-700' : 'bg-sky-100 text-sky-700'}`}>
                                      {isClient ? '✍️ Khách giải đề' : '👤 Kèm 1-1'}
                                    </span>
                                  </div>
                                  <p className="text-xs font-medium text-slate-500 mt-0.5">
                                    {isClient ? 'Dịch vụ giải bài / hỗ trợ đề thi' : `Học phí niêm yết: ${formatVND(student?.fee || 0)}/buổi`}
                                  </p>
                                </div>
                              </div>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setIsStudentPickerOpen(!isStudentPickerOpen)}
                                className="rounded-xl border-sky-200 text-sky-700 hover:bg-sky-50 font-bold text-xs h-9 shrink-0"
                              >
                                Thay đổi
                              </Button>
                            </div>
                          );
                        }
                      })()
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsStudentPickerOpen(true)}
                        className="w-full text-left p-4 rounded-[22px] bg-sky-50/60 hover:bg-sky-50 border-2 border-dashed border-sky-300 hover:border-sky-400 transition-all flex items-center justify-between gap-3 cursor-pointer group shadow-2xs"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-sky-500 text-white flex items-center justify-center font-bold shadow-sm shadow-sky-200 group-hover:scale-105 transition-transform">
                            <Plus className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-sm font-extrabold text-sky-950 block">Chọn Học viên hoặc Lớp học nhóm</span>
                            <span className="text-xs font-medium text-slate-500">Bấm để tìm kiếm nhanh theo tên hoặc nhóm</span>
                          </div>
                        </div>
                        <ChevronDown className="w-5 h-5 text-sky-600 group-hover:translate-y-0.5 transition-transform" />
                      </button>
                    )}

                    {/* Apple Searchable Combobox Popover Panel */}
                    <AnimatePresence>
                      {isStudentPickerOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: -8, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -8, scale: 0.98 }}
                          transition={{ duration: 0.18 }}
                          className="mt-2 p-3 bg-white/95 backdrop-blur-xl border-2 border-sky-200 rounded-[24px] shadow-xl space-y-3 z-30 relative"
                        >
                          {/* Search box */}
                          <div className="relative">
                            <Search className="w-4 h-4 text-sky-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={studentSearchQuery}
                              onChange={e => setStudentSearchQuery(e.target.value)}
                              placeholder="Tìm nhanh học viên, lớp nhóm..."
                              className="w-full pl-10 pr-9 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                              autoFocus
                            />
                            {studentSearchQuery && (
                              <button
                                type="button"
                                onClick={() => setStudentSearchQuery('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {/* Filter category pills */}
                          {(() => {
                            const groupedStudentIds = new Set((groups || []).flatMap(g => g.studentIds || []));
                            const indStudents = students.filter(s => s.status !== 'inactive' && !groupedStudentIds.has(s.id) && s.role !== 'client');
                            const clientStuds = students.filter(s => s.status !== 'inactive' && s.role === 'client');

                            return (
                              <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                                <button
                                  type="button"
                                  onClick={() => setStudentCategoryFilter('all')}
                                  className={`text-xs font-bold px-3 py-1 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                                    studentCategoryFilter === 'all'
                                      ? 'bg-sky-600 text-white shadow-2xs'
                                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                  }`}
                                >
                                  Tất cả
                                </button>
                                {groups && groups.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => setStudentCategoryFilter('group')}
                                    className={`text-xs font-bold px-3 py-1 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                                      studentCategoryFilter === 'group'
                                        ? 'bg-amber-600 text-white shadow-2xs'
                                        : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                                    }`}
                                  >
                                    👥 Nhóm ({groups.length})
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setStudentCategoryFilter('individual')}
                                  className={`text-xs font-bold px-3 py-1 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                                    studentCategoryFilter === 'individual'
                                      ? 'bg-sky-600 text-white shadow-2xs'
                                      : 'bg-sky-50 text-sky-800 hover:bg-sky-100'
                                  }`}
                                >
                                  👤 Kèm 1-1 ({indStudents.length})
                                </button>
                                {clientStuds.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => setStudentCategoryFilter('client')}
                                    className={`text-xs font-bold px-3 py-1 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                                      studentCategoryFilter === 'client'
                                        ? 'bg-violet-600 text-white shadow-2xs'
                                        : 'bg-violet-50 text-violet-800 hover:bg-violet-100'
                                    }`}
                                  >
                                    ✍️ Giải đề ({clientStuds.length})
                                  </button>
                                )}
                              </div>
                            );
                          })()}

                          {/* List of choices */}
                          <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
                            {(() => {
                              const q = studentSearchQuery.toLowerCase().trim();
                              const groupedStudentIds = new Set((groups || []).flatMap(g => g.studentIds || []));
                              
                              // Groups
                              const showGroups = studentCategoryFilter === 'all' || studentCategoryFilter === 'group';
                              const filteredGroups = (groups || []).filter(g => {
                                if (!showGroups) return false;
                                if (!q) return true;
                                return g.name.toLowerCase().includes(q);
                              });

                              // Individual students
                              const showIndividual = studentCategoryFilter === 'all' || studentCategoryFilter === 'individual';
                              const filteredIndividual = students.filter(s => {
                                if (s.status === 'inactive' || groupedStudentIds.has(s.id) || s.role === 'client') return false;
                                if (!showIndividual) return false;
                                if (!q) return true;
                                return s.name.toLowerCase().includes(q);
                              });

                              // Client students
                              const showClients = studentCategoryFilter === 'all' || studentCategoryFilter === 'client';
                              const filteredClients = students.filter(s => {
                                if (s.status === 'inactive' || s.role !== 'client') return false;
                                if (!showClients) return false;
                                if (!q) return true;
                                return s.name.toLowerCase().includes(q);
                              });

                              const hasAny = filteredGroups.length > 0 || filteredIndividual.length > 0 || filteredClients.length > 0;

                              if (!hasAny) {
                                return (
                                  <div className="py-8 text-center text-xs font-bold text-slate-400">
                                    Không tìm thấy học viên hoặc nhóm phù hợp
                                  </div>
                                );
                              }

                              return (
                                <>
                                  {/* Groups section */}
                                  {filteredGroups.length > 0 && (
                                    <div className="space-y-1">
                                      <span className="text-[10px] font-black text-amber-700/80 uppercase tracking-wider px-2 block pt-1">
                                        👥 Lớp học nhóm
                                      </span>
                                      {filteredGroups.map(g => {
                                        const groupFee = (g.studentIds || []).reduce((sum, sId) => {
                                          const s = students.find(x => x.id === sId);
                                          return sum + (s?.fee || 0);
                                        }, 0);
                                        const isSelected = formData.studentId === `group_${g.id}`;
                                        return (
                                          <button
                                            key={`group_${g.id}`}
                                            type="button"
                                            onClick={() => {
                                              setFormData({
                                                ...formData,
                                                studentId: `group_${g.id}`,
                                                topic: formData.topic || `Lớp ${g.name}`,
                                                type: 'class'
                                              });
                                              setIsStudentPickerOpen(false);
                                              soundEffects.playClick();
                                            }}
                                            className={`w-full text-left p-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                                              isSelected
                                                ? 'bg-amber-100/90 border-amber-400 font-extrabold'
                                                : 'bg-amber-50/50 hover:bg-amber-50 border-amber-200/60'
                                            }`}
                                          >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                              <span className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center text-xs shrink-0 font-bold">
                                                👥
                                              </span>
                                              <div className="min-w-0">
                                                <p className="text-xs font-extrabold text-slate-800 truncate">{g.name}</p>
                                                <p className="text-[11px] text-amber-700 font-medium">
                                                  {g.studentIds.length} học viên
                                                </p>
                                              </div>
                                            </div>
                                            <span className="text-xs font-mono font-black text-amber-900 bg-white/90 px-2 py-0.5 rounded-md border border-amber-200 shrink-0">
                                              {formatVND(groupFee)}
                                            </span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {/* Individual students section */}
                                  {filteredIndividual.length > 0 && (
                                    <div className="space-y-1 pt-1.5">
                                      <span className="text-[10px] font-black text-sky-700/80 uppercase tracking-wider px-2 block">
                                        👤 Học viên kèm 1-1
                                      </span>
                                      {filteredIndividual.map(s => {
                                        const isSelected = formData.studentId === s.id;
                                        return (
                                          <button
                                            key={s.id}
                                            type="button"
                                            onClick={() => {
                                              setFormData({
                                                ...formData,
                                                studentId: s.id,
                                                type: 'class'
                                              });
                                              setIsStudentPickerOpen(false);
                                              soundEffects.playClick();
                                            }}
                                            className={`w-full text-left p-2 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                                              isSelected
                                                ? 'bg-sky-100/80 border-sky-400 font-extrabold'
                                                : 'bg-white hover:bg-sky-50/50 border-slate-100 hover:border-sky-200'
                                            }`}
                                          >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${getStudentColor(s.id)}`}>
                                                {s.name.charAt(0).toUpperCase()}
                                              </div>
                                              <div className="min-w-0">
                                                <p className="text-xs font-bold text-slate-800 truncate">{s.name}</p>
                                                <p className="text-[10.5px] text-slate-400 font-medium">Dạy kèm 1-1</p>
                                              </div>
                                            </div>
                                            <span className="text-xs font-mono font-bold text-emerald-600 shrink-0">
                                              {formatVND(s.fee)}
                                            </span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {/* Clients section */}
                                  {filteredClients.length > 0 && (
                                    <div className="space-y-1 pt-1.5">
                                      <span className="text-[10px] font-black text-purple-700/80 uppercase tracking-wider px-2 block">
                                        ✍️ Khách giải đề
                                      </span>
                                      {filteredClients.map(s => {
                                        const isSelected = formData.studentId === s.id;
                                        return (
                                          <button
                                            key={s.id}
                                            type="button"
                                            onClick={() => {
                                              setFormData({
                                                ...formData,
                                                studentId: s.id,
                                                type: 'exam_solve'
                                              });
                                              setIsStudentPickerOpen(false);
                                              soundEffects.playClick();
                                            }}
                                            className={`w-full text-left p-2 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                                              isSelected
                                                ? 'bg-purple-100/80 border-purple-400 font-extrabold'
                                                : 'bg-white hover:bg-purple-50/50 border-slate-100 hover:border-purple-200'
                                            }`}
                                          >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${getStudentColor(s.id)}`}>
                                                {s.name.charAt(0).toUpperCase()}
                                              </div>
                                              <div className="min-w-0">
                                                <p className="text-xs font-bold text-slate-800 truncate">{s.name}</p>
                                                <p className="text-[10.5px] text-purple-600 font-medium">Khách giải bài</p>
                                              </div>
                                            </div>
                                            <span className="text-[11px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-100 shrink-0">
                                              Giải đề
                                            </span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Row 2: 2 balanced columns (Hình thức & Thời lượng/Học phí) */}
                  <div className="space-y-1.5">
                    <label className="block text-sm font-bold text-sky-950 tracking-wide">
                      Hình thức <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex bg-slate-100/90 p-1 rounded-[18px] border border-slate-200/80 h-11 items-center">
                      <button
                        type="button"
                        onClick={() => {
                          setFormData({ ...formData, type: 'class' });
                          soundEffects.playClick();
                        }}
                        className={`flex-1 h-9 flex items-center justify-center gap-1.5 rounded-[14px] text-xs font-extrabold transition-all cursor-pointer ${
                          (formData.type || 'class') === 'class'
                            ? 'bg-white text-sky-700 shadow-sm border border-slate-200/50'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <span>🎓</span> Buổi học kèm
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFormData({ ...formData, type: 'exam_solve' });
                          soundEffects.playClick();
                        }}
                        className={`flex-1 h-9 flex items-center justify-center gap-1.5 rounded-[14px] text-xs font-extrabold transition-all cursor-pointer ${
                          formData.type === 'exam_solve'
                            ? 'bg-white text-violet-700 shadow-sm border border-slate-200/50'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <span>✍️</span> Giải đề thi
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {formData.type === 'exam_solve' ? (
                      <>
                        <label className="block text-sm font-bold text-sky-950 tracking-wide">
                          Giá giải đề (VND) <span className="text-rose-500">*</span>
                        </label>
                        <Input
                          type="text"
                          placeholder="150,000"
                          value={formData.examPrice || ''}
                          onChange={e => setFormData({ ...formData, examPrice: formatThousandSeparator(e.target.value) })}
                          className="rounded-[16px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11 text-sm font-bold"
                        />
                      </>
                    ) : (
                      <>
                        <div className="flex items-center justify-between">
                          <label className="block text-sm font-bold text-sky-950 tracking-wide">
                            Thời lượng buổi học <span className="text-rose-500">*</span>
                          </label>
                          <span className="text-[11px] font-semibold text-slate-400">1 buổi = 1.5h</span>
                        </div>
                        <Input
                          type="number"
                          min="0.5"
                          step="0.5"
                          value={formData.duration}
                          onChange={e => setFormData({ ...formData, duration: e.target.value })}
                          className="rounded-[16px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11 text-sm font-bold"
                        />
                      </>
                    )}
                  </div>

                  {/* Row 3: 2 balanced columns (Ngày học & Giờ học) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-sm font-bold text-sky-950 tracking-wide">
                        Ngày học <span className="text-rose-500">*</span>
                      </label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setQuickDate('today')}
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-lg border transition-all cursor-pointer ${
                            formData.date === new Date().toISOString().split('T')[0]
                              ? 'bg-sky-50 text-sky-700 border-sky-300 font-extrabold'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          Hôm nay
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickDate('yesterday')}
                          className="text-[11px] font-bold px-2 py-0.5 rounded-lg border bg-white text-slate-600 border-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
                        >
                          Hôm qua
                        </button>
                      </div>
                    </div>
                    <Input
                      type="date"
                      value={formData.date}
                      onChange={e => setFormData({ ...formData, date: e.target.value })}
                      className="rounded-[16px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11 text-sm font-bold"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-sm font-bold text-sky-950 tracking-wide flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-sky-600" />
                        Giờ học (Tuỳ chọn)
                      </label>
                      {formData.time ? (
                        <button
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, time: '' });
                            soundEffects.playClick();
                          }}
                          className="text-[11px] font-bold text-rose-500 hover:text-rose-700 flex items-center gap-0.5 cursor-pointer"
                        >
                          <X className="w-3 h-3" /> Xoá giờ
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">Để trống nếu chưa rõ</span>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type="time"
                        value={formData.time}
                        onChange={e => setFormData({ ...formData, time: e.target.value })}
                        className="w-full rounded-[16px] bg-white/80 border border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11 px-4 text-sm font-bold text-slate-800 cursor-pointer"
                      />
                      {formData.time && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-lg border border-sky-200 pointer-events-none">
                          {calculateTimeRange(formData.time, Number(formData.duration) || 1)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Row 4: 3 Equal Columns for Ca học nhanh (Morning, Afternoon, Evening) */}
                  <div className="sm:col-span-2 space-y-2 bg-slate-50/70 p-3.5 rounded-[22px] border border-slate-200/80 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-sky-600" />
                        Chọn nhanh ca học phổ biến
                      </span>
                      {formData.time && (
                        <span className="text-xs font-extrabold text-sky-700 font-mono">
                          Đang chọn: {formData.time}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {/* Ca Sáng */}
                      <div className="bg-white rounded-2xl p-2.5 border border-slate-200/80 shadow-2xs space-y-2">
                        <div className="flex items-center justify-center gap-1.5 text-xs font-black text-amber-800 border-b border-slate-100 pb-1.5">
                          <Sun className="w-3.5 h-3.5 text-amber-500" /> Ca Sáng
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {morningPresets.map(qt => (
                            <button
                              key={qt}
                              type="button"
                              onClick={() => selectPresetTime(qt)}
                              className={`py-1.5 px-1 rounded-xl text-xs font-extrabold text-center transition-all cursor-pointer border ${
                                formData.time === qt
                                  ? 'bg-amber-500 text-white border-amber-600 shadow-2xs'
                                  : 'bg-slate-50 hover:bg-amber-50 text-slate-700 border-slate-200/60 hover:border-amber-200'
                              }`}
                            >
                              {qt}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Ca Chiều */}
                      <div className="bg-white rounded-2xl p-2.5 border border-slate-200/80 shadow-2xs space-y-2">
                        <div className="flex items-center justify-center gap-1.5 text-xs font-black text-orange-800 border-b border-slate-100 pb-1.5">
                          <Sunset className="w-3.5 h-3.5 text-orange-500" /> Ca Chiều
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {afternoonPresets.map(qt => (
                            <button
                              key={qt}
                              type="button"
                              onClick={() => selectPresetTime(qt)}
                              className={`py-1.5 px-1 rounded-xl text-xs font-extrabold text-center transition-all cursor-pointer border ${
                                formData.time === qt
                                  ? 'bg-orange-500 text-white border-orange-600 shadow-2xs'
                                  : 'bg-slate-50 hover:bg-orange-50 text-slate-700 border-slate-200/60 hover:border-orange-200'
                              }`}
                            >
                              {qt}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Ca Tối */}
                      <div className="bg-white rounded-2xl p-2.5 border border-slate-200/80 shadow-2xs space-y-2">
                        <div className="flex items-center justify-center gap-1.5 text-xs font-black text-indigo-800 border-b border-slate-100 pb-1.5">
                          <Moon className="w-3.5 h-3.5 text-indigo-500" /> Ca Tối
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {eveningPresets.map(qt => (
                            <button
                              key={qt}
                              type="button"
                              onClick={() => selectPresetTime(qt)}
                              className={`py-1.5 px-1 rounded-xl text-xs font-extrabold text-center transition-all cursor-pointer border ${
                                formData.time === qt
                                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-2xs'
                                  : 'bg-slate-50 hover:bg-indigo-50 text-slate-700 border-slate-200/60 hover:border-indigo-200'
                              }`}
                            >
                              {qt}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Row 5: Full width for Topic / Exam title */}
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="block text-sm font-bold text-sky-950 tracking-wide">
                      {formData.type === 'exam_solve' ? 'Tên đề thi / Môn giải đề' : 'Chủ đề buổi học'} <span className="text-rose-500">*</span>
                    </label>
                    <Input
                      type="text"
                      placeholder={formData.type === 'exam_solve' ? "Ví dụ: Đề thi cuối kỳ Toán 12, Giải bài tập Hoá..." : "Ví dụ: Thì hiện tại hoàn thành, Luyện nói phản xạ..."}
                      value={formData.topic}
                      onChange={e => setFormData({ ...formData, topic: e.target.value })}
                      className="rounded-[16px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11 text-sm font-bold"
                    />
                  </div>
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
        </motion.div>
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
          {/* Apple-style Filter & Search Header */}
          <div className="px-5 sm:px-8 py-5 border-b border-slate-100 bg-white/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <h3 className="text-xl font-extrabold text-sky-950 tracking-tight flex items-center gap-2">
                <span>Recent Classes</span>
                <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800">
                  {sortedClasses.length} buổi
                </span>
              </h3>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* Instant Search Bar */}
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-sky-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Tìm học viên, chủ đề, nhóm..."
                  className="w-full pl-9 pr-8 py-2 rounded-2xl bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 shadow-2xs transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Month and Year Filter Pills */}
              <div className="flex items-center gap-2 bg-slate-50 rounded-2xl p-1 border border-slate-200/80 shadow-2xs">
                <div className="flex items-center pl-2.5">
                  <Calendar className="w-4 h-4 text-sky-500" />
                </div>
                <Select
                  value={filterMonth}
                  onChange={(e) => setFilterMonth(e.target.value)}
                  className="w-[125px] border-none bg-transparent hover:bg-white focus:ring-0 cursor-pointer !h-8 text-xs font-bold text-slate-800 transition-colors"
                  style={{ WebkitAppearance: 'none' }}
                >
                  <option value="all">Tất cả tháng</option>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                    <option key={month} value={month.toString()}>Tháng {month}</option>
                  ))}
                </Select>
                <div className="w-px h-4 bg-slate-300 mx-0.5"></div>
                <Select
                  value={filterYear}
                  onChange={(e) => setFilterYear(e.target.value)}
                  className="w-[95px] border-none bg-transparent hover:bg-white focus:ring-0 cursor-pointer !h-8 text-xs font-bold text-slate-800 transition-colors"
                  style={{ WebkitAppearance: 'none' }}
                >
                  <option value="all">Tất cả năm</option>
                  {availableYears.map((year: string) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </Select>
              </div>
            </div>
          </div>

          {/* Apple Segmented Filter Tabs Bar */}
          <div className="px-5 sm:px-8 py-2.5 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between gap-3 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-sky-600 text-white shadow-2xs font-black'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/60'
                }`}
              >
                Tất cả ({filterCounts.all})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('unpaid')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  statusFilter === 'unpaid'
                    ? 'bg-amber-600 text-white shadow-2xs font-black'
                    : 'bg-white text-amber-800 hover:bg-amber-50 border border-amber-200/80'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                Chưa thu ({filterCounts.unpaid})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('paid')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  statusFilter === 'paid'
                    ? 'bg-emerald-600 text-white shadow-2xs font-black'
                    : 'bg-white text-emerald-800 hover:bg-emerald-50 border border-emerald-200/80'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                Đã thu ({filterCounts.paid})
              </button>
              {filterCounts.group > 0 && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('group')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    statusFilter === 'group'
                      ? 'bg-amber-700 text-white shadow-2xs font-black'
                      : 'bg-white text-amber-900 hover:bg-amber-50 border border-amber-200/80'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 text-amber-600" />
                  Lớp nhóm ({filterCounts.group})
                </button>
              )}
              {filterCounts.exam > 0 && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('exam')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    statusFilter === 'exam'
                      ? 'bg-violet-600 text-white shadow-2xs font-black'
                      : 'bg-white text-violet-800 hover:bg-violet-50 border border-violet-200/80'
                  }`}
                >
                  ✍️ Giải đề ({filterCounts.exam})
                </button>
              )}
            </div>

            {(statusFilter !== 'all' || searchQuery.trim() || filterMonth !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setSearchQuery('');
                  setFilterMonth('all');
                  soundEffects.playClick();
                }}
                className="text-xs font-bold text-sky-600 hover:text-sky-800 flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer hover:underline"
              >
                <RotateCcw className="w-3 h-3" /> Đặt lại bộ lọc
              </button>
            )}
          </div>

          {/* Apple-style Modern Cards List Layout */}
          <div className="px-4 sm:px-6 md:px-8 py-4 bg-white flex flex-col gap-3">
            {paginatedClasses.length === 0 ? (
              <div className="py-16 text-center bg-slate-50/60 rounded-[28px] border-2 border-dashed border-slate-200 p-8 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-500 mx-auto flex items-center justify-center">
                  <Calendar className="w-6 h-6" />
                </div>
                <p className="text-base font-extrabold text-slate-800">Không có buổi học nào</p>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  {searchQuery || statusFilter !== 'all'
                    ? 'Không tìm thấy kết quả phù hợp với bộ lọc hiện tại. Thử thay đổi từ khoá hoặc đặt lại bộ lọc.'
                    : 'Chưa có buổi học nào được ghi nhận trong khoảng thời gian đã chọn.'}
                </p>
                {(searchQuery || statusFilter !== 'all' || filterMonth !== 'all') && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setStatusFilter('all');
                      setSearchQuery('');
                      setFilterMonth('all');
                    }}
                    className="rounded-xl border-sky-200 text-sky-700 hover:bg-sky-50 font-bold text-xs mt-2"
                  >
                    Đặt lại bộ lọc
                  </Button>
                )}
              </div>
            ) : (
              paginatedClasses.map((cls) => {
                const dateInfo = formatVietnameseDate(cls.date);
                const student = students.find(s => s.id === cls.studentId);
                const isGroup = Boolean(cls.groupId || cls.groupName);

                return (
                  <motion.div
                    key={cls.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    whileHover={{ y: -3, transition: { duration: 0.2 } }}
                    className="group bg-white hover:bg-sky-50/20 border-2 border-slate-100 hover:border-sky-300 rounded-[24px] p-4 sm:p-5 shadow-xs hover:shadow-md transition-all cursor-pointer relative grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-[140px_230px_1fr_130px_105px_90px] xl:grid-cols-[145px_250px_1fr_140px_110px_90px] items-center gap-3.5 lg:gap-4"
                    onClick={() => editClass(cls)}
                  >
                    {/* Cột 1: Thời gian (Thứ, ngày, khung giờ) - Cố định độ rộng */}
                    <div className="order-1 col-span-1 lg:order-none lg:w-[140px] xl:w-[145px] shrink-0 min-w-0 flex flex-col items-start gap-1">
                      <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-50 border border-slate-200/80 group-hover:border-sky-200 group-hover:bg-sky-50/50 transition-colors shrink-0">
                        <span className="text-[11px] font-black uppercase tracking-wider text-sky-700">
                          {dateInfo.dayOfWeek}
                        </span>
                        <span className="text-xs font-extrabold text-slate-800">
                          {dateInfo.dateDisplay}
                        </span>
                      </div>
                      {cls.time && (
                        <div className="flex items-center gap-1 text-[11px] font-bold text-sky-700 bg-sky-50/70 border border-sky-100/80 px-2 py-0.5 rounded-lg whitespace-nowrap shrink-0">
                          <Clock className="w-3 h-3 text-sky-500" />
                          <span>{calculateTimeRange(cls.time, cls.duration)}</span>
                        </div>
                      )}
                    </div>

                    {/* Cột 2: Học viên + nhãn nhóm (giới hạn độ rộng, truncate mượt mà, không lấn sang cột khác) */}
                    <div className="order-3 sm:order-2 col-span-2 sm:col-span-2 lg:order-none lg:col-span-1 lg:w-[230px] xl:w-[250px] shrink-0 min-w-0 flex items-center gap-1.5 overflow-hidden">
                      <span 
                        className={`min-w-0 shrink max-w-full inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-white/60 shadow-2xs overflow-hidden ${getStudentColor(cls.studentId)}`}
                        title={getStudentName(cls.studentId, cls)}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70 shrink-0"></span>
                        <span className="truncate">{getStudentName(cls.studentId, cls)}</span>
                      </span>
                      {isGroup && (
                        <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10.5px] font-black bg-amber-50 text-amber-800 border border-amber-200/80">
                          <Users className="w-3 h-3 text-amber-600" />
                          Nhóm
                        </span>
                      )}
                    </div>

                    {/* Cột 3: Nội dung/Tiêu đề bài học (chiếm trọn flex-1 / 1fr, không bao giờ bị bóp nghẹt) */}
                    <div className="order-4 sm:order-3 col-span-2 sm:col-span-3 lg:order-none lg:col-span-1 flex-1 min-w-0">
                      <div className="flex flex-col gap-1 w-full">
                        <p className="text-[14.5px] font-extrabold text-slate-800 leading-snug group-hover:text-sky-950 transition-colors break-words">
                          {cls.type === 'exam_solve' && (
                            <span className="inline-block mr-1.5 px-2 py-0.5 bg-violet-100 text-violet-700 text-[10px] rounded-lg font-black uppercase tracking-wider">
                              Giải đề
                            </span>
                          )}
                          {cls.topic}
                        </p>

                        {/* Homework & Attachments indicators */}
                        {((cls.homeworkQuiz && cls.homeworkQuiz.length > 0) || cls.homeworkFile) && (
                          <div className="flex flex-wrap gap-1.5 mt-0.5">
                            {cls.homeworkQuiz && cls.homeworkQuiz.length > 0 && (
                              <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 font-bold rounded-lg bg-purple-50 text-purple-700 border border-purple-100">
                                📝 Quiz ({cls.homeworkQuiz.length} câu)
                              </span>
                            )}
                            {cls.homeworkFile && (
                              <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 font-bold rounded-lg bg-blue-50 text-blue-700 border border-blue-100">
                                📎 {getStudentRole(cls.studentId) === 'client' ? 'File đính kèm' : 'File bài tập'}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Cột 4: Thời lượng / Học phí (cố định và thẳng hàng trên mọi card) */}
                    <div className="order-5 sm:order-4 col-span-1 lg:order-none lg:w-[130px] xl:w-[140px] shrink-0 text-left lg:text-right min-w-0">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Thời lượng / Học phí
                      </span>
                      <span className="text-sm font-black text-slate-900 font-mono">
                        {cls.type === 'exam_solve' ? (
                          <span className="text-violet-700 font-extrabold">
                            {formatVND((cls.examPrice || 0) * cls.duration)}
                          </span>
                        ) : (
                          <span className="text-slate-800">
                            {cls.duration} <span className="text-xs text-slate-500 font-medium">buổi</span>
                          </span>
                        )}
                      </span>
                    </div>

                    {/* Cột 5: Trạng thái thanh toán (Tag/Badge Chưa thu / Đã thu gióng thẳng hàng) */}
                    <div className="order-6 sm:order-5 col-span-1 lg:order-none lg:w-[105px] xl:w-[110px] shrink-0 flex items-center justify-end sm:justify-start lg:justify-center min-w-0">
                      {cls.isPaid ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200/80 whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          Đã thu
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-black bg-amber-50 text-amber-800 border border-amber-200/80 whitespace-nowrap">
                          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0"></span>
                          Chưa thu
                        </span>
                      )}
                    </div>

                    {/* Cột 6: Actions (Sửa / Xóa nằm sát mép phải) */}
                    <div 
                      className="order-2 sm:order-6 col-span-1 lg:order-none lg:w-[90px] shrink-0 flex items-center justify-end gap-1.5 min-w-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          editClass(cls);
                        }} 
                        className="h-10 w-10 text-slate-600 hover:text-sky-700 hover:bg-sky-50 bg-slate-50 hover:border-sky-200 border border-slate-200/80 rounded-xl flex items-center justify-center cursor-pointer transition-all active:scale-95 shadow-2xs"
                        title="Chỉnh sửa buổi học"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(cls.id);
                        }} 
                        className="h-10 w-10 text-rose-500 hover:text-rose-700 hover:bg-rose-50 bg-slate-50 hover:border-rose-200 border border-slate-200/80 rounded-xl flex items-center justify-center cursor-pointer transition-all active:scale-95 shadow-2xs"
                        title="Xoá buổi học"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                );
              })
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
            <motion.div
              key="archive-modal-wrapper"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
            >
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => { if(onCloseArchiveModal) onCloseArchiveModal(); setIsArchiveLoaded(false); }} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.25 }} className="relative bg-white rounded-3xl shadow-2xl p-6 w-full max-w-4xl border border-slate-100 flex flex-col max-h-[85vh]">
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
          </motion.div>
        )}
      </AnimatePresence>,
      document.body
    )}

    </div>
  );
}
export default React.memo(ClassTracker);
