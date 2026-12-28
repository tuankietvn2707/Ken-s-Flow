import React from 'react';
import { User } from 'firebase/auth';
import Dashboard from '../Dashboard';
import { Student, StudentGroup, ClassSession, SalarySlip } from '../../types';
import type { ChartClassSummary } from '../../services/tutorDetailService';
import type { ThemeSettings } from '../ThemeSettingsModal';

const StudentManagement = React.lazy(() => import('../StudentManagement'));
const ClassTracker = React.lazy(() => import('../ClassTracker'));
const HomeworkManagement = React.lazy(() => import('../HomeworkManagement'));
const BookingManager = React.lazy(() => import('../dashboard/BookingManager'));
const FinancialTracking = React.lazy(() => import('../FinancialTracking'));
const SalaryTracker = React.lazy(() => import('../SalaryTracker'));

interface AppActiveTabContentProps {
  loadingData: boolean;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: User | null;
  displayName: string;
  students: Student[];
  groups: StudentGroup[];
  classes: ClassSession[];
  revenueHistoryClasses?: ChartClassSummary[];
  activeClasses: ClassSession[];
  archivedClasses: ClassSession[];
  salarySlips: SalarySlip[];
  themeSettings: ThemeSettings;
  setThemeSettings: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  onOpenThemeSettings: () => void;
  isArchiveModalOpen: boolean;
  onCloseArchiveModal: () => void;
  isHomeworkArchiveModalOpen: boolean;
  onCloseHomeworkArchiveModal: () => void;
  addGroup: (group: StudentGroup) => Promise<void>;
  updateGroup: (group: StudentGroup) => Promise<void>;
  deleteGroup: (groupId: string) => Promise<void>;
  addStudent: (student: Student) => Promise<void>;
  updateStudent: (student: Student, quiet?: boolean) => Promise<void>;
  deleteStudent: (id: string) => Promise<void>;
  addClass: (cls: ClassSession, onUploadProgress?: (progress: number) => void) => Promise<void>;
  updateClass: (cls: ClassSession, onUploadProgress?: (progress: number) => void) => Promise<void>;
  deleteClass: (id: string) => Promise<void>;
  markClassesAsPaid: (
    studentId: string,
    classIds: string[] | undefined,
    studentName: string,
    amount: number,
    unpaidSessions: number
  ) => Promise<void>;
  undoLastPayment: (studentId: string) => Promise<void>;
  addSalarySlip: (slip: SalarySlip) => Promise<void>;
  updateSalarySlip: (slip: SalarySlip) => Promise<void>;
  deleteSalarySlip: (id: string) => Promise<void>;
}

