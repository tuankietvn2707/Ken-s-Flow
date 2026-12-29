import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Search } from 'lucide-react';
import { Student, ClassSession } from '../../types';
import { TimeSlot } from '../../types/booking';
import { BookingWindowInfo } from '../../utils/bookingScheduleUtils';
import type { ThemeSettings } from '../../types/theme';
import { getLearningLaunchUrl } from '../../utils/learningAccess';
import type { PortalTabType } from './StudentPortalUtils';
import type { WeekFilter } from './studentWeek';
import TetBanner from '../dashboard/TetBanner';
import NationalDayThemeBanner, { NationalDaySubStyle } from '../dashboard/NationalDayThemeBanner';
import { DashboardGreetingCard } from './dashboard/DashboardGreetingCard';
import { DashboardBookingAndSchedule } from './dashboard/DashboardBookingAndSchedule';
import { DashboardHomeworkPreview } from './dashboard/DashboardHomeworkPreview';
import { DashboardStudentInfoCard } from './dashboard/DashboardStudentInfoCard';

interface DashboardTabProps {
  partial?: boolean;
  student: Student;
  studentFullName: string;
  themeSettings: ThemeSettings;
  currentBookingTime: Date;
  openSchedule: (week: WeekFilter) => void;
  loadingMore: boolean;
  loadMore: () => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  setCurrentPage: (page: number) => void;
  setActivePortalTab: (tab: PortalTabType) => void;
  onDownloadHomework: (cls: ClassSession) => void;
  onStartHomework?: (cls: ClassSession, type: 'file' | 'quiz') => void;
  homeworkSessions: ClassSession[];
  classes?: ClassSession[];
  isNationalDayTheme?: boolean;
  subStyle?: NationalDaySubStyle;
  onChangeSubStyle?: (style: NationalDaySubStyle) => void;
  onOpenThemeSettings?: () => void;
  bookingWindow?: BookingWindowInfo;
  studentBookedSlots?: TimeSlot[];
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  partial = false,
  student,
  studentFullName,
  themeSettings,
  currentBookingTime,
  openSchedule,
  loadingMore,
  loadMore,
  searchQuery,
  setSearchQuery,
  setCurrentPage,
  setActivePortalTab,
  onDownloadHomework,
  onStartHomework,
  homeworkSessions,
  classes = [],
  isNationalDayTheme = false,
  subStyle = 'classic-red',
  onChangeSubStyle,
  onOpenThemeSettings,
  bookingWindow,
  studentBookedSlots = [],
}) => {
  const isTet = themeSettings.activeThemeId === 'tet';
  const launchUrl = getLearningLaunchUrl(student);
  const latestTeacherComment = classes.find((c) => c.strengths?.trim())?.strengths?.trim();
  const [scheduleWeekFilter, setScheduleWeekFilter] = useState<WeekFilter>('current');
  const [expandedQuizClassIds, setExpandedQuizClassIds] = useState<Record<string, boolean>>({});

  const totalSessionsCount = classes?.length || 0;

  const pendingHomework = useMemo(() => {
    return homeworkSessions.filter((c) => {
      const isQuizDone = !!c.studentQuizSubmission && !c.studentQuizSubmission.isDraft;
      const isFileDone = !!c.studentSubmission && !c.studentSubmission.isDraft;
      const hasQuiz = !!c.homeworkQuiz && c.homeworkQuiz.length > 0;
      const hasFile = !!c.homeworkFile;
      if (hasQuiz && hasFile) return !(isQuizDone && isFileDone);
      if (hasQuiz) return !isQuizDone;
      if (hasFile) return !isFileDone;
      return !(isQuizDone || isFileDone);
    });
  }, [homeworkSessions]);
  const pendingHomeworkCount = pendingHomework.length;
  const nearestHomework = useMemo(
    () => [...pendingHomework].sort((a, b) => a.date.localeCompare(b.date))[0],
    [pendingHomework],
  );

  const formattedDeadline = useMemo(() => {
    if (!nearestHomework) return partial ? 'Còn lịch sử chưa tải' : 'Đã nộp tất cả!';
    const d = new Date(nearestHomework.date + 'T12:00:00');
    if (isNaN(d.getTime())) return nearestHomework.date;
    const dayNames = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
    return `${dayNames[d.getDay()] || ''}, ${d.getDate()}/${d.getMonth() + 1}`;
  }, [nearestHomework, partial]);

  return (
    <main className="portal-home">
      {isTet && themeSettings.showTetBanner !== false && (
        <TetBanner motionEnabled={themeSettings.enableTetMotion !== false} />
      )}
      {isNationalDayTheme && (
        <NationalDayThemeBanner
          subStyle={subStyle}
          onChangeSubStyle={onChangeSubStyle}
          onOpenThemeSettings={onOpenThemeSettings}
        />
      )}
      <div className="portal-layout">
        <DashboardBookingAndSchedule
          currentBookingTime={currentBookingTime}
          events={student.syncedEvents}
          fixedSchedule={student.schedule}
          bookingWindow={bookingWindow}
          studentBookedSlots={studentBookedSlots}
          classes={classes}
          filter={scheduleWeekFilter}
          onFilter={setScheduleWeekFilter}
          onBook={() => setActivePortalTab('booking')}
          openSchedule={openSchedule}
        />
        <aside className="portal-aside">
          <DashboardGreetingCard
            name={studentFullName || student.name}
            isTet={isTet}
            comment={latestTeacherComment}
          />
          <section className="portal-paper portal-learning">
            <div className="flex items-center gap-3">
              {isTet ? <span className="portal-art" aria-hidden="true" /> : <BookOpen size={24} />}
              <div>
                <p className="portal-kicker">Ken’s Learning</p>
                <h2>Góc tự học của bạn</h2>
                <p className="portal-caption">Từ vựng · Ngữ pháp · Đọc hiểu</p>
              </div>
            </div>
            {launchUrl ? (
              <a className="portal-cta" href={launchUrl} target="_blank" rel="noopener noreferrer">
                Vào góc tự học <ArrowRight size={16} />
              </a>
            ) : (
              <p className="portal-caption mt-3">Góc tự học chưa mở.</p>
            )}
          </section>
          <DashboardStudentInfoCard
            student={student}
            studentFullName={studentFullName}
            onOpen={() => setActivePortalTab('profile')}
          />
        </aside>
        <div className="portal-study">
          {partial && (
            <div className="portal-load">
              <span role="status">
                {loadingMore
                  ? 'Đang tải…'
                  : 'Thống kê và tìm kiếm trong ' + classes.length + ' buổi đã tải'}
              </span>
              <button type="button" disabled={loadingMore} onClick={loadMore}>
                Tải thêm buổi cũ
              </button>
            </div>
          )}
          <div className="relative">
            <div className="relative flex items-center">
              <Search
                className={`w-4 h-4 absolute left-4 pointer-events-none ${
                  isNationalDayTheme ? 'text-amber-200' : 'text-slate-400'
                }`}
              />
              <input
                type="text"
                aria-label="Tìm buổi học trong lịch sử"
                placeholder="Tìm buổi học, chủ đề trong lịch sử…"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setActivePortalTab('history');
                }}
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
        </div>
      </div>
    </main>
  );
};
