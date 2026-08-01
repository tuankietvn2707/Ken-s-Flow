import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Banknote, PartyPopper, Flame, Zap, Sparkles, Coins, TrendingUp } from 'lucide-react';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalDaysInCycle: number;
  daysPassedInCycle: number;
  progressPercent: number;
}

export function PaydayCountdown() {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    totalDaysInCycle: 30,
    daysPassedInCycle: 0,
    progressPercent: 0,
  });

  const [isPayday, setIsPayday] = useState(false);
  const [cheerCount, setCheerCount] = useState(0);
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; emoji: string }>>([]);
  const [moneyIconClickCount, setMoneyIconClickCount] = useState(0);

  useEffect(() => {
    const calculateTime = () => {
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth();
      const date = now.getDate();

      // Determine target payday (10th of month)
      let targetPayday = new Date(year, month, 10, 0, 0, 0);
      let previousPayday = new Date(year, month - 1, 10, 0, 0, 0);

      if (now.getTime() >= targetPayday.getTime()) {
        if (date === 10) {
          setIsPayday(true);
        } else {
          setIsPayday(false);
          previousPayday = targetPayday;
          targetPayday = new Date(year, month + 1, 10, 0, 0, 0);
        }
      } else {
        setIsPayday(false);
      }

      const diffMs = targetPayday.getTime() - now.getTime();

      if (diffMs <= 0 || date === 10) {
        setIsPayday(true);
        setTimeLeft({
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
          totalDaysInCycle: 30,
          daysPassedInCycle: 30,
          progressPercent: 100,
        });
        return;
      }

      setIsPayday(false);

      const totalCycleMs = targetPayday.getTime() - previousPayday.getTime();
      const elapsedCycleMs = now.getTime() - previousPayday.getTime();
      const progress = Math.min(100, Math.max(0, (elapsedCycleMs / totalCycleMs) * 100));

      const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diffMs / (1000 * 60)) % 60);
      const seconds = Math.floor((diffMs / 1000) % 60);

      const totalDaysCycle = Math.round(totalCycleMs / (1000 * 60 * 60 * 24));
      const daysPassed = Math.max(0, totalDaysCycle - days);

      setTimeLeft({
        days,
        hours,
        minutes,
        seconds,
        totalDaysInCycle: totalDaysCycle,
        daysPassedInCycle: daysPassed,
        progressPercent: Math.round(progress),
      });
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleCheer = (e: React.MouseEvent<HTMLButtonElement>) => {
    setCheerCount((prev) => prev + 1);

    const rect = e.currentTarget.getBoundingClientRect();
    const emojis = ['💵', '💰', '🪙', '✨', '🎉', '🚀', '🔥', '💎'];
    const newParticles = Array.from({ length: 6 }).map((_, i) => ({
      id: Date.now() + i + Math.random(),
      x: e.clientX - rect.left + (Math.random() * 40 - 20),
      y: e.clientY - rect.top,
      emoji: emojis[Math.floor(Math.random() * emojis.length)],
    }));

    setParticles((prev) => [...prev.slice(-15), ...newParticles]);

    setTimeout(() => {
      setParticles((prev) => prev.filter((p) => !newParticles.some((np) => np.id === p.id)));
    }, 1000);
  };

  const handleMoneyLogoClick = (e: React.MouseEvent<HTMLDivElement>) => {
    setMoneyIconClickCount((prev) => prev + 1);
    const rect = e.currentTarget.getBoundingClientRect();
    const emojis = ['🪙', '💵', '✨', '💰'];
    const newParticles = Array.from({ length: 5 }).map((_, i) => ({
      id: Date.now() + i + Math.random(),
      x: e.clientX - rect.left + (Math.random() * 30 - 15),
      y: e.clientY - rect.top,
      emoji: emojis[Math.floor(Math.random() * emojis.length)],
    }));
    setParticles((prev) => [...prev.slice(-15), ...newParticles]);
    setTimeout(() => {
      setParticles((prev) => prev.filter((p) => !newParticles.some((np) => np.id === p.id)));
    }, 1000);
  };

  const getMascotMessage = () => {
    if (isPayday) return '🎉 HEY! Your salary has landed in your account! Time to celebrate!';
    if (timeLeft.days === 0) return '⚡ ONLY A FEW HOURS LEFT! Get ready for payday!';
    if (timeLeft.days <= 3) return '🚀 ALMOST THERE! Counting down every single second!';
    if (timeLeft.days <= 7) return '🔥 Less than a week to go! Keep up the awesome work!';
    if (timeLeft.progressPercent >= 50) return '📈 Over halfway to payday! Keep pushing forward!';
    return '💪 Starting the month with strong energy & focus!';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, type: 'spring' }}
      className={`relative overflow-hidden rounded-[32px] border-4 border-b-[10px] p-6 sm:p-8 mb-8 transition-all ${
        isPayday
          ? 'bg-gradient-to-b from-amber-300 via-amber-200 to-yellow-100 border-amber-500 border-b-amber-600 text-slate-900 shadow-xl shadow-amber-200/50'
          : 'bg-gradient-to-b from-emerald-500 via-emerald-600 to-teal-700 border-emerald-700 border-b-emerald-900 text-white shadow-xl shadow-emerald-900/20'
      }`}
    >
      {/* Background Dot Grid Effect */}
      <div className="absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_2px_2px,rgba(255,255,255,0.8)_1px,transparent_0)] [background-size:24px_24px] pointer-events-none"></div>

      {/* Decorative Glow Orb */}
      <div className="absolute -top-24 -right-24 w-64 h-64 bg-white/20 rounded-full blur-3xl pointer-events-none"></div>

      {/* Header Banner Section */}
      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b-2 border-white/20">
        
        {/* Left Money Logo & Title */}
        <div className="flex items-center gap-4 sm:gap-5">
          <motion.div
            whileHover={{ scale: 1.12, rotate: 6 }}
            whileTap={{ scale: 0.92, rotate: -12 }}
            onClick={handleMoneyLogoClick}
            animate={
              isPayday
                ? { scale: [1, 1.15, 1], rotate: [0, 8, -8, 0] }
                : { y: [0, -6, 0] }
            }
            transition={{ repeat: Infinity, duration: isPayday ? 1.2 : 3, ease: 'easeInOut' }}
            className={`relative flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-[24px] border-4 border-b-[8px] flex items-center justify-center shadow-xl cursor-pointer select-none group transition-all ${
              isPayday
                ? 'bg-gradient-to-br from-amber-300 via-amber-400 to-yellow-500 border-amber-600 border-b-amber-800 text-amber-950'
                : 'bg-gradient-to-br from-emerald-300 via-emerald-400 to-teal-500 border-emerald-600 border-b-emerald-900 text-emerald-950'
            }`}
          >
            {/* Interactive Shine Ring on Hover */}
            <div className="absolute inset-0 rounded-[20px] bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>

            {isPayday ? (
              <PartyPopper className="w-9 h-9 sm:w-11 sm:h-11 animate-bounce drop-shadow-md" />
            ) : (
              <Banknote className="w-9 h-9 sm:w-11 sm:h-11 drop-shadow-md group-hover:scale-110 transition-transform" />
            )}
            
            <span className="absolute -bottom-2.5 -right-2 px-2.5 py-0.5 text-[10px] font-black tracking-widest uppercase bg-yellow-400 text-slate-900 border-2 border-slate-900 rounded-full shadow-md group-hover:bg-amber-300 transition-colors">
              10TH
            </span>

            {moneyIconClickCount > 0 && (
              <span className="absolute -top-3 -left-2 px-1.5 py-0.5 bg-amber-300 text-slate-900 border border-slate-900 rounded-full text-[10px] font-black animate-bounce shadow-sm">
                +{moneyIconClickCount}
              </span>
            )}
          </motion.div>

          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-xs font-black uppercase tracking-wider mb-1.5">
              <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-spin" style={{ animationDuration: '6s' }} />
              <span>MONTHLY PAYDAY COUNTDOWN</span>
            </div>
            <h2 className={`text-2xl sm:text-3xl font-black tracking-tight ${isPayday ? 'text-amber-950' : 'text-white'}`}>
              {isPayday ? 'Today is Payday! 🎉' : 'Time Until Payday'}
            </h2>
            <p className={`text-sm font-bold mt-0.5 ${isPayday ? 'text-amber-900/80' : 'text-emerald-100/90'}`}>
              Fixed on the 10th monthly • Auto-updated
            </p>
          </div>
        </div>

        {/* Right Cheer Interactive Button */}
        <div className="relative flex items-center gap-3 w-full md:w-auto justify-end">
          <motion.button
            whileHover={{ scale: 1.06, y: -2 }}
            whileTap={{ scale: 0.94 }}
            onClick={handleCheer}
            className="relative overflow-hidden w-full md:w-auto px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-amber-950 font-black border-4 border-b-[6px] border-amber-600 border-b-amber-800 shadow-lg cursor-pointer flex items-center justify-center gap-2 transition-all active:translate-y-1 active:border-b-2"
          >
            <Zap className="w-5 h-5 text-amber-950 fill-amber-950 animate-pulse" />
            <span>Boost Energy!</span>
            {cheerCount > 0 && (
              <span className="px-2 py-0.5 bg-amber-950 text-amber-300 rounded-full text-xs font-black">
                +{cheerCount}
              </span>
            )}
          </motion.button>

          {/* Floating Emoji Particles */}
          <AnimatePresence>
            {particles.map((p) => (
              <motion.span
                key={p.id}
                initial={{ opacity: 1, y: p.y, x: p.x, scale: 0.5, rotate: 0 }}
                animate={{ opacity: 0, y: p.y - 90, x: p.x + (Math.random() * 40 - 20), scale: 1.6, rotate: Math.random() * 60 - 30 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
                className="absolute pointer-events-none text-2xl z-50 font-black"
                style={{ top: 0, left: 0 }}
              >
                {p.emoji}
              </motion.span>
            ))}
          </AnimatePresence>
        </div>

      </div>

      {/* Main Countdown 3D Blocks Section */}
      <div className="relative z-10 pt-6">
        {!isPayday ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            
            {/* Days Block */}
            <FlipCard BlockValue={timeLeft.days} Label="DAYS" AccentColor="bg-sky-400 border-sky-600 border-b-sky-700 text-sky-950" />

            {/* Hours Block */}
            <FlipCard BlockValue={timeLeft.hours} Label="HOURS" AccentColor="bg-amber-400 border-amber-600 border-b-amber-700 text-amber-950" />

            {/* Minutes Block */}
            <FlipCard BlockValue={timeLeft.minutes} Label="MINS" AccentColor="bg-purple-400 border-purple-600 border-b-purple-700 text-purple-950" />

            {/* Seconds Block */}
            <FlipCard BlockValue={timeLeft.seconds} Label="SECS" AccentColor="bg-rose-400 border-rose-600 border-b-rose-700 text-rose-950" />

          </div>
        ) : (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="p-6 bg-white/20 backdrop-blur-md border-4 border-amber-500 border-b-[8px] rounded-3xl text-center shadow-inner"
          >
            <div className="text-5xl sm:text-6xl mb-2">💸 💰 🎁</div>
            <h3 className="text-2xl font-black text-amber-950">PAYCHECK HAS BEEN DEPOSITED TO YOUR ACCOUNT!</h3>
            <p className="text-sm font-bold text-amber-900 mt-1">
              Please check your bank account today. Have a wonderful month ahead!
            </p>
          </motion.div>
        )}
      </div>

      {/* Progress Bar & Status Speech Bubble */}
      <div className="relative z-10 mt-6 pt-5 border-t border-white/20 flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Status Speech Bubble without owl */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-300 to-yellow-400 border-2 border-white/40 flex items-center justify-center text-amber-950 flex-shrink-0 shadow-md">
            <Coins className="w-5 h-5" />
          </div>
          <div className="relative bg-white/95 text-slate-800 text-xs sm:text-sm font-black px-4 py-2.5 rounded-2xl border-2 border-slate-200 border-b-4 border-b-slate-300 shadow-md flex-1">
            {getMascotMessage()}
          </div>
        </div>

        {/* Progress bar info */}
        <div className="w-full md:w-64 flex-shrink-0">
          <div className="flex justify-between items-center text-xs font-black mb-1.5 uppercase tracking-wider text-emerald-100">
            <span className="flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-300 fill-amber-300 animate-pulse" />
              Monthly Progress
            </span>
            <span className="text-yellow-300">{timeLeft.progressPercent}%</span>
          </div>
          <div className="h-4 w-full bg-black/20 rounded-full border-2 border-white/30 overflow-hidden p-0.5">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${timeLeft.progressPercent}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className="h-full bg-gradient-to-r from-amber-400 to-yellow-300 rounded-full shadow-md relative"
            >
              <div className="absolute inset-0 bg-white/30 rounded-full animate-pulse"></div>
            </motion.div>
          </div>
        </div>

      </div>

    </motion.div>
  );
}

