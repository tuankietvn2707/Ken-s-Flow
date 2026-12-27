import { currentShareLink } from '../../utils/portalAuthSession';
import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowUpFromLine,
  CheckCircle2,
  Copy,
  Download,
  MoreVertical,
  Plus,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

interface StudentInstallGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  installActiveTab: 'ios' | 'android' | 'desktop';
  setInstallActiveTab: (tab: 'ios' | 'android' | 'desktop') => void;
  deferredPrompt: any;
  onTriggerInstall: () => void;
  tutorId: string;
  studentId: string;
  studentFullName: string;
}

export const StudentInstallGuideModal: React.FC<StudentInstallGuideModalProps> = ({
  isOpen,
  onClose,
  installActiveTab,
  setInstallActiveTab,
  deferredPrompt,
  onTriggerInstall,
  tutorId,
  studentId,
  studentFullName,
}) => {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-slate-950/40 backdrop-blur-md z-[9999] flex items-center justify-center p-4 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, y: 15, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 15, opacity: 0 }}
            transition={{ type: 'spring', duration: 0.45 }}
            className="bg-white rounded-[28px] max-w-lg w-full shadow-[0_24px_50px_rgba(0,0,0,0.12)] border border-slate-100 overflow-hidden text-left flex flex-col my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-6 bg-gradient-to-tr from-sky-50 to-teal-50/70 border-b border-slate-100/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center border border-sky-200/50">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">Ghim vào Màn hình chính</h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Trải nghiệm cổng Học viên như một ứng dụng thực thụ
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 hover:bg-slate-200/50 text-slate-400 hover:text-slate-600 rounded-full transition-all border-none bg-transparent cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5">
              {/* Custom system tabs */}
              <div className="grid grid-cols-3 gap-1 bg-slate-100/80 p-1 rounded-2xl">
                {[
                  { id: 'ios' as const, label: 'iPhone/iPad' },
                  { id: 'android' as const, label: 'Android' },
                  { id: 'desktop' as const, label: 'Máy tính' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setInstallActiveTab(tab.id)}
                    className={`py-2 px-3 text-xs font-bold rounded-xl transition-all cursor-pointer border-none ${
                      installActiveTab === tab.id
                        ? 'bg-white text-sky-600 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 bg-transparent'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Steps Description */}
              <div className="bg-slate-50/50 rounded-2xl p-5 border border-slate-100">
                {installActiveTab === 'ios' && (
                  <div className="space-y-4">
                    <p className="text-xs text-teal-600 bg-teal-50 px-3 py-1.5 rounded-lg font-bold border border-teal-100/50 inline-block">
                      Dành cho trình duyệt Safari trên iOS
                    </p>
                    <div className="space-y-3.5 text-xs text-slate-600 leading-relaxed">
                      <div className="flex gap-3">
                        <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">
                          1
                        </span>
                        <p>
                          Mở cổng này bằng trình duyệt <strong className="text-slate-800">Safari</strong> trên
                          iPhone/iPad của bạn.
                        </p>
                      </div>
                      <div className="flex gap-3">
                        <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">
                          2
                        </span>
                        <p>
                          Nhấp vào nút <strong className="text-slate-800">Chia sẻ</strong>{' '}
                          <ArrowUpFromLine className="w-4 h-4 text-sky-500 inline mx-0.5" /> ở thanh công cụ dưới màn hình.
                        </p>
                      </div>
                      <div className="flex gap-3">
                        <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">
                          3
                        </span>
                        <p>
                          Cuộn xuống và chọn{' '}
                          <strong className="text-slate-800">"Thêm vào MH chính" (Add to Home Screen)</strong>{' '}
                          <Plus className="w-4 h-4 text-slate-700 inline mx-0.5 bg-slate-200 rounded p-0.5" />.
                        </p>
                      </div>
                      <div className="flex gap-3">
                        <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">
                          4
                        </span>
                        <p>
                          Chọn <strong className="text-slate-800">"Thêm" (Add)</strong> ở góc trên bên phải để hoàn tất
                          ghim ứng dụng.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {installActiveTab === 'android' && (
                  <div className="space-y-4">
                    <p className="text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg font-bold border border-emerald-100/50 inline-block">
                      Dành cho trình duyệt Chrome trên Android
                    </p>
                    <div className="space-y-3.5 text-xs text-slate-600 leading-relaxed">
                      <div className="flex gap-3">
                        <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">
                          1
                        </span>
                        <p>
                          Mở cổng bằng trình duyệt <strong className="text-slate-800">Chrome</strong> trên điện thoại
                          Android của bạn.
                        </p>
                      </div>
                      <div className="flex gap-3">
                        <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">
                          2
                        </span>
                        <p>
                          Nhấp vào biểu tượng <strong className="text-slate-800">3 dấu chấm</strong>{' '}
                          <MoreVertical className="w-4 h-4 text-slate-600 inline mx-0.5" /> ở góc phải phía trên.
                        </p>
                      </div>
                      <div className="flex gap-3">
                        <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">
                          3
                        </span>
                        <p>
                          Chọn <strong className="text-slate-800">"Thêm vào Màn hình chính"</strong> hoặc{' '}
                          <strong className="text-slate-800">"Cài đặt ứng dụng"</strong>{' '}
                          <Download className="w-4 h-4 text-slate-600 inline mx-0.5" />.
                        </p>
                      </div>
                      <div className="flex gap-3">
                        <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">
                          4
                        </span>
                        <p>
                          Nhấn <strong className="text-slate-800">Xác nhận / Cài đặt</strong> để hệ thống tự động ghim
                          biểu tượng ra màn hình.
                        </p>
                      </div>
                    </div>

                    {deferredPrompt && (
                      <div className="pt-3 border-t border-slate-100 flex justify-center">
                        <button
                          onClick={() => {
                            onClose();
                            onTriggerInstall();
                          }}
                          className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-sky-500 to-teal-500 text-white font-bold rounded-xl text-xs shadow-md shadow-sky-500/10 hover:shadow-lg transition-all border-none cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Cài đặt nhanh tự động ngay
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {installActiveTab === 'desktop' && (
                  <div className="space-y-4">
                    <p className="text-xs text-sky-700 bg-sky-50 px-3 py-1.5 rounded-lg font-bold border border-sky-100/50 inline-block">
                      Dành cho máy tính (Chrome, Edge, Cốc Cốc)
                    </p>
                    <div className="space-y-3.5 text-xs text-slate-600 leading-relaxed">
                      <div className="flex gap-3">
                        <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">
                          1
                        </span>
                        <p>
                          Click biểu tượng <strong className="text-slate-800">Cài đặt ứng dụng</strong> (hình chiếc máy
                          tính có mũi tên tải xuống) trên thanh địa chỉ.
                        </p>
                      </div>
                      <div className="flex gap-3">
                        <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">
                          2
                        </span>
                        <p>
                          Hoặc nhấp vào <strong className="text-slate-800">3 dấu chấm cài đặt</strong> ở góc trên bên
                          phải trình duyệt.
                        </p>
                      </div>
                      <div className="flex gap-3">
                        <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">
                          3
                        </span>
                        <p>
                          Chọn <strong className="text-slate-800">"Lưu và chia sẻ" (Save and Share)</strong> &gt;{' '}
                          <strong className="text-slate-800">"Cài đặt ứng dụng TutorFlow..."</strong>.
                        </p>
                      </div>
                      <div className="flex gap-3">
                        <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 font-bold flex items-center justify-center shrink-0">
                          4
                        </span>
                        <p>
                          Bấm nút <strong className="text-slate-800">Cài đặt (Install)</strong> trong popup hiện ra.
                        </p>
                      </div>
                    </div>

                    {deferredPrompt && (
                      <div className="pt-3 border-t border-slate-100 flex justify-center">
                        <button
                          onClick={() => {
                            onClose();
                            onTriggerInstall();
                          }}
                          className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-sky-500 to-teal-500 text-white font-bold rounded-xl text-xs shadow-md shadow-sky-500/10 hover:shadow-lg transition-all border-none cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Cài đặt nhanh tự động ngay
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Direct Portal Link Verification Box */}
              <div className="p-3.5 bg-emerald-50/80 rounded-2xl border border-emerald-200/80 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    Đã định tuyến thẳng vào Cổng Học Viên của {studentFullName || 'bạn'}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(await currentShareLink(tutorId,studentId));
                        toast.success('Đã sao chép liên kết riêng. Chỉ chia sẻ với người được phép.');
                      } catch { toast.error('Không thể sao chép liên kết.'); }
                    }}
                    className="px-2.5 py-1 bg-white hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                  >
                    <Copy className="w-3 h-3" />
                    Chép link
                  </button>
                </div>
                <p className="text-[11px] text-emerald-700/90 leading-relaxed font-medium">
                  Nếu trước đây bạn từng ghim ứng dụng nhưng bị mở ra trang giới thiệu chung, hãy{' '}
                  <strong>xoá biểu tượng cũ</strong> ngoài màn hình chính và thực hiện ghim lại ngay tại màn hình này.
                </p>
              </div>

              {/* Additional advice */}
              <div className="p-4 bg-sky-50/40 rounded-2xl border border-sky-100/50 flex gap-3 text-xs text-sky-800">
                <Sparkles className="w-5 h-5 text-sky-500 shrink-0" />
                <p className="leading-relaxed">
                  Sau khi ghim, mỗi lần chạm vào biểu tượng ngoài màn hình chính sẽ mở thẳng vào{' '}
                  <strong className="text-sky-900">
                    Trang chủ Học viên ({studentFullName || 'Cổng Học Viên'})
                  </strong>
                  !
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl transition-all cursor-pointer border-none"
              >
                Đã hiểu
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
