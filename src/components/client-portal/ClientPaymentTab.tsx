import React from 'react';
import { motion } from 'motion/react';
import {
  Receipt,
  ShieldCheck,
  FileText,
  Building2,
  CreditCard,
  Copy,
  Check,
  Eye,
  EyeOff,
  Lock,
  Clock,
  RefreshCw,
  Maximize2,
  Sparkles,
  Download,
  AlertTriangle,
} from 'lucide-react';
import { PaymentSettings, Student } from '../../types';

interface ClientPaymentTabProps {
  student: Student;
  paymentSettings: PaymentSettings | null;
  unpaidTotal: number;
  showFee: boolean;
  setShowFee: (val: boolean) => void;
  copiedField: string | null;
  copyToClipboard: (text: string, label: string, fieldKey: string) => void;
  getVietQrBankId: (id: string) => string;
  getTransferNote: (suffix?: string) => string;
  qrNonce: number;
  qrSeconds: number;
  isQrExpired: boolean;
  isQrRefreshing: boolean;
  formatQrTime: (totalSecs: number) => string;
  handleRefreshClientQr: (isAuto?: boolean) => void;
  setZoomedQr: (val: boolean) => void;
  downloadQrCode: () => void;
  pendingNotification: any;
  submittingPayment: boolean;
  handleConfirmPayment: () => void;
}

