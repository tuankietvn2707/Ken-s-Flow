import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Download,
  Share2,
  Printer,
  Wallet,
  CalendarDays,
  Receipt,
  CreditCard,
  CheckCircle2,
  BookOpen,
  Sparkles,
  Copy,
  Check,
  Heart,
  Flame,
  Loader2
} from 'lucide-react';
import { Student, ClassSession, formatVND, parseDateSafe } from '../types';
import { toPng } from 'html-to-image';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { toast } from 'sonner';
import { soundEffects } from '../utils/soundEffects';

interface ReceiptData {
  student: Student;
  totalUnpaidSessions: number;
  potentialRevenue: number;
  totalOwed: number;
  unpaidClassIds: string[];
  unpaidClasses: ClassSession[];
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  receiptData: ReceiptData | null;
  getPronoun: (birthYear: number | '', gender?: string) => string;
}

export default function ReceiptModal({ isOpen, onClose, receiptData, getPronoun }: Props) {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  if (!isOpen || !receiptData) return null;

  const getReceiptPngDataUrl = async (el: HTMLElement): Promise<string> => {
    if (document.fonts) {
      try {
        await document.fonts.ready;
      } catch {}
    }
    try {
      const dataUrl = await toPng(el, {
        cacheBust: false,
        pixelRatio: 3,
        backgroundColor: '#ffffff',
        skipFonts: false
      });
      if (dataUrl && dataUrl.length > 1000) return dataUrl;
    } catch (err) {
      console.warn('[ReceiptModal] toPng primary failed, trying skipFonts:', err);
    }

    try {
      const dataUrl = await toPng(el, {
        cacheBust: false,
        pixelRatio: 2.5,
        backgroundColor: '#ffffff',
        skipFonts: true
      });
      if (dataUrl && dataUrl.length > 1000) return dataUrl;
    } catch (err) {
      console.warn('[ReceiptModal] toPng fallback failed, using html2canvas:', err);
    }

    const canvas = await html2canvas(el, {
      scale: 2.5,
      useCORS: true,
      allowTaint: false,
      backgroundColor: '#ffffff',
      logging: false
    });
    return canvas.toDataURL('image/png');
  };

  const handleDownloadImage = async () => {
    if (receiptRef.current === null || isExporting) return;
    setIsExporting(true);
    soundEffects.playClick();
    try {
      const dataUrl = await getReceiptPngDataUrl(receiptRef.current);
      const link = document.createElement('a');
      link.download = `BienLai_HocPhi_${receiptData.student.name.replace(/\s+/g, '_')}_${new Date().getTime()}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      soundEffects.playSuccess();
      toast.success('Đã tải ảnh biên lai học phí thành công!');
    } catch (err) {
      console.error('Error creating receipt image:', err);
      toast.error('Không thể tải ảnh biên lai, vui lòng thử lại.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyImage = async () => {
    if (receiptRef.current === null || isExporting) return;
    setIsExporting(true);
    soundEffects.playClick();
    try {
      const dataUrl = await getReceiptPngDataUrl(receiptRef.current);
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([
          new ClipboardItem({
            [blob.type]: blob
          })
        ]);
        setIsCopied(true);
        soundEffects.playSuccess();
        toast.success('Đã sao chép ảnh biên lai vào bộ nhớ tạm!');
        setTimeout(() => setIsCopied(false), 2500);
      } else {
        await handleDownloadImage();
      }
    } catch (err) {
      console.error('Error copying receipt image:', err);
      toast.error('Trình duyệt không hỗ trợ copy trực tiếp, đang tải file ảnh...');
      await handleDownloadImage();
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = async () => {
    if (receiptRef.current === null || isExporting) return;
    setIsExporting(true);
    soundEffects.playClick();
    try {
      const dataUrl = await getReceiptPngDataUrl(receiptRef.current);
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: [receiptRef.current.offsetWidth, receiptRef.current.offsetHeight]
      });
      pdf.addImage(dataUrl, 'PNG', 0, 0, receiptRef.current.offsetWidth, receiptRef.current.offsetHeight);
      pdf.save(`BienLai_HocPhi_${receiptData.student.name.replace(/\s+/g, '_')}_${new Date().getTime()}.pdf`);
      soundEffects.playSuccess();
      toast.success('Đã xuất file PDF biên lai thành công!');
    } catch (err) {
      console.error('Error printing PDF:', err);
      toast.error('Không thể tạo file PDF, vui lòng thử lại.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    if (!receiptRef.current || isExporting) return;
    setIsExporting(true);
    soundEffects.playClick();
    try {
      const dataUrl = await getReceiptPngDataUrl(receiptRef.current);
      const parts = dataUrl.split(',');
      const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/png';
      const bstr = atob(parts[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      const blob = new Blob([u8arr], { type: mime });
      const file = new File([blob], `BienLai_${receiptData.student.name.replace(/\s+/g, '_')}.png`, {
        type: blob.type
      });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Biên lai học phí - ${receiptData.student.name}`,
          text: `Xác nhận hoàn thành học phí cho ${receiptData.student.name} (${formatVND(receiptData.totalOwed)})`,
          files: [file]
        });
        soundEffects.playSuccess();
      } else {
        await handleCopyImage();
      }
    } catch (err) {
      console.error('Error sharing', err);
    } finally {
      setIsExporting(false);
    }
  };

  const sortedClasses = [...receiptData.unpaidClasses].sort((a, b) => {
    return parseDateSafe(a.date).getTime() - parseDateSafe(b.date).getTime();
  });

  const transactionId = `TF-${new Date().getTime().toString().slice(-6)}`;
  const paymentDate = new Date();
  const pronoun = getPronoun(receiptData.student.birthYear, receiptData.student.gender);
  const isMale = receiptData.student.gender === 'Nam';
  const studentInitials = receiptData.student.name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 print:p-0 print:block">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm print:hidden"
          />

          {/* Modal Content */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="relative w-full max-w-[540px] bg-[#F8FAFC] rounded-[32px] shadow-[0_24px_70px_-12px_rgba(15,23,42,0.32)] border-2 border-slate-200 border-b-[6px] max-h-[92vh] flex flex-col print:shadow-none print:max-h-none print:h-auto print:border-none print:bg-white"
            style={{ fontFamily: "'Nunito', 'Plus Jakarta Sans', 'Inter', sans-serif" }}
          >
            {/* Close Button */}
            <div className="absolute -top-3.5 -right-3.5 z-20 print:hidden">
              <button
                onClick={onClose}
                className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center border-2 border-slate-200 border-b-4 text-slate-400 hover:text-rose-500 hover:border-rose-200 hover:bg-rose-50 active:border-b-2 active:translate-y-[2px] transition-all shadow-sm"
                title="Đóng"
              >
                <X className="w-5 h-5 stroke-[2.75]" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-5 custom-scrollbar print:overflow-visible print:p-0">
              {/* === DUOLINGO-STYLE CUTE & POLITE RECEIPT CARD === */}
              <div
                ref={receiptRef}
                className="bg-white rounded-[26px] border-2 border-[#E2E8F0] border-b-[5px] overflow-hidden relative print:shadow-none print:border-none"
                style={{
                  fontFamily: "'Nunito', 'Plus Jakarta Sans', 'Inter', sans-serif",
                  letterSpacing: 'normal'
                }}
              >
                {/* Top Decorative Duolingo Gamified Banner */}
                <div className="bg-gradient-to-r from-[#58CC02] via-[#62D60A] to-[#46A302] px-5 pt-4 pb-3.5 text-white relative overflow-hidden border-b-2 border-[#46A302]">
                  {/* Cute Subtle Floating Circles */}
                  <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/15 pointer-events-none" />
                  <div className="absolute right-16 -bottom-8 w-16 h-16 rounded-full bg-white/10 pointer-events-none" />

                  <div className="relative z-10 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {/* Cute Duolingo-inspired Owl/Star Trophy Mascot Badge (100% inline SVG) */}
                      <div className="w-12 h-12 rounded-2xl bg-white border-2 border-[#46A302] border-b-4 flex items-center justify-center shadow-sm flex-shrink-0">
                        <svg viewBox="0 0 48 48" className="w-9 h-9" fill="none" xmlns="http://www.w3.org/2000/svg">
                          {/* Cute Owl / Mascot Body */}
                          <rect x="8" y="12" width="32" height="28" rx="14" fill="#58CC02" />
                          <path d="M12 14L8 8L17 11Z" fill="#58CC02" />
                          <path d="M36 14L40 8L31 11Z" fill="#58CC02" />
                          {/* Belly patch */}
                          <ellipse cx="24" cy="31" rx="9" ry="7" fill="#A5ED6E" />
                          {/* Big Cute Eyes */}
                          <circle cx="18" cy="22" r="5.5" fill="white" />
                          <circle cx="30" cy="22" r="5.5" fill="white" />
                          <circle cx="18.5" cy="22" r="2.8" fill="#1E293B" />
                          <circle cx="29.5" cy="22" r="2.8" fill="#1E293B" />
                          <circle cx="19.5" cy="20.8" r="1" fill="white" />
                          <circle cx="30.5" cy="20.8" r="1" fill="white" />
                          {/* Cute Beak */}
                          <path d="M22 24.5C23.2 23.8 24.8 23.8 26 24.5L24 27.5L22 24.5Z" fill="#FFC800" />
                          {/* Rosy Cheeks */}
                          <ellipse cx="13" cy="25.5" rx="2.2" ry="1.3" fill="#FF86D0" opacity="0.75" />
                          <ellipse cx="35" cy="25.5" rx="2.2" ry="1.3" fill="#FF86D0" opacity="0.75" />
                          {/* Little Crown / Star on Top */}
                          <path d="M20 11L22 7L24 10L26 7L28 11H20Z" fill="#FFC800" />
                        </svg>
                      </div>

                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-black uppercase tracking-wider bg-[#46A302]/40 px-2 py-0.5 rounded-full text-white/95 border border-white/25">
                            TutorFlow • Official Bill
                          </span>
                        </div>
                        <h2 className="text-lg sm:text-xl font-black tracking-tight text-white leading-tight mt-0.5 drop-shadow-[0_1px_0_rgba(0,0,0,0.15)]">
                          PHIẾU XÁC NHẬN HỌC PHÍ
                        </h2>
                      </div>
                    </div>

                    {/* Paid Stamp Badge */}
                    <div className="text-right flex-shrink-0">
                      <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FFC800] border-2 border-[#E5B400] border-b-[3px] text-[#5C4800] font-black text-[11px] uppercase shadow-sm">
                        <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.75]" />
                        <span>ĐÃ THU • PAID</span>
                      </div>
                      <div className="text-[10px] font-extrabold text-white/90 mt-1 tracking-wide">
                        Mã GD: #{transactionId}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Main Receipt Body */}
                <div className="p-4 sm:p-5 space-y-3.5 bg-white">
                  {/* 1. Student Profile & Total Paid Unified Card */}
                  <div className="bg-[#F8FAFC] rounded-2xl border-2 border-slate-200 border-b-4 p-3.5 space-y-3">
                    {/* Student Row */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Cute Inline SVG Student Avatar (No external CORS issues) */}
                        <div
                          className={`w-11 h-11 rounded-2xl border-2 border-b-4 flex items-center justify-center flex-shrink-0 font-black text-sm relative ${
                            isMale
                              ? 'bg-[#E5F6FD] border-[#84D8FF] text-[#1899D6]'
                              : 'bg-[#FFF0F7] border-[#FFACE4] text-[#D63384]'
                          }`}
                        >
                          <span>{studentInitials || 'TF'}</span>
                          <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#FFC800] border border-white flex items-center justify-center text-[9px]">
                            ★
                          </span>
                        </div>

                        <div className="min-w-0">
                          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Học viên / Student
                          </div>
                          <h3 className="text-base sm:text-lg font-black text-slate-800 truncate leading-snug">
                            {receiptData.student.name}
                          </h3>
                          <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1899D6] bg-[#E5F6FD] px-2 py-0.5 rounded-lg mt-0.5">
                            <BookOpen className="w-3 h-3" />
                            <span>
                              {receiptData.student.role === 'client'
                                ? 'Dịch vụ Giải đề & Học thuật'
                                : 'Lớp Tiếng Anh Giao Tiếp & Phản Xạ'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Cute Streak / Completion Pill */}
                      <div className="hidden sm:flex flex-col items-end flex-shrink-0">
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FFF6D6] border-2 border-[#FFD966] text-[#B8860B] text-[11px] font-black">
                          <Flame className="w-3.5 h-3.5 text-[#FF9600] fill-[#FF9600]" />
                          <span>+{receiptData.totalUnpaidSessions} buổi hoàn thành!</span>
                        </div>
                      </div>
                    </div>

                    {/* Tactile Duolingo Total Amount Box */}
                    <div className="bg-[#F1FAEA] rounded-xl border-2 border-[#A5ED6E] border-b-4 p-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-[#58CC02] border-b-[3px] border-[#46A302] text-white flex items-center justify-center flex-shrink-0">
                          <Wallet className="w-4 h-4 stroke-[2.5]" />
                        </div>
                        <div>
                          <div className="text-[10px] font-black uppercase tracking-wider text-[#46A302]">
                            Tổng học phí đã thanh toán
                          </div>
                          <div className="text-[11px] font-bold text-slate-500">
                            Total Tuition Paid • Đã đối soát đủ
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-xl sm:text-2xl font-black text-[#46A302] tracking-tight leading-none">
                          {formatVND(receiptData.totalOwed)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 2. Compact 4-Tile Bento Payment Info */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="bg-white rounded-xl p-2.5 border-2 border-slate-200 border-b-[3px] flex flex-col justify-between">
                      <div className="flex items-center gap-1 text-[#1CB0F6] mb-1">
                        <CalendarDays className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                          {receiptData.student.role === 'client' ? 'Số lượng' : 'Số buổi'}
                        </span>
                      </div>
                      <div className="font-black text-slate-800 text-sm">
                        {receiptData.totalUnpaidSessions}{' '}
                        <span className="text-xs font-bold text-slate-400">
                          / {receiptData.student.feeCycle} buổi
                        </span>
                      </div>
                    </div>

                    <div className="bg-white rounded-xl p-2.5 border-2 border-slate-200 border-b-[3px] flex flex-col justify-between">
                      <div className="flex items-center gap-1 text-[#FF9600] mb-1">
                        <Receipt className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                          Đơn giá
                        </span>
                      </div>
                      <div className="font-black text-slate-800 text-sm truncate">
                        {formatVND(receiptData.student.fee)}
                      </div>
                    </div>

                    <div className="bg-white rounded-xl p-2.5 border-2 border-slate-200 border-b-[3px] flex flex-col justify-between">
                      <div className="flex items-center gap-1 text-[#CE82FF] mb-1">
                        <CreditCard className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                          Hình thức
                        </span>
                      </div>
                      <div className="font-black text-slate-800 text-xs sm:text-sm truncate">
                        CK / Tiền mặt
                      </div>
                    </div>

                    <div className="bg-white rounded-xl p-2.5 border-2 border-slate-200 border-b-[3px] flex flex-col justify-between">
                      <div className="flex items-center gap-1 text-[#58CC02] mb-1">
                        <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                          Ngày thu
                        </span>
                      </div>
                      <div className="font-black text-slate-800 text-xs sm:text-sm">
                        {paymentDate.toLocaleDateString('vi-VN', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric'
                        })}
                      </div>
                    </div>
                  </div>

                  {/* 3. Neat & Compact Class Sessions List */}
                  <div className="bg-[#F8FAFC] rounded-2xl border-2 border-slate-200 p-3">
                    <div className="flex items-center justify-between mb-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#1CB0F6]" />
                        <h4 className="text-[11px] font-black text-slate-600 uppercase tracking-wider">
                          {receiptData.student.role === 'client'
                            ? 'Danh sách bài giải'
                            : 'Chi tiết các buổi học đã thu'}{' '}
                          ({sortedClasses.length})
                        </h4>
                      </div>
                      <span className="text-[10px] font-extrabold text-[#46A302] bg-[#E5F8D3] px-2 py-0.5 rounded-full">
                        Đã điểm danh ✓
                      </span>
                    </div>

                    <div
                      className={`grid gap-2 ${
                        sortedClasses.length > 3 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
                      }`}
                    >
                      {sortedClasses.map((c, index) => {
                        const parsed = parseDateSafe(c.date);
                        const dateStr = !isNaN(parsed.getTime())
                          ? parsed.toLocaleDateString('vi-VN', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric'
                            })
                          : c.date;

                        return (
                          <div
                            key={c.id}
                            className="flex items-center gap-2.5 p-2 rounded-xl bg-white border-2 border-slate-200/80 border-b-[3px]"
                          >
                            <div className="w-6 h-6 rounded-lg bg-[#E5F6FD] border border-[#84D8FF] flex items-center justify-center text-[#1899D6] font-black text-xs flex-shrink-0">
                              {index + 1}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-extrabold text-slate-800 text-xs">{dateStr}</span>
                                <span className="text-[10px] font-black bg-[#F1FAEA] text-[#46A302] px-1.5 py-0.5 rounded-md border border-[#BCE884] flex-shrink-0">
                                  {c.duration} {c.type === 'exam_solve' ? 'bài' : 'buổi'}
                                </span>
                              </div>
                              <p className="text-[11px] font-semibold text-slate-500 truncate mt-0.5">
                                {c.topic || 'Buổi học theo lộ trình'}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 4. Polite Duolingo Thank-You Note & Teacher Signature */}
                  <div className="bg-[#FFFDF4] rounded-2xl border-2 border-[#FFE484] border-b-4 p-3.5">
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-[#FFC800] border-b-2 border-[#E5B400] text-white flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Heart className="w-4 h-4 fill-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-black text-[#8A6500] leading-snug">
                          Lời cảm ơn từ lớp học • Thank You Note
                        </p>
                        <p className="text-[11.5px] font-bold text-slate-600 leading-relaxed mt-0.5">
                          Cảm ơn {pronoun} <span className="font-black text-slate-800">{receiptData.student.name}</span>{' '}
                          đã hoàn thành học phí đúng hạn và luôn nỗ lực trong từng buổi học. Chúc {pronoun} luôn giữ
                          vững tinh thần học tập thật vui và hiệu quả nhé!
                        </p>
                      </div>
                    </div>

                    {/* Bottom Signature & Verification Row */}
                    <div className="mt-3 pt-2.5 border-t-2 border-dashed border-[#FFE484] flex items-end justify-between gap-3">
                      <div>
                        <div className="inline-flex items-center gap-1 text-[10px] font-black text-[#46A302] uppercase tracking-wider">
                          <Sparkles className="w-3 h-3" />
                          <span>Xác nhận bởi TutorFlow</span>
                        </div>
                        <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                          {paymentDate.toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}{' '}
                          • {paymentDate.toLocaleDateString('vi-VN')}
                        </p>
                      </div>

                      <div className="text-right">
                        <div
                          className="text-lg font-bold text-[#1899D6] leading-none pr-1 select-none"
                          style={{ fontFamily: "'Dancing Script', cursive" }}
                        >
                          Tuan Kiet
                        </div>
                        <p className="text-[10px] font-black text-slate-700 uppercase tracking-wider mt-0.5">
                          Vo Nguyen Tuan Kiet
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Tactile Duolingo Action Footer */}
            <div className="bg-white border-t-2 border-slate-200 p-3 sm:px-5 sm:py-3.5 flex flex-wrap sm:flex-nowrap items-center gap-2 justify-between rounded-b-[30px] print:hidden">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={handlePrint}
                  disabled={isExporting}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white border-2 border-slate-200 border-b-4 text-slate-700 font-extrabold text-xs hover:bg-slate-50 active:border-b-2 active:translate-y-[2px] transition-all disabled:opacity-50"
                >
                  <Printer className="w-4 h-4 text-slate-500" />
                  <span>In PDF</span>
                </button>

                <button
                  onClick={handleCopyImage}
                  disabled={isExporting}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white border-2 border-slate-200 border-b-4 text-slate-700 font-extrabold text-xs hover:bg-slate-50 active:border-b-2 active:translate-y-[2px] transition-all disabled:opacity-50"
                >
                  {isCopied ? (
                    <Check className="w-4 h-4 text-[#58CC02]" />
                  ) : (
                    <Copy className="w-4 h-4 text-[#1CB0F6]" />
                  )}
                  <span>{isCopied ? 'Đã copy' : 'Copy ảnh'}</span>
                </button>

                <button
                  onClick={handleShare}
                  disabled={isExporting}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white border-2 border-slate-200 border-b-4 text-slate-700 font-extrabold text-xs hover:bg-slate-50 active:border-b-2 active:translate-y-[2px] transition-all disabled:opacity-50"
                >
                  <Share2 className="w-4 h-4 text-[#CE82FF]" />
                  <span>Chia sẻ</span>
                </button>
              </div>

              <button
                onClick={handleDownloadImage}
                disabled={isExporting}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#58CC02] hover:bg-[#61E002] border-2 border-[#46A302] border-b-4 text-white font-black text-xs sm:text-sm uppercase tracking-wide active:border-b-2 active:translate-y-[2px] transition-all shadow-sm disabled:opacity-60"
              >
                {isExporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4 stroke-[2.75]" />
                )}
                <span>Tải ảnh Bill</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
