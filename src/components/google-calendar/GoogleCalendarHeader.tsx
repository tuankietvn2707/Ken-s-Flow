import React from 'react';
import {
  BookOpenCheck,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  UserCheck,
  Wand2,
} from 'lucide-react';
import { formatSyncedTime } from './gcalTypes';

interface GoogleCalendarHeaderProps {
  isChristmasTheme: boolean;
  isNationalDayTheme: boolean;
  weekRangeDisplay: string;
  accessToken: string | null;
  lastSyncedAt: string | null;
  loading: boolean;
  isAiMatching: boolean;
  aiMatchedCount: number;
  unmatchedCount: number;
  totalEventsCount: number;
  matchedCount: number;
  scheduleStats: {
    totalMatched: number;
    confirmedCount: number;
    recordedCount: number;
    pendingConfirmCount: number;
  };
  onOpenAddModal: () => void;
  onSyncOrConnect: () => void;
  onRunAiMatch: () => void;
  onConfirmAllEvents: () => void;
}

export const GoogleCalendarHeader: React.FC<GoogleCalendarHeaderProps> = ({
  isChristmasTheme,
  isNationalDayTheme,
  weekRangeDisplay,
  accessToken,
  lastSyncedAt,
  loading,
  isAiMatching,
  aiMatchedCount,
  unmatchedCount,
  totalEventsCount,
  matchedCount,
  scheduleStats,
  onOpenAddModal,
  onSyncOrConnect,
  onRunAiMatch,
  onConfirmAllEvents,
}) => {
  return (
    <div
      className={`p-3.5 sm:p-7 border-b flex flex-col gap-3.5 sm:gap-5 ${
        isChristmasTheme
          ? 'bg-gradient-to-br from-sky-50/90 via-cyan-50/40 to-white border-sky-100'
          : isNationalDayTheme
          ? 'bg-gradient-to-br from-red-50/80 via-amber-50/30 to-white border-red-100'
          : 'bg-gradient-to-br from-slate-50/90 via-indigo-50/30 to-white border-slate-100'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-start sm:items-center gap-2.5 sm:gap-3.5">
          <div
            className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 border-2 border-b-[4px] shadow-xs ${
              isChristmasTheme
                ? 'bg-gradient-to-br from-sky-500 to-blue-600 text-white border-sky-300 border-b-sky-700'
                : isNationalDayTheme
                ? 'bg-gradient-to-br from-red-600 to-amber-500 text-white border-red-300 border-b-red-800'
                : 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white border-indigo-300 border-b-indigo-800'
            }`}
          >
            <CalendarIcon className="w-5.5 h-5.5 stroke-[2.4]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xl font-black text-slate-800 tracking-tight">Lịch dạy tuần này</h3>
              <span className="text-xs font-extrabold text-slate-600 bg-white px-2.5 py-1 rounded-xl border-2 border-slate-200/90 shadow-2xs">
                {weekRangeDisplay}
              </span>
              {!accessToken && lastSyncedAt && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-50/90 px-2.5 py-1 rounded-xl border border-amber-200/80 select-none">
                  <Clock className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                  <span>Ngoại tuyến ({formatSyncedTime(lastSyncedAt)})</span>
                </span>
              )}
              {accessToken && lastSyncedAt && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50/90 px-2.5 py-1 rounded-xl border border-emerald-200/80 select-none">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                  <span>Đã đồng bộ ({formatSyncedTime(lastSyncedAt)})</span>
                </span>
              )}
              {aiMatchedCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-violet-700 bg-violet-50 px-2.5 py-1 rounded-xl border border-violet-200/80 select-none">
                  <Sparkles className="w-3 h-3 text-violet-500" />
                  <span>AI ghép +{aiMatchedCount} ca</span>
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm font-medium text-slate-500 mt-1">
              Tự động nhận diện thông minh & AI cho cả lớp 1-1 lẫn lớp nhóm (theo tên nhóm hoặc tên thành viên).
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          {accessToken && (
            <button
              onClick={onOpenAddModal}
              className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-white bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 rounded-xl border-2 border-indigo-500 border-b-[4px] border-b-indigo-800 active:border-b-2 active:translate-y-[1px] shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Thêm ca dạy</span>
            </button>
          )}
          {totalEventsCount > 0 && (
            <button
              onClick={onRunAiMatch}
              disabled={isAiMatching || loading}
              className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-violet-700 hover:text-violet-800 bg-violet-50 hover:bg-violet-100 px-3.5 py-2 rounded-xl border-2 border-violet-200 border-b-[4px] border-b-violet-300 active:border-b-2 active:translate-y-[1px] shadow-xs transition-all disabled:opacity-50 cursor-pointer"
              title="Dùng AI phân tích lại toàn bộ sự kiện Google Calendar để nhận diện nhóm và học viên"
            >
              {isAiMatching ? (
                <Loader2 className="w-4 h-4 animate-spin text-violet-600" />
              ) : (
                <Wand2 className="w-4 h-4 text-violet-600" />
              )}
              <span>
                {isAiMatching
                  ? 'Đang quét AI...'
                  : unmatchedCount > 0
                  ? `Nhận diện AI (${unmatchedCount})`
                  : 'Nhận diện AI'}
              </span>
            </button>
          )}
          <button
            onClick={onSyncOrConnect}
            disabled={loading}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-slate-700 hover:text-indigo-700 bg-white hover:bg-slate-50 px-3.5 py-2 rounded-xl border-2 border-slate-200 border-b-[4px] border-b-slate-300 active:border-b-2 active:translate-y-[1px] shadow-xs transition-all disabled:opacity-50 cursor-pointer"
            title={accessToken ? 'Đồng bộ thủ công' : 'Nhấn để đăng nhập Google và đồng bộ lịch học mới'}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-600' : 'text-slate-500'}`} />
            <span>{accessToken ? 'Đồng bộ mới' : 'Đăng nhập & Đồng bộ'}</span>
          </button>
          {matchedCount > 0 && (
            <button
              onClick={onConfirmAllEvents}
              className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 rounded-xl border-2 border-emerald-500 border-b-[4px] border-b-emerald-800 active:border-b-2 active:translate-y-[1px] shadow-xs transition-all cursor-pointer"
              title="Xác nhận tất cả lịch học của tuần này"
            >
              <Check className="w-4 h-4 stroke-[2.8]" />
              <span>Chốt tất cả ({scheduleStats.totalMatched})</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-3 gap-2 sm:gap-3">
        <div className="bg-white/90 rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 border-2 border-slate-200/80 border-b-[3px] sm:border-b-[4px] border-b-slate-300/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1.5 sm:gap-3 shadow-2xs">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[9px] sm:text-[11px] font-extrabold uppercase tracking-wider text-slate-400 truncate">Ca tuần này</p>
              <p className="hidden sm:block text-sm font-extrabold text-slate-700 mt-0.5">Đã lọc theo học viên/nhóm</p>
            </div>
          </div>
          <span className="text-lg sm:text-2xl font-black text-indigo-600 font-display leading-none self-end sm:self-auto">
            {scheduleStats.totalMatched}
          </span>
        </div>

        <div className="bg-white/90 rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 border-2 border-slate-200/80 border-b-[3px] sm:border-b-[4px] border-b-slate-300/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1.5 sm:gap-3 shadow-2xs">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <UserCheck className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[9px] sm:text-[11px] font-extrabold uppercase tracking-wider text-slate-400 truncate">Chốt lịch</p>
              <p className="hidden sm:block text-sm font-extrabold text-slate-700 mt-0.5">
                {scheduleStats.pendingConfirmCount === 0 && scheduleStats.totalMatched > 0
                  ? 'Đã xác nhận toàn bộ'
                  : `Còn ${scheduleStats.pendingConfirmCount} ca chờ xác nhận`}
              </p>
            </div>
          </div>
          <span className="text-lg sm:text-2xl font-black text-emerald-600 font-display leading-none self-end sm:self-auto">
            {scheduleStats.confirmedCount}/{scheduleStats.totalMatched}
          </span>
        </div>

        <div className="bg-white/90 rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 border-2 border-slate-200/80 border-b-[3px] sm:border-b-[4px] border-b-slate-300/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1.5 sm:gap-3 shadow-2xs">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <BookOpenCheck className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[9px] sm:text-[11px] font-extrabold uppercase tracking-wider text-slate-400 truncate">Ghi sổ</p>
              <p className="hidden sm:block text-sm font-extrabold text-slate-700 mt-0.5">Chạm vào thẻ ca học để ghi sổ</p>
            </div>
          </div>
          <span className="text-lg sm:text-2xl font-black text-amber-600 font-display leading-none self-end sm:self-auto">
            {scheduleStats.recordedCount}/{scheduleStats.totalMatched}
          </span>
        </div>
      </div>
    </div>
  );
};
