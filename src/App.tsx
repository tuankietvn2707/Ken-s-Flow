import { TetMusicProvider } from './components/theme/TetMusic';
import { ThemeSharingContext } from './components/theme/PortalThemeSwitch';
import { CURRENT_APP_VERSION } from './appVersion';
import React, { useState } from 'react';
import { Toaster, toast } from 'sonner';
import { AnimatePresence } from 'motion/react';
import { soundEffects } from './utils/soundEffects';
import {
  TAB_ROUTES,
  ROUTE_TO_TAB,
  TAB_TITLES,
  getTabFromPathname,
} from './utils/appNavigation';
import {
  FAST_CACHE_KEYS,
  readFastCache,
  writeFastCache,
} from './utils/appCache';
import { parseDateSafe } from './types';
import { recordDevStartupPerf } from './utils/tutorQueryHelpers';
import { useTutorSyncAndNavigation } from './hooks/useTutorSyncAndNavigation';
import { useTutorCrudActions } from './hooks/useTutorCrudActions';
import { DataSyncSplash } from './components/ui/DataSyncSplash';
import { WaterDropletToastContainer } from './components/ui/WaterDropletToast';
import { SharpStar } from './components/dashboard/NationalDayThemeBanner';
import { AppNavbar } from './components/layout/AppNavbar';
import { AppMobileDock } from './components/layout/AppMobileDock';
import { AppGlobalModals } from './components/layout/AppGlobalModals';
import { AppActiveTabContent } from './components/layout/AppActiveTabContent';
import Login from './components/Login';
import Onboarding from './components/Onboarding';
import TetAtmosphere from './components/dashboard/TetAtmosphere';
import './components/dashboard/tet.css';

const LandingPage = React.lazy(() => import('./components/LandingPage'));
const Fireworks = React.lazy(() => import('./components/dashboard/Fireworks'));
const Snowfall = React.lazy(() => import('./components/dashboard/Snowfall'));
const ChristmasAtmosphere = React.lazy(() => import('./components/dashboard/ChristmasAtmosphere'));
const ChristmasMusicFloatingWidget = React.lazy(
  () => import('./components/dashboard/ChristmasMusicFloatingWidget')
);

export {
  TAB_ROUTES,
  ROUTE_TO_TAB,
  TAB_TITLES,
  getTabFromPathname,
  FAST_CACHE_KEYS,
  readFastCache,
  writeFastCache,
};

