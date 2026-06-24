import React, { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import { doc, getDoc, collection, getDocs, query, where, updateDoc } from 'firebase/firestore';
import { Student, ClassSession } from '../types';
import { 
  BookOpen, Calendar, CheckCircle2, XCircle, AlertCircle, TrendingUp, 
  Wallet, ChevronLeft, ChevronRight, Paperclip, FileText, Upload, 
  X, Send, Star, MessageSquare, Clock, AlertTriangle, Download, Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from './ui/Button';

interface Props {
  tutorId: string;
  studentId: string;
}

export default function StudentPortal({ tutorId, studentId }: Props) {
  const [student, setStudent] = useState<Student | null>(null);
  const [classes, setClasses] = useState<ClassSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [activePortalTab, setActivePortalTab] = useState<'history' | 'homework'>('history');
  
  // Homework submission states
  const [selectedHomeworkId, setSelectedHomeworkId] = useState<string | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [answerFile, setAnswerFile] = useState<{ name: string, type: string, size: number, data: string } | null>(null);
  const [fileError, setFileError] = useState('');
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const CLASSES_PER_PAGE = 5;

  useEffect(() => {
    setCurrentPage(1);
  }, [studentId, activePortalTab]);

  const fetchPortalData = async () => {
    try {
      const studentRef = doc(db, `users/${tutorId}/students`, studentId);
      const studentSnap = await getDoc(studentRef);

      if (!studentSnap.exists()) {
        setError('Không tìm thấy thông tin học viên. Liên kết có thể không hợp lệ.');
        setLoading(false);
        return;
      }

      setStudent(studentSnap.data() as Student);

      const classesRef = collection(db, `users/${tutorId}/classes`);
      const q = query(classesRef, where('studentId', '==', studentId));
      const classesSnap = await getDocs(q);
      
      const classesData = classesSnap.docs.map(doc => doc.data() as ClassSession);
      // Sort descending by date
      classesData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setClasses(classesData);

    } catch (err: any) {
      console.error("Error fetching portal data:", err);
      setError('Đã xảy ra lỗi khi tải dữ liệu. Chi tiết: ' + (err?.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPortalData();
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

  // Homework list
  const homeworkSessions = classes.filter(cls => !!cls.homeworkFile);

  const totalPages = activePortalTab === 'history' 
    ? Math.ceil(sortedClasses.length / CLASSES_PER_PAGE)
    : Math.ceil(homeworkSessions.length / CLASSES_PER_PAGE);

  const paginatedClasses = sortedClasses.slice((currentPage - 1) * CLASSES_PER_PAGE, currentPage * CLASSES_PER_PAGE);
  const paginatedHomework = homeworkSessions.slice((currentPage - 1) * CLASSES_PER_PAGE, currentPage * CLASSES_PER_PAGE);

  // Download tracking
  const handleDownloadHomework = async (cls: ClassSession) => {
    // Save to Firestore that student downloaded this homework
    if (!cls.homeworkDownloaded) {
      try {
        const classRef = doc(db, `users/${tutorId}/classes`, cls.id);
        await updateDoc(classRef, {
          homeworkDownloaded: true,
          homeworkDownloadedAt: new Date().toISOString()
        });
        
        // Update local state
        setClasses(prev => prev.map(c => c.id === cls.id ? {
          ...c,
          homeworkDownloaded: true,
          homeworkDownloadedAt: new Date().toISOString()
        } : c));
      } catch (err) {
        console.error('Error updating download status:', err);
      }
    }

    // Trigger download
    const link = document.createElement('a');
    link.href = cls.homeworkFile!.data;
    link.download = cls.homeworkFile!.name;
    link.click();
  };

  // Answer File Upload Handler
  const handleFileChange = (file: File) => {
    setFileError('');
    
    // Limit file size to 2MB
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

  const handleSelectHomeworkForSubmission = (cls: ClassSession) => {
    setSelectedHomeworkId(cls.id);
    setAnswerText(cls.studentSubmission?.text || '');
    setAnswerFile(cls.studentSubmission?.file || null);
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
      const submission = {
        text: answerText.trim(),
        file: answerFile || undefined,
        submittedAt: new Date().toISOString()
      };

      await updateDoc(classRef, {
        studentSubmission: submission
      });

      // Update local state
      setClasses(prev => prev.map(c => c.id === cls.id ? {
        ...c,
        studentSubmission: submission
      } : c));

      setSelectedHomeworkId(null);
      setAnswerText('');
      setAnswerFile(null);
    } catch (err) {
      console.error('Error submitting answer:', err);
      setFileError('Có lỗi xảy ra khi nộp bài. Vui lòng thử lại.');
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const getHomeworkStatusText = (cls: ClassSession) => {
    if (cls.teacherFeedback?.comment || cls.teacherFeedback?.grade) {
      return { text: 'Đã chấm điểm', color: 'text-emerald-700 bg-emerald-50 border border-emerald-100' };
    }
    if (cls.studentSubmission) {
      return { text: 'Đã nộp bài làm', color: 'text-sky-700 bg-sky-50 border border-sky-100' };
    }
    return { text: 'Chưa nộp bài', color: 'text-amber-700 bg-amber-50 border border-amber-100' };
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-12 font-sans selection:bg-sky-200">
      {/* Cover / Header section */}
      <div className="bg-gradient-to-r from-sky-600 to-indigo-600 text-white pt-12 pb-24 px-4 sm:px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay"></div>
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
          className="bg-white rounded-3xl p-6 shadow-lg shadow-sky-900/5 border border-sky-50 flex flex-col md:flex-row items-center gap-6"
        >
          <div className="flex-1 text-center md:text-left">
            <h2 className="text-slate-500 font-medium uppercase tracking-wider text-sm mb-1">Học phí chưa thanh toán</h2>
            <div className="text-4xl font-extrabold text-slate-800">
              {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(unpaidTotal)}
            </div>
          </div>
          <div className="h-16 w-px bg-slate-100 hidden md:block"></div>
          <div className="flex gap-4 md:flex-col lg:flex-row text-center">
            <div className="bg-sky-50 rounded-2xl p-4 min-w-[120px]">
              <div className="text-sky-800 font-bold text-2xl">{unpaidClassesCount}</div>
              <div className="text-sky-600/80 text-xs uppercase font-semibold mt-1">Buổi chưa đóng</div>
            </div>
          </div>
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
                
                return (
                  <div key={cls.id} className="bg-white rounded-3xl border border-sky-50 shadow-lg shadow-sky-900/5 overflow-hidden">
                    {/* Header of homework card */}
                    <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <span className={`px-2.5 py-1 rounded-xl text-[11px] font-black uppercase tracking-wider ${status.color}`}>
                          {status.text}
                        </span>
                        <h4 className="font-extrabold text-lg text-slate-800 mt-2">{cls.topic}</h4>
                        <p className="text-xs font-bold text-slate-400 flex items-center gap-1 mt-1">
                          <Calendar className="w-3.5 h-3.5" />
                          Học ngày: {new Date(cls.date).toLocaleDateString('vi-VN')} {cls.time ? `• ${cls.time}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDownloadHomework(cls)}
                          className="px-4 py-2 text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100/65 border border-sky-100 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-4 h-4" /> Tải đề bài
                        </button>

                        {!cls.teacherFeedback && (
                          <button
                            type="button"
                            onClick={() => handleSelectHomeworkForSubmission(cls)}
                            className="px-4 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                          >
                            <Send className="w-4 h-4" />
                            {cls.studentSubmission ? 'Nộp lại bài' : 'Nộp bài làm'}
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

                      {/* Your Submited answer */}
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
                              Trình bày bài làm của bạn
                            </h5>
                            <button
                              type="button"
                              onClick={() => setSelectedHomeworkId(null)}
                              className="w-7 h-7 bg-slate-50 border border-slate-100 text-slate-400 hover:text-slate-600 rounded-lg flex items-center justify-center transition-all"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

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
                                    className="text-rose-500 hover:bg-rose-50 p-1 rounded-lg transition-all"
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
      
      <div className="mt-12 text-center text-slate-400 text-sm pb-8">
        Được gửi từ <span className="font-semibold text-slate-500">TutorFlow</span>
      </div>
    </div>
  );
}
