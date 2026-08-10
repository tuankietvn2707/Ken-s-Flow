import React from 'react';
import { FileText, Calendar } from 'lucide-react';
import { ClassSession } from '../../types';
import { formatFileSize, calculateQuizSize } from '../../lib/utils';

interface StudentSelectorProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filterStatus: 'all' | 'pending' | 'reviewed' | 'no_submission';
  setFilterStatus: (status: 'all' | 'pending' | 'reviewed' | 'no_submission') => void;
  filteredSessions: ClassSession[];
  selectedClassId: string | null;
  handleSelectClass: (cls: ClassSession) => void;
  getSubmissionStatus: (cls: ClassSession) => 'pending' | 'reviewed' | 'no_submission';
  getStudentName: (studentId: string) => string;
}

export function StudentSelector({
  searchQuery,
  setSearchQuery,
  filterStatus,
  setFilterStatus,
  filteredSessions,
  selectedClassId,
  handleSelectClass,
  getSubmissionStatus,
  getStudentName,
}: StudentSelectorProps) {
  return (
    <div className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300/90 shadow-[0_4px_12px_rgba(0,0,0,0.02)] rounded-[32px] p-5 space-y-4">
      {/* Search and Filters */}
      <div className="space-y-3">
        <input
          type="text"
          placeholder="Search students, topics..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="w-full px-4 py-2.5 rounded-2xl border border-slate-100 bg-slate-50/50 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-400 transition-all"
        />

        <div className="flex flex-wrap gap-1 bg-slate-50 p-1 rounded-2xl">
          {[
            { id: 'all', label: 'All' },
            { id: 'pending', label: 'Pending' },
            { id: 'reviewed', label: 'Graded' },
            { id: 'no_submission', label: 'Not Submitted' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilterStatus(tab.id as any)}
              className={`flex-1 text-center py-1.5 px-2 rounded-xl text-xs font-bold transition-all border-none bg-transparent cursor-pointer ${
                filterStatus === tab.id
                  ? 'bg-white text-sky-700 shadow-sm font-extrabold'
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

                {(cls.homeworkFile || (cls.homeworkQuiz && cls.homeworkQuiz.length > 0)) && (
                  <div className="flex items-center justify-between border-t border-dashed border-slate-100 pt-2 w-full">
                    <span className="text-[10px] font-semibold text-slate-500 flex items-center gap-1 flex-wrap">
                      {cls.homeworkQuiz && cls.homeworkQuiz.length > 0 && cls.homeworkFile 
                        ? `📝 Trắc nghiệm (${cls.homeworkQuiz.length} câu - ${formatFileSize(calculateQuizSize(cls.homeworkQuiz))}) & 📎 ${cls.homeworkFile.name} (${formatFileSize(cls.homeworkFile.size, cls.homeworkFile.data)})` 
                        : cls.homeworkQuiz && cls.homeworkQuiz.length > 0 
                          ? `📝 Trắc nghiệm (${cls.homeworkQuiz.length} câu - ${formatFileSize(calculateQuizSize(cls.homeworkQuiz))})` 
                          : `📎 ${cls.homeworkFile?.name} (${formatFileSize(cls.homeworkFile?.size, cls.homeworkFile?.data)})`}
                    </span>
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
