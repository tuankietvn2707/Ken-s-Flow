import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Download,
  Share2,
  Printer,
  CalendarDays,
  CreditCard,
  CheckCircle2,
  BookOpen,
  Copy,
  Check,
  ShieldCheck,
  Loader2,
  ReceiptText,
  Clock,
} from 'lucide-react';
import { Student, ClassSession, formatVND, parseDateSafe } from '../types';
import { toPng } from 'html-to-image';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { toast } from 'sonner';
import { soundEffects } from '../utils/soundEffects';
import {
  calculateSessionFee,
  getSessionUnitFee,
  summarizeSessionUnitFees,
} from '../utils/financialCalculations';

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

/** Format session units cleanly without IEEE-754 floating-point noise (e.g. 2.0100000000000002 -> "2.01"). */
function formatSessionUnits(value: number): string {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  const rounded = Math.round(num * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

/** Normalize pronoun so English placeholder "you" never appears inside Vietnamese prose. */
function resolveVietnamesePronoun(rawPronoun: string, role?: string): string {
  const cleaned = String(rawPronoun || '').trim();
  if (!cleaned || cleaned.toLowerCase() === 'you') {
    return role === 'client' ? 'Quý đối tác' : 'bạn';
  }
  return cleaned;
}

export default function ReceiptModal({ isOpen, onClose, receiptData, getPronoun }: Props) {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const { transactionId, paymentDate } = useMemo(() => {
    const now = new Date();
    const idSuffix = now.getTime().toString().slice(-6);
    return {
      transactionId: `TF-${idSuffix}`,
      paymentDate: now,
    };
  }, [isOpen, receiptData?.student.id, receiptData?.totalOwed]);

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
        skipFonts: false,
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
        skipFonts: true,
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
      logging: false,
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
      link.download = `BienLai_HocPhi_${receiptData.student.name.replace(/\s+/g, '_')}_${Date.now()}.png`;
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
            [blob.type]: blob,
          }),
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
        format: [receiptRef.current.offsetWidth, receiptRef.current.offsetHeight],
      });
      pdf.addImage(
        dataUrl,
        'PNG',
        0,
        0,
        receiptRef.current.offsetWidth,
        receiptRef.current.offsetHeight
      );
      pdf.save(`BienLai_HocPhi_${receiptData.student.name.replace(/\s+/g, '_')}_${Date.now()}.pdf`);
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
        type: blob.type,
      });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Biên lai học phí - ${receiptData.student.name}`,
          text: `Xác nhận hoàn thành học phí cho ${receiptData.student.name} (${formatVND(receiptData.totalOwed)})`,
          files: [file],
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

  const isClient = receiptData.student.role === 'client';
  const sortedClasses = [...receiptData.unpaidClasses].sort((a, b) => {
    return parseDateSafe(a.date).getTime() - parseDateSafe(b.date).getTime();
  });
  const unitFeeSummary = summarizeSessionUnitFees(sortedClasses, receiptData.student);

  const formattedSessions = formatSessionUnits(receiptData.totalUnpaidSessions);
  const feeCycle = receiptData.student.feeCycle || 8;
  const pronoun = resolveVietnamesePronoun(
    getPronoun(receiptData.student.birthYear, receiptData.student.gender),
    receiptData.student.role
  );
  const isMale = receiptData.student.gender === 'Nam';
  const studentInitials = receiptData.student.name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  const formattedDate = paymentDate.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const formattedTime = paymentDate.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });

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
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-md print:hidden"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="relative w-full max-w-[620px] bg-slate-100/95 rounded-[28px] shadow-[0_32px_90px_-16px_rgba(15,23,42,0.45)] border border-white/60 max-h-[92vh] flex flex-col print:shadow-none print:max-h-none print:h-auto print:border-none print:bg-white"
            style={{ fontFamily: "'Plus Jakarta Sans', 'Nunito', 'Inter', sans-serif" }}
          >
            {/* Floating Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="absolute -top-3 -right-3 z-30 w-9 h-9 bg-white rounded-full flex items-center justify-center border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-all shadow-md cursor-pointer print:hidden"
              title="Đóng (Esc)"
              aria-label="Đóng biên lai"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>

            {/* Scrollable Receipt Body */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-5 custom-scrollbar print:overflow-visible print:p-0">
              {/* === EXECUTIVE FINTECH RECEIPT DOCUMENT === */}
              <div
                ref={receiptRef}
                className="bg-white rounded-[22px] border border-slate-200/90 shadow-[0_10px_35px_-10px_rgba(15,23,42,0.12)] overflow-hidden relative print:shadow-none print:border-slate-200"
                style={{
                  fontFamily: "'Plus Jakarta Sans', 'Nunito', 'Inter', sans-serif",
                  letterSpacing: 'normal',
                }}
              >
                {/* 1. Executive Deep-Slate Header */}
                <div className="bg-gradient-to-br from-slate-900 via-[#131F38] to-[#0F172A] px-6 py-5 text-white relative overflow-hidden">
                  {/* Subtle geometric grid & accent glow */}
                  <div
                    aria-hidden="true"
                    className="absolute -right-12 -top-12 w-52 h-52 rounded-full bg-emerald-500/15 blur-2xl pointer-events-none"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute -left-10 -bottom-16 w-44 h-44 rounded-full bg-sky-500/15 blur-2xl pointer-events-none"
                  />

                  <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {/* Refined TutorFlow Brand Monogram (100% inline SVG, CORS-safe) */}
                      <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/15 backdrop-blur-sm flex items-center justify-center shrink-0 shadow-inner">
                        <svg viewBox="0 0 36 36" className="w-6 h-6" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <rect x="4" y="6" width="28" height="24" rx="7" fill="url(#tfMonogramGrad)" />
                          <path
                            d="M11 13.5H25M18 13.5V23.5"
                            stroke="#FFFFFF"
                            strokeWidth="2.75"
                            strokeLinecap="round"
                          />
                          <circle cx="24.5" cy="22" r="2.2" fill="#34D399" />
                          <defs>
                            <linearGradient id="tfMonogramGrad" x1="4" y1="6" x2="32" y2="30" gradientUnits="userSpaceOnUse">
                              <stop stopColor="#0EA5E9" />
                              <stop offset="1" stopColor="#2563EB" />
                            </linearGradient>
                          </defs>
                        </svg>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-300">
                            TutorFlow Academy
                          </span>
                          <span className="w-1 h-1 rounded-full bg-slate-500" />
                          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                            Official Receipt
                          </span>
                        </div>
                        <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-white mt-0.5 leading-snug">
                          BIÊN LAI XÁC NHẬN HỌC PHÍ
                        </h2>
                      </div>
                    </div>

                    {/* Status & Reference */}
                    <div className="flex flex-col items-end shrink-0">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold tracking-wide uppercase">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 stroke-[2.5]" />
                        <span>Đã thanh toán</span>
                      </div>
                      <div className="text-[11px] font-mono font-semibold text-slate-300 mt-1.5 tracking-wide">
                        REF: #{transactionId}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Body Content */}
                <div className="p-5 sm:p-6 space-y-5 bg-white">
                  {/* Student / Client Identity & Settled Amount */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/60 overflow-hidden">
                    {/* Student Row — Full width, zero truncation */}
                    <div className="p-4 sm:p-4.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white border-b border-slate-200/80">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 font-extrabold text-sm tracking-tight ${
                            isMale
                              ? 'bg-sky-50 border-sky-200 text-sky-700'
                              : 'bg-indigo-50 border-indigo-200 text-indigo-700'
                          }`}
                        >
                          {studentInitials || 'TF'}
                        </div>

                        <div className="min-w-0">
                          <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                            {isClient ? 'Khách hàng / Đối tác' : 'Học viên / Student'}
                          </div>
                          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug break-words">
                            {receiptData.student.name}
                          </h3>
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-700 bg-sky-50 border border-sky-100 px-2.5 py-0.5 rounded-md mt-1">
                            <BookOpen className="w-3 h-3 shrink-0 text-sky-600" />
                            <span>
                              {isClient
                                ? 'Dịch vụ Giải đề & Học thuật'
                                : 'Lớp Tiếng Anh Giao Tiếp & Phản Xạ'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Clean Completion Pill */}
                      <div className="self-start sm:self-center shrink-0">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-xs font-bold tabular-nums">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Hoàn thành {formattedSessions} {isClient ? 'bài' : 'buổi'}
                        </span>
                      </div>
                    </div>

                    {/* Total Amount Settled Bar */}
                    <div className="px-4 py-4 sm:px-5 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-emerald-50/90 via-teal-50/50 to-white">
                      <div>
                        <div className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-emerald-800">
                          Tổng số tiền đã thanh toán
                        </div>
                        <div className="text-xs font-medium text-slate-500 mt-0.5">
                          Total Tuition Settled · Đã đối soát đủ
                        </div>
                      </div>

                      <div className="text-right ml-auto">
                        <div className="text-2xl sm:text-[28px] font-black text-emerald-700 tracking-tight leading-none tabular-nums">
                          {formatVND(receiptData.totalOwed)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 3. Structured 2x2 / 4-Column Payment Metadata (Zero clipping) */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="rounded-xl border border-slate-200/90 bg-white px-3 py-2.5">
                      <div className="flex items-center gap-1.5 text-slate-400 mb-1">
                        <CalendarDays className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          {isClient ? 'Số lượng' : 'Số buổi'}
                        </span>
                      </div>
                      <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                        {formattedSessions}{' '}
                        <span className="text-xs font-semibold text-slate-400">
                          / {feeCycle} {isClient ? 'bài' : 'buổi'}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200/90 bg-white px-3 py-2.5">
                      <div className="flex items-center gap-1.5 text-slate-400 mb-1">
                        <ReceiptText className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          Đơn giá
                        </span>
                      </div>
                      <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                        {isClient && receiptData.student.fee <= 0
                          ? 'Theo từng bài'
                          : unitFeeSummary.isMixed
                            ? `${formatVND(unitFeeSummary.minFee)} – ${formatVND(unitFeeSummary.maxFee)}`
                            : formatVND(unitFeeSummary.singleFee)}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200/90 bg-white px-3 py-2.5">
                      <div className="flex items-center gap-1.5 text-slate-400 mb-1">
                        <CreditCard className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          Hình thức
                        </span>
                      </div>
                      <div className="text-xs sm:text-[13px] font-extrabold text-slate-900 leading-snug">
                        Chuyển khoản / Tiền mặt
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200/90 bg-white px-3 py-2.5">
                      <div className="flex items-center gap-1.5 text-slate-400 mb-1">
                        <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          Ngày thu
                        </span>
                      </div>
                      <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                        {formattedDate}
                      </div>
                    </div>
                  </div>

                  {/* 4. Invoice-Style Session Breakdown Table */}
                  <div className="rounded-2xl border border-slate-200/90 overflow-hidden bg-white">
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between gap-2">
                      <h4 className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider">
                        {isClient
                          ? 'Chi tiết dịch vụ đã thanh toán'
                          : 'Chi tiết các buổi học đã thu'}{' '}
                        ({sortedClasses.length})
                      </h4>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-full">
                        <Check className="w-3 h-3 stroke-[2.75]" />
                        Đã đối soát
                      </span>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {sortedClasses.map((c, index) => {
                        const parsed = parseDateSafe(c.date);
                        const dateStr = !isNaN(parsed.getTime())
                          ? parsed.toLocaleDateString('vi-VN', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                            })
                          : c.date;

                        const durationUnits =
                          c.duration !== undefined ? Number(c.duration) : 1;
                        const safeUnits = Number.isFinite(durationUnits) ? durationUnits : 1;
                        const sessionUnitFee = getSessionUnitFee(c, receiptData.student);
                        const lineAmount = Math.round(
                          calculateSessionFee(c, receiptData.student)
                        );

                        return (
                          <div
                            key={c.id}
                            className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="w-6 h-6 rounded-md bg-slate-100 border border-slate-200/80 text-slate-600 font-bold text-xs flex items-center justify-center shrink-0 tabular-nums">
                                {index + 1}
                              </span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs font-extrabold text-slate-900 tabular-nums">
                                    {dateStr}
                                  </span>
                                  {c.time && (
                                    <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                                      • {c.time}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs font-medium text-slate-500 truncate mt-0.5">
                                  {c.topic || 'Buổi học theo lộ trình'}
                                </p>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <div className="text-xs font-extrabold text-slate-800 tabular-nums">
                                {formatVND(lineAmount)}
                              </div>
                              <div className="text-[10px] font-bold text-slate-400 tabular-nums mt-0.5">
                                {unitFeeSummary.isMixed && c.type !== 'exam_solve' && !isClient
                                  ? `${formatSessionUnits(safeUnits)} buổi × ${formatVND(sessionUnitFee)}`
                                  : `${formatSessionUnits(safeUnits)} ${c.type === 'exam_solve' ? 'bài' : 'buổi'}`}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Perforated Receipt Divider */}
                  <div className="relative flex items-center py-1">
                    <div className="w-5 h-5 rounded-full bg-slate-100 border-r border-slate-200 -ml-8 shrink-0" />
                    <div className="flex-1 border-t border-dashed border-slate-200" />
                    <div className="w-5 h-5 rounded-full bg-slate-100 border-l border-slate-200 -mr-8 shrink-0" />
                  </div>

                  {/* 5. Closing Note & Verified Signature */}
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-3.5">
                    <p className="text-xs font-medium text-slate-600 leading-relaxed">
                      Trân trọng cảm ơn {pronoun}{' '}
                      <span className="font-bold text-slate-900">{receiptData.student.name}</span> đã
                      hoàn thành học phí đúng hạn và đồng hành cùng lớp học. Chúc {pronoun} luôn giữ
                      vững phong độ và đạt kết quả học tập thật tốt!
                    </p>

                    <div className="pt-3 border-t border-slate-200/80 flex items-end justify-between gap-4">
                      <div>
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-700 uppercase tracking-wider">
                          <ShieldCheck className="w-4 h-4 text-emerald-600" />
                          <span>Xác thực điện tử · TutorFlow</span>
                        </div>
                        <p className="text-[11px] font-medium text-slate-400 mt-1 tabular-nums">
                          Ghi nhận lúc {formattedTime} · {formattedDate}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        {/* Clean calligraphic inline SVG signature */}
                        <div className="flex justify-end mb-0.5">
                          <span
                            className="text-lg italic font-semibold text-slate-800 tracking-tight select-none"
                            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
                          >
                            Tuan Kiet
                          </span>
                        </div>
                        <div className="w-28 h-[1px] bg-slate-300 ml-auto mb-1" />
                        <p className="text-[10px] font-extrabold text-slate-700 uppercase tracking-[0.08em]">
                          Võ Nguyễn Tuấn Kiệt
                        </p>
                        <p className="text-[10px] font-semibold text-slate-400">
                          Giáo viên phụ trách
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Clean SaaS Action Footer */}
            <div className="bg-white border-t border-slate-200 px-4 py-3 sm:px-5 sm:py-3.5 flex flex-wrap sm:flex-nowrap items-center gap-2 justify-between rounded-b-[28px] print:hidden">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handlePrint}
                  disabled={isExporting}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-500" />
                  <span>In PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyImage}
                  disabled={isExporting}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  {isCopied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-sky-600" />
                  )}
                  <span>{isCopied ? 'Đã copy' : 'Copy ảnh'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  disabled={isExporting}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  <Share2 className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Chia sẻ</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleDownloadImage}
                disabled={isExporting}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm tracking-wide transition-all shadow-sm cursor-pointer disabled:opacity-60"
              >
                {isExporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4 stroke-[2.25]" />
                )}
                <span>Tải ảnh biên lai</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
