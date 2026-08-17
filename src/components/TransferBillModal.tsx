import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Download, Share2, Printer, Landmark, Copy, Check, QrCode, Tag, Calendar, FileText } from 'lucide-react';
import { Student, ClassSession, CustomBillData, formatVND } from '../types';
import { toPng } from 'html-to-image';
import jsPDF from 'jspdf';
import { toast } from 'sonner';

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
  receiptData?: ReceiptData | null;
  customBillData?: CustomBillData | null;
  getPronoun?: (birthYear: number | '', gender?: string) => string;
  bankId: string;
  accountNo: string;
  accountName: string;
  qrTemplate: 'qr_only' | 'compact' | 'compact2';
  getVietQrBankId: (id: string) => string;
}

export default function TransferBillModal({ 
  isOpen, 
  onClose, 
  receiptData, 
  customBillData,
  getPronoun, 
  bankId, 
  accountNo, 
  accountName, 
  qrTemplate, 
  getVietQrBankId 
}: Props) {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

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

  if (!isOpen || (!receiptData && !customBillData)) return null;

  const qrNonce = new Date().getTime();
  
  // Format transfer note and payer info based on whether it's custom or standard receipt
  const isCustom = !!customBillData;
  const payerName = customBillData ? customBillData.payerName : (receiptData?.student.name || 'Học viên');
  const amountDue = customBillData ? customBillData.amount : (receiptData?.totalOwed || 0);
  
  const getTransferNote = () => {
    if (customBillData) {
      return customBillData.transferNote;
    }
    if (!receiptData) return 'Hoc Phi';
    let base = receiptData.student.role === 'client' ? 'Thanh Toan' : 'Hoc Phi';
    let name = receiptData.student.name;
    
    // Remove Vietnamese accents
    name = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
    base = base.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
    
    return `${base} ${name}`.replace(/\s+/g, ' ').substring(0, 50);
  };
  
  const transferNote = getTransferNote();
  const qrUrl = `https://img.vietqr.io/image/${getVietQrBankId(bankId)}-${accountNo}-${qrTemplate}.png?amount=${amountDue}&addInfo=${encodeURIComponent(transferNote)}&accountName=${encodeURIComponent(accountName)}&t=${qrNonce}`;

  const handleCopyNote = () => {
    navigator.clipboard.writeText(transferNote);
    setCopied(true);
    toast.success('Đã sao chép nội dung chuyển khoản!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadImage = async () => {
    if (receiptRef.current === null) return;
    try {
      const dataUrl = await toPng(receiptRef.current, { cacheBust: true, pixelRatio: 3, backgroundColor: 'transparent' });
      const link = document.createElement('a');
      link.download = `PhieuChuyenKhoan_${payerName.replace(/\s+/g, '_')}_${new Date().getTime()}.png`;
      link.href = dataUrl;
      link.click();
      toast.success('Đã lưu ảnh phiếu chuyển khoản về thiết bị!');
    } catch (err) {
      console.error('Error creating transfer bill image:', err);
      toast.error('Không thể tạo ảnh, vui lòng thử lại.');
    }
  };

  const handleShare = async () => {
    if (receiptRef.current === null) return;
    try {
      const dataUrl = await toPng(receiptRef.current, { cacheBust: true, pixelRatio: 3, backgroundColor: 'transparent' });
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], `PhieuChuyenKhoan_${payerName.replace(/\s+/g, '_')}.png`, { type: 'image/png' });
      
      if (navigator.share) {
        await navigator.share({
          title: `Phiếu chuyển khoản - ${payerName}`,
          text: `Thông tin chuyển khoản cho ${payerName}: ${formatVND(amountDue)} - Nội dung: ${transferNote}`,
          files: [file]
        });
      } else {
        const link = document.createElement('a');
        link.download = file.name;
        link.href = dataUrl;
        link.click();
      }
    } catch (err) {
      console.error('Error sharing receipt:', err);
    }
  };

  const handlePrint = async () => {
    if (receiptRef.current === null) return;
    try {
      const dataUrl = await toPng(receiptRef.current, { cacheBust: true, pixelRatio: 3, backgroundColor: 'transparent' });
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'px',
        format: [receiptRef.current.offsetWidth, receiptRef.current.offsetHeight]
      });
      pdf.addImage(dataUrl, 'PNG', 0, 0, receiptRef.current.offsetWidth, receiptRef.current.offsetHeight);
      pdf.autoPrint();
      window.open(pdf.output('bloburl'), '_blank');
    } catch (err) {
      console.error('Error printing receipt:', err);
    }
  };

  const formattedDate = customBillData?.date || new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(new Date());

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="w-full max-w-4xl flex flex-col my-auto relative"
          >
            {/* Close Button placed outside */}
            <div className="fixed top-4 right-4 sm:top-6 sm:right-6 z-[100] print:hidden">
                <button 
                  onClick={onClose}
                  className="p-3 bg-slate-900/40 hover:bg-slate-900/70 text-white rounded-full transition-all backdrop-blur-md shadow-lg cursor-pointer"
                >
                  <X className="w-7 h-7" />
                </button>
            </div>

            <div 
              ref={receiptRef}
              className="bg-white rounded-[32px] overflow-hidden relative flex flex-col md:flex-row border-[3px] border-slate-200 shadow-xl"
            >
                {/* Left Side: Information */}
                <div className="flex-1 p-6 md:p-10 flex flex-col justify-center relative">
                    {/* Header */}
                    <div className="flex items-center gap-4 mb-8">
                        <div className="w-16 h-16 bg-emerald-100 rounded-[20px] flex items-center justify-center text-emerald-500 shrink-0 border-2 border-emerald-200/60">
                            <Landmark className="w-8 h-8" />
                        </div>
                        <div>
                            <h2 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight uppercase">
                              {customBillData?.billTitle || 'Bank Transfer Receipt'}
                            </h2>
                            <p className="text-sm font-bold text-slate-400 mt-1 uppercase tracking-wider">
                              {customBillData ? `${customBillData.category || 'Khoản thu theo yêu cầu'} • TutorFlow` : (receiptData?.student.role === 'client' ? 'Dịch vụ giải đề • TutorFlow' : 'Học phí • TutorFlow')}
                            </p>
                        </div>
                    </div>

                    {/* Amount */}
                    <div className="mb-8">
                        <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Số tiền cần chuyển / Amount Due</p>
                        <div className="flex items-center flex-wrap gap-4">
                            <span className="text-5xl sm:text-6xl font-black text-emerald-500 tracking-tighter drop-shadow-sm">
                                {formatVND(amountDue)}
                            </span>
                            <span className="text-sm font-black text-emerald-600 bg-emerald-50 border-2 border-emerald-200 px-4 py-2 rounded-2xl uppercase tracking-wider">
                                {payerName}
                            </span>
                        </div>
                    </div>

                    {/* Transfer Note & Details Box */}
                    <div className="bg-[#FFFDF9] rounded-[24px] p-6 border-2 border-amber-100 relative shadow-sm">
                        <div className="flex justify-between items-center gap-4 mb-5">
                           <div className="flex-1">
                              <span className="text-[10px] font-black uppercase tracking-widest text-amber-500/70 block mb-2">Nội dung chuyển khoản (Memo)</span>
                              <span className="text-xl sm:text-2xl font-black text-slate-800 tracking-wide font-mono break-all">{transferNote}</span>
                           </div>
                           <button
                             onClick={handleCopyNote}
                             className="p-3 text-amber-500 hover:bg-amber-100 rounded-[16px] transition-all print:hidden shrink-0 border-2 border-transparent hover:border-amber-200 cursor-pointer"
                             title="Copy Note"
                             data-html2canvas-ignore="true"
                           >
                             {copied ? <Check className="w-6 h-6 text-emerald-500" /> : <Copy className="w-6 h-6" />}
                           </button>
                        </div>

                        <div className="w-full border-t-2 border-dashed border-amber-200/80 mb-5"></div>

                        {/* Details Breakdown */}
                        {isCustom ? (
                          <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <span className="text-[10px] font-black uppercase tracking-widest text-amber-500/70 block mb-1 flex items-center gap-1">
                                  <Tag className="w-3 h-3 text-amber-500" />
                                  Hạng mục / Loại phí
                                </span>
                                <span className="text-base sm:text-lg font-black text-slate-800 line-clamp-1">
                                  {customBillData.category || 'Phụ phí / Khác'}
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] font-black uppercase tracking-widest text-amber-500/70 block mb-1 flex items-center gap-1">
                                  <Calendar className="w-3 h-3 text-amber-500" />
                                  Ngày lập phiếu
                                </span>
                                <span className="text-base sm:text-lg font-black text-slate-800">
                                  {formattedDate}
                                </span>
                              </div>
                            </div>
                            
                            {customBillData.description && (
                              <div className="pt-2 border-t border-amber-100/80">
                                <span className="text-[10px] font-black uppercase tracking-widest text-amber-500/70 block mb-1 flex items-center gap-1">
                                  <FileText className="w-3 h-3 text-amber-500" />
                                  Chi tiết / Ghi chú
                                </span>
                                <p className="text-xs font-bold text-slate-700 leading-relaxed bg-amber-50/50 p-2.5 rounded-xl border border-amber-200/50">
                                  {customBillData.description}
                                </p>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <span className="text-[10px] font-black uppercase tracking-widest text-amber-500/70 block mb-2">
                                {receiptData?.student.role === 'client' ? 'Unpaid Items' : 'Attended Sessions'}
                              </span>
                              <span className="text-xl font-black text-slate-800">
                                {receiptData?.totalUnpaidSessions} <span className="text-base text-slate-400 font-bold">/ {receiptData?.student.feeCycle}</span>
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] font-black uppercase tracking-widest text-amber-500/70 block mb-2">Unit Rate</span>
                              <span className="text-xl font-black text-slate-800">{formatVND(receiptData?.student.fee || 0)}</span>
                            </div>
                          </div>
                        )}
                    </div>
                </div>

                {/* Dotted Divider representing paper tear */}
                <div className="hidden md:flex flex-col justify-between items-center w-0 border-l-[3px] border-dashed border-slate-200 my-8 relative">
                    <div className="absolute -top-11 w-8 h-8 bg-slate-900/60 rounded-full"></div>
                    <div className="absolute -bottom-11 w-8 h-8 bg-slate-900/60 rounded-full"></div>
                </div>
                <div className="md:hidden flex justify-between items-center w-full border-t-[3px] border-dashed border-slate-200 mx-8 max-w-[calc(100%-4rem)] relative">
                    <div className="absolute -left-12 w-8 h-8 bg-slate-900/60 rounded-full"></div>
                    <div className="absolute -right-12 w-8 h-8 bg-slate-900/60 rounded-full"></div>
                </div>

                {/* Right Side: QR Code */}
                <div className="w-full md:w-[360px] shrink-0 p-6 md:p-10 flex flex-col items-center justify-center bg-slate-50/50">
                    <div className="flex items-center gap-2 mb-6">
                        <QrCode className="w-5 h-5 text-emerald-500" />
                        <span className="text-sm font-black uppercase tracking-widest text-slate-700">Quét Mã VietQR</span>
                    </div>

                    <div className="bg-white rounded-[24px] p-4 border-[3px] border-slate-200 shadow-sm mb-8 w-full aspect-square flex items-center justify-center relative overflow-hidden">
                        {bankId && accountNo ? (
                          <img
                            src={qrUrl}
                            alt="VietQR Transfer"
                            className="w-full h-full object-contain rounded-xl mix-blend-multiply"
                            crossOrigin="anonymous"
                          />
                        ) : (
                          <div className="text-slate-400 text-sm font-bold text-center flex flex-col items-center justify-center w-full h-full border-2 border-dashed border-slate-200 rounded-xl p-4">
                            Chưa cấu hình tài khoản nhận tiền ở mục VietQR
                          </div>
                        )}
                    </div>

                    {accountNo && (
                        <div className="text-center w-full">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Tài khoản thụ hưởng</p>
                            <p className="text-xl font-black text-slate-800 mb-3">{accountName || 'TEACHER'}</p>
                            <p className="text-base font-black text-emerald-600 font-mono bg-emerald-50 py-2 px-5 rounded-2xl inline-block border-[3px] border-emerald-100">
                                {accountNo}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Action Footer (Duolingo Style Buttons) */}
            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center md:justify-end print:hidden">
              <button
                onClick={handlePrint}
                className="flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white text-slate-600 font-black hover:bg-slate-50 transition-all text-sm border-2 border-slate-200 border-b-[4px] active:border-b-2 active:translate-y-[2px] cursor-pointer"
              >
                <Printer className="w-5 h-5" />
                <span className="uppercase tracking-wide">In Phiếu (PDF)</span>
              </button>
              
              <button
                onClick={handleShare}
                className="flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white text-slate-600 font-black hover:bg-slate-50 transition-all text-sm border-2 border-slate-200 border-b-[4px] active:border-b-2 active:translate-y-[2px] cursor-pointer"
              >
                <Share2 className="w-5 h-5" />
                <span className="uppercase tracking-wide">Chia Sẻ</span>
              </button>

              <button
                onClick={handleDownloadImage}
                className="flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-emerald-500 text-white font-black hover:bg-emerald-400 transition-all text-sm border-2 border-emerald-600 border-b-[4px] active:border-b-2 active:translate-y-[2px] cursor-pointer"
              >
                <Download className="w-5 h-5" />
                <span className="uppercase tracking-wide">Lưu Ảnh Bill</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
