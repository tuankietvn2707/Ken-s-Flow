import React, { useRef, useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X, Download, Share2, Printer, Copy, RefreshCw } from 'lucide-react';
import { Student, ClassSession, CustomBillData, formatVND } from '../types';
import { toast } from 'sonner';
import { soundEffects } from '../utils/soundEffects';
import {
  removeAccents,
  fetchCompleteVietQrDataUrl,
  dataUrlToBlob,
  renderReceiptCanvasPng,
} from './transfer-bill/vietQrReceiptCanvas';
import { TransferBillReceiptCard } from './transfer-bill/TransferBillReceiptCard';
import { summarizeSessionUnitFees } from '../utils/financialCalculations';

interface ReceiptData {
  student: Student;
  totalUnpaidSessions: number;
  potentialRevenue: number;
  totalOwed: number;
  unpaidClassIds: string[];
  unpaidClasses: ClassSession[];
}

interface Props {
  key?: React.Key;
  isOpen: boolean;
  onClose: () => void;
  receiptData?: ReceiptData | null;
  customBillData?: CustomBillData | null;
  getPronoun?: (birthYear: number | '', gender?: string) => string;
  bankId: string;
  accountNo: string;
  accountName: string;
  bankName?: string;
  qrTemplate?: 'qr_only' | 'compact' | 'compact2';
  transferNoteTemplate?: string;
  getVietQrBankId: (id: string) => string;
}

