import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  ShieldCheck, Copy, Eye, EyeOff, Maximize2, Download, 
  AlertTriangle, Clock, CheckCircle2, RefreshCw, Lock, Sparkles,
  Receipt, CreditCard, UserCheck, Building2, FileText, Check
} from 'lucide-react';
import { PaymentSettings, Student } from '../../types';
import { toast } from 'sonner';

interface PaymentTabProps {
  paymentSettings: PaymentSettings | null;
  student: Student | null;
  showFee: boolean;
  setShowFee: (show: boolean) => void;
  unpaidTotal: number;
  getVietQrBankId: (bankId: string) => string;
  getTransferNote: (suffix?: string) => string;
  setZoomedQr: (zoom: boolean) => void;
  downloadQrCode: () => void;
  pendingNotification: any;
  handleConfirmPayment: () => void;
  submittingPayment: boolean;
  qrNonce: number;
  isExpired: boolean;
  isRefreshing: boolean;
  secondsRemaining: number;
  handleRefreshQr: (isAuto: boolean) => void;
  isNationalDayTheme?: boolean;
}

const QR_SESSION_SECONDS = 300; // 5 minutes security expiration cycle

export const PaymentTab: React.FC<PaymentTabProps> = ({
  paymentSettings,
  student,
  showFee,
  setShowFee,
  unpaidTotal,
  getVietQrBankId,
  getTransferNote,
  setZoomedQr,
  downloadQrCode,
  pendingNotification,
  handleConfirmPayment,
  submittingPayment,
  qrNonce,
  isExpired,
  isRefreshing,
  secondsRemaining,
  handleRefreshQr,
  isNationalDayTheme = false,
}) => {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = (text: string, label: string, fieldKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldKey);
    toast.success(`Đã sao chép ${label}!`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const formatTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const progressPercent = (secondsRemaining / QR_SESSION_SECONDS) * 100;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 text-left max-w-4xl mx-auto"
    >
      {/* Header Banner */}
      <div className={
        isNationalDayTheme
          ? "bg-gradient-to-r from-red-950 via-red-900 to-amber-950 rounded-[28px] p-6 text-white shadow-xl border-2 border-[#ffc107]/70 border-b-[6px] border-b-[#ffc107]/90 relative overflow-hidden"
          : "bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 rounded-[28px] p-6 text-white shadow-xl border-2 border-indigo-700 border-b-[6px] border-b-indigo-950 relative overflow-hidden"
      }>
        <div className="absolute -right-6 -bottom-6 w-36 h-36 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5 flex-1 min-w-0">
            <div className={`w-12 h-12 rounded-2xl backdrop-blur-md border-2 flex items-center justify-center shrink-0 shadow-inner ${
              isNationalDayTheme ? 'bg-[#ffff00]/20 text-[#ffff00] border-[#ffc107]/60' : 'bg-white/10 text-sky-300 border-white/20'
            }`}>
              <Receipt className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <h3 className={`font-black text-xl sm:text-2xl tracking-wide truncate w-full whitespace-normal sm:whitespace-nowrap leading-tight pb-0.5 ${
                isNationalDayTheme ? 'text-[#ffff00]' : 'text-white'
              }`}>PHIẾU THANH TOÁN HỌC PHÍ</h3>
              <p className={`text-xs sm:text-sm font-medium mt-1 truncate ${isNationalDayTheme ? 'text-amber-200/90' : 'text-sky-100/90'}`}>
                Mã hóa tự động 100% - An toàn, chính xác và tiện lợi
              </p>
            </div>
          </div>

          <div className={`flex items-center gap-2 backdrop-blur-md px-3.5 py-2 rounded-2xl border-2 shrink-0 self-start sm:self-auto shadow-sm ${
            isNationalDayTheme ? 'bg-red-900/80 text-[#ffff00] border-[#ffc107]/60' : 'bg-white/10 text-white border-white/20'
          }`}>
            <ShieldCheck className={`w-5 h-5 shrink-0 ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-emerald-400'}`} />
            <span className="text-xs font-black">Xác thực mã QR mã hóa</span>
          </div>
        </div>
      </div>

      {paymentSettings && paymentSettings.bankId && paymentSettings.accountNo && paymentSettings.accountName && paymentSettings.enabled !== false ? (
        <div className={
          isNationalDayTheme
            ? "bg-gradient-to-br from-red-950/95 via-red-900/95 to-amber-950/95 rounded-[32px] border-2 border-[#ffc107]/70 border-b-[8px] border-b-[#ffc107]/90 shadow-2xl p-6 sm:p-8 space-y-6 relative overflow-hidden text-white"
            : "bg-white rounded-[32px] border-2 border-slate-200 border-b-[8px] border-b-slate-300/80 shadow-xl p-6 sm:p-8 space-y-6 relative overflow-hidden text-slate-800"
        }>
          
          {/* Main 2-column receipt layout */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-start">
            
            {/* Left Column: Detailed Receipt Card */}
            <div className="md:col-span-7 space-y-5">
              
              {/* Receipt Top Ticket Notch Decoration */}
              <div className={
                isNationalDayTheme
                  ? "bg-red-900/50 p-5 sm:p-6 rounded-[24px] border-2 border-amber-500/40 border-b-4 border-b-amber-600/60 shadow-md space-y-4 relative"
                  : "bg-slate-50/80 p-5 sm:p-6 rounded-[24px] border-2 border-slate-200/80 border-b-4 border-b-slate-300/80 shadow-xs space-y-4 relative"
              }>
                <div className={`flex items-center justify-between pb-3 border-b border-dashed ${
                  isNationalDayTheme ? 'border-amber-500/30' : 'border-slate-200'
                }`}>
                  <div className={`flex items-center gap-2 font-black text-sm ${
                    isNationalDayTheme ? 'text-[#ffff00]' : 'text-slate-800'
                  }`}>
                    <FileText className={`w-4 h-4 ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-sky-600'}`} />
                    <span>Chi tiết phiếu tính tiền</span>
                  </div>
                  <div className={`text-xs font-bold ${isNationalDayTheme ? 'text-amber-200/80' : 'text-slate-500'}`}>
                    Học viên: <span className={`font-black ${isNationalDayTheme ? 'text-amber-100' : 'text-slate-900'}`}>{student?.name || 'Học viên'}</span>
                  </div>
                </div>

                {/* Account Details List */}
                <div className="space-y-3.5 text-sm">
                  
                  {/* Ngân hàng */}
                  <div className="flex items-center justify-between py-1">
                    <span className={`font-bold flex items-center gap-1.5 ${
                      isNationalDayTheme ? 'text-amber-200/90' : 'text-slate-600'
                    }`}>
                      <Building2 className={`w-4 h-4 ${isNationalDayTheme ? 'text-amber-300' : 'text-slate-400'}`} /> Ngân hàng
                    </span>
                    <span className={
                      isNationalDayTheme
                        ? "text-[#ffff00] font-black uppercase text-sm sm:text-base bg-red-950/80 px-3 py-1.5 rounded-xl border-2 border-[#ffc107]/60 border-b-3 border-b-amber-600 shadow-sm"
                        : "text-sky-900 font-black uppercase text-sm sm:text-base bg-sky-50 px-3 py-1.5 rounded-xl border-2 border-sky-200/80 border-b-3 border-b-sky-300 shadow-xs"
                    }>
                      {paymentSettings.bankName}
                    </span>
                  </div>

                  {/* Số tài khoản */}
                  <div className="flex items-center justify-between py-1">
                    <span className={`font-bold flex items-center gap-1.5 ${
                      isNationalDayTheme ? 'text-amber-200/90' : 'text-slate-600'
                    }`}>
                      <CreditCard className={`w-4 h-4 ${isNationalDayTheme ? 'text-amber-300' : 'text-slate-400'}`} /> Số tài khoản
                    </span>
                    <div className="flex items-center gap-2">
                      <span className={
                        isNationalDayTheme
                          ? "text-amber-100 font-mono tracking-wider font-black text-sm sm:text-base bg-red-950/80 px-3 py-1.5 rounded-xl border-2 border-amber-500/50 border-b-3 border-b-amber-600 shadow-sm"
                          : "text-slate-900 font-mono tracking-wider font-black text-sm sm:text-base bg-white px-3 py-1.5 rounded-xl border-2 border-slate-200 border-b-3 border-b-slate-300 shadow-xs"
                      }>
                        {paymentSettings.accountNo}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(paymentSettings.accountNo || '', 'số tài khoản', 'accountNo')}
                        className={
                          isNationalDayTheme
                            ? "p-2 text-[#ffff00] hover:bg-red-900/80 rounded-xl transition-all cursor-pointer border-2 border-[#ffc107]/60 border-b-3 border-b-amber-600 bg-red-950 active:translate-y-0.5 shadow-sm"
                            : "p-2 text-sky-600 hover:bg-sky-50 rounded-xl transition-all cursor-pointer border-2 border-sky-200 border-b-3 border-b-sky-300 bg-white active:translate-y-0.5 shadow-xs"
                        }
                        title="Sao chép STK"
                      >
                        {copiedField === 'accountNo' ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Chủ tài khoản */}
                  <div className="flex items-center justify-between py-1">
                    <span className={`font-bold flex items-center gap-1.5 ${
                      isNationalDayTheme ? 'text-amber-200/90' : 'text-slate-600'
                    }`}>
                      <UserCheck className={`w-4 h-4 ${isNationalDayTheme ? 'text-amber-300' : 'text-slate-400'}`} /> Chủ tài khoản
                    </span>
                    <span className={
                      isNationalDayTheme
                        ? "text-white uppercase font-black text-xs sm:text-sm bg-red-950/70 px-3 py-1 rounded-xl border border-amber-500/40"
                        : "text-slate-900 uppercase font-black text-xs sm:text-sm bg-white/80 px-3 py-1 rounded-xl border border-slate-200"
                    }>
                      {paymentSettings.accountName}
                    </span>
                  </div>

                  {/* Số tiền */}
                  <div className={`flex items-center justify-between py-2 border-t mt-2 ${
                    isNationalDayTheme ? 'border-amber-500/20' : 'border-slate-200/60'
                  }`}>
                    <span className={`font-bold flex items-center gap-1.5 ${
                      isNationalDayTheme ? 'text-amber-200/90' : 'text-slate-700'
                    }`}>
                      Số tiền học phí
                    </span>
                    <div className="flex items-center gap-2">
                      <span className={
                        isNationalDayTheme
                          ? "text-[#ffff00] font-black text-lg sm:text-xl bg-red-950 px-4 py-1.5 rounded-2xl border-2 border-[#ffc107]/70 border-b-4 border-b-amber-600 shadow-md"
                          : "text-[#154398] font-black text-lg sm:text-xl bg-blue-50 px-4 py-1.5 rounded-2xl border-2 border-blue-200 border-b-4 border-b-blue-300 shadow-sm"
                      }>
                        {showFee ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(unpaidTotal) : '****** ₫'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowFee(!showFee)}
                        className={
                          isNationalDayTheme
                            ? "p-2 text-amber-200 hover:bg-red-900/80 rounded-xl transition-all cursor-pointer border-2 border-amber-500/60 border-b-3 border-b-amber-600 bg-red-950 active:translate-y-0.5 shadow-sm"
                            : "p-2 text-slate-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer border-2 border-slate-200 border-b-3 border-b-slate-300 bg-white active:translate-y-0.5 shadow-xs"
                        }
                        title={showFee ? 'Ẩn số tiền' : 'Hiện số tiền'}
                      >
                        {showFee ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Nội dung CK */}
                  <div className={
                    isNationalDayTheme
                      ? "p-4 bg-gradient-to-r from-red-950/90 to-amber-950/90 rounded-2xl border-2 border-[#ffc107] border-b-4 border-b-amber-600 flex items-center justify-between gap-3 shadow-md"
                      : "p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl border-2 border-amber-200 border-b-4 border-b-amber-300 flex items-center justify-between gap-3 shadow-xs"
                  }>
                    <div>
                      <span className={`text-xs font-black uppercase tracking-tight block ${
                        isNationalDayTheme ? 'text-amber-200' : 'text-amber-800'
                      }`}>Nội dung chuyển khoản chuẩn:</span>
                      <span className={`font-mono font-black text-base tracking-wide ${
                        isNationalDayTheme ? 'text-[#ffff00]' : 'text-slate-900'
                      }`}>{getTransferNote(qrNonce.toString().slice(-4))}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(getTransferNote(qrNonce.toString().slice(-4)), 'nội dung chuyển khoản', 'note')}
                      className={
                        isNationalDayTheme
                          ? "px-3.5 py-2 bg-[#ffff00] hover:bg-yellow-300 text-red-950 font-black rounded-xl text-xs flex items-center gap-1.5 shadow-md transition-all cursor-pointer border-2 border-[#ffc107] border-b-3 border-b-amber-600 active:translate-y-0.5 shrink-0"
                          : "px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white font-black rounded-xl text-xs flex items-center gap-1.5 shadow-md transition-all cursor-pointer border-2 border-amber-600 border-b-3 border-b-amber-700 active:translate-y-0.5 shrink-0"
                      }
                    >
                      {copiedField === 'note' ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Đã chép
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> Sao chép
                        </>
                      )}
                    </button>
                  </div>

                </div>
              </div>

              <p className={`text-xs font-medium leading-relaxed px-1 ${
                isNationalDayTheme ? 'text-amber-200/90' : 'text-slate-500'
              }`}>
                💡 <span className={`font-bold ${isNationalDayTheme ? 'text-white' : 'text-slate-700'}`}>Mẹo nhanh:</span> Quét mã VietQR bên cạnh bằng ứng dụng Ngân hàng di động để tự động điền đầy đủ thông tin trên mà không cần nhập tay.
              </p>
            </div>

            {/* Right Column: 3D Raised QR Frame */}
            <div className="md:col-span-5 flex flex-col items-center justify-center">
              <div className={
                isNationalDayTheme
                  ? "bg-gradient-to-b from-red-950 via-red-900/90 to-amber-950 p-5 sm:p-6 rounded-[28px] border-2 border-[#ffc107]/70 border-b-[6px] border-b-[#ffc107]/90 shadow-xl flex flex-col items-center w-full max-w-[320px] relative"
                  : "bg-gradient-to-b from-slate-50 via-sky-50/30 to-slate-50 p-5 sm:p-6 rounded-[28px] border-2 border-slate-200 border-b-[6px] border-b-slate-300/80 shadow-md flex flex-col items-center w-full max-w-[320px] relative"
              }>
                
                {/* Security Header Badge */}
                <div className={`w-full mb-3 flex items-center justify-between px-3 py-2 rounded-2xl border-2 border-b-3 text-xs font-bold shadow-xs ${
                  isNationalDayTheme
                    ? 'bg-red-900/80 border-amber-500/50 border-b-amber-600 text-white'
                    : 'bg-white border-slate-200 border-b-slate-300 text-slate-800'
                }`}>
                  <div className={`flex items-center gap-1.5 ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-emerald-700'}`}>
                    <Lock className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span className="font-black">Mã QR Động Bảo Mật</span>
                  </div>
                  <div className={`flex items-center gap-1 font-mono font-black text-xs px-2 py-0.5 rounded-lg border ${
                    isExpired ? 'bg-rose-50 text-rose-600 border-rose-200 animate-pulse' : isNationalDayTheme ? 'bg-red-950 text-amber-200 border-amber-500/40' : 'bg-sky-50 text-sky-700 border-sky-100'
                  }`}>
                    <Clock className={`w-3.5 h-3.5 ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-sky-600'}`} />
                    <span>{isExpired ? 'HẾT HẠN' : <span id="student-qr-time">{formatTime(secondsRemaining)}</span>}</span>
                  </div>
                </div>

                {/* Security Expiry Progress Bar */}
                <div className={`w-full h-1.5 rounded-full overflow-hidden mb-3 ${
                  isNationalDayTheme ? 'bg-red-950/80' : 'bg-slate-200/80'
                }`}>
                  <div 
                    id="student-qr-progress"
                    className={`h-full transition-all duration-1000 ${
                      isExpired ? 'bg-rose-500' : secondsRemaining < 60 ? 'bg-rose-500' : secondsRemaining < 120 ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${isExpired ? 0 : progressPercent}%` }}
                  />
                </div>

                {/* QR Image Frame */}
                <div 
                  className="relative group cursor-zoom-in overflow-hidden rounded-2xl w-full flex justify-center bg-white border-2 border-slate-200 border-b-4 border-b-slate-300 p-3.5 shadow-inner"
                  onClick={() => {
                    if (!isExpired) setZoomedQr(true);
                  }}
                >
                  <img
                    src={`https://img.vietqr.io/image/${getVietQrBankId(paymentSettings.bankId)}-${paymentSettings.accountNo}-${paymentSettings.qrTemplate}.png?${unpaidTotal > 0 ? `amount=${unpaidTotal}&` : ''}addInfo=${encodeURIComponent(getTransferNote(qrNonce.toString().slice(-4)))}&accountName=${encodeURIComponent(paymentSettings.accountName)}&t=${qrNonce}`}
                    alt="VietQR Dynamic Payment Code"
                    className={`w-48 h-48 sm:w-52 sm:h-52 object-contain transition-all group-hover:scale-105 duration-200 ${
                      isExpired ? 'filter blur-md opacity-20' : isRefreshing ? 'opacity-30 blur-xs' : 'opacity-100'
                    }`}
                    referrerPolicy="no-referrer"
                  />

                  {/* Expired Overlay */}
                  {isExpired ? (
                    <div 
                      onClick={() => handleRefreshQr(false)}
                      className="absolute inset-0 bg-slate-900/85 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center text-white cursor-pointer rounded-2xl group/overlay"
                    >
                      <div className="w-11 h-11 rounded-full bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-rose-300 mb-2 group-hover/overlay:scale-110 transition-transform">
                        <Lock className="w-6 h-6" />
                      </div>
                      <p className="text-sm font-black text-rose-200">Mã QR đã hết hạn!</p>
                      <p className="text-xs text-slate-300 mt-1 font-medium leading-tight px-2">Bấm vào đây để tạo mã QR động mới nhằm giữ an toàn thông tin.</p>
                      <div className="mt-3 px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md">
                        <RefreshCw className="w-3.5 h-3.5" /> Tạo mã mới
                      </div>
                    </div>
                  ) : (
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center text-white rounded-2xl font-bold text-xs gap-1.5">
                      <Maximize2 className="w-5 h-5" />
                      <span>Phóng to QR</span>
                    </div>
                  )}
                </div>

                {/* Refresh & Security Action Row */}
                <div className={`mt-3 flex items-center justify-between w-full text-[11px] font-semibold px-1 ${
                  isNationalDayTheme ? 'text-amber-200' : 'text-slate-500'
                }`}>
                  <span className={`flex items-center gap-1 ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-emerald-600'}`}>
                    <Sparkles className="w-3 h-3" /> Cập nhật sau <span id="student-qr-min">{Math.ceil(secondsRemaining / 60)}</span> phút
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRefreshQr(false)}
                    disabled={isRefreshing}
                    className={`flex items-center gap-1 font-extrabold transition-colors cursor-pointer border-none bg-transparent ${
                      isNationalDayTheme ? 'text-[#ffff00] hover:text-yellow-300' : 'text-sky-600 hover:text-sky-800'
                    }`}
                    title="Bấm để tải lại mã QR động"
                  >
                    <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
                    <span>Làm mới QR</span>
                  </button>
                </div>

                {/* 3D Action Buttons */}
                <div className="mt-4 flex items-center gap-2.5 w-full">
                  <button
                    type="button"
                    onClick={() => setZoomedQr(true)}
                    className={
                      isNationalDayTheme
                        ? "flex-1 py-2.5 px-3 bg-red-950 hover:bg-red-900 text-amber-100 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all border-2 border-amber-500/50 border-b-4 border-b-amber-600 shadow-sm cursor-pointer active:translate-y-0.5 active:border-b-2"
                        : "flex-1 py-2.5 px-3 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all border-2 border-slate-200 border-b-4 border-b-slate-300 shadow-xs cursor-pointer active:translate-y-0.5 active:border-b-2"
                    }
                  >
                    <Maximize2 className="w-3.5 h-3.5" /> Phóng to
                  </button>
                  <button
                    type="button"
                    onClick={downloadQrCode}
                    className={
                      isNationalDayTheme
                        ? "flex-1 py-2.5 px-3 bg-[#ffff00] hover:bg-yellow-300 text-red-950 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all border-2 border-[#ffc107] border-b-4 border-b-amber-600 shadow-md cursor-pointer active:translate-y-0.5 active:border-b-2"
                        : "flex-1 py-2.5 px-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all border-2 border-emerald-600 border-b-4 border-b-emerald-700 shadow-md cursor-pointer active:translate-y-0.5 active:border-b-2"
                    }
                  >
                    <Download className="w-3.5 h-3.5" /> Tải về
                  </button>
                </div>
              </div>
            </div>

          </div>

          {/* Submitting confirm notifications bar */}
          <div className={`border-t pt-6 flex flex-col items-center text-center ${
            isNationalDayTheme ? 'border-amber-500/20' : 'border-slate-100'
          }`}>
            {pendingNotification ? (
              <div className={
                isNationalDayTheme
                  ? "bg-red-950/80 border-2 border-[#ffc107]/60 border-b-4 border-b-amber-600 rounded-2xl p-5 max-w-xl w-full flex items-start gap-4 text-left shadow-md"
                  : "bg-amber-50 border-2 border-amber-200 border-b-4 border-b-amber-300 rounded-2xl p-5 max-w-xl w-full flex items-start gap-4 text-left shadow-xs"
              }>
                <Clock className="w-6 h-6 text-amber-400 shrink-0 mt-0.5 animate-spin" />
                <div>
                  <h4 className={`text-xs font-extrabold uppercase tracking-wider mb-1 ${
                    isNationalDayTheme ? 'text-[#ffff00]' : 'text-amber-800'
                  }`}>Yêu cầu xác nhận đang được xử lý</h4>
                  <p className={`text-sm font-bold ${isNationalDayTheme ? 'text-white' : 'text-amber-900'}`}>
                    Bạn đã báo chuyển khoản số tiền học phí <span className={`font-black ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-amber-950'}`}>{showFee ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(pendingNotification.amount) : '****** ₫'}</span>.
                  </p>
                  <p className={`text-xs mt-1.5 font-medium leading-relaxed ${
                    isNationalDayTheme ? 'text-amber-200/80' : 'text-slate-500'
                  }`}>
                    Hệ thống đã gửi thông báo tới Giáo viên. Vui lòng đợi trong giây lát khi giáo viên kiểm tra tài khoản và xác nhận học phí!
                  </p>
                </div>
              </div>
            ) : (
              <div className="max-w-xl w-full space-y-3">
                <p className={`text-xs font-medium ${isNationalDayTheme ? 'text-amber-200/90' : 'text-slate-500'}`}>
                  Nếu bạn đã hoàn tất chuyển khoản thành công qua ứng dụng ngân hàng, hãy nhấn nút bên dưới để báo nhanh cho giáo viên kiểm tra:
                </p>
                <button
                  type="button"
                  onClick={handleConfirmPayment}
                  disabled={submittingPayment || unpaidTotal === 0}
                  className={`w-full py-4 px-6 rounded-2xl font-black text-sm shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    unpaidTotal === 0
                      ? isNationalDayTheme ? 'bg-red-950/60 text-amber-200/50 border-2 border-red-900 cursor-not-allowed shadow-none' : 'bg-slate-100 text-slate-400 border-2 border-slate-200 cursor-not-allowed shadow-none'
                      : isNationalDayTheme
                        ? 'bg-[#ffff00] hover:bg-yellow-300 text-red-950 border-2 border-[#ffc107] border-b-[6px] border-b-amber-600 active:translate-y-1 active:border-b-2 hover:scale-[1.01]'
                        : 'bg-[#154398] hover:bg-blue-800 text-white border-2 border-blue-900 border-b-[6px] border-b-blue-950 shadow-blue-900/20 active:translate-y-1 active:border-b-2 hover:scale-[1.01]'
                  }`}
                >
                  {submittingPayment ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-current border-b-transparent"></div>
                      Đang gửi thông báo...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className={`w-5 h-5 ${isNationalDayTheme ? 'text-red-950' : 'text-emerald-400'}`} />
                      XÁC NHẬN TÔI ĐÃ HOÀN TẤT CHUYỂN KHOẢN
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

        </div>
      ) : (
        <div className="flex flex-col items-center justify-center text-center p-10 bg-amber-50/60 rounded-[28px] border border-dashed border-amber-200 w-full">
          <AlertTriangle className="w-14 h-14 text-amber-500 mb-4 animate-bounce" />
          <h3 className="text-base font-extrabold text-amber-800 uppercase tracking-wider mb-2">Cấu hình thanh toán chưa hoàn thành</h3>
          <p className="text-sm text-amber-700 max-w-lg leading-relaxed font-semibold">
            Giáo viên/Tutor của bạn chưa kích hoạt tính năng thanh toán trực tuyến hoặc chưa điền thông tin tài khoản ngân hàng. Vui lòng liên hệ trực tiếp để hoàn thành học phí!
          </p>
        </div>
      )}
    </motion.div>
  );
};

