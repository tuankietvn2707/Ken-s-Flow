import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Rocket, Sparkles, RefreshCw, CheckCircle2, ArrowRight, ShieldCheck, Zap } from 'lucide-react';
import { db } from '../../firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { soundEffects } from '../../utils/soundEffects';

interface Props {
  tutorId?: string;
  currentAppVersion?: string;
}

export interface AppUpdateData {
  id: string;
  version: string;
  title: string;
  changelog: string;
  isMandatory: boolean;
  timestamp: string;
  sender?: string;
}

export function StudentAppUpdateBanner({ tutorId, currentAppVersion = 'v1.27.9' }: Props) {
  const [updateData, setUpdateData] = useState<AppUpdateData | null>(null);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const [showModal, setShowModal] = useState<boolean>(false);

  // Helper to compare semver versions e.g. "v1.19.4" vs "v1.19.2"
  const isNewerVersion = (incomingVer: string, currentVer: string): boolean => {
    if (!incomingVer || !currentVer) return false;
    const clean = (v: string) => v.replace(/^v/i, '').trim().split('.').map(n => parseInt(n, 10) || 0);
    const inc = clean(incomingVer);
    const cur = clean(currentVer);
    
    for (let i = 0; i < Math.max(inc.length, cur.length); i++) {
      const a = inc[i] || 0;
      const b = cur[i] || 0;
      if (a > b) return true;
      if (a < b) return false;
    }
    return false; // Equal or older
  };

  // Check if this specific update notification was already dismissed/applied locally or is older/equal to current version
  const isAlreadyApplied = (update: AppUpdateData) => {
    try {
      // 1. If incoming version is not strictly newer than current app version, skip modal
      if (!isNewerVersion(update.version, currentAppVersion)) {
        return true;
      }

      // 2. Check if this update ID was dismissed or applied in localStorage
      const dismissedId = localStorage.getItem('tutorflow_dismissed_update_id');
      if (update.id && dismissedId === update.id) return true;

      const appliedVersion = localStorage.getItem('tutorflow_applied_version');
      if (appliedVersion && !isNewerVersion(update.version, appliedVersion)) {
        return true;
      }
    } catch (e) {}
    return false;
  };

  const processIncomingUpdate = (data: AppUpdateData) => {
    console.log('StudentAppUpdateBanner received update:', data);
    if (!data || !data.version) {
      console.log('Update rejected: missing version');
      return;
    }
    if (!isAlreadyApplied(data)) {
      console.log('Update is new, showing modal');
      setUpdateData(data);
      setShowModal(true);
      soundEffects.playSuccess();
    } else {
      console.log('Update was already applied/dismissed');
    }
  };

  useEffect(() => {
    // 1. Listen via Firestore document
    let unsubscribeUser: (() => void) | null = null;
    let unsubscribeRoot: (() => void) | null = null;

    if (tutorId) {
      try {
        const userRef = doc(db, `users/${tutorId}/system/app_update`);
        unsubscribeUser = onSnapshot(userRef, (snap) => {
          if (snap.exists()) {
            processIncomingUpdate(snap.data() as AppUpdateData);
          }
        }, (err) => console.log('Firestore user app_update snapshot error:', err));
      } catch (e) {}
    }

    try {
      const rootRef = doc(db, 'system/app_update');
      unsubscribeRoot = onSnapshot(rootRef, (snap) => {
        if (snap.exists()) {
          processIncomingUpdate(snap.data() as AppUpdateData);
        }
      }, (err) => console.log('Firestore root app_update snapshot error:', err));
    } catch (e) {}

    // 2. Listen via Local Storage signal
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'tutorflow_app_update_signal' && e.newValue) {
        try {
          const data = JSON.parse(e.newValue);
          processIncomingUpdate(data);
        } catch (err) {}
      }
    };
    window.addEventListener('storage', handleStorageChange);

    // 3. Listen via Custom Window Event
    const handleCustomEvent = (e: any) => {
      if (e.detail) {
        processIncomingUpdate(e.detail);
      }
    };
    window.addEventListener('tutorflow_app_update', handleCustomEvent);

    // 4. Listen via BroadcastChannel
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('tutorflow_app_update_channel');
      bc.onmessage = (e) => {
        if (e.data) processIncomingUpdate(e.data);
      };
    } catch (err) {}

    // Check localStorage on mount in case an update signal was set recently
    try {
      const savedSignal = localStorage.getItem('tutorflow_app_update_signal');
      if (savedSignal) {
        processIncomingUpdate(JSON.parse(savedSignal));
      }
    } catch (e) {}

    return () => {
      if (unsubscribeUser) unsubscribeUser();
      if (unsubscribeRoot) unsubscribeRoot();
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('tutorflow_app_update', handleCustomEvent);
      if (bc) bc.close();
    };
  }, [tutorId]);

  const handlePerformUpdate = () => {
    if (!updateData) return;
    setIsUpdating(true);
    soundEffects.playSuccess();

    // Save applied status
    try {
      localStorage.setItem('tutorflow_applied_version', updateData.version);
      localStorage.setItem('tutorflow_dismissed_update_id', updateData.id);
    } catch (e) {}

    // Reload window after brief animation to fetch latest app bundle
    setTimeout(() => {
      if ('caches' in window) {
        caches.keys().then((names) => {
          names.forEach((name) => caches.delete(name));
        }).catch(() => {});
      }
      window.location.reload();
    }, 1200);
  };

  const handleDismissOptional = () => {
    if (updateData) {
      try {
        localStorage.setItem('tutorflow_dismissed_update_id', updateData.id);
      } catch (e) {}
    }
    setShowModal(false);
  };

  const changelogList = updateData?.changelog
    ? updateData.changelog.split('\n').filter(line => line.trim().length > 0)
    : [];

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {showModal && updateData && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-slate-950/85 backdrop-blur-lg z-[100000] flex items-center justify-center p-4 overflow-y-auto"
        >
        <motion.div
          initial={{ scale: 0.8, y: 30, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.8, y: 20, opacity: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 22 }}
          className="bg-gradient-to-b from-slate-900 via-slate-800 to-indigo-950 text-white rounded-[36px] max-w-lg w-full p-6 sm:p-9 relative border-4 border-sky-400 shadow-[0_0_90px_rgba(56,189,248,0.4)] overflow-hidden text-center"
        >
          {/* Background glowing particles */}
          <div className="absolute -top-16 -left-16 w-52 h-52 bg-sky-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -right-16 w-52 h-52 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

          {/* Animated Header Badge */}
          <div className="relative z-10 flex flex-col items-center justify-center">
            <motion.div
              animate={{ scale: [1, 1.1, 1], rotate: [0, 4, -4, 0] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-sky-400 via-indigo-500 to-amber-400 p-1 shadow-2xl shadow-sky-500/40 flex items-center justify-center mb-4 border-2 border-white/40"
            >
              <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center text-sky-400">
                <Rocket className="w-10 h-10 sm:w-12 sm:h-12 stroke-[2.2]" />
              </div>
            </motion.div>

            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-sky-400/20 border border-sky-400/60 text-sky-300 text-xs font-black uppercase tracking-widest mb-2 shadow-sm">
              <Sparkles className="w-3.5 h-3.5 fill-sky-300" />
              Phiên bản mới {updateData.version}
            </span>

            <h3 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-sky-100 to-sky-300 tracking-tight leading-tight mb-2">
              {updateData.title || 'THÔNG BÁO CẬP NHẬT ỨNG DỤNG'}
            </h3>

            <p className="text-xs sm:text-sm text-slate-300 font-medium mb-5 max-w-sm">
              Giáo viên vừa phát hành phiên bản nâng cấp giao diện và tính năng mới nhất cho Cổng Học Viên!
            </p>

            {/* Changelog List Card */}
            <div className="w-full bg-slate-800/80 backdrop-blur-md border border-slate-700/80 p-4 rounded-2xl text-left space-y-2 mb-6 shadow-inner text-xs sm:text-sm">
              <p className="text-[11px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5 mb-2">
                <Zap className="w-3.5 h-3.5 fill-amber-300" />
                Điểm nổi bật trong bản nâng cấp:
              </p>
              {changelogList.map((item, idx) => (
                <div key={idx} className="flex items-start gap-2 text-slate-200 font-medium leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5 stroke-[2.5]" />
                  <span>{item.replace(/^- /, '')}</span>
                </div>
              ))}
            </div>

            {/* Action Buttons */}
            <div className="w-full space-y-3">
              <button
                type="button"
                onClick={handlePerformUpdate}
                disabled={isUpdating}
                className="w-full py-4 bg-gradient-to-r from-sky-400 via-sky-500 to-indigo-600 hover:from-sky-300 hover:to-indigo-500 text-white font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl shadow-sky-500/30 border-2 border-sky-300 border-b-4 border-b-indigo-800 active:border-b-2 active:translate-y-1 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                {isUpdating ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>ĐANG ĐỒNG BỘ BẢN MỚI...</span>
                  </>
                ) : (
                  <>
                    <span>CẬP NHẬT VÀ LÀM MỚI NGAY</span>
                    <ArrowRight className="w-5 h-5 stroke-[3]" />
                  </>
                )}
              </button>

              {!updateData.isMandatory && !isUpdating && (
                <button
                  type="button"
                  onClick={handleDismissOptional}
                  className="text-xs text-slate-400 hover:text-slate-200 font-bold transition-colors cursor-pointer py-1 block w-full"
                >
                  Để sau (Tiếp tục phiên bản hiện tại)
                </button>
              )}
            </div>

            <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-400 font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Dữ liệu bài tập & tài khoản của bạn được bảo toàn 100%</span>
            </div>
          </div>
        </motion.div>
      </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
