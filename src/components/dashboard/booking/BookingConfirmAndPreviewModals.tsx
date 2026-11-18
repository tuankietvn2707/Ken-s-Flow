import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, CalendarPlus, Check, RefreshCw, Trash2, X } from 'lucide-react';
import { TimeSlot } from '../../../types/booking';
import { soundEffects } from '../../../utils/soundEffects';
import { StudentBooking } from '../../student-portal/StudentBooking';

export interface BookingConfirmModalState {
  isOpen: boolean;
  type: 'delete_slot' | 'cancel_booking' | 'clean_week' | 'clean_past' | 'auto_schedule' | 'reset_presets';
  title: string;
  description: string;
  subDescription?: string;
  confirmText: string;
  cancelText?: string;
  variant: 'danger' | 'warning' | 'primary';
  slotId?: string;
  slot?: TimeSlot;
}

interface BookingConfirmAndPreviewModalsProps {
  tutorId: string;
  confirmModal: BookingConfirmModalState | null;
  onCloseConfirm: () => void;
  onExecuteConfirm: () => void;
  isBusyConfirm: boolean;
  isStudentPreviewOpen: boolean;
  onClosePreview: () => void;
}

export const BookingConfirmAndPreviewModals: React.FC<BookingConfirmAndPreviewModalsProps> = ({
  tutorId,
  confirmModal,
  onCloseConfirm,
  onExecuteConfirm,
  isBusyConfirm,
  isStudentPreviewOpen,
  onClosePreview,
}) => {
  if (typeof document === 'undefined') return null;

  return (
    <>
      {createPortal(
        <AnimatePresence>
          {confirmModal && confirmModal.isOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150 overflow-y-auto">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                transition={{ duration: 0.15 }}
                className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-100 my-auto"
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto shadow-xs ${
                    confirmModal.variant === 'danger'
                      ? 'bg-rose-100 text-rose-600'
                      : confirmModal.variant === 'warning'
                      ? 'bg-amber-100 text-amber-600'
                      : 'bg-emerald-100 text-emerald-600'
                  }`}
                >
                  {confirmModal.variant === 'danger' ? (
                    <Trash2 className="w-6 h-6" />
                  ) : confirmModal.variant === 'warning' ? (
                    <AlertCircle className="w-6 h-6" />
                  ) : (
                    <CalendarPlus className="w-6 h-6" />
                  )}
                </div>

                <div className="text-center space-y-2">
                  <h4 className="text-lg font-black text-slate-900">{confirmModal.title}</h4>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {confirmModal.description}
                  </p>
                  {confirmModal.subDescription && (
                    <div className="p-3 rounded-2xl bg-amber-50/90 border border-amber-200/80 text-left text-[11px] font-bold text-amber-900 leading-relaxed">
                      {confirmModal.subDescription}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isBusyConfirm}
                    onClick={onCloseConfirm}
                    className="flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {confirmModal.cancelText || 'Hủy Bỏ'}
                  </button>
                  <button
                    type="button"
                    disabled={isBusyConfirm}
                    onClick={onExecuteConfirm}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-black text-white transition-colors flex items-center justify-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50 ${
                      confirmModal.variant === 'danger'
                        ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20'
                        : confirmModal.variant === 'warning'
                        ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20'
                        : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                    }`}
                  >
                    {isBusyConfirm ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : confirmModal.variant === 'danger' ? (
                      <Trash2 className="w-3.5 h-3.5" />
                    ) : confirmModal.variant === 'warning' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <CalendarPlus className="w-3.5 h-3.5" />
                    )}
                    <span>{confirmModal.confirmText}</span>
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {createPortal(
        <AnimatePresence>
          {isStudentPreviewOpen && (
            <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 12 }}
                className="bg-white w-full max-w-5xl max-h-[92vh] rounded-[32px] shadow-2xl border-4 border-slate-900 flex flex-col overflow-hidden my-auto"
              >
                <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 text-white flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center text-white font-black text-base">
                      👁️
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-black tracking-tight">
                        Mô Phỏng Trực Tiếp Giao Diện Học Viên (Live Student Portal Preview)
                      </h3>
                      <p className="text-xs text-teal-100">
                        Mọi thiết lập mở/đóng/chốt hoặc giả lập thời gian chu kỳ Thứ 7 sẽ phản ánh trực tiếp tại đây!
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEffects.playClick();
                      onClosePreview();
                    }}
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50">
                  <StudentBooking
                    tutorId={tutorId}
                    studentId="test_student_preview_mode"
                    studentName="Học Viên Thử Nghiệm"
                    isTutorPreview={true}
                    onClose={onClosePreview}
                  />
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
};
