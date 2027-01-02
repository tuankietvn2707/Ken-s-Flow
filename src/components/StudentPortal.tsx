import { CURRENT_APP_VERSION } from '../appVersion';
import { HomeworkContext } from './student-portal/HomeworkDetail';
import { portalBrowserHelp } from '../utils/portalBrowser';
import { ensurePortalAccessSession } from '../utils/portalAuthSession';
import React from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence } from 'motion/react';
import { AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';

import { DataSyncSplash } from './ui/DataSyncSplash';
import { WaterDropletToastContainer } from './ui/WaterDropletToast';
import TetAtmosphere from './dashboard/TetAtmosphere';
import './dashboard/tet.css';
import './student-portal/portal.css';
import { SharpStar } from './dashboard/NationalDayThemeBanner';

const ClientPortal = React.lazy(() => import('./ClientPortal'));
const ThemeSettingsModal = React.lazy(() =>
  import('./ThemeSettingsModal').then((m) => ({ default: m.ThemeSettingsModal }))
);
const Fireworks = React.lazy(() => import('./dashboard/Fireworks'));
const Snowfall = React.lazy(() => import('./dashboard/Snowfall'));
const ChristmasAtmosphere = React.lazy(() => import('./dashboard/ChristmasAtmosphere'));
const ChristmasMusicFloatingWidget = React.lazy(
  () => import('./dashboard/ChristmasMusicFloatingWidget')
);

import { DashboardTab } from './student-portal/DashboardTab';
import { ProfileTab } from './student-portal/ProfileTab';
import { HistoryTab } from './student-portal/HistoryTab';
import { HomeworkTab } from './student-portal/HomeworkTab';
import { StudentBooking } from './student-portal/StudentBooking';
import { DuolingoQuiz } from './student-portal/DuolingoQuiz';
import { StudentAppUpdateBanner } from './student-portal/StudentAppUpdateBanner';

import { StudentPortalHeader } from './student-portal/StudentPortalHeader';
import { StudentWeeklyScheduleModal } from './student-portal/StudentWeeklyScheduleModal';
import { StudentMobileBottomNav } from './student-portal/StudentMobileBottomNav';
import {
  useStudentPortalData,
  STUDENT_CLASSES_PER_PAGE,
} from '../hooks/useStudentPortalData';

interface Props {
  tutorId: string;
  studentId: string;
}

export default function StudentPortal({ tutorId, studentId }: Props) {
  const [status,setStatus] = React.useState<'loading'|'ready'|'failed'>('loading');
  const [attempt, setAttempt] = React.useState(0);
  React.useEffect(() => {
    let active = true;
    ensurePortalAccessSession(tutorId,studentId).then(() => {
      if (active) setStatus('ready');
    }).catch(() => { if (active) setStatus('failed'); });
    return () => { active = false; };
  },[tutorId,studentId,attempt]);
  function retry() {
    setStatus('loading');
    setAttempt(n => n + 1);
  }
  if (status === 'ready') return <AuthorizedPortal tutorId={tutorId} studentId={studentId} onRetry={retry}/>;
  return <main className="min-h-screen grid place-items-center bg-slate-50 p-6 text-center">
    {status === 'loading' ? <p>Đang xác nhận quyền truy cập…</p> :
      <div className="max-w-sm space-y-4">
        <h1 className="font-bold text-xl">Chưa thể mở cổng học viên</h1>
        <p>Kiểm tra kết nối mạng. {portalBrowserHelp(navigator.userAgent)}</p>
        <button className="rounded-xl bg-sky-600 px-5 py-3 text-white" onClick={retry}>Thử kết nối lại</button>
        <a className="block text-sky-700" href="/?landing=1">Về trang chủ</a>
      </div>}
  </main>;
}

type AuthorizedProps = Props & { onRetry: () => void };

function AuthorizedPortal({tutorId, studentId, onRetry}: AuthorizedProps) {
  const s = useStudentPortalData(tutorId, studentId);
  return (
    <HomeworkContext.Provider value={s.loadHomework}>
      <PortalContent tutorId={tutorId} studentId={studentId} s={s} onRetry={onRetry} />
    </HomeworkContext.Provider>
  );
}

function PortalContent({tutorId, studentId, s, onRetry}: AuthorizedProps & {s: ReturnType<typeof useStudentPortalData>}) {

  if (s.loading) {
    return (
      <DataSyncSplash
        key="student-portal-splash"
        progress={s.portalSyncProgress}
        statusText={s.syncStatusText}
        subtitle="Cổng Học Viên & Lộ Trình Học Tập"
        mode="student"
        onComplete={s.handlePortalSplashComplete}
      />
    );
  }

  if (s.error || !s.student) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-xl border border-red-100 max-w-md w-full text-center">
          <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">Không thể truy cập</h2>
          <p className="text-slate-600 mb-6">{s.error}</p>
          <p className="text-slate-600 mb-6">{portalBrowserHelp(navigator.userAgent)}</p>
          <button type="button" className="mr-3 px-4 py-3 text-sky-700 font-semibold" onClick={onRetry}>
            Thử kết nối lại
          </button>
          <button
            onClick={() => (window.location.href = '/')}
            className="px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-medium transition-colors"
          >
            Quay lại trang chủ
          </button>
        </div>
      </div>
    );
  }

  if (s.student.role === 'client') {
    return (
      <React.Suspense fallback={<div className="min-h-screen bg-[#FBFBFD]" />}>
        <ClientPortal tutorId={tutorId} studentId={studentId} initialSynced={true} />
      </React.Suspense>
    );
  }

  const isTet = s.themeSettings.activeThemeId === 'tet';
  return (
    <div
      data-portal-theme={isTet ? 'tet' : s.isNationalDayActive ? 'national-day' : 'default'}
      onTouchStart={s.handleStudentTouchStart}
      onTouchEnd={s.handleStudentTouchEnd}
      style={{ fontFamily: "'Nunito', sans-serif" }}
      className={`min-h-screen pb-28 sm:pb-16 selection:bg-[#3D8BFF]/20 relative transition-colors duration-300 ${
        s.isNationalDayActive
          ? 'bg-[#da251d] text-white'
          : 'bg-[#F7FAFF] bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-sky-50/40 via-[#F7FAFF] to-[#F7FAFF] text-[#1B2745]'
      }`}
    >
      {isTet && <TetAtmosphere motionEnabled={s.themeSettings.enableTetMotion !== false} />}
      <WaterDropletToastContainer />

      {s.isNationalDayActive && (
        <>
          <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-[#da251d]">
            <div className="absolute inset-0 flex items-center justify-center">
              <SharpStar className="w-[120vw] h-[120vw] sm:w-[80vw] sm:h-[80vw] max-w-[1000px] max-h-[1000px] text-[#ffff00] fill-[#ffff00] opacity-25" />
            </div>
          </div>
          {s.themeSettings.enableFireworks !== false && (
            <React.Suspense fallback={null}>
              <Fireworks zIndex={1} />
            </React.Suspense>
          )}
        </>
      )}

      {s.isChristmasActive && (
        <React.Suspense fallback={null}>
          <ChristmasAtmosphere subStyle={s.themeSettings.christmasSubStyle || 'forest-pine'} />
          {s.themeSettings.enableSnowfall !== false && <Snowfall zIndex={40} density={24} />}
          {s.themeSettings.enableChristmasMusic !== false && (
            <ChristmasMusicFloatingWidget
              themeSettings={s.themeSettings}
              setThemeSettings={s.setThemeSettings}
              onOpenSettings={() => s.setIsThemeSettingsOpen(true)}
            />
          )}
        </React.Suspense>
      )}

      <StudentPortalHeader
        tutorId={tutorId}
        studentId={studentId}
        student={s.student}
        activePortalTab={s.activePortalTab}
        setActivePortalTab={s.setActivePortalTab}
        setCurrentPage={s.setCurrentPage}
        isNationalDayActive={s.isNationalDayActive}
        pendingHomeworkBadgeCount={s.pendingHomeworkBadgeCount}
        onNavigateToHomework={s.handleNavigateToHomework}
        onOpenThemeSettings={() => s.setIsThemeSettingsOpen(true)}
      />

      <StudentAppUpdateBanner
        tutorId={tutorId}
        busy={Boolean(s.selectedHomeworkId || s.activeHomeworkFormType || s.submittingAnswer || s.autoSaveStatus === 'saving')}
      />

      {s.hasMore && ['history', 'homework'].includes(s.activePortalTab) && (
        <section className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 mt-4">
          <div className="flex flex-wrap items-center gap-3 justify-between rounded-2xl border border-sky-100 bg-white px-4 py-3 text-sm text-slate-700">
            <p role="status" className="flex-1 min-w-48">
              {s.loadingMore ? 'Đang tải các buổi học trước…' :
                `Đã tải ${s.classes.length} buổi. Thống kê và tìm kiếm chỉ tính các buổi đã tải.`}
            </p>
            {s.activePortalTab === 'history' && s.searchQuery.trim() && (
              <button type="button" onClick={() => s.setReadRest(!s.readRest)}
                className="text-sky-700 font-semibold underline">
                {s.readRest ? 'Dừng tìm' : 'Tìm trong toàn bộ lịch sử'}
              </button>
            )}
            <button type="button" disabled={s.loadingMore || s.readRest} onClick={s.showOlder}
              className="rounded-xl bg-sky-600 text-white font-semibold px-4 py-2 disabled:opacity-50">
              Tải thêm buổi cũ
            </button>
          </div>
        </section>
      )}

      {s.activePortalTab === 'home' && (
        <div className="block relative z-10 animate-fade-in">
          <DashboardTab
            student={s.student}
            studentFullName={s.studentFullName}
            themeSettings={s.themeSettings}
            currentBookingTime={s.currentBookingTime}
            loadMore={s.loadMore}
            loadingMore={s.loadingMore}
            openSchedule={(week) => {
              s.setModalScheduleWeekFilter(week);
              s.setShowWeeklyScheduleModal(true);
            }}
            searchQuery={s.searchQuery}
            setSearchQuery={s.setSearchQuery}
            setCurrentPage={s.setCurrentPage}
            setActivePortalTab={s.setActivePortalTab}
            homeworkSessions={s.homeworkSessions}
            partial={s.hasMore}
            classes={s.classes}
            isNationalDayTheme={s.isNationalDayActive}
            subStyle={s.themeSettings.subStyle}
            onChangeSubStyle={s.followsTutorTheme ? undefined : (style) => {
              s.setThemeSettings((prev) => ({
                ...prev,
                subStyle: style,
                isNationalDayEnabled: true,
                activeThemeId: 'national-day',
              }));
            }}
            onOpenThemeSettings={() => s.setIsThemeSettingsOpen(true)}
            bookingWindow={s.bookingWindow}
            studentBookedSlots={s.studentBookedSlots}
            onDownloadHomework={s.handleDownloadHomework}
            onStartHomework={s.handleSelectHomeworkForSubmission}
          />
        </div>
      )}

      <div className="portal-tabs max-w-7xl mx-auto px-4 sm:px-6 space-y-6 mt-6 relative z-20">
        {s.activePortalTab === 'booking' && (
          <div className="w-full animate-fade-in">
            <StudentBooking
              tutorId={tutorId}
              studentId={studentId}
              studentName={s.studentFullName}
              privateSlots={s.studentBookedSlots.filter(slot=>slot.reservedByTutor)}
              studentAliases={s.studentAliases}
              studentColor={s.student?.customColor || s.student?.color}
            />
          </div>
        )}

        {s.activePortalTab === 'history' && (
          <div className="w-full animate-fade-in">
            <HistoryTab
              filteredClasses={s.filteredClasses}
              searchQuery={s.searchQuery}
              setSearchQuery={s.setSearchQuery}
              setCurrentPage={s.setCurrentPage}
              paginatedClasses={s.paginatedClasses}
              sortedClasses={s.sortedClasses}
              downloadingFileId={s.downloadingFileId}
              handleDownloadHomework={s.handleDownloadHomework}
              partial={s.hasMore}
              onNavigateToHomework={s.handleNavigateToHomework}
            />
          </div>
        )}

        {s.activePortalTab === 'homework' && (
          <div className="w-full animate-fade-in">
            <HomeworkTab
              partial={s.hasMore}
              homeworkSessions={s.homeworkSessions}
              paginatedHomework={s.paginatedHomework}
              selectedHomeworkId={s.selectedHomeworkId}
              setSelectedHomeworkId={s.setSelectedHomeworkId}
              activeHomeworkFormType={s.activeHomeworkFormType}
              setActiveHomeworkFormType={s.setActiveHomeworkFormType}
              answerText={s.answerText}
              setAnswerText={s.setAnswerText}
              answerFile={s.answerFile}
              setAnswerFile={s.setAnswerFile}
              answerAudio={s.answerAudio}
              setAnswerAudio={s.setAnswerAudio}
              isDragging={s.isDragging}
              setIsDragging={s.setIsDragging}
              quizAnswers={s.quizAnswers}
              setQuizAnswers={s.setQuizAnswers}
              fileError={s.fileError}
              setFileError={s.setFileError}
              submittingAnswer={s.submittingAnswer}
              uploadProgress={s.uploadProgress}
              autoSaveStatus={s.autoSaveStatus}
              downloadingFileId={s.downloadingFileId}
              downloadProgress={s.downloadProgress}
              handleDownloadHomework={s.handleDownloadHomework}
              handleSelectHomeworkForSubmission={s.handleSelectHomeworkForSubmission}
              handleSubmitQuiz={s.handleSubmitQuiz}
              handleSubmitAnswer={s.handleSubmitAnswer}
              handleWithdrawSubmission={s.handleWithdrawSubmission}
              handleFileChange={s.handleFileChange}
              fileInputRef={s.fileInputRef}
              expandedHomeworkIds={s.expandedHomeworkIds}
              setExpandedHomeworkIds={s.setExpandedHomeworkIds}
              isNationalDayTheme={s.isNationalDayActive}
            />
          </div>
        )}

        {s.activePortalTab === 'profile' && (
          <div className="w-full animate-fade-in">
            <ProfileTab
              student={s.student}
              studentFullName={s.studentFullName}
              setActivePortalTab={s.setActivePortalTab}
              onUpdateStudent={s.handleUpdateStudentFromPortal}
              isNationalDayTheme={s.isNationalDayActive}
            />
          </div>
        )}

        {['homework', 'history'].includes(s.activePortalTab) && s.totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 bg-white/80 backdrop-blur-xl rounded-3xl border border-sky-50 shadow-sm">
            <div className="text-xs sm:text-sm text-slate-500">
              Hiển thị{' '}
              <span className="font-semibold text-slate-700">
                {(s.currentPage - 1) * STUDENT_CLASSES_PER_PAGE + 1}
              </span>{' '}
              -{' '}
              <span className="font-semibold text-slate-700">
                {Math.min(
                  s.currentPage * STUDENT_CLASSES_PER_PAGE,
                  s.activePortalTab === 'history'
                    ? s.filteredClasses.length
                    : s.homeworkSessions.length
                )}
              </span>{' '}
              {s.hasMore ? 'trong số đã tải' : 'trong tổng số'}{' '}
              <span className="font-semibold text-slate-700">
                {s.activePortalTab === 'history'
                  ? s.filteredClasses.length
                  : s.homeworkSessions.length}
              </span>{' '}
              mục
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => s.setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={s.currentPage === 1}
                className="p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:pointer-events-none transition-colors flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline font-medium">Trước</span>
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, s.totalPages) }, (_, i) =>
                  Math.max(1, Math.min(s.currentPage - 2, s.totalPages - 4)) + i).map((page) => (
                  <button
                    key={page}
                    onClick={() => s.setCurrentPage(page)}
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                      s.currentPage === page
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>
              <button
                onClick={() => s.setCurrentPage((prev) => Math.min(prev + 1, s.totalPages))}
                disabled={s.currentPage === s.totalPages}
                className="p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:pointer-events-none transition-colors flex items-center gap-1"
              >
                <span className="hidden sm:inline font-medium">Sau</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
        {s.hasMore && ['history','homework'].includes(s.activePortalTab) && s.currentPage >= s.totalPages && (
          <button type="button" disabled={s.loadingMore || s.readRest} onClick={s.showOlder}
            className="w-full py-3 rounded-xl bg-sky-50 text-sky-800 font-bold disabled:opacity-60">
            {s.loadingMore ? 'Đang tải…' : 'Tải thêm buổi học và bài tập cũ'}
          </button>
        )}
      </div>

      <StudentWeeklyScheduleModal
        isOpen={s.showWeeklyScheduleModal}
        onClose={() => s.setShowWeeklyScheduleModal(false)}
        student={s.student}
        studentBookedSlots={s.studentBookedSlots}
        currentBookingTime={s.currentBookingTime}
        classes={s.classes}
        isTet={isTet}
        bookingWindow={s.bookingWindow}
        modalScheduleWeekFilter={s.modalScheduleWeekFilter}
        setModalScheduleWeekFilter={s.setModalScheduleWeekFilter}
        isNationalDayActive={s.isNationalDayActive}
        onGoToBookingTab={(tab) => {
          s.setActivePortalTab(tab);
          s.setCurrentPage(1);
        }}
      />

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {s.activeHomeworkFormType === 'quiz' &&
              s.selectedHomeworkId &&
              (() => {
                const activeQuizClass = s.activeQuizClass;
                if (!activeQuizClass) return null;
                return (
                  <DuolingoQuiz
                    cls={activeQuizClass}
                    quizAnswers={s.quizAnswers}
                    setQuizAnswers={s.setQuizAnswers}
                    handleSubmitQuiz={s.handleSubmitQuiz}
                    submittingAnswer={s.submittingAnswer}
                    autoSaveStatus={s.autoSaveStatus}
                    fileError={s.fileError}
                    setFileError={s.setFileError}
                    onClose={() => {
                      if (s.autoSaveStatus === 'error' && window.confirm('Bài chưa lưu được. Bạn có muốn thoát và bỏ thay đổi chưa lưu?')) {
                        s.setSelectedHomeworkId(null);
                        s.setActiveHomeworkFormType(null);
                        return;
                      }
                      if (s.autoSaveStatus !== 'saved' &&
                          Object.values(s.quizAnswers).some(a => a !== -1 && a !== '' && a !== '{}')) {
                        void s.handleSubmitQuiz(activeQuizClass,true);
                        return;
                      }
                      s.setSelectedHomeworkId(null);
                      s.setActiveHomeworkFormType(null);
                    }}
                  />
                );
              })()}
          </AnimatePresence>,
          document.body
        )}

      {!s.activeHomeworkFormType && !s.selectedHomeworkId && (
        <StudentMobileBottomNav
          activePortalTab={s.activePortalTab}
          setActivePortalTab={s.setActivePortalTab}
          setCurrentPage={s.setCurrentPage}
          isNationalDayActive={s.isNationalDayActive}
          pendingHomeworkBadgeCount={s.pendingHomeworkBadgeCount}
        />
      )}

      <footer className="relative max-w-7xl mx-auto mt-16 pt-8 pb-12 border-t border-slate-200/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold text-slate-400">
        <p>
          © 2026 TutorFlow. Được gửi từ{' '}
          <span className="font-bold text-slate-500">TutorFlow Platform</span>.
        </p>
        <div className="flex items-center gap-1.5 px-3 py-1 bg-white border border-slate-200/50 rounded-full select-none text-slate-500 hover:bg-slate-50 hover:text-slate-600 transition-all">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          <span>Version {CURRENT_APP_VERSION}</span>
        </div>
      </footer>

      {s.isThemeSettingsOpen && (
        <React.Suspense fallback={null}>
          <ThemeSettingsModal
            isOpen={s.isThemeSettingsOpen}
            onClose={() => s.setIsThemeSettingsOpen(false)}
            themeSettings={s.themeSettings}
            setThemeSettings={s.setThemeSettings}
            followsTutorTheme={s.followsTutorTheme}
            studentName={s.student?.name}
            onNavigateToProfile={() => {
              s.setActivePortalTab('profile');
              s.setIsThemeSettingsOpen(false);
            }}
          />
        </React.Suspense>
      )}
    </div>
  );
}
