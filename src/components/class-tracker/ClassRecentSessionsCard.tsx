import React from 'react';
import { motion } from 'motion/react';
import { Calendar, CheckCircle2, Users, Search, X, RotateCcw } from 'lucide-react';
import { ClassSession } from '../../types';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { soundEffects } from '../../utils/soundEffects';
import { ClassSessionCard } from './ClassSessionCard';

interface ClassRecentSessionsCardProps {
  sortedClasses: ClassSession[];
  paginatedClasses: ClassSession[];
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  filterMonth: string;
  setFilterMonth: (val: string) => void;
  filterYear: string;
  setFilterYear: (val: string) => void;
  availableYears: string[];
  statusFilter: 'all' | 'unpaid' | 'paid' | 'group' | 'exam';
  setStatusFilter: (val: 'all' | 'unpaid' | 'paid' | 'group' | 'exam') => void;
  filterCounts: {
    all: number;
    unpaid: number;
    paid: number;
    group: number;
    exam: number;
  };
  currentPage: number;
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  itemsPerPage: number;
  totalPages: number;
  getStudentName: (id: string, cls?: ClassSession) => string;
  getStudentRole: (id: string) => 'student' | 'client' | undefined;
  onEdit: (cls: ClassSession) => void;
  onDelete: (id: string) => void;
}

export const ClassRecentSessionsCard: React.FC<ClassRecentSessionsCardProps> = ({
  sortedClasses,
  paginatedClasses,
  searchQuery,
  setSearchQuery,
  filterMonth,
  setFilterMonth,
  filterYear,
  setFilterYear,
  availableYears,
  statusFilter,
  setStatusFilter,
  filterCounts,
  currentPage,
  setCurrentPage,
  itemsPerPage,
  totalPages,
  getStudentName,
  getStudentRole,
  onEdit,
  onDelete,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.2 }}
      className="bg-white border-2 border-slate-200 border-b-[10px] border-b-slate-300/90 shadow-[0_8px_24px_rgba(0,0,0,0.02)] rounded-[32px] overflow-hidden relative"
    >
      <div className="bg-noise rounded-[32px]"></div>
      <div className="flex flex-col relative z-10">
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
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-sky-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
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
                {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
                  <option key={month} value={month.toString()}>
                    Tháng {month}
                  </option>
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
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </div>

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
            paginatedClasses.map((cls) => (
              <ClassSessionCard
                key={cls.id}
                cls={cls}
                studentName={getStudentName(cls.studentId, cls)}
                studentRole={getStudentRole(cls.studentId)}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))
          )}
        </div>

        {totalPages > 1 && (
          <div className="px-8 py-4 border-t border-sky-50 flex items-center justify-between bg-white/80 backdrop-blur-xl rounded-b-3xl">
            <span className="text-sm font-medium text-sky-900/60">
              Showing {(currentPage - 1) * itemsPerPage + 1} -{' '}
              {Math.min(currentPage * itemsPerPage, sortedClasses.length)} of {sortedClasses.length}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="rounded-xl border-sky-100 text-sky-700 hover:bg-sky-50"
                size="sm"
              >
                Previous
              </Button>
              <div className="flex bg-white shadow-sm border border-sky-100 rounded-xl overflow-hidden font-medium text-sm">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`px-3 py-1.5 transition-colors ${
                      currentPage === page
                        ? 'bg-sky-500 text-white font-bold'
                        : 'text-sky-700 hover:bg-sky-50'
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>
              <Button
                variant="outline"
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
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
  );
};
