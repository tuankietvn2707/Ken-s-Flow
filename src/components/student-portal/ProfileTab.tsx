import React from 'react';
import { ArrowLeft, BookOpen, Contact } from 'lucide-react';
import type { Student } from '../../types';
import { CurriculumTracker } from '../curriculum/CurriculumTracker';
import { DashboardStudentInfoCard } from './dashboard/DashboardStudentInfoCard';
import type { PortalTabType } from './StudentPortalUtils';

interface ProfileTabProps {
  student: Student;
  studentFullName: string;
  setActivePortalTab: (tab: PortalTabType) => void;
  onUpdateStudent?: (student: Student) => void;
  isNationalDayTheme?: boolean;
}

export function ProfileTab({
  student,
  studentFullName,
  setActivePortalTab,
  onUpdateStudent,
  isNationalDayTheme,
}: ProfileTabProps) {
  const gender = student.gender === 'Female' ? 'Nữ' : student.gender === 'Male' ? 'Nam' : student.gender;
  return (
    <main className="portal-profile">
      <DashboardStudentInfoCard student={student} studentFullName={studentFullName} />
      <div className="grid gap-4 md:grid-cols-2">
        <section className="portal-paper">
          <h3>
            <Contact size={19} /> Hồ sơ cá nhân
          </h3>
          <dl className="portal-fields">
            <div>
              <dt>Mã học viên</dt>
              <dd>{student.id}</dd>
            </div>
            <div>
              <dt>Năm sinh</dt>
              <dd>{student.birthYear || '—'}</dd>
            </div>
            <div>
              <dt>Giới tính</dt>
              <dd>{gender || '—'}</dd>
            </div>
          </dl>
        </section>
        <section className="portal-paper">
          <h3>
            <BookOpen size={19} /> Kế hoạch học tập
          </h3>
          <dl className="portal-fields">
            <div>
              <dt>Mục tiêu</dt>
              <dd>{student.goal || 'Chưa cập nhật'}</dd>
            </div>
            <div>
              <dt>Lịch học cố định</dt>
              <dd>{student.schedule || 'Thống nhất theo từng buổi'}</dd>
            </div>
            {student.notes && (
              <div>
                <dt>Ghi chú</dt>
                <dd>{student.notes}</dd>
              </div>
            )}
          </dl>
        </section>
      </div>
      <CurriculumTracker
        student={student}
        onUpdateStudent={onUpdateStudent}
        isNationalDayTheme={isNationalDayTheme}
      />
      <button type="button" className="portal-cta" onClick={() => setActivePortalTab('home')}>
        <ArrowLeft size={15} /> Quay về trang chủ
      </button>
    </main>
  );
}
