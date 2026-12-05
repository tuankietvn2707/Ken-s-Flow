import React from 'react';
import { AnimatePresence } from 'motion/react';
import { History } from 'lucide-react';
import { User } from 'firebase/auth';
import { Modal } from '../ui/Modal';
import type { ThemeSettings } from '../ThemeSettingsModal';
import {
  Student,
  StudentGroup,
  ClassSession,
  Transaction,
  Goal,
  FinanceHistoryRecord,
  SalarySlip,
} from '../../types';

const FinanceHistory = React.lazy(() => import('../FinanceHistory'));
const NotificationSettingsModal = React.lazy(() => import('../NotificationSettingsModal'));
const SoundSettingsModal = React.lazy(() =>
  import('../SoundSettingsModal').then((m) => ({ default: m.SoundSettingsModal }))
);
const ThemeSettingsModal = React.lazy(() =>
  import('../ThemeSettingsModal').then((m) => ({ default: m.ThemeSettingsModal }))
);
const AppUpdateModal = React.lazy(() =>
  import('../AppUpdateModal').then((m) => ({ default: m.AppUpdateModal }))
);
const PwaWidgetGuideModal = React.lazy(() =>
  import('../PwaWidgetGuideModal').then((m) => ({ default: m.PwaWidgetGuideModal }))
);
const ExportDataModal = React.lazy(() =>
  import('../ExportDataModal').then((m) => ({ default: m.ExportDataModal }))
);

interface AppGlobalModalsProps {
  user: User | null;
  students: Student[];
  classes: ClassSession[];
  groups: StudentGroup[];
  transactions: Transaction[];
  financeHistory: FinanceHistoryRecord[];
  salarySlips: SalarySlip[];
  goals: Goal[];
  initialBalance: { cash: number; banking: number };
  themeSettings: ThemeSettings;
  setThemeSettings: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  isThemeSettingsOpen: boolean;
  setIsThemeSettingsOpen: (open: boolean) => void;
  showInstallGuide: boolean;
  setShowInstallGuide: (open: boolean) => void;
  isGlobalHistoryOpen: boolean;
  setIsGlobalHistoryOpen: (open: boolean) => void;
  loadingFinanceHistory?: boolean;
  financeHistoryError?: string | null;
  onRetryFinanceHistory?: () => Promise<any>;
  isNotificationSettingsOpen: boolean;
  setIsNotificationSettingsOpen: (open: boolean) => void;
  isAppUpdateModalOpen: boolean;
  setIsAppUpdateModalOpen: (open: boolean) => void;
  isSoundSettingsOpen: boolean;
  setIsSoundSettingsOpen: (open: boolean) => void;
  isExportDataModalOpen: boolean;
  setIsExportDataModalOpen: (open: boolean) => void;
  isProcessing: boolean;
  deleteFinanceHistory: (batchIdStr: string) => Promise<void>;
  sendImmediateExpenseReminder: () => Promise<void>;
}

