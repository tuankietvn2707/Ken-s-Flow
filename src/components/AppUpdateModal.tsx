import { CURRENT_APP_VERSION } from '../appVersion';
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, RefreshCw, Send, Check, X, ShieldAlert, AlertCircle, Info, Rocket } from 'lucide-react';
import { db } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';
import { toast } from 'sonner';
import { soundEffects } from '../utils/soundEffects';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentVersion?: string;
  tutorId?: string;
}

export { CURRENT_APP_VERSION };

const getNextAppVersion = (ver: string) => {
  const clean = ver.replace(/^v/i, '').trim().split('.').map(n => parseInt(n, 10) || 0);
  let [major, minor, patch] = clean;
  patch = (patch || 0) + 1;
  if (patch > 9) {
    minor = (minor || 0) + 1;
    patch = 0;
  }
  return `v${major || 1}.${minor || 0}.${patch}`;
};

export function AppUpdateModal({ isOpen, onClose, currentVersion = CURRENT_APP_VERSION, tutorId }: Props) {
  const [version, setVersion] = useState<string>(() => getNextAppVersion(currentVersion));
  const [title, setTitle] = useState<string>('Đã có bản cập nhật ứng dụng mới!');
  const [changelog, setChangelog] = useState<string>(
    `- Nâng cấp màn hình Intro Loading theo phong cách Apple Keynote tinh tế, mượt mà 60fps và khắc phục triệt để hiện tượng giật chớp khi khởi động.\n- Đảm bảo 100% dữ liệu học viên, lớp học, bài tập và tài chính đồng bộ hoàn tất trước khi chuyển cảnh vào ứng dụng.\n- Làm mới giao diện Phiếu xác nhận thu học phí (Receipt Bill) theo phong cách Duolingo.`
  );
  const [isMandatory, setIsMandatory] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSendUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!version.trim()) {
      toast.error('Vui lòng nhập số phiên bản (Ví dụ: v1.27.9)');
      return;
    }
    if (!title.trim() || !changelog.trim()) {
      toast.error('Vui lòng điền tiêu đề và nội dung nâng cấp');
      return;
    }

    setIsSubmitting(true);
    soundEffects.playClick();

    const updatePayload = {
      id: `update_${Date.now()}`,
      version: version.trim(),
      title: title.trim(),
      changelog: changelog.trim(),
      isMandatory,
      timestamp: new Date().toISOString(),
      sender: 'Giáo viên TutorFlow'
    };

    try {
      // 1. Save to Firestore if tutorId is available
      if (tutorId) {
        await setDoc(doc(db, `users/${tutorId}/system/app_update`), updatePayload);
      }
      // Also save to root system doc for fallback
      await setDoc(doc(db, 'system/app_update'), updatePayload).catch(() => {});

      // 2. Broadcast via localStorage & BroadcastChannel for local active tabs
      localStorage.setItem('tutorflow_app_update_signal', JSON.stringify(updatePayload));
      
      try {
        const bc = new BroadcastChannel('tutorflow_app_update_channel');
        bc.postMessage(updatePayload);
        bc.close();
      } catch (err) {}

      // Fire custom event
      window.dispatchEvent(new CustomEvent('tutorflow_app_update', { detail: updatePayload }));

      soundEffects.playSuccess();
      toast.success(`Đã phát hành thông báo nâng cấp ${version} tới toàn bộ học viên!`);
      onClose();
    } catch (err) {
      console.error('Error sending app update notification:', err);
      toast.error('Không thể gửi thông báo qua Server. Đã phát hành theo tín hiệu nội bộ!');
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-md z-[10000] flex items-center justify-center p-4 overflow-y-auto">
        <motion.div
          initial={{ scale: 0.9, y: 20, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.9, y: 20, opacity: 0 }}
          transition={{ type: "spring", duration: 0.4 }}
          className="bg-white rounded-[32px] max-w-lg w-full p-6 sm:p-8 relative border border-slate-100 shadow-2xl overflow-hidden text-slate-800 my-auto"
        >
          {/* Top Decorative Banner */}
          <div className="absolute top-0 left-0 right-0 h-3 bg-gradient-to-r from-sky-400 via-indigo-500 to-amber-400" />

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer border-none"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-sky-500/30">
              <Rocket className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-black tracking-widest uppercase text-sky-600 bg-sky-50 px-2.5 py-0.5 rounded-full border border-sky-200">
                Release Manager
              </span>
              <h3 className="text-xl font-black text-slate-900 tracking-tight">Tạo Thông Báo Cập Nhật App</h3>
            </div>
          </div>

          <form onSubmit={handleSendUpdate} className="space-y-4">
            {/* Version Input */}
            <div>
              <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-1">
                Số Phiên Bản Cập Nhật
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  placeholder="Ví dụ: v1.18.7"
                  className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 font-bold text-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition-all"
                  required
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-sky-600 bg-sky-50 px-2 py-1 rounded-lg">
                  Hiện tại: {currentVersion}
                </span>
              </div>
            </div>

            {/* Title Input */}
            <div>
              <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-1">
                Tiêu Đề Thông Báo
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nhập tiêu đề thông báo ngắn gọn..."
                className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 font-bold text-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition-all"
                required
              />
            </div>

            {/* Changelog Textarea */}
            <div>
              <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-1">
                Nội Dung / Chi Tiết Nâng Cấp (Changelog)
              </label>
              <textarea
                rows={4}
                value={changelog}
                onChange={(e) => setChangelog(e.target.value)}
                placeholder="Nhập từng dòng danh sách cải tiến..."
                className="w-full p-4 rounded-2xl border-2 border-slate-200 font-medium text-sm text-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none transition-all leading-relaxed"
                required
              />
            </div>

            {/* Mandatory Toggle */}
            <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-5 h-5 text-amber-500" />
                <div>
                  <p className="text-xs font-black text-slate-800">Yêu cầu học viên cập nhật ngay</p>
                  <p className="text-[11px] text-slate-500">Bật tính năng này để hiện bảng thông báo bắt buộc</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={isMandatory}
                onChange={(e) => setIsMandatory(e.target.checked)}
                className="w-5 h-5 accent-sky-600 rounded cursor-pointer"
              />
            </div>

            {/* Preview Hint */}
            <div className="p-3 bg-sky-50/70 border border-sky-100 rounded-2xl flex items-start gap-2.5 text-xs text-sky-900 font-medium leading-normal">
              <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              <span>Khi bạn bấm "Gửi Thông Báo", giao diện của tất cả học viên đang mở sẽ lập tức hiện bảng thông báo nâng cấp kèm nút làm mới ứng dụng.</span>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 bg-gradient-to-r from-sky-500 via-indigo-600 to-sky-600 hover:from-sky-600 hover:to-indigo-700 text-white font-black text-sm uppercase tracking-wider rounded-2xl shadow-lg shadow-sky-500/25 border-b-4 border-indigo-800 active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>Đang phát hành...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    <span>GỬI THÔNG BÁO CẬP NHẬT TỚI HỌC VIÊN</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body
  );
}
