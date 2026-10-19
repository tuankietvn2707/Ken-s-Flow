import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, BookOpen, FileText, Search, ShieldCheck, DollarSign, Activity, Palette,
  CalendarCheck, CalendarRange, Clock, ArrowRight, Lock, Timer, Sparkles, Info,
  Target, AlertCircle, CheckCircle2, Zap, ChevronDown, ChevronUp, Download, Send,
  Check, Play, Award, RotateCcw, HelpCircle, Star, Paperclip, Mic
} from 'lucide-react';
import { SparkleIcon } from '../SparkleIcon';
import { DefaultAvatar } from '../ui/DefaultAvatar';
import { Student, ClassSession } from '../../types';
import { BookingSystemConfig, TimeSlot } from '../../types/booking';
import { BookingWindowInfo } from '../../utils/bookingScheduleUtils';
import NationalDayThemeBanner, { SharpStar, NationalDaySubStyle } from '../dashboard/NationalDayThemeBanner';
import { downloadBase64File } from '../../lib/utils';
import { getHomeworkStatusText } from './HomeworkTab';

interface DashboardTabProps {
  student: Student | null;
  studentId: string;
  studentFullName: string;
  setShowWeeklyScheduleModal: (show: boolean) => void;
  getWeekStart: (date: Date) => string;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  setCurrentPage: (page: number) => void;
  setActivePortalTab: (tab: 'home' | 'booking' | 'history' | 'homework' | 'payment' | 'profile') => void;
  onStartHomework?: (cls: ClassSession, type: 'file' | 'quiz') => void;
  homeworkSessions: ClassSession[];
  classes?: ClassSession[];
  formatVND: (amount: number) => string;
  isNationalDayTheme?: boolean;
  subStyle?: NationalDaySubStyle;
  onChangeSubStyle?: (style: NationalDaySubStyle) => void;
  onOpenThemeSettings?: () => void;
  bookingConfig?: BookingSystemConfig;
  bookingWindow?: BookingWindowInfo;
  studentBookedSlots?: TimeSlot[];
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  student,
  studentId,
  studentFullName,
  setShowWeeklyScheduleModal,
  getWeekStart,
  searchQuery,
  setSearchQuery,
  setCurrentPage,
  setActivePortalTab,
  onStartHomework,
  homeworkSessions,
  classes = [],
  formatVND,
  isNationalDayTheme = false,
  subStyle = 'classic-red',
  onChangeSubStyle,
  onOpenThemeSettings,
  bookingConfig,
  bookingWindow,
  studentBookedSlots = []
}) => {
  const currentWeekStart = getWeekStart(new Date());
  const computedNextWeekStart = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return getWeekStart(d);
  })();
  const targetWeekStart = bookingWindow?.targetWeek?.startDateStr || computedNextWeekStart;
  const isTargetWeekAvailable = Boolean(
    (targetWeekStart && targetWeekStart !== currentWeekStart) ||
    bookingConfig?.mode === 'manual_open_next'
  );

  // Mặc định luôn là Tuần Hiện Tại để học viên/giáo viên vào luôn nhìn thấy lịch học tuần này
  const [scheduleWeekFilter, setScheduleWeekFilter] = React.useState<'current' | 'target'>('current');

  // Tổng số buổi đã đồng hành cùng giáo viên
  const totalSessionsCount = classes?.length || 0;

  // Trạng thái mở rộng danh sách câu hỏi cho từng bài tập trên trang chủ
  const [expandedQuizClassIds, setExpandedQuizClassIds] = useState<Record<string, boolean>>({});

  // Thống kê bài tập về nhà đồng bộ
  const pendingHomeworkCount = useMemo(() => {
    return homeworkSessions.filter(c => {
      const isQuizDone = !!c.studentQuizSubmission && !c.studentQuizSubmission.isDraft;
      const isFileDone = !!c.studentSubmission && !c.studentSubmission.isDraft;
      const hasQuiz = !!c.homeworkQuiz && c.homeworkQuiz.length > 0;
      const hasFile = !!c.homeworkFile;
      if (hasQuiz && hasFile) return !(isQuizDone && isFileDone);
      if (hasQuiz) return !isQuizDone;
      if (hasFile) return !isFileDone;
      return !(isQuizDone || isFileDone);
    }).length;
  }, [homeworkSessions]);

  const nearestHomework = useMemo(() => {
    const pending = homeworkSessions.filter(c => {
      const isQuizDone = !!c.studentQuizSubmission && !c.studentQuizSubmission.isDraft;
      const isFileDone = !!c.studentSubmission && !c.studentSubmission.isDraft;
      const hasQuiz = !!c.homeworkQuiz && c.homeworkQuiz.length > 0;
      const hasFile = !!c.homeworkFile;
      if (hasQuiz && hasFile) return !(isQuizDone && isFileDone);
      if (hasQuiz) return !isQuizDone;
      if (hasFile) return !isFileDone;
      return !(isQuizDone || isFileDone);
    });
    if (pending.length === 0) return null;
    return [...pending].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0];
  }, [homeworkSessions]);

  const formattedDeadline = useMemo(() => {
    if (!nearestHomework) return 'Đã nộp tất cả!';
    const d = new Date(nearestHomework.date);
    if (isNaN(d.getTime())) return nearestHomework.date;
    const dayNames = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
    const dayName = dayNames[d.getDay()] || '';
    const dateStr = `${d.getDate()}/${d.getMonth() + 1}`;
    return `${dayName}, ${dateStr}`;
  }, [nearestHomework]);

  // Hệ thống cấp độ & điểm XP tích lũy (Thay thế Streak đơn điệu)
  const currentXP = useMemo(() => {
    if (typeof student?.xp === 'number' && student.xp > 0) return student.xp;
    // Tính toán XP thực tế: Level 2 - Explorer mặc định ~350 XP
    const sessionBonus = totalSessionsCount * 20;
    const homeworkBonus = homeworkSessions.filter(c => c.studentSubmission || c.studentQuizSubmission).length * 35;
    return Math.max(350, Math.min(2800, 200 + sessionBonus + homeworkBonus));
  }, [student?.xp, totalSessionsCount, homeworkSessions]);

  const levelInfo = useMemo(() => {
    const levels = [
      { level: 1, title: 'Starter', minXP: 0, nextXP: 200 },
      { level: 2, title: 'Explorer', minXP: 200, nextXP: 500 },
      { level: 3, title: 'Achiever', minXP: 500, nextXP: 1000 },
      { level: 4, title: 'Scholar', minXP: 1000, nextXP: 2000 },
      { level: 5, title: 'Master', minXP: 2000, nextXP: 3500 },
    ];
    const current = levels.find(l => currentXP >= l.minXP && currentXP < l.nextXP) || levels[levels.length - 1];
    const prevXP = current.minXP;
    const targetXP = current.nextXP;
    const progressXP = Math.max(0, currentXP - prevXP);
    const rangeXP = targetXP - prevXP;
    const percent = Math.min(100, Math.max(12, Math.round((progressXP / rangeXP) * 100)));
    return {
      levelNum: current.level,
      title: current.title,
      currentXP,
      nextXP: targetXP,
      percent,
      label: `Level ${current.level} - ${current.title}`
    };
  }, [currentXP]);

  // Lời nhắn / Lời khen gần nhất từ giáo viên (Teacher's Note)
  const latestTeacherComment = useMemo(() => {
    if (classes && classes.length > 0) {
      const sessionWithFeedback = classes.find(c => c.strengths && c.strengths.trim().length > 0);
      if (sessionWithFeedback?.strengths) {
        return sessionWithFeedback.strengths.trim();
      }
    }
    if (student?.notes && student.notes.trim().length > 0) {
      return student.notes.trim();
    }
    return 'Em tiếp thu bài học rất nhanh, luôn chủ động đặt câu hỏi và hoàn thành bài tập đúng hạn. Tiếp tục phát huy nhé! 🌟';
  }, [classes, student?.notes]);

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* 0. NATIONAL DAY THEME BANNER (HỌC VIÊN) */}
      {isNationalDayTheme && (
        <div className="space-y-3">
          <NationalDayThemeBanner 
            subStyle={subStyle} 
            onChangeSubStyle={onChangeSubStyle} 
            onOpenThemeSettings={onOpenThemeSettings} 
          />

          {/* SubStyle selector bar in Dashboard for Student */}
          <div className="flex items-center justify-between bg-red-950/80 backdrop-blur-md border border-[#ffc107]/40 px-4 py-2.5 rounded-2xl shadow-md">
            <div className="flex items-center gap-2">
              <SharpStar className="w-4 h-4 text-[#ffff00] fill-[#ffff00] animate-pulse" />
              <span className="text-xs font-black text-white uppercase tracking-wider">Tùy chỉnh kiểu 2/9:</span>
            </div>
            <div className="flex items-center gap-1.5">
              {[
                { id: 'classic-red', label: 'Cổ điển' },
                { id: 'crimson-gold', label: 'Đỏ nhung' },
                { id: 'clean-white', label: 'Trắng đỏ' }
              ].map(st => (
                <button
                  key={st.id}
                  onClick={() => onChangeSubStyle && onChangeSubStyle(st.id as NationalDaySubStyle)}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-xl transition-all cursor-pointer border ${
                    subStyle === st.id 
                      ? 'bg-[#ffff00] text-[#da251d] border-[#ffc107] font-black shadow-xs' 
                      : 'bg-red-900/60 text-amber-200 border-red-700/50 hover:bg-red-800'
                  }`}
                >
                  {st.label}
                </button>
              ))}
              {onOpenThemeSettings && (
                <button
                  onClick={onOpenThemeSettings}
                  className="p-1.5 bg-[#ffff00] text-[#da251d] hover:bg-yellow-300 rounded-xl transition-all cursor-pointer border border-[#ffc107] ml-1"
                  title="Cài đặt Theme"
                >
                  <Palette className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* A. WELCOME GREETING BANNER & LEVEL PROGRESS & TEACHER'S NOTE */}
      {isNationalDayTheme ? (
        <div className="bg-gradient-to-r from-red-950 via-red-900 to-amber-950 rounded-[22px] sm:rounded-[28px] p-4 sm:p-6 text-white shadow-xl relative overflow-hidden space-y-3 sm:space-y-4 border-2 border-[#ffc107]/60 border-b-[6px] sm:border-b-[8px] border-b-[#ffc107]/90 hover:-translate-y-0.5 transition-all duration-300">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#ffff00]/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-red-600/20 rounded-full blur-xl -ml-6 -mb-6 pointer-events-none" />
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 relative z-10">
            <div className="shrink-0 bg-[#ffff00]/20 p-3.5 rounded-2xl border-2 border-[#ffc107]/60 shadow-inner flex items-center justify-center">
              <SharpStar className="w-8 h-8 text-[#ffff00] fill-[#ffff00] animate-pulse" />
            </div>
            <div className="flex-1 space-y-1">
              <h3 className="text-xl sm:text-2xl font-black tracking-tight text-[#ffff00] drop-shadow-md">
                {`Chào mừng ${studentFullName || student?.name || 'học viên'} quay trở lại! ✨`}
              </h3>
              <p className="text-xs sm:text-sm font-medium text-amber-100/90 leading-relaxed">
                Hăng hái thi đua học tập tốt, hoàn thành bài tập xuất sắc và gặt hái nhiều kết quả rực rỡ nhé!
              </p>
            </div>
          </div>

          {/* Level Progress */}
          <div className="bg-red-950/70 backdrop-blur-md rounded-2xl p-4 border border-[#ffc107]/30 shadow-inner space-y-2 relative z-10">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-xl bg-[#ffff00] text-red-950 flex items-center justify-center text-xs font-black shadow-xs">
                  L{levelInfo.levelNum}
                </span>
                <span className="text-sm font-black text-[#ffff00]">
                  {levelInfo.label}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-black text-amber-200 bg-red-900/80 px-2.5 py-1 rounded-full border border-red-700/50">
                <Zap className="w-3.5 h-3.5 fill-[#ffff00] text-[#ffff00]" />
                <span>{levelInfo.currentXP} / {levelInfo.nextXP} XP</span>
              </div>
            </div>
            
            {/* Soft progress bar */}
            <div className="w-full bg-red-950/80 h-2.5 rounded-full overflow-hidden p-0.5 border border-red-800/60">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${levelInfo.percent}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-[#ffff00] shadow-xs"
              />
            </div>
          </div>

          {/* Teacher's Note (Warm Pastel Card) */}
          <div className="bg-amber-100/10 backdrop-blur-md border border-[#ffc107]/40 rounded-2xl p-3.5 flex items-start gap-3 shadow-xs relative z-10">
            <div className="w-8 h-8 rounded-xl bg-[#ffff00]/20 text-[#ffff00] flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-200">
                  Teacher's Note • Lời khen gần nhất
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#ffff00]"></span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-amber-100 leading-relaxed italic">
                "{latestTeacherComment}"
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-gradient-to-br from-white via-sky-50/60 to-emerald-50/40 rounded-[22px] sm:rounded-[28px] p-4 sm:p-7 text-slate-800 shadow-sm relative overflow-hidden space-y-3 sm:space-y-4 border-2 border-slate-200/90 border-b-[5px] sm:border-b-[6px] border-b-slate-300 hover:-translate-y-0.5 transition-all duration-300">
          {/* Subtle background decoration */}
          <div className="absolute top-0 right-0 w-40 h-40 bg-sky-200/20 rounded-full blur-3xl -mr-12 -mt-12 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-emerald-200/20 rounded-full blur-2xl -ml-8 -mb-8 pointer-events-none" />
          
          <div className="flex flex-row items-center gap-3 sm:gap-4 relative z-10">
            <div className="shrink-0 bg-gradient-to-tr from-sky-100 to-indigo-100 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border border-sky-200/60 shadow-xs text-2xl sm:text-3xl flex items-center justify-center">
              🎓
            </div>
            <div className="flex-1 space-y-0.5 sm:space-y-1">
              <h3 className="text-base sm:text-2xl font-black tracking-tight text-slate-900 font-display leading-snug">
                {`Chào mừng ${studentFullName || student?.name || 'học viên'} quay trở lại! ✨`}
              </h3>
              <p className="text-xs sm:text-sm font-medium text-slate-500 leading-relaxed">
                Chúc bạn có một ngày học tập thật hứng khởi và đạt nhiều tiến bộ mới!
              </p>
            </div>
          </div>

          {/* Level Progress (Cấp bậc tích lũy) */}
          <div className="bg-white/85 backdrop-blur-sm rounded-2xl p-4 border border-slate-200/70 shadow-xs space-y-2.5 relative z-10">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 text-white flex items-center justify-center text-xs font-black shadow-xs">
                  L{levelInfo.levelNum}
                </span>
                <span className="text-sm font-black text-slate-800">
                  {levelInfo.label}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-600 bg-indigo-50/80 px-2.5 py-1 rounded-full border border-indigo-100/80 shadow-2xs">
                <Zap className="w-3.5 h-3.5 fill-indigo-500 text-indigo-500" />
                <span>{levelInfo.currentXP} / {levelInfo.nextXP} XP</span>
              </div>
            </div>
            
            {/* Soft rounded progress bar */}
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-200/60">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${levelInfo.percent}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-indigo-500 to-emerald-400 shadow-xs"
              />
            </div>
          </div>

          {/* Teacher's Note (Lời khen gần nhất từ giáo viên trong khung bo tròn pastel ấm áp) */}
          <div className="bg-amber-50/90 border border-amber-200/80 rounded-2xl p-4 flex items-start gap-3 shadow-xs relative z-10">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
              <Sparkles className="w-4 h-4 text-amber-600" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-800">
                  Teacher's Note • Lời khen gần nhất
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-amber-950/90 leading-relaxed italic">
                "{latestTeacherComment}"
              </p>
            </div>
          </div>
        </div>
      )}

      {/* A.1 CỔNG ĐĂNG KÝ LỊCH HỌC TỰ PHỤC VỤ (REAL-TIME LIVE BOOKING STATUS BANNER) */}
      {bookingWindow && (
        <div
          className={`rounded-[22px] sm:rounded-[28px] p-4 sm:p-6 border-2 border-b-[5px] sm:border-b-[6px] shadow-sm transition-all relative overflow-hidden ${
            bookingWindow.isOpen
              ? isNationalDayTheme
                ? 'bg-gradient-to-br from-red-950/90 via-red-900/80 to-amber-950/90 border-[#ffc107]/70 border-b-[#ffc107] text-white shadow-xl'
                : 'bg-gradient-to-br from-white via-emerald-50/30 to-teal-50/40 border-emerald-300/80 border-b-emerald-400 text-slate-900 shadow-sm'
              : isNationalDayTheme
                ? 'bg-gradient-to-br from-red-950/70 via-red-900/60 to-slate-950/80 border-red-800/60 border-b-red-950 text-white shadow-md'
                : 'bg-gradient-to-br from-slate-50 via-slate-100/60 to-slate-100 border-slate-200 border-b-slate-300 text-slate-800'
          }`}
        >
          {/* Header & Status Indicator + Countdown Timer */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                  bookingWindow.isOpen
                    ? isNationalDayTheme
                      ? 'bg-[#ffff00] text-[#da251d] shadow-sm'
                      : 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-amber-500 text-white shadow-xs'
                }`}
              >
                {bookingWindow.isOpen ? (
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-current"></span>
                  </span>
                ) : (
                  <Lock className="w-3 h-3" />
                )}
                <span>{bookingWindow.statusBadge}</span>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                  isNationalDayTheme
                    ? 'bg-red-900/70 text-amber-200 border border-[#ffc107]/40'
                    : 'bg-white text-slate-700 border border-slate-200 shadow-xs'
                }`}
              >
                <CalendarRange className="w-3.5 h-3.5 text-emerald-600" />
                <span>{bookingWindow.targetWeek.label}</span>
              </span>
            </div>

            {/* Countdown Badge với hiệu ứng nhịp thở nhẹ (subtle pulse) */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900 text-white shadow-md border border-slate-700/60 animate-[pulse_3s_ease-in-out_infinite] self-start sm:self-auto">
              <span className="relative flex h-2 w-2">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${bookingWindow.isOpen ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
                <span className={`relative inline-flex rounded-full h-2 w-2 ${bookingWindow.isOpen ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
              </span>
              <span className="text-[11px] font-bold text-slate-300">
                {bookingWindow.isOpen ? 'Chốt ca sau:' : 'Mở cổng sau:'}
              </span>
              <span className="text-xs font-mono font-black text-emerald-400 tracking-wider">
                {bookingWindow.formattedCountdown}
              </span>
            </div>
          </div>

          {/* Clean Content Area (Không lặp lại câu từ thừa) */}
          <div className="space-y-1.5 mb-5">
            <h3 className={`text-base sm:text-lg font-black tracking-tight flex items-center gap-2 ${
              isNationalDayTheme ? 'text-[#ffff00]' : 'text-slate-900'
            }`}>
              <CalendarCheck className={`w-5 h-5 ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-emerald-600'}`} />
              <span>Đăng Ký Lịch Học Tuần {bookingWindow.targetWeek.weekNumber} (Năm 2026)</span>
            </h3>
            <p className={`text-xs sm:text-sm font-medium leading-relaxed ${
              isNationalDayTheme ? 'text-amber-100/90' : 'text-slate-600'
            }`}>
              {bookingWindow.isOpen 
                ? 'Cổng đăng ký đang mở. Hãy lựa chọn các khung giờ học phù hợp nhất với bạn trước khi chốt lịch!'
                : 'Cổng đăng ký hiện đang đóng. Bạn có thể xem trước danh sách các ca học để chuẩn bị.'}
            </p>
          </div>

          {/* Action Row with 3D Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1 border-t border-slate-100">
            <span className={`text-xs font-semibold ${
              isNationalDayTheme ? 'text-amber-200/80' : 'text-slate-500'
            }`}>
              {studentBookedSlots.length > 0 
                ? `Bạn đã đăng ký ${studentBookedSlots.length} ca học trong tuần này.`
                : 'Chưa có ca học nào được đăng ký trong tuần.'}
            </span>

            <button
              onClick={() => {
                setActivePortalTab('booking');
                setCurrentPage(1);
              }}
              className={`w-full sm:w-auto px-6 py-3 rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2.5 transition-all cursor-pointer shadow-md hover:-translate-y-0.5 active:translate-y-1 ${
                bookingWindow.isOpen
                  ? isNationalDayTheme
                    ? 'bg-[#ffff00] text-[#da251d] hover:bg-yellow-300 border-2 border-[#ffc107] border-b-[6px] border-b-amber-600 active:border-b-2'
                    : 'bg-gradient-to-b from-emerald-500 to-emerald-600 text-white border-2 border-emerald-400 border-b-[6px] border-b-emerald-800 active:border-b-2 hover:brightness-105 shadow-emerald-500/20'
                  : isNationalDayTheme
                  ? 'bg-red-800 text-amber-200 hover:bg-red-700 border-2 border-red-700 border-b-[6px] border-b-red-950 active:border-b-2'
                  : 'bg-slate-800 text-white hover:bg-slate-700 border-2 border-slate-700 border-b-[6px] border-b-slate-950 active:border-b-2'
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{bookingWindow.isOpen ? 'ĐẶT LỊCH CA HỌC NGAY' : 'XEM LỊCH & CA HỌC'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      )}

      {/* B. WEEKLY SCHEDULE BOARD (LỊCH HỌC ĐÃ ĐỒNG BỘ) */}
      <div className={
        isNationalDayTheme 
          ? "bg-gradient-to-br from-red-950/95 via-red-900/90 to-amber-950/95 border-2 border-[#ffc107]/60 border-b-[6px] sm:border-b-[8px] border-b-[#ffc107]/80 text-white rounded-[22px] sm:rounded-[28px] p-4 sm:p-6 shadow-2xl relative overflow-hidden backdrop-blur-md hover:-translate-y-1 transition-all duration-300" 
          : "bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300/80 rounded-[22px] sm:rounded-[28px] p-4 sm:p-6 shadow-[0_4px_16px_rgba(0,0,0,0.03)] hover:border-slate-300 hover:border-b-slate-400 hover:shadow-[0_16px_32px_-10px_rgba(148,163,184,0.2)] hover:-translate-y-1 transition-all duration-300 relative overflow-hidden"
      }>
        <div className={`absolute top-0 left-6 w-2 h-8 rounded-b-md ${isNationalDayTheme ? 'bg-[#ffff00]' : 'bg-amber-500'}`}></div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 pl-5">
            <Calendar className={`w-5 h-5 ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-amber-500'}`} />
            <div>
              <h3 className={`text-[13px] font-black uppercase tracking-widest ${isNationalDayTheme ? 'text-[#ffff00] drop-shadow-xs' : 'text-slate-800'}`}>
                {scheduleWeekFilter === 'target' && isTargetWeekAvailable
                  ? `Lịch học tuần sau - Tuần ${bookingWindow?.targetWeek?.weekNumber} (Từ giáo viên)`
                  : 'Lịch học tuần này (Từ giáo viên)'}
              </h3>
              <p className={`text-[11px] font-medium ${isNationalDayTheme ? 'text-amber-200/80' : 'text-slate-500'}`}>
                {scheduleWeekFilter === 'target' && isTargetWeekAvailable
                  ? (bookingWindow?.targetWeek?.label || 'Tuần kế tiếp')
                  : (bookingWindow?.previousWeek && bookingConfig?.mode === 'manual_open_next'
                      ? bookingWindow.previousWeek.label
                      : 'Tuần hiện tại')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
            {isTargetWeekAvailable && (
              <div className={`p-1 rounded-xl flex items-center gap-1 border ${
                isNationalDayTheme ? 'bg-red-950/70 border-[#ffc107]/40' : 'bg-slate-100 border-slate-200'
              }`}>
                <button
                  type="button"
                  onClick={() => setScheduleWeekFilter('current')}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    scheduleWeekFilter === 'current'
                      ? (isNationalDayTheme ? 'bg-[#ffff00] text-red-950 shadow-xs' : 'bg-white text-slate-800 shadow-xs')
                      : (isNationalDayTheme ? 'text-amber-100 hover:text-white' : 'text-slate-600 hover:text-slate-900')
                  }`}
                >
                  Tuần Này
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleWeekFilter('target')}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    scheduleWeekFilter === 'target'
                      ? (isNationalDayTheme ? 'bg-[#ffff00] text-red-950 shadow-xs' : 'bg-emerald-600 text-white shadow-xs')
                      : (isNationalDayTheme ? 'text-amber-100 hover:text-white' : 'text-slate-600 hover:text-slate-900')
                  }`}
                >
                  <span>Tuần Sau</span>
                  {bookingWindow?.isOpen && (
                    <span className={`w-1.5 h-1.5 rounded-full ${scheduleWeekFilter === 'target' ? 'bg-red-950 sm:bg-white' : 'bg-emerald-500'}`} />
                  )}
                </button>
              </div>
            )}
            <button
              onClick={() => setShowWeeklyScheduleModal(true)}
              className={`p-2 rounded-xl transition-all cursor-pointer border ${
                isNationalDayTheme 
                  ? 'bg-red-900/60 hover:bg-red-800 border-[#ffc107]/40 text-[#ffff00]' 
                  : 'bg-slate-50 hover:bg-slate-100 border-slate-200/80 text-slate-600'
              }`}
              title="Phóng to thời khóa biểu"
            >
              <CalendarRange className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Lịch học các ngày trong tuần */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {(() => {
            const startOfWeekStr = scheduleWeekFilter === 'target' && isTargetWeekAvailable
              ? targetWeekStart
              : currentWeekStart;
            
            const startOfWeek = new Date(startOfWeekStr);
            const days = [];
            const dayNames = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
            
            for (let i = 0; i < 7; i++) {
              const d = new Date(startOfWeek);
              d.setDate(d.getDate() + i);
              const dateStr = d.toISOString().split('T')[0];
              const isToday = new Date().toISOString().split('T')[0] === dateStr;
              
              // Tìm ca học từ lớp học chính thức
              const hasClass = classes?.some(c => c.date === dateStr);
              // Hoặc ca học đã đăng ký trong tuần
              const hasBookedSlot = studentBookedSlots.some(s => s.date === dateStr);
              const hasSession = hasClass || hasBookedSlot;
              
              days.push(
                <div 
                  key={i} 
                  className={`flex flex-col items-center py-2.5 px-1 rounded-2xl transition-all border text-center relative ${
                    isToday
                      ? isNationalDayTheme
                        ? 'bg-[#ffff00] text-red-950 border-[#ffc107] font-black shadow-md scale-[1.03]'
                        : 'bg-gradient-to-b from-sky-500 to-indigo-600 text-white border-sky-400 font-bold shadow-md scale-[1.03]'
                      : hasSession
                        ? isNationalDayTheme
                          ? 'bg-red-900/80 border-[#ffc107]/50 text-white font-bold'
                          : 'bg-sky-50 border-sky-200 text-sky-900 font-bold'
                        : isNationalDayTheme
                          ? 'bg-red-950/40 border-red-900/30 text-amber-200/60'
                          : 'bg-slate-50/60 border-slate-100 text-slate-500'
                  }`}
                >
                  <span className="text-[10px] font-black uppercase tracking-wider">{dayNames[i]}</span>
                  <span className="text-sm font-black mt-0.5">{d.getDate()}</span>
                  {hasSession && (
                    <span className={`w-1.5 h-1.5 rounded-full mt-1 ${
                      isToday ? (isNationalDayTheme ? 'bg-red-950' : 'bg-white') : (isNationalDayTheme ? 'bg-[#ffff00]' : 'bg-sky-500')
                    }`} />
                  )}
                </div>
              );
            }
            return days;
          })()}
        </div>
      </div>

      {/* C. SEARCH BAR */}
      <div className="relative">
        <div className="relative flex items-center">
          <Search className={`w-4 h-4 absolute left-4 pointer-events-none ${isNationalDayTheme ? 'text-amber-200' : 'text-slate-400'}`} />
          <input
            type="text"
            placeholder="Tìm kiếm buổi học, chủ đề, bài tập..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full pl-11 pr-14 py-3 rounded-2xl text-xs sm:text-sm font-semibold transition-all outline-none border ${
              isNationalDayTheme
                ? 'bg-red-950/80 border-[#ffc107]/40 text-white placeholder-amber-200/50 focus:border-[#ffc107]'
                : 'bg-white border-slate-200 text-slate-800 placeholder-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className={`absolute right-3 top-1/2 -translate-y-1/2 font-bold text-[10px] px-2.5 py-1 rounded-full border-none uppercase tracking-wider cursor-pointer ${
                isNationalDayTheme ? 'bg-[#ffff00] text-red-950 hover:bg-yellow-300' : 'text-slate-400 hover:text-slate-600 bg-slate-100/80 hover:bg-slate-200'
              }`}
            >
              Xóa
            </button>
          )}
        </div>
      </div>

      {/* D. BENTO GRID ACTION CARDS (Thay thế 2 nút to đơn điệu bằng Bento tương tác) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 gap-3 sm:gap-4 mt-4 sm:mt-6">
        {/* Bento Card 1: Bài Tập Về Nhà */}
        <div
          onClick={() => {
            setActivePortalTab('homework');
            setCurrentPage(1);
          }}
          className={`rounded-[20px] sm:rounded-[28px] p-3.5 sm:p-6 border-2 border-b-[5px] sm:border-b-[6px] shadow-sm transition-all duration-200 cursor-pointer flex flex-col justify-between gap-2.5 sm:gap-4 group relative overflow-hidden ${
            isNationalDayTheme
              ? 'bg-gradient-to-br from-red-950/90 via-red-900/80 to-amber-950/80 border-[#ffc107]/60 border-b-[#ffc107] text-white hover:brightness-105 active:translate-y-1 active:border-b-2'
              : 'bg-white border-slate-200 border-b-slate-300 hover:border-indigo-300 hover:border-b-indigo-500 hover:shadow-md active:translate-y-1 active:border-b-2'
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <div className={`w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center border shadow-xs transition-transform group-hover:scale-105 shrink-0 ${
              isNationalDayTheme
                ? 'bg-[#ffff00]/20 border-[#ffc107]/50 text-[#ffff00]'
                : 'bg-indigo-50 border-indigo-100 text-indigo-600'
            }`}>
              <Target className="w-4 h-4 sm:w-6 sm:h-6 stroke-[2.2]" />
            </div>

            {pendingHomeworkCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-rose-500 text-white shadow-xs animate-bounce">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
                <span>{pendingHomeworkCount} bài cần làm</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Hoàn tất 100%</span>
              </span>
            )}
          </div>

          <div className="space-y-1 sm:space-y-1.5">
            <h4 className={`text-sm sm:text-lg font-black tracking-tight transition-colors ${
              isNationalDayTheme ? 'text-[#ffff00]' : 'text-slate-900 group-hover:text-indigo-600'
            }`}>
              Bài Tập Về Nhà
            </h4>
            <p className={`text-[11px] sm:text-xs font-medium leading-relaxed line-clamp-2 ${
              isNationalDayTheme ? 'text-amber-100/90' : 'text-slate-500'
            }`}>
              {pendingHomeworkCount > 0 
                ? 'Rèn luyện và củng cố kiến thức đã học qua các bài tập và quiz trắc nghiệm.'
                : 'Tuyệt vời! Bạn không còn bài tập nào còn nợ. Tiếp tục phát huy nhé!'}
            </p>
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg text-[10px] sm:text-[11px] font-bold ${
              pendingHomeworkCount > 0 
                ? isNationalDayTheme 
                  ? 'bg-red-900/60 text-amber-200 border border-[#ffc107]/40' 
                  : 'bg-rose-50 text-rose-700 border border-rose-100'
                : isNationalDayTheme
                  ? 'bg-red-900/60 text-amber-200 border border-[#ffc107]/40'
                  : 'bg-slate-100 text-slate-600'
            }`}>
              <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="truncate">{formattedDeadline}</span>
            </span>

            <span className={`text-[11px] sm:text-xs font-black flex items-center gap-1 group-hover:gap-2 transition-all ${
              isNationalDayTheme ? 'text-[#ffff00]' : 'text-indigo-600'
            }`}>
              Làm bài <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </span>
          </div>
        </div>

        {/* Bento Card 2: Hành Trình Học Tập */}
        <div
          onClick={() => {
            setActivePortalTab('history');
            setCurrentPage(1);
          }}
          className={`rounded-[20px] sm:rounded-[28px] p-3.5 sm:p-6 border-2 border-b-[5px] sm:border-b-[6px] shadow-sm transition-all duration-200 cursor-pointer flex flex-col justify-between gap-2.5 sm:gap-4 group relative overflow-hidden ${
            isNationalDayTheme
              ? 'bg-gradient-to-br from-red-950/90 via-red-900/80 to-amber-950/80 border-[#ffc107]/60 border-b-[#ffc107] text-white hover:brightness-105 active:translate-y-1 active:border-b-2'
              : 'bg-white border-slate-200 border-b-slate-300 hover:border-sky-300 hover:border-b-sky-500 hover:shadow-md active:translate-y-1 active:border-b-2'
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <div className={`w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center border shadow-xs transition-transform group-hover:scale-105 shrink-0 ${
              isNationalDayTheme
                ? 'bg-[#ffff00]/20 border-[#ffc107]/50 text-[#ffff00]'
                : 'bg-sky-50 border-sky-100 text-sky-600'
            }`}>
              <BookOpen className="w-4 h-4 sm:w-6 sm:h-6 stroke-[2.2]" />
            </div>

            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black ${
              isNationalDayTheme
                ? 'bg-red-900 text-amber-200 border border-[#ffc107]/40'
                : 'bg-sky-50 text-sky-700 border border-sky-200'
            }`}>
              <span>🚀 Đồng hành bền bỉ</span>
            </span>
          </div>

          <div className="space-y-0.5 sm:space-y-1">
            <h4 className={`text-sm sm:text-lg font-black tracking-tight transition-colors ${
              isNationalDayTheme ? 'text-[#ffff00]' : 'text-slate-900 group-hover:text-sky-600'
            }`}>
              Hành Trình Học Tập
            </h4>
            
            <div className="flex items-baseline gap-1.5 sm:gap-2 pt-0.5 sm:pt-1">
              <span className={`text-2xl sm:text-3xl font-black tracking-tight font-display ${
                isNationalDayTheme ? 'text-white' : 'text-slate-900'
              }`}>
                {totalSessionsCount}
              </span>
              <span className={`text-[10px] sm:text-xs font-extrabold uppercase tracking-wider ${
                isNationalDayTheme ? 'text-amber-200/90' : 'text-slate-500'
              }`}>
                buổi học
              </span>
            </div>
            
            <p className={`text-[11px] sm:text-xs font-medium leading-relaxed pt-0.5 line-clamp-2 ${
              isNationalDayTheme ? 'text-amber-100/90' : 'text-slate-500'
            }`}>
              Ghi dấu từng cột mốc nỗ lực, nhận xét chi tiết và tiến bộ qua từng buổi học.
            </p>
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-400">
              Nhật ký học
            </span>

            <span className={`text-[11px] sm:text-xs font-black flex items-center gap-1 group-hover:gap-2 transition-all ${
              isNationalDayTheme ? 'text-[#ffff00]' : 'text-sky-600'
            }`}>
              Xem ngay <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </span>
          </div>
        </div>
      </div>

      {/* E. DANH SÁCH BÀI TẬP & CÂU HỎI TRỰC TIẾP TRÊN TRANG CHỦ (LIVE HOMEWORK & QUESTIONS) */}
      <div className="space-y-4 mt-6">
        <div className="flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-xl border shadow-xs ${
              isNationalDayTheme 
                ? 'bg-red-900/80 border-[#ffc107]/50 text-[#ffff00]' 
                : 'bg-indigo-50 border-indigo-100 text-indigo-600'
            }`}>
              <Target className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className={`text-base sm:text-lg font-black tracking-tight ${
                isNationalDayTheme ? 'text-[#ffff00]' : 'text-slate-900'
              }`}>
                Nhiệm Vụ & Câu Hỏi Bài Tập
              </h3>
              <p className={`text-xs font-medium ${
                isNationalDayTheme ? 'text-amber-200/80' : 'text-slate-500'
              }`}>
                Xem trực tiếp câu hỏi bài tập, đề bài và làm bài trực tuyến ngay tại đây
              </p>
            </div>
          </div>

          {pendingHomeworkCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-rose-500 text-white shadow-xs animate-bounce">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
              <span>{pendingHomeworkCount} bài cần làm</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Hoàn tất 100%</span>
            </span>
          )}
        </div>

        {homeworkSessions.length === 0 ? (
          <div className={`rounded-3xl p-6 sm:p-8 text-center border-2 border-dashed ${
            isNationalDayTheme 
              ? 'bg-red-950/40 border-red-800/60 text-amber-100' 
              : 'bg-slate-50/70 border-slate-200 text-slate-600'
          }`}>
            <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3 shadow-xs">
              <CheckCircle2 className="w-7 h-7 stroke-[2.2]" />
            </div>
            <h4 className="text-base font-black text-slate-800 mb-1">
              Tuyệt vời! Không có bài tập nào còn tồn đọng
            </h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Bạn đã hoàn thành tất cả nhiệm vụ học tập được giao. Giáo viên sẽ cập nhật bài tập mới tại đây sau mỗi buổi học!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {homeworkSessions.map((cls, idx) => {
              const status = getHomeworkStatusText(cls);
              const hasQuiz = !!cls.homeworkQuiz && cls.homeworkQuiz.length > 0;
              const hasFile = !!cls.homeworkFile;
              const hasTextHomework = !!cls.homework && cls.homework.trim().length > 0;
              const isQuestionsExpanded = expandedQuizClassIds[cls.id] || false;

              const isQuizSubmitted = !!cls.studentQuizSubmission && !cls.studentQuizSubmission.isDraft;
              const isFileSubmitted = !!cls.studentSubmission && !cls.studentSubmission.isDraft;
              const isQuizDraft = !!cls.studentQuizSubmission && cls.studentQuizSubmission.isDraft;
              const isFileDraft = !!cls.studentSubmission && cls.studentSubmission.isDraft;

              let isAllDone = false;
              if (hasQuiz && hasFile) {
                isAllDone = isQuizSubmitted && isFileSubmitted;
              } else if (hasQuiz) {
                isAllDone = isQuizSubmitted;
              } else if (hasFile) {
                isAllDone = isFileSubmitted;
              }

              return (
                <div 
                  key={cls.id}
                  className={`rounded-[28px] overflow-hidden border-2 transition-all duration-200 ${
                    isAllDone
                      ? 'bg-white border-slate-200 border-l-8 border-l-emerald-500 shadow-sm'
                      : isQuizDraft || isFileDraft
                        ? 'bg-white border-slate-200 border-l-8 border-l-amber-500 shadow-sm'
                        : 'bg-white border-slate-200 border-l-8 border-l-sky-500 shadow-sm'
                  }`}
                >
                  {/* Card Header */}
                  <div className="p-5 sm:p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black uppercase tracking-wider ${status.color}`}>
                            {status.text}
                          </span>
                          <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {new Date(cls.date).toLocaleDateString('vi-VN')} {cls.time ? `• ${cls.time}` : ''}
                          </span>
                          {cls.type === 'exam_solve' && (
                            <span className="text-[10px] bg-red-500 text-white px-2 py-0.5 rounded-md uppercase tracking-wider font-black">
                              Khảo Sát
                            </span>
                          )}
                        </div>

                        <h4 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                          {hasQuiz && hasFile ? '📚📁' : hasQuiz ? '📚' : '📁'} {cls.topic}
                        </h4>
                      </div>

                      {/* Top Action Buttons */}
                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        {hasQuiz && (!isQuizSubmitted || isQuizDraft) && (
                          <button
                            type="button"
                            onClick={() => onStartHomework?.(cls, 'quiz')}
                            className="px-4 py-2 text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border-2 bg-teal-500 hover:bg-teal-600 text-white border-teal-600 shadow-[0_2px_0_0_#0f766e] active:translate-y-0.5"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>{isQuizDraft ? 'Tiếp tục làm quiz' : 'Làm Quiz Online'}</span>
                          </button>
                        )}

                        {hasFile && (!isFileSubmitted || isFileDraft) && (
                          <button
                            type="button"
                            onClick={() => {
                              onStartHomework?.(cls, 'file');
                              setActivePortalTab('homework');
                            }}
                            className="px-4 py-2 text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border-2 bg-sky-500 hover:bg-sky-600 text-white border-sky-600 shadow-[0_2px_0_0_#0369a1] active:translate-y-0.5"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>{isFileDraft ? 'Tiếp tục nộp bài' : 'Nộp bài file'}</span>
                          </button>
                        )}

                        {isAllDone && (
                          <span className="px-3 py-1.5 rounded-xl text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span>Đã hoàn thành</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Teacher Text Prompt / Instructions if available */}
                    {hasTextHomework && (
                      <div className="p-3.5 rounded-2xl bg-amber-50/60 border border-amber-200/80 text-xs sm:text-sm text-slate-700 space-y-1">
                        <div className="text-[11px] font-black uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                          <span>Nội dung dặn dò / Đề bài từ giáo viên:</span>
                        </div>
                        <div className="pl-1 whitespace-pre-wrap leading-relaxed font-medium">
                          {cls.homework}
                        </div>
                      </div>
                    )}

                    {/* Attached File Chip if available */}
                    {hasFile && cls.homeworkFile && (
                      <div className="flex items-center justify-between p-3 rounded-2xl bg-sky-50/60 border border-sky-100 gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="p-2 bg-sky-100 text-sky-600 rounded-xl shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 truncate">
                              {cls.homeworkFile.name}
                            </p>
                            <p className="text-[10px] font-medium text-slate-400">
                              {(cls.homeworkFile.size / 1024).toFixed(1)} KB • File đề bài đính kèm
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => downloadBase64File(cls.homeworkFile!.data, cls.homeworkFile!.name)}
                          className="px-3 py-1.5 text-xs font-bold rounded-xl bg-white hover:bg-sky-100 text-sky-700 border border-sky-200 shadow-2xs flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Tải đề</span>
                        </button>
                      </div>
                    )}

                    {/* Quiz Questions Preview Section */}
                    {hasQuiz && (
                      <div className="space-y-3 pt-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-xl flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                              <span>{cls.homeworkQuiz!.length} câu hỏi trắc nghiệm & tương tác</span>
                            </span>
                            {cls.studentQuizSubmission?.score && (
                              <span className="text-xs font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-xl">
                                Điểm: {cls.studentQuizSubmission.score}
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setExpandedQuizClassIds(prev => ({
                                ...prev,
                                [cls.id]: !isQuestionsExpanded
                              }));
                            }}
                            className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1 transition-colors cursor-pointer py-1"
                          >
                            <span>{isQuestionsExpanded ? 'Thu gọn danh sách câu hỏi' : 'Xem chi tiết các câu hỏi'}</span>
                            {isQuestionsExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </div>

                        {/* Expandable Question Details */}
                        <AnimatePresence initial={false}>
                          {isQuestionsExpanded && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.25, ease: "easeInOut" }}
                              className="overflow-hidden space-y-3 pt-2"
                            >
                              {cls.homeworkQuiz!.map((q, qIdx) => {
                                const qType = q.type || 'multiple-choice';
                                const typeLabelMap: Record<string, string> = {
                                  'multiple-choice': 'Trắc nghiệm',
                                  'fill-blank': 'Điền từ',
                                  'ordering': 'Sắp xếp câu',
                                  'cloze': 'Đoạn văn điền từ',
                                  'essay': 'Tự luận',
                                  'audio': 'Ghi âm phát âm',
                                  'listen-fill': 'Nghe & Chép chính tả'
                                };
                                const typeLabel = typeLabelMap[qType] || 'Câu hỏi';

                                return (
                                  <div 
                                    key={q.id || qIdx}
                                    className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 text-left space-y-2.5"
                                  >
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                      <div className="flex items-center gap-2">
                                        <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-black">
                                          {qIdx + 1}
                                        </span>
                                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                                          {typeLabel}
                                        </span>
                                      </div>
                                    </div>

                                    {/* Question Text */}
                                    <p className="text-xs sm:text-sm font-bold text-slate-800 leading-relaxed whitespace-pre-wrap">
                                      {q.questionText}
                                    </p>

                                    {/* Multiple choice options preview */}
                                    {qType === 'multiple-choice' && Array.isArray(q.options) && q.options.length > 0 && (
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                                        {q.options.map((opt, optIdx) => {
                                          const optLetter = String.fromCharCode(65 + optIdx);
                                          return (
                                            <div 
                                              key={optIdx}
                                              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200/70 text-xs font-semibold text-slate-700"
                                            >
                                              <span className="w-5 h-5 rounded-md bg-slate-100 text-slate-600 flex items-center justify-center text-[10px] font-black shrink-0">
                                                {optLetter}
                                              </span>
                                              <span className="truncate">{opt}</span>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}

                                    {/* Ordering hint */}
                                    {qType === 'ordering' && q.correctText && (
                                      <p className="text-[11px] text-slate-500 italic bg-white p-2 rounded-xl border border-slate-100">
                                        💡 Sắp xếp các từ theo đúng ngữ pháp tiếng Anh
                                      </p>
                                    )}

                                    {/* Fill blank hint */}
                                    {qType === 'fill-blank' && (
                                      <p className="text-[11px] text-slate-500 italic bg-white p-2 rounded-xl border border-slate-100">
                                        ✏️ Điền từ thích hợp vào chỗ trống trong câu
                                      </p>
                                    )}
                                  </div>
                                );
                              })}

                              {/* Interactive Launch Footer */}
                              <div className="p-3 bg-gradient-to-r from-teal-50 to-indigo-50 border border-teal-200/70 rounded-2xl flex items-center justify-between gap-3 flex-wrap">
                                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                                  <Sparkles className="w-4 h-4 text-teal-600" />
                                  Giao diện làm bài sinh động phong cách Duolingo, âm thanh phản hồi và tự động chấm điểm!
                                </span>

                                <button
                                  type="button"
                                  onClick={() => onStartHomework?.(cls, 'quiz')}
                                  className="px-5 py-2.5 text-xs font-black rounded-xl bg-teal-600 hover:bg-teal-700 text-white shadow-md active:scale-95 transition-all flex items-center gap-2 cursor-pointer ml-auto"
                                >
                                  <Play className="w-3.5 h-3.5 fill-current" />
                                  <span>{isQuizDraft ? 'Tiếp tục làm bài quiz ngay' : 'Bắt đầu làm bài Online'}</span>
                                </button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* G. SYNCHRONIZED STUDENT INFO CARD */}
      <div className={
        isNationalDayTheme
          ? "bg-gradient-to-br from-red-950/95 via-red-900/90 to-amber-950/95 border-2 border-[#ffc107]/60 border-b-[8px] border-b-[#ffc107]/80 rounded-[32px] p-8 shadow-2xl relative overflow-hidden mt-8 hover:-translate-y-1 transition-all duration-300 backdrop-blur-md text-white"
          : "bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300/80 rounded-[32px] p-8 shadow-[0_8px_24px_rgba(0,0,0,0.04)] hover:border-slate-300 hover:border-b-slate-400 hover:shadow-[0_20px_40px_-10px_rgba(148,163,184,0.25)] relative overflow-hidden mt-8 hover:-translate-y-1 transition-all duration-300"
      }>
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full blur-[60px] pointer-events-none ${
          isNationalDayTheme ? 'bg-[#ffff00]/15' : 'bg-[#8FD3FF]/10'
        }`}></div>
        
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            className={`absolute opacity-0 pointer-events-none ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-sky-400'}`}
            style={{
              top: `${15 + Math.random() * 70}%`,
              left: `${15 + Math.random() * 70}%`,
              width: `${6 + Math.random() * 4}px`,
              height: `${6 + Math.random() * 4}px`,
            }}
            animate={{
              y: [0, -3, 0],
              scale: [0.9, 1.1, 0.9],
              opacity: [0, 0.4, 0]
            }}
            transition={{
              duration: 4 + Math.random() * 3,
              repeat: Infinity,
              ease: "easeInOut",
              delay: Math.random() * 2
            }}
          >
            <SparkleIcon className="w-full h-full" />
          </motion.div>
        ))}

        <h3 className={`text-[13px] font-bold uppercase tracking-[0.02em] mb-8 text-center relative z-10 ${
          isNationalDayTheme ? 'text-[#ffff00] drop-shadow-md' : 'text-[#3D8BFF]'
        }`}>Thông Tin Học Sinh</h3>
        
        <div className="flex flex-col items-center gap-5 mt-2 relative z-10">
          <div className="relative">
            <div className={`absolute -inset-4 rounded-[36px] blur-md ${
              isNationalDayTheme ? 'bg-gradient-to-tr from-[#ffc107]/30 to-[#ffff00]/30' : 'bg-gradient-to-tr from-[#A9D8FF]/30 to-white/70'
            }`}></div>
            
            <div className={`w-28 h-32 rounded-[32px] flex items-center justify-center text-6xl relative overflow-hidden shrink-0 z-10 transition-transform duration-500 hover:scale-[1.02] ${
              isNationalDayTheme 
                ? 'bg-gradient-to-b from-red-900 to-amber-950 border-4 border-[#ffc107] shadow-xl' 
                : 'bg-gradient-to-b from-[#F8FCFF] to-[#BFE2FF] border-4 border-white/90 shadow-[0_8px_16px_rgba(61,139,255,0.15),inset_0_4px_12px_rgba(255,255,255,1)]'
            }`}>
              {student && <DefaultAvatar gender={student.gender} />}
            </div>
          </div>

          <div className="text-center space-y-2.5">
            <h4 className={`text-2xl font-black tracking-tight mt-2 ${isNationalDayTheme ? 'text-white drop-shadow-md' : 'text-[#1B2745]'}`}>{studentFullName}</h4>
            
            <div className={
              isNationalDayTheme
                ? "inline-block bg-red-950/80 backdrop-blur-[20px] border-2 border-[#ffc107]/60 px-4 py-1.5 rounded-full shadow-md"
                : "inline-block bg-white/75 backdrop-blur-[20px] border-2 border-white px-4 py-1.5 rounded-full shadow-[0_4px_12px_rgba(61,139,255,0.1)]"
            }>
              <p className={`text-[13px] font-bold ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-[#3D8BFF]'}`}>
                {student?.currentLevel || 'Trình độ Tiêu chuẩn'}
              </p>
            </div>
            
            <div className={`text-[11px] font-bold mt-2 ${isNationalDayTheme ? 'text-amber-200/80' : 'text-slate-400'}`}>
              Mã học viên: <span className={`font-mono ${isNationalDayTheme ? 'text-amber-100 font-bold' : 'text-slate-500'}`}>{studentId}</span>
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4 mt-8 relative z-10">
          <div className={
            isNationalDayTheme
              ? "bg-red-900/60 border-2 border-[#ffc107]/50 border-b-[6px] border-b-[#ffc107]/80 p-4 rounded-[24px] text-center shadow-lg flex flex-col items-center gap-1 active:translate-y-[4px] active:border-b-2 hover:-translate-y-1 transition-all cursor-default text-white"
              : "bg-gradient-to-b from-white to-[#F8FCFF] border-2 border-[#5A8CDC]/10 border-b-[6px] border-b-[#5A8CDC]/20 p-4 rounded-[24px] text-center shadow-sm flex flex-col items-center gap-1 active:translate-y-[4px] active:border-b-2 hover:-translate-y-1 transition-all cursor-default"
          }>
            <div className={`w-6 h-6 rounded-full flex items-center justify-center mb-1 ${
              isNationalDayTheme ? 'bg-[#ffff00] text-red-950 font-bold' : 'bg-[#3D8BFF]/10 text-[#3D8BFF]'
            }`}>
              <DollarSign className="w-3.5 h-3.5 stroke-[2.5]" />
            </div>
            <p className={`text-[10px] font-bold uppercase tracking-wider ${isNationalDayTheme ? 'text-amber-200/90' : 'text-slate-400'}`}>Học phí</p>
            <p className={`text-[15px] font-black mt-0.5 ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-[#1B2745]'}`}>
              {student?.fee ? formatVND(student.fee) : '300.000 đ'}<span className={`text-[10px] font-bold ml-1 ${isNationalDayTheme ? 'text-amber-200/70' : 'text-slate-400'}`}>/buổi</span>
            </p>
          </div>
          
          <div className={
            isNationalDayTheme
              ? "bg-red-900/60 border-2 border-emerald-400/50 border-b-[6px] border-b-emerald-400/80 p-4 rounded-[24px] text-center shadow-lg flex flex-col items-center gap-1 active:translate-y-[4px] active:border-b-2 hover:-translate-y-1 transition-all cursor-default text-white"
              : "bg-gradient-to-b from-white to-[#F2FCF7] border-2 border-[#52C98B]/10 border-b-[6px] border-b-[#52C98B]/20 p-4 rounded-[24px] text-center shadow-sm flex flex-col items-center gap-1 active:translate-y-[4px] active:border-b-2 hover:-translate-y-1 transition-all cursor-default"
          }>
            <div className={`w-6 h-6 rounded-full flex items-center justify-center mb-1 ${
              isNationalDayTheme ? 'bg-emerald-400 text-slate-950 font-bold' : 'bg-[#52C98B]/10 text-[#52C98B]'
            }`}>
              <Activity className="w-3.5 h-3.5 stroke-[2.5]" />
            </div>
            <p className={`text-[10px] font-bold uppercase tracking-wider ${isNationalDayTheme ? 'text-emerald-200' : 'text-slate-400'}`}>Trạng thái</p>
            <p className={`text-[15px] font-black mt-0.5 ${isNationalDayTheme ? 'text-emerald-300' : 'text-[#52C98B]'}`}>Học chính thức</p>
          </div>
        </div>
      </div>
    </div>
  );
};
