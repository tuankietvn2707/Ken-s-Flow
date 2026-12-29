import React from 'react';
import { ChevronRight } from 'lucide-react';
import { formatVND, type Student } from '../../../types';
import { LearnerAvatar } from '../../ui/LearnerAvatar';

export function DashboardStudentInfoCard({
  student,
  studentFullName,
  onOpen,
}: {
  student: Student;
  studentFullName: string;
  onOpen?: () => void;
}) {
  const full = !onOpen;
  return (
    <section className="portal-paper portal-identity">
      <div className="flex items-center gap-4">
        <div className="portal-portrait">
          <LearnerAvatar student={student} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="portal-kicker">Thông tin học viên</p>
          <h2>{studentFullName || student.name}</h2>
          <p className="portal-caption">
            {student.classCode && <>{student.classCode} · </>}TF-{student.id.slice(0, 8).toUpperCase()}
          </p>
        </div>
        {onOpen ? (
          <button
            type="button"
            className="portal-expand"
            onClick={onOpen}
            aria-label="Xem hồ sơ học viên"
          >
            <ChevronRight size={18} />
          </button>
        ) : (
          <span className="portal-art" aria-hidden="true" />
        )}
      </div>
      <dl className="portal-facts">
        <div>
          <dt>Trạng thái</dt>
          <dd>{student.status === 'inactive' ? 'Tạm nghỉ' : 'Đang học'}</dd>
        </div>
        <div>
          <dt>Học phí mỗi buổi</dt>
          <dd>{Number.isFinite(student.fee) ? formatVND(student.fee) : 'Chưa cập nhật'}</dd>
        </div>
        {full && (
          <>
            <div>
              <dt>Trình độ hiện tại</dt>
              <dd>{student.currentLevel || '—'}</dd>
            </div>
            <div>
              <dt>Nghề nghiệp</dt>
              <dd>{student.occupation || '—'}</dd>
            </div>
          </>
        )}
      </dl>
    </section>
  );
}
