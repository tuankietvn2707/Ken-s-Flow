import React, { useState } from 'react';
import { Student, ClassSession } from '../types';
import { BookOpen, Calendar, CheckCircle2, AlertCircle, FileText, Paperclip, Check, Send, Download, HelpCircle, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from './ui/Button';

interface Props {
  students: Student[];
  classes: ClassSession[];
  updateClass: (cls: ClassSession) => Promise<void>;
}

export default function HomeworkManagement({ students, classes, updateClass }: Props) {
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [grade, setGrade] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'reviewed' | 'no_submission'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Find class sessions with assigned homework
  const homeworkSessions = classes.filter(cls => !!cls.homeworkFile);

  const getStudentName = (id: string) => {
    const student = students.find(s => s.id === id);
    return student ? student.name : 'Unknown Student';
  };

  const handleSelectClass = (cls: ClassSession) => {
    setSelectedClassId(cls.id);
    setComment(cls.teacherFeedback?.comment || '');
    setGrade(cls.teacherFeedback?.grade || '');
  };

  const handleSaveFeedback = async (cls: ClassSession) => {
    setSubmitting(true);
    try {
      const updatedClass: ClassSession = {
        ...cls,
        teacherFeedback: {
          comment: comment.trim(),
          grade: grade.trim(),
          feedbackAt: new Date().toISOString()
        }
      };
      await updateClass(updatedClass);
    } catch (error) {
      console.error('Error saving feedback:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const getSubmissionStatus = (cls: ClassSession) => {
    if (!cls.studentSubmission) return 'no_submission';
    if (cls.teacherFeedback?.comment || cls.teacherFeedback?.grade) return 'reviewed';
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <BookOpen className="w-7 h-7 text-sky-600" />
            Quản Lý Bài Tập
          </h1>
          <p className="text-slate-500 font-medium mt-1">
            Giao bài, theo dõi lượt tải, và nhận bài làm trực tiếp từ học sinh
          </p>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-sky-50 text-sky-600 rounded-2xl">
            <Paperclip className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-800">{homeworkSessions.length}</div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Bài Đã Giao</div>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-amber-800">
              {homeworkSessions.filter(c => getSubmissionStatus(c) === 'pending').length}
            </div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Chờ Chấm Điểm</div>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-emerald-800">
              {homeworkSessions.filter(c => getSubmissionStatus(c) === 'reviewed').length}
            </div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Đã Phản Hồi</div>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl">
            <HelpCircle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-rose-800">
              {homeworkSessions.filter(c => !c.homeworkDownloaded).length}
            </div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Chưa Tải Bài</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: List of assignments */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 space-y-4">
            {/* Search and Filters */}
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Tìm kiếm học viên, chủ đề..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-100 bg-slate-50/50 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-400 transition-all"
              />

              <div className="flex flex-wrap gap-1 bg-slate-50 p-1 rounded-2xl">
                {[
                  { id: 'all', label: 'Tất cả' },
                  { id: 'pending', label: 'Chờ chấm' },
                  { id: 'reviewed', label: 'Đã chấm' },
                  { id: 'no_submission', label: 'Chưa nộp' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setFilterStatus(tab.id as any)}
                    className={`flex-1 text-center py-1.5 px-2 rounded-xl text-xs font-bold transition-all ${
                      filterStatus === tab.id
                        ? 'bg-white text-sky-700 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* List */}
            <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
              {filteredSessions.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <FileText className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-medium">Không tìm thấy buổi học nào phù hợp</p>
                </div>
              ) : (
                filteredSessions.map(cls => {
                  const isSelected = selectedClassId === cls.id;
                  const status = getSubmissionStatus(cls);
                  return (
                    <button
                      key={cls.id}
                      onClick={() => handleSelectClass(cls)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all flex flex-col gap-2.5 cursor-pointer ${
                        isSelected
                          ? 'border-sky-500 bg-sky-50/25 shadow-sm shadow-sky-100'
                          : 'border-slate-100 hover:bg-slate-50/50 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 w-full">
                        <div>
                          <h4 className="font-extrabold text-slate-800 text-sm">{getStudentName(cls.studentId)}</h4>
                          <p className="text-xs font-bold text-slate-400/90 mt-0.5 flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {new Date(cls.date).toLocaleDateString('vi-VN')} {cls.time ? `• ${cls.time}` : ''}
                          </p>
                        </div>
                        {/* Status pill */}
                        {status === 'pending' && (
                          <span className="px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-100 text-[10px] font-black uppercase text-amber-700 tracking-wider">
                            Chờ chấm
                          </span>
                        )}
                        {status === 'reviewed' && (
                          <span className="px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-100 text-[10px] font-black uppercase text-emerald-700 tracking-wider">
                            Đã chấm
                          </span>
                        )}
                        {status === 'no_submission' && (
                          <span className="px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-100 text-[10px] font-black uppercase text-slate-400 tracking-wider">
                            Chưa nộp
                          </span>
                        )}
                      </div>

                      <div className="w-full">
                        <div className="text-xs font-semibold text-slate-600 line-clamp-1">
                          <span className="font-bold text-slate-400">Chủ đề:</span> {cls.topic}
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-dashed border-slate-100 pt-2 w-full">
                        <span className={`text-[11px] font-bold flex items-center gap-1 ${
                          cls.homeworkDownloaded ? 'text-emerald-600' : 'text-slate-400'
                        }`}>
                          <Download className="w-3 h-3" />
                          {cls.homeworkDownloaded 
                            ? `Đã tải (${cls.homeworkDownloadedAt ? new Date(cls.homeworkDownloadedAt).toLocaleDateString('vi-VN') : 'lần đầu'})`
                            : 'Chưa tải bài tập'
                          }
                        </span>
                        
                        {cls.homeworkFile && (
                          <span className="text-[10px] font-semibold text-slate-400 max-w-[120px] truncate">
                            📎 {cls.homeworkFile.name}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right column: Details and Feedback */}
        <div className="lg:col-span-7">
          {selectedClass ? (
            <motion.div
              layoutId={`detail-${selectedClass.id}`}
              className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <span className="text-xs font-black text-sky-600 uppercase tracking-widest">Chi tiết bài tập</span>
                  <h3 className="text-xl font-extrabold text-slate-800 mt-0.5">{getStudentName(selectedClass.studentId)}</h3>
                  <p className="text-xs font-semibold text-slate-400 mt-1 flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    Buổi học: {new Date(selectedClass.date).toLocaleDateString('vi-VN')} Chủ đề: "{selectedClass.topic}"
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const link = document.createElement('a');
                      link.href = selectedClass.homeworkFile!.data;
                      link.download = selectedClass.homeworkFile!.name;
                      link.click();
                    }}
                    className="px-3.5 py-1.5 text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100/65 border border-sky-100 rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Đề bài gốc
                  </button>
                </div>
              </div>

              {/* Assignment details */}
              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2">Đề bài đã giao:</h4>
                  <div className="bg-slate-50/50 rounded-2xl p-4 border border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-white text-sky-600 rounded-xl border border-sky-100 shadow-sm">
                        <FileText className="w-4 h-4" />
                      </div>
                      <span className="text-sm font-bold text-slate-700">{selectedClass.homeworkFile?.name}</span>
                    </div>
                  </div>
                </div>

                {/* Student answer/submission section */}
                <div>
                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2">Bài nộp của học sinh:</h4>
                  {selectedClass.studentSubmission ? (
                    <div className="space-y-3.5">
                      {selectedClass.studentSubmission.text && (
                        <div className="bg-slate-50/50 rounded-2xl p-4 border border-slate-100 space-y-1">
                          <p className="text-xs font-bold text-slate-400">Câu trả lời / Trình bày bài làm:</p>
                          <div className="text-sm font-medium text-slate-700 whitespace-pre-wrap leading-relaxed">
                            {selectedClass.studentSubmission.text}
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
                                {(selectedClass.studentSubmission.file.size / 1024).toFixed(1)} KB
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const link = document.createElement('a');
                              link.href = selectedClass.studentSubmission!.file!.data;
                              link.download = selectedClass.studentSubmission!.file!.name;
                              link.click();
                            }}
                            className="px-3.5 py-1.5 text-xs font-bold text-emerald-700 bg-white border border-emerald-100 hover:bg-emerald-50/50 rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" /> Tải bài nộp
                          </button>
                        </div>
                      )}

                      <div className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        Đã nộp lúc {new Date(selectedClass.studentSubmission.submittedAt || '').toLocaleString('vi-VN')}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-slate-50/30 border border-slate-100 rounded-2xl p-8 text-center text-slate-400">
                      <HelpCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm font-semibold">Học sinh chưa gửi bài làm cho bài tập này.</p>
                    </div>
                  )}
                </div>

                {/* Grading and feedback panel */}
                <div className="pt-4 border-t border-slate-100 space-y-4">
                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">Đánh giá & Phản hồi của Giáo viên:</h4>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div className="sm:col-span-3 space-y-1.5">
                      <label className="text-xs font-bold text-slate-500">Nhận xét chi tiết</label>
                      <textarea
                        rows={3}
                        placeholder="Viết nhận xét, hướng dẫn hoặc lời khuyên cho học sinh..."
                        value={comment}
                        onChange={e => setComment(e.target.value)}
                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-400 transition-all resize-none"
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
            </motion.div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-12 text-center text-slate-400">
              <FileText className="w-16 h-16 text-slate-200 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-slate-700 mb-1">Chưa chọn bài tập</h3>
              <p className="text-sm font-medium text-slate-400 max-w-sm mx-auto">
                Hãy chọn một bài tập từ danh sách bên trái để xem tiến độ tải bài, câu trả lời và chấm điểm cho học sinh.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
