import React from 'react';
import { motion } from 'motion/react';
import { BookOpen, Check, Clock, FileText, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import { ClassSession } from '../../types';

interface ClientHistoryTabProps {
  sortedClasses: ClassSession[];
  paginatedClasses: ClassSession[];
  currentPage: number;
  totalPages: number;
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  downloadingFileId: string | null;
  downloadProgress: number;
  handleDownloadHomework: (cls: ClassSession) => void;
}

export const ClientHistoryTab: React.FC<ClientHistoryTabProps> = ({
  sortedClasses,
  paginatedClasses,
  currentPage,
  totalPages,
  setCurrentPage,
  downloadingFileId,
  downloadProgress,
  handleDownloadHomework,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="bg-white rounded-[32px] shadow-sm border border-slate-100 overflow-hidden"
    >
      <div className="p-8 border-b border-slate-100 bg-slate-50/40">
        <h3 className="font-black text-2xl">
          <span className="bg-gradient-to-r from-sky-500 to-teal-500 bg-clip-text text-transparent">
            Lịch sử dịch vụ
          </span>
        </h3>
        <p className="text-slate-500 text-base mt-2">
          Danh sách chi tiết các buổi làm việc và tài liệu đính kèm.
        </p>
      </div>

      {sortedClasses.length === 0 ? (
        <div className="p-16 text-center">
          <BookOpen className="w-16 h-16 text-slate-200 mx-auto mb-4" />
          <p className="text-slate-500 font-medium text-lg">
            Chưa có lịch sử làm việc nào được ghi nhận.
          </p>
        </div>
      ) : (
        <div className="p-8 md:p-12">
          <div className="relative border-l-2 border-slate-200 ml-4 md:ml-40 my-6 pl-8 space-y-14">
            {paginatedClasses.map((cls) => (
              <div key={cls.id} className="relative group text-left">
                <div className="absolute -left-[39px] top-1.5 flex items-center justify-center">
                  <span
                    className={`w-4 h-4 rounded-full border-4 border-white shadow-sm flex items-center justify-center ${
                      cls.isPaid
                        ? 'bg-emerald-500 ring-4 ring-emerald-50'
                        : 'bg-amber-500 ring-4 ring-amber-50'
                    }`}
                  />
                </div>

                <div className="md:absolute md:right-[calc(100%+48px)] md:top-1.5 md:w-32 text-left md:text-right font-semibold text-xs text-slate-400 mb-3 md:mb-0">
                  <span className="block text-slate-700 font-extrabold text-base md:text-lg">
                    {new Date(cls.date).toLocaleDateString('vi-VN', {
                      day: 'numeric',
                      month: 'numeric',
                    })}
                  </span>
                  <span className="block text-xs uppercase font-black tracking-wider text-slate-400 mt-1">
                    Năm {new Date(cls.date).getFullYear()}
                  </span>
                </div>

                <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 p-8 text-left">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                    <h4 className="font-extrabold text-xl text-slate-800 group-hover:text-sky-600 transition-colors flex items-center gap-2">
                      {cls.type === 'exam_solve' && (
                        <span className="text-[10px] bg-sky-100 text-sky-700 px-2 py-0.5 rounded uppercase tracking-widest font-black shrink-0">
                          Exam Solve
                        </span>
                      )}
                      {cls.topic}
                    </h4>
                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      {cls.isPaid ? (
                        <span className="px-3.5 py-1.5 text-xs font-black bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100 flex items-center gap-1.5">
                          <Check className="w-4 h-4" /> ĐÃ HOÀN THÀNH
                        </span>
                      ) : (
                        <span className="px-3.5 py-1.5 text-xs font-black bg-amber-50 text-amber-600 rounded-lg border border-amber-100 flex items-center gap-1.5">
                          <Clock className="w-4 h-4" /> CHỜ THANH TOÁN
                        </span>
                      )}
                    </div>
                  </div>

                  {cls.homeworkFile && (
                    <div className="mt-6 bg-sky-50/50 border border-sky-100/60 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 overflow-hidden">
                      <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1 w-full">
                        <div className="p-3 bg-white text-sky-600 rounded-xl border border-sky-100 shadow-sm shrink-0">
                          <FileText className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] sm:text-xs font-bold text-sky-600/80 uppercase tracking-widest mb-1 truncate">
                            📁 Tệp đính kèm / Attachment
                          </p>
                          <p className="text-sm sm:text-base font-extrabold text-sky-950 truncate max-w-full">
                            {cls.homeworkFile.name}
                          </p>
                          <p className="text-[10px] sm:text-xs font-semibold text-slate-400 mt-0.5">
                            {(cls.homeworkFile.size / 1024).toFixed(1)} KB •{' '}
                            {cls.homeworkFile.name.split('.').pop()?.toUpperCase()}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={downloadingFileId !== null}
                        onClick={() => handleDownloadHomework(cls)}
                        className={`px-4 sm:px-5 py-2.5 text-xs font-extrabold text-white rounded-xl shadow-sm hover:shadow-md transition-all flex items-center gap-1.5 self-stretch md:self-auto justify-center cursor-pointer shrink-0 border-none relative overflow-hidden ${
                          downloadingFileId === cls.id
                            ? 'bg-sky-700 pointer-events-none'
                            : 'bg-sky-500 hover:bg-sky-600'
                        }`}
                      >
                        {downloadingFileId === cls.id && (
                          <div
                            className="absolute inset-y-0 left-0 bg-sky-500/40 transition-all duration-200"
                            style={{ width: `${downloadProgress}%` }}
                          />
                        )}
                        <span className="relative flex items-center gap-1.5 whitespace-nowrap">
                          {downloadingFileId === cls.id ? (
                            'Đang tải...'
                          ) : (
                            <>
                              <Download className="w-4 h-4" /> Tải tệp đính kèm
                            </>
                          )}
                        </span>
                      </button>
                    </div>
                  )}

                  {cls.teacherFeedback && (
                    <div className="mt-6 bg-emerald-50/40 border border-emerald-100/50 rounded-2xl p-5">
                      <h5 className="text-xs font-black text-emerald-800 uppercase tracking-wider mb-2">
                        Nhận xét của đối tác
                      </h5>
                      <p className="text-sm font-medium text-slate-700 whitespace-pre-wrap pl-1 leading-relaxed">
                        "{cls.teacherFeedback.comment || 'Đã chấm điểm/phê duyệt.'}"
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 pt-6 mt-10">
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-sm font-bold text-slate-500">
                Trang {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
};
