import React, { useState, useRef, useEffect } from 'react';
import { ReceiptText } from 'lucide-react';
import { Student, ClassSession, CustomBillData } from '../types';
import ReceiptModal from './ReceiptModal';
import TransferBillModal from './TransferBillModal';
import CustomBillCreatorModal from './CustomBillCreatorModal';
import SuccessAnimation from './SuccessAnimation';
import NationalDayThemeBanner, { NationalDaySubStyle } from './dashboard/NationalDayThemeBanner';
import { ThemeSettings } from './ThemeSettingsModal';
import { db, auth } from '../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { toast } from 'sonner';
import { triggerSuccessToast } from './ui/WaterDropletToast';
import { FinancialEntry, POPULAR_BANKS, getVietQrBankId } from './finance/financeHelpers';
import { FinanceKpiCards } from './finance/FinanceKpiCards';
import { FinanceRosterSection } from './finance/FinanceRosterSection';
import { FinancePaymentSettingsCard } from './finance/FinancePaymentSettingsCard';
import { calculateSessionFee } from '../utils/financialCalculations';
import {
  persistThemeSettings,
  safeSetCacheItem,
  emergencyCleanFirestoreStorage,
} from '../utils/storageHygiene';

interface FinancialTrackingProps {
  tutorId?: string;
  students: Student[];
  classes: ClassSession[];
  markClassesAsPaid: (
    studentId: string,
    classIds: string[],
    studentName: string,
    amount: number,
    unpaidSessions: number
  ) => void;
  undoLastPayment: (studentId: string) => void;
  themeSettings?: ThemeSettings;
  setThemeSettings?: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  onOpenThemeSettings?: () => void;
}

const QR_SESSION_SECONDS = 300;