export default function App() {
  const [soundEnabled, setSoundEnabled] = useState(soundEffects.isEnabled());
  const [isSoundSettingsOpen, setIsSoundSettingsOpen] = useState(false);
  const [isGlobalHistoryOpen, setIsGlobalHistoryOpen] = useState(false);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const [isHomeworkArchiveModalOpen, setIsHomeworkArchiveModalOpen] = useState(false);
  const [isNotificationSettingsOpen, setIsNotificationSettingsOpen] = useState(false);
  const [isAppUpdateModalOpen, setIsAppUpdateModalOpen] = useState(false);
  const [isThemeSettingsOpen, setIsThemeSettingsOpen] = useState(false);
  const [isExportDataModalOpen, setIsExportDataModalOpen] = useState(false);

  const isAnyModalOpen =
    isGlobalHistoryOpen ||
    isArchiveModalOpen ||
    isHomeworkArchiveModalOpen ||
    isNotificationSettingsOpen ||
    isAppUpdateModalOpen ||
    isThemeSettingsOpen;

  const {
    user,
    displayName,
    isLoggingIn,
    setIsLoggingIn,
    showOnboarding,
    loadingAuth,
    showSplash,
    syncProgress,
    syncStatusText,
    loadingData,
    isProcessing,
    setIsProcessing,
    students,
    setStudents,
    classes,
    setClasses,
    revenueHistoryClasses,
    groups,
    setGroups,
    transactions,
    financeHistory,
    setFinanceHistory,
    loadingFinanceHistory,
    financeHistoryError,
    ensureFinanceHistoryLoaded,
    ensureDeferredFinanceLoaded,
    goals,
    salarySlips,
    setSalarySlips,
    initialBalance,
    notifications,
    themeSettings,
    setThemeSettings,
    sharing,
    activeTab,
    setActiveTab,
    showInstallGuide,
    setShowInstallGuide,
    handleInstallClick,
    handleTouchStart,
    handleTouchEnd,
    handleSaveProfile,
    handleLogout,
    handleSplashComplete,
  } = useTutorSyncAndNavigation({ isAnyModalOpen });

  React.useEffect(() => {
    if (import.meta.env.DEV && !loadingAuth && !showSplash && user) {
      recordDevStartupPerf('dashboardUnoccluded', { loadingData });
    }
  }, [loadingAuth, showSplash, loadingData, user]);

  React.useEffect(() => {
    if (isGlobalHistoryOpen && user) {
      ensureFinanceHistoryLoaded().catch(() => {});
    }
  }, [isGlobalHistoryOpen, user, ensureFinanceHistoryLoaded]);

  React.useEffect(() => {
    if (isExportDataModalOpen && user) {
      ensureDeferredFinanceLoaded().catch(() => {});
    }
  }, [isExportDataModalOpen, user, ensureDeferredFinanceLoaded]);

  const {
    sendImmediateExpenseReminder,
    markClassesAsPaid,
    confirmNotificationPayment,
    deleteNotification,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotificationDoc,
    addStudent,
    updateStudent,
    deleteStudent,
    addGroup,
    updateGroup,
    deleteGroup,
    addClass,
    updateClass,
    deleteClass,
    deleteFinanceHistory,
    undoLastPayment,
    addSalarySlip,
    updateSalarySlip,
    deleteSalarySlip,
  } = useTutorCrudActions({
    user,
    students,
    classes,
    notifications,
    setStudents,
    setClasses,
    setGroups,
    setFinanceHistory,
    setSalarySlips,
    setIsProcessing,
  });

  const toggleSound = () => {
    const nextVal = !soundEnabled;
    soundEffects.setEnabled(nextVal);
    setSoundEnabled(nextVal);
    if (nextVal) {
      soundEffects.playSuccess();
      toast.success('Đã bật hiệu ứng âm thanh 🔊');
    } else {
      soundEffects.playClick();
      toast.info('Đã tắt hiệu ứng âm thanh 🔇');
    }
  };

  const now = new Date();
  const dashboardLight = themeSettings.activeThemeId === 'tet' && activeTab === 'dashboard'
    ? (themeSettings.tetNight ? 'night' : 'day')
    : undefined;
  const cutoffDate = new Date(now.getFullYear(), now.getMonth() - 3, 1);
  const activeClasses = classes.filter((c) => parseDateSafe(c.date) >= cutoffDate);
  const archivedClasses = classes.filter((c) => parseDateSafe(c.date) < cutoffDate);

  return (
    <ThemeSharingContext.Provider value={sharing}>
      <AnimatePresence>
        {(loadingAuth || (Boolean(user) && showSplash)) && (
          <DataSyncSplash
            key="apple-keynote-splash"
            progress={syncProgress}
            statusText={syncStatusText}
            mode="tutor"
            onComplete={handleSplashComplete}
          />
        )}
      </AnimatePresence>

      {loadingAuth ? null : !user ? (
        isLoggingIn ? (
          <Login onBackToHome={() => setIsLoggingIn(false)} />
        ) : (
          <React.Suspense fallback={<div className="min-h-screen bg-[#FBFBFD]" />}>
            <LandingPage onStartLogin={() => setIsLoggingIn(true)} />
          </React.Suspense>
        )
      ) : showOnboarding && !showSplash ? (
        <Onboarding onSave={handleSaveProfile} />
      ) : (
        <TetMusicProvider key={user.uid} uid={user.uid} active={themeSettings.activeThemeId === 'tet'}>
        <div
          data-tet-light={dashboardLight}
          data-tet-motion={themeSettings.activeThemeId === 'tet' ? String(themeSettings.enableTetMotion !== false) : undefined}
          className={`min-h-screen text-slate-900 font-sans relative ${
            themeSettings.activeThemeId === 'national-day'
              ? 'bg-transparent'
              : themeSettings.activeThemeId === 'christmas'
                ? 'bg-gradient-to-b from-emerald-50/40 via-teal-50/20 to-slate-50'
                : themeSettings.activeThemeId === 'tet'
                  ? 'tet-app bg-[#fff8e9]'
                  : 'bg-slate-50'
          }`}
        >
          <Toaster position="top-center" richColors theme={dashboardLight === 'night' ? 'dark' : 'light'} />
          <WaterDropletToastContainer />

          {themeSettings.activeThemeId === 'tet' && (
            <TetAtmosphere motionEnabled={themeSettings.enableTetMotion !== false} />
          )}

          {themeSettings.activeThemeId === 'national-day' && (
            <>
              <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-[#da251d]">
                <div className="absolute inset-0 flex items-center justify-center">
                  <SharpStar className="w-[120vw] h-[120vw] sm:w-[80vw] sm:h-[80vw] max-w-[1000px] max-h-[1000px] text-[#ffff00] fill-[#ffff00] opacity-25" />
                </div>
              </div>
              {themeSettings.enableFireworks === true && (
                <React.Suspense fallback={null}>
                  <Fireworks zIndex={40} />
                </React.Suspense>
              )}
            </>
          )}

          {themeSettings.activeThemeId === 'christmas' && (
            <React.Suspense fallback={null}>
              <ChristmasAtmosphere subStyle={themeSettings.christmasSubStyle || 'forest-pine'} />
              {themeSettings.enableSnowfall !== false && <Snowfall zIndex={40} density={24} />}
              {themeSettings.enableChristmasMusic !== false && (
                <ChristmasMusicFloatingWidget
                  themeSettings={themeSettings}
                  setThemeSettings={setThemeSettings}
                  onOpenSettings={() => setIsThemeSettingsOpen(true)}
                />
              )}
            </React.Suspense>
          )}

          <AppNavbar
            user={user}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            isTetTheme={themeSettings.activeThemeId === 'tet'}
            soundEnabled={soundEnabled}
            toggleSound={toggleSound}
            notifications={notifications}
            students={students}
            classes={classes}
            onConfirmNotificationPayment={confirmNotificationPayment}
            onDeleteNotification={deleteNotification}
            onMarkNotificationAsRead={markNotificationAsRead}
            onMarkAllNotificationsAsRead={markAllNotificationsAsRead}
            onDeleteNotificationDoc={deleteNotificationDoc}
            handleLogout={handleLogout}
            onViewHistory={() => setIsGlobalHistoryOpen(true)}
            onOpenArchive={() => {
              setActiveTab('classes');
              setIsArchiveModalOpen(true);
            }}
            onOpenHomeworkArchive={() => {
              setActiveTab('homework');
              setIsHomeworkArchiveModalOpen(true);
            }}
            onShowInstallGuide={handleInstallClick}
            onOpenNotificationSettings={() => setIsNotificationSettingsOpen(true)}
            onOpenSoundSettings={() => setIsSoundSettingsOpen(true)}
            onOpenThemeSettings={() => setIsThemeSettingsOpen(true)}
            onOpenAppUpdate={() => setIsAppUpdateModalOpen(true)}
            onOpenExportData={() => setIsExportDataModalOpen(true)}
          />

          <AppMobileDock
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            isTetTheme={themeSettings.activeThemeId === 'tet'}
          />

          <main
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="relative z-10 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-[calc(5.25rem+env(safe-area-inset-top,0px))] sm:pt-[calc(7.5rem+env(safe-area-inset-top,0px))] pb-24 sm:pb-28 select-text"
          >
            <AppActiveTabContent
              loadingData={loadingData}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              user={user}
              displayName={displayName}
              students={students}
              groups={groups}
              classes={classes}
              revenueHistoryClasses={revenueHistoryClasses}
              activeClasses={activeClasses}
              archivedClasses={archivedClasses}
              salarySlips={salarySlips}
              themeSettings={themeSettings}
              setThemeSettings={setThemeSettings}
              onOpenThemeSettings={() => setIsThemeSettingsOpen(true)}
              isArchiveModalOpen={isArchiveModalOpen}
              onCloseArchiveModal={() => setIsArchiveModalOpen(false)}
              isHomeworkArchiveModalOpen={isHomeworkArchiveModalOpen}
              onCloseHomeworkArchiveModal={() => setIsHomeworkArchiveModalOpen(false)}
              addGroup={addGroup}
              updateGroup={updateGroup}
              deleteGroup={deleteGroup}
              addStudent={addStudent}
              updateStudent={updateStudent}
              deleteStudent={deleteStudent}
              addClass={addClass}
              updateClass={updateClass}
              deleteClass={deleteClass}
              markClassesAsPaid={markClassesAsPaid}
              undoLastPayment={undoLastPayment}
              addSalarySlip={addSalarySlip}
              updateSalarySlip={updateSalarySlip}
              deleteSalarySlip={deleteSalarySlip}
            />

            <footer
              className={`mt-16 pt-6 border-t flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold ${
                themeSettings.activeThemeId === 'tet'
                  ? 'border-[#ebd09c] text-[#8a654a]'
                  : 'border-slate-100/60 text-slate-400'
              }`}
            >
              <p>© 2026 TutorFlow. All rights reserved.</p>
              <div
                className={`flex items-center gap-1.5 px-3 py-1 border rounded-full select-none transition-all ${
                  themeSettings.activeThemeId === 'tet'
                    ? 'bg-[#fff5dc] border-[#e7c488] text-[#8c1d13] hover:bg-[#ffecc2]'
                    : 'bg-slate-50 border-slate-100 text-slate-500 hover:bg-slate-100 hover:text-slate-600'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    themeSettings.activeThemeId === 'tet'
                      ? 'bg-[#aa291c]'
                      : 'bg-emerald-500'
                  }`}
                ></span>
                <span>Version {CURRENT_APP_VERSION}</span>
              </div>
            </footer>
          </main>

          <AppGlobalModals
            user={user}
            students={students}
            classes={classes}
            groups={groups}
            transactions={transactions}
            financeHistory={financeHistory}
            salarySlips={salarySlips}
            goals={goals}
            initialBalance={initialBalance}
            themeSettings={themeSettings}
            setThemeSettings={setThemeSettings}
            isThemeSettingsOpen={isThemeSettingsOpen}
            setIsThemeSettingsOpen={setIsThemeSettingsOpen}
            showInstallGuide={showInstallGuide}
            setShowInstallGuide={setShowInstallGuide}
            isGlobalHistoryOpen={isGlobalHistoryOpen}
            setIsGlobalHistoryOpen={setIsGlobalHistoryOpen}
            loadingFinanceHistory={loadingFinanceHistory}
            financeHistoryError={financeHistoryError}
            onRetryFinanceHistory={() => ensureFinanceHistoryLoaded(true)}
            isNotificationSettingsOpen={isNotificationSettingsOpen}
            setIsNotificationSettingsOpen={setIsNotificationSettingsOpen}
            isAppUpdateModalOpen={isAppUpdateModalOpen}
            setIsAppUpdateModalOpen={setIsAppUpdateModalOpen}
            isSoundSettingsOpen={isSoundSettingsOpen}
            setIsSoundSettingsOpen={setIsSoundSettingsOpen}
            isExportDataModalOpen={isExportDataModalOpen}
            setIsExportDataModalOpen={setIsExportDataModalOpen}
            isProcessing={isProcessing}
            deleteFinanceHistory={deleteFinanceHistory}
            sendImmediateExpenseReminder={sendImmediateExpenseReminder}
          />
        </div>
        </TetMusicProvider>
      )}
    </ThemeSharingContext.Provider>
  );
}
