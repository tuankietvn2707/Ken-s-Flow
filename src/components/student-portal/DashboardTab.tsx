import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Student, ClassSession } from '../../types';
import { BookingSystemConfig, TimeSlot } from '../../types/booking';
import { BookingWindowInfo } from '../../utils/bookingScheduleUtils';
import { NationalDaySubStyle } from '../dashboard/NationalDayThemeBanner';
import { DashboardGreetingCard } from './dashboard/DashboardGreetingCard';
import { DashboardBookingAndSchedule } from './dashboard/DashboardBookingAndSchedule';
import { DashboardHomeworkPreview } from './dashboard/DashboardHomeworkPreview';
import { DashboardStudentInfoCard } from './dashboard/DashboardStudentInfoCard';

interface DashboardTabProps {
  partial?: boolean;
  student: Student | null;
  studentId: string;
  studentFullName: string;
  setShowWeeklyScheduleModal: (show: boolean) => void;
  getWeekStart: (date: Date) => string;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  setCurrentPage: (page: number) => void;
  setActivePortalTab: (tab: 'home' | 'booking' | 'history' | 'homework' | 'payment' | 'profile') => void;
  onDownloadHomework: (cls: ClassSession) => void;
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
  partial = false,
  student,
  studentId,
  studentFullName,
  setShowWeeklyScheduleModal,
  getWeekStart,
  searchQuery,
  setSearchQuery,
  setCurrentPage,
  setActivePortalTab,
  onDownloadHomework,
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
  studentBookedSlots = [],
}) => {
  const currentWeekStart = getWeekStart(new Date());
  const computedNextWeekStart = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return getWeekStart(d);
  })();
  const targetWeekStart = bookingWindow?.targetWeek?.startDateStr || computedNextWeekStart;
  const isTargetWeekAvailable = Boolean(
    (targetWeekStart && targetWeekStart !== currentWeekStart) || bookingConfig?.mode === 'manual_open_next'
  );

  const [scheduleWeekFilter, setScheduleWeekFilter] = useState<'current' | 'target'>('current');
  const [expandedQuizClassIds, setExpandedQuizClassIds] = useState<Record<string, boolean>>({});

  const totalSessionsCount = classes?.length || 0;

  const pendingHomeworkCount = useMemo(() => {
    return homeworkSessions.filter((c) => {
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
    const pending = homeworkSessions.filter((c) => {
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
    if (!nearestHomework) return partial ? 'Còn lịch sử chưa tải' : 'Đã nộp tất cả!';
    const d = new Date(nearestHomework.date);
    if (isNaN(d.getTime())) return nearestHomework.date;
    const dayNames = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
    return `${dayNames[d.getDay()] || ''}, ${d.getDate()}/${d.getMonth() + 1}`;
  }, [nearestHomework, partial]);

  const currentXP = useMemo(() => {
    if (typeof student?.xp === 'number' && student.xp > 0) return student.xp;
    const sessionBonus = totalSessionsCount * 20;
    const homeworkBonus = homeworkSessions.filter((c) => c.studentSubmission || c.studentQuizSubmission).length * 35;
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
    const current = levels.find((l) => currentXP >= l.minXP && currentXP < l.nextXP) || levels[levels.length - 1];
    const progressXP = Math.max(0, currentXP - current.minXP);
    const rangeXP = current.nextXP - current.minXP;
    const percent = Math.min(100, Math.max(12, Math.round((progressXP / rangeXP) * 100)));
    return {
      levelNum: current.level,
      title: current.title,
      currentXP,
      nextXP: current.nextXP,
      percent,
      label: `Level ${current.level} - ${current.title}`,
    };
  }, [currentXP]);

  const latestTeacherComment = useMemo(() => {
    if (classes && classes.length > 0) {
      const sessionWithFeedback = classes.find((c) => c.strengths && c.strengths.trim().length > 0);
      if (sessionWithFeedback?.strengths) return sessionWithFeedback.strengths.trim();
    }
    if (student?.notes && student.notes.trim().length > 0) return student.notes.trim();
    return 'Em tiếp thu bài học rất nhanh, luôn chủ động đặt câu hỏi và hoàn thành bài tập đúng hạn. Tiếp tục phát huy nhé! 🌟';
  }, [classes, student?.notes]);

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      <DashboardGreetingCard
        studentFullName={studentFullName}
        fallbackName={student?.name}
        levelInfo={levelInfo}
        latestTeacherComment={latestTeacherComment}
        isNationalDayTheme={isNationalDayTheme}
        subStyle={subStyle}
        onChangeSubStyle={onChangeSubStyle}
        onOpenThemeSettings={onOpenThemeSettings}
      />

      <DashboardBookingAndSchedule
        isNationalDayTheme={isNationalDayTheme}
        bookingConfig={bookingConfig}
        bookingWindow={bookingWindow}
        studentBookedSlots={studentBookedSlots}
        classes={classes}
        currentWeekStart={currentWeekStart}
        targetWeekStart={targetWeekStart}
        isTargetWeekAvailable={isTargetWeekAvailable}
        scheduleWeekFilter={scheduleWeekFilter}
        setScheduleWeekFilter={setScheduleWeekFilter}
        setActivePortalTab={setActivePortalTab}
        setCurrentPage={setCurrentPage}
        setShowWeeklyScheduleModal={setShowWeeklyScheduleModal}
      />

      <div className="relative">
        <div className="relative flex items-center">
          <Search
            className={`w-4 h-4 absolute left-4 pointer-events-none ${
              isNationalDayTheme ? 'text-amber-200' : 'text-slate-400'
            }`}
          />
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
                isNationalDayTheme
                  ? 'bg-[#ffff00] text-red-950 hover:bg-yellow-300'
                  : 'text-slate-400 hover:text-slate-600 bg-slate-100/80 hover:bg-slate-200'
              }`}
            >
              Xóa
            </button>
          )}
        </div>
      </div>

      <DashboardHomeworkPreview
        isNationalDayTheme={isNationalDayTheme}
        partial={partial}
        pendingHomeworkCount={pendingHomeworkCount}
        formattedDeadline={formattedDeadline}
        totalSessionsCount={totalSessionsCount}
        homeworkSessions={homeworkSessions}
        expandedQuizClassIds={expandedQuizClassIds}
        setExpandedQuizClassIds={setExpandedQuizClassIds}
        setActivePortalTab={setActivePortalTab}
        setCurrentPage={setCurrentPage}
        onDownloadHomework={onDownloadHomework}
        onStartHomework={onStartHomework}
      />

      <DashboardStudentInfoCard
        isNationalDayTheme={isNationalDayTheme}
        student={student}
        studentId={studentId}
        studentFullName={studentFullName}
        formatVND={formatVND}
      />
    </div>
  );
};
