import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Check } from 'lucide-react';
import { toast } from 'sonner';
import { soundEffects } from '../../utils/soundEffects';

export interface ToastData {
  id: string;
  title?: string;
  message: string;
  subText?: string;
  duration?: number;
}

type ToastPhase = 'drop' | 'impact' | 'expand';

// Custom event for global triggering without React Context dependency
const TOAST_EVENT_NAME = 'tutorflow-water-droplet-toast';

let lastToastMessage = '';
let lastToastTimestamp = 0;

export const triggerSuccessToast = (message: string, options?: { title?: string; subText?: string; duration?: number }) => {
  if (typeof window === 'undefined' || !message) return;
  const now = Date.now();
  // Deduplicate identical toasts fired in rapid succession (< 600ms)
  if (lastToastMessage === message && now - lastToastTimestamp < 600) {
    return;
  }
  lastToastMessage = message;
  lastToastTimestamp = now;

  const detail: ToastData = {
    id: `${now}_${Math.random().toString(36).substring(2, 7)}`,
    message,
    title: options?.title,
    subText: options?.subText,
    duration: options?.duration || 3200,
  };
  window.dispatchEvent(new CustomEvent(TOAST_EVENT_NAME, { detail }));
  
  // Audio feedback
  try {
    soundEffects.playSuccess();
  } catch (e) {}
};

// Global interceptor: automatically redirects any sonner toast.success calls
// to the water droplet morphing toast so old rectangle toasts never appear!
if (typeof window !== 'undefined' && toast && typeof toast.success === 'function') {
  toast.success = ((message: any, options?: any) => {
    const text = typeof message === 'string' ? message : (message?.toString?.() || '');
    if (text) {
      triggerSuccessToast(text, {
        title: typeof options?.description === 'string' ? options.description : undefined,
        duration: typeof options?.duration === 'number' ? options.duration : 3200,
      });
    }
    return 'water-droplet-toast';
  }) as any;
}

