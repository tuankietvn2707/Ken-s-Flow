import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Download, Lock, X } from 'lucide-react';
import { PaymentSettings } from '../../types';
import { getVietQrBankId } from './StudentPortalUtils';

interface StudentZoomedQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  paymentSettings: PaymentSettings | null;
  unpaidTotal: number;
  qrNonce: number;
  isQrExpired: boolean;
  getTransferNote: (suffix?: string) => string;
  onDownloadQrCode: () => void;
}

export const StudentZoomedQrModal: React.FC<StudentZoomedQrModalProps> = ({
  isOpen,
  onClose,
  paymentSettings,
  unpaidTotal,
  qrNonce,
  isQrExpired,
  getTransferNote,
  onDownloadQrCode,
}) => {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && paymentSettings && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/80 z-[9999] flex items-center justify-center p-4 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20 }}
            className="bg-white/80 backdrop-blur-xl p-6 rounded-3xl max-w-sm w-full relative shadow-2xl flex flex-col items-center my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-full transition-colors border-none outline-none cursor-pointer flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider mb-4 mt-2">
              Mã QR Thanh Toán
            </h3>

            <img
              src={`https://img.vietqr.io/image/${getVietQrBankId(paymentSettings.bankId)}-${paymentSettings.accountNo}-${paymentSettings.qrTemplate}.png?${
                unpaidTotal > 0 ? `amount=${unpaidTotal}&` : ''
              }addInfo=${encodeURIComponent(getTransferNote(qrNonce.toString().slice(-4)))}&accountName=${encodeURIComponent(
                paymentSettings.accountName
              )}&t=${qrNonce}`}
              alt="VietQR Payment Code Large"
              className={`w-72 h-72 object-contain rounded-xl border border-slate-100 shadow-inner ${
                isQrExpired ? 'filter blur-md opacity-20' : ''
              }`}
            />
            {isQrExpired && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-10">
                <div className="bg-slate-900/90 text-rose-300 px-6 py-4 rounded-2xl flex flex-col items-center text-center backdrop-blur-sm shadow-xl">
                  <Lock className="w-8 h-8 mb-3 opacity-80" />
                  <p className="font-bold text-lg text-rose-200">Mã QR đã hết hạn!</p>
                  <p className="text-sm text-slate-300 mt-2 max-w-[250px]">
                    Đóng để tải lại mã QR động bảo mật mới.
                  </p>
                </div>
              </div>
            )}

            <p className="text-xs text-slate-500 text-center font-medium mt-4 px-2 leading-relaxed">
              Quét mã bằng ứng dụng ngân hàng của bạn, hoặc tải xuống điện thoại để thanh toán nhanh chóng.
            </p>

            <div className="mt-5 flex gap-3 w-full">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer border-none outline-none"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={onDownloadQrCode}
                className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-500/10 flex items-center justify-center gap-1.5 transition-colors cursor-pointer border-none outline-none"
              >
                <Download className="w-4 h-4" /> Tải xuống máy
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
