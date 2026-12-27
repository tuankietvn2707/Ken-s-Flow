import { auth, db } from '../../firebase';
import { readParts } from '../../lib/homeworkStorage';
import { fetchAndHydrateClassDetail } from '../../services/tutorDetailService';
import React, { useState, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Archive, 
  Search, 
  Calendar, 
  BookOpen, 
  RotateCcw, 
  Download, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Upload, 
  FileText,
  User,
  Sparkles,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { Student, ClassSession } from '../../types';
import { exportHomeworkPackage, parseHomeworkPackageJson } from '../../utils/homeworkArchiveUtils';
import { toast } from 'sonner';
import { soundEffects } from '../../utils/soundEffects';

interface Props {
  isOpen: boolean;
  onRestore: (id:string) => Promise<void>;
  onClose: () => void;
  classes: ClassSession[];
  students: Student[];
  updateClass: (cls: ClassSession) => Promise<void>;
  deleteClass?: (id: string) => Promise<void>;
  onSelectClassForGrading?: (cls: ClassSession) => void;
  onImportHomeworkForAssign?: (data: { topic: string; questions: any[]; file?: any }) => void;
}

export default function HomeworkArchiveModal({
  isOpen,
  onRestore,
  onClose,
  classes,
  students,
  updateClass,
  deleteClass,
  onSelectClassForGrading,
  onImportHomeworkForAssign
}: Props) {
  const [isArchiveLoaded, setIsArchiveLoaded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'reviewed' | 'pending' | 'no_submission'>('all');
  const [selectedStudentFilter, setSelectedStudentFilter] = useState<string>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filter archived sessions: sessions older than 30 days or explicitly archived
  const archivedSessions = useMemo(() => {
    if (!isArchiveLoaded) return [];
    const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
    const now = Date.now();

    return classes.filter(cls => {
      const student = students.find(s => s.id === cls.studentId);
      if (student?.role === 'client') return false;
      const hasHw = !!cls.homeworkFile || (!!cls.homeworkQuiz && cls.homeworkQuiz.length > 0);
      if (!hasHw) return false;

      if (cls.isHomeworkArchived === true) return true;
      if (cls.isHomeworkActive === true) return false;

      if (!cls.date) return false;
      const d = new Date(cls.date).getTime();
      if (isNaN(d)) return false;
      return (now - d) > THIRTY_DAYS_MS;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [classes, students, isArchiveLoaded]);

  const getStudentName = (id: string) => {
    const s = students.find(item => item.id === id);
    return s ? s.name : 'Unknown Student';
  };

  const getSubmissionStatus = (cls: ClassSession) => {
    const hasSubmission = !!cls.studentQuizSubmission && (
      (cls.studentQuizSubmission.answers && Object.keys(cls.studentQuizSubmission.answers).length > 0) ||
      !!cls.studentQuizSubmission.score
    );
    if (!hasSubmission) return 'no_submission';
    if (cls.teacherFeedback && !cls.teacherFeedback.isAutoGraded && (cls.teacherFeedback.comment || cls.teacherFeedback.grade)) {
      return 'reviewed';
    }
    return 'pending';
  };

  // Filtered archived list based on search and filters
  const filteredSessions = useMemo(() => {
    return archivedSessions.filter(cls => {
      const studentName = getStudentName(cls.studentId).toLowerCase();
      const topic = (cls.topic || '').toLowerCase();
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch = !query || studentName.includes(query) || topic.includes(query);

      const status = getSubmissionStatus(cls);
      const matchesStatus = statusFilter === 'all' || status === statusFilter;

      const matchesStudent = selectedStudentFilter === 'all' || cls.studentId === selectedStudentFilter;

      return matchesSearch && matchesStatus && matchesStudent;
    });
  }, [archivedSessions, searchQuery, statusFilter, selectedStudentFilter]);

  const readArchivedHomework = async (cls:ClassSession) => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Vui lòng đăng nhập lại.');
    const full = await fetchAndHydrateClassDetail(uid,cls.id,cls);
    if (!full) throw new Error('Không tìm thấy đề.');
    if (full.homeworkFile?.data === 'chunked') {
      const data = await readParts(db,uid,cls.id,'chunks',full.homeworkFile);
      full.homeworkFile = {...full.homeworkFile,data};
    }
    return full;
  };

  const handleRestoreToActive = async (cls: ClassSession) => {
    try {
      soundEffects.playClick();
      await readArchivedHomework(cls);
      await onRestore(cls.id);
      soundEffects.playSuccess();
      toast.success(`Đã khôi phục bài tập "${cls.topic}" về trang bài tập chính!`);
    } catch (err) {
      console.error(err);
      toast.error('Chưa đọc được đầy đủ bài tập. Dữ liệu cũ vẫn được giữ nguyên.');
    }
  };

  const handleDeleteHomework = async (cls: ClassSession) => {
    try {
      soundEffects.playClick();
      // Remove homework properties while preserving the class session itself
      await updateClass({
        ...cls,
        homework: '',
        homeworkFile: null,
        homeworkQuiz: null,
        studentQuizSubmission: null,
        teacherFeedback: null,
        isHomeworkArchived: false,
        isHomeworkActive: false
      });
      setDeletingId(null);
      soundEffects.playSuccess();
      toast.success('Đã xóa dữ liệu bài tập thành công!');
    } catch (err) {
      console.error(err);
      toast.error('Không thể xóa bài tập, vui lòng thử lại.');
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = parseHomeworkPackageJson(content);
        soundEffects.playSuccess();
        toast.success(`Đã nạp thành công ${parsed.questions.length} câu hỏi cho chủ đề "${parsed.topic || 'Bài tập'}"!`);
        if (onImportHomeworkForAssign) {
          onImportHomeworkForAssign(parsed);
          onClose();
        }
      } catch (err: any) {
        console.error(err);
        toast.error(err.message || 'Lỗi khi đọc file bài tập JSON.');
      }
    };
    reader.readAsText(file);
    // Reset input
    e.target.value = '';
  };

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }} 
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" 
        onClick={() => {
          onClose();
          setIsArchiveLoaded(false);
        }} 
      />

      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }} 
        animate={{ opacity: 1, scale: 1, y: 0 }} 
        exit={{ opacity: 0, scale: 0.95, y: 15 }} 
        className="relative bg-white rounded-3xl shadow-2xl p-5 sm:p-7 w-full max-w-5xl border border-slate-100 flex flex-col max-h-[90vh] my-auto z-10"
      >
        {/* Top Header */}
        <div className="flex justify-between items-center pb-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200/80 shadow-2xs">
              <Archive className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-black text-slate-800 tracking-tight">
                  Kho Lưu Trữ Bài Tập (Homework Archive)
                </h3>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                  Tự động &gt; 1 tháng
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Các bài tập cũ hơn 30 ngày được cất vào kho để trang Homework luôn mượt mà và không giật lag.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input 
              type="file" 
              ref={fileInputRef} 
              accept=".json" 
              className="hidden" 
              onChange={handleImportFile} 
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl border border-slate-200 shadow-2xs transition-colors cursor-pointer"
              title="Nhập file đề bài (.json) để giao cho học sinh"
            >
              <Upload className="w-3.5 h-3.5 text-sky-600" />
              <span>Import File Đề Bài</span>
            </button>

            <button 
              onClick={() => {
                onClose();
                setIsArchiveLoaded(false);
              }} 
              className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors cursor-pointer border-none bg-transparent"
              title="Đóng (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto mt-4 pr-1">
          {!isArchiveLoaded ? (
            /* LAZY LOAD SCREEN: Prevents any lag until user explicitly activates */
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-amber-50 to-orange-50 rounded-3xl border border-amber-200 flex items-center justify-center text-amber-500 mb-4 shadow-sm">
                <Archive className="w-10 h-10 stroke-[1.8]" />
              </div>
              <h4 className="text-lg font-black text-slate-800">
                Kho lưu trữ bài tập độc lập
              </h4>
              <p className="text-sm text-slate-500 mt-1.5 mb-6 max-w-md leading-relaxed font-medium">
                Tất cả bài tập cũ trước đó được tách riêng khỏi trang chủ để giảm tải tài nguyên và tối đa hóa tốc độ tải trang.
              </p>

              <button 
                onClick={() => {
                  soundEffects.playClick();
                  setIsArchiveLoaded(true);
                }}
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-amber-500 hover:bg-amber-400 text-white font-black text-sm rounded-2xl shadow-lg shadow-amber-500/20 border-2 border-amber-600 border-b-[4px] active:border-b-2 active:translate-y-[2px] transition-all cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Mở & Tải Danh Sách Bài Tập Cũ</span>
              </button>
            </div>
          ) : (
            /* ARCHIVED HOMEWORKS LIST & SEARCH CONTROLS */
            <div className="space-y-4">
              {/* Controls bar */}
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-slate-50/80 p-3 rounded-2xl border border-slate-200/70">
                {/* Search */}
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm theo tên học sinh, chủ đề bài tập..."
                    className="w-full pl-9 pr-3 py-2 bg-white rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-colors"
                  />
                  {searchQuery && (
                    <button 
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Student select filter */}
                <div className="shrink-0">
                  <select
                    value={selectedStudentFilter}
                    onChange={(e) => setSelectedStudentFilter(e.target.value)}
                    className="px-3 py-2 bg-white rounded-xl border border-slate-200 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-colors"
                  >
                    <option value="all">Tất cả học viên ({students.length})</option>
                    {students.filter(s => s.role !== 'client').map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>

                {/* Status tabs */}
                <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shrink-0">
                  {[
                    { id: 'all', label: `Tất cả (${archivedSessions.length})` },
                    { id: 'reviewed', label: 'Đã chấm' },
                    { id: 'pending', label: 'Chờ chấm' },
                    { id: 'no_submission', label: 'Chưa nộp' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setStatusFilter(tab.id as any)}
                      className={`px-2.5 py-1 text-[11px] font-black rounded-lg transition-colors cursor-pointer border-none ${
                        statusFilter === tab.id
                          ? 'bg-amber-500 text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* List */}
              {filteredSessions.length === 0 ? (
                <div className="text-center py-16 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-600">
                    {searchQuery ? 'Không tìm thấy bài tập nào khớp với bộ lọc' : 'Không có bài tập nào trong kho lưu trữ'}
                  </p>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                    Các bài tập giao hơn 30 ngày trước sẽ tự động xuất hiện tại đây.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {filteredSessions.map(cls => {
                    const studentName = getStudentName(cls.studentId);
                    const status = getSubmissionStatus(cls);
                    const first = cls.homeworkQuiz?.[0];
                    const questionCount = first && ['chunked_quiz', 'summary_quiz'].includes(first.id)
                      ? first.originalLength ?? 0 : cls.homeworkQuiz?.length ?? 0;
                    const hasFile = !!cls.homeworkFile;
                    const submissionScore = cls.studentQuizSubmission?.score || cls.teacherFeedback?.grade || '';

                    return (
                      <div
                        key={cls.id}
                        className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 group"
                      >
                        {/* Left: Info */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="font-black text-slate-900 text-sm">
                              {studentName}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              {cls.date}
                            </span>

                            {/* Status badge */}
                            {status === 'reviewed' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                Đã chấm {submissionScore && `(${submissionScore})`}
                              </span>
                            )}
                            {status === 'pending' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200 inline-flex items-center gap-1">
                                <Clock className="w-3 h-3 text-amber-600" />
                                Chờ chấm
                              </span>
                            )}
                            {status === 'no_submission' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200 inline-flex items-center gap-1">
                                <AlertCircle className="w-3 h-3 text-rose-500" />
                                Chưa nộp
                              </span>
                            )}
                          </div>

                          <h4 className="font-bold text-slate-700 text-xs sm:text-sm truncate">
                            {cls.topic || 'Bài tập tự luyện'}
                          </h4>

                          <div className="flex items-center gap-3 text-xs text-slate-400 font-medium mt-1">
                            {questionCount > 0 && (
                              <span className="flex items-center gap-1 text-sky-600">
                                <FileText className="w-3 h-3" />
                                {questionCount} câu hỏi
                              </span>
                            )}
                            {hasFile && (
                              <span className="text-slate-500">
                                Đính kèm: {cls.homeworkFile?.name}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Right: Actions */}
                        <div className="flex items-center gap-1.5 shrink-0 self-end md:self-center">
                          {/* Export file JSON */}
                          <button
                            onClick={async () => {
                              try { exportHomeworkPackage(await readArchivedHomework(cls),studentName); }
                              catch { toast.error('Chưa tải đủ đề. Không xuất tệp rỗng.'); }
                            }}
                            className="p-2 text-slate-600 hover:text-sky-700 hover:bg-sky-50 rounded-xl transition-colors cursor-pointer border border-slate-200/60 shadow-2xs"
                            title="Xuất file đề bài (.json)"
                          >
                            <Download className="w-4 h-4" />
                          </button>

                          {/* Restore button */}
                          <button
                            onClick={() => handleRestoreToActive(cls)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors cursor-pointer shadow-2xs"
                            title="Đưa bài tập này trở lại trang bài tập chính"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Khôi phục</span>
                          </button>

                          {/* Grade / View detail button */}
                          {onSelectClassForGrading && (
                            <button
                              onClick={() => {
                                onSelectClassForGrading(cls);
                                onClose();
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition-colors cursor-pointer shadow-2xs"
                              title="Xem chi tiết & chấm bài"
                            >
                              <span>Xem bài</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Delete button */}
                          {deletingId === cls.id ? (
                            <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 p-1 rounded-xl">
                              <span className="text-[10px] font-bold text-rose-700 px-1">Xác nhận?</span>
                              <button
                                onClick={() => handleDeleteHomework(cls)}
                                className="px-2 py-0.5 text-[10px] font-bold bg-rose-600 text-white rounded-lg cursor-pointer border-none"
                              >
                                Xóa
                              </button>
                              <button
                                onClick={() => setDeletingId(null)}
                                className="px-1.5 py-0.5 text-[10px] font-medium text-slate-500 cursor-pointer border-none bg-transparent"
                              >
                                Hủy
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setDeletingId(cls.id)}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer border border-transparent"
                              title="Xóa vĩnh viễn bài tập này để giải phóng dung lượng"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400 mt-2 shrink-0">
          <span>TutorFlow Homework Optimization System</span>
          <span className="font-semibold">
            {isArchiveLoaded ? `${filteredSessions.length} bài tập hiển thị` : 'Chế độ tiết kiệm tài nguyên'}
          </span>
        </div>
      </motion.div>
    </div>,
    document.body
  );
}
