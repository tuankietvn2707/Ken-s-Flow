import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { doc, updateDoc } from 'firebase/firestore';
import { toast } from 'sonner';
import { QRCodeSVG } from 'qrcode.react';
import { Student, ClassSession } from '../types';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { auth, db } from '../firebase';
import { CurriculumTracker } from './curriculum/CurriculumTracker';
import { StudentDetailHeroCard, StudentDetailTabKey } from './student-detail/StudentDetailHeroCard';
import { StudentDetailTabs } from './student-detail/StudentDetailTabs';

interface Props {
  student: Student;
  classes: ClassSession[];
  onClose: () => void;
  onEdit: (student: Student) => void;
  onUpdateStudent?: (student: Student) => void;
  markClassesAsPaid?: (
    studentId: string,
    classIds: string[],
    studentName: string,
    amount: number,
    unpaidSessions: number
  ) => void;
}

export default function StudentDetail({
  student,
  classes,
  onClose,
  onEdit,
  onUpdateStudent,
  markClassesAsPaid,
}: Props) {
  const [currentStudent, setCurrentStudent] = useState<Student>(student);
  const [activeTab, setActiveTab] = useState<StudentDetailTabKey>('curriculum');
  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [sessionSearch, setSessionSearch] = useState('');
  const [teacherNotes, setTeacherNotes] = useState(student.notes || '');
  const [isSavingNotes, setIsSavingNotes] = useState(false);

  const handleUpdateStudentInternal = (updated: Student) => {
    setCurrentStudent(updated);
    if (onUpdateStudent) onUpdateStudent(updated);
  };

  const toggleMonth = (monthKey: string) => {
    setExpandedMonths((prev) => ({ ...prev, [monthKey]: !prev[monthKey] }));
  };

  const copyToClipboard = async (text: string, type: 'link' | 'id' | 'phone' = 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'link') {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
        toast.success('Đã sao chép liên kết vào bộ nhớ tạm!');
      } else if (type === 'id') {
        setCopiedId(true);
        setTimeout(() => setCopiedId(false), 2000);
        toast.success('Đã sao chép mã học viên!');
      } else {
        setCopiedPhone(true);
        setTimeout(() => setCopiedPhone(false), 2000);
        toast.success('Đã sao chép số điện thoại!');
      }
    } catch (err) {
      console.error('Failed to copy text: ', err);
      toast.error('Không thể sao chép văn bản.');
    }
  };

  const handleSaveNotes = async () => {
    if (!auth.currentUser) {
      toast.error('Bạn cần đăng nhập để lưu ghi chú.');
      return;
    }
    setIsSavingNotes(true);
    try {
      const studentDocRef = doc(db, 'users', auth.currentUser.uid, 'students', currentStudent.id);
      await updateDoc(studentDocRef, { notes: teacherNotes });
      handleUpdateStudentInternal({ ...currentStudent, notes: teacherNotes });
      toast.success('Đã lưu ghi chú sư phạm thành công!');
    } catch (err) {
      console.error('Error saving teacher notes:', err);
      toast.error('Lỗi khi lưu ghi chú. Vui lòng thử lại.');
    } finally {
      setIsSavingNotes(false);
    }
  };

  const curriculums = currentStudent.curriculums || [];
  const totalUnits = curriculums.reduce((sum, c) => sum + (c.units?.length || c.totalUnits || 0), 0);
  const completedUnits = curriculums.reduce((sum, c) => sum + (c.completedUnits || 0), 0);
  const overallPercentage = totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0;

  const studentFullName =
    currentStudent.lastName && currentStudent.firstName
      ? `${currentStudent.lastName} ${currentStudent.firstName}`
      : currentStudent.name || 'Học viên';

  const unpaidClasses = classes.filter((c) => c.studentId === currentStudent.id && !c.isPaid);
  const paidClasses = classes.filter((c) => c.studentId === currentStudent.id && c.isPaid);

  const totalUnpaidDuration = unpaidClasses.reduce(
    (sum, c) => sum + (c.duration !== undefined ? Number(c.duration) : 1),
    0
  );
  const totalUnpaidAmount = totalUnpaidDuration * (currentStudent.fee || 0);

  const currentYear = new Date().getFullYear();
  const studentAge = currentStudent.birthYear ? currentYear - Number(currentStudent.birthYear) : null;
  const cleanPhone = currentStudent.phone ? currentStudent.phone.replace(/[^0-9]/g, '') : '';
  const publicPortalUrl = `${window.location.origin}/shared/${auth.currentUser?.uid}/${currentStudent.id}`;

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2.5">
          <span className="text-slate-800 font-bold">Hồ Sơ Học Viên:</span>
          <span className="text-sky-700 font-black underline decoration-sky-300 decoration-2 underline-offset-4">
            {studentFullName}
          </span>
        </div>
      }
      maxWidth="5xl"
    >
      <div className="space-y-6 flex-1 text-slate-800">
        <StudentDetailHeroCard
          currentStudent={currentStudent}
          studentFullName={studentFullName}
          studentAge={studentAge}
          cleanPhone={cleanPhone}
          copiedId={copiedId}
          onCopyId={() => copyToClipboard(currentStudent.id, 'id')}
          onOpenShare={() => setShowShareModal(true)}
          onEditStudent={() => {
            onClose();
            onEdit(currentStudent);
          }}
          unpaidClasses={unpaidClasses}
          paidClassesCount={paidClasses.length}
          totalUnpaidAmount={totalUnpaidAmount}
          curriculumsCount={curriculums.length}
          totalUnits={totalUnits}
          completedUnits={completedUnits}
          overallPercentage={overallPercentage}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />

        <div>
          {activeTab === 'curriculum' ? (
            <div className="space-y-6">
              <CurriculumTracker student={currentStudent} onUpdateStudent={handleUpdateStudentInternal} />
            </div>
          ) : (
            <StudentDetailTabs
              activeTab={activeTab}
              currentStudent={currentStudent}
              studentFullName={studentFullName}
              studentAge={studentAge}
              unpaidClasses={unpaidClasses}
              paidClasses={paidClasses}
              totalUnpaidDuration={totalUnpaidDuration}
              totalUnpaidAmount={totalUnpaidAmount}
              markClassesAsPaid={markClassesAsPaid}
              sessionSearch={sessionSearch}
              setSessionSearch={setSessionSearch}
              expandedMonths={expandedMonths}
              toggleMonth={toggleMonth}
              copiedPhone={copiedPhone}
              copiedLink={copiedLink}
              onCopyText={copyToClipboard}
              onEdit={onEdit}
              onClose={onClose}
              teacherNotes={teacherNotes}
              setTeacherNotes={setTeacherNotes}
              isSavingNotes={isSavingNotes}
              onSaveNotes={handleSaveNotes}
            />
          )}
        </div>

        <AnimatePresence>
          {showShareModal && (
            <Modal
              isOpen={true}
              onClose={() => setShowShareModal(false)}
              title="Chia Sẻ Cổng Học Viên / Public Link"
              maxWidth="md"
            >
              <div className="flex flex-col items-center py-4 space-y-5 text-center">
                <div className="bg-sky-50 text-sky-800 p-4 rounded-2xl text-xs font-medium border border-sky-100 w-full leading-relaxed">
                  Học viên hoặc phụ huynh quét mã QR bên dưới hoặc truy cập đường link để xem thời khóa biểu, tiến độ
                  sách và lịch sử học tập.
                </div>

                <div className="p-4 bg-white rounded-2xl shadow-sm border border-slate-200">
                  <QRCodeSVG value={publicPortalUrl} size={220} level="Q" includeMargin={true} />
                </div>

                <div className="w-full space-y-2 text-left">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Liên kết truy cập công khai:
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={publicPortalUrl}
                      className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs outline-none text-slate-700 font-mono"
                    />
                    <Button
                      variant={copiedLink ? 'default' : 'secondary'}
                      className="px-4 py-2.5 rounded-xl text-xs shrink-0 cursor-pointer font-bold"
                      onClick={() => copyToClipboard(publicPortalUrl, 'link')}
                    >
                      {copiedLink ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4 text-slate-600" />}
                    </Button>
                  </div>
                </div>
              </div>
            </Modal>
          )}
        </AnimatePresence>
      </div>
    </Modal>
  );
}
