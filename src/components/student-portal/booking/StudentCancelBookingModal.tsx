import React from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, RefreshCw, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { TimeSlot } from '../../../types/booking';
import { formatVietnameseDate } from '../../../services/bookingService';

interface StudentCancelBookingModalProps {
  confirmCancelSlot: TimeSlot | null;
  actionSlotId: string | null;
  onClose: () => void;
  onConfirmCancel: () => void;
}

export const StudentCancelBookingModal: React.FC<StudentCancelBookingModalProps> = ({
  confirmCancelSlot,
  actionSlotId,
  onClose,
  onConfirmCancel,
}) => {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {confirmCancelSlot && (
        <div className="fixed inset-0 z-[10050] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.15 }}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-100 my-auto"
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-xs">
              <AlertCircle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1.5">
              <h4 className="text-lg font-black text-slate-900">Xác Nhận Hủy Đăng Ký</h4>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Bạn có chắc chắn muốn hủy đăng ký ca học{' '}
                <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md">
                  {confirmCancelSlot.startTime} - {confirmCancelSlot.endTime}
                </span>{' '}
                ngày{' '}
                <span className="font-bold text-slate-900">
                  {formatVietnameseDate(confirmCancelSlot.date)}
                </span>
                ?
              </p>
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-left text-[11px] font-bold text-amber-900 leading-relaxed mt-2">
                💡 Sau khi hủy, khung giờ sẽ mở lại ngay để các bạn học viên khác có thể đăng ký.
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Giữ Lại Ca Này
              </button>
              <button
                type="button"
                disabled={actionSlotId === confirmCancelSlot.id}
                onClick={onConfirmCancel}
                className="flex-1 py-2.5 rounded-xl text-xs font-black text-white bg-rose-600 hover:bg-rose-700 transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-rose-600/20 disabled:opacity-50 cursor-pointer"
              >
                {actionSlotId === confirmCancelSlot.id ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <X className="w-3.5 h-3.5" />
                )}
                <span>Xác Nhận Hủy</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
