import React, { useState, useRef, useEffect } from 'react';
import { Student, ClassSession, CustomBillData, formatVND, parseDateSafe } from '../types';
import { CheckCircle, RotateCcw, CreditCard, QrCode, Save, Sparkles, AlertCircle, Check, ToggleLeft, Copy, GraduationCap, Briefcase, TrendingUp, Users, Clock, Lock, RefreshCw, ShieldCheck, ChevronLeft, ChevronRight, ReceiptText, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { Button } from './ui/Button';
import { NumberTicker } from './ui/NumberTicker';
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

const POPULAR_BANKS = [
  { id: 'mbbank', name: 'MB Bank (Ngân hàng Quân Đội)' },
  { id: 'tcb', name: 'Techcombank (Kỹ Thương)' },
  { id: 'vcb', name: 'Vietcombank (Ngoại Thương)' },
  { id: 'bidv', name: 'BIDV (Đầu tư và Phát triển)' },
  { id: 'vtb', name: 'VietinBank (Công Thương)' },
  { id: 'acb', name: 'ACB (Á Châu)' },
  { id: 'tpb', name: 'TPBank (Tiên Phong)' },
  { id: 'vpb', name: 'VPBank (Việt Nam Thịnh Vượng)' },
  { id: 'shb', name: 'SHB (Sài Gòn - Hà Nội)' },
  { id: 'stb', name: 'Sacombank (Sài Gòn Thương Tín)' },
  { id: 'vba', name: 'Agribank (Nông nghiệp & PTNT)' },
  { id: 'vib', name: 'VIB (Quốc tế)' },
  { id: 'hdb', name: 'HDBank (Phát triển TP.HCM)' },
  { id: 'msb', name: 'MSB (Hàng Hải)' },
  { id: 'ocb', name: 'OCB (Phương Đông)' },
];

interface FinancialTrackingProps {
  students: Student[];
  classes: ClassSession[];
  markClassesAsPaid: (studentId: string, classIds: string[], studentName: string, amount: number, unpaidSessions: number) => void;
  undoLastPayment: (studentId: string) => void;
  themeSettings?: ThemeSettings;
  setThemeSettings?: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  onOpenThemeSettings?: () => void;
}

const FinancialTracking: React.FC<FinancialTrackingProps> = ({ students, classes, markClassesAsPaid, undoLastPayment, themeSettings, setThemeSettings, onOpenThemeSettings }: FinancialTrackingProps) => {
  const [localSubStyle, setLocalSubStyle] = useState<NationalDaySubStyle>('classic-red');
  const isNationalDayActive = themeSettings ? themeSettings.isNationalDayEnabled : true;
  const currentSubStyle = themeSettings ? themeSettings.subStyle : localSubStyle;

  const handleSubStyleChange = (newStyle: NationalDaySubStyle) => {
    if (setThemeSettings) {
      setThemeSettings(prev => {
        const updated = { ...prev, subStyle: newStyle };
        localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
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

  const handleOpenCustomBillCreator = (student?: Student) => {
    setCustomBillInitialStudent(student || null);
    setIsCustomBillCreatorOpen(true);
  };

  const handleGenerateCustomBill = (billData: CustomBillData) => {
    setReceiptData(null);
    setCustomBillData(billData);
    setIsTransferBillOpen(true);
  };

  // Payment configuration states
  const [bankId, setBankId] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNo, setAccountNo] = useState('');
  const [accountName, setAccountName] = useState('');
  const [qrTemplate, setQrTemplate] = useState<'qr_only' | 'compact' | 'compact2'>('compact2');
  const [transferNoteTemplate, setTransferNoteTemplate] = useState('TTHocphi [Tên học sinh]');
  const [enabled, setEnabled] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Dynamic QR countdown timer state for teacher payment preview
  const QR_SESSION_SECONDS = 300; // 5 minutes cycle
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
        progressEl.className = `h-full transition-all duration-1000 ${qrSecondsRef.current < 60 ? 'bg-rose-500' : qrSecondsRef.current < 120 ? 'bg-amber-500' : 'bg-emerald-500'}`;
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

    setTimeout(() => {
      setIsQrRefreshing(false);
    }, 400);
  };

  const formatQrTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const tutorId = auth.currentUser?.uid;

  const getVietQrBankId = (id: string): string => {
    const mapping: { [key: string]: string } = {
      mbbank: 'MB',
      tcb: 'TCB',
      vcb: 'VCB',
      bidv: 'BIDV',
      vtb: 'ICB', // VietinBank is ICB in VietQR
      acb: 'ACB',
      tpb: 'TPB',
      vpb: 'VPB',
      shb: 'SHB',
      stb: 'STB',
      vba: 'VBA', // Agribank is VBA in VietQR
      vib: 'VIB',
      hdb: 'HDB',
      msb: 'MSB',
      ocb: 'OCB',
    };
    return mapping[id.toLowerCase()] || id.toUpperCase();
  };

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
    if (!tutorId) return;
    setIsSaving(true);
    try {
      const settingsRef = doc(db, `users/${tutorId}/settings/payment`);
      const selectedBank = POPULAR_BANKS.find(b => b.id === bankId);
      const finalBankName = selectedBank ? selectedBank.name : bankName;
      await setDoc(settingsRef, {
        bankId,
        bankName: finalBankName,
        accountNo,
        accountName: accountName.toUpperCase(),
        qrTemplate,
        transferNoteTemplate,
        enabled,
      });
      toast.success('Tuition payment settings saved successfully!');
      triggerSuccessToast('Đã lưu cấu hình thông tin thanh toán học phí thành công!', {
        title: 'Cài đặt thanh toán'
      });
    } catch (err: any) {
      console.error('Error saving payment settings:', err);
      toast.error('Error saving settings: ' + (err?.message || 'Unknown error'));
    } finally {
      setIsSaving(false);
    }
  };

  const getPronoun = (birthYear: number | '', gender?: string) => {
    return 'you';
  };
  
  const allFinancials = students.filter(s => s.status !== 'inactive').map(student => {
    const isClient = student.role === 'client';
    const studentClasses = classes.filter(c => c.studentId === student.id && !c.isSupplementary);
    const unpaidClasses = studentClasses.filter(c => !c.isPaid);
    const hasPaidClasses = studentClasses.some(c => c.isPaid && c.paymentBatchId);
    
    const totalUnpaidSessions = isClient
      ? unpaidClasses.length
      : unpaidClasses.reduce((sum, c) => sum + (c.duration !== undefined ? Number(c.duration) : 1), 0);

    const totalOwed = isClient
      ? unpaidClasses.reduce((sum, c) => sum + (c.examPrice || 0), 0)
      : totalUnpaidSessions * (student.fee || 0);
    
    const feeCycle = student.feeCycle || 8;
    const potentialRevenue = isClient
      ? studentClasses.reduce((sum, c) => sum + (c.examPrice || 0), 0)
      : (student.fee || 0) * feeCycle;
    
    return {
      student,
      totalUnpaidSessions,
      totalOwed,
      potentialRevenue,
      unpaidClassIds: unpaidClasses.map(c => c.id),
      unpaidClasses,
      hasPaidClasses
    };
  });

  const studentFinancials = allFinancials.filter(f => f.student.role !== 'client');
  const clientFinancials = allFinancials.filter(f => f.student.role === 'client');

  // Pagination for students
  const [studentPage, setStudentPage] = useState(1);
  const studentsPerPage = 10;
  const totalStudentPages = Math.max(1, Math.ceil(studentFinancials.length / studentsPerPage));
  
  useEffect(() => {
    if (studentPage > totalStudentPages) setStudentPage(totalStudentPages);
  }, [studentFinancials.length, totalStudentPages, studentPage]);

  const paginatedStudentFinancials = React.useMemo(() => {
    return studentFinancials.slice((studentPage - 1) * studentsPerPage, studentPage * studentsPerPage);
  }, [studentFinancials, studentPage, studentsPerPage]);

  // Pagination for clients
  const [clientPage, setClientPage] = useState(1);
  const clientsPerPage = 10;
  const totalClientPages = Math.max(1, Math.ceil(clientFinancials.length / clientsPerPage));

  useEffect(() => {
    if (clientPage > totalClientPages) setClientPage(totalClientPages);
  }, [clientFinancials.length, totalClientPages, clientPage]);

  const paginatedClientFinancials = React.useMemo(() => {
    return clientFinancials.slice((clientPage - 1) * clientsPerPage, clientPage * clientsPerPage);
  }, [clientFinancials, clientPage, clientsPerPage]);

  const hasClients = students.some(s => s.role === 'client');

  const getDynamicSessionStyle = (unpaid: number, total: number) => {
    if (!total || total <= 0) return {};
    const ratio = Math.min(unpaid / total, 1);
    
    // Nếu đạt mức tối đa (8/8 hoặc 12/12) -> Xanh pastel tươi mới
    if (ratio === 1) {
      return {
        backgroundColor: '#e0f2fe', // sky-100
        color: '#0284c7', // sky-600
        borderColor: '#7dd3fc', // sky-300
        boxShadow: '0 0 12px rgba(56,189,248,0.5)'
      };
    }
    
    // Từ 0 (Đỏ) -> Xanh nước biển (220-240)
    // Sử dụng HSL để chuyển màu mượt mà theo tỷ lệ
    const hue = Math.floor(ratio * 220); 
    
    return {
      backgroundColor: `hsl(${hue}, 100%, 96%)`,
      color: `hsl(${hue}, 75%, 45%)`,
      borderColor: `hsl(${hue}, 85%, 85%)`
    };
  };

  const handleMarkAsPaid = (
    student: Student, 
    unpaidClassIds: string[], 
    totalUnpaidSessions: number, 
    potentialRevenue: number,
    totalOwed: number,
    unpaidClasses: ClassSession[]
  ) => {
    if (unpaidClassIds.length === 0) {
      return;
    }
    
    // 1. Cập nhật dữ liệu Firestore
    markClassesAsPaid(student.id, unpaidClassIds, student.name, totalOwed, totalUnpaidSessions);

    // 2. Prepare receipt data but don't show modal yet
    setReceiptData({
      student,
      totalUnpaidSessions,
      potentialRevenue,
      totalOwed,
      unpaidClassIds,
      unpaidClasses
    });

    // 3. Show Celebration Animation
    setShowSuccessAnim(true);
  };

  const totalOutstanding = studentFinancials.reduce((sum, f) => sum + f.totalOwed, 0);
  const totalPotentialRevenue = studentFinancials.reduce((sum, f) => sum + f.potentialRevenue, 0);

  const totalCollectedRevenue = React.useMemo(() => {
    return classes.reduce((sum, cls) => {
      if (!cls.isPaid || cls.isSupplementary) return sum;
      if (cls.type === 'exam_solve') {
        return sum + (cls.examPrice || 0);
      } else {
        const student = students.find(s => s.id === cls.studentId);
        const fee = student ? (student.fee || 0) : 0;
        const duration = cls.duration !== undefined ? Number(cls.duration) : 1;
        return sum + (duration * fee);
      }
    }, 0);
  }, [classes, students]);

  const unpaidStudentsCount = studentFinancials.filter(f => f.totalOwed > 0).length;

  return (
    <div className="space-y-8 pb-10 relative z-0 px-1 sm:px-2 pt-1">
      {/* Background Ambient Glows depending on theme */}
      {!isNationalDayActive && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-gradient-to-b from-sky-400/15 via-indigo-400/10 to-transparent rounded-full pointer-events-none -z-10 blur-3xl"></div>
      )}

      {/* 2/9 National Day Theme Header Banner */}
      {isNationalDayActive && (
        <NationalDayThemeBanner 
          subStyle={currentSubStyle}
          onChangeSubStyle={handleSubStyleChange}
          onOpenThemeSettings={onOpenThemeSettings}
        />
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full">
        <div className="flex flex-col gap-1 items-start">
          <h1 className={`text-3xl sm:text-4xl font-extrabold tracking-tight pb-1 ${isNationalDayActive ? 'text-[#ffff00] font-black drop-shadow-md' : 'animate-rainbow-text text-3d-premium'}`}>Financial Management</h1>
          <p className={`font-medium text-lg ${isNationalDayActive ? 'text-white/90 drop-shadow-sm' : 'text-slate-600'}`}>
            {hasClients 
              ? 'Track outstanding balances, tuition & service fees' 
              : 'Track outstanding balances and tuition payments'}
          </p>
        </div>

        {/* Custom Bill Generator Button */}
        <button
          type="button"
          onClick={() => handleOpenCustomBillCreator()}
          className="self-start sm:self-center px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-sm border-2 border-emerald-600 border-b-[4px] active:border-b-2 active:translate-y-[2px] shadow-sm flex items-center gap-2 cursor-pointer shrink-0 transition-all"
        >
          <ReceiptText className="w-5 h-5 stroke-[2.5]" />
          <span>Tạo Phiếu Thu Ngoài & In Bill</span>
        </button>
      </div>

      {/* 3D KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        {/* Card 1: Expected Revenue */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300/90 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
            isNationalDayActive 
              ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]' 
              : 'hover:border-indigo-400 hover:border-b-indigo-500 hover:shadow-[0_20px_40px_-10px_rgba(99,102,241,0.25)]'
          } rounded-[20px] sm:rounded-[28px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[120px] sm:min-h-[165px] transition-all duration-300 cursor-pointer overflow-hidden relative group`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className={`${
                isNationalDayActive 
                  ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30' 
                  : 'bg-gradient-to-br from-indigo-400 to-indigo-500 text-white border-indigo-300/40'
              } p-2 sm:p-2.5 rounded-xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}>
                <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <span className={`text-[10px] sm:text-[11px] font-black ${isNationalDayActive ? 'text-[#da251d]' : 'text-indigo-600'} uppercase tracking-wider font-mono block truncate`}>EXPECTED REVENUE</span>
                <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 mt-0.5 truncate">Doanh thu dự kiến</span>
              </div>
            </div>
          </div>
          <div className="mt-3 sm:mt-4">
            <div className="text-lg sm:text-2xl lg:text-3xl font-mono font-black text-slate-800 tracking-tight break-all leading-none">
              <NumberTicker value={totalPotentialRevenue} isCurrency />
            </div>
            <div className="mt-2 flex items-center">
              <span className={`text-[10px] sm:text-xs ${isNationalDayActive ? 'text-[#da251d] bg-red-50 border-red-100' : 'text-indigo-700 bg-indigo-50 border-indigo-100'} font-extrabold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2`}>Chu kỳ</span>
            </div>
          </div>
        </motion.div>

        {/* Card 2: Revenue Collected */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300/90 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
            isNationalDayActive 
              ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]' 
              : 'hover:border-emerald-400 hover:border-b-emerald-500 hover:shadow-[0_20px_40px_-10px_rgba(16,185,129,0.25)]'
          } rounded-[20px] sm:rounded-[28px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[120px] sm:min-h-[165px] transition-all duration-300 cursor-pointer overflow-hidden relative group`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className={`${
                isNationalDayActive 
                  ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30' 
                  : 'bg-gradient-to-br from-emerald-400 to-emerald-500 text-white border-emerald-300/40'
              } p-2 sm:p-2.5 rounded-xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}>
                <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <span className={`text-[10px] sm:text-[11px] font-black ${isNationalDayActive ? 'text-[#e5a800]' : 'text-emerald-600'} uppercase tracking-wider font-mono block truncate`}>REVENUE COLLECTED</span>
                <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 mt-0.5 truncate">Thực thu học phí</span>
              </div>
            </div>
          </div>
          <div className="mt-3 sm:mt-4">
            <div className="text-lg sm:text-2xl lg:text-3xl font-mono font-black text-slate-800 tracking-tight break-all leading-none">
              <NumberTicker value={totalCollectedRevenue} isCurrency />
            </div>
            <div className="mt-2 flex items-center">
              <span className={`text-[10px] sm:text-xs ${isNationalDayActive ? 'text-[#d39e00] bg-yellow-50 border-yellow-100' : 'text-emerald-700 bg-emerald-50 border-emerald-100'} font-extrabold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2`}>Đã thu</span>
            </div>
          </div>
        </motion.div>

        {/* Card 3: Outstanding Tuition */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300/90 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
            isNationalDayActive 
              ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]' 
              : 'hover:border-amber-400 hover:border-b-amber-500 hover:shadow-[0_20px_40px_-10px_rgba(245,158,11,0.25)]'
          } rounded-[20px] sm:rounded-[28px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[120px] sm:min-h-[165px] transition-all duration-300 cursor-pointer overflow-hidden relative group`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className={`${
                isNationalDayActive 
                  ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30' 
                  : 'bg-gradient-to-br from-amber-400 to-amber-500 text-white border-amber-300/40'
              } p-2 sm:p-2.5 rounded-xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}>
                <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <span className={`text-[10px] sm:text-[11px] font-black ${isNationalDayActive ? 'text-[#da251d]' : 'text-amber-600'} uppercase tracking-wider font-mono block truncate`}>OUTSTANDING FEES</span>
                <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 mt-0.5 truncate">Dư nợ học phí</span>
              </div>
            </div>
          </div>
          <div className="mt-3 sm:mt-4">
            <div className="text-lg sm:text-2xl lg:text-3xl font-mono font-black text-slate-800 tracking-tight break-all leading-none">
              <NumberTicker value={totalOutstanding} isCurrency />
            </div>
            <div className="mt-2 flex items-center">
              <span className={`text-[10px] sm:text-xs ${isNationalDayActive ? 'text-[#da251d] bg-red-50 border-red-100' : 'text-amber-700 bg-amber-50 border-amber-100'} font-extrabold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl border-2`}>Đang chờ thu</span>
            </div>
          </div>
        </motion.div>

        {/* Card 4: Unpaid Students Count */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
          className={`bg-white border-2 border-slate-200 border-b-[6px] sm:border-b-[8px] border-b-slate-300/90 shadow-[0_4px_12px_rgba(0,0,0,0.03)] ${
            isNationalDayActive 
              ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]' 
              : 'hover:border-rose-400 hover:border-b-rose-500 hover:shadow-[0_20px_40px_-10px_rgba(225,29,72,0.25)]'
          } rounded-[20px] sm:rounded-[28px] p-3.5 sm:p-6 flex flex-col justify-between min-h-[120px] sm:min-h-[165px] transition-all duration-300 cursor-pointer overflow-hidden relative group`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className={`${
                isNationalDayActive 
                  ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30' 
                  : 'bg-gradient-to-br from-rose-400 to-rose-500 text-white border-rose-300/40'
              } p-2 sm:p-2.5 rounded-xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300 shrink-0`}>
                <Users className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <span className={`text-[10px] sm:text-[11px] font-black ${isNationalDayActive ? 'text-[#e5a800]' : 'text-rose-600'} uppercase tracking-wider font-mono block truncate`}>UNPAID STUDENTS</span>
                <span className="block text-[11px] sm:text-[12px] font-bold text-slate-400 mt-0.5 truncate">Học sinh chưa nộp</span>
              </div>
            </div>
          </div>
          <div className="mt-3 sm:mt-4">
            <div className="text-xl sm:text-3xl lg:text-4xl font-mono font-black text-slate-800 tracking-tight leading-none">
              <NumberTicker value={unpaidStudentsCount} />
            </div>
            <div className="mt-2 flex items-center">
              <span className={`text-xs ${isNationalDayActive ? 'text-[#d39e00] bg-yellow-50 border-yellow-100' : 'text-rose-700 bg-rose-50 border-rose-100'} font-extrabold px-2.5 py-1 rounded-xl border-2`}>Học sinh</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* 1. STUDENTS LIST SECTION */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 px-1">
          <GraduationCap className="w-5 h-5 text-sky-600" />
          <h2 className="text-xl font-extrabold text-sky-950 tracking-tight">Students</h2>
        </div>
        
        {studentFinancials.length === 0 ? (
          <div className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 p-8 text-center rounded-[24px]">
            <p className="text-sm font-bold text-slate-400">No students found. Please add a student to track financials.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {paginatedStudentFinancials.map(({ student, totalUnpaidSessions, totalOwed, potentialRevenue, unpaidClassIds, unpaidClasses, hasPaidClasses }) => (
              <motion.div
                key={student.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="bg-white border-2 border-slate-200 border-b-[6px] border-b-slate-300 hover:border-sky-300 hover:border-b-sky-400 p-5 rounded-[20px] flex flex-col lg:flex-row lg:items-center justify-between gap-5 transition-all duration-300 relative group"
              >
                {/* Student Name and Fee Info */}
                <div className="flex items-center gap-4 lg:w-1/4 min-w-[200px]">
                  <div className="bg-sky-50 text-sky-600 w-11 h-11 rounded-xl flex items-center justify-center font-black text-lg border-2 border-sky-100 shrink-0">
                    {student.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-800 tracking-tight leading-tight group-hover:text-sky-600 transition-colors">
                      {student.name}
                    </h3>
                    <p className="text-xs font-bold text-slate-400 mt-1 flex items-center gap-1">
                      <span>Mức phí:</span>
                      <span className="text-sky-600 font-extrabold">{formatVND(student.fee)}/buổi</span>
                    </p>
                  </div>
                </div>

                {/* Unpaid Sessions Progress Bar */}
                <div className="flex flex-col gap-1.5 flex-1 max-w-xs min-w-[180px]">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-400">Số buổi chưa thanh toán</span>
                    <span 
                      className="px-2.5 py-0.5 rounded-lg font-extrabold border shadow-xs text-[11px]"
                      style={getDynamicSessionStyle(totalUnpaidSessions, student.feeCycle || 8)}
                    >
                      {totalUnpaidSessions} / {student.feeCycle || 8} buổi
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((totalUnpaidSessions / (student.feeCycle || 8)) * 100, 100)}%` }}
                      transition={{ duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.2 }}
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        background: totalUnpaidSessions >= (student.feeCycle || 8)
                          ? 'linear-gradient(90deg, #38bdf8, #06b6d4, #2dd4bf)'
                          : `linear-gradient(90deg, hsl(${Math.floor(Math.min(totalUnpaidSessions / (student.feeCycle || 8), 1) * 220)}, 85%, 55%), hsl(${Math.floor(Math.min(totalUnpaidSessions / (student.feeCycle || 8), 1) * 220 + 20)}, 80%, 60%))`,
                        boxShadow: totalUnpaidSessions >= (student.feeCycle || 8)
                          ? '0 0 10px rgba(56,189,248,0.4)'
                          : 'none'
                      }}
                    />
                  </div>
                </div>

                {/* Financial indicators (Potential & Owed) */}
                <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                  {/* Potential Revenue */}
                  <div className="flex flex-col gap-0.5 bg-emerald-50/60 border border-emerald-100 px-3.5 py-1.5 rounded-xl">
                    <span className="text-[9px] font-black text-emerald-600 uppercase tracking-wider font-mono">POTENTIAL REVENUE</span>
                    <span className="text-sm font-black text-emerald-700">
                      {formatVND(potentialRevenue)}
                    </span>
                  </div>

                  {/* Pending Payment */}
                  <div className={`flex flex-col gap-0.5 px-3.5 py-1.5 rounded-xl border ${totalOwed > 0 ? 'bg-rose-50/60 border-rose-100 text-rose-700' : 'bg-slate-50 border-slate-200/60 text-slate-500'}`}>
                    <span className={`text-[9px] font-black uppercase tracking-wider font-mono ${totalOwed > 0 ? 'text-rose-600' : 'text-slate-400'}`}>PENDING PAYMENT</span>
                    <span className="text-sm font-black">
                      {formatVND(totalOwed)}
                    </span>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-1.5 self-end lg:self-center flex-nowrap justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      undoLastPayment(student.id);
                    }}
                    disabled={!hasPaidClasses}
                    title="Undo last payment"
                    className="h-10 w-10 text-slate-500 border-2 active:translate-y-[3px]"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (unpaidClasses.length === 0) return;
                      setCustomBillData(null);
                      setReceiptData({
                        student,
                        totalUnpaidSessions,
                        potentialRevenue,
                        totalOwed,
                        unpaidClassIds,
                        unpaidClasses
                      });
                      setIsTransferBillOpen(true);
                    }}
                    disabled={unpaidClasses.length === 0}
                    title={unpaidClasses.length === 0 ? "Không có buổi học chưa thanh toán để in bill" : "In phiếu chuyển khoản học phí"}
                    className="h-10 px-3.5 text-xs border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-extrabold disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <QrCode className="w-4 h-4 mr-1.5" />
                    In Bill
                  </Button>
                  <Button
                    type="button"
                    variant={unpaidClasses.length > 0 ? 'default' : 'secondary'}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (unpaidClasses.length === 0) {
                        return;
                      }
                      handleMarkAsPaid(student, unpaidClassIds, totalUnpaidSessions, potentialRevenue, totalOwed, unpaidClasses);
                    }}
                    disabled={unpaidClasses.length === 0}
                    className="h-10 px-4 text-xs font-black"
                  >
                    <CheckCircle className="w-4 h-4 mr-1.5" />
                    Mark as Paid
                  </Button>
                </div>
              </motion.div>
            ))}
            
            {/* Student Pagination Controls */}
            {totalStudentPages > 1 && (
              <div className="flex items-center justify-between mt-4 bg-white/50 border border-slate-200/60 p-3 rounded-[16px]">
                <p className="text-sm font-medium text-slate-500">
                  Hiển thị {((studentPage - 1) * studentsPerPage) + 1} - {Math.min(studentPage * studentsPerPage, studentFinancials.length)} trong {studentFinancials.length}
                </p>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setStudentPage(prev => Math.max(1, prev - 1))}
                    disabled={studentPage === 1}
                    className="h-8 w-8 p-0 rounded-lg"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  
                  {Array.from({ length: totalStudentPages }, (_, i) => i + 1).map((page) => {
                    if (page !== 1 && page !== totalStudentPages && Math.abs(page - studentPage) > 1) {
                      if (page === studentPage - 2 || page === studentPage + 2) {
                        return <span key={page} className="px-1 text-slate-400">...</span>;
                      }
                      return null;
                    }
                    return (
                      <Button
                        key={page}
                        variant={studentPage === page ? 'default' : 'ghost'}
                        onClick={() => setStudentPage(page)}
                        className={`h-8 w-8 p-0 rounded-lg text-sm font-bold transition-all ${
                          studentPage === page 
                            ? 'bg-sky-500 text-white shadow-sm' 
                            : 'text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        {page}
                      </Button>
                    )
                  })}

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setStudentPage(prev => Math.min(totalStudentPages, prev + 1))}
                    disabled={studentPage === totalStudentPages}
                    className="h-8 w-8 p-0 rounded-lg"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. CLIENTS LIST SECTION */}
      {hasClients && (
        <div className="space-y-4 pt-4">
          <div className="flex items-center gap-2 px-1">
            <Briefcase className="w-5 h-5 text-indigo-600" />
            <h2 className="text-xl font-extrabold text-indigo-950 tracking-tight">Exam Solving & Supplementary Service Clients</h2>
          </div>
          
          {clientFinancials.length === 0 ? (
            <div className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 p-8 text-center rounded-[24px]">
              <p className="text-sm font-bold text-slate-400">No clients found.</p>
            </div>
          ) : (
          <div className="flex flex-col gap-4">
              {paginatedClientFinancials.map(({ student, totalUnpaidSessions, totalOwed, potentialRevenue, unpaidClassIds, unpaidClasses, hasPaidClasses }) => (
                <motion.div
                  key={student.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="bg-white border-2 border-slate-200 border-b-[6px] border-b-slate-300 hover:border-indigo-300 hover:border-b-indigo-400 p-5 rounded-[20px] flex flex-col lg:flex-row lg:items-center justify-between gap-5 transition-all duration-300 relative group"
                >
                  {/* Client Name and Info */}
                  <div className="flex items-center gap-4 lg:w-1/4 min-w-[200px]">
                    <div className="bg-indigo-50 text-indigo-600 w-11 h-11 rounded-xl flex items-center justify-center font-black text-lg border-2 border-indigo-100 shrink-0">
                      {student.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-800 tracking-tight leading-tight group-hover:text-indigo-600 transition-colors">
                        {student.name}
                      </h3>
                      <p className="text-xs font-bold text-slate-400 mt-1">
                        Exam & Supplementary Client
                      </p>
                    </div>
                  </div>

                  {/* Unpaid Items status */}
                  <div className="flex items-center gap-2">
                    <span 
                      className={`inline-flex items-center px-4 py-1.5 rounded-full text-xs font-extrabold border shadow-xs transition-all duration-300 ${totalUnpaidSessions > 0 ? 'bg-orange-50 text-orange-700 border-orange-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}
                    >
                      <span className={`w-2 h-2 rounded-full mr-2 ${totalUnpaidSessions > 0 ? 'bg-orange-500 animate-pulse' : 'bg-emerald-500'}`} />
                      {totalUnpaidSessions} unpaid {totalUnpaidSessions === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  {/* Financial indicators (Potential & Owed) */}
                  <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                    {/* Potential Revenue */}
                    <div className="flex flex-col gap-0.5 bg-emerald-50/60 border border-emerald-100 px-3.5 py-1.5 rounded-xl">
                      <span className="text-[9px] font-black text-emerald-600 uppercase tracking-wider font-mono">POTENTIAL REVENUE</span>
                      <span className="text-sm font-black text-emerald-700">
                        {formatVND(potentialRevenue)}
                      </span>
                    </div>

                    {/* Pending Payment */}
                    <div className={`flex flex-col gap-0.5 px-3.5 py-1.5 rounded-xl border ${totalOwed > 0 ? 'bg-rose-50/60 border-rose-100 text-rose-700' : 'bg-slate-50 border-slate-200/60 text-slate-500'}`}>
                      <span className={`text-[9px] font-black uppercase tracking-wider font-mono ${totalOwed > 0 ? 'text-rose-600' : 'text-slate-400'}`}>PENDING PAYMENT</span>
                      <span className="text-sm font-black">
                        {formatVND(totalOwed)}
                      </span>
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex items-center gap-1.5 self-end lg:self-center flex-nowrap justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        undoLastPayment(student.id);
                      }}
                      disabled={!hasPaidClasses}
                      title="Undo last payment"
                      className="h-10 w-10 text-slate-500 border-2 active:translate-y-[3px]"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (unpaidClasses.length === 0) return;
                        setCustomBillData(null);
                        setReceiptData({
                          student,
                          totalUnpaidSessions,
                          potentialRevenue,
                          totalOwed,
                          unpaidClassIds,
                          unpaidClasses
                        });
                        setIsTransferBillOpen(true);
                      }}
                      disabled={unpaidClasses.length === 0}
                      title={unpaidClasses.length === 0 ? "Không có buổi học/dịch vụ chưa thanh toán để in bill" : "In phiếu chuyển khoản"}
                      className="h-10 px-3.5 text-xs border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-extrabold disabled:opacity-40 disabled:pointer-events-none"
                    >
                      <QrCode className="w-4 h-4 mr-1.5" />
                      In Bill
                    </Button>
                    <Button
                      type="button"
                      variant={unpaidClasses.length > 0 ? 'default' : 'secondary'}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (unpaidClasses.length === 0) {
                          return;
                        }
                        handleMarkAsPaid(student, unpaidClassIds, totalUnpaidSessions, potentialRevenue, totalOwed, unpaidClasses);
                      }}
                      disabled={unpaidClasses.length === 0}
                      className="h-10 px-4 text-xs font-black animate-none"
                    >
                      <CheckCircle className="w-4 h-4 mr-1.5" />
                      Mark as Paid
                    </Button>
                  </div>
                </motion.div>
              ))}
              
              {/* Client Pagination Controls */}
              {totalClientPages > 1 && (
                <div className="flex items-center justify-between mt-4 bg-white/50 border border-slate-200/60 p-3 rounded-[16px]">
                  <p className="text-sm font-medium text-slate-500">
                    Hiển thị {((clientPage - 1) * clientsPerPage) + 1} - {Math.min(clientPage * clientsPerPage, clientFinancials.length)} trong {clientFinancials.length}
                  </p>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setClientPage(prev => Math.max(1, prev - 1))}
                      disabled={clientPage === 1}
                      className="h-8 w-8 p-0 rounded-lg"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    
                    {Array.from({ length: totalClientPages }, (_, i) => i + 1).map((page) => {
                      if (page !== 1 && page !== totalClientPages && Math.abs(page - clientPage) > 1) {
                        if (page === clientPage - 2 || page === clientPage + 2) {
                          return <span key={page} className="px-1 text-slate-400">...</span>;
                        }
                        return null;
                      }
                      return (
                        <Button
                          key={page}
                          variant={clientPage === page ? 'default' : 'ghost'}
                          onClick={() => setClientPage(page)}
                          className={`h-8 w-8 p-0 rounded-lg text-sm font-bold transition-all ${
                            clientPage === page 
                              ? 'bg-indigo-500 text-white shadow-sm' 
                              : 'text-slate-500 hover:bg-slate-100'
                          }`}
                        >
                          {page}
                        </Button>
                      )
                    })}

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setClientPage(prev => Math.min(totalClientPages, prev + 1))}
                      disabled={clientPage === totalClientPages}
                      className="h-8 w-8 p-0 rounded-lg"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tuition Payment Settings Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.3 }}
        className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.02)] rounded-[32px] p-8 relative overflow-hidden"
      >
        <div className="bg-noise rounded-[32px]"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-sky-50 text-sky-600 rounded-2xl border border-sky-100">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-800">Tuition Receiving Account Information</h3>
              <p className="text-slate-500 text-xs mt-0.5">Configure your bank account so students can pay via quick VietQR scan.</p>
            </div>
          </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Inputs */}
          <div className="lg:col-span-7 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Bank</label>
                <select
                  value={bankId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setBankId(id);
                    const name = POPULAR_BANKS.find(b => b.id === id)?.name || '';
                    setBankName(name);
                  }}
                  className="w-full px-4 py-3 bg-slate-50 rounded-2xl border border-slate-100 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all cursor-pointer"
                >
                  <option value="">-- Select Bank --</option>
                  {POPULAR_BANKS.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Account Number</label>
                <input
                  type="text"
                  placeholder="Enter account number..."
                  value={accountNo}
                  onChange={(e) => setAccountNo(e.target.value.replace(/\s+/g, ''))}
                  className="w-full px-4 py-3 bg-slate-50 rounded-2xl border border-slate-100 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Account Holder Name (Uppercase, no accents)</label>
                <input
                  type="text"
                  placeholder="e.g., NGUYEN VAN A"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value.toUpperCase())}
                  className="w-full px-4 py-3 bg-slate-50 rounded-2xl border border-slate-100 text-sm font-semibold text-slate-800 uppercase focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Default Transfer Note Template</label>
                <input
                  type="text"
                  placeholder="e.g., Tuition [Student Name]"
                  value={transferNoteTemplate}
                  onChange={(e) => setTransferNoteTemplate(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 rounded-2xl border border-slate-100 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                />
                <p className="text-[10px] text-slate-400 mt-1 font-medium">The system automatically replaces <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-sky-600">[Student Name]</code> with the actual student name during payment.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">VietQR Display Template</label>
                <div className="flex gap-2">
                  {(['qr_only', 'compact', 'compact2'] as const).map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setQrTemplate(t)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${qrTemplate === t ? 'bg-sky-50 border-sky-200 text-sky-700 shadow-sm' : 'bg-white border-slate-100 text-slate-500 hover:bg-slate-50'}`}
                    >
                      {t === 'qr_only' ? 'QR Only' : t === 'compact' ? 'Compact' : 'Full'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between bg-slate-50 rounded-2xl p-4 border border-slate-100/80">
                <div>
                  <p className="text-xs font-bold text-slate-700">Enable Student Payments</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-medium">Display payment info and QR code on student portal</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEnabled(!enabled)}
                  className={`w-12 h-6 rounded-full p-1 transition-all cursor-pointer ${enabled ? 'bg-emerald-500' : 'bg-slate-300'}`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full shadow transition-all ${enabled ? 'translate-x-6' : 'translate-x-0'}`} />
                </button>
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <Button
                type="button"
                onClick={handleSavePaymentSettings}
                disabled={isSaving || !bankId || !accountNo || !accountName}
                className="px-6 rounded-[14px] bg-sky-600 hover:bg-sky-700 text-white shadow-lg shadow-sky-600/20 font-bold text-sm flex items-center gap-1.5 cursor-pointer"
              >
                {isSaving ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save Payment Settings
              </Button>
            </div>
          </div>

          {/* Preview QR card */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center border-t lg:border-t-0 lg:border-l border-slate-100 pt-6 lg:pt-0 lg:pl-8">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-sky-500 animate-pulse" /> Live Preview (Demo Scan for 100k VND)
            </h4>
            
            {bankId && accountNo && accountName ? (
              <div className="bg-slate-50/50 p-5 rounded-3xl border border-slate-200/80 flex flex-col items-center max-w-[300px] w-full text-center shadow-sm relative group">
                
                {/* Security Header & Timer Badge */}
                <div className="w-full mb-3 flex items-center justify-between bg-white px-3 py-2 rounded-2xl border border-slate-200/90 shadow-xs text-xs font-bold text-slate-700">
                  <div className="flex items-center gap-1.5 text-emerald-700">
                    <Lock className="w-3.5 h-3.5" />
                    <span className="font-extrabold text-[11px]">QR Động Bảo Mật</span>
                  </div>
                  <div className={`flex items-center gap-1 font-mono font-black text-xs px-2 py-0.5 rounded-lg border ${
                    isQrExpired ? 'bg-rose-50 text-rose-600 border-rose-200 animate-pulse' : 'bg-sky-50 text-sky-700 border-sky-100'
                  }`}>
                    <Clock className="w-3.5 h-3.5 text-sky-600" />
                    <span>{isQrExpired ? 'HẾT HẠN' : <span id="financial-qr-time">{formatQrTime(qrSecondsRef.current)}</span>}</span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full h-1.5 bg-slate-200/70 rounded-full overflow-hidden mb-3">
                  <div 
                    id="financial-qr-progress"
                    className={`h-full transition-all duration-1000 ${
                      isQrExpired ? 'bg-rose-500' : qrSecondsRef.current < 60 ? 'bg-rose-500' : qrSecondsRef.current < 120 ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${isQrExpired ? 0 : (qrSecondsRef.current / QR_SESSION_SECONDS) * 100}%` }}
                  />
                </div>

                <button 
                  type="button"
                  className="absolute top-2 right-2 p-1.5 bg-sky-100/60 text-sky-700 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer border-none outline-none z-10" 
                  title="Copy Demo Link" 
                  onClick={() => {
                    navigator.clipboard.writeText(`https://img.vietqr.io/image/${getVietQrBankId(bankId)}-${accountNo}-${qrTemplate}.png?amount=100000&addInfo=DemoHocPhi%20${qrNonce.toString().slice(-4)}&accountName=${encodeURIComponent(accountName)}&t=${qrNonce}`);
                    toast.success('Copied demo QR link!');
                  }}
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                
                {/* QR Container with Expired Overlay */}
                <div className="relative bg-white/80 backdrop-blur-xl p-3 rounded-2xl border border-slate-200 shadow-md w-full flex justify-center overflow-hidden">
                  <img
                    src={`https://img.vietqr.io/image/${getVietQrBankId(bankId)}-${accountNo}-${qrTemplate}.png?amount=100000&addInfo=DemoHocPhi%20${qrNonce.toString().slice(-4)}&accountName=${encodeURIComponent(accountName)}&t=${qrNonce}`}
                    alt="VietQR Demo Preview"
                    className={`w-44 h-44 object-contain rounded-xl transition-all duration-300 ${
                      isQrExpired ? 'filter blur-md opacity-20' : isQrRefreshing ? 'opacity-30 blur-xs' : 'opacity-100'
                    }`}
                  />

                  {/* Expired overlay when countdown reaches 0 */}
                  {isQrExpired && (
                    <div 
                      onClick={() => handleResetTeacherQr(false)}
                      className="absolute inset-0 bg-slate-900/80 backdrop-blur-xs flex flex-col items-center justify-center p-3 text-center text-white cursor-pointer rounded-2xl group/overlay"
                    >
                      <div className="w-10 h-10 rounded-full bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-rose-300 mb-2 group-hover/overlay:scale-110 transition-transform">
                        <Lock className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-black text-rose-200">Mã QR đã hết hạn!</p>
                      <p className="text-[10px] text-slate-300 mt-1 font-medium leading-tight">Nhấn vào đây để làm mới mã mới an toàn</p>
                      <div className="mt-2.5 px-3 py-1.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-[11px] font-bold flex items-center gap-1 shadow-sm">
                        <RefreshCw className="w-3 h-3" /> Tạo mã mới
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-3 w-full flex items-center justify-between text-xs">
                  <div>
                    <p className="text-xs font-black text-slate-800 tracking-tight uppercase text-left">{accountName}</p>
                    <p className="text-[10px] font-bold text-sky-600 mt-0.5 uppercase text-left">{POPULAR_BANKS.find(b => b.id === bankId)?.name.split('(')[0].trim()}</p>
                  </div>
                  
                  <button
                    type="button"
                    onClick={() => handleResetTeacherQr(false)}
                    disabled={isQrRefreshing}
                    className="px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 font-extrabold text-[11px] rounded-xl border border-sky-200/80 transition-all flex items-center gap-1 cursor-pointer shrink-0 active:scale-95"
                    title="Cập nhật reset mã QR ngay lập tức"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isQrRefreshing ? 'animate-spin' : ''}`} />
                    <span>{isQrExpired ? 'Tạo mã mới' : 'Làm mới'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50/50 p-8 rounded-3xl border border-dashed border-slate-200/80 flex flex-col items-center justify-center text-slate-400 max-w-[280px] w-full aspect-square text-center">
                <QrCode className="w-12 h-12 text-slate-300 stroke-[1.5] mb-3" />
                <p className="text-xs font-semibold leading-relaxed px-4">Please enter Bank, Account Number, and Name to preview the VietQR code.</p>
              </div>
            )}
          </div>
        </div>
        </div>
      </motion.div>

      <ReceiptModal 
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        receiptData={receiptData}
        getPronoun={getPronoun}
      />

      <TransferBillModal 
        key={`${customBillData?.id || receiptData?.student.id || 'bill'}_${customBillData?.amount || receiptData?.totalOwed || 0}_${isTransferBillOpen ? 'open' : 'closed'}`}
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
        bankName={bankName || POPULAR_BANKS.find(b => b.id === bankId)?.name || ''}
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
        onGenerateBill={handleGenerateCustomBill}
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
}

export default React.memo(FinancialTracking);