const FinancialTracking: React.FC<FinancialTrackingProps> = ({
  tutorId: propTutorId,
  students,
  classes,
  markClassesAsPaid,
  undoLastPayment,
  themeSettings,
  setThemeSettings,
  onOpenThemeSettings,
}) => {
  const [localSubStyle, setLocalSubStyle] = useState<NationalDaySubStyle>('classic-red');
  const isNationalDayActive = themeSettings ? themeSettings.isNationalDayEnabled : true;
  const currentSubStyle = themeSettings ? themeSettings.subStyle : localSubStyle;

  const handleSubStyleChange = (newStyle: NationalDaySubStyle) => {
    if (setThemeSettings) {
      setThemeSettings((prev) => {
        const updated = { ...prev, subStyle: newStyle };
        persistThemeSettings('tutorflow_theme_settings', updated);
        return updated;
      });
    } else {
      setLocalSubStyle(newStyle);
    }
  };

  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [isTransferBillOpen, setIsTransferBillOpen] = useState(false);
  const [isCustomBillCreatorOpen, setIsCustomBillCreatorOpen] = useState(false);
  const [customBillData, setCustomBillData] = useState<CustomBillData | null>(null);
  const [customBillInitialStudent, setCustomBillInitialStudent] = useState<Student | null>(null);
  const [receiptData, setReceiptData] = useState<{
    student: Student;
    totalUnpaidSessions: number;
    potentialRevenue: number;
    totalOwed: number;
    unpaidClassIds: string[];
    unpaidClasses: ClassSession[];
  } | null>(null);
  const [showSuccessAnim, setShowSuccessAnim] = useState(false);

  const [bankId, setBankId] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNo, setAccountNo] = useState('');
  const [accountName, setAccountName] = useState('');
  const [qrTemplate, setQrTemplate] = useState<'qr_only' | 'compact' | 'compact2'>('compact2');
  const [transferNoteTemplate, setTransferNoteTemplate] = useState('TTHocphi [Tên học sinh]');
  const [enabled, setEnabled] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const qrSecondsRef = useRef<number>(QR_SESSION_SECONDS);
  const [qrNonce, setQrNonce] = useState<number>(() => Date.now());
  const [isQrExpired, setIsQrExpired] = useState<boolean>(false);
  const [isQrRefreshing, setIsQrRefreshing] = useState<boolean>(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (qrSecondsRef.current <= 1) {
        setIsQrExpired(true);
        clearInterval(timer);
        return;
      }
      qrSecondsRef.current -= 1;

      const timeEl = document.getElementById('financial-qr-time');
      if (timeEl) {
        const mins = Math.floor(qrSecondsRef.current / 60);
        const secs = qrSecondsRef.current % 60;
        timeEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      }
      const progressEl = document.getElementById('financial-qr-progress');
      if (progressEl) {
        progressEl.style.width = `${(qrSecondsRef.current / QR_SESSION_SECONDS) * 100}%`;
        progressEl.className = `h-full transition-all duration-1000 ${
          qrSecondsRef.current < 60
            ? 'bg-rose-500'
            : qrSecondsRef.current < 120
            ? 'bg-amber-500'
            : 'bg-emerald-500'
        }`;
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleResetTeacherQr = (isAuto = false) => {
    setIsQrRefreshing(true);
    setQrNonce(Date.now());
    qrSecondsRef.current = QR_SESSION_SECONDS;
    setIsQrExpired(false);

    if (isAuto) {
      toast.info('Mã QR động đã tự động cập nhật phiên bảo mật mới!');
    } else {
      toast.success('Đã làm mới mã QR động bảo mật thành công!');
    }

    setTimeout(() => setIsQrRefreshing(false), 400);
  };

  const tutorId = propTutorId || auth.currentUser?.uid;

  useEffect(() => {
    if (!tutorId) return;
    const loadPaymentSettings = async () => {
      try {
        const settingsRef = doc(db, `users/${tutorId}/settings/payment`);
        const snap = await getDoc(settingsRef);
        if (snap.exists()) {
          const data = snap.data();
          setBankId(data.bankId || '');
          setBankName(data.bankName || '');
          setAccountNo(data.accountNo || '');
          setAccountName(data.accountName || '');
          setQrTemplate(data.qrTemplate || 'compact2');
          setTransferNoteTemplate(data.transferNoteTemplate || 'TTHocphi [Tên học sinh]');
          setEnabled(data.enabled !== undefined ? data.enabled : true);
        }
      } catch (err) {
        console.error('Error loading payment settings:', err);
      }
    };
    loadPaymentSettings();
  }, [tutorId]);

  const handleSavePaymentSettings = async () => {
    const activeTutorId = tutorId || auth.currentUser?.uid;
    if (!activeTutorId) {
      toast.error('Không xác định được phiên đăng nhập giáo viên. Vui lòng tải lại trang hoặc đăng nhập lại.');
      return;
    }

    const cleanBankId = bankId.trim();
    const cleanAccountNo = accountNo.replace(/\s+/g, '').trim();
    const cleanAccountName = accountName.trim().toUpperCase();
    const cleanNoteTemplate = transferNoteTemplate.trim() || 'TTHocphi [Tên học sinh]';
    const selectedBank = POPULAR_BANKS.find((b) => b.id === cleanBankId);
    const finalBankName = (selectedBank ? selectedBank.name : bankName).trim();

    if (!cleanBankId || !cleanAccountNo || !cleanAccountName) {
      toast.warning('Vui lòng chọn ngân hàng, nhập số tài khoản và tên chủ tài khoản trước khi lưu.');
      return;
    }

    setIsSaving(true);
    try {
      const settingsRef = doc(db, `users/${activeTutorId}/settings/payment`);
      const payload = {
        bankId: cleanBankId,
        bankName: finalBankName,
        accountNo: cleanAccountNo,
        accountName: cleanAccountName,
        qrTemplate,
        transferNoteTemplate: cleanNoteTemplate,
        enabled,
        updatedAt: Date.now(),
      };
      await setDoc(settingsRef, payload, { merge: true });
      safeSetCacheItem(`tutorflow_cache_payment_${activeTutorId}`, JSON.stringify(payload));
      toast.success('Tuition payment settings saved successfully!');
      triggerSuccessToast('Đã lưu cấu hình thông tin thanh toán học phí thành công!', {
        title: 'Cài đặt thanh toán',
      });
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      const msg = err instanceof Error ? err.message : String(err || 'Unknown error');
      console.error('Error saving payment settings:', err);

      if (/QuotaExceededError|INTERNAL ASSERTION FAILED|b815|ca9|setItem/i.test(msg)) {
        emergencyCleanFirestoreStorage();
        toast.error(
          'Bộ nhớ đệm trình duyệt bị đầy gây lỗi Firebase. Hệ thống đã tự dọn bộ nhớ đệm — vui lòng tải lại trang (F5) rồi nhấn Lưu lại!'
        );
      } else if (code === 'permission-denied' || /Missing or insufficient permissions/i.test(msg)) {
        toast.error(
          'Firebase từ chối quyền lưu (permission-denied). Vui lòng đăng xuất và đăng nhập lại bằng tài khoản giáo viên.'
        );
      } else {
        toast.error('Lỗi lưu thông tin thanh toán: ' + msg);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const getPronoun = () => 'you';

  const allFinancials: FinancialEntry[] = students
    .filter((s) => s.status !== 'inactive')
    .map((student) => {
      const isClient = student.role === 'client';
      const studentClasses = classes.filter((c) => c.studentId === student.id && !c.isSupplementary);
      const unpaidClasses = studentClasses.filter((c) => !c.isPaid);
      const hasPaidClasses = studentClasses.some((c) => c.isPaid && c.paymentBatchId);

      const totalUnpaidSessions = isClient
        ? unpaidClasses.length
        : unpaidClasses.reduce((sum, c) => sum + (c.duration !== undefined ? Number(c.duration) : 1), 0);

      const totalOwed = unpaidClasses.reduce(
        (sum, c) => sum + calculateSessionFee(c, student),
        0
      );

      const feeCycle = student.feeCycle || 8;
      const potentialRevenue = isClient
        ? studentClasses.reduce((sum, c) => sum + (c.examPrice || 0), 0)
        : (student.fee || 0) * feeCycle;

      return {
        student,
        totalUnpaidSessions,
        totalOwed,
        potentialRevenue,
        unpaidClassIds: unpaidClasses.map((c) => c.id),
        unpaidClasses,
        hasPaidClasses,
      };
    });

  const studentFinancials = allFinancials.filter((f) => f.student.role !== 'client');
  const clientFinancials = allFinancials.filter((f) => f.student.role === 'client');

  const [studentPage, setStudentPage] = useState(1);
  const studentsPerPage = 10;
  const totalStudentPages = Math.max(1, Math.ceil(studentFinancials.length / studentsPerPage));

  useEffect(() => {
    if (studentPage > totalStudentPages) setStudentPage(totalStudentPages);
  }, [studentFinancials.length, totalStudentPages, studentPage]);

  const paginatedStudentFinancials = React.useMemo(
    () => studentFinancials.slice((studentPage - 1) * studentsPerPage, studentPage * studentsPerPage),
    [studentFinancials, studentPage]
  );

  const [clientPage, setClientPage] = useState(1);
  const clientsPerPage = 10;
  const totalClientPages = Math.max(1, Math.ceil(clientFinancials.length / clientsPerPage));

  useEffect(() => {
    if (clientPage > totalClientPages) setClientPage(totalClientPages);
  }, [clientFinancials.length, totalClientPages, clientPage]);

  const paginatedClientFinancials = React.useMemo(
    () => clientFinancials.slice((clientPage - 1) * clientsPerPage, clientPage * clientsPerPage),
    [clientFinancials, clientPage]
  );

  const hasClients = students.some((s) => s.role === 'client');

  const handleMarkAsPaid = (entry: FinancialEntry) => {
    if (entry.unpaidClassIds.length === 0) return;
    markClassesAsPaid(
      entry.student.id,
      entry.unpaidClassIds,
      entry.student.name,
      entry.totalOwed,
      entry.totalUnpaidSessions
    );
    setReceiptData({
      student: entry.student,
      totalUnpaidSessions: entry.totalUnpaidSessions,
      potentialRevenue: entry.potentialRevenue,
      totalOwed: entry.totalOwed,
      unpaidClassIds: entry.unpaidClassIds,
      unpaidClasses: entry.unpaidClasses,
    });
    setShowSuccessAnim(true);
  };

  const handleOpenPrintBill = (entry: FinancialEntry) => {
    setCustomBillData(null);
    setReceiptData({
      student: entry.student,
      totalUnpaidSessions: entry.totalUnpaidSessions,
      potentialRevenue: entry.potentialRevenue,
      totalOwed: entry.totalOwed,
      unpaidClassIds: entry.unpaidClassIds,
      unpaidClasses: entry.unpaidClasses,
    });
    setIsTransferBillOpen(true);
  };

  const totalOutstanding = studentFinancials.reduce((sum, f) => sum + f.totalOwed, 0);
  const totalPotentialRevenue = studentFinancials.reduce((sum, f) => sum + f.potentialRevenue, 0);

  const totalCollectedRevenue = React.useMemo(() => {
    return classes.reduce((sum, cls) => {
      if (!cls.isPaid || cls.isSupplementary) return sum;
      const student = students.find((s) => s.id === cls.studentId);
      return sum + calculateSessionFee(cls, student);
    }, 0);
  }, [classes, students]);

  const unpaidStudentsCount = studentFinancials.filter((f) => f.totalOwed > 0).length;

  return (
    <div className="space-y-8 pb-10 relative z-0 px-1 sm:px-2 pt-1">
      {!isNationalDayActive && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-gradient-to-b from-sky-400/15 via-indigo-400/10 to-transparent rounded-full pointer-events-none -z-10 blur-3xl" />
      )}

      {isNationalDayActive && (
        <NationalDayThemeBanner
          subStyle={currentSubStyle}
          onChangeSubStyle={handleSubStyleChange}
          onOpenThemeSettings={onOpenThemeSettings}
        />
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full">
        <div className="flex flex-col gap-1 items-start">
          <h1
            className={`text-3xl sm:text-4xl font-extrabold tracking-tight pb-1 ${
              isNationalDayActive ? 'text-[#ffff00] font-black drop-shadow-md' : 'animate-rainbow-text text-3d-premium'
            }`}
          >
            Financial Management
          </h1>
          <p className={`font-medium text-lg ${isNationalDayActive ? 'text-white/90 drop-shadow-sm' : 'text-slate-600'}`}>
            {hasClients
              ? 'Track outstanding balances, tuition & service fees'
              : 'Track outstanding balances and tuition payments'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setCustomBillInitialStudent(null);
            setIsCustomBillCreatorOpen(true);
          }}
          className="self-start sm:self-center px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-sm border-2 border-emerald-600 border-b-[4px] active:border-b-2 active:translate-y-[2px] shadow-sm flex items-center gap-2 cursor-pointer shrink-0 transition-all"
        >
          <ReceiptText className="w-5 h-5 stroke-[2.5]" />
          <span>Tạo Phiếu Thu Ngoài & In Bill</span>
        </button>
      </div>

      <FinanceKpiCards
        isNationalDayActive={isNationalDayActive}
        totalPotentialRevenue={totalPotentialRevenue}
        totalCollectedRevenue={totalCollectedRevenue}
        totalOutstanding={totalOutstanding}
        unpaidStudentsCount={unpaidStudentsCount}
      />

      <FinanceRosterSection
        mode="student"
        entries={studentFinancials}
        paginatedEntries={paginatedStudentFinancials}
        page={studentPage}
        perPage={studentsPerPage}
        totalPages={totalStudentPages}
        onPageChange={setStudentPage}
        onUndoLastPayment={undoLastPayment}
        onOpenPrintBill={handleOpenPrintBill}
        onMarkAsPaid={handleMarkAsPaid}
      />

      {hasClients && (
        <FinanceRosterSection
          mode="client"
          entries={clientFinancials}
          paginatedEntries={paginatedClientFinancials}
          page={clientPage}
          perPage={clientsPerPage}
          totalPages={totalClientPages}
          onPageChange={setClientPage}
          onUndoLastPayment={undoLastPayment}
          onOpenPrintBill={handleOpenPrintBill}
          onMarkAsPaid={handleMarkAsPaid}
        />
      )}

      <FinancePaymentSettingsCard
        bankId={bankId}
        setBankId={setBankId}
        setBankName={setBankName}
        accountNo={accountNo}
        setAccountNo={setAccountNo}
        accountName={accountName}
        setAccountName={setAccountName}
        qrTemplate={qrTemplate}
        setQrTemplate={setQrTemplate}
        transferNoteTemplate={transferNoteTemplate}
        setTransferNoteTemplate={setTransferNoteTemplate}
        enabled={enabled}
        setEnabled={setEnabled}
        isSaving={isSaving}
        onSavePaymentSettings={handleSavePaymentSettings}
        qrSecondsRef={qrSecondsRef}
        qrSessionSeconds={QR_SESSION_SECONDS}
        qrNonce={qrNonce}
        isQrExpired={isQrExpired}
        isQrRefreshing={isQrRefreshing}
        onResetTeacherQr={handleResetTeacherQr}
      />

      <ReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        receiptData={receiptData}
        getPronoun={getPronoun}
      />

      <TransferBillModal
        key={`${customBillData?.id || receiptData?.student.id || 'bill'}_${
          customBillData?.amount || receiptData?.totalOwed || 0
        }_${isTransferBillOpen ? 'open' : 'closed'}`}
        isOpen={isTransferBillOpen}
        onClose={() => {
          setIsTransferBillOpen(false);
          setReceiptData(null);
          setCustomBillData(null);
        }}
        receiptData={receiptData}
        customBillData={customBillData}
        getPronoun={getPronoun}
        bankId={bankId}
        accountNo={accountNo}
        accountName={accountName}
        bankName={bankName || POPULAR_BANKS.find((b) => b.id === bankId)?.name || ''}
        qrTemplate={qrTemplate}
        transferNoteTemplate={transferNoteTemplate}
        getVietQrBankId={getVietQrBankId}
      />

      <CustomBillCreatorModal
        key={`${customBillInitialStudent?.id || 'custom'}_${isCustomBillCreatorOpen ? 'open' : 'closed'}`}
        isOpen={isCustomBillCreatorOpen}
        onClose={() => {
          setIsCustomBillCreatorOpen(false);
          setCustomBillInitialStudent(null);
        }}
        students={students}
        initialStudent={customBillInitialStudent}
        onGenerateBill={(billData) => {
          setReceiptData(null);
          setCustomBillData(billData);
          setIsTransferBillOpen(true);
        }}
      />

      <SuccessAnimation
        isVisible={showSuccessAnim}
        onComplete={() => {
          setShowSuccessAnim(false);
          setIsReceiptModalOpen(true);
        }}
      />
    </div>
  );
};

export default React.memo(FinancialTracking);