export const ClientPaymentTab: React.FC<ClientPaymentTabProps> = ({
  student,
  paymentSettings,
  unpaidTotal,
  showFee,
  setShowFee,
  copiedField,
  copyToClipboard,
  getVietQrBankId,
  getTransferNote,
  qrNonce,
  qrSeconds,
  isQrExpired,
  isQrRefreshing,
  formatQrTime,
  handleRefreshClientQr,
  setZoomedQr,
  downloadQrCode,
  pendingNotification,
  submittingPayment,
  handleConfirmPayment,
}) => {
  const transferNote = getTransferNote(qrNonce.toString().slice(-4));

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="space-y-6 text-left max-w-4xl mx-auto"
    >
      <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-blue-950 rounded-[28px] p-6 text-white shadow-lg border border-sky-900/40 relative overflow-hidden">
        <div className="absolute -right-6 -bottom-6 w-36 h-36 bg-sky-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5 flex-1 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shrink-0 shadow-inner">
              <Receipt className="w-6 h-6 text-sky-300" />
            </div>
            <div className="min-w-0">
              <h3 className="font-black text-xl sm:text-2xl tracking-wide text-white truncate w-full whitespace-normal sm:whitespace-nowrap leading-tight pb-0.5">
                PHIẾU THANH TOÁN DỊCH VỤ
              </h3>
              <p className="text-sky-100/80 text-xs sm:text-sm font-medium mt-1 truncate">
                Mã hóa tự động 100% - An toàn, chính xác và tiện lợi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/15 shrink-0 self-start sm:self-auto shadow-sm">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="text-xs font-bold text-white">Xác thực mã QR mã hóa</span>
          </div>
        </div>
      </div>

      {paymentSettings &&
      paymentSettings.bankId &&
      paymentSettings.accountNo &&
      paymentSettings.accountName &&
      paymentSettings.enabled !== false ? (
        <div className="bg-white rounded-[28px] border border-slate-200/90 shadow-xl shadow-slate-200/60 p-6 sm:p-8 space-y-6 relative overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-start">
            <div className="md:col-span-7 space-y-5">
              <div className="bg-gradient-to-b from-slate-50 to-white p-5 rounded-[22px] border border-slate-200/80 shadow-xs space-y-4 relative">
                <div className="flex items-center justify-between pb-3 border-b border-dashed border-slate-200">
                  <div className="flex items-center gap-2 text-slate-700 font-extrabold text-sm">
                    <FileText className="w-4 h-4 text-sky-600" />
                    <span>Chi tiết phiếu tính tiền</span>
                  </div>
                  <div className="text-xs font-bold text-slate-400">
                    Khách hàng:{' '}
                    <span className="text-slate-800 font-extrabold">
                      {student?.name || 'Khách hàng'}
                    </span>
                  </div>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between py-1">
                    <span className="text-slate-500 font-medium flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-slate-400" /> Ngân hàng
                    </span>
                    <span className="text-slate-900 font-black uppercase text-base bg-sky-50 px-3 py-1 rounded-xl border border-sky-100/80 text-sky-900">
                      {paymentSettings.bankName}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1">
                    <span className="text-slate-500 font-medium flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4 text-slate-400" /> Số tài khoản
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-900 font-mono tracking-wider font-extrabold text-base bg-slate-100 px-3 py-1 rounded-xl border border-slate-200">
                        {paymentSettings.accountNo}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copyToClipboard(paymentSettings.accountNo || '', 'số tài khoản', 'accountNo')
                        }
                        className="p-1.5 text-sky-600 hover:bg-sky-100 rounded-lg transition-colors cursor-pointer border border-sky-200/60 bg-white shadow-xs"
                        title="Sao chép STK"
                      >
                        {copiedField === 'accountNo' ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between py-1">
                    <span className="text-slate-500 font-medium flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-slate-400" /> Chủ tài khoản
                    </span>
                    <span className="text-slate-800 uppercase font-bold text-sm">
                      {paymentSettings.accountName}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-2 border-t border-slate-100 mt-2">
                    <span className="text-slate-600 font-bold flex items-center gap-1.5">
                      Số tiền thanh toán
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-sky-800 font-black text-xl bg-sky-50/80 px-3.5 py-1.5 rounded-2xl border border-sky-100 shadow-inner">
                        {showFee
                          ? new Intl.NumberFormat('vi-VN', {
                              style: 'currency',
                              currency: 'VND',
                            }).format(unpaidTotal)
                          : '****** ₫'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowFee(!showFee)}
                        className="p-2 text-slate-500 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer border border-slate-200 bg-white shadow-xs"
                        title={showFee ? 'Ẩn số tiền' : 'Hiện số tiền'}
                      >
                        {showFee ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="p-3.5 bg-gradient-to-r from-amber-50 to-orange-50/50 rounded-2xl border border-amber-200/80 flex items-center justify-between gap-2 shadow-xs">
                    <div>
                      <span className="text-xs font-bold text-amber-800 uppercase tracking-tight block">
                        Nội dung chuyển khoản chuẩn:
                      </span>
                      <span className="text-slate-900 font-mono font-extrabold text-base tracking-wide">
                        {transferNote}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(transferNote, 'nội dung chuyển khoản', 'note')
                      }
                      className="px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer border-none shrink-0"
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

              <p className="text-xs text-slate-400 font-medium leading-relaxed px-1">
                💡 <span className="font-bold text-slate-600">Mẹo nhanh:</span> Quét mã VietQR bên
                cạnh bằng ứng dụng Ngân hàng di động để tự động điền đầy đủ thông tin trên mà không
                cần nhập tay.
              </p>
            </div>

            <div className="md:col-span-5 flex flex-col items-center justify-center">
              <div className="bg-gradient-to-b from-slate-50 via-sky-50/20 to-slate-50 p-5 sm:p-6 rounded-[24px] border border-slate-200 shadow-md flex flex-col items-center w-full max-w-[310px] relative">
                <div className="w-full mb-3 flex items-center justify-between bg-white px-3 py-2 rounded-2xl border border-slate-200/90 shadow-xs text-xs font-bold text-slate-700">
                  <div className="flex items-center gap-1.5 text-emerald-700">
                    <Lock className="w-3.5 h-3.5" />
                    <span className="font-extrabold">Mã QR Động Bảo Mật</span>
                  </div>
                  <div
                    className={`flex items-center gap-1 font-mono font-black text-xs px-2 py-0.5 rounded-lg border ${
                      isQrExpired
                        ? 'bg-rose-50 text-rose-600 border-rose-200 animate-pulse'
                        : 'bg-sky-50 text-sky-700 border-sky-100'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 text-sky-600" />
                    <span>
                      {isQrExpired ? 'HẾT HẠN' : <span id="client-qr-time">{formatQrTime(qrSeconds)}</span>}
                    </span>
                  </div>
                </div>

                <div className="w-full h-1.5 bg-slate-200/70 rounded-full overflow-hidden mb-3">
                  <div
                    id="client-qr-progress"
                    className={`h-full transition-all duration-1000 ${
                      isQrExpired
                        ? 'bg-rose-500'
                        : qrSeconds < 60
                          ? 'bg-rose-500'
                          : qrSeconds < 120
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                    }`}
                    style={{ width: `${isQrExpired ? 0 : (qrSeconds / 300) * 100}%` }}
                  />
                </div>

                <div
                  className="relative group cursor-zoom-in overflow-hidden rounded-2xl w-full flex justify-center bg-white border border-slate-200 p-3 shadow-inner"
                  onClick={() => {
                    if (!isQrExpired) setZoomedQr(true);
                  }}
                >
                  <img
                    src={`https://img.vietqr.io/image/${getVietQrBankId(
                      paymentSettings.bankId
                    )}-${paymentSettings.accountNo}-${paymentSettings.qrTemplate}.png?${
                      unpaidTotal > 0 ? `amount=${unpaidTotal}&` : ''
                    }addInfo=${encodeURIComponent(transferNote)}&accountName=${encodeURIComponent(
                      paymentSettings.accountName
                    )}&t=${qrNonce}`}
                    alt="VietQR Payment"
                    className={`w-48 h-48 sm:w-52 sm:h-52 object-contain transition-all group-hover:scale-105 duration-200 ${
                      isQrExpired
                        ? 'filter blur-md opacity-20'
                        : isQrRefreshing
                          ? 'opacity-30 blur-xs'
                          : 'opacity-100'
                    }`}
                    referrerPolicy="no-referrer"
                  />

                  {isQrExpired ? (
                    <div
                      onClick={() => handleRefreshClientQr(false)}
                      className="absolute inset-0 bg-slate-900/80 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center text-white cursor-pointer rounded-2xl group/overlay"
                    >
                      <div className="w-11 h-11 rounded-full bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-rose-300 mb-2 group-hover/overlay:scale-110 transition-transform">
                        <Lock className="w-6 h-6" />
                      </div>
                      <p className="text-sm font-black text-rose-200">Mã QR đã hết hạn!</p>
                      <p className="text-xs text-slate-300 mt-1 font-medium leading-tight px-2">
                        Bấm vào đây để tạo mã QR động mới nhằm giữ an toàn thông tin.
                      </p>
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

                <div className="mt-3 flex items-center justify-between w-full text-[11px] font-semibold text-slate-500 px-1">
                  <span className="flex items-center gap-1 text-emerald-600">
                    <Sparkles className="w-3 h-3" /> Cập nhật sau{' '}
                    <span id="client-qr-min">{Math.ceil(qrSeconds / 60)}</span> phút
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRefreshClientQr(false)}
                    disabled={isQrRefreshing}
                    className="flex items-center gap-1 text-sky-600 hover:text-sky-800 font-bold transition-colors cursor-pointer border-none bg-transparent"
                    title="Bấm để tải lại mã QR động"
                  >
                    <RefreshCw className={`w-3 h-3 ${isQrRefreshing ? 'animate-spin' : ''}`} />
                    <span>Làm mới QR</span>
                  </button>
                </div>

                <div className="mt-4 flex items-center gap-2.5 w-full">
                  <button
                    type="button"
                    onClick={() => setZoomedQr(true)}
                    className="flex-1 py-2.5 px-3 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all border border-slate-200 shadow-xs cursor-pointer active:scale-95"
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-slate-500" /> Phóng to
                  </button>
                  <button
                    type="button"
                    onClick={downloadQrCode}
                    className="flex-1 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all shadow-md shadow-emerald-600/20 cursor-pointer border-none active:scale-95"
                  >
                    <Download className="w-3.5 h-3.5" /> Tải về
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-6 flex flex-col items-center text-center">
            {pendingNotification ? (
              <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-5 max-w-xl w-full flex items-start gap-4 text-left shadow-xs">
                <Clock className="w-6 h-6 text-amber-500 shrink-0 mt-0.5 animate-spin" />
                <div>
                  <h4 className="text-xs font-extrabold text-amber-800 uppercase tracking-wider mb-1">
                    Yêu cầu xác nhận đang được xử lý
                  </h4>
                  <p className="text-sm text-amber-900 font-bold">
                    Bạn đã báo chuyển khoản số tiền{' '}
                    <span className="font-black text-amber-950">
                      {showFee
                        ? new Intl.NumberFormat('vi-VN', {
                            style: 'currency',
                            currency: 'VND',
                          }).format(pendingNotification.amount)
                        : '****** ₫'}
                    </span>
                    .
                  </p>
                  <p className="text-xs text-slate-500 mt-1.5 font-medium leading-relaxed">
                    Hệ thống đã gửi thông báo tới Giáo viên/Đối tác. Vui lòng đợi trong giây lát
                    khi tài khoản được kiểm tra và xác nhận!
                  </p>
                </div>
              </div>
            ) : (
              <div className="max-w-xl w-full space-y-3">
                <p className="text-xs text-slate-500 font-medium">
                  Nếu bạn đã hoàn tất chuyển khoản thành công qua ứng dụng ngân hàng, hãy nhấn nút
                  bên dưới để báo nhanh cho đối tác kiểm tra:
                </p>
                <button
                  type="button"
                  onClick={handleConfirmPayment}
                  disabled={submittingPayment || unpaidTotal === 0}
                  className={`w-full py-3.5 px-6 rounded-2xl font-black text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer border-b-4 ${
                    unpaidTotal === 0
                      ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed shadow-none'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-900 shadow-emerald-800/20 active:translate-y-0.5 hover:scale-[1.01]'
                  }`}
                >
                  {submittingPayment ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white/80 border-b-transparent"></div>
                      Đang gửi thông báo...
                    </>
                  ) : (
                    <>
                      <Check className="w-5 h-5 text-white" />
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
          <h3 className="text-base font-extrabold text-amber-800 uppercase tracking-wider mb-2">
            Cấu hình thanh toán chưa hoàn thành
          </h3>
          <p className="text-sm text-amber-700 max-w-lg leading-relaxed font-semibold">
            Đối tác chưa kích hoạt tính năng thanh toán trực tuyến hoặc chưa điền thông tin tài
            khoản ngân hàng. Vui lòng liên hệ trực tiếp để hoàn thành phí dịch vụ!
          </p>
        </div>
      )}
    </motion.div>
  );
};