export const AppGlobalModals: React.FC<AppGlobalModalsProps> = ({
  user,
  students,
  classes,
  groups,
  transactions,
  financeHistory,
  salarySlips,
  goals,
  initialBalance,
  themeSettings,
  setThemeSettings,
  isThemeSettingsOpen,
  setIsThemeSettingsOpen,
  showInstallGuide,
  setShowInstallGuide,
  isGlobalHistoryOpen,
  setIsGlobalHistoryOpen,
  loadingFinanceHistory = false,
  financeHistoryError = null,
  onRetryFinanceHistory,
  isNotificationSettingsOpen,
  setIsNotificationSettingsOpen,
  isAppUpdateModalOpen,
  setIsAppUpdateModalOpen,
  isSoundSettingsOpen,
  setIsSoundSettingsOpen,
  isExportDataModalOpen,
  setIsExportDataModalOpen,
  isProcessing,
  deleteFinanceHistory,
  sendImmediateExpenseReminder,
}) => {
  return (
    <>
      {isThemeSettingsOpen && (
        <React.Suspense fallback={null}>
          <ThemeSettingsModal
            isOpen={isThemeSettingsOpen}
            onClose={() => setIsThemeSettingsOpen(false)}
            themeSettings={themeSettings}
            setThemeSettings={setThemeSettings}
            onExportData={() => setIsExportDataModalOpen(true)}
          />
        </React.Suspense>
      )}

      {showInstallGuide && (
        <React.Suspense fallback={null}>
          <PwaWidgetGuideModal
            isOpen={showInstallGuide}
            onClose={() => setShowInstallGuide(false)}
            students={students}
            classes={classes}
          />
        </React.Suspense>
      )}

      <Modal
        isOpen={isGlobalHistoryOpen}
        onClose={() => setIsGlobalHistoryOpen(false)}
        maxWidth="5xl"
        title="Transaction History"
      >
        <div className="mb-4">
          {loadingFinanceHistory && financeHistory.length === 0 ? (
            <div className="text-center py-20 bg-sky-50/50 rounded-[32px] border border-sky-100/50">
              <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sky-800 font-semibold text-base">Đang tải lịch sử giao dịch...</p>
            </div>
          ) : financeHistoryError && financeHistory.length === 0 ? (
            <div className="text-center py-16 bg-rose-50/50 rounded-[32px] border border-rose-100">
              <p className="text-rose-700 font-bold mb-2">Không thể tải lịch sử giao dịch</p>
              <p className="text-rose-500 text-sm mb-4">{financeHistoryError}</p>
              {onRetryFinanceHistory && (
                <button
                  type="button"
                  onClick={() => onRetryFinanceHistory().catch(() => {})}
                  className="px-4 py-2 bg-rose-600 text-white rounded-xl text-sm font-bold hover:bg-rose-700 transition-colors cursor-pointer"
                >
                  Thử lại
                </button>
              )}
            </div>
          ) : financeHistory.length > 0 ? (
            <React.Suspense fallback={<div className="p-8 text-center text-slate-400">Loading history...</div>}>
              <FinanceHistory
                financeHistory={financeHistory}
                deleteFinanceHistory={deleteFinanceHistory}
              />
            </React.Suspense>
          ) : (
            <div className="text-center py-20 bg-sky-50/50 rounded-[32px] border border-sky-100/50 shadow-inner">
              <History className="w-16 h-16 text-sky-200 mx-auto mb-4" />
              <p className="text-sky-800 font-medium text-lg">No transaction history yet.</p>
              <p className="text-sky-600/70 mt-1">
                History will appear when you confirm tuition collection.
              </p>
            </div>
          )}
        </div>
      </Modal>

      {isNotificationSettingsOpen && (
        <React.Suspense fallback={null}>
          <NotificationSettingsModal
            isOpen={isNotificationSettingsOpen}
            onClose={() => setIsNotificationSettingsOpen(false)}
            onSendImmediateTest={sendImmediateExpenseReminder}
          />
        </React.Suspense>
      )}

      {isAppUpdateModalOpen && (
        <React.Suspense fallback={null}>
          <AppUpdateModal
            isOpen={isAppUpdateModalOpen}
            onClose={() => setIsAppUpdateModalOpen(false)}
            tutorId={user?.uid}
          />
        </React.Suspense>
      )}

      <AnimatePresence>
        {isSoundSettingsOpen && (
          <React.Suspense fallback={null}>
            <SoundSettingsModal onClose={() => setIsSoundSettingsOpen(false)} />
          </React.Suspense>
        )}
      </AnimatePresence>

      {isExportDataModalOpen && (
        <React.Suspense fallback={null}>
          <ExportDataModal
            isOpen={isExportDataModalOpen}
            onClose={() => setIsExportDataModalOpen(false)}
            user={user}
            students={students}
            classes={classes}
            groups={groups}
            transactions={transactions}
            financeHistory={financeHistory}
            salarySlips={salarySlips}
            goals={goals}
            initialBalance={initialBalance}
          />
        </React.Suspense>
      )}

      {isProcessing && (
        <div
          id="loading-overlay"
          className="fixed inset-0 z-[120] flex items-center justify-center bg-sky-900/20"
        >
          <div className="flex flex-col items-center bg-white/80 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/60">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-sky-200 border-b-sky-600 mb-4"></div>
            <span className="text-sky-950 font-bold tracking-tight">Processing...</span>
          </div>
        </div>
      )}
    </>
  );
};
