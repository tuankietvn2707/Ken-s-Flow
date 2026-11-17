import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  ReceiptText, 
  Sparkles, 
  Check, 
  User, 
  Users, 
  Landmark, 
  Tag, 
  FileText, 
  DollarSign, 
  BookOpen, 
  GraduationCap, 
  Calendar, 
  Clock, 
  History, 
  Trash2, 
  ArrowRight,
  Plus
} from 'lucide-react';
import { Student, CustomBillData, formatVND } from '../types';
import { Button } from './ui/Button';
import { toast } from 'sonner';

interface Props {
  key?: React.Key;
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  initialStudent?: Student | null;
  onGenerateBill: (billData: CustomBillData) => void;
}

const CATEGORY_PRESETS = [
  { id: 'tailieu', label: 'Tài liệu & Sách giáo trình', notePrefix: 'Tai lieu', icon: BookOpen, color: 'text-amber-600 bg-amber-50 border-amber-200' },
  { id: 'lephi', label: 'Lệ phí thi thử / Mock test', notePrefix: 'Le phi thi', icon: GraduationCap, color: 'text-sky-600 bg-sky-50 border-sky-200' },
  { id: 'phuphi', label: 'Phụ phí học tập', notePrefix: 'Phu phi', icon: Tag, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  { id: 'hocphibu', label: 'Học phí học bù / Tăng cường', notePrefix: 'Hoc phi bu', icon: Clock, color: 'text-indigo-600 bg-indigo-50 border-indigo-200' },
  { id: 'datcoc', label: 'Đặt cọc khóa học', notePrefix: 'Dat coc', icon: Landmark, color: 'text-rose-600 bg-rose-50 border-rose-200' },
  { id: 'dichvu', label: 'Dịch vụ / Thanh toán khác', notePrefix: 'Thanh toan', icon: FileText, color: 'text-purple-600 bg-purple-50 border-purple-200' },
];

const AMOUNT_PRESETS = [
  50000, 100000, 150000, 200000, 250000, 300000, 500000, 1000000, 1500000, 2000000
];

const LOCAL_STORAGE_RECENT_BILLS_KEY = 'tutorflow_recent_custom_bills';

export default function CustomBillCreatorModal({
  isOpen,
  onClose,
  students,
  initialStudent,
  onGenerateBill
}: Props) {
  // Payer Mode: 'student' (from list) or 'custom' (free text)
  const [payerMode, setPayerMode] = useState<'student' | 'custom'>('student');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [customPayerName, setCustomPayerName] = useState<string>('');
  const [searchStudentTerm, setSearchStudentTerm] = useState<string>('');

  // Bill Content States
  const [selectedCategory, setSelectedCategory] = useState<string>(CATEGORY_PRESETS[0].label);
  const [customCategory, setCustomCategory] = useState<string>('');
  const [isCustomCategory, setIsCustomCategory] = useState<boolean>(false);
  const [amount, setAmount] = useState<number>(100000);
  const [transferNote, setTransferNote] = useState<string>('');
  const [isTransferNoteManual, setIsTransferNoteManual] = useState<boolean>(false);
  const [description, setDescription] = useState<string>('');
  const [billTitle, setBillTitle] = useState<string>('Phiếu Chuyển Khoản');

  // Recent bills history
  const [recentBills, setRecentBills] = useState<CustomBillData[]>([]);

  // Load recent bills
  useEffect(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_RECENT_BILLS_KEY);
      if (stored) {
        setRecentBills(JSON.parse(stored));
      }
    } catch (e) {
      console.error('Error loading recent bills', e);
    }
  }, [isOpen]);

  // Reset or set initial student when modal opens
  useEffect(() => {
    if (isOpen) {
      if (initialStudent) {
        setPayerMode('student');
        setSelectedStudentId(initialStudent.id);
        if (initialStudent.fee && initialStudent.fee > 0) {
          setAmount(initialStudent.fee);
        }
      } else if (students.length > 0) {
        const firstActive = students.find(s => s.status !== 'inactive') || students[0];
        if (firstActive) {
          setSelectedStudentId(firstActive.id);
          if (firstActive.fee && firstActive.fee > 0) {
            setAmount(firstActive.fee);
          }
        }
      }
      setIsTransferNoteManual(false);
    }
  }, [isOpen, initialStudent, students]);

  // Filter students for dropdown / selection
  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      if (s.status === 'inactive') return false;
      if (!searchStudentTerm.trim()) return true;
      const term = searchStudentTerm.toLowerCase();
      return s.name.toLowerCase().includes(term) || (s.role && s.role.toLowerCase().includes(term));
    });
  }, [students, searchStudentTerm]);

  // Selected student object
  const currentStudent = useMemo(() => {
    return students.find(s => s.id === selectedStudentId);
  }, [students, selectedStudentId]);

  // Current Payer Name
  const currentPayerName = useMemo(() => {
    if (payerMode === 'student') {
      return currentStudent ? currentStudent.name : '';
    }
    return customPayerName.trim();
  }, [payerMode, currentStudent, customPayerName]);

  // Normalize Vietnamese accents for transfer note
  const removeAccents = (str: string) => {
    return str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D');
  };

  // Auto-generate transfer note when category or payer changes (unless tutor typed manual note)
  useEffect(() => {
    if (isTransferNoteManual) return;
    
    let prefix = 'Thanh toan';
    const foundPreset = CATEGORY_PRESETS.find(p => p.label === selectedCategory);
    if (foundPreset) {
      prefix = foundPreset.notePrefix;
    } else if (customCategory) {
      prefix = removeAccents(customCategory).replace(/[^a-zA-Z0-9\s]/g, '').trim().substring(0, 15);
    }

    const name = removeAccents(currentPayerName || 'Hoc vien').replace(/[^a-zA-Z0-9\s]/g, '').trim();
    const generated = `${prefix} ${name}`.replace(/\s+/g, ' ').substring(0, 50);
    setTransferNote(generated);
  }, [selectedCategory, customCategory, currentPayerName, isTransferNoteManual]);

  const handleSelectPresetCategory = (cat: typeof CATEGORY_PRESETS[0]) => {
    setSelectedCategory(cat.label);
    setIsCustomCategory(false);
    setIsTransferNoteManual(false);
  };

  const handleCustomCategoryToggle = () => {
    setIsCustomCategory(true);
    setSelectedCategory('Tùy chỉnh khác');
    setIsTransferNoteManual(false);
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value.replace(/\D/g, '');
    const num = parseInt(rawVal, 10);
    setAmount(isNaN(num) ? 0 : num);
  };

  const handleSaveToRecentBills = (newBill: CustomBillData) => {
    try {
      const updated = [newBill, ...recentBills.filter(b => b.transferNote !== newBill.transferNote || b.payerName !== newBill.payerName)].slice(0, 8);
      setRecentBills(updated);
      localStorage.setItem(LOCAL_STORAGE_RECENT_BILLS_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Error saving recent bill', e);
    }
  };

  const handleDeleteRecentBill = (index: number) => {
    const updated = recentBills.filter((_, i) => i !== index);
    setRecentBills(updated);
    localStorage.setItem(LOCAL_STORAGE_RECENT_BILLS_KEY, JSON.stringify(updated));
    toast.success('Đã xóa phiếu khỏi lịch sử gần đây');
  };

  const handleApplyRecentBill = (bill: CustomBillData) => {
    setPayerMode('custom');
    setCustomPayerName(bill.payerName);
    setAmount(bill.amount);
    setTransferNote(bill.transferNote);
    setIsTransferNoteManual(true);
    setSelectedCategory(bill.category || CATEGORY_PRESETS[0].label);
    setDescription(bill.description || '');
    if (bill.billTitle) setBillTitle(bill.billTitle);
    toast.info(`Đã nạp thông tin phiếu của ${bill.payerName}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPayerName.trim()) {
      toast.error('Vui lòng chọn hoặc nhập tên người chuyển tiền!');
      return;
    }
    if (amount <= 0) {
      toast.error('Vui lòng nhập số tiền lớn hơn 0đ!');
      return;
    }

    const finalCategory = isCustomCategory ? (customCategory.trim() || 'Khoản thu khác') : selectedCategory;
    const finalNote = transferNote.trim() || `Thanh toan ${removeAccents(currentPayerName)}`;

    const billData: CustomBillData = {
      id: `custom_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      payerName: currentPayerName,
      amount,
      transferNote: finalNote,
      billTitle: billTitle || 'Bank Transfer Receipt',
      category: finalCategory,
      description: description.trim(),
      date: new Intl.DateTimeFormat('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      }).format(new Date()),
      studentId: payerMode === 'student' ? selectedStudentId : undefined,
      createdAt: new Date().toISOString(),
    };

    handleSaveToRecentBills(billData);
    onGenerateBill(billData);
    onClose();
  };

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ type: "spring", stiffness: 300, damping: 28 }}
          className="relative w-full max-w-2xl bg-white rounded-[28px] shadow-2xl border-2 border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col z-10"
        >
          {/* Header */}
          <div className="p-5 sm:p-6 border-b border-slate-100 bg-gradient-to-r from-sky-50/80 via-indigo-50/40 to-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-sky-500 text-white flex items-center justify-center shadow-md shadow-sky-500/20 border-2 border-sky-400">
                <ReceiptText className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">Tạo & In Bill Tùy Chỉnh</h2>
                  <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider bg-sky-100 text-sky-700 rounded-md border border-sky-200">VietQR</span>
                </div>
                <p className="text-xs font-bold text-slate-400 mt-0.5">Tạo phiếu thu & mã QR chuyển khoản cho các khoản phí ngoài</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form Content */}
          <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 custom-scrollbar">
            
            {/* 1. Người thanh toán (Payer Selection) */}
            <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <User className="w-4 h-4 text-sky-600" />
                  Người chuyển tiền / Học viên
                </label>
                <div className="flex items-center bg-white p-0.5 rounded-xl border border-slate-200 shadow-xs">
                  <button
                    type="button"
                    onClick={() => setPayerMode('student')}
                    className={`px-3 py-1 text-xs font-black rounded-lg transition-all cursor-pointer ${
                      payerMode === 'student'
                        ? 'bg-sky-500 text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Danh sách học viên
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayerMode('custom')}
                    className={`px-3 py-1 text-xs font-black rounded-lg transition-all cursor-pointer ${
                      payerMode === 'custom'
                        ? 'bg-sky-500 text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Nhập tên tự do
                  </button>
                </div>
              </div>

              {payerMode === 'student' ? (
                <div className="space-y-2">
                  <div className="relative">
                    <select
                      value={selectedStudentId}
                      onChange={(e) => {
                        setSelectedStudentId(e.target.value);
                        setIsTransferNoteManual(false);
                      }}
                      className="w-full bg-white border-2 border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-bold text-slate-800 focus:outline-hidden focus:border-sky-500 shadow-xs cursor-pointer"
                    >
                      {students.filter(s => s.status !== 'inactive').map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.role === 'client' ? 'Khách giải đề' : 'Học viên'} • {formatVND(s.fee)}/buổi)
                        </option>
                      ))}
                    </select>
                  </div>
                  {currentStudent && (
                    <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 bg-sky-50/80 px-3 py-1.5 rounded-lg border border-sky-100">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span>Đã chọn: <strong className="font-extrabold">{currentStudent.name}</strong> ({currentStudent.role === 'client' ? 'Dịch vụ' : '1 kèm 1'})</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  <input
                    type="text"
                    value={customPayerName}
                    onChange={(e) => {
                      setCustomPayerName(e.target.value);
                      setIsTransferNoteManual(false);
                    }}
                    placeholder="Ví dụ: Phụ huynh em Bảo An, Trung tâm Anh Ngữ XYZ..."
                    className="w-full bg-white border-2 border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-bold text-slate-800 focus:outline-hidden focus:border-sky-500 shadow-xs"
                    required
                  />
                  <p className="text-[11px] text-slate-400 font-medium">Nhập tên bất kỳ để hiển thị trên bill và nội dung chuyển khoản</p>
                </div>
              )}
            </div>

            {/* 2. Hạng mục thu & Khoản phí (Category selection) */}
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-amber-500" />
                Hạng mục khoản thu
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CATEGORY_PRESETS.map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = !isCustomCategory && selectedCategory === cat.label;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectPresetCategory(cat)}
                      className={`p-2.5 rounded-xl border-2 text-left flex items-start gap-2 transition-all cursor-pointer ${
                        isSelected 
                          ? 'border-sky-500 bg-sky-50 text-sky-900 shadow-xs ring-2 ring-sky-400/20' 
                          : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      <div className={`p-1 rounded-lg shrink-0 ${isSelected ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold truncate">{cat.label}</p>
                        <p className="text-[10px] text-slate-400 font-bold truncate">Mẫu: {cat.notePrefix}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Tùy chỉnh danh mục khác */}
              <div className="pt-1">
                {!isCustomCategory ? (
                  <button
                    type="button"
                    onClick={handleCustomCategoryToggle}
                    className="text-xs font-bold text-sky-600 hover:text-sky-700 flex items-center gap-1 cursor-pointer py-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tự nhập tên khoản phí khác
                  </button>
                ) : (
                  <div className="flex items-center gap-2 bg-amber-50/80 p-2 rounded-xl border border-amber-200">
                    <input
                      type="text"
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      placeholder="Nhập tên khoản phí (VD: Sách Cambridge, Phí in màu...)"
                      className="flex-1 bg-white border border-amber-300 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-hidden"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomCategory(false);
                        setSelectedCategory(CATEGORY_PRESETS[0].label);
                      }}
                      className="text-xs text-slate-400 hover:text-slate-600 px-2 py-1"
                    >
                      Hủy
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 3. Số tiền cần chuyển (Amount) */}
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-emerald-500" />
                Số tiền cần chuyển (VNĐ)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={amount ? new Intl.NumberFormat('vi-VN').format(amount) : ''}
                  onChange={handleAmountChange}
                  placeholder="0"
                  className="w-full bg-white border-2 border-slate-200 rounded-2xl px-4 py-3 text-2xl font-black text-emerald-600 font-mono focus:outline-hidden focus:border-emerald-500 shadow-xs"
                  required
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-black text-slate-400">
                  VNĐ
                </span>
              </div>

              {/* Quick Amount Chips */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {AMOUNT_PRESETS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmount(amt)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border transition-all cursor-pointer ${
                      amount === amt
                        ? 'bg-emerald-500 text-white border-emerald-600 shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50'
                    }`}
                  >
                    {new Intl.NumberFormat('vi-VN').format(amt)}đ
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Nội dung chuyển khoản (Memo) */}
            <div className="bg-[#FFFDF9] p-4 rounded-2xl border-2 border-amber-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-amber-600" />
                  Nội dung chuyển khoản (VietQR Memo)
                </label>
                {isTransferNoteManual && (
                  <button
                    type="button"
                    onClick={() => setIsTransferNoteManual(false)}
                    className="text-[11px] font-bold text-sky-600 hover:underline cursor-pointer"
                  >
                    Tự động tạo lại
                  </button>
                )}
              </div>
              <input
                type="text"
                value={transferNote}
                onChange={(e) => {
                  setTransferNote(e.target.value);
                  setIsTransferNoteManual(true);
                }}
                maxLength={50}
                placeholder="VD: Tai lieu Bao An"
                className="w-full bg-white border-2 border-amber-200 rounded-xl px-3.5 py-2.5 text-base font-black text-slate-800 font-mono focus:outline-hidden focus:border-amber-500 shadow-xs"
                required
              />
              <div className="flex items-center justify-between text-[11px] text-amber-700/80 font-bold px-1">
                <span>Khuyên dùng chữ không dấu để mã VietQR quét chính xác 100%</span>
                <span>{transferNote.length}/50 ký tự</span>
              </div>
            </div>

            {/* 5. Ghi chú chi tiết (Optional Description) */}
            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-500" />
                Ghi chú chi tiết / Mô tả trên phiếu (Tùy chọn)
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                placeholder="Ví dụ: Bộ sách Cambridge Grammar in Use + Tài liệu in màu 120 trang, bàn giao tại lớp..."
                className="w-full bg-white border-2 border-slate-200 rounded-xl p-3 text-xs font-bold text-slate-700 focus:outline-hidden focus:border-sky-500 shadow-xs resize-none"
              />
            </div>

            {/* 6. Lịch sử phiếu đã tạo gần đây (Recent Bills) */}
            {recentBills.length > 0 && (
              <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5" />
                    Phiếu đã tạo gần đây ({recentBills.length})
                  </span>
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar pr-1">
                  {recentBills.map((b, idx) => (
                    <div
                      key={b.id || idx}
                      className="flex items-center justify-between bg-slate-50 hover:bg-sky-50/60 p-2.5 rounded-xl border border-slate-200/80 transition-all text-xs"
                    >
                      <div className="min-w-0 flex-1 pr-2">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-800 truncate">{b.payerName}</span>
                          <span className="text-emerald-600 font-mono font-black">{formatVND(b.amount)}</span>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {b.category} • <span className="font-mono">{b.transferNote}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleApplyRecentBill(b)}
                          className="px-2.5 py-1 bg-white hover:bg-sky-500 hover:text-white text-sky-600 font-bold rounded-lg border border-slate-200 shadow-2xs transition-all cursor-pointer flex items-center gap-1"
                        >
                          <span>Chọn</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRecentBill(idx)}
                          className="p-1.5 text-slate-300 hover:text-rose-500 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Xóa khỏi lịch sử"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </form>

          {/* Footer Actions */}
          <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/80 flex items-center justify-end gap-3 shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="px-5 font-extrabold border-2"
            >
              Hủy
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              className="px-6 font-black bg-emerald-500 hover:bg-emerald-400 text-white border-2 border-emerald-600 border-b-[4px] active:border-b-2 active:translate-y-[2px] shadow-sm flex items-center gap-2 cursor-pointer"
            >
              <ReceiptText className="w-4 h-4" />
              <span>Xem & In Phiếu Chuyển Khoản</span>
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body
  );
}
