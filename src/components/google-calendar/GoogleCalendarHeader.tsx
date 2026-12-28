import React from 'react';
import {
  BookOpenCheck,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  Clock,
  Flower2,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  UserCheck,
  Wand2,
} from 'lucide-react';
import { formatSyncedTime } from './gcalTypes';

interface GoogleCalendarHeaderProps {
  isTetTheme?: boolean;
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
  isTetTheme = false,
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
      className={`p-3.5 sm:p-7 border-b flex flex-col gap-3.5 sm:gap-5 relative overflow-hidden ${
        isTetTheme
          ? 'bg-gradient-to-br from-[#fff3d2] via-[#fffaf0] to-[#fffdf8] border-[#ecd1a3]'
          : isChristmasTheme
            ? 'bg-gradient-to-br from-sky-50/90 via-cyan-50/40 to-white border-sky-100'
            : isNationalDayTheme
              ? 'bg-gradient-to-br from-red-50/80 via-amber-50/30 to-white border-red-100'
              : 'bg-gradient-to-br from-slate-50/90 via-indigo-50/30 to-white border-slate-100'
      }`}
    >
      {isTetTheme && (
        <>
          <img
            src="/don-loc/xuan/den-long.svg"
            alt=""
            decoding="async"
            aria-hidden="true"
            className="pointer-events-none select-none absolute -top-2 right-6 w-20 opacity-20 hidden sm:block"
          />
          <img
            src="/don-loc/xuan/mai-vang.svg"
            alt=""
            decoding="async"
            aria-hidden="true"
            className="pointer-events-none select-none absolute -left-5 -top-5 w-24 opacity-20 -rotate-12"
          />
        </>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 relative z-10">
        <div className="flex items-start sm:items-center gap-2.5 sm:gap-3.5">
          <div
            className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 border-2 border-b-[4px] shadow-xs ${
              isTetTheme
                ? 'bg-gradient-to-br from-[#aa291c] via-[#c32b19] to-[#d97706] text-[#fff6d6] border-[#f5c876] border-b-[#7c160e]'
                : isChristmasTheme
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
              <h3 className={`text-xl font-black tracking-tight ${isTetTheme ? 'text-[#8c1d13]' : 'text-slate-800'}`}>
                Lịch dạy tuần này
              </h3>
              {isTetTheme && (
                <span className="inline-flex items-center gap-1 text-[11px] font-black text-[#9b2116] bg-[#fff3d2] px-2.5 py-1 rounded-xl border border-[#e7ae5e] shadow-2xs select-none">
                  <Flower2 className="w-3 h-3 text-[#c32b19]" />
                  <span>Xuân Đinh Mùi 2027</span>
                </span>
              )}
              <span
                className={`text-xs font-extrabold px-2.5 py-1 rounded-xl border-2 shadow-2xs ${
                  isTetTheme
                    ? 'text-[#7c3a25] bg-[#fffdf7] border-[#e7c488]'
                    : 'text-slate-600 bg-white border-slate-200/90'
                }`}
              >
                {weekRangeDisplay}
              </span>
              {!accessToken && lastSyncedAt && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-50/90 px-2.5 py-1 rounded-xl border border-amber-200/80 select-none">
                  <Clock className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                  <span>Ngoại tuyến ({formatSyncedTime(lastSyncedAt)})</span>
                </span>
              )}
              {accessToken && lastSyncedAt && (
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-xl border select-none ${
                    isTetTheme
                      ? 'text-[#146554] bg-[#e1f4e7] border-[#b6dec9]'
                      : 'text-emerald-700 bg-emerald-50/90 border-emerald-200/80'
                  }`}
                >
                  <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${isTetTheme ? 'text-[#146554]' : 'text-emerald-500'}`} />
                  <span>Đã đồng bộ ({formatSyncedTime(lastSyncedAt)})</span>
                </span>
              )}
              {aiMatchedCount > 0 && (
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-xl border select-none ${
                    isTetTheme
                      ? 'text-[#97500e] bg-[#fff0c4] border-[#ecc67c]'
                      : 'text-violet-700 bg-violet-50 border-violet-200/80'
                  }`}
                >
                  <Sparkles className={`w-3 h-3 ${isTetTheme ? 'text-[#c97a16]' : 'text-violet-500'}`} />
                  <span>AI ghép +{aiMatchedCount} ca</span>
                </span>
              )}
            </div>
            <p className={`text-xs sm:text-sm font-medium mt-1 ${isTetTheme ? 'text-[#7c5b44]' : 'text-slate-500'}`}>
              Tự động nhận diện thông minh & AI cho cả lớp 1-1 lẫn lớp nhóm (theo tên nhóm hoặc tên thành viên).
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          {accessToken && (
            <button
              onClick={onOpenAddModal}
              className={`flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-white px-3.5 py-2 rounded-xl border-2 border-b-[4px] active:border-b-2 active:translate-y-[1px] shadow-xs transition-all cursor-pointer ${
                isTetTheme
                  ? 'bg-gradient-to-r from-[#aa291c] to-[#c32b19] hover:from-[#8d1f14] hover:to-[#a82214] text-[#fff6d6] border-[#d44e39] border-b-[#6f120b]'
                  : 'bg-indigo-600 hover:bg-indigo-700 border-indigo-500 border-b-indigo-800'
              }`}
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Thêm ca dạy</span>
            </button>
          )}
          {totalEventsCount > 0 && (
            <button
              onClick={onRunAiMatch}
              disabled={isAiMatching || loading}
              className={`flex items-center gap-1.5 text-xs sm:text-sm font-extrabold px-3.5 py-2 rounded-xl border-2 border-b-[4px] active:border-b-2 active:translate-y-[1px] shadow-xs transition-all disabled:opacity-50 cursor-pointer ${
                isTetTheme
                  ? 'text-[#8e4511] hover:text-[#6f3108] bg-[#fff3d2] hover:bg-[#ffe7b0] border-[#efc87d] border-b-[#d49b42]'
                  : 'text-violet-700 hover:text-violet-800 bg-violet-50 hover:bg-violet-100 border-violet-200 border-b-violet-300'
              }`}
              title="Dùng AI phân tích lại toàn bộ sự kiện Google Calendar để nhận diện nhóm và học viên"
            >
              {isAiMatching ? (
                <Loader2 className={`w-4 h-4 animate-spin ${isTetTheme ? 'text-[#b45309]' : 'text-violet-600'}`} />
              ) : (
                <Wand2 className={`w-4 h-4 ${isTetTheme ? 'text-[#b45309]' : 'text-violet-600'}`} />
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
            className={`flex items-center gap-1.5 text-xs sm:text-sm font-extrabold px-3.5 py-2 rounded-xl border-2 border-b-[4px] active:border-b-2 active:translate-y-[1px] shadow-xs transition-all disabled:opacity-50 cursor-pointer ${
              isTetTheme
                ? 'text-[#74382a] hover:text-[#9b2116] bg-[#fffdf7] hover:bg-[#fff3d6] border-[#e7c488] border-b-[#c99b52]'
                : 'text-slate-700 hover:text-indigo-700 bg-white hover:bg-slate-50 border-slate-200 border-b-slate-300'
            }`}
            title={accessToken ? 'Đồng bộ thủ công' : 'Nhấn để đăng nhập Google và đồng bộ lịch học mới'}
          >
            <RefreshCw
              className={`w-4 h-4 ${
                loading
                  ? isTetTheme
                    ? 'animate-spin text-[#aa291c]'
                    : 'animate-spin text-indigo-600'
                  : isTetTheme
                    ? 'text-[#aa291c]'
                    : 'text-slate-500'
              }`}
            />
            <span>{accessToken ? 'Đồng bộ mới' : 'Đăng nhập & Đồng bộ'}</span>
          </button>
          {matchedCount > 0 && (
            <button
              onClick={onConfirmAllEvents}
              className={`flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-white px-3.5 py-2 rounded-xl border-2 border-b-[4px] active:border-b-2 active:translate-y-[1px] shadow-xs transition-all cursor-pointer ${
                isTetTheme
                  ? 'bg-[#146554] hover:bg-[#0f5143] border-[#258a74] border-b-[#0a3a30]'
                  : 'bg-emerald-600 hover:bg-emerald-700 border-emerald-500 border-b-emerald-800'
              }`}
              title="Xác nhận tất cả lịch học của tuần này"
            >
              <Check className="w-4 h-4 stroke-[2.8]" />
              <span>Chốt tất cả ({scheduleStats.totalMatched})</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-3 gap-2 sm:gap-3 relative z-10">
        <div
          className={`rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 border-2 border-b-[3px] sm:border-b-[4px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1.5 sm:gap-3 shadow-2xs ${
            isTetTheme
              ? 'bg-[#fffdf7]/95 border-[#ead0a4] border-b-[#d4ab6a]'
              : 'bg-white/90 border-slate-200/80 border-b-slate-300/90'
          }`}
        >
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <div
              className={`w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl border flex items-center justify-center shrink-0 ${
                isTetTheme
                  ? 'bg-[#ffe4d8] border-[#f6b79f] text-[#aa291c]'
                  : 'bg-indigo-50 border-indigo-100 text-indigo-600'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <p className={`text-[9px] sm:text-[11px] font-extrabold uppercase tracking-wider truncate ${isTetTheme ? 'text-[#9b5b3c]' : 'text-slate-400'}`}>
                Ca tuần này
              </p>
              <p className={`hidden sm:block text-sm font-extrabold mt-0.5 ${isTetTheme ? 'text-[#613324]' : 'text-slate-700'}`}>
                Đã lọc theo học viên/nhóm
              </p>
            </div>
          </div>
          <span className={`text-lg sm:text-2xl font-black font-display leading-none self-end sm:self-auto ${isTetTheme ? 'text-[#aa291c]' : 'text-indigo-600'}`}>
            {scheduleStats.totalMatched}
          </span>
        </div>

        <div
          className={`rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 border-2 border-b-[3px] sm:border-b-[4px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1.5 sm:gap-3 shadow-2xs ${
            isTetTheme
              ? 'bg-[#fffdf7]/95 border-[#ead0a4] border-b-[#d4ab6a]'
              : 'bg-white/90 border-slate-200/80 border-b-slate-300/90'
          }`}
        >
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <div
              className={`w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl border flex items-center justify-center shrink-0 ${
                isTetTheme
                  ? 'bg-[#e1f4e7] border-[#b6dec9] text-[#146554]'
                  : 'bg-emerald-50 border-emerald-100 text-emerald-600'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <p className={`text-[9px] sm:text-[11px] font-extrabold uppercase tracking-wider truncate ${isTetTheme ? 'text-[#9b5b3c]' : 'text-slate-400'}`}>
                Chốt lịch
              </p>
              <p className={`hidden sm:block text-sm font-extrabold mt-0.5 ${isTetTheme ? 'text-[#613324]' : 'text-slate-700'}`}>
                {scheduleStats.pendingConfirmCount === 0 && scheduleStats.totalMatched > 0
                  ? 'Đã xác nhận toàn bộ'
                  : `Còn ${scheduleStats.pendingConfirmCount} ca chờ xác nhận`}
              </p>
            </div>
          </div>
          <span className={`text-lg sm:text-2xl font-black font-display leading-none self-end sm:self-auto ${isTetTheme ? 'text-[#146554]' : 'text-emerald-600'}`}>
            {scheduleStats.confirmedCount}/{scheduleStats.totalMatched}
          </span>
        </div>

        <div
          className={`rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 border-2 border-b-[3px] sm:border-b-[4px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1.5 sm:gap-3 shadow-2xs ${
            isTetTheme
              ? 'bg-[#fffdf7]/95 border-[#ead0a4] border-b-[#d4ab6a]'
              : 'bg-white/90 border-slate-200/80 border-b-slate-300/90'
          }`}
        >
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <div
              className={`w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl border flex items-center justify-center shrink-0 ${
                isTetTheme
                  ? 'bg-[#fff0c4] border-[#f0ce82] text-[#97500e]'
                  : 'bg-amber-50 border-amber-100 text-amber-600'
              }`}
            >
              <BookOpenCheck className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <p className={`text-[9px] sm:text-[11px] font-extrabold uppercase tracking-wider truncate ${isTetTheme ? 'text-[#9b5b3c]' : 'text-slate-400'}`}>
                Ghi sổ
              </p>
              <p className={`hidden sm:block text-sm font-extrabold mt-0.5 ${isTetTheme ? 'text-[#613324]' : 'text-slate-700'}`}>
                Chạm vào thẻ ca học để ghi sổ
              </p>
            </div>
          </div>
          <span className={`text-lg sm:text-2xl font-black font-display leading-none self-end sm:self-auto ${isTetTheme ? 'text-[#b45309]' : 'text-amber-600'}`}>
            {scheduleStats.recordedCount}/{scheduleStats.totalMatched}
          </span>
        </div>
      </div>
    </div>
  );
};
