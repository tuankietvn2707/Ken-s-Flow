import React, { useState, useRef, useEffect } from 'react';
import { Student, ClassSession, formatVND, parseDateSafe } from '../types';
import { CheckCircle, RotateCcw, CreditCard, QrCode, Save, Sparkles, AlertCircle, Check, ToggleLeft, Copy, GraduationCap, Briefcase, TrendingUp, Users } from 'lucide-react';
import { motion } from 'motion/react';
import { Button } from './ui/Button';
import { NumberTicker } from './ui/NumberTicker';
import ReceiptModal from './ReceiptModal';
import SuccessAnimation from './SuccessAnimation';
import { db, auth } from '../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { toast } from 'sonner';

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

interface Props {
  students: Student[];
  classes: ClassSession[];
  markClassesAsPaid: (studentId: string, classIds: string[], studentName: string, amount: number, unpaidSessions: number) => void;
  undoLastPayment: (studentId: string) => void;
}

export default function FinancialTracking({ students, classes, markClassesAsPaid, undoLastPayment }: Props) {
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [receiptData, setReceiptData] = useState<{
    student: Student;
    totalUnpaidSessions: number;
    potentialRevenue: number;
    totalOwed: number;
    unpaidClassIds: string[];
    unpaidClasses: ClassSession[];
  } | null>(null);
  const [showSuccessAnim, setShowSuccessAnim] = useState(false);

  // Payment configuration states
  const [bankId, setBankId] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNo, setAccountNo] = useState('');
  const [accountName, setAccountName] = useState('');
  const [qrTemplate, setQrTemplate] = useState<'qr_only' | 'compact' | 'compact2'>('compact2');
  const [transferNoteTemplate, setTransferNoteTemplate] = useState('TTHocphi [Tên học sinh]');
  const [enabled, setEnabled] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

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
    const studentClasses = classes.filter(c => c.studentId === student.id && (!isClient || !c.isSupplementary));
    const unpaidClasses = studentClasses.filter(c => !c.isPaid);
    const hasPaidClasses = studentClasses.some(c => c.isPaid && c.paymentBatchId);
    
    const totalUnpaidSessions = isClient
      ? unpaidClasses.length
      : unpaidClasses.reduce((sum, c) => sum + c.duration, 0);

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
      if (!cls.isPaid) return sum;
      if (cls.type === 'exam_solve') {
        return sum + (cls.examPrice || 0);
      } else {
        const student = students.find(s => s.id === cls.studentId);
        const fee = student ? (student.fee || 0) : 0;
        return sum + (cls.duration * fee);
      }
    }, 0);
  }, [classes, students]);

  const unpaidStudentsCount = studentFinancials.filter(f => f.totalOwed > 0).length;

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col gap-1 items-start">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight pb-1 animate-rainbow-text text-3d-premium">Financial Management</h1>
        <p className="text-slate-600 font-medium text-lg">
          {hasClients 
            ? 'Track outstanding balances, tuition & service fees' 
            : 'Track outstanding balances and tuition payments'}
        </p>
      </div>

      {/* 3D KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Card 1: Expected Revenue */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 15 } }}
          className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] rounded-[24px] p-6 flex flex-col justify-between min-h-[140px]"
        >
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-indigo-400 to-indigo-500 p-3 rounded-2xl text-white border-2 border-indigo-300/40">
              <TrendingUp className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xs font-black text-indigo-600 uppercase tracking-widest font-mono">EXPECTED REVENUE</span>
              <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Doanh thu dự kiến</span>
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-xs text-indigo-700 font-extrabold bg-indigo-50 px-2.5 py-1 rounded-xl border-2 border-indigo-100">Chu kỳ</span>
            <span className="text-3xl lg:text-4xl font-mono font-black text-slate-800 tracking-tight">
              <NumberTicker value={totalPotentialRevenue} isCurrency />
            </span>
          </div>
        </motion.div>

        {/* Card 2: Revenue Collected */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 15 } }}
          className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] rounded-[24px] p-6 flex flex-col justify-between min-h-[140px]"
        >
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-emerald-400 to-emerald-500 p-3 rounded-2xl text-white border-2 border-emerald-300/40">
              <CheckCircle className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xs font-black text-emerald-600 uppercase tracking-widest font-mono">REVENUE COLLECTED</span>
              <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Thực thu học phí</span>
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-xs text-emerald-700 font-extrabold bg-emerald-50 px-2.5 py-1 rounded-xl border-2 border-emerald-100">Đã thu</span>
            <span className="text-3xl lg:text-4xl font-mono font-black text-slate-800 tracking-tight">
              <NumberTicker value={totalCollectedRevenue} isCurrency />
            </span>
          </div>
        </motion.div>

        {/* Card 3: Outstanding Tuition */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 15 } }}
          className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] rounded-[24px] p-6 flex flex-col justify-between min-h-[140px]"
        >
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-amber-400 to-amber-500 p-3 rounded-2xl text-white border-2 border-amber-300/40">
              <AlertCircle className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xs font-black text-amber-600 uppercase tracking-widest font-mono">OUTSTANDING FEES</span>
              <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Dư nợ học phí</span>
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-xs text-amber-700 font-extrabold bg-amber-50 px-2.5 py-1 rounded-xl border-2 border-amber-100">Đang chờ thu</span>
            <span className="text-3xl lg:text-4xl font-mono font-black text-slate-800 tracking-tight">
              <NumberTicker value={totalOutstanding} isCurrency />
            </span>
          </div>
        </motion.div>

        {/* Card 4: Unpaid Students Count */}
        <motion.div
          whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 15 } }}
          className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] rounded-[24px] p-6 flex flex-col justify-between min-h-[140px]"
        >
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-rose-400 to-rose-500 p-3 rounded-2xl text-white border-2 border-rose-300/40">
              <Users className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xs font-black text-rose-600 uppercase tracking-widest font-mono">UNPAID STUDENTS</span>
              <span className="block text-[12px] font-bold text-slate-400 mt-0.5">Học sinh chưa nộp</span>
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-xs text-rose-700 font-extrabold bg-rose-50 px-2.5 py-1 rounded-xl border-2 border-rose-100">Học sinh</span>
            <span className="text-4xl font-black text-slate-800 tracking-tight">
              <NumberTicker value={unpaidStudentsCount} />
            </span>
          </div>
        </motion.div>
      </div>

      {/* 1. STUDENTS TABLE SECTION */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 px-1">
          <GraduationCap className="w-5 h-5 text-sky-600" />
          <h2 className="text-xl font-extrabold text-sky-950 tracking-tight">Students</h2>
        </div>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.2 }}
          className="bg-white border-2 border-slate-200 border-b-[10px] border-b-slate-300/90 shadow-[0_8px_24px_rgba(0,0,0,0.02)] rounded-[32px] overflow-hidden relative"
        >
          <div className="bg-noise rounded-[32px]"></div>
          <div className="overflow-x-auto relative z-10">
            <table className="min-w-full border-collapse">
              <thead className="bg-white border-b border-sky-100/50 sticky top-0 z-10">
                <tr>
                  <th scope="col" className="px-6 py-5 text-left text-[0.7rem] font-bold text-sky-600/80 uppercase tracking-widest">Student</th>
                  <th scope="col" className="px-6 py-5 text-left text-[0.7rem] font-bold text-sky-600/80 uppercase tracking-widest">Fee/Session</th>
                  <th scope="col" className="px-6 py-5 text-left text-[0.7rem] font-bold text-sky-600/80 uppercase tracking-widest">Unpaid Sessions</th>
                  <th scope="col" className="px-6 py-5 text-left text-[0.7rem] font-bold text-sky-600/80 uppercase tracking-widest">Potential Revenue</th>
                  <th scope="col" className="px-6 py-5 text-left text-[0.7rem] font-bold text-sky-600/80 uppercase tracking-widest">Pending Payment</th>
                  <th scope="col" className="px-6 py-5 text-right text-[0.7rem] font-bold text-sky-600/80 uppercase tracking-widest">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-50/50">
                {studentFinancials.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-sm font-medium text-sky-700/60" >
                      No students found. Please add a student to track financials.
                    </td>
                  </tr>
                ) : (
                  studentFinancials.map(({ student, totalUnpaidSessions, totalOwed, potentialRevenue, unpaidClassIds, unpaidClasses, hasPaidClasses }) => (
                    <tr key={student.id} className="group hover:bg-white hover:shadow-[0_4px_24px_rgba(14,165,233,0.06)] transition-all duration-300 relative z-0 hover:z-10 bg-transparent">
                      <td className="px-6 py-5 whitespace-nowrap border-b border-sky-50/50">
                        <div className="text-[15px] font-extrabold text-sky-950 tracking-tight">{student.name}</div>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap text-[14px] font-semibold text-sky-700/80 border-b border-sky-50/50">
                        {formatVND(student.fee)}
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap border-b border-sky-50/50">
                        <div className="flex flex-col gap-2">
                          <span 
                            className="inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold border shadow-sm transition-all duration-300 w-fit"
                            style={getDynamicSessionStyle(totalUnpaidSessions, student.feeCycle || 8)}
                          >
                            {totalUnpaidSessions} / {student.feeCycle || 8} sessions
                          </span>
                          {/* Gradient Progress Bar */}
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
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
                                  ? '0 0 12px rgba(56,189,248,0.5)'
                                  : 'none'
                              }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap border-b border-sky-50/50">
                        <div className="bg-emerald-50 text-emerald-700 border-emerald-200/50 border px-3 py-1 rounded-full text-xs font-bold shadow-sm inline-flex items-center">
                          {formatVND(potentialRevenue)}
                        </div>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap border-b border-sky-50/50">
                         <div className={`${totalOwed > 0 ? 'bg-rose-50 text-rose-700 border-rose-200/50' : 'bg-gray-100/80 text-gray-700 font-semibold border-gray-200/50'} border px-3 py-1 rounded-full text-xs font-bold shadow-sm inline-flex items-center`}>
                          {formatVND(totalOwed)}
                        </div>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap text-right text-sm font-medium border-b border-sky-50/50">
                        <div className="flex items-center justify-end gap-2 opacity-100 transition-opacity duration-300">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              undoLastPayment(student.id);
                            }}
                            disabled={!hasPaidClasses}
                            title="Undo last payment"
                            className="h-9 w-9 text-sky-500 hover:text-sky-600 hover:bg-sky-50 bg-white border border-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-md transition-all duration-300 rounded-[14px]"
                          >
                            <RotateCcw className="w-4 h-4" />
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
                            className={`rounded-[14px] shadow-[0_4px_16px_rgba(14,165,233,0.3)] hover:shadow-[0_8px_24px_rgba(14,165,233,0.4)] ${unpaidClasses.length > 0 ? 'bg-sky-500 hover:bg-sky-600 text-white' : 'bg-white text-sky-800'}`}
                          >
                            <CheckCircle className="w-4 h-4 mr-1.5" />
                            Mark as Paid
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>

      {/* 2. CLIENTS TABLE SECTION */}
      {hasClients && (
        <div className="space-y-4 pt-4">
          <div className="flex items-center gap-2 px-1">
            <Briefcase className="w-5 h-5 text-indigo-600" />
            <h2 className="text-xl font-extrabold text-indigo-950 tracking-tight">Exam Solving & Supplementary Service Clients</h2>
          </div>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.25 }}
            className="bg-white border-2 border-slate-200 border-b-[10px] border-b-slate-300/90 shadow-[0_8px_24px_rgba(0,0,0,0.02)] rounded-[32px] overflow-hidden relative"
          >
            <div className="bg-noise rounded-[32px]"></div>
            <div className="overflow-x-auto relative z-10">
              <table className="min-w-full border-collapse">
                <thead className="bg-white border-b border-indigo-100/50 sticky top-0 z-10">
                  <tr>
                    <th scope="col" className="px-6 py-5 text-left text-[0.7rem] font-bold text-indigo-600/80 uppercase tracking-widest">Client</th>
                    <th scope="col" className="px-6 py-5 text-left text-[0.7rem] font-bold text-indigo-600/80 uppercase tracking-widest">Unpaid Items / Tasks</th>
                    <th scope="col" className="px-6 py-5 text-left text-[0.7rem] font-bold text-indigo-600/80 uppercase tracking-widest">Potential Revenue</th>
                    <th scope="col" className="px-6 py-5 text-left text-[0.7rem] font-bold text-indigo-600/80 uppercase tracking-widest">Pending Payment</th>
                    <th scope="col" className="px-6 py-5 text-right text-[0.7rem] font-bold text-indigo-600/80 uppercase tracking-widest">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-50/50">
                  {clientFinancials.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-10 text-center text-sm font-medium text-indigo-700/60" >
                        No clients found.
                      </td>
                    </tr>
                  ) : (
                    clientFinancials.map(({ student, totalUnpaidSessions, totalOwed, potentialRevenue, unpaidClassIds, unpaidClasses, hasPaidClasses }) => (
                      <tr key={student.id} className="group hover:bg-white hover:shadow-[0_4px_24px_rgba(99,102,241,0.06)] transition-all duration-300 relative z-0 hover:z-10 bg-transparent">
                        <td className="px-6 py-5 whitespace-nowrap border-b border-indigo-50/50">
                          <div className="text-[15px] font-extrabold text-indigo-950 tracking-tight">{student.name}</div>
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap border-b border-indigo-50/50">
                          <span 
                            className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-extrabold border shadow-sm transition-all duration-300 w-fit ${totalUnpaidSessions > 0 ? 'bg-orange-50 text-orange-700 border-orange-200/50' : 'bg-emerald-50 text-emerald-700 border-emerald-200/50'}`}
                          >
                            {totalUnpaidSessions} unpaid {totalUnpaidSessions === 1 ? 'item' : 'items'}
                          </span>
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap border-b border-indigo-50/50">
                          <div className="bg-emerald-50 text-emerald-700 border-emerald-200/50 border px-3 py-1 rounded-full text-xs font-bold shadow-sm inline-flex items-center">
                            {formatVND(potentialRevenue)}
                          </div>
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap border-b border-indigo-50/50">
                           <div className={`${totalOwed > 0 ? 'bg-rose-50 text-rose-700 border-rose-200/50' : 'bg-gray-100/80 text-gray-700 font-semibold border-gray-200/50'} border px-3 py-1 rounded-full text-xs font-bold shadow-sm inline-flex items-center`}>
                            {formatVND(totalOwed)}
                          </div>
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap text-right text-sm font-medium border-b border-indigo-50/50">
                          <div className="flex items-center justify-end gap-2 opacity-100 transition-opacity duration-300">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                undoLastPayment(student.id);
                              }}
                              disabled={!hasPaidClasses}
                              title="Undo last payment"
                              className="h-9 w-9 text-indigo-500 hover:text-indigo-600 hover:bg-indigo-50 bg-white border border-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-md transition-all duration-300 rounded-[14px]"
                            >
                              <RotateCcw className="w-4 h-4" />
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
                              className={`rounded-[14px] shadow-[0_4px_16px_rgba(99,102,241,0.3)] hover:shadow-[0_8px_24px_rgba(99,102,241,0.4)] ${unpaidClasses.length > 0 ? 'bg-indigo-500 hover:bg-indigo-600 text-white' : 'bg-white text-indigo-800'}`}
                            >
                              <CheckCircle className="w-4 h-4 mr-1.5" />
                              Mark as Paid
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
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
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-sky-500 animate-pulse" /> Live Preview (Demo Scan for 100k VND)
            </h4>
            
            {bankId && accountNo && accountName ? (
              <div className="bg-slate-50/50 p-6 rounded-3xl border border-slate-100 flex flex-col items-center max-w-[280px] w-full text-center shadow-inner relative group">
                <button 
                  type="button"
                  className="absolute top-2 right-2 p-1.5 bg-sky-100/60 text-sky-700 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer border-none outline-none" 
                  title="Copy Demo Link" 
                  onClick={() => {
                    navigator.clipboard.writeText(`https://img.vietqr.io/image/${getVietQrBankId(bankId)}-${accountNo}-${qrTemplate}.png?amount=100000&addInfo=DemoHocPhi&accountName=${encodeURIComponent(accountName)}`);
                    toast.success('Copied demo QR link!');
                  }}
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                
                <div className="bg-white/80 backdrop-blur-xl p-3 rounded-2xl border border-slate-100 shadow-md">
                  <img
                    src={`https://img.vietqr.io/image/${getVietQrBankId(bankId)}-${accountNo}-${qrTemplate}.png?amount=100000&addInfo=DemoHocPhi&accountName=${encodeURIComponent(accountName)}`}
                    alt="VietQR Demo Preview"
                    className="w-44 h-44 object-contain rounded-xl"
                  />
                </div>
                <div className="mt-4">
                  <p className="text-xs font-black text-slate-800 tracking-tight uppercase">{accountName}</p>
                  <p className="text-[10px] font-bold text-sky-600 mt-1 uppercase">{POPULAR_BANKS.find(b => b.id === bankId)?.name.split('(')[0].trim()}</p>
                  <p className="text-[11px] font-mono font-medium text-slate-500 mt-0.5">{accountNo}</p>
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
