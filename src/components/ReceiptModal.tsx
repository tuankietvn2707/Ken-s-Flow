import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X, Download, Share2, Printer, Copy, Check, Loader2 } from 'lucide-react';
import { formatVND, parseDateSafe } from '../types';
import { ReceiptPaper } from './transfer-bill/ReceiptPaper';
import { receiptSummary, lessonMinutes, type ReceiptData } from './transfer-bill/receiptSummary';
import { exportReceipt } from './transfer-bill/exportReceipt';
import jsPDF from 'jspdf';
import { toast } from 'sonner';
import { soundEffects } from '../utils/soundEffects';
import { calculateSessionFee, getSessionUnitFee } from '../utils/financialCalculations';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  receiptData: ReceiptData | null;
}

export default function ReceiptModal({ isOpen, onClose, receiptData }: Props) {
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

  const handleDownloadImage = async () => {
    if (receiptRef.current === null || isExporting) return;
    setIsExporting(true);
    soundEffects.playClick();
    try {
      const dataUrl = await exportReceipt(receiptRef.current);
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
      const dataUrl = await exportReceipt(receiptRef.current);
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
      const dataUrl = await exportReceipt(receiptRef.current);
      const pdf = new jsPDF({
        orientation:
          receiptRef.current.offsetWidth > receiptRef.current.offsetHeight
            ? 'landscape'
            : 'portrait',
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
      const dataUrl = await exportReceipt(receiptRef.current);
      const parts = dataUrl.split(',');
      const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/png';
      const bstr = atob(parts[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      const blob = new Blob([u8arr], { type: mime });
      const file = new File(
        [blob],
        `BienLai_${receiptData.student.name.replace(/\s+/g, '_')}.png`,
        {
          type: blob.type,
        }
      );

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
  const name = receiptData.student.name;
  const firstName = name.trim().split(/\s+/).pop();
  const homework = isClient || sortedClasses.some((session) => session.type === 'exam_solve');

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
        <div data-paper-preview="" className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 print:p-0 print:block">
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
            className="relative w-full max-w-[920px] bg-slate-100/95 rounded-[28px] shadow-[0_32px_90px_-16px_rgba(15,23,42,0.45)] border border-white/60 max-h-[92vh] flex flex-col print:shadow-none print:max-h-none print:h-auto print:border-none print:bg-white"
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
            <div className="flex-auto overflow-y-auto custom-scrollbar print:overflow-visible print:p-0">
              <ReceiptPaper
                receiptRef={receiptRef}
                category={isClient ? 'Dịch vụ' : 'Học phí'}
                paid
                payer={{ label: isClient ? 'Khách hàng' : 'Học viên', value: name }}
                amount={receiptData.totalOwed}
                stats={receiptSummary(receiptData)}
              >
                <table className="details">
                  <thead>
                    <tr>
                      <th>{isClient ? 'Ngày' : 'Buổi học'}</th>
                      <th>Nội dung</th>
                      <th>{homework ? 'Số lượng' : 'Thời lượng'}</th>
                      <th>{homework ? 'Đơn giá' : 'Đơn giá / buổi'}</th>
                      <th>Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedClasses.map((session, index) => {
                      const date = parseDateSafe(session.date);
                      const day = isNaN(date.getTime())
                        ? session.date
                        : date.toLocaleDateString('vi-VN', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                          });
                      return (
                        <tr key={session.id}>
                          <td>
                            <i>{index + 1}</i>
                            {day}
                            {session.time && ' · ' + session.time}
                          </td>
                          <td>{session.topic || (isClient ? 'Dịch vụ' : 'Buổi học')}</td>
                          <td>
                            {isClient || session.type === 'exam_solve'
                              ? '1 bài'
                              : lessonMinutes(session) + ' phút'}
                          </td>
                          <td>{formatVND(getSessionUnitFee(session, receiptData.student))}</td>
                          <td>{formatVND(calculateSessionFee(session, receiptData.student))}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <footer>
                  <div>
                    <div className="thanks">
                      {isClient
                        ? 'Cảm ơn quý khách! Chúc năm mới an khang!'
                        : `Cảm ơn ${firstName}! Chúc bạn năm mới học tốt, nhiều niềm vui!`}
                    </div>
                    <div>
                      Ghi nhận lúc {formattedTime} · {formattedDate} · Mã {transactionId}
                    </div>
                  </div>
                  <div>
                    <small>Giáo viên phụ trách</small>
                    <b>Võ Nguyễn Tuấn Kiệt</b>
                  </div>
                </footer>
              </ReceiptPaper>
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