export default function TransferBillModal({
  isOpen,
  onClose,
  receiptData,
  customBillData,
  bankId,
  accountNo,
  accountName,
  qrTemplate = 'compact2',
  transferNoteTemplate,
  getVietQrBankId,
}: Props) {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [copiedNote, setCopiedNote] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [isGeneratingPng, setIsGeneratingPng] = useState(false);
  const [isCopyingPng, setIsCopyingPng] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isQrLoading, setIsQrLoading] = useState<boolean>(true);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  const isCustom = !!customBillData;
  const payerName = useMemo(() => {
    if (customBillData) return customBillData.payerName;
    return receiptData?.student.name || 'Học viên';
  }, [customBillData, receiptData]);

  const amountDue = useMemo(() => {
    if (customBillData) return customBillData.amount;
    return receiptData?.totalOwed || 0;
  }, [customBillData, receiptData]);

  const transferNote = useMemo(() => {
    if (customBillData && customBillData.transferNote) {
      return customBillData.transferNote;
    }
    if (!receiptData) return 'HOC PHI';

    if (transferNoteTemplate && transferNoteTemplate.includes('[Tên học sinh]')) {
      return transferNoteTemplate
        .replace(/\[Tên học sinh\]/g, payerName)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .replace(/[^a-zA-Z0-9 ]/g, '')
        .trim()
        .substring(0, 50);
    }

    const basePrefix = receiptData.student.role === 'client' ? 'THANH TOAN' : 'Hoc Phi';
    const cleanName = removeAccents(payerName);
    return `${basePrefix} ${cleanName}`.replace(/\s+/g, ' ').substring(0, 50);
  }, [customBillData, receiptData, transferNoteTemplate, payerName]);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setQrDataUrl(null);
    setIsQrLoading(true);

    if (!bankId || !accountNo) {
      setIsQrLoading(false);
      return;
    }

    fetchCompleteVietQrDataUrl({
      bankId,
      accountNo,
      accountName,
      qrTemplate,
      amountDue,
      transferNote,
      getVietQrBankId,
    })
      .then((url) => {
        if (isMounted) {
          setQrDataUrl(url);
          setIsQrLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setIsQrLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, bankId, accountNo, qrTemplate, amountDue, transferNote, accountName, getVietQrBankId]);

  if (!isOpen || (!receiptData && !customBillData)) return null;

  const categoryLabel = isCustom
    ? customBillData?.category || 'DỊCH VỤ'
    : receiptData?.student.role === 'client'
      ? 'DỊCH VỤ'
      : 'HỌC PHÍ';

  const col1Label = isCustom ? 'HẠNG MỤC' : 'ATTENDED SESSIONS';
  const col1Value = isCustom
    ? customBillData?.category || 'Chi phí khác'
    : `${receiptData?.totalUnpaidSessions || 0} buổi`;
  const unitFeeSummary = receiptData
    ? summarizeSessionUnitFees(receiptData.unpaidClasses, receiptData.student)
    : null;
  const col2Label = isCustom ? 'ĐƠN GIÁ' : 'UNIT RATE';
  const col2Value = isCustom
    ? formatVND(amountDue)
    : unitFeeSummary?.isMixed
      ? `${formatVND(unitFeeSummary.minFee)} - ${formatVND(unitFeeSummary.maxFee)}`
      : formatVND(unitFeeSummary?.singleFee ?? receiptData?.student.fee ?? 0);

  const handleCopyNote = () => {
    navigator.clipboard.writeText(transferNote);
    setCopiedNote(true);
    soundEffects.playClick();
    toast.success('Đã sao chép nội dung chuyển khoản!');
    setTimeout(() => setCopiedNote(false), 2000);
  };

  const handleCopyAccount = () => {
    if (!accountNo) return;
    navigator.clipboard.writeText(accountNo);
    setCopiedAccount(true);
    soundEffects.playClick();
    toast.success('Đã sao chép số tài khoản ngân hàng!');
    setTimeout(() => setCopiedAccount(false), 2000);
  };

  const generateReceiptPng = async (): Promise<string> => {
    let activeQrSrc = qrDataUrl;
    if (!activeQrSrc || !activeQrSrc.startsWith('data:')) {
      const fetched = await fetchCompleteVietQrDataUrl({
        bankId,
        accountNo,
        accountName,
        qrTemplate,
        amountDue,
        transferNote,
        getVietQrBankId,
      });
      if (fetched) {
        activeQrSrc = fetched;
        setQrDataUrl(fetched);
      }
    }

    return renderReceiptCanvasPng({
      qrSrc: activeQrSrc,
      isCustom,
      categoryLabel,
      amountDue,
      payerName,
      transferNote,
      col1Label,
      col1Value,
      col2Label,
      col2Value,
      accountName,
      accountNo,
    });
  };

  const handleDownloadPng = async () => {
    if (receiptRef.current === null) return;
    setIsGeneratingPng(true);
    soundEffects.playClick();
    try {
      const dataUrl = await generateReceiptPng();
      const safeName = removeAccents(payerName).replace(/\s+/g, '_') || 'HocVien';
      const link = document.createElement('a');
      link.download = `PhieuChuyenKhoan_${safeName}_${amountDue}d.png`;
      link.href = dataUrl;
      link.click();

      soundEffects.playSuccess();
      toast.success('Đã lưu ảnh phiếu chuyển khoản (.png) sắc nét!');
    } catch (err) {
      console.error('Error generating PNG bill:', err);
      toast.error('Không thể tạo file ảnh PNG, vui lòng thử lại.');
    } finally {
      setIsGeneratingPng(false);
    }
  };

  const handleCopyPngToClipboard = async () => {
    if (receiptRef.current === null) return;
    setIsCopyingPng(true);
    soundEffects.playClick();
    try {
      const dataUrl = await generateReceiptPng();
      const blob = dataUrlToBlob(dataUrl);

      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        soundEffects.playSuccess();
        toast.success(
          'Đã sao chép ảnh phiếu vào bộ nhớ tạm! Bạn có thể dán (Ctrl+V) vào Zalo / Messenger.'
        );
      } else {
        const safeName = removeAccents(payerName).replace(/\s+/g, '_') || 'HocVien';
        const link = document.createElement('a');
        link.download = `PhieuChuyenKhoan_${safeName}.png`;
        link.href = dataUrl;
        link.click();
        toast.success('Đã tải ảnh phiếu (.png) về thiết bị.');
      }
    } catch (err) {
      console.error('Error copying PNG to clipboard:', err);
      toast.error('Không thể sao chép ảnh PNG vào bộ nhớ tạm.');
    } finally {
      setIsCopyingPng(false);
    }
  };

  const handleSharePng = async () => {
    if (receiptRef.current === null) return;
    setIsSharing(true);
    soundEffects.playClick();
    try {
      const dataUrl = await generateReceiptPng();
      const blob = dataUrlToBlob(dataUrl);
      const safeName = removeAccents(payerName).replace(/\s+/g, '_') || 'HocVien';
      const file = new File([blob], `PhieuChuyenKhoan_${safeName}.png`, { type: 'image/png' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Phiếu chuyển khoản - ${payerName}`,
          text: `Phiếu chuyển khoản: ${payerName} - ${formatVND(amountDue)} - Cú pháp: ${transferNote}`,
          files: [file],
        });
        soundEffects.playSuccess();
      } else {
        const link = document.createElement('a');
        link.download = file.name;
        link.href = dataUrl;
        link.click();
        toast.success('Đã tải ảnh phiếu chuyển khoản (.png) về thiết bị!');
      }
    } catch (err) {
      console.error('Error sharing PNG bill:', err);
      toast.error('Không thể chia sẻ ảnh phiếu.');
    } finally {
      setIsSharing(false);
    }
  };

  const handlePrint = async () => {
    if (receiptRef.current === null) return;
    soundEffects.playClick();
    try {
      const dataUrl = await generateReceiptPng();
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>In Phiếu Chuyển Khoản - ${payerName}</title>
              <style>
                @page { size: landscape; margin: 10mm; }
                body { margin: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #fff; }
                img { max-width: 760px; width: 100%; height: auto; display: block; border-radius: 24px; }
              </style>
            </head>
            <body>
              <img src="${dataUrl}" onload="window.print();window.close();" />
            </body>
          </html>
        `);
        printWindow.document.close();
      }
    } catch (err) {
      console.error('Error printing receipt:', err);
      toast.error('Không thể mở lệnh in trực tiếp.');
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-md overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ type: 'spring', stiffness: 350, damping: 28 }}
            className="w-full max-w-[800px] flex flex-col my-auto relative"
          >
            <div className="absolute -top-12 right-0 sm:-right-12 sm:top-0 z-[110] print:hidden">
              <button
                onClick={onClose}
                className="p-2.5 bg-slate-900/80 hover:bg-slate-900 text-white rounded-full transition-all backdrop-blur-lg shadow-xl cursor-pointer hover:rotate-90 duration-200 border border-white/20"
                title="Đóng phiếu (Esc)"
              >
                <X className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>

            <TransferBillReceiptCard
              receiptRef={receiptRef}
              categoryLabel={categoryLabel}
              amountDue={amountDue}
              payerName={payerName}
              transferNote={transferNote}
              copiedNote={copiedNote}
              onCopyNote={handleCopyNote}
              col1Label={col1Label}
              col1Value={col1Value}
              col2Label={col2Label}
              col2Value={col2Value}
              isQrLoading={isQrLoading}
              qrDataUrl={qrDataUrl}
              accountName={accountName}
              accountNo={accountNo}
              copiedAccount={copiedAccount}
              onCopyAccount={handleCopyAccount}
            />

            <div className="mt-4 flex flex-col gap-2.5 print:hidden">
              <button
                onClick={handleDownloadPng}
                disabled={isGeneratingPng}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-sm border-2 border-emerald-600 border-b-[3px] active:border-b-2 active:translate-y-[1px] shadow-lg transition-all cursor-pointer disabled:opacity-60"
                title="Lưu phiếu chuyển khoản ngang định dạng PNG chất lượng cao"
              >
                {isGeneratingPng ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang tạo ảnh PNG...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 stroke-[2.5]" />
                    <span>Xuất File Ảnh PNG (Phiếu Ngang)</span>
                  </>
                )}
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={handleCopyPngToClipboard}
                  disabled={isCopyingPng}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl bg-white/90 hover:bg-white text-slate-700 font-bold text-xs border border-slate-200 shadow-xs transition-all cursor-pointer active:translate-y-0.5 disabled:opacity-50"
                  title="Sao chép ảnh PNG vào bộ nhớ tạm để dán vào Zalo/Messenger"
                >
                  {isCopyingPng ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span className="truncate">Sao chép ảnh</span>
                </button>

                <button
                  onClick={handleSharePng}
                  disabled={isSharing}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl bg-white/90 hover:bg-white text-slate-700 font-bold text-xs border border-slate-200 shadow-xs transition-all cursor-pointer active:translate-y-0.5 disabled:opacity-50"
                  title="Chia sẻ ảnh phiếu"
                >
                  {isSharing ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                  <span className="truncate">Chia sẻ</span>
                </button>

                <button
                  onClick={handlePrint}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl bg-white/90 hover:bg-white text-slate-700 font-bold text-xs border border-slate-200 shadow-xs transition-all cursor-pointer active:translate-y-0.5"
                  title="In trực tiếp ra máy in"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="truncate">In phiếu</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