// 3D Pop Digit Card Component
function FlipCard({ BlockValue, Label, AccentColor }: { BlockValue: number; Label: string; AccentColor: string }) {
  const formattedValue = String(BlockValue).padStart(2, '0');

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full aspect-4/3 sm:aspect-square max-h-32 flex items-center justify-center bg-white border-4 border-slate-200 border-b-[10px] border-b-slate-300 rounded-[24px] shadow-lg overflow-hidden group hover:scale-[1.03] transition-transform">
        
        {/* Top Accent Strip */}
        <div className={`absolute top-0 inset-x-0 h-2 ${AccentColor.split(' ')[0]}`}></div>

        {/* Number with pop animation on change */}
        <AnimatePresence mode="popLayout">
          <motion.span
            key={formattedValue}
            initial={{ y: 20, opacity: 0, scale: 0.8, rotateX: -90 }}
            animate={{ y: 0, opacity: 1, scale: 1, rotateX: 0 }}
            exit={{ y: -20, opacity: 0, scale: 0.8, rotateX: 90 }}
            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
            className="text-4xl sm:text-5xl font-black text-slate-800 tracking-tighter tabular-nums select-none"
          >
            {formattedValue}
          </motion.span>
        </AnimatePresence>

        {/* Corner 3D Shine */}
        <div className="absolute top-2 right-2 w-3 h-3 bg-slate-100 rounded-full opacity-60"></div>
      </div>

      <div className={`mt-2 px-3 py-1 rounded-xl border-2 border-b-4 font-black text-[11px] uppercase tracking-widest shadow-sm ${AccentColor}`}>
        {Label}
      </div>
    </div>
  );
}
