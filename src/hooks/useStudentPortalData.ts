import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  STUDENT_CLASSES_PER_PAGE,
  useStudentPortalSync,
} from './useStudentPortalSync';
import { useStudentPortalActions } from './useStudentPortalActions';

export { STUDENT_CLASSES_PER_PAGE };

export const useStudentPortalData = (tutorId: string, studentId: string) => {
  const sync = useStudentPortalSync(tutorId, studentId);

  const actions = useStudentPortalActions({
    tutorId,
    studentId,
    student: sync.student,
    setStudent: sync.setStudent,
    classes: sync.classes,
    studentFullName: sync.studentFullName,
    bookingConfig: sync.bookingConfig,
    currentBookingTime: sync.currentBookingTime,
    tutorSlots: sync.tutorSlots,
    activePortalTab: sync.activePortalTab,
    setActivePortalTab: sync.setActivePortalTab,
    currentPage: sync.currentPage,
    setCurrentPage: sync.setCurrentPage,
    isThemeSettingsOpen: sync.isThemeSettingsOpen,
    selectedHomeworkId: sync.selectedHomeworkId,
    setSelectedHomeworkId: sync.setSelectedHomeworkId,
    activeHomeworkFormType: sync.activeHomeworkFormType,
    setActiveHomeworkFormType: sync.setActiveHomeworkFormType,
  });

  // Links from notifications can target a lesson outside the loaded range.
  const [target, setTarget] = useState<string | null>(null);
  const [readRest, setReadRest] = useState(false);
  const inHistory = sync.activePortalTab === 'history';
  const jump = useRef<{tab: string; ids: Set<string>} | null>(null);
  function showOlder() {
    if (!sync.hasMore || sync.loadingMore || readRest) return;
    jump.current = {tab: sync.activePortalTab, ids: new Set(sync.classes.map(row => row.id))};
    sync.loadMore();
  }
  useEffect(() => {
    if (!jump.current || sync.loadingMore) return;
    const {tab, ids} = jump.current;
    jump.current = null;
    if (target || tab !== sync.activePortalTab || sync.selectedHomeworkId) return;
    const list = inHistory ? actions.filteredClasses : actions.homeworkSessions;
    const index = list.findIndex(row => !ids.has(row.id));
    if (index >= 0) sync.setCurrentPage(Math.floor(index / STUDENT_CLASSES_PER_PAGE) + 1);
    else toast.info('Không có mục phù hợp trong nhóm buổi học vừa tải.');
  }, [sync.classes, sync.loadingMore, sync.activePortalTab, target]);

  useEffect(() => {
    if (sync.error || sync.loadingMore) return;
    if (target) {
      if (sync.activePortalTab !== 'homework') {
        setTarget(null);
      } else if (actions.homeworkSessions.some(row => row.id === target)) {
        actions.handleNavigateToHomework(target);
        setTarget(null);
      } else if (sync.hasMore) {
        sync.loadMore();
      } else {
        toast.info('Bài tập này không còn trong danh sách.');
        setTarget(null);
      }
    }
    if (readRest) {
      if (!sync.hasMore || !inHistory || !actions.searchQuery.trim()) setReadRest(false);
      else sync.loadMore();
    }
  }, [sync.error, sync.activePortalTab, sync.hasMore, sync.loadingMore, sync.classes,
      target, readRest, actions.searchQuery]);

  useEffect(() => {
    if ((inHistory || sync.activePortalTab === 'homework') && sync.currentPage > actions.totalPages)
      sync.setCurrentPage(Math.max(1, actions.totalPages));
  }, [inHistory, sync.activePortalTab, sync.currentPage, actions.totalPages]);

  return {
    student: sync.student,
    classes: sync.classes,
    hasMore: sync.hasMore,
    loadingMore: sync.loadingMore,
    loadMore: sync.loadMore,
    showOlder,
    readRest,
    setReadRest,
    loadHomework: actions.loadHomework,
    activeQuizClass: actions.activeQuizClass,
    bookingConfig: sync.bookingConfig,
    currentBookingTime: sync.currentBookingTime,
    syncStatusText: sync.syncStatusText,
    loading: sync.loading,
    error: sync.error,
    currentPage: sync.currentPage,
    setCurrentPage: sync.setCurrentPage,
    activePortalTab: sync.activePortalTab,
    setActivePortalTab: sync.setActivePortalTab,
    isThemeSettingsOpen: sync.isThemeSettingsOpen,
    setIsThemeSettingsOpen: sync.setIsThemeSettingsOpen,
    themeSettings: sync.themeSettings,
    followsTutorTheme: sync.followsTutorTheme,
    setThemeSettings: sync.setThemeSettings,
    isNationalDayActive: sync.isNationalDayActive,
    isChristmasActive: sync.isChristmasActive,
    searchQuery: actions.searchQuery,
    setSearchQuery: actions.setSearchQuery,
    showWeeklyScheduleModal: actions.showWeeklyScheduleModal,
    setShowWeeklyScheduleModal: actions.setShowWeeklyScheduleModal,
    modalScheduleWeekFilter: actions.modalScheduleWeekFilter,
    setModalScheduleWeekFilter: actions.setModalScheduleWeekFilter,
    downloadingFileId: actions.downloadingFileId,
    downloadProgress: actions.downloadProgress,
    expandedHomeworkIds: actions.expandedHomeworkIds,
    setExpandedHomeworkIds: actions.setExpandedHomeworkIds,
    selectedHomeworkId: sync.selectedHomeworkId,
    setSelectedHomeworkId: sync.setSelectedHomeworkId,
    activeHomeworkFormType: sync.activeHomeworkFormType,
    setActiveHomeworkFormType: sync.setActiveHomeworkFormType,
    answerText: actions.answerText,
    setAnswerText: actions.setAnswerText,
    answerFile: actions.answerFile,
    setAnswerFile: actions.setAnswerFile,
    answerAudio: actions.answerAudio,
    setAnswerAudio: actions.setAnswerAudio,
    isDragging: actions.isDragging,
    setIsDragging: actions.setIsDragging,
    quizAnswers: actions.quizAnswers,
    setQuizAnswers: actions.setQuizAnswers,
    fileError: actions.fileError,
    setFileError: actions.setFileError,
    submittingAnswer: actions.submittingAnswer,
    uploadProgress: actions.uploadProgress,
    autoSaveStatus: actions.autoSaveStatus,
    fileInputRef: actions.fileInputRef,
    studentFullName: sync.studentFullName,
    bookingWindow: actions.bookingWindow,
    studentAliases: actions.studentAliases,
    studentBookedSlots: actions.studentBookedSlots,
    portalSyncProgress: sync.portalSyncProgress,
    handlePortalSplashComplete: sync.handlePortalSplashComplete,
    sortedClasses: actions.sortedClasses,
    homeworkSessions: actions.homeworkSessions,
    filteredClasses: actions.filteredClasses,
    totalPages: actions.totalPages,
    paginatedClasses: actions.paginatedClasses,
    paginatedHomework: actions.paginatedHomework,
    pendingHomeworkBadgeCount: actions.pendingHomeworkBadgeCount,
    handleUpdateStudentFromPortal: actions.handleUpdateStudentFromPortal,
    handleDownloadHomework: actions.handleDownloadHomework,
    handleFileChange: actions.handleFileChange,
    handleSelectHomeworkForSubmission: actions.handleSelectHomeworkForSubmission,
    handleSubmitAnswer: actions.handleSubmitAnswer,
    handleSubmitQuiz: actions.handleSubmitQuiz,
    handleWithdrawSubmission: actions.handleWithdrawSubmission,
    handleNavigateToHomework: (id: string) => {
      sync.setActivePortalTab('homework');
      setTarget(id);
    },
    handleStudentTouchStart: actions.handleStudentTouchStart,
    handleStudentTouchEnd: actions.handleStudentTouchEnd,
  };
};
