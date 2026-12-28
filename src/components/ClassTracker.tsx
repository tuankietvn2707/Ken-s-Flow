import React, { useState } from 'react';
import { Student, StudentGroup, ClassSession } from '../types';
import { Plus, AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { soundEffects } from '../utils/soundEffects';
import { ThemeSettings } from './ThemeSettingsModal';
import NationalDayThemeBanner, { NationalDaySubStyle } from './dashboard/NationalDayThemeBanner';
import TetTabRibbon from './dashboard/TetTabRibbon';
import { ClassTrackerKpiCards } from './class-tracker/ClassTrackerKpiCards';
import { ClassSessionFormModal } from './class-tracker/ClassSessionFormModal';
import { ClassArchiveModal } from './class-tracker/ClassArchiveModal';
import { ClassRecentSessionsCard } from './class-tracker/ClassRecentSessionsCard';
import { useClassTrackerController } from '../hooks/useClassTrackerController';

interface ClassTrackerProps {
  students: Student[];
  groups?: StudentGroup[];
  classes: ClassSession[];
  allClasses?: ClassSession[];
  archivedClasses?: ClassSession[];
  isArchiveModalOpen?: boolean;
  onCloseArchiveModal?: () => void;
  addClass: (cls: ClassSession, onUploadProgress?: (progress: number) => void) => Promise<void> | void;
  updateClass: (
    cls: ClassSession,
    onUploadProgress?: (progress: number) => void
  ) => Promise<void> | void;
  deleteClass: (id: string) => Promise<void> | void;
  themeSettings?: ThemeSettings;
  setThemeSettings?: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  onOpenThemeSettings?: () => void;
}

const ClassTracker: React.FC<ClassTrackerProps> = ({
  students,
  groups = [],
  classes,
  allClasses,
  archivedClasses = [],
  isArchiveModalOpen,
  onCloseArchiveModal,
  addClass,
  updateClass,
  deleteClass,
  themeSettings,
  setThemeSettings,
  onOpenThemeSettings,
}: ClassTrackerProps) => {
  const c = useClassTrackerController({
    students,
    groups,
    classes,
    allClasses,
    archivedClasses,
    addClass,
    updateClass,
    deleteClass,
  });

  const [localSubStyle, setLocalSubStyle] = useState<NationalDaySubStyle>('classic-red');
  const isNationalDayActive = themeSettings
    ? themeSettings.activeThemeId === 'national-day' && themeSettings.isNationalDayEnabled
    : false;
  const isTetActive = themeSettings?.activeThemeId === 'tet';
  const currentSubStyle = themeSettings ? themeSettings.subStyle : localSubStyle;

  const handleSubStyleChange = (newStyle: NationalDaySubStyle) => {
    if (setThemeSettings) {
      setThemeSettings((prev) => {
        const updated = { ...prev, subStyle: newStyle };
        localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
        return updated;
      });
    } else {
      setLocalSubStyle(newStyle);
    }
  };

  return (
    <div className={`space-y-8 pb-10 relative z-0 px-1 sm:px-2 pt-1 ${isTetActive ? 'tet-tab-page' : ''}`}>
      {!isNationalDayActive && !isTetActive && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-gradient-to-b from-sky-400/15 via-indigo-400/10 to-transparent rounded-full pointer-events-none -z-10 blur-3xl"></div>
      )}

      {isNationalDayActive && (
        <NationalDayThemeBanner
          subStyle={currentSubStyle}
          onChangeSubStyle={handleSubStyleChange}
          onOpenThemeSettings={onOpenThemeSettings}
        />
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.1 }}
        className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
      >
        <div className="flex flex-col gap-1 items-start">
          {isTetActive && (
            <TetTabRibbon
              label="Tết Đinh Mùi 2027 · Quản Lý Buổi Học"
              onOpenThemeSettings={onOpenThemeSettings}
            />
          )}
          <h1
            className={`text-3xl sm:text-4xl font-extrabold tracking-tight pb-1 ${
              isNationalDayActive
                ? 'text-[#ffff00] font-black drop-shadow-md'
                : isTetActive
                ? 'tet-tab-heading'
                : 'animate-rainbow-text text-3d-premium'
            }`}
          >
            {isTetActive ? (
              <>
                <span>Classes Tracker</span>
                <img src="/don-loc/xuan/mai-vang.svg" alt="" aria-hidden="true" />
              </>
            ) : (
              'Classes Tracker'
            )}
          </h1>
          <p
            className={`font-medium text-lg ${
              isNationalDayActive
                ? 'text-white/90 drop-shadow-sm'
                : isTetActive
                ? 'text-[#785b46]'
                : 'text-slate-600'
            }`}
          >
            Manage schedule and payment status
          </p>
        </div>
        <Button
          onClick={() => {
            soundEffects.playOpen();
            c.setIsFormOpen(true);
          }}
          className={`flex items-center gap-2 ${
            isNationalDayActive
              ? 'text-[#ffff00] bg-[#da251d] hover:bg-[#eb2d25] hover:border-[#ffff00] hover:shadow-[0_0_15px_rgba(255,255,0,0.6)] border-[#b01e18] border-b-[#8a1713] shadow-[#da251d]/20'
              : isTetActive
              ? 'text-[#fff7dc] bg-gradient-to-b from-[#c32b19] to-[#a11d14] hover:from-[#d43522] hover:to-[#b32218] border-[#e7ae5e] border-b-[#7c160e] shadow-[#aa291c]/20'
              : 'text-white bg-sky-500 hover:bg-sky-400 border-sky-600 border-b-sky-700 shadow-sky-500/15'
          } font-black h-12 px-6 rounded-2xl border-2 border-b-[6px] active:border-b-[2px] active:translate-y-[4px] transition-all duration-75 select-none shrink-0`}
        >
          <Plus className="w-5 h-5 shrink-0" />
          <span>Add Class Record</span>
        </Button>
      </motion.div>

      <div
        className={
          isTetActive
            ? 'rounded-[28px] border border-[#e7c488]/80 bg-gradient-to-b from-[#fffbf0]/85 to-[#fff5dd]/70 p-2.5 sm:p-3.5 shadow-[0_8px_28px_rgba(153,41,19,0.06)]'
            : ''
        }
      >
        <ClassTrackerKpiCards
          isNationalDayActive={isNationalDayActive}
          isTetActive={isTetActive}
          totalClassesRecorded={c.totalClassesRecorded}
          totalPaidClasses={c.totalPaidClasses}
          totalUnpaidClasses={c.totalUnpaidClasses}
          totalCollectedRevenue={c.totalCollectedRevenue}
        />
      </div>

      <ClassSessionFormModal
        isOpen={c.isFormOpen}
        editingId={c.editingId}
        onClose={c.closeForm}
        onSubmit={c.handleSubmit}
        formError={c.formError}
        formData={c.formData}
        setFormData={c.setFormData}
        students={students}
        groups={groups}
        isClientForForm={c.isClientForForm}
        isSubmitting={c.isSubmitting}
        hasHomeworkFile={c.hasHomeworkFile}
        setHasHomeworkFile={c.setHasHomeworkFile}
        homeworkFile={c.homeworkFile}
        setHomeworkFile={c.setHomeworkFile}
        fileError={c.fileError}
        setFileError={c.setFileError}
        handleFileChange={c.handleFileChange}
        handleDownloadFile={c.handleDownloadFile}
        isDownloading={c.isDownloading}
        isLoadingClassDetail={c.isLoadingClassDetail}
        classDetailError={c.classDetailError}
        onRetryClassDetail={() => {
          const target = classes.find((item) => item.id === c.editingId);
          if (target) void c.hydrateClassOnEdit(target);
        }}
        uploadProgress={c.uploadProgress}
      />

      <div className={isTetActive ? 'tet-harmonized-panel' : ''}>
        <ClassRecentSessionsCard
          sortedClasses={c.sortedClasses}
          paginatedClasses={c.paginatedClasses}
          searchQuery={c.searchQuery}
          setSearchQuery={c.setSearchQuery}
          filterMonth={c.filterMonth}
          setFilterMonth={c.setFilterMonth}
          filterYear={c.filterYear}
          setFilterYear={c.setFilterYear}
          availableYears={c.availableYears}
          statusFilter={c.statusFilter}
          setStatusFilter={c.setStatusFilter}
          filterCounts={c.filterCounts}
          currentPage={c.currentPage}
          setCurrentPage={c.setCurrentPage}
          itemsPerPage={c.itemsPerPage}
          totalPages={c.totalPages}
          getStudentName={c.getStudentName}
          getStudentRole={c.getStudentRole}
          onEdit={c.editClass}
          onDelete={(id) => c.setConfirmDeleteId(id)}
        />
      </div>

      <Modal
        isOpen={!!c.confirmDeleteId}
        onClose={() => c.setConfirmDeleteId(null)}
        maxWidth="sm"
        title="Confirm Deletion"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => c.setConfirmDeleteId(null)}
              className="flex-1 font-semibold rounded-[16px]"
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={c.confirmDelete}
              disabled={c.isDeleting}
              className="flex-1 font-semibold rounded-[16px]"
            >
              {c.isDeleting ? 'Deleting...' : 'Delete'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col items-center pt-2 pb-6">
          <div className="flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-rose-50 to-red-50 border border-white shadow-[0_4px_16px_rgba(244,63,94,0.1)] ring-1 ring-rose-100 mb-6 relative">
            <div className="absolute inset-0 bg-rose-400/20 rounded-full animate-ping opacity-50"></div>
            <AlertTriangle className="w-8 h-8 text-rose-500 relative z-10" />
          </div>
          <p className="text-sky-800/90 text-center text-[15px] leading-relaxed max-w-[260px]">
            Are you sure you want to delete this class? This action{' '}
            <span className="font-bold text-rose-600">cannot be undone</span>.
          </p>
        </div>
      </Modal>

      <ClassArchiveModal
        isOpen={Boolean(isArchiveModalOpen && onCloseArchiveModal)}
        onClose={() => onCloseArchiveModal?.()}
        archivedClasses={archivedClasses}
        students={students}
        isArchiveLoaded={c.isArchiveLoaded}
        setIsArchiveLoaded={c.setIsArchiveLoaded}
        onEditClass={c.editClass}
        onDeleteClass={(id) => c.setConfirmDeleteId(id)}
      />
    </div>
  );
};
export default React.memo(ClassTracker);