export function AppActiveTabContent({
  loadingData,
  activeTab,
  setActiveTab,
  user,
  displayName,
  students,
  groups,
  classes,
  revenueHistoryClasses = [],
  activeClasses,
  archivedClasses,
  salarySlips,
  themeSettings,
  setThemeSettings,
  onOpenThemeSettings,
  isArchiveModalOpen,
  onCloseArchiveModal,
  isHomeworkArchiveModalOpen,
  onCloseHomeworkArchiveModal,
  addGroup,
  updateGroup,
  deleteGroup,
  addStudent,
  updateStudent,
  deleteStudent,
  addClass,
  updateClass,
  deleteClass,
  markClassesAsPaid,
  undoLastPayment,
  addSalarySlip,
  updateSalarySlip,
  deleteSalarySlip,
}: AppActiveTabContentProps) {
  if (loadingData) {
    return (
      <div className="py-10">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="skeleton h-10 w-1/3"></div>
          <div className="skeleton h-5 w-1/2 opacity-60"></div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4">
            <div className="skeleton-card h-40"></div>
            <div className="skeleton-card h-40" style={{ animationDelay: '0.15s' }}></div>
            <div className="skeleton-card h-40" style={{ animationDelay: '0.3s' }}></div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4">
            <div className="skeleton-card h-96"></div>
            <div className="skeleton-card h-96" style={{ animationDelay: '0.2s' }}></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full">
      {activeTab === 'dashboard' && (
        <div className="w-full animate-fade-in">
          <Dashboard
            students={students}
            groups={groups}
            classes={classes}
            revenueHistoryClasses={revenueHistoryClasses}
            salarySlips={salarySlips}
            setActiveTab={setActiveTab}
            displayName={displayName}
            addClass={addClass}
            updateStudent={updateStudent}
            themeSettings={themeSettings}
            setThemeSettings={setThemeSettings}
            onOpenThemeSettings={onOpenThemeSettings}
          />
        </div>
      )}

      {activeTab === 'students' && (
        <div className="w-full animate-fade-in">
          <React.Suspense
            fallback={<div className="skeleton-card h-[600px] w-full rounded-3xl" />}
          >
            <StudentManagement
              students={students}
              groups={groups}
              addGroup={addGroup}
              updateGroup={updateGroup}
              deleteGroup={deleteGroup}
              addStudent={addStudent}
              updateStudent={updateStudent}
              deleteStudent={deleteStudent}
              classes={classes}
              markClassesAsPaid={markClassesAsPaid}
              themeSettings={themeSettings}
              setThemeSettings={setThemeSettings}
              onOpenThemeSettings={onOpenThemeSettings}
            />
          </React.Suspense>
        </div>
      )}

      {activeTab === 'classes' && (
        <div className="w-full animate-fade-in">
          <React.Suspense
            fallback={<div className="skeleton-card h-[600px] w-full rounded-3xl" />}
          >
            <ClassTracker
              students={students}
              groups={groups}
              classes={activeClasses}
              archivedClasses={archivedClasses}
              isArchiveModalOpen={isArchiveModalOpen}
              onCloseArchiveModal={onCloseArchiveModal}
              addClass={addClass}
              updateClass={updateClass}
              deleteClass={deleteClass}
              themeSettings={themeSettings}
              setThemeSettings={setThemeSettings}
              onOpenThemeSettings={onOpenThemeSettings}
            />
          </React.Suspense>
        </div>
      )}

      {activeTab === 'homework' && (
        <div className="w-full animate-fade-in">
          <React.Suspense
            fallback={<div className="skeleton-card h-[600px] w-full rounded-3xl" />}
          >
            <HomeworkManagement
              students={students}
              classes={classes}
              updateClass={updateClass}
              addClass={addClass}
              themeSettings={themeSettings}
              setThemeSettings={setThemeSettings}
              onOpenThemeSettings={onOpenThemeSettings}
              isHomeworkArchiveModalOpen={isHomeworkArchiveModalOpen}
              onCloseHomeworkArchiveModal={onCloseHomeworkArchiveModal}
            />
          </React.Suspense>
        </div>
      )}

      {activeTab === 'booking' && (
        <div className="w-full animate-fade-in">
          <React.Suspense
            fallback={<div className="skeleton-card h-[600px] w-full rounded-3xl" />}
          >
            <BookingManager
              tutorId={user?.uid || ''}
              tutorName={displayName || user?.displayName || 'Giáo viên'}
              students={students}
              themeSettings={themeSettings}
              onOpenThemeSettings={onOpenThemeSettings}
            />
          </React.Suspense>
        </div>
      )}

      {activeTab === 'finances' && (
        <div className="w-full animate-fade-in">
          <React.Suspense
            fallback={<div className="skeleton-card h-[600px] w-full rounded-3xl" />}
          >
            <FinancialTracking
              tutorId={user?.uid}
              students={students}
              classes={classes}
              markClassesAsPaid={markClassesAsPaid}
              undoLastPayment={undoLastPayment}
              themeSettings={themeSettings}
              setThemeSettings={setThemeSettings}
              onOpenThemeSettings={onOpenThemeSettings}
            />
          </React.Suspense>
        </div>
      )}

      {activeTab === 'salary' && (
        <div className="w-full animate-fade-in">
          <React.Suspense
            fallback={<div className="skeleton-card h-[600px] w-full rounded-3xl" />}
          >
            <SalaryTracker
              salarySlips={salarySlips}
              addSalarySlip={addSalarySlip}
              updateSalarySlip={updateSalarySlip}
              deleteSalarySlip={deleteSalarySlip}
              themeSettings={themeSettings}
              setThemeSettings={setThemeSettings}
              onOpenThemeSettings={onOpenThemeSettings}
            />
          </React.Suspense>
        </div>
      )}
    </div>
  );
}
