import React, { useRef, useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Download, 
  Share2, 
  Printer, 
  Landmark, 
  Copy, 
  Check, 
  QrCode, 
  RefreshCw 
} from 'lucide-react';
import { Student, ClassSession, CustomBillData, formatVND } from '../types';
import { toPng } from 'html-to-image';
import html2canvas from 'html2canvas';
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
  bankName,
  qrTemplate = 'compact2', 
  transferNoteTemplate,
  getVietQrBankId 
}: Props) {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [copiedNote, setCopiedNote] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [isGeneratingPng, setIsGeneratingPng] = useState(false);
  const [isCopyingPng, setIsCopyingPng] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  // QR state handling to avoid displaying previous user's cached QR code
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isQrLoading, setIsQrLoading] = useState<boolean>(true);

  // Handle Escape key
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

  // Calculations for current payer & amounts
  const isCustom = !!customBillData;
  const payerName = useMemo(() => {
    if (customBillData) return customBillData.payerName;
    return receiptData?.student.name || 'Học viên';
  }, [customBillData, receiptData]);

  const amountDue = useMemo(() => {
    if (customBillData) return customBillData.amount;
    return receiptData?.totalOwed || 0;
  }, [customBillData, receiptData]);

  // Normalize text for VietQR memo (remove Vietnamese accents and invalid characters)
  const removeAccents = (str: string) => {
    return str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .replace(/[^a-zA-Z0-9 ]/g, '')
      .trim();
  };

  const transferNote = useMemo(() => {
    if (customBillData && customBillData.transferNote) {
      return customBillData.transferNote;
    }
    if (!receiptData) return 'HOC PHI';
    
    // If user configured a template like 'TTHocphi [Tên học sinh]'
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

  // Dedicated effect to fetch QR code freshly for the CURRENT student / amount
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    // CRITICAL: Immediately wipe any previous QR image so the next user's bill starts clean!
    setQrDataUrl(null);
    setIsQrLoading(true);

    if (!bankId || !accountNo) {
      setIsQrLoading(false);
      return;
    }

    const timestamp = Date.now();
    const vietQrBank = getVietQrBankId(bankId);
    const directUrl = `https://img.vietqr.io/image/${vietQrBank}-${accountNo}-${qrTemplate}.png?amount=${amountDue}&addInfo=${encodeURIComponent(transferNote)}&accountName=${encodeURIComponent(accountName)}&t=${timestamp}`;

    // 1. Thử qua Backend Proxy (/api/vietqr-data-url) để nhận Data URL PNG nhúng sẵn trực tiếp (không bị CORS)
    fetch(`/api/vietqr-data-url?url=${encodeURIComponent(directUrl)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`Proxy status ${res.status}`);
        const json = await res.json();
        if (json.dataUrl && isMounted) {
          setQrDataUrl(json.dataUrl);
          setIsQrLoading(false);
          return true;
        }
        throw new Error('No dataUrl returned from proxy');
      })
      .catch(async () => {
        // 2. Dự phòng: Fetch trực tiếp VietQR và convert qua FileReader
        try {
          const directRes = await fetch(directUrl);
          if (!directRes.ok) throw new Error(`VietQR returned HTTP ${directRes.status}`);
          const blob = await directRes.blob();
          const reader = new FileReader();
          reader.onloadend = () => {
            if (isMounted) {
              setQrDataUrl(reader.result as string);
              setIsQrLoading(false);
            }
          };
          reader.readAsDataURL(blob);
        } catch (directErr) {
          console.warn('[VietQR] Fetch trực tiếp bị chặn CORS, nạp qua Image tag:', directErr);
          if (isMounted) {
            setQrDataUrl(directUrl);
            setIsQrLoading(false);
          }
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, bankId, accountNo, qrTemplate, amountDue, transferNote, accountName, getVietQrBankId]);

  if (!isOpen || (!receiptData && !customBillData)) return null;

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

  // Chuyển DataURL sang Blob trực tiếp không dùng fetch() tránh lỗi bộ nhớ / WebKit
  const dataUrlToBlob = (dataUrl: string): Blob => {
    const parts = dataUrl.split(',');
    const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/png';
    const bstr = atob(parts[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
  };

  // Hàm xuất ảnh đa tầng (toPng -> html2canvas -> fallback) chống văng lỗi tuyệt đối
  const generateReceiptPng = async (element: HTMLElement): Promise<string> => {
    if (document.fonts) {
      try {
        await document.fonts.ready;
      } catch {}
    }

    // Tầng 1: Sử dụng html-to-image với skipFonts: true để tránh lỗi đọc cssRules / CORS font
    try {
      const dataUrl = await toPng(element, { 
        cacheBust: false, 
        pixelRatio: 2.5, 
        backgroundColor: '#ffffff',
        skipFonts: true,
        filter: (node) => {
          if (node instanceof HTMLElement && node.getAttribute('data-html2canvas-ignore') === 'true') {
            return false;
          }
          return true;
        }
      });
      if (dataUrl && dataUrl.length > 100) {
        return dataUrl;
      }
    } catch (err) {
      console.warn('[TransferBillModal] toPng tầng 1 thất bại, chuyển sang html2canvas...', err);
    }

    // Tầng 2: Dự phòng html2canvas độ nét cao (2.5x)
    try {
      const canvas = await html2canvas(element, {
        scale: 2.5,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        ignoreElements: (node) => node.getAttribute('data-html2canvas-ignore') === 'true',
        logging: false
      });
      const canvasDataUrl = canvas.toDataURL('image/png');
      if (canvasDataUrl && canvasDataUrl.length > 100) {
        return canvasDataUrl;
      }
    } catch (canvasErr) {
      console.warn('[TransferBillModal] html2canvas tầng 2 thất bại, chuyển sang toPng an toàn...', canvasErr);
    }

    // Tầng 3: toPng tỉ lệ pixelRatio 1.5 an toàn tối đa cho mobile / thiết bị yếu
    return await toPng(element, { 
      cacheBust: true, 
      pixelRatio: 1.5, 
      backgroundColor: '#ffffff',
      skipFonts: true,
      filter: (node) => {
        if (node instanceof HTMLElement && node.getAttribute('data-html2canvas-ignore') === 'true') {
          return false;
        }
        return true;
      }
    });
  };

  // 1. Primary Action: Download PNG Format
  const handleDownloadPng = async () => {
    if (receiptRef.current === null) return;
    setIsGeneratingPng(true);
    soundEffects.playClick();
    try {
      const dataUrl = await generateReceiptPng(receiptRef.current);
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

  // 2. Secondary Action: Copy PNG image to clipboard
  const handleCopyPngToClipboard = async () => {
    if (receiptRef.current === null) return;
    setIsCopyingPng(true);
    soundEffects.playClick();
    try {
      const dataUrl = await generateReceiptPng(receiptRef.current);
      const blob = dataUrlToBlob(dataUrl);

      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob })
        ]);
        soundEffects.playSuccess();
        toast.success('Đã sao chép ảnh phiếu vào bộ nhớ tạm! Bạn có thể dán (Ctrl+V) vào Zalo / Messenger.');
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

  // 3. Share Action (Web Share API with PNG file)
  const handleSharePng = async () => {
    if (receiptRef.current === null) return;
    setIsSharing(true);
    soundEffects.playClick();
    try {
      const dataUrl = await generateReceiptPng(receiptRef.current);
      const blob = dataUrlToBlob(dataUrl);
      const safeName = removeAccents(payerName).replace(/\s+/g, '_') || 'HocVien';
      const file = new File([blob], `PhieuChuyenKhoan_${safeName}.png`, { type: 'image/png' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Phiếu chuyển khoản - ${payerName}`,
          text: `Phiếu chuyển khoản: ${payerName} - ${formatVND(amountDue)} - Cú pháp: ${transferNote}`,
          files: [file]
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

  // 4. Direct Print Action
  const handlePrint = async () => {
    if (receiptRef.current === null) return;
    soundEffects.playClick();
    try {
      const dataUrl = await generateReceiptPng(receiptRef.current);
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

  return (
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
            transition={{ type: "spring", stiffness: 350, damping: 28 }}
            className="w-full max-w-[800px] flex flex-col my-auto relative"
          >
            {/* Top Close Button */}
            <div className="absolute -top-12 right-0 sm:-right-12 sm:top-0 z-[110] print:hidden">
              <button 
                onClick={onClose}
                className="p-2.5 bg-slate-900/80 hover:bg-slate-900 text-white rounded-full transition-all backdrop-blur-lg shadow-xl cursor-pointer hover:rotate-90 duration-200 border border-white/20"
                title="Đóng phiếu (Esc)"
              >
                <X className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>

            {/* HORIZONTAL RECEIPT CARD EXACTLY MATCHING USER'S MOCKUP (Target for PNG capture) */}
            <div className="overflow-x-auto w-full pb-1 scrollbar-thin">
              <div 
                ref={receiptRef}
                className="bg-white rounded-[32px] overflow-hidden border border-slate-200/90 shadow-[0_25px_60px_-15px_rgba(15,23,42,0.2)] text-slate-800 flex flex-row min-w-[740px] w-full"
              >
                {/* LEFT COLUMN: Bank Header, Amount Due & Attended Sessions Info */}
                <div className="flex-1 p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    {/* Header */}
                    <div className="flex items-center gap-3.5">
                      <div className="w-13 h-13 rounded-2xl bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-emerald-500 shrink-0 shadow-2xs">
                        <Landmark className="w-6 h-6 stroke-[2.2]" />
                      </div>
                      <div>
                        <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-none uppercase">
                          BANK TRANSFER
                        </h1>
                        <h2 className="text-2xl font-black text-slate-900 tracking-tight leading-tight uppercase">
                          RECEIPT
                        </h2>
                        <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-widest mt-1">
                          {isCustom 
                            ? (customBillData?.category || 'DỊCH VỤ') 
                            : (receiptData?.student.role === 'client' ? 'DỊCH VỤ' : 'HỌC PHÍ')
                          } • TUTORFLOW
                        </p>
                      </div>
                    </div>

                    {/* Amount Due Section */}
                    <div className="mt-6">
                      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                        SỐ TIỀN CẦN CHUYỂN / AMOUNT DUE
                      </p>
                      <div className="flex items-center gap-3 mt-1 flex-wrap">
                        <span className="text-4xl font-black text-emerald-500 font-mono tracking-tight">
                          {formatVND(amountDue)}
                        </span>
                        <span className="px-3.5 py-1 bg-emerald-50 border border-emerald-200/90 text-emerald-600 font-black text-xs uppercase rounded-full shadow-2xs">
                          {payerName}
                        </span>
                      </div>
                    </div>

                    {/* Memo & Sessions Information Card (Warm Amber Box) */}
                    <div className="mt-5 bg-amber-50/50 border border-amber-200/70 rounded-2xl p-4 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-black text-amber-600/90 uppercase tracking-wider font-mono">
                          NỘI DUNG CHUYỂN KHOẢN (MEMO)
                        </span>
                        <button
                          onClick={handleCopyNote}
                          className="text-amber-500 hover:text-amber-700 p-1 rounded-md transition-colors cursor-pointer"
                          title="Sao chép nội dung"
                          data-html2canvas-ignore="true"
                        >
                          {copiedNote ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 stroke-[2.2]" />}
                        </button>
                      </div>

                      <div className="text-xl font-bold font-mono text-slate-900 tracking-wide mt-1.5 select-all">
                        {transferNote}
                      </div>

                      {/* Dashed divider line inside memo box */}
                      <div className="border-t border-dashed border-amber-200/90 my-3.5" />

                      {/* Two columns: Attended Sessions & Unit Rate */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-[10px] font-black text-amber-600/80 uppercase tracking-wider font-mono">
                            {isCustom ? 'HẠNG MỤC' : 'ATTENDED SESSIONS'}
                          </p>
                          <p className="text-lg font-black text-slate-900 mt-0.5">
                            {isCustom ? (
                              customBillData?.category || 'Chi phí khác'
                            ) : (
                              `${receiptData?.totalUnpaidSessions || 0} buổi`
                            )}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-amber-600/80 uppercase tracking-wider font-mono">
                            {isCustom ? 'ĐƠN GIÁ' : 'UNIT RATE'}
                          </p>
                          <p className="text-lg font-black text-slate-900 font-mono mt-0.5">
                            {isCustom ? (
                              formatVND(amountDue)
                            ) : (
                              formatVND(receiptData?.student.fee || 0)
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* TICKET PERFORATED DIVIDER WITH CUTOUT NOTCHES */}
                <div className="w-0 border-l-2 border-dashed border-slate-200 relative my-6 flex items-center justify-center shrink-0">
                  <div className="absolute -top-10 -left-3.5 w-7 h-7 bg-slate-950/75 rounded-full"></div>
                  <div className="absolute -bottom-10 -left-3.5 w-7 h-7 bg-slate-950/75 rounded-full"></div>
                </div>

                {/* RIGHT COLUMN: VietQR Code Frame & Beneficiary Info */}
                <div className="w-[280px] shrink-0 p-6 sm:p-7 flex flex-col items-center justify-center bg-slate-50/40">
                  {/* QR Header */}
                  <div className="flex items-center justify-center gap-1.5 mb-3 text-slate-800">
                    <QrCode className="w-4 h-4 text-emerald-600 stroke-[2.5]" />
                    <span className="text-xs font-black uppercase tracking-wider">
                      QUÉT MÃ VIETQR
                    </span>
                  </div>

                  {/* QR Image Card Frame */}
                  <div className="bg-white rounded-3xl p-3 border border-slate-200/90 shadow-md w-[220px] aspect-square flex items-center justify-center relative overflow-hidden">
                    {isQrLoading ? (
                      <div className="flex flex-col items-center justify-center text-center p-3 space-y-2">
                        <RefreshCw className="w-7 h-7 text-emerald-500 animate-spin" />
                        <p className="text-xs font-bold text-slate-400 animate-pulse">Đang tạo mã...</p>
                      </div>
                    ) : qrDataUrl ? (
                      <img
                        key={qrDataUrl}
                        src={qrDataUrl}
                        alt={`VietQR - ${payerName}`}
                        className="w-full h-full object-contain rounded-2xl"
                      />
                    ) : (
                      <div className="text-slate-400 text-xs font-medium text-center p-3">
                        Chưa cấu hình VietQR
                      </div>
                    )}
                  </div>

                  {/* Beneficiary Info */}
                  <div className="mt-4 text-center w-full">
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                      TÀI KHOẢN THỤ HƯỞNG
                    </p>
                    <p className="text-base font-black text-slate-900 uppercase tracking-wide mt-1">
                      {accountName || 'CHỦ TÀI KHOẢN'}
                    </p>
                    {accountNo && (
                      <div className="mt-2.5 inline-flex items-center gap-1.5 px-4 py-1.5 bg-emerald-50 border border-emerald-200/80 rounded-full shadow-2xs">
                        <span className="font-mono font-black text-emerald-600 text-sm select-all">
                          {accountNo}
                        </span>
                        <button
                          onClick={handleCopyAccount}
                          className="text-emerald-600 hover:text-emerald-800 transition-colors cursor-pointer"
                          title="Sao chép STK"
                          data-html2canvas-ignore="true"
                        >
                          {copiedAccount ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* EXTERNAL ACTION TOOLBAR (for the user) */}
            <div className="mt-4 flex flex-col gap-2.5 print:hidden">
              {/* Primary Action Button: Save PNG */}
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

              {/* Secondary Actions */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={handleCopyPngToClipboard}
                  disabled={isCopyingPng}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl bg-white/90 hover:bg-white text-slate-700 font-bold text-xs border border-slate-200 shadow-xs transition-all cursor-pointer active:translate-y-0.5 disabled:opacity-50"
                  title="Sao chép ảnh PNG vào bộ nhớ tạm để dán vào Zalo/Messenger"
                >
                  {isCopyingPng ? <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span className="truncate">Sao chép ảnh</span>
                </button>

                <button
                  onClick={handleSharePng}
                  disabled={isSharing}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl bg-white/90 hover:bg-white text-slate-700 font-bold text-xs border border-slate-200 shadow-xs transition-all cursor-pointer active:translate-y-0.5 disabled:opacity-50"
                  title="Chia sẻ ảnh phiếu"
                >
                  {isSharing ? <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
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
    </AnimatePresence>
  );
}
