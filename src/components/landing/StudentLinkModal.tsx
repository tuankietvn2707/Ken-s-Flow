import React from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, GraduationCap, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface StudentLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentLinkInput: string;
  setStudentLinkInput: React.Dispatch<React.SetStateAction<string>>;
  studentLinkError: string;
  setStudentLinkError: React.Dispatch<React.SetStateAction<string>>;
  onSubmit: (e: React.FormEvent) => void;
}

export const StudentLinkModal: React.FC<StudentLinkModalProps> = ({
  isOpen,
  onClose,
  studentLinkInput,
  setStudentLinkInput,
  studentLinkError,
  setStudentLinkError,
  onSubmit,
}) => {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[10050] bg-indigo-950/50 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, y: 12, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 12, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full p-6 border-2 border-indigo-100 border-b-[6px] border-b-indigo-200 shadow-2xl space-y-4 my-auto"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center border border-sky-200">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-indigo-950">Truy cập Cổng Học Viên</h3>
                  <p className="text-xs text-indigo-900/60 font-semibold">Tự động lưu cho biểu tượng Màn hình chính</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl text-indigo-400 hover:text-indigo-700 hover:bg-indigo-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-indigo-900/80 leading-relaxed font-medium">
              Dán đường dẫn Cổng Học Viên mà Giáo viên đã gửi cho bạn vào ô bên dưới. Hệ thống sẽ ghi nhớ vĩnh viễn để mỗi lần bạn mở ứng dụng từ màn hình chính sẽ vào thẳng trang cá nhân của bạn:
            </p>

            <form onSubmit={onSubmit} className="space-y-3">
              <input
                type="text"
                value={studentLinkInput}
                onChange={(e) => {
                  setStudentLinkInput(e.target.value);
                  setStudentLinkError('');
                }}
                placeholder="https://.../shared/..."
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-indigo-100 focus:border-sky-500 outline-none text-xs font-mono text-indigo-950 bg-indigo-50/40"
              />
              {studentLinkError && (
                <p className="text-xs font-bold text-rose-600">{studentLinkError}</p>
              )}
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white text-xs font-extrabold shadow-md hover:opacity-95 cursor-pointer flex items-center gap-1.5"
                >
                  <span>Vào Trang Chủ Học Viên</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
