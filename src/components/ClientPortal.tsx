import { CURRENT_APP_VERSION } from '../appVersion';
import React from 'react';
import { BookOpen, AlertCircle, CreditCard, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { WaterDropletToastContainer } from './ui/WaterDropletToast';
import { ClientNotificationBell } from './student-portal/ClientNotificationBell';
import { LearnerAvatar } from './ui/LearnerAvatar';
import { DataSyncSplash } from './ui/DataSyncSplash';
import { getVietQrBankId } from './student-portal/StudentPortalUtils';
import { ClientHistoryTab } from './client-portal/ClientHistoryTab';
import { ClientPaymentTab } from './client-portal/ClientPaymentTab';
import { ClientPortalModals } from './client-portal/ClientPortalModals';
import { ClientProfileOverviewSection } from './client-portal/ClientProfileOverviewSection';
import { useClientPortalData, ClientTabType } from '../hooks/useClientPortalData';

interface Props {
  tutorId: string;
  studentId: string;
  initialSynced?: boolean;
}

export default function ClientPortal({ tutorId, studentId, initialSynced = false }: Props) {
  const c = useClientPortalData(tutorId, studentId, initialSynced);

  if (c.loading) {
    return (
      <DataSyncSplash
        key="client-portal-splash"
        progress={c.clientSyncProgress}
        statusText={c.syncStatusText}
        subtitle="Cổng Đối Tác & Dịch Vụ Học Thuật"
        mode="client"
        onComplete={c.handleClientSplashComplete}
      />
    );
  }

  if (c.error || !c.student) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-xl border border-red-100 max-w-md w-full text-center">
          <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">Không thể truy cập</h2>
          <p className="text-slate-600 mb-6">{c.error}</p>
          <button
            onClick={() => (window.location.href = '/')}
            className="px-6 py-3 bg-sky-500 hover:bg-sky-600 text-white rounded-xl font-medium transition-colors"
          >
            Quay lại trang chủ
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-16 font-sans selection:bg-sky-100 text-slate-800">
      <WaterDropletToastContainer />

      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 px-4 py-3 shadow-xs pt-safe">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center justify-between w-full md:w-auto">
            <div className="flex items-center gap-2.5">
              <div className="p-0.5 rounded-xl shadow-xs border border-sky-100 bg-white overflow-hidden">
                <img
                  src="/icon.svg"
                  alt="TutorFlow Logo"
                  className="w-7 h-7 rounded-lg object-contain"
                />
              </div>
              <div className="text-left flex items-center gap-2">
                <span className="font-extrabold text-[22px] tracking-tight text-slate-900 bg-gradient-to-r from-sky-500 to-teal-500 bg-clip-text text-transparent">
                  TutorFlow
                </span>
                <span className="text-[10px] font-bold text-sky-700 uppercase tracking-widest leading-none bg-sky-50 px-2 py-1 rounded-md hidden sm:inline-block border border-sky-100">
                  Khách hàng
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 md:hidden">
              <ClientNotificationBell tutorId={tutorId} studentId={studentId} />
              <div
                onClick={() => c.setShowStudentDetailsModal(true)}
                className="w-9 h-9 rounded-full bg-sky-100 border border-sky-200 flex items-center justify-center overflow-hidden shadow-sm select-none cursor-pointer"
                title="Click để xem thông tin chi tiết khách hàng"
              >
                <LearnerAvatar student={c.student} />
              </div>
            </div>
          </div>

          <div className="relative w-full md:max-w-md md:mx-4">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Tìm kiếm dịch vụ, chủ đề..."
              value={c.searchQuery}
              onChange={(e) => {
                c.setSearchQuery(e.target.value);
                c.setCurrentPage(1);
              }}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-full text-sm font-medium focus:outline-none focus:bg-white focus:border-sky-500 transition-all text-slate-700 placeholder-slate-400 shadow-sm"
            />
            {c.searchQuery && (
              <button
                onClick={() => c.setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 font-bold text-xs bg-transparent border-none"
              >
                Xóa
              </button>
            )}
          </div>

          <div className="hidden md:flex items-center gap-4 shrink-0">
            <ClientNotificationBell tutorId={tutorId} studentId={studentId} />
            <div
              onClick={() => c.setShowStudentDetailsModal(true)}
              className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
              title="Click để xem thông tin chi tiết khách hàng"
            >
              <div className="w-9 h-9 rounded-full bg-sky-100 border border-sky-200 flex items-center justify-center overflow-hidden shadow-sm select-none">
                <LearnerAvatar student={c.student} />
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="bg-white border-b border-slate-100 shadow-xs sticky top-[calc(61px+env(safe-area-inset-top,0px))] z-30 backdrop-blur-xl bg-white/95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex gap-3 py-2.5">
            {[
              { id: 'history', label: 'Lịch sử dịch vụ', icon: BookOpen },
              { id: 'payment', label: 'Thanh toán phí dịch vụ', icon: CreditCard },
            ].map((tab) => {
              const isActive = c.activePortalTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    c.setActivePortalTab(tab.id as ClientTabType);
                    if (tab.id === 'payment') c.setShowFee(true);
                  }}
                  className={`relative px-5 py-2.5 rounded-full text-sm font-bold transition-all whitespace-nowrap flex items-center gap-2 outline-none border-none cursor-pointer ${
                    isActive ? 'text-sky-600' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeClientTabPill"
                      className="absolute inset-0 bg-sky-50 rounded-full border border-sky-100/50"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-sky-600' : 'text-slate-400'}`} />
                    <span>{tab.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6 mt-6">
        <ClientProfileOverviewSection
          student={c.student}
          studentFullName={c.studentFullName}
          classesThisWeekCount={c.classesThisWeekCount}
          unpaidClassesCount={c.unpaidClassesCount}
          unpaidTotal={c.unpaidTotal}
          activePortalTab={c.activePortalTab}
          showFee={c.showFee}
          setShowFee={c.setShowFee}
          setActivePortalTab={c.setActivePortalTab}
          onOpenStudentDetails={() => c.setShowStudentDetailsModal(true)}
          onOpenWeeklySchedule={() => c.setShowWeeklyScheduleModal(true)}
          onInstallClick={c.handleInstallClick}
        />

        {c.visitedPortalTabs.has('history') && (
          <div className={c.activePortalTab === 'history' ? 'block' : 'hidden'}>
            <ClientHistoryTab
              sortedClasses={c.sortedClasses}
              paginatedClasses={c.paginatedClasses}
              currentPage={c.currentPage}
              totalPages={c.totalPages}
              setCurrentPage={c.setCurrentPage}
              downloadingFileId={c.downloadingFileId}
              downloadProgress={c.downloadProgress}
              handleDownloadHomework={c.handleDownloadHomework}
            />
          </div>
        )}

        {c.visitedPortalTabs.has('payment') && (
          <div className={c.activePortalTab === 'payment' ? 'block' : 'hidden'}>
            <ClientPaymentTab
              student={c.student}
              paymentSettings={c.paymentSettings}
              unpaidTotal={c.unpaidTotal}
              showFee={c.showFee}
              setShowFee={c.setShowFee}
              copiedField={c.copiedField}
              copyToClipboard={c.copyToClipboard}
              getVietQrBankId={getVietQrBankId}
              getTransferNote={c.getTransferNote}
              qrNonce={c.qrNonce}
              qrSeconds={c.qrSecondsRef.current}
              isQrExpired={c.isQrExpired}
              isQrRefreshing={c.isQrRefreshing}
              formatQrTime={c.formatQrTime}
              handleRefreshClientQr={c.handleRefreshClientQr}
              setZoomedQr={c.setZoomedQr}
              downloadQrCode={c.downloadQrCode}
              pendingNotification={c.pendingNotification}
              submittingPayment={c.submittingPayment}
              handleConfirmPayment={c.handleConfirmPayment}
            />
          </div>
        )}
      </div>

      <ClientPortalModals
        student={c.student}
        studentFullName={c.studentFullName}
        showStudentDetailsModal={c.showStudentDetailsModal}
        setShowStudentDetailsModal={c.setShowStudentDetailsModal}
        showWeeklyScheduleModal={c.showWeeklyScheduleModal}
        setShowWeeklyScheduleModal={c.setShowWeeklyScheduleModal}
        zoomedQr={c.zoomedQr}
        setZoomedQr={c.setZoomedQr}
        showInstallGuide={c.showInstallGuide}
        setShowInstallGuide={c.setShowInstallGuide}
        installActiveTab={c.installActiveTab}
        setInstallActiveTab={c.setInstallActiveTab}
        paymentSettings={c.paymentSettings}
        qrNonce={c.qrNonce}
        isQrExpired={c.isQrExpired}
        getVietQrBankId={getVietQrBankId}
        getTransferNote={c.getTransferNote}
        sysPermission={c.sysPermission}
        requestSysPermission={c.requestSysPermission}
        sendSysTestNotification={c.sendSysTestNotification}
      />

      <footer className="max-w-7xl mx-auto mt-16 pt-8 pb-12 border-t border-slate-200/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold text-slate-400 px-4">
        <p>
          © 2026 TutorFlow. Được gửi từ{' '}
          <span className="font-bold text-slate-500">TutorFlow Platform</span>.
        </p>
        <div className="flex items-center gap-1.5 px-3 py-1 bg-white border border-slate-200/50 rounded-full select-none text-slate-500 hover:bg-slate-50 hover:text-slate-600 transition-all">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          <span>Version {CURRENT_APP_VERSION}</span>
        </div>
      </footer>
    </div>
  );
}
