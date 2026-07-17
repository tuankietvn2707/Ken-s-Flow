import React, { useState, useEffect, useRef } from 'react';
import { Student, ClassSession, parseDateSafe, QuizQuestion, formatVND } from '../types';
import { Plus, X, Edit2, Trash2, AlertTriangle, Calendar, CheckCircle2, AlertCircle, Upload, FileText, Paperclip, HelpCircle, Check, List, Sparkles, Download, Banknote } from 'lucide-react';
import { db, auth } from '../firebase';
import { collection, getDocs } from 'firebase/firestore';
import { toast } from 'sonner';
import { downloadBase64File, safeAtob } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { Textarea } from './ui/Textarea';
import { Card, CardHeader, CardTitle, CardContent } from './ui/Card';
import { Modal } from './ui/Modal';
import { Badge } from './ui/Badge';
import { NumberTicker } from './ui/NumberTicker';
import mammoth from 'mammoth';

interface Props {
  students: Student[];
  classes: ClassSession[];
  addClass: (cls: ClassSession, onUploadProgress?: (progress: number) => void) => Promise<void> | void;
  updateClass: (cls: ClassSession, onUploadProgress?: (progress: number) => void) => Promise<void> | void;
  deleteClass: (id: string) => Promise<void> | void;
}

export default function ClassTracker({ students, classes, addClass, updateClass, deleteClass }: Props) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterMonth, setFilterMonth] = useState<string>('all');
  const [filterYear, setFilterYear] = useState<string>(new Date().getFullYear().toString());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [formError, setFormError] = useState('');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  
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
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState('');

  const [quizGenFile, setQuizGenFile] = useState<{ name: string, data: string, type: string } | null>(null);
  const quizGenFileInputRef = useRef<HTMLInputElement>(null);
  const [quizGenCount, setQuizGenCount] = useState<number>(5);

  const handleQuizGenFileChange = (file: File) => {
    setFileError('');
    const MAX_SIZE = 5 * 1024 * 1024; // 5MB limit
    if (file.size > MAX_SIZE) {
      setFileError('File trắc nghiệm vượt quá 5MB.');
      return;
    }
    
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setQuizGenFile({
          name: file.name,
          type: file.type,
          data: reader.result
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const generateQuizFromDedicatedFile = async () => {
    if (!quizGenFile) return;
    setIsGeneratingQuiz(true);
    setFileError('');
    try {
      const mimeTypeMatch = quizGenFile.data.match(/data:([^;]+);base64,/);
      const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : 'application/pdf';
      const base64Data = quizGenFile.data.split(',')[1];
      
      let promptParts: any[] = [
        { text: `Hãy đọc nội dung file này. Trích xuất hoặc tự động tạo đúng ${quizGenCount} câu hỏi đa dạng các loại câu hỏi dựa trên nội dung tài liệu hoặc liên quan trực tiếp đến tài liệu.
Các loại câu hỏi cần tạo ngẫu nhiên/đa dạng gồm:
1. "multiple-choice" (Trắc nghiệm): Có 4 lựa chọn. Lưu ý cực kỳ quan trọng: Vị trí của đáp án đúng trong mảng 'options' và giá trị 'correctOptionIndex' PHẢI ĐƯỢC ĐẶT NGẪU NHIÊN (từ 0 đến 3), không được cố định ở đáp án đầu tiên (index 0 / lựa chọn A) cho mọi câu hỏi. Hãy đảo ngẫu nhiên vị trí của đáp án đúng.
2. "fill-blank" (Điền từ): Câu hỏi hoặc câu khuyết cần điền một từ/cụm từ ngắn đúng vào ô trống.
3. "cloze" (Đoạn văn điền từ): Đoạn văn có các ô trống dạng [1], [2], [3]... kèm theo danh sách từ vựng gợi ý (options) và danh sách đáp án đúng tương ứng (clozeAnswers).
4. "audio" (Ghi âm/Speaking): Câu hỏi yêu cầu học viên nghe, nhìn đề bài/đoạn văn và ghi âm giọng nói hoặc câu trả lời Speaking của mình. Hãy tự động nhận diện hoặc tạo ra các câu hỏi dạng Speaking này từ nội dung file nếu tài liệu có dạng hội thoại, bài đọc, câu hỏi cần luyện nói phát âm, hoặc tạo câu hỏi phản xạ Speaking phù hợp với nội dung bài học.
5. "essay" (Tự luận): Câu hỏi tự luận mở.

Hãy tạo ngẫu nhiên một sự kết hợp đa dạng của các dạng câu hỏi trên (hoặc tập trung vào các dạng phù hợp nhất với tài liệu), đảm bảo tổng số câu hỏi chính xác là ${quizGenCount}.
Để tránh lộn xộn, bạn PHẢI nhóm các câu hỏi cùng loại lại với nhau và sắp xếp theo thứ tự: toàn bộ câu hỏi Trắc nghiệm trước, sau đó đến Điền từ, tiếp theo là Đoạn văn điền từ, câu hỏi Ghi âm (audio) và cuối cùng là Tự luận.

Trả về dưới dạng CHỈ MỘT MẢNG JSON hợp lệ, không có code block markdown hay bất kỳ text nào khác nằm ngoài mảng JSON. Mỗi object trong mảng có cấu trúc tùy theo loại câu hỏi:

- Dạng multiple-choice:
{"type": "multiple-choice", "questionText": "nội dung câu hỏi", "options": ["Lựa chọn A", "Lựa chọn B", "Lựa chọn C", "Lựa chọn D"], "correctOptionIndex": 2} (correctOptionIndex là số ngẫu nhiên từ 0 đến 3 tương ứng với đáp án đúng nằm trong mảng options)

- Dạng fill-blank:
{"type": "fill-blank", "questionText": "nội dung câu hỏi cần điền từ", "correctText": "đáp án đúng"}

- Dạng cloze:
{"type": "cloze", "questionText": "Đoạn văn có các ô trống ký hiệu là [1], [2]... Ví dụ: London is the [1] of England. It is a very [2] city...", "options": ["capital", "beautiful", "large", "river"], "clozeAnswers": ["capital", "beautiful"]} (clozeAnswers chứa các từ đúng cho [1], [2]... theo thứ tự, options chứa hộp từ gợi ý gồm cả từ đúng và từ nhiễu)

- Dạng audio:
{"type": "audio", "questionText": "nội dung yêu cầu ghi âm/phát âm, ví dụ: 'Hãy đọc to đoạn văn sau:' hoặc 'Ghi âm câu trả lời của bạn: What is your favorite book and why?'"}

- Dạng essay:
{"type": "essay", "questionText": "nội dung câu hỏi tự luận"}

Đảm bảo mảng chứa đúng ${quizGenCount} phần tử.` }
      ];

      if (mimeType.includes('wordprocessingml.document') || mimeType.includes('msword')) {
        const binaryString = safeAtob(base64Data);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        const result = await mammoth.extractRawText({ arrayBuffer: bytes.buffer });
        promptParts.push({ text: `\n\nNội dung file:\n${result.value}` });
      } else {
        promptParts.push({ inlineData: { mimeType, data: base64Data } });
      }
      
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            {
              role: 'user',
              parts: promptParts
            }
          ]
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Lỗi khi gọi API tạo trắc nghiệm');
      }
      const resData = await response.json();
      
      let reply = resData.reply;
      reply = reply.replace(/```json/g, '').replace(/```/g, '').trim();
      
      const parsedQuizzes = JSON.parse(reply);
      if (Array.isArray(parsedQuizzes)) {
        // Sort in Javascript to guarantee grouping: multiple-choice, fill-blank, cloze, audio, essay
        const typeOrder = {
          'multiple-choice': 1,
          'fill-blank': 2,
          'cloze': 3,
          'audio': 4,
          'essay': 5
        };
        const sortedQuizzes = [...parsedQuizzes].sort((a, b) => {
          const orderA = typeOrder[(a.type || 'multiple-choice') as keyof typeof typeOrder] || 1;
          const orderB = typeOrder[(b.type || 'multiple-choice') as keyof typeof typeOrder] || 1;
          return orderA - orderB;
        });

        const newQuestions: QuizQuestion[] = sortedQuizzes.map(q => ({
          id: crypto.randomUUID(),
          questionText: q.questionText || '',
          type: q.type || 'multiple-choice',
          options: q.options || (q.type === 'multiple-choice' ? ['', '', '', ''] : []),
          correctOptionIndex: q.correctOptionIndex !== undefined ? q.correctOptionIndex : (q.type === 'multiple-choice' ? 0 : undefined),
          correctText: q.correctText || undefined,
          clozeAnswers: q.clozeAnswers || undefined
        }));
        setQuizQuestions(prev => [...prev, ...newQuestions]);
        toast.success(`Đã thêm ${newQuestions.length} câu hỏi đa dạng từ file!`);
        // We can optionally clear the file here, but keeping it allows generating more.
      } else {
        throw new Error('Định dạng JSON không hợp lệ');
      }
    } catch (error: any) {
      console.error(error);
      setFileError('Lỗi tạo trắc nghiệm: ' + error.message);
      toast.error('Lỗi tạo trắc nghiệm từ file!');
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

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
      if (editingId) {
        const payload: any = {
          ...classes.find(c => c.id === editingId)!,
          studentId: formData.studentId,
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
      closeForm();
    } catch (error) {
      console.error("Error saving class:", error);
      alert("An error occurred while saving. Please check your network and try again.");
    } finally {
      setIsSubmitting(false);
      setUploadProgress(null);
    }
  };

  const editClass = (cls: ClassSession) => {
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
      await deleteClass(confirmDeleteId);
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

  const getStudentName = (id: string) => {
    return students.find(s => s.id === id)?.name || 'Unknown Student';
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
  }).filter(Boolean))).sort((a, b) => b.localeCompare(a));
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

  return (
    <div className="space-y-8 pb-10">
      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.1 }}
        className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
      >
        <div className="flex flex-col gap-1 items-start">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight pb-1 animate-rainbow-text text-3d-premium">Classes Tracker</h1>
          <p className="text-slate-600 font-medium text-lg">Manage schedule and payment status</p>
        </div>
        <Button
          onClick={() => setIsFormOpen(true)}
          className="flex items-center gap-2 text-white font-black h-12 px-6 rounded-2xl bg-sky-500 hover:bg-sky-400 border-2 border-sky-600 border-b-[6px] border-b-sky-700 active:border-b-[2px] active:translate-y-[4px] shadow-[0_4px_12px_rgba(14,165,233,0.15)] hover:shadow-[0_8px_20px_rgba(14,165,233,0.3)] transition-all duration-75 select-none shrink-0"
        >
          <Plus className="w-5 h-5 shrink-0" />
          <span>Add Class Record</span>
        </Button>
      </motion.div>

      {/* 3D KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Card 1: Total Classes */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 15 } }}
          className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] rounded-[24px] p-6 flex flex-col justify-between min-h-[140px]"
        >
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-sky-400 to-sky-500 p-3 rounded-2xl text-white border-2 border-sky-300/40">
              <Calendar className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xs font-black text-sky-600 uppercase tracking-widest font-mono">TOTAL SESSIONS</span>
              <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Tổng số buổi dạy</span>
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-xs text-sky-700 font-extrabold bg-sky-50 px-2.5 py-1 rounded-xl border-2 border-sky-100">Ghi nhận</span>
            <span className="text-4xl font-black text-slate-800 tracking-tight">
              <NumberTicker value={totalClassesRecorded} />
            </span>
          </div>
        </motion.div>

        {/* Card 2: Paid Sessions */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 15 } }}
          className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] rounded-[24px] p-6 flex flex-col justify-between min-h-[140px]"
        >
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-emerald-400 to-emerald-500 p-3 rounded-2xl text-white border-2 border-emerald-300/40">
              <CheckCircle2 className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xs font-black text-emerald-600 uppercase tracking-widest font-mono">PAID SESSIONS</span>
              <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Đã hoàn thành thu</span>
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-xs text-emerald-700 font-extrabold bg-emerald-50 px-2.5 py-1 rounded-xl border-2 border-emerald-100">Đã thanh toán</span>
            <span className="text-4xl font-black text-slate-800 tracking-tight">
              <NumberTicker value={totalPaidClasses} />
            </span>
          </div>
        </motion.div>

        {/* Card 3: Unpaid Sessions */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 15 } }}
          className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] rounded-[24px] p-6 flex flex-col justify-between min-h-[140px]"
        >
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-amber-400 to-amber-500 p-3 rounded-2xl text-white border-2 border-amber-300/40">
              <AlertCircle className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xs font-black text-amber-600 uppercase tracking-widest font-mono">UNPAID SESSIONS</span>
              <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Chưa thanh toán</span>
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-xs text-amber-700 font-extrabold bg-amber-50 px-2.5 py-1 rounded-xl border-2 border-amber-100">Đang chờ thu</span>
            <span className="text-4xl font-black text-slate-800 tracking-tight">
              <NumberTicker value={totalUnpaidClasses} />
            </span>
          </div>
        </motion.div>

        {/* Card 4: Total Revenue */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 15 } }}
          className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] rounded-[24px] p-6 flex flex-col justify-between min-h-[140px]"
        >
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-indigo-400 to-indigo-500 p-3 rounded-2xl text-white border-2 border-indigo-300/40">
              <Banknote className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xs font-black text-indigo-600 uppercase tracking-widest font-mono">COLLECTED FEES</span>
              <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Thực thu dạy & giải đề</span>
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-xs text-indigo-700 font-extrabold bg-indigo-50 px-2.5 py-1 rounded-xl border-2 border-indigo-100">Đã thu</span>
            <span className="text-3xl lg:text-4xl font-mono font-black text-slate-800 tracking-tight">
              <NumberTicker value={totalCollectedRevenue} isCurrency />
            </span>
          </div>
        </motion.div>
      </div>

      {isFormOpen && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.15 }}
          className="mb-8 relative"
        >
          <div className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300/90 shadow-[0_4px_12px_rgba(0,0,0,0.02)] rounded-[32px] overflow-hidden p-8 relative">
            <Button 
              variant="ghost"
              size="icon"
              onClick={closeForm}
              className="absolute top-6 right-6 text-sky-400 hover:text-sky-600 hover:bg-white border border-transparent hover:border-sky-100 hover:shadow-sm rounded-2xl w-10 h-10 transition-all duration-300 z-10"
            >
              <X className="w-5 h-5" />
            </Button>
            
            <div className="mb-6">
              <h2 className="text-xl font-extrabold text-sky-950 tracking-tight">
                {editingId ? 'Edit Class Details' : 'Add New Class'}
              </h2>
            </div>
            
            <div>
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
                    <label className="block text-sm font-bold text-sky-900/90 tracking-wide">Student / Client <span className="text-rose-500">*</span></label>
                    <Select
                      value={formData.studentId}
                      onChange={e => {
                        const selectedId = e.target.value;
                        const selectedStudent = students.find(s => s.id === selectedId);
                        const autoType = selectedStudent?.role === 'client' ? 'exam_solve' : formData.type || 'class';
                        setFormData({
                          ...formData,
                          studentId: selectedId,
                          type: autoType
                        });
                      }}
                      className="rounded-[16px] bg-white/80 backdrop-blur-xl border-sky-100 hover:border-sky-200 focus:border-sky-400 focus:ring-sky-200/50 shadow-[0_2px_8px_rgba(14,165,233,0.04)] h-11"
                    >
                      <option value="">Select Student or Client...</option>
                      {students.filter(s => s.status !== 'inactive').map(s => (
                        <option key={s.id} value={s.id}>{s.name} {s.role === 'client' ? '(Khách giải đề)' : ''}</option>
                      ))}
                    </Select>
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
                            <option value="">Giờ</option>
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
                            <option value="">Phút</option>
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
                            title="Xóa thời gian"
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

                  <div className="sm:col-span-2 space-y-3 mt-4">
                    <label className="block text-sm font-bold text-sky-900/90 tracking-wide">
                      {isClientForForm ? 'File đính kèm / Bàn giao' : 'File bài tập / Tài liệu'}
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
                          <p className="text-xs font-bold">{isClientForForm ? 'Đính kèm file (ZIP, PDF, DOC...)' : 'Giao bài tập qua File'}</p>
                          <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{isClientForForm ? 'Hỗ trợ định dạng zip archive' : 'Tải lên PDF, Word, Ảnh hoặc Zip archive'}</p>
                        </div>
                      </label>
                    </div>

                    {hasHomeworkFile && (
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
                                  title="Tải tệp này xuống"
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
                                    Đang tải lên hệ thống...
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
                              <p className="text-sm font-bold text-sky-900">Click để chọn file</p>
                              <p className="text-xs font-semibold text-slate-400 mt-1">PDF, Word, Ảnh, Zip Archive (Max 50MB)</p>
                            </label>
                          </div>
                        )}
                        {fileError && <p className="text-xs font-bold text-rose-500 mt-2">{fileError}</p>}
                      </div>
                    )}
                  </div>
                  
                  {!isClientForForm && (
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
                              <p className="text-xs font-bold">Giao bài tập trực tuyến</p>
                              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Soạn bộ câu hỏi trắc nghiệm, điền khuyết & tự luận</p>
                            </div>
                          </label>
                        </div>
                      </div>

                      {hasHomeworkQuiz && (
                        <div className="sm:col-span-2 space-y-4 border border-sky-100/50 rounded-2xl p-4 bg-sky-50/10">
                          <div className="flex justify-between items-center bg-white/80 backdrop-blur-xl p-2.5 rounded-2xl border border-sky-100/50">
                            <label className="block text-sm font-bold text-sky-950 tracking-wide flex items-center gap-1.5">
                              <List className="w-4 h-4 text-sky-600 animate-pulse" />
                              Câu hỏi Trắc nghiệm ({quizQuestions.length})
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
                              <Plus className="w-3.5 h-3.5" /> Thêm câu hỏi
                            </button>
                          </div>

                          <div className="p-4 bg-purple-50/80 rounded-2xl border border-purple-100/60 shadow-sm">
                            <div className="flex items-center gap-2 mb-3">
                              <Sparkles className="w-4 h-4 text-purple-600" />
                              <span className="text-sm font-bold text-purple-900">Tạo trắc nghiệm từ File bằng AI</span>
                            </div>
                            {quizGenFile ? (
                              <div className="flex flex-col sm:flex-row gap-3 items-end">
                                <div className="flex-1 w-full min-w-0">
                                  <label className="text-[11px] font-bold text-purple-700/70 mb-1 block">File đã chọn</label>
                                  <div className="bg-white border border-purple-200/60 rounded-xl px-3 py-2 text-sm text-purple-900 truncate font-medium">
                                    {quizGenFile.name}
                                  </div>
                                </div>
                                <div className="w-full sm:w-auto">
                                  <label className="text-[11px] font-bold text-purple-700/70 mb-1 block text-center">Số câu</label>
                                  <input 
                                    type="number" 
                                    value={quizGenCount} 
                                    onChange={e => setQuizGenCount(Number(e.target.value))}
                                    className="w-full sm:w-20 px-3 py-2 bg-white border border-purple-200/60 rounded-xl text-sm font-bold text-center outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100 transition-all"
                                    min="1" max="50"
                                  />
                                </div>
                                <div className="flex gap-2 w-full sm:w-auto">
                                  <button
                                    type="button"
                                    onClick={generateQuizFromDedicatedFile}
                                    disabled={isGeneratingQuiz}
                                    className="flex-1 sm:flex-none px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer border-none"
                                  >
                                    {isGeneratingQuiz ? 'Đang tạo...' : 'Tạo ngay'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setQuizGenFile(null)}
                                    className="p-2 bg-white border border-purple-200 text-rose-500 rounded-xl hover:bg-rose-50 hover:border-rose-200 transition-colors cursor-pointer"
                                  >
                                    <X className="w-5 h-5" />
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex gap-3">
                                <input 
                                  type="file" 
                                  ref={quizGenFileInputRef} 
                                  onChange={e => {
                                    const file = e.target.files?.[0];
                                    if (file) handleQuizGenFileChange(file);
                                  }}
                                  className="hidden" 
                                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" 
                                />
                                <button
                                  type="button"
                                  onClick={() => quizGenFileInputRef.current?.click()}
                                  className="w-full py-2.5 border border-dashed border-purple-300 hover:border-purple-500 hover:bg-purple-100/50 rounded-xl text-sm font-bold text-purple-700 transition-colors flex items-center justify-center gap-2 bg-white cursor-pointer"
                                >
                                  <Upload className="w-4 h-4" />
                                  Tải lên file tài liệu (PDF, Word, Ảnh)
                                </button>
                              </div>
                            )}
                          </div>

                          {quizQuestions.length === 0 ? (
                            <div className="border border-dashed border-sky-100 bg-white rounded-2xl p-8 text-center text-slate-400">
                              <HelpCircle className="w-8 h-8 text-sky-300 mx-auto mb-2" />
                              <p className="text-sm font-bold text-sky-900/80">Chưa tạo câu hỏi trắc nghiệm</p>
                              <p className="text-xs font-semibold text-slate-400 mt-1">Bấm nút "Thêm câu hỏi" để thiết lập đề bài.</p>
                            </div>
                          ) : (
                            <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
                              {quizQuestions.map((q, qIndex) => {
                                const currentType = q.type || 'multiple-choice';
                                return (
                                  <div key={q.id} className="bg-white/80 backdrop-blur-xl border border-slate-100 rounded-2xl p-4 relative space-y-3 shadow-sm hover:shadow-md transition-shadow">
                                    <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                                      <span className="text-xs font-black text-sky-700 uppercase tracking-wider">
                                        Câu hỏi {qIndex + 1}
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
                                      <label className="text-[11px] font-bold text-slate-400">
                                        {currentType === 'cloze' ? 'Đoạn văn đề bài (Dùng ký hiệu [1], [2], [3]... để làm ô trống)' : 'Nội dung câu hỏi'}
                                      </label>
                                      {currentType === 'cloze' ? (
                                        <textarea
                                          placeholder="Ví dụ: London is the [1] of England. It is a very [2] and interesting city..."
                                          value={q.questionText}
                                          onChange={(e) => {
                                            const text = e.target.value;
                                            setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, questionText: text } : item));
                                          }}
                                          rows={4}
                                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-400 transition-all bg-slate-50/30 resize-y"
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
                                            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Hộp từ vựng gợi ý (Word Bank)</label>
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
                                              Đồng bộ từ đáp án đúng
                                            </button>
                                          </div>
                                          <p className="text-[10px] text-slate-400 font-medium">
                                            Nhập các từ hiển thị trong hộp gợi ý, ngăn cách bằng dấu phẩy.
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
                                            placeholder="Ví dụ: capital, beautiful, large, small, river"
                                            rows={2}
                                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold focus:outline-none focus:border-sky-400 bg-white resize-y"
                                          />
                                        </div>
                                      </div>
                                    )}

                                    {currentType === 'essay' && (
                                      <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl text-center">
                                        <p className="text-xs font-bold text-slate-600">Dạng câu hỏi Tự luận</p>
                                        <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                                          Học sinh sẽ viết câu trả lời trực tiếp trong ô nhập văn bản. Giáo viên xem bài làm và tự cho điểm/nhận xét sau.
                                        </p>
                                      </div>
                                    )}

                                    {currentType === 'audio' && (
                                      <div className="bg-purple-50 border border-purple-100 p-3 rounded-xl text-center">
                                        <p className="text-xs font-bold text-purple-700">Dạng câu hỏi Ghi âm (Speaking/Listening)</p>
                                        <p className="text-[10px] text-purple-500 font-semibold mt-0.5">
                                          Học sinh sẽ nhìn đề bài, tự ghi âm giọng nói của mình để làm bài tập. Giáo viên sẽ nghe lại file ghi âm và nhận xét, chấm điểm.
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
          </div>
        </motion.div>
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
                {availableYears.map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </Select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse">
              <thead className="bg-white border-b border-sky-100/50  sticky top-0 z-10">
                <tr>
                  <th scope="col" className="px-8 py-5 text-left text-[0.7rem] font-bold text-sky-600/80 uppercase tracking-widest">Date/Time</th>
                  <th scope="col" className="px-8 py-5 text-left text-[0.7rem] font-bold text-sky-600/80 uppercase tracking-widest">Student</th>
                  <th scope="col" className="px-8 py-5 text-left text-[0.7rem] font-bold text-sky-600/80 uppercase tracking-widest">Topic</th>
                  <th scope="col" className="px-8 py-5 text-left text-[0.7rem] font-bold text-sky-600/80 uppercase tracking-widest">Duration</th>
                  <th scope="col" className="px-8 py-5 text-left text-[0.7rem] font-bold text-sky-600/80 uppercase tracking-widest">Status</th>
                  <th scope="col" className="relative px-8 py-5"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-50/50">
                {paginatedClasses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-8 py-16 text-center text-sm font-medium text-sky-700/60" >
                      No classes recorded yet for the selected period.
                    </td>
                  </tr>
                ) : (
                  paginatedClasses.map((cls) => (
                    <tr key={cls.id} className="group hover:bg-white hover:shadow-[0_4px_24px_rgba(14,165,233,0.06)] transition-all duration-300 relative z-0 hover:z-10 bg-transparent">
                      <td className="px-8 py-5 whitespace-nowrap text-sm text-sky-950 font-bold tracking-tight">
                        {!isNaN(parseDateSafe(cls.date).getTime()) 
                          ? parseDateSafe(cls.date).toLocaleDateString('vi-VN') 
                          : 'Invalid date'}
                        {cls.time && <span className="text-sky-600 ml-3 text-[11px] font-semibold bg-sky-50 border border-sky-100/60 px-2.5 py-1 rounded-full drop-shadow-sm whitespace-nowrap">{calculateTimeRange(cls.time, cls.duration)}</span>}
                      </td>
                      <td className="px-8 py-5 whitespace-nowrap">
                        <span className={`inline-flex items-center px-4 py-1.5 rounded-full text-xs font-bold  border border-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition-transform group-hover:scale-105 duration-300 ${getStudentColor(cls.studentId)}`}>
                          {getStudentName(cls.studentId)}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-sm text-sky-800 font-semibold max-w-xs">
                        <div className="flex flex-col gap-1.5">
                          <span className="truncate block max-w-[200px]">
                            {cls.type === 'exam_solve' && <span className="inline-block mr-2 px-2 py-0.5 bg-violet-100 text-violet-700 text-[10px] rounded font-black uppercase tracking-wider">Exam Solve</span>}
                            {cls.topic}
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {cls.homeworkQuiz && cls.homeworkQuiz.length > 0 && (
                              <span className="inline-flex items-center text-[10px] px-2 py-0.5 font-bold rounded-md bg-purple-50 text-purple-600 border border-purple-100 shadow-sm">
                                📝 Trắc nghiệm ({cls.homeworkQuiz.length} câu)
                              </span>
                            )}
                            {cls.homeworkFile && (
                              <span className="inline-flex items-center text-[10px] px-2 py-0.5 font-bold rounded-md bg-blue-50 text-blue-600 border border-blue-100 shadow-sm">
                                📎 {getStudentRole(cls.studentId) === 'client' ? 'File đính kèm' : 'File bài tập'}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5 whitespace-nowrap text-sm text-sky-600 font-semibold">
                        {cls.type === 'exam_solve' ? (
                          <span className="text-violet-600 font-bold bg-violet-50 px-2.5 py-1 rounded-md border border-violet-100">
                            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(cls.examPrice || 0)}
                          </span>
                        ) : (
                          <>{cls.duration} <span className="text-sky-500/80 font-medium">sessions</span></>
                        )}
                      </td>
                      <td className="px-8 py-5 whitespace-nowrap">
                        {cls.isPaid ? (
                          <span className="inline-flex items-center px-3 py-1.5 rounded-full text-[11px] font-bold bg-emerald-50/90 text-emerald-600 border border-emerald-100 shadow-sm  gap-1.5 tracking-wide">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Paid
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-3 py-1.5 rounded-full text-[11px] font-bold bg-orange-50/90 text-orange-600 border border-orange-100 shadow-sm  gap-1.5 tracking-wide">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Unpaid
                          </span>
                        )}
                      </td>
                      <td className="px-8 py-5 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-2 opacity-100 transition-opacity duration-300">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => editClass(cls)} 
                            className="h-9 w-9 text-sky-500 hover:text-sky-600 hover:bg-sky-50 bg-white  border border-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-md transition-all duration-300 rounded-[14px]"
                            title="Edit"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(cls.id)} 
                            className="h-9 w-9 text-rose-500 hover:text-rose-600 hover:bg-rose-50 bg-white  border border-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-md transition-all duration-300 rounded-[14px]"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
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
    </div>
  );
}