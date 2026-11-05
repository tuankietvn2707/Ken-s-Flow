import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check } from 'lucide-react';

interface DataSyncSplashProps {
  progress: number; // Target progress from data sync (0 to 100)
  statusText?: string;
  subtitle?: string;
  mode?: 'tutor' | 'student' | 'client';
  onComplete?: () => void;
}

export const DataSyncSplash: React.FC<DataSyncSplashProps> = ({
  progress,
  subtitle = 'Intelligent Tutoring & Financial Workspace',
  mode = 'tutor',
  onComplete,
}) => {
  // Smooth 60fps monotonic progress value (never jumps backward or flickers)
  const [smoothProgress, setSmoothProgress] = useState<number>(0);
  const currentProgressRef = useRef<number>(0);
  const targetProgressRef = useRef<number>(Math.max(8, progress));
  const completedCalledRef = useRef<boolean>(false);

  // Keep target monotonic
  useEffect(() => {
    targetProgressRef.current = Math.max(targetProgressRef.current, Math.min(100, progress));
  }, [progress]);

  // 60fps Apple-grade smooth interpolation loop (prevents instant 10% -> 100% flash)
  useEffect(() => {
    let rafId: number;
    let lastTimestamp = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(64, now - lastTimestamp);
      lastTimestamp = now;

      const current = currentProgressRef.current;
      const target = targetProgressRef.current;

      if (current < target) {
        // Apple-style damped velocity: glides smoothly, taking ~1.4s minimum for a full 0->100 sweep
        const distance = target - current;
        const baseSpeed = target >= 100 ? Math.max(0.065, distance * 0.0042) : Math.max(0.025, distance * 0.0028);
        const next = Math.min(target, current + baseSpeed * dt);
        currentProgressRef.current = next;
        setSmoothProgress(Math.round(next));
      }

      if (currentProgressRef.current >= 99.6 && target >= 100) {
        currentProgressRef.current = 100;
        setSmoothProgress(100);
        if (!completedCalledRef.current) {
          completedCalledRef.current = true;
          if (onComplete) {
            onComplete();
          }
        }
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onComplete]);

  const isComplete = smoothProgress >= 100;

  // Derive calm, debounced phase label from smoothProgress so text never flickers rapidly
  const phaseInfo = React.useMemo(() => {
    if (smoothProgress >= 100) {
      return {
        key: 'done',
        title: 'Đồng bộ hoàn tất 100%',
        detail: 'Không gian làm việc của bạn đã sẵn sàng',
      };
    }
    if (mode === 'student') {
      if (smoothProgress < 35) {
        return {
          key: 's1',
          title: 'Đang kết nối Cổng Học Viên',
          detail: 'Xác thực hồ sơ & lộ trình cá nhân hóa',
        };
      }
      if (smoothProgress < 72) {
        return {
          key: 's2',
          title: 'Đang đồng bộ Lịch học & Bài tập',
          detail: 'Tải dữ liệu buổi học, tài liệu & câu hỏi Quiz',
        };
      }
      return {
        key: 's3',
        title: 'Đang hoàn tất Học phí & Thông báo',
        detail: 'Kiểm tra trạng thái thanh toán thời gian thực',
      };
    }

    if (mode === 'client') {
      if (smoothProgress < 45) {
        return {
          key: 'c1',
          title: 'Đang kết nối Cổng Đối Tác',
          detail: 'Xác thực thông tin & hồ sơ dịch vụ',
        };
      }
      return {
        key: 'c2',
        title: 'Đang đồng bộ Dịch vụ & Thanh toán',
        detail: 'Cập nhật lịch sử bài giải & biên lai mới nhất',
      };
    }

    // Tutor mode
    if (smoothProgress < 30) {
      return {
        key: 't1',
        title: 'Đang khởi tạo không gian TutorFlow',
        detail: 'Thiết lập kết nối bảo mật đám mây',
      };
    }
    if (smoothProgress < 62) {
      return {
        key: 't2',
        title: 'Đang đồng bộ Học viên & Lớp học',
        detail: 'Cập nhật danh sách nhóm, lịch dạy & bài tập',
      };
    }
    if (smoothProgress < 88) {
      return {
        key: 't3',
        title: 'Đang đồng bộ Tài chính & Sổ quỹ',
        detail: 'Đối soát học phí, bảng lương & lịch sử giao dịch',
      };
    }
    return {
      key: 't4',
      title: 'Đang hoàn tất đồng bộ dữ liệu',
      detail: 'Tối ưu hóa giao diện trước khi mở ứng dụng',
    };
  }, [
    mode,
    smoothProgress >= 100
      ? 4
      : smoothProgress >= 88
      ? 3
      : smoothProgress >= 62
      ? 2
      : smoothProgress >= 35
      ? 1
      : 0,
  ]);

  const milestones =
    mode === 'student'
      ? [
          { label: 'Hồ sơ', at: 25 },
          { label: 'Lịch học', at: 50 },
          { label: 'Bài tập', at: 75 },
          { label: 'Học phí', at: 100 },
        ]
      : mode === 'client'
      ? [
          { label: 'Đối tác', at: 30 },
          { label: 'Dịch vụ', at: 65 },
          { label: 'Thanh toán', at: 100 },
        ]
      : [
          { label: 'Bảo mật', at: 25 },
          { label: 'Học viên', at: 50 },
          { label: 'Lớp học', at: 75 },
          { label: 'Tài chính', at: 100 },
        ];

  // SVG circle circumference for the orbital progress ring around the Apple squircle logo
  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (smoothProgress / 100) * ringCircumference;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        scale: 1.045,
        filter: 'blur(18px)',
      }}
      transition={{
        duration: 0.75,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="fixed inset-0 min-h-screen flex items-center justify-center bg-[#FBFBFD] z-[9999] overflow-hidden p-6 select-none"
      style={{
        fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Plus Jakarta Sans', 'Inter', sans-serif",
        WebkitFontSmoothing: 'antialiased',
      }}
    >
      {/* === APPLE KEYNOTE AURORA AMBIENT BACKDROP (GPU-accelerated) === */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Soft Daylight Mesh Grid */}
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.16), transparent 55%), radial-gradient(circle at 85% 80%, rgba(99, 102, 241, 0.12), transparent 50%), radial-gradient(circle at 15% 75%, rgba(16, 185, 129, 0.12), transparent 50%)',
          }}
        />

        {/* Breathing Aurora Orb 1 - Apple Cyan/Blue */}
        <motion.div
          animate={{
            x: [0, 35, -20, 0],
            y: [0, -25, 15, 0],
            scale: [1, 1.08, 0.96, 1],
          }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-32 left-1/2 -translate-x-1/2 w-[520px] h-[520px] rounded-full bg-gradient-to-tr from-sky-300/25 via-blue-400/20 to-indigo-300/20 blur-[90px] will-change-transform"
        />

        {/* Breathing Aurora Orb 2 - Apple Intelligence Violet/Rose */}
        <motion.div
          animate={{
            x: [0, -30, 25, 0],
            y: [0, 20, -20, 0],
            scale: [1, 0.94, 1.06, 1],
          }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-40 left-1/2 -translate-x-1/3 w-[480px] h-[480px] rounded-full bg-gradient-to-tr from-indigo-300/20 via-purple-300/15 to-emerald-300/20 blur-[95px] will-change-transform"
        />
      </div>

      {/* === CENTER APPLE KEYNOTE STAGE === */}
      <div className="relative z-10 w-full max-w-[420px] flex flex-col items-center">
        {/* 1. Orbital Halo + Glassmorphic Apple Squircle Emblem */}
        <motion.div
          initial={{ opacity: 0, scale: 0.84, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="relative flex items-center justify-center w-32 h-32 mb-5"
        >
          {/* Outer Subtle Pulse Halo */}
          <motion.div
            animate={
              isComplete
                ? { scale: [1, 1.22, 1.12], opacity: [0.5, 0.8, 0] }
                : { scale: [0.96, 1.06, 0.96], opacity: [0.25, 0.45, 0.25] }
            }
            transition={{
              duration: isComplete ? 0.65 : 3.5,
              repeat: isComplete ? 0 : Infinity,
              ease: 'easeInOut',
            }}
            className="absolute inset-1 rounded-full bg-gradient-to-tr from-sky-400/30 via-indigo-400/25 to-emerald-400/30 blur-xl"
          />

          {/* SVG Precision Orbital Progress Ring */}
          <svg className="absolute inset-0 w-32 h-32 -rotate-90" viewBox="0 0 128 128">
            <defs>
              <linearGradient id="appleRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#007AFF" />
                <stop offset="50%" stopColor="#5856D6" />
                <stop offset="100%" stopColor="#34C759" />
              </linearGradient>
            </defs>
            {/* Track Circle */}
            <circle
              cx="64"
              cy="64"
              r={ringRadius}
              fill="none"
              stroke="rgba(148, 163, 184, 0.14)"
              strokeWidth="2.5"
            />
            {/* Animated Progress Arc */}
            <circle
              cx="64"
              cy="64"
              r={ringRadius}
              fill="none"
              stroke="url(#appleRingGrad)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              style={{
                transition: 'stroke-dashoffset 120ms linear',
              }}
            />
          </svg>

          {/* Center Apple Squircle Icon Container */}
          <motion.div
            animate={
              isComplete
                ? { scale: [1, 1.06, 1] }
                : { y: [0, -2.5, 0] }
            }
            transition={{
              duration: isComplete ? 0.45 : 4,
              repeat: isComplete ? 0 : Infinity,
              ease: 'easeInOut',
            }}
            className="relative w-20 h-20 rounded-[24px] bg-white/95 backdrop-blur-xl shadow-[0_18px_40px_-10px_rgba(0,122,255,0.22),0_0_0_1px_rgba(255,255,255,0.9)_inset] border border-slate-200/70 flex items-center justify-center overflow-hidden"
          >
            {/* Subtle Specular Sheen Sweep */}
            <motion.div
              animate={{ x: ['-140%', '220%'] }}
              transition={{ duration: 2.8, repeat: Infinity, repeatDelay: 1.2, ease: 'easeInOut' }}
              className="absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-white/70 to-transparent -skew-x-12 pointer-events-none"
            />
            <img
              src="/icon.svg"
              alt="TutorFlow"
              className="w-13 h-13 rounded-[16px] object-contain relative z-10"
            />
          </motion.div>
        </motion.div>

        {/* 2. Iconic Apple "Hello"-Style Calligraphic Reveal & Shimmer Title */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-7 relative"
        >
          <div className="relative inline-flex items-center justify-center py-1 px-4">
            {/* Base Ghost Calligraphy */}
            <span
              className="text-5xl sm:text-6xl font-bold text-slate-200/70 select-none leading-relaxed"
              style={{ fontFamily: "'Dancing Script', cursive" }}
            >
              TutorFlow
            </span>

            {/* Progressive Calligraphic Ink Reveal */}
            <div
              className="absolute inset-0 py-1 px-4 overflow-hidden pointer-events-none"
              style={{
                clipPath: `inset(0 ${Math.max(0, 100 - Math.min(100, smoothProgress * 1.15))}% 0 0)`,
                transition: 'clip-path 90ms linear',
              }}
            >
              <span
                className="text-5xl sm:text-6xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-[#007AFF] via-[#5856D6] to-[#00C7BE] select-none leading-relaxed"
                style={{ fontFamily: "'Dancing Script', cursive" }}
              >
                TutorFlow
              </span>
            </div>
          </div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.25 }}
            className="text-[11px] font-semibold tracking-[0.2em] uppercase text-slate-400 mt-0.5"
          >
            {subtitle}
          </motion.p>
        </motion.div>

        {/* 3. Frosted Glass Apple Keynote Telemetry Capsule */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="w-full rounded-[28px] bg-white/80 backdrop-blur-2xl border border-slate-200/80 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.07),0_1px_0_0_rgba(255,255,255,0.9)_inset] p-5"
        >
          {/* Status Header Row with Crossfading Phase Text */}
          <div className="flex items-center justify-between gap-4 mb-3.5">
            <div className="min-w-0 flex-1 h-10 flex flex-col justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={phaseInfo.key}
                  initial={{ opacity: 0, y: 5, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -5, filter: 'blur(4px)' }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="text-[13px] font-bold text-slate-800 tracking-tight truncate">
                    {phaseInfo.title}
                  </div>
                  <div className="text-[11px] font-medium text-slate-400 truncate mt-0.5">
                    {phaseInfo.detail}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Tabular Percentage Counter */}
            <div className="shrink-0 text-right">
              <div
                className={`text-2xl font-extrabold tabular-nums tracking-tight transition-colors duration-500 ${
                  isComplete
                    ? 'text-[#34C759]'
                    : 'bg-clip-text text-transparent bg-gradient-to-r from-[#007AFF] to-[#5856D6]'
                }`}
              >
                {smoothProgress}%
              </div>
            </div>
          </div>

          {/* Ultra-Sleek Apple Luminous Progress Bar */}
          <div className="relative w-full h-2 bg-slate-100/90 rounded-full overflow-hidden mb-4">
            <div
              className={`h-full rounded-full transition-colors duration-500 relative ${
                isComplete
                  ? 'bg-gradient-to-r from-[#34C759] to-[#30D158]'
                  : 'bg-gradient-to-r from-[#007AFF] via-[#5856D6] to-[#00C7BE]'
              }`}
              style={{
                width: `${smoothProgress}%`,
                transition: 'width 80ms linear',
              }}
            >
              {/* Travelling Shimmer Highlight */}
              <motion.div
                animate={{ x: ['-100%', '200%'] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent"
              />
            </div>
          </div>

          {/* Minimalist Milestone Pills */}
          <div className="flex items-center justify-between gap-1.5 pt-0.5">
            {milestones.map((m, idx) => {
              const prevAt = idx === 0 ? 0 : milestones[idx - 1].at;
              const done = smoothProgress >= m.at;
              const active = !done && smoothProgress >= prevAt;

              return (
                <div
                  key={m.label}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-all duration-300"
                  style={{
                    backgroundColor: done
                      ? 'rgba(52, 199, 89, 0.1)'
                      : active
                      ? 'rgba(0, 122, 255, 0.08)'
                      : 'transparent',
                  }}
                >
                  <div
                    className={`w-3.5 h-3.5 rounded-full flex items-center justify-center transition-all duration-300 ${
                      done
                        ? 'bg-[#34C759] text-white scale-100'
                        : active
                        ? 'bg-[#007AFF] text-white animate-pulse'
                        : 'bg-slate-200 text-transparent'
                    }`}
                  >
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </div>
                  <span
                    className={`text-[11px] font-semibold tracking-tight transition-colors duration-300 ${
                      done
                        ? 'text-emerald-700'
                        : active
                        ? 'text-[#007AFF]'
                        : 'text-slate-400'
                    }`}
                  >
                    {m.label}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};
