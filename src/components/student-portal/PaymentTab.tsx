import React from 'react';
import { motion } from 'motion/react';
import { 
  ShieldCheck, Copy, Eye, EyeOff, Maximize2, Download, 
  AlertTriangle, Clock, CheckCircle2 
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
  getTransferNote: () => string;
  setZoomedQr: (zoom: boolean) => void;
  downloadQrCode: () => void;
  pendingNotification: any;
  handleConfirmPayment: () => void;
  submittingPayment: boolean;
}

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
}) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-[32px] border border-slate-100 shadow-sm p-8 space-y-8 text-left"
    >
      <div className="border-b border-slate-100 pb-5">
        <h3 className="font-extrabold text-2xl text-slate-800">CỔNG THANH TOÁN HỌC PHÍ</h3>
        <p className="text-slate-500 text-base mt-1.5">Thông tin chi tiết học phí và mã chuyển khoản tự động VietQR.</p>
      </div>

      {paymentSettings && paymentSettings.bankId && paymentSettings.accountNo && paymentSettings.accountName && paymentSettings.enabled !== false ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          
          {/* Information form */}
          <div className="md:col-span-7 space-y-5">
            <div className="flex items-center gap-3 text-[#154398]">
              <ShieldCheck className="w-7 h-7 text-[#154398]" />
              <p className="text-sm font-extrabold text-slate-700 leading-relaxed uppercase tracking-tight">
                Quét mã QR bằng ứng dụng ngân hàng di động bất kỳ để tự động điền STK, Số tiền học phí {showFee ? `(${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(unpaidTotal)})` : ''} và Nội dung chuyển khoản. Hoặc chuyển tay:
              </p>
            </div>

            <div className="space-y-4 bg-slate-50 p-6 rounded-[24px] border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-base font-bold py-2 border-b border-slate-200">
                <span className="text-slate-500">Ngân hàng</span>
                <span className="text-slate-800 uppercase font-black text-lg">{paymentSettings.bankName}</span>
              </div>
              <div className="flex items-center justify-between text-base font-bold py-2 border-b border-slate-200">
                <span className="text-slate-500">Số tài khoản</span>
                <div className="flex items-center gap-3">
                  <span className="text-slate-800 font-mono tracking-wider font-extrabold text-lg">{paymentSettings.accountNo}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(paymentSettings.accountNo || '');
                      toast.success('Đã sao chép số tài khoản!');
                    }}
                    className="p-2 text-sky-600 hover:bg-sky-100 rounded-lg transition-colors cursor-pointer border-none bg-transparent"
                  >
                    <Copy className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between text-base font-bold py-2 border-b border-slate-200">
                <span className="text-slate-500">Chủ tài khoản</span>
                <span className="text-slate-800 uppercase font-black text-lg">{paymentSettings.accountName}</span>
              </div>
              <div className="flex items-center justify-between text-base font-bold py-2 border-b border-slate-200">
                <span className="text-slate-500">Số tiền học phí</span>
                <div className="flex items-center gap-3">
                  <span className="text-[#154398] font-black text-xl">
                    {showFee ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(unpaidTotal) : '****** ₫'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowFee(!showFee)}
                    className="p-2 text-slate-400 hover:bg-slate-200 hover:text-slate-600 rounded-lg transition-colors cursor-pointer border-none bg-slate-100 shadow-xs"
                  >
                    {showFee ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between text-base font-bold py-2">
                <span className="text-slate-500">Nội dung CK</span>
                <div className="flex items-center gap-3">
                  <span className="text-slate-800 font-mono bg-white px-4 py-1.5 rounded-lg border border-slate-200 text-base font-bold shadow-sm">{getTransferNote()}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(getTransferNote());
                      toast.success('Đã sao chép nội dung chuyển khoản!');
                    }}
                    className="p-1.5 text-sky-600 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer border-none bg-transparent"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

          </div>

          {/* QR Code column */}
          <div className="md:col-span-5 flex flex-col items-center justify-center text-center">
            <div className="bg-white p-6 rounded-[24px] border border-slate-200 shadow-md flex flex-col items-center max-w-[280px] w-full">
              <div 
                className="relative group cursor-zoom-in overflow-hidden rounded-xl w-full flex justify-center bg-slate-50"
                onClick={() => setZoomedQr(true)}
              >
                <img
                  src={`https://img.vietqr.io/image/${getVietQrBankId(paymentSettings.bankId)}-${paymentSettings.accountNo}-${paymentSettings.qrTemplate}.png?${unpaidTotal > 0 ? `amount=${unpaidTotal}&` : ''}addInfo=${encodeURIComponent(getTransferNote())}&accountName=${encodeURIComponent(paymentSettings.accountName)}`}
                  alt="VietQR Payment Code"
                  className="w-48 h-48 object-contain transition-transform group-hover:scale-105 duration-200"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center text-white rounded-xl">
                  <Maximize2 className="w-6 h-6" />
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3 w-full">
                <button
                  type="button"
                  onClick={() => setZoomedQr(true)}
                  className="flex-1 py-2 px-3 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 transition-colors border border-slate-200 cursor-pointer"
                >
                  <Maximize2 className="w-4.5 h-4.5" /> Phóng to
                </button>
                <button
                  type="button"
                  onClick={downloadQrCode}
                  className="flex-1 py-2 px-3 bg-[#10b981] hover:bg-emerald-100 text-[#064e3b] rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 transition-colors border border-emerald-200 cursor-pointer"
                >
                  <Download className="w-4.5 h-4.5" /> Tải về
                </button>
              </div>
            </div>
          </div>

        </div>
      ) : (
        <div className="flex flex-col items-center justify-center text-center p-10 bg-amber-50/60 rounded-[24px] border border-dashed border-amber-200 w-full">
          <AlertTriangle className="w-14 h-14 text-amber-500 mb-4 animate-bounce" />
          <h3 className="text-base font-extrabold text-amber-800 uppercase tracking-wider mb-2">Cấu hình thanh toán chưa hoàn thành</h3>
          <p className="text-sm text-amber-700 max-w-lg leading-relaxed font-semibold">
            Giáo viên/Tutor của bạn chưa kích hoạt tính năng thanh toán trực tuyến hoặc chưa điền thông tin tài khoản ngân hàng. Vui lòng liên hệ trực tiếp để hoàn thành học phí!
          </p>
        </div>
      )}

      {/* Submitting confirm notifications */}
      {paymentSettings && paymentSettings.enabled !== false && (
        <div className="border-t border-slate-100 mt-8 pt-6 flex flex-col items-center text-center">
          {pendingNotification ? (
            <div className="bg-amber-50 border border-amber-200/50 rounded-2xl p-5 max-w-lg w-full flex items-start gap-4 text-left">
              <Clock className="w-6 h-6 text-amber-500 shrink-0 mt-0.5 animate-spin" />
              <div>
                <h4 className="text-sm font-extrabold text-amber-800 uppercase tracking-wider mb-1">Yêu cầu xác nhận đang được xử lý</h4>
                <p className="text-base text-amber-700 font-semibold">
                  Bạn đã báo chuyển khoản số tiền học phí <span className="font-black">{showFee ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(pendingNotification.amount) : '****** ₫'}</span> thành công.
                </p>
                <p className="text-sm text-slate-500 mt-2 font-medium leading-relaxed">
                  Hệ thống đã chuyển thông tin tới Giáo viên. Vui lòng đợi trong giây lát khi giáo viên kiểm tra và cập nhật học phí!
                </p>
              </div>
            </div>
          ) : (
            <div className="max-w-lg w-full">
              <p className="text-sm text-slate-400 font-medium mb-4">
                Nếu bạn đã chuyển khoản thành công bằng ứng dụng ngân hàng, vui lòng nhấn nút bên dưới để gửi tin nhắn báo nhanh cho giáo viên xác nhận học phí cho bạn:
              </p>
              <button
                type="button"
                onClick={handleConfirmPayment}
                disabled={submittingPayment || unpaidTotal === 0}
                className={`w-full py-3.5 rounded-2xl font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer border-none ${
                  unpaidTotal === 0
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
                    : 'bg-[#154398] hover:bg-blue-800 text-white shadow-sky-600/10 hover:scale-[1.01]'
                }`}
              >
                {submittingPayment ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white/80 border-b-transparent"></div>
                    Đang gửi yêu cầu...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4.5 h-4.5" />
                    Xác nhận tôi đã hoàn tất chuyển khoản
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
};
