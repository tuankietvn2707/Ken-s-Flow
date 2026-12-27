import { AvatarPicker } from './student-detail/AvatarPicker';
import { portraitFor } from '../lib/learnerAvatars';
import { getTeacherShareLink } from '../utils/portalAuthSession';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { doc, QueryDocumentSnapshot, updateDoc } from 'firebase/firestore';
import { toast } from 'sonner';
import { QRCodeSVG } from 'qrcode.react';
import { Student, ClassSession } from '../types';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { auth, db } from '../firebase';
import { CurriculumTracker } from './curriculum/CurriculumTracker';
import { StudentDetailHeroCard, StudentDetailTabKey } from './student-detail/StudentDetailHeroCard';
import { StudentDetailTabs } from './student-detail/StudentDetailTabs';
import {
  fetchStudentClassesCounts,
  fetchStudentDetailDoc,
  fetchStudentPaidHistoryPage,
  fetchStudentUnpaidClasses,
  invalidateStudentDetailCache,
  primeStudentDetailCache,
} from '../services/tutorDetailService';
import { mergeAndSortClasses, RequestSequenceGuard } from '../utils/tutorQueryHelpers';
import { calculateSessionFee } from '../utils/financialCalculations';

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

const HISTORY_PAGE_SIZE = 10;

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
  const [avatarDraft, setAvatarDraft] = useState<string | null>(null);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [sessionSearch, setSessionSearch] = useState('');
  const [teacherNotes, setTeacherNotes] = useState(student.notes || '');
  const [isSavingNotes, setIsSavingNotes] = useState(false);

  // Demand-driven per-student detail & paginated history states
  const requestGuardRef = useRef(new RequestSequenceGuard());
  const [isLoadingProfileDetail, setIsLoadingProfileDetail] = useState(false);
  const [profileDetailError, setProfileDetailError] = useState<string | null>(null);
  const [remoteUnpaidClasses, setRemoteUnpaidClasses] = useState<ClassSession[] | null>(null);
  const [paidHistory, setPaidHistory] = useState<ClassSession[]>([]);
  const [paidTotalCount, setPaidTotalCount] = useState<number>(0);
  const [paidCursor, setPaidCursor] = useState<QueryDocumentSnapshot | null>(null);
  const [hasMoreHistory, setHasMoreHistory] = useState(false);
  const [fallbackRemainingPaid, setFallbackRemainingPaid] = useState<ClassSession[] | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isLoadingMoreHistory, setIsLoadingMoreHistory] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const loadStudentOnOpen = useCallback(
    async (targetStudent: Student) => {
      const uid = auth.currentUser?.uid;
      const seq = requestGuardRef.current.next();
      setCurrentStudent(targetStudent);
      setTeacherNotes(targetStudent.notes || '');
      setExpandedMonths({});
      setSessionSearch('');
      setRemoteUnpaidClasses(null);
      setPaidHistory([]);
      setPaidCursor(null);
      setHasMoreHistory(false);
      setFallbackRemainingPaid(null);
      setProfileDetailError(null);
      setHistoryError(null);

      if (!uid) return;

      setIsLoadingProfileDetail(true);
      setIsLoadingHistory(true);
      try {
        const [freshStudent, unpaidList, counts, firstPaidPage] = await Promise.all([
          fetchStudentDetailDoc(uid, targetStudent.id),
          fetchStudentUnpaidClasses(uid, targetStudent.id),
          fetchStudentClassesCounts(uid, targetStudent.id),
          fetchStudentPaidHistoryPage(uid, targetStudent.id, HISTORY_PAGE_SIZE, null),
        ]);

        // Discard late response if user closed modal or switched to another student
        if (!requestGuardRef.current.isCurrent(seq)) return;

        if (freshStudent) {
          setCurrentStudent(freshStudent);
          setTeacherNotes(freshStudent.notes || '');
        }
        setRemoteUnpaidClasses(unpaidList);
        setPaidTotalCount(counts.paidCount);
        setPaidHistory(firstPaidPage.items);
        setPaidCursor(firstPaidPage.cursor);
        setHasMoreHistory(firstPaidPage.hasMore);
        if (firstPaidPage.fallbackAllItems) {
          setFallbackRemainingPaid(firstPaidPage.fallbackAllItems.slice(HISTORY_PAGE_SIZE));
        }
      } catch (err) {
        if (!requestGuardRef.current.isCurrent(seq)) return;
        const msg = err instanceof Error ? err.message : 'Không thể tải dữ liệu học viên.';
        setProfileDetailError(msg);
        setHistoryError(msg);
      } finally {
        if (requestGuardRef.current.isCurrent(seq)) {
          setIsLoadingProfileDetail(false);
          setIsLoadingHistory(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    void loadStudentOnOpen(student);
    return () => {
      // Cancel/ignore any in-flight detail loads when modal closes or student changes
      requestGuardRef.current.invalidate();
    };
  }, [student.id, loadStudentOnOpen]);

  useEffect(() => {
    setCurrentStudent(prev => ({...prev, profileAvatar: student.profileAvatar}));
  }, [student.id, student.profileAvatar]);

  async function saveAvatar() {
    const uid = auth.currentUser?.uid;
    if (!uid || !avatarDraft || savingAvatar) return;
    setSavingAvatar(true);
    try {
      await updateDoc(doc(db, 'users', uid, 'students', student.id), {profileAvatar: avatarDraft});
      invalidateStudentDetailCache(uid, student.id);
      setCurrentStudent(prev => ({...prev, profileAvatar: avatarDraft}));
      setAvatarDraft(null);
      toast.success('Đã cập nhật ảnh đại diện.');
    } catch {
      toast.error('Chưa lưu được ảnh. Hãy kiểm tra kết nối và thử lại.');
    } finally {
      setSavingAvatar(false);
    }
  }

  const handleLoadMoreHistory = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    if (!uid || isLoadingMoreHistory || !hasMoreHistory) return;

    const activeStudentId = currentStudent.id;

    if (fallbackRemainingPaid) {
      const nextChunk = fallbackRemainingPaid.slice(0, HISTORY_PAGE_SIZE);
      const rest = fallbackRemainingPaid.slice(HISTORY_PAGE_SIZE);
      setPaidHistory((prev) => mergeAndSortClasses(prev, nextChunk));
      setFallbackRemainingPaid(rest);
      setHasMoreHistory(rest.length > 0);
      return;
    }

    if (!paidCursor) {
      setHasMoreHistory(false);
      return;
    }

    setIsLoadingMoreHistory(true);
    setHistoryError(null);
    const guardToken = requestGuardRef.current.next();
    try {
      const nextPage = await fetchStudentPaidHistoryPage(
        uid,
        activeStudentId,
        HISTORY_PAGE_SIZE,
        paidCursor
      );
      if (!requestGuardRef.current.isCurrent(guardToken)) return;
      setPaidHistory((prev) => mergeAndSortClasses(prev, nextPage.items));
      setPaidCursor(nextPage.cursor);
      setHasMoreHistory(nextPage.hasMore);
    } catch (err) {
      if (!requestGuardRef.current.isCurrent(guardToken)) return;
      setHistoryError(err instanceof Error ? err.message : 'Không thể tải thêm lịch sử.');
    } finally {
      if (requestGuardRef.current.isCurrent(guardToken)) {
        setIsLoadingMoreHistory(false);
      }
    }
  }, [currentStudent.id, fallbackRemainingPaid, hasMoreHistory, isLoadingMoreHistory, paidCursor]);

  // If user searches inside history while older pages remain unloaded, load remaining pages automatically
  // so search results always reflect the student's full history scope.
  useEffect(() => {
    if (
      activeTab === 'history' &&
      sessionSearch.trim().length > 0 &&
      hasMoreHistory &&
      !isLoadingMoreHistory &&
      !isLoadingHistory
    ) {
      void handleLoadMoreHistory();
    }
  }, [activeTab, sessionSearch, hasMoreHistory, isLoadingMoreHistory, isLoadingHistory, handleLoadMoreHistory]);

  const handleUpdateStudentInternal = (updated: Student) => {
    setCurrentStudent(updated);
    if (auth.currentUser?.uid) {
      primeStudentDetailCache(auth.currentUser.uid, updated);
    }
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

  const unpaidClasses =
    remoteUnpaidClasses !== null
      ? remoteUnpaidClasses
      : classes.filter((c) => c.studentId === currentStudent.id && !c.isPaid);
  const fallbackRecentPaid = classes.filter((c) => c.studentId === currentStudent.id && c.isPaid);
  const paidClasses = paidHistory.length > 0 ? paidHistory : isLoadingHistory ? [] : fallbackRecentPaid;
  const effectivePaidTotalCount = Math.max(paidTotalCount, paidClasses.length);

  const handleMarkClassesAsPaidWrapped = markClassesAsPaid
    ? (
        studentId: string,
        classIds: string[],
        studentName: string,
        amount: number,
        unpaidSessions: number
      ) => {
        markClassesAsPaid(studentId, classIds, studentName, amount, unpaidSessions);
        if (auth.currentUser?.uid) {
          invalidateStudentDetailCache(auth.currentUser.uid, studentId);
        }
        const paidNow = unpaidClasses
          .filter((c) => classIds.includes(c.id))
          .map((c) => ({ ...c, isPaid: true }));
        setRemoteUnpaidClasses((prev) => (prev ? prev.filter((c) => !classIds.includes(c.id)) : prev));
        setPaidHistory((prev) => mergeAndSortClasses(paidNow, prev));
        setPaidTotalCount((prev) => prev + paidNow.length);
      }
    : undefined;

  const totalUnpaidDuration = unpaidClasses.reduce(
    (sum, c) => sum + (c.duration !== undefined ? Number(c.duration) : 1),
    0
  );
  const totalUnpaidAmount = unpaidClasses.reduce(
    (sum, c) => sum + calculateSessionFee(c, currentStudent),
    0
  );

  const currentYear = new Date().getFullYear();
  const studentAge = currentStudent.birthYear ? currentYear - Number(currentStudent.birthYear) : null;
  const cleanPhone = currentStudent.phone ? currentStudent.phone.replace(/[^0-9]/g, '') : '';
  const [share, setShare] = useState<{id:string,url:string,error?:boolean} | null>(null);
  const portalStudentId = currentStudent.id;
  useEffect(() => {
    const tutorId = auth.currentUser?.uid;
    if (!tutorId || (!showShareModal && activeTab !== 'payment')) return;
    let current = true;
    setShare(null);
    getTeacherShareLink(tutorId,portalStudentId).then(url => {
      if (current) setShare({id:portalStudentId,url});
    }).catch(() => {
      if (current) setShare({id:portalStudentId,url:'',error:true});
    });
    return () => { current = false; };
  },[showShareModal,activeTab,portalStudentId]);
  const publicPortalUrl = share?.id === portalStudentId ? share.url : '';
  const shareStatus = share?.error ? 'Không thể tạo liên kết. Vui lòng thử lại.' : 'Đang tạo liên kết riêng…';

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
        {avatarDraft && (
          <div className="rounded-3xl border border-sky-200 bg-sky-50 p-3">
            <AvatarPicker open value={avatarDraft} onChange={setAvatarDraft} disabled={savingAvatar}/>
            <div className="flex justify-end mt-3 gap-2">
              <Button variant="ghost" disabled={savingAvatar} onClick={() => setAvatarDraft(null)}>Hủy</Button>
              <Button disabled={savingAvatar} onClick={saveAvatar}>{savingAvatar ? 'Đang lưu…' : 'Lưu ảnh'}</Button>
            </div>
          </div>
        )}
        <StudentDetailHeroCard
          onEditAvatar={() => setAvatarDraft(portraitFor(currentStudent).id)}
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
          paidClassesCount={effectivePaidTotalCount}
          totalUnpaidAmount={totalUnpaidAmount}
          curriculumsCount={curriculums.length}
          totalUnits={totalUnits}
          completedUnits={completedUnits}
          overallPercentage={overallPercentage}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />

        <div>
          {isLoadingProfileDetail && (
            <div className="mb-3 flex items-center gap-2 text-xs text-sky-600 font-semibold px-1">
              <div className="w-3.5 h-3.5 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
              <span>Đang cập nhật hồ sơ & số liệu mới nhất...</span>
            </div>
          )}
          {profileDetailError && (
            <div className="mb-3 flex items-center justify-between gap-2 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2 text-xs text-rose-700">
              <span>{profileDetailError}</span>
              <button
                type="button"
                onClick={() => void loadStudentOnOpen(currentStudent)}
                className="font-bold underline cursor-pointer shrink-0"
              >
                Thử lại
              </button>
            </div>
          )}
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
              paidTotalCount={effectivePaidTotalCount}
              hasMoreHistory={hasMoreHistory}
              isLoadingHistory={isLoadingHistory}
              isLoadingMoreHistory={isLoadingMoreHistory}
              historyError={historyError}
              onLoadMoreHistory={handleLoadMoreHistory}
              onRetryHistory={() => void loadStudentOnOpen(currentStudent)}
              totalUnpaidDuration={totalUnpaidDuration}
              totalUnpaidAmount={totalUnpaidAmount}
              markClassesAsPaid={handleMarkClassesAsPaidWrapped}
              sessionSearch={sessionSearch}
              setSessionSearch={setSessionSearch}
              expandedMonths={expandedMonths}
              toggleMonth={toggleMonth}
              copiedPhone={copiedPhone}
              copiedLink={copiedLink}
              publicPortalUrl={publicPortalUrl}
              shareStatus={shareStatus}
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
              title="Liên kết riêng của học viên"
              maxWidth="md"
            >
              <div className="flex flex-col items-center py-4 space-y-5 text-center">
                <div className="bg-sky-50 text-sky-800 p-4 rounded-2xl text-xs font-medium border border-sky-100 w-full leading-relaxed">
                  Chỉ gửi liên kết hoặc mã QR cho học viên này hoặc phụ huynh của em. Trên mỗi thiết bị,
                  hãy mở liên kết hoặc quét mã QR một lần để vào cổng học viên.
                </div>

                <div className="p-4 bg-white rounded-2xl shadow-sm border border-slate-200">
                  {publicPortalUrl ? <QRCodeSVG value={publicPortalUrl} size={220} level="Q" includeMargin={true} /> : shareStatus}
                </div>

                <div className="w-full space-y-2 text-left">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Liên kết riêng của học viên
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
                      disabled={!publicPortalUrl}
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
