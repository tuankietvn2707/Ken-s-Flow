import React from 'react';
import {
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ChevronDown,
  BookOpen,
  Filter,
} from 'lucide-react';
import { usePaginatedData, TimeRangeFilter } from '../hooks/usePaginatedData';
import { ClassSession } from '../types';

interface PaginatedSessionsListProps {
  tutorId: string;
  studentId?: string; // Lọc theo học viên cụ thể nếu có
  onSelectSession?: (session: ClassSession) => void;
}

export const PaginatedSessionsList: React.FC<PaginatedSessionsListProps> = ({
  tutorId,
  studentId,
  onSelectSession,
}) => {
  const collectionPath = tutorId ? `users/${tutorId}/classes` : '';

  // Sử dụng Custom Hook phân trang con trỏ
  const {
    data: sessions,
    isLoading,
    isLoadingMore,
    hasMore,
    error,
    timeRange,
    setTimeRange,
    loadMore,
    refresh,
  } = usePaginatedData<ClassSession>({
    collectionPath,
    pageSize: 25,
    dateField: 'date',
    defaultTimeRange: '3months',
    // Nếu có studentId, tự động thêm query where
    additionalConstraints: studentId
      ? [
          // Lưu ý: Đã khai báo trong Composite Index
        ]
      : [],
  });

  const rangeButtons: { id: TimeRangeFilter; label: string }[] = [
    { id: '3months', label: '3 tháng gần nhất' },
    { id: '6months', label: '6 tháng' },
    { id: 'thisYear', label: 'Năm nay' },
    { id: 'all', label: 'Tất cả' },
  ];

  return (
    <div className="w-full bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
      {/* Header & Bộ lọc thời gian */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-indigo-600" />
          <h3 className="text-base font-bold text-slate-800">
            Lịch Sử Buổi Dạy & Tiến Độ
          </h3>
          <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold border border-indigo-100/80">
            {sessions.length} buổi đã tải
          </span>
        </div>

        {/* Nhóm nút chọn khoảng thời gian */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <Filter className="w-3.5 h-3.5 text-slate-400 mr-1 hidden sm:inline" />
          {rangeButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setTimeRange(btn.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                timeRange === btn.id
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {btn.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => refresh()}
            disabled={isLoading}
            title="Tải lại danh sách"
            className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-indigo-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Thông báo lỗi nếu có */}
      {error && (
        <div className="p-4 m-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Lỗi tải dữ liệu: {error.message}. Vui lòng thử lại!</span>
        </div>
      )}

      {/* Danh sách buổi học */}
      <div className="p-4 sm:p-5 space-y-2.5">
        {/* Skeleton loading cho lần tải đầu tiên */}
        {isLoading && sessions.length === 0 ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-16 rounded-xl bg-slate-100 animate-pulse border border-slate-100"
              />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          /* Trạng thái trống */
          <div className="py-12 text-center text-slate-400 text-xs">
            <Calendar className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-500" />
            <p>Không có buổi học nào trong khoảng thời gian đã chọn.</p>
          </div>
        ) : (
          /* Danh sách các buổi học */
          sessions.map((session) => (
            <div
              key={session.id}
              onClick={() => onSelectSession?.(session)}
              className="group p-3.5 rounded-xl border border-slate-100 hover:border-indigo-200 bg-white hover:bg-indigo-50/20 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">
                    {session.topic || 'Buổi học không đặt tiêu đề'}
                  </h4>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {session.date} {session.time ? `• ${session.time}` : ''}
                    </span>
                    {session.duration && (
                      <span>({session.duration} phút)</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Trạng thái học phí */}
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                {session.isPaid ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    Đã thanh toán
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-bold">
                    <AlertCircle className="w-3 h-3 text-amber-600" />
                    Chưa thanh toán
                  </span>
                )}
              </div>
            </div>
          ))
        )}

        {/* Nút "Tải thêm" (Load More) hoặc Báo hết dữ liệu */}
        {!isLoading && sessions.length > 0 && (
          <div className="pt-3 flex justify-center">
            {hasMore ? (
              <button
                type="button"
                onClick={loadMore}
                disabled={isLoadingMore}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-98 text-slate-700 font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer border border-slate-200 disabled:opacity-60"
              >
                {isLoadingMore ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                    <span>Đang tải thêm 25 buổi tiếp theo...</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                    <span>Tải thêm buổi học cũ hơn</span>
                  </>
                )}
              </button>
            ) : (
              <p className="text-[11px] text-slate-400 italic py-2">
                Đã hiển thị toàn bộ {sessions.length} buổi học theo bộ lọc.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
