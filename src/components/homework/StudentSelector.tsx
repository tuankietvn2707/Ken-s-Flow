import {homeworkState,stateLabels,modes} from '../../lib/assessment';
import { quizLabel } from '../../lib/portalHomework';
import { isQuizMarker } from '../../lib/homeworkStorage';
import React from 'react';
import { FileText, Calendar, Search, X } from 'lucide-react';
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

export const StudentSelector = React.memo(function StudentSelector({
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
    <div className="bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300/90 shadow-[0_4px_12px_rgba(0,0,0,0.02)] rounded-[24px] sm:rounded-[32px] p-4 sm:p-5 space-y-4">
      {/* Search and Filters */}
      <div className="space-y-3">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Tìm học viên, chủ đề bài tập..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-9 py-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-400 focus:bg-white transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer border-none bg-transparent"
              title="Xóa tìm kiếm"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-4 gap-1 bg-slate-100/80 p-1 rounded-2xl border border-slate-200/60">
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'pending', label: 'Chờ chấm' },
            { id: 'reviewed', label: 'Đã chấm' },
            { id: 'no_submission', label: 'Chưa nộp' }
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterStatus(tab.id as any)}
              className={`text-center py-1.5 px-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all border-none cursor-pointer truncate ${
                filterStatus === tab.id
                  ? 'bg-white text-sky-700 shadow-xs font-extrabold'
                  : 'bg-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1 custom-scrollbar">
        {filteredSessions.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium">Không tìm thấy bài tập nào phù hợp</p>
          </div>
        ) : (
          filteredSessions.map(cls => {
            const isSelected = selectedClassId === cls.id;
            const quizBytes = isQuizMarker(cls.homeworkQuiz)
              ? cls.homeworkQuiz?.[0].originalBytes : calculateQuizSize(cls.homeworkQuiz);
            const quizInfo = quizLabel(cls) + (quizBytes ? ' - ' + formatFileSize(quizBytes) : '');
            const status = getSubmissionStatus(cls);
            return (
              <button
                key={cls.id}
                type="button"
                onClick={() => handleSelectClass(cls)}
                className={`w-full text-left p-3.5 sm:p-4 rounded-2xl border-2 transition-all flex flex-col gap-2 cursor-pointer ${
                  isSelected
                    ? 'border-sky-500 bg-sky-50/30 shadow-xs'
                    : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50/50 bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <div className="min-w-0">
                    <h4 className="font-extrabold text-slate-800 text-sm truncate">{getStudentName(cls.studentId)}</h4>
                    <p className="text-xs font-bold text-slate-400/90 mt-0.5 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span>{new Date(cls.date).toLocaleDateString('vi-VN')} {cls.time ? `• ${cls.time}` : ''}</span>
                    </p>
                  </div>
                  {/* Status pill */}
                  {status === 'pending' && (
                    <span className="px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200/80 text-[10px] font-black uppercase text-amber-700 tracking-wider shrink-0">
                      Chờ chấm
                    </span>
                  )}
                  {status === 'reviewed' && (
                    <span className="px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200/80 text-[10px] font-black uppercase text-emerald-700 tracking-wider shrink-0">
                      Đã chấm
                    </span>
                  )}
                  {status === 'no_submission' && (
                    <span className="px-2.5 py-1 rounded-xl bg-rose-50/70 border border-rose-200/60 text-[10px] font-black uppercase text-rose-600 tracking-wider shrink-0">
                      {stateLabels[homeworkState(cls)]}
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
                        ? `📝 ${modes[cls.assessment?.mode||"practice"]} (${quizInfo}) & 📎 ${cls.homeworkFile.name} (${formatFileSize(cls.homeworkFile.size, cls.homeworkFile.data)})`
                        : cls.homeworkQuiz && cls.homeworkQuiz.length > 0 
                          ? `📝 ${modes[cls.assessment?.mode||"practice"]} (${quizInfo})`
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
});
