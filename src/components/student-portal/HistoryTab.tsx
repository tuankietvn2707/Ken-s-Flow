import React from 'react';
import { motion } from 'motion/react';
import { Search, BookOpen, Check, Clock, FileText, Paperclip } from 'lucide-react';
import { Student, ClassSession } from '../../types';

interface HistoryTabProps {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  filteredClasses: ClassSession[];
  paginatedClasses: ClassSession[];
  sortedClasses: ClassSession[];
  student: Student;
  showFee: boolean;
  downloadingFileId: string | null;
  handleDownloadHomework: (cls: ClassSession) => void;
  setActivePortalTab: (tab: 'history' | 'homework' | 'payment') => void;
  setSelectedHomeworkId: (id: string | null) => void;
  setCurrentPage: (p: number | ((prev: number) => number)) => void;
}

export const HistoryTab: React.FC<HistoryTabProps> = ({
  searchQuery,
  setSearchQuery,
  filteredClasses,
  paginatedClasses,
  sortedClasses,
  student,
  showFee,
  downloadingFileId,
  handleDownloadHomework,
  setActivePortalTab,
  setSelectedHomeworkId,
  setCurrentPage,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 text-left"
    >
      {/* Search and Filters for History */}
      <div className="bg-white rounded-[32px] p-5 border border-slate-100 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="w-10 h-10 bg-sky-50 text-sky-500 rounded-2xl flex items-center justify-center border border-sky-100">
            <Search className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-extrabold text-slate-800 text-sm uppercase tracking-tight">Tìm kiếm buổi học</h4>
            <p className="text-[10px] text-slate-400 font-bold">Tra cứu nhanh nội dung và ngày học</p>
          </div>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Nhập tên chủ đề hoặc ngày..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all shadow-xs"
          />
        </div>
      </div>

      {filteredClasses.length === 0 ? (
        <div className="bg-white rounded-[32px] p-16 text-center border border-sky-50 shadow-lg shadow-sky-800/5">
          <BookOpen className="w-16 h-16 text-slate-200 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-700 mb-1">Không tìm thấy buổi học nào</h3>
          <p className="text-sm font-medium text-slate-400 max-w-sm mx-auto">
            Bạn có thể thay đổi từ khoá tìm kiếm để tra cứu lại lịch sử học tập nhé.
          </p>
        </div>
      ) : (
        <div className="relative border-l-2 border-dashed border-sky-200 pl-6 ml-4 sm:ml-6 space-y-8 py-2">
          {paginatedClasses.map((cls, idx) => {
            const classIndex = sortedClasses.length - sortedClasses.findIndex(c => c.id === cls.id);
            const isExam = cls.type === 'exam_solve';
            const classPrice = isExam 
              ? (Number(cls.examPrice) || 0) 
              : ((cls.duration !== undefined ? Number(cls.duration) : 1) * (student.fee || 0));

            const weekdayName = (() => {
              const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
              const d = new Date(cls.date);
              return isNaN(d.getTime()) ? 'Lịch học' : days[d.getDay()];
            })();
            
            const displayDate = (() => {
              const d = new Date(cls.date);
              return isNaN(d.getTime()) ? cls.date : d.toLocaleDateString('vi-VN');
            })();

            return (
              <motion.div
                key={cls.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="relative"
              >
                {/* Timeline Dot Indicator */}
                <span className="absolute -left-[35px] top-1 w-6 h-6 rounded-full bg-sky-500 text-white border-4 border-white flex items-center justify-center text-[10px] font-black shadow-md shadow-sky-500/20">
                  {classIndex}
                </span>

                {/* Card Content */}
                <div className="bg-white rounded-[32px] p-5 md:p-6 border border-slate-100 shadow-xs hover:shadow-md transition-all">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-50">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-extrabold text-sky-500 bg-sky-50 border border-sky-100/50 px-2.5 py-1 rounded-full uppercase tracking-wider">
                        {weekdayName} • {displayDate}
                      </span>
                      {isExam && (
                        <span className="text-[9px] font-black text-amber-700 bg-amber-50 border border-amber-100 px-2 py-0.5 rounded uppercase tracking-wider leading-none">
                          Giải đề thi
                        </span>
                      )}
                      {cls.isSupplementary && (
                        <span className="text-[9px] font-black text-sky-700 bg-sky-50 border border-sky-100 px-2 py-0.5 rounded uppercase tracking-wider leading-none">
                          Bổ trợ miễn phí
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 shrink-0 self-start md:self-auto">
                      {cls.isPaid ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-black bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100/60">
                          <Check className="w-3.5 h-3.5" /> Đã đóng phí
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-black bg-rose-50 text-rose-600 rounded-lg border border-rose-100/60">
                          <Clock className="w-3.5 h-3.5" /> Chưa đóng phí
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="py-4 text-left">
                    <h4 className="text-base font-extrabold text-slate-800 leading-snug group-hover:text-sky-500 transition-colors">
                      {cls.topic}
                    </h4>
                    {cls.duration !== undefined && (
                      <p className="text-xs text-slate-400 font-semibold mt-1">
                        Thời lượng học: <strong className="text-slate-600 font-bold">{cls.duration} buổi</strong>
                        {!cls.isSupplementary && (
                          <span className="ml-3">
                            Học phí: <strong className="text-slate-700 font-bold">{showFee ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(classPrice) : '****** ₫'}</strong>
                          </span>
                        )}
                      </p>
                    )}
                  </div>

                  {/* Homework & Quiz actions on the timeline card */}
                  {(cls.homeworkFile || (cls.homeworkQuiz && cls.homeworkQuiz.length > 0)) && (
                    <div className="mt-2 pt-4 border-t border-slate-50 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-500 flex items-center justify-center shadow-xs shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="text-left">
                          <p className="text-xs font-extrabold text-slate-700">Bài tập về nhà đính kèm</p>
                          <p className="text-[10px] font-bold text-slate-400">
                            {cls.homeworkFile ? `Tệp đề bài: ${cls.homeworkFile.name}` : `Hệ thống trắc nghiệm: ${cls.homeworkQuiz?.length} câu`}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {cls.homeworkFile && (
                          <button
                            type="button"
                            disabled={downloadingFileId !== null}
                            onClick={() => handleDownloadHomework(cls)}
                            className="px-3 py-1.5 bg-sky-500 hover:bg-sky-600 disabled:bg-sky-300 text-white text-[10px] font-extrabold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer border-none transition-colors"
                          >
                            {downloadingFileId === cls.id ? (
                              <div className="animate-spin rounded-full h-3 w-3 border-2 border-white/80 border-b-transparent"></div>
                            ) : (
                              <Paperclip className="w-3 h-3" />
                            )}
                            Tải đề bài
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setActivePortalTab('homework');
                            setSelectedHomeworkId(cls.id);
                          }}
                          className="px-3 py-1.5 bg-white hover:bg-sky-50 text-sky-500 border border-sky-200 text-[10px] font-extrabold rounded-lg shadow-xs flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          Làm bài / Xem feedback
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
};
