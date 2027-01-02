import { ReservationDialog } from './booking/ReservationDialog';
import React from 'react';
import { Calendar, Plus, AlertCircle, Sparkles, X, Sliders, Flower2 } from 'lucide-react';
import { soundEffects } from '../../utils/soundEffects';
import { BookingControlPanel } from './BookingControlPanel';
import { Student } from '../../types';
import { ThemeSettings } from '../ThemeSettingsModal';
import { BookingPresetsTab } from './booking/BookingPresetsTab';
import { BookingBatchCreatorTab } from './booking/BookingBatchCreatorTab';
import { BookingSingleSlotTab } from './booking/BookingSingleSlotTab';
import { BookingSlotsView } from './booking/BookingSlotsView';
import { BookingConfirmAndPreviewModals } from './booking/BookingConfirmAndPreviewModals';
import { BookingWeekNavigationCard } from './booking/BookingWeekNavigationCard';
import { BookingBentoStatsGrid } from './booking/BookingBentoStatsGrid';
import { useBookingManagerState } from '../../hooks/useBookingManagerState';

interface BookingManagerProps {
  tutorId: string;
  tutorName?: string;
  students?: Student[];
  themeSettings?: ThemeSettings;
  onOpenThemeSettings?: () => void;
}

export const BookingManager: React.FC<BookingManagerProps> = ({
  tutorId,
  students = [],
  themeSettings,
  onOpenThemeSettings,
}) => {
  const s = useBookingManagerState(tutorId, students);
  const isTetActive = themeSettings?.activeThemeId === 'tet';

  return (
    <div className={`w-full max-w-7xl mx-auto space-y-6 ${isTetActive ? 'tet-tab-page' : ''}`}>
      <div
        className={`rounded-2xl sm:rounded-[28px] p-4 sm:p-7 text-white shadow-xl relative overflow-hidden border-2 border-b-[6px] sm:border-b-[8px] ${
          isTetActive
            ? 'tet-tab-banner bg-gradient-to-br from-[#92131b] via-[#c32b19] to-[#8d101d] border-[#f2c47d] border-b-[#6f120b] shadow-[0_14px_34px_rgba(146,19,27,0.22)]'
            : 'bg-gradient-to-r from-teal-900 via-emerald-800 to-indigo-950 border-teal-600/50 border-b-teal-950'
        }`}
      >
        {isTetActive ? (
          <>
            <div className="pointer-events-none absolute inset-1.5 rounded-[18px] sm:rounded-[22px] border border-[#ffdf94]/35" />
            <img
              src="/don-loc/xuan/may-xuan.svg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute -top-3 right-8 w-36 sm:w-48 opacity-25"
            />
            <img
              src="/don-loc/xuan/mai-vang.svg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute -bottom-3 -left-3 w-24 sm:w-28 opacity-25"
            />
            <img
              src="/don-loc/en-xuan.svg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none hidden sm:block absolute top-4 right-[38%] w-16 opacity-35"
            />
          </>
        ) : (
          <div className="absolute top-0 right-0 w-96 h-96 bg-teal-400/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        )}
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          <div>
            {isTetActive ? (
              <button
                type="button"
                onClick={onOpenThemeSettings}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ffebad]/20 hover:bg-[#ffebad]/30 text-[#ffebb8] text-[11px] font-black uppercase tracking-wider mb-2 border border-[#ffdf94]/50 backdrop-blur-xs transition-colors cursor-pointer"
              >
                <Flower2 className="w-3.5 h-3.5 text-[#ffd978]" /> Xuân Đinh Mùi 2027 · Lựa Chọn Buổi Học
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-400/20 text-teal-200 text-[11px] font-bold uppercase tracking-wider mb-2 border border-teal-400/30 backdrop-blur-xs">
                <Calendar className="w-3 h-3" /> Lựa chọn buổi học
              </div>
            )}
            <h1
              className={`text-xl sm:text-2xl lg:text-3xl font-black tracking-tight ${isTetActive ? 'text-[#fff7dc] drop-shadow-xs' : 'text-white'}`}
            >
              Lựa Chọn Buổi Học
            </h1>
            <p
              className={`hidden sm:block text-xs sm:text-sm mt-1 max-w-xl ${isTetActive ? 'text-[#ffe6c4]/90' : 'text-teal-100/80'}`}
            >
              Mở và quản lý các ca dạy trong tuần để học viên chủ động lựa chọn lịch học.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full md:w-auto">
            {[
              {
                id: 'list' as const,
                label: `Danh sách (${s.slots.length})`,
                icon: Calendar,
                activeCls: isTetActive
                  ? 'bg-[#fff7dc] text-[#92131b] border-[#ffdf94] border-b-4 border-b-[#d4a14c] shadow-md'
                  : 'bg-white text-teal-950 border-white border-b-4 border-b-slate-300 shadow-md',
                idleCls: isTetActive
                  ? 'bg-[#6b0d12]/65 text-[#ffebb8] hover:bg-[#7d1218] hover:text-white border-[#e7ae5e]/45 border-b-4 border-b-[#4d080c]'
                  : 'bg-teal-950/60 text-teal-200 hover:bg-teal-900 hover:text-white border-teal-700/50 border-b-4 border-b-teal-950',
              },
              {
                id: 'create-batch' as const,
                label: 'Tạo nhanh',
                icon: Sparkles,
                activeCls: isTetActive
                  ? 'bg-[#146554] text-[#fff7dc] border-[#7fd0ad] border-b-4 border-b-[#0c3f34] shadow-md'
                  : 'bg-emerald-500 text-white border-emerald-400 border-b-4 border-b-emerald-700 shadow-md',
                idleCls: isTetActive
                  ? 'bg-[#146554]/85 text-[#e8fff3] hover:bg-[#197a65] border-[#6cc49e]/60 border-b-4 border-b-[#0c3f34]'
                  : 'bg-emerald-600/80 text-white hover:bg-emerald-600 border-emerald-500/60 border-b-4 border-b-emerald-800',
              },
              {
                id: 'customize-presets' as const,
                label: 'Cấu hình ca',
                icon: Sliders,
                activeCls: isTetActive
                  ? 'bg-gradient-to-b from-[#f7cf73] to-[#e0a63b] text-[#6d170c] border-[#ffebb8] border-b-4 border-b-[#a86a17] shadow-md'
                  : 'bg-amber-400 text-amber-950 border-amber-300 border-b-4 border-b-amber-600 shadow-md',
                idleCls: isTetActive
                  ? 'bg-[#e7ae5e]/25 text-[#ffebb8] hover:bg-[#e7ae5e]/40 hover:text-white border-[#ffdf94]/50 border-b-4 border-b-[#61100c]'
                  : 'bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 hover:text-white border-amber-400/40 border-b-4 border-b-amber-900',
              },
              {
                id: 'create-single' as const,
                label: 'Thêm ca lẻ',
                icon: Plus,
                activeCls: isTetActive
                  ? 'bg-[#ffefd0] text-[#aa291c] border-[#f2c47d] border-b-4 border-b-[#c78b36] shadow-md'
                  : 'bg-indigo-600 text-white border-indigo-500 border-b-4 border-b-indigo-800 shadow-md',
                idleCls: isTetActive
                  ? 'bg-[#6b0d12]/65 text-[#ffebb8] hover:bg-[#7d1218] hover:text-white border-[#e7ae5e]/45 border-b-4 border-b-[#4d080c]'
                  : 'bg-teal-950/60 text-teal-200 hover:bg-teal-900 hover:text-white border-teal-700/50 border-b-4 border-b-teal-950',
              },
            ].map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.id}
                  onClick={() => {
                    soundEffects.playClick();
                    s.setActiveTab(btn.id);
                  }}
                  className={`px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm transition-all duration-200 flex items-center justify-center gap-1.5 border-2 cursor-pointer ${
                    s.activeTab === btn.id ? btn.activeCls : btn.idleCls
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>{btn.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {s.errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-200 border-b-4 border-b-rose-400 text-rose-900 flex items-center justify-between gap-3 shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center gap-2.5 font-bold text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{s.errorMsg}</span>
          </div>
          <button onClick={() => s.setErrorMsg(null)} className="text-rose-600 hover:text-rose-800 p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className={isTetActive ? 'tet-harmonized-panel' : ''}>
        <BookingControlPanel
          tutorId={tutorId}
          bookingConfig={s.bookingConfig}
          onUpdateConfig={s.handleUpdateBookingConfig}
          onOpenStudentPreview={() => s.setIsStudentPreviewOpen(true)}
        />
      </div>

      <BookingWeekNavigationCard
        isTetTheme={isTetActive}
        viewingWeek={s.viewingWeek}
        currentWeek={s.currentWeek}
        nextWeek={s.nextWeek}
        totalSlotsCount={s.totalSlotsAllWeeksCount}
        viewingWeekSlotsCount={s.viewingWeekSlots.length}
        currentWeekSlotsCount={s.currentWeekSlotsCount}
        nextWeekSlotsCount={s.nextWeekSlotsCount}
        bookingConfig={s.bookingConfig}
        filterByViewingWeek={s.filterByViewingWeek}
        setFilterByViewingWeek={s.setFilterByViewingWeek}
        isAutoSchedulingWeek={s.isAutoSchedulingWeek}
        isCleaningOldSlots={s.isCleaningOldSlots}
        onPrevWeek={s.handleGoToPrevWeek}
        onCurrentWeek={s.handleGoToCurrentWeek}
        onJumpToNextWeek={s.jumpToTargetNextWeek}
        onNextWeek={s.handleGoToNextWeek}
        onAutoScheduleViewingWeek={s.handleAutoScheduleViewingWeek}
        onCleanPastClosedSlots={s.handleCleanPastClosedSlots}
        onCleanViewingWeekSlots={s.handleCleanViewingWeekSlots}
      />

      <div
        className={
          isTetActive
            ? 'rounded-[28px] border border-[#e7c488]/80 bg-gradient-to-b from-[#fffbf0]/85 to-[#fff5dd]/70 p-2.5 sm:p-3.5 shadow-[0_8px_28px_rgba(153,41,19,0.06)]'
            : ''
        }
      >
        <BookingBentoStatsGrid
          isTetTheme={isTetActive}
          stats={s.stats}
          totalSlotsCount={s.totalSlotsAllWeeksCount}
          viewingWeekSlotsCount={s.viewingWeekSlots.length}
          viewingWeekNumber={s.viewingWeek.weekNumber}
          totalBookedAllWeeks={s.totalBookedAllWeeks}
          filterByViewingWeek={s.filterByViewingWeek}
          onShowAllWeeks={() => s.setFilterByViewingWeek(false)}
        />
      </div>

      {s.activeTab === 'customize-presets' && (
        <div className={isTetActive ? 'tet-harmonized-panel' : ''}>
          <BookingPresetsTab
            weekdayPresets={s.weekdayPresets}
            weekendPresets={s.weekendPresets}
            onResetToDefault={s.handleResetPresetsToDefault}
            onGoToBatchTab={() => s.setActiveTab('create-batch')}
            onTogglePreset={s.handleTogglePreset}
            onUpdatePresetTime={s.handleUpdatePresetTime}
            onAddPreset={s.handleAddPreset}
            onDeletePreset={s.handleDeletePreset}
          />
        </div>
      )}

      {s.activeTab === 'create-batch' && (
        <div className={isTetActive ? 'tet-harmonized-panel' : ''}>
          <BookingBatchCreatorTab
            batchDates={s.batchDates}
            setBatchDates={s.setBatchDates}
            batchWeeks={s.batchWeeks}
            batchMode={s.batchMode}
            setBatchMode={s.setBatchMode}
            weekdayPresets={s.weekdayPresets}
            weekendPresets={s.weekendPresets}
            manualSelectedPresets={s.manualSelectedPresets}
            setManualSelectedPresets={s.setManualSelectedPresets}
            plannedBatchSlots={s.plannedBatchSlots}
            isSubmittingBatch={s.isSubmittingBatch}
            onQuickSelectDates={s.handleQuickSelectDates}
            onToggleBatchDate={s.toggleBatchDate}
            onCreateBatch={s.handleCreateBatch}
            onCancel={() => s.setActiveTab('list')}
            onGoToPresets={() => s.setActiveTab('customize-presets')}
          />
        </div>
      )}

      {s.activeTab === 'create-single' && (
        <div className={isTetActive ? 'tet-harmonized-panel' : ''}>
          <BookingSingleSlotTab
            students={students}
            singleDate={s.singleDate}
            setSingleDate={s.setSingleDate}
            singleStartTime={s.singleStartTime}
            setSingleStartTime={s.setSingleStartTime}
            singleEndTime={s.singleEndTime}
            setSingleEndTime={s.setSingleEndTime}
            singleNotes={s.singleNotes}
            setSingleNotes={s.setSingleNotes}
            isSubmittingSingle={s.isSubmittingSingle}
            onSubmit={s.handleCreateSingle}
            onCancel={() => s.setActiveTab('list')}
          />
        </div>
      )}

      <div className={isTetActive ? 'tet-harmonized-panel' : ''}>
        <BookingSlotsView
          isPending={s.isPending}
          slots={s.slots}
          totalSlotsCount={s.totalSlotsAllWeeksCount}
          filteredSlots={s.filteredSlots}
          groupedSlotsByDate={s.groupedSlotsByDate}
          nextWeekSlotsCount={s.nextWeekSlotsCount}
          stats={s.stats}
          viewingWeek={s.viewingWeek}
          nextWeek={s.nextWeek}
          filterStatus={s.filterStatus}
          setFilterStatus={s.setFilterStatus}
          filterDate={s.filterDate}
          setFilterDate={s.setFilterDate}
          calendarViewMode={s.calendarViewMode}
          setCalendarViewMode={s.setCalendarViewMode}
          searchQuery={s.searchQuery}
          setSearchQuery={s.setSearchQuery}
          bookedStudentsInSlots={s.bookedStudentsInSlots}
          getSlotStudentPastelColor={s.getSlotStudentPastelColor}
          isLoading={s.isLoading}
          filterByViewingWeek={s.filterByViewingWeek}
          setFilterByViewingWeek={s.setFilterByViewingWeek}
          actionSlotId={s.actionSlotId}
          onJumpToNextWeek={s.jumpToTargetNextWeek}
          onAutoScheduleViewingWeek={s.handleAutoScheduleViewingWeek}
          onOpenSingleSlotForDate={s.handleOpenSingleSlotForDate}
          onAssign={s.setAssigning}
          onCancelBooking={s.handleCancelBooking}
          onDeleteSlot={s.handleDeleteSlot}
        />
      </div>

      {s.assigning && (
        <ReservationDialog
          students={students}
          slot={s.assigning}
          onClose={() => s.setAssigning(null)}
          onAssign={s.handleAssign}
        />
      )}
      <BookingConfirmAndPreviewModals
        tutorId={tutorId}
        confirmModal={s.confirmModal}
        onCloseConfirm={() => s.setConfirmModal(null)}
        onExecuteConfirm={s.handleExecuteModalConfirm}
        isBusyConfirm={s.actionSlotId !== null || s.isCleaningOldSlots || s.isAutoSchedulingWeek}
        isStudentPreviewOpen={s.isStudentPreviewOpen}
        onClosePreview={() => s.setIsStudentPreviewOpen(false)}
      />
    </div>
  );
};

export default BookingManager;