// Dynamic Island Water Droplet Toast Component
function DropletToastItem({ toast, onDismiss }: { key?: React.Key; toast: ToastData; onDismiss: () => void }) {
  const [phase, setPhase] = useState<ToastPhase>('drop');
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Giai đoạn 1: Giọt nước rơi đàn hồi (0 - 280ms)
    setPhase('drop');

    // Giai đoạn 2: Xoay & nảy dẹt nhẹ khi chạm mặt kính (280ms - 580ms)
    const impactTimer = setTimeout(() => {
      setPhase('impact');
    }, 280);

    // Giai đoạn 3: Bung nở dẻo mềm thành Capsule cao cấp (580ms)
    const expandTimer = setTimeout(() => {
      setPhase('expand');
    }, 580);

    // Giai đoạn 4: Hiển thị 3.2 giây rồi thu nhỏ ngược lại và rút êm lên đỉnh màn hình
    // Tuyệt đối không swap state đột ngột trước khi unmount để tránh nhấp nháy
    const dismissTimer = setTimeout(() => {
      onDismiss();
    }, toast.duration || 3200);

    timerRef.current = dismissTimer;

    return () => {
      clearTimeout(impactTimer);
      clearTimeout(expandTimer);
      clearTimeout(dismissTimer);
    };
  }, [toast, onDismiss]);

  const handleClose = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    onDismiss();
  };

  const isExpanded = phase === 'expand';

  return (
    <motion.div
      initial={{ y: -50, scale: 0.5, opacity: 0 }}
      animate={{
        y: 0,
        opacity: 1,
        scale: 1,
        // Nảy nhẹ dẹt sang 2 bên khi chạm mặt kính ở giai đoạn impact
        scaleX: phase === 'impact' ? [1, 1.15, 0.96, 1] : 1,
        scaleY: phase === 'impact' ? [1, 0.85, 1.04, 1] : 1,
      }}
      exit={{
        // Co nhỏ mượt mà thành chấm tròn rồi rút êm lên mép trên, không filter blur, không nhấp nháy
        y: [0, 2, -45],
        scaleX: [1, 0.45, 0.2],
        scaleY: [1, 0.85, 0.35],
        scale: [1, 0.8, 0.25],
        opacity: [1, 0.95, 0],
        transition: {
          duration: 0.28,
          times: [0, 0.25, 1],
          ease: [0.32, 0.72, 0, 1],
        },
      }}
      transition={{
        y: { type: 'spring', stiffness: 300, damping: 18 },
        scale: { duration: 0.22, ease: 'easeInOut' },
        scaleX: { duration: 0.28, ease: 'easeOut' },
        scaleY: { duration: 0.28, ease: 'easeOut' },
      }}
      style={{
        willChange: 'transform, opacity',
        transformOrigin: '50% 15%',
      }}
      className={`relative overflow-hidden select-none pointer-events-auto transition-[width,min-width,max-width,padding,background-color,border-color,box-shadow] duration-300 ease-out ${
        isExpanded
          ? 'w-auto min-w-[260px] max-w-md rounded-full bg-white/95 backdrop-blur-md border border-emerald-100/90 shadow-2xl shadow-emerald-950/10 px-4 py-2.5 flex items-center gap-3'
          : 'w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20'
      }`}
    >
      {/* Sóng nước lan tỏa trong lúc chạm va đập */}
      {phase === 'impact' && (
        <motion.div
          initial={{ scale: 0.8, opacity: 0.7 }}
          animate={{ scale: 2.0, opacity: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="absolute inset-0 rounded-full border-2 border-emerald-400 pointer-events-none"
        />
      )}

      {/* Giai đoạn 1 & 2: Giọt tròn nhỏ màu xanh ngọc w-10 h-10 */}
      {!isExpanded && (
        <motion.div
          animate={phase === 'impact' ? { rotate: 360 } : { rotate: 0 }}
          transition={{ duration: 0.32, ease: [0.34, 1.4, 0.64, 1] }}
          className="w-full h-full flex items-center justify-center relative shrink-0"
        >
          <Check className="w-5 h-5 text-white stroke-[2.5]" />
        </motion.div>
      )}

      {/* Giai đoạn 3: Morphing bung thành Capsule cao cấp */}
      {isExpanded && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.1, ease: 'easeIn' } }}
          transition={{ duration: 0.18 }}
          className="flex items-center gap-2.5 sm:gap-3 w-full min-w-0"
        >
          {/* Icon tích xanh tròn nhỏ (w-6 h-6 bg-emerald-100 text-emerald-600 rounded-full) */}
          <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
          </div>

          {/* Text: Xuất hiện Fade-in + trượt nhẹ SAU KHI vỏ ngoài đã bung ra (delay ~0.15s) */}
          <motion.div
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ duration: 0.25, delay: 0.15, ease: 'easeOut' }}
            className="flex items-center gap-2 min-w-0 text-left flex-1"
          >
            {/* Dòng chính */}
            <span className="font-medium text-slate-800 text-sm whitespace-nowrap shrink-0">
              {toast.message}
            </span>

            {/* Tên bài học / phụ đề hiển thị mờ hơn bên cạnh hoặc truncate */}
            {toast.subText && (
              <span className="text-xs text-slate-400 font-normal truncate max-w-[130px] sm:max-w-[180px] hidden xs:inline">
                • {toast.subText}
              </span>
            )}
          </motion.div>

          {/* Nút đóng [x] nhỏ mờ ở đuôi */}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Đóng thông báo"
            className="p-1 -mr-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100/80 transition-colors shrink-0 cursor-pointer border-none bg-transparent"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </motion.div>
  );
}

// Global container component to mount at root layout
export function WaterDropletToastContainer() {
  const [activeToast, setActiveToast] = useState<ToastData | null>(null);

  useEffect(() => {
    const handleToastEvent = (e: Event) => {
      const customEvent = e as CustomEvent<ToastData>;
      if (customEvent.detail) {
        setActiveToast(customEvent.detail);
      }
    };

    window.addEventListener(TOAST_EVENT_NAME, handleToastEvent);
    return () => {
      window.removeEventListener(TOAST_EVENT_NAME, handleToastEvent);
    };
  }, []);

  const handleDismiss = useCallback(() => {
    setActiveToast(null);
  }, []);

  return (
    <div
      aria-live="polite"
      className="fixed top-6 left-1/2 -translate-x-1/2 z-[99999] pointer-events-none flex flex-col items-center px-4 w-auto"
    >
      <AnimatePresence mode="wait">
        {activeToast && (
          <DropletToastItem
            key={activeToast.id}
            toast={activeToast}
            onDismiss={handleDismiss}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
