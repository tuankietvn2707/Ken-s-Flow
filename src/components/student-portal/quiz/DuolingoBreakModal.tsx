import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, Sparkles } from 'lucide-react';

interface DuolingoBreakModalProps {
  isOpen: boolean;
  breakMilestone: number;
  breakQuote: string;
  breakCountdown: number;
  onSkipBreak: () => void;
}

export const DuolingoBreakModal: React.FC<DuolingoBreakModalProps> = ({
  isOpen,
  breakMilestone,
  breakQuote,
  breakCountdown,
  onSkipBreak,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-[10000] flex items-center justify-center p-4 overflow-y-auto"
          onClick={onSkipBreak}
        >
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {[...Array(12)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: '50vw', y: '50vh', scale: 0.2, rotate: 0 }}
                animate={{
                  opacity: [0, 1, 0.8, 0],
                  x: `${15 + ((i * 7) % 70)}vw`,
                  y: `${10 + ((i * 13) % 80)}vh`,
                  scale: [0.3, 1.2, 0.8],
                  rotate: [0, 180 + i * 30],
                }}
                transition={{
                  duration: 2.8 + (i % 3) * 0.4,
                  repeat: Infinity,
                  repeatType: 'reverse',
                  ease: 'easeOut',
                  delay: i * 0.12,
                }}
                className="absolute text-2xl sm:text-3xl select-none filter drop-shadow-md"
              >
                {['✨', '🎉', '🌟', '💎', '🚀', '⭐', '🎈', '🏆', '🔥', '💫', '🎯', '✨'][i]}
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ scale: 0.75, y: 40, opacity: 0, rotateX: 15 }}
            animate={{ scale: 1, y: 0, opacity: 1, rotateX: 0 }}
            exit={{ scale: 0.8, y: -30, opacity: 0, filter: 'blur(10px)' }}
            transition={{ type: 'spring', stiffness: 300, damping: 22 }}
            className="bg-gradient-to-b from-slate-900 via-slate-800 to-indigo-950 text-white rounded-[36px] max-w-lg w-full p-7 sm:p-10 text-center relative border-4 border-amber-400 shadow-[0_0_80px_rgba(251,191,36,0.35)] overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
              className="absolute -inset-[100%] bg-[marching-ants] opacity-30 pointer-events-none rounded-full bg-[radial-gradient(circle_at_center,rgba(251,191,36,0.4)_0,transparent_70%)]"
            />
            <motion.div
              animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0.6, 0.3] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-12 -left-12 w-52 h-52 bg-amber-500/30 rounded-full blur-3xl pointer-events-none"
            />
            <motion.div
              animate={{ scale: [1.2, 1, 1.2], opacity: [0.3, 0.5, 0.3] }}
              transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -bottom-12 -right-12 w-52 h-52 bg-sky-500/30 rounded-full blur-3xl pointer-events-none"
            />

            <div className="relative z-10 flex flex-col items-center justify-center">
              <div className="relative mb-4 flex items-center justify-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                  className="absolute w-36 h-36 sm:w-40 sm:h-40 rounded-full bg-[conic-gradient(from_0deg,transparent_0_300deg,rgba(251,191,36,0.6)_360deg)] filter blur-md pointer-events-none"
                />
                <motion.div
                  animate={{ scale: [0.95, 1.15, 0.95], opacity: [0.5, 0.9, 0.5] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute w-32 h-32 sm:w-36 sm:h-36 rounded-full border-2 border-amber-300/60 pointer-events-none"
                />
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-yellow-500 p-1 shadow-2xl shadow-amber-500/50 flex items-center justify-center border-4 border-amber-200 z-10 relative"
                >
                  <motion.div
                    animate={{ scale: [1, 1.15, 1], rotate: [0, 5, -5, 0] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                    className="w-full h-full rounded-full bg-amber-500 flex items-center justify-center text-4xl sm:text-5xl select-none"
                  >
                    {breakMilestone >= 20 ? '👑' : breakMilestone >= 15 ? '🔥' : breakMilestone >= 10 ? '🏆' : '🚀'}
                  </motion.div>
                </motion.div>
              </div>

              <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}>
                <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-400/20 border border-amber-400/60 text-amber-300 text-xs font-black uppercase tracking-widest mb-3 shadow-md backdrop-blur-sm">
                  <Sparkles className="w-4 h-4 fill-amber-300 animate-spin" style={{ animationDuration: '4s' }} />
                  Cột mốc {breakMilestone} câu hoàn thành!
                </span>
              </motion.div>

              <motion.h3
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.25 }}
                className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 tracking-tight leading-tight mb-2 filter drop-shadow-sm"
              >
                XUẤT SẮC BỨT PHÁ! 🎉
              </motion.h3>

              <motion.p
                initial={{ y: 15, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-sm sm:text-base text-slate-200 font-bold max-w-sm mx-auto leading-relaxed mb-4"
              >
                Bạn đã vừa hoàn thành xuất sắc{' '}
                <span className="text-amber-300 font-black text-lg underline decoration-amber-400/60 underline-offset-4">
                  {breakMilestone} câu hỏi
                </span>
                ! Hít thở 3 giây để thư giãn mắt và não bộ nào! 🧘✨
              </motion.p>

              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.35 }}
                className="w-full bg-gradient-to-r from-white/10 via-amber-400/10 to-white/10 backdrop-blur-md border border-amber-300/30 p-4 rounded-2xl text-xs sm:text-sm text-amber-100 font-semibold italic mb-5 shadow-inner leading-relaxed relative overflow-hidden"
              >
                <motion.div
                  animate={{ x: ['-100%', '200%'] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1 }}
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent -skew-x-12 pointer-events-none"
                />
                "{breakQuote}"
              </motion.div>

              <motion.div
                initial={{ y: 15, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="w-full space-y-2 mb-6"
              >
                <div className="flex justify-between items-center text-xs font-black text-slate-300 uppercase tracking-wider">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                    Tự động tiếp tục sau:
                  </span>
                  <span className="text-amber-300 font-mono text-base font-black px-2 py-0.5 rounded bg-amber-400/20 border border-amber-400/30">
                    {breakCountdown}s
                  </span>
                </div>
                <div className="w-full bg-slate-800/90 rounded-full h-3.5 overflow-hidden p-0.5 border border-slate-600 shadow-inner">
                  <motion.div
                    className="bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 h-full rounded-full shadow-md"
                    initial={{ width: '100%' }}
                    animate={{ width: `${(breakCountdown / 3) * 100}%` }}
                    transition={{ duration: 1, ease: 'linear' }}
                  />
                </div>
              </motion.div>

              <motion.button
                type="button"
                onClick={onSkipBreak}
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.97, y: 1 }}
                initial={{ y: 15, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.45 }}
                className="w-full py-4 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-300 text-slate-950 font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl shadow-amber-500/30 border-2 border-amber-200 border-b-4 border-b-amber-600 active:border-b-2 transition-all cursor-pointer flex items-center justify-center gap-2 group"
              >
                <span>TIẾP TỤC NGAY</span>
                <ChevronRight className="w-5 h-5 stroke-[3] group-hover:translate-x-1 transition-transform" />
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
