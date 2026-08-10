import React, { useState, useEffect } from 'react';
import { Clock, Sparkles } from 'lucide-react';

interface QrCountdownProps {
  durationSeconds: number;
  isExpired: boolean;
  onExpire: () => void;
  isNationalDayTheme?: boolean;
}

export const QrCountdown: React.FC<QrCountdownProps> = ({ durationSeconds, isExpired, onExpire, isNationalDayTheme = false }) => {
  const [secondsRemaining, setSecondsRemaining] = useState(durationSeconds);

  useEffect(() => {
    setSecondsRemaining(durationSeconds);
  }, [durationSeconds]);

  useEffect(() => {
    if (isExpired) {
      setSecondsRemaining(0);
      return;
    }

    const timer = setInterval(() => {
      if (document.hidden) return;
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onExpire();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isExpired, onExpire]);

  const formatTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const progressPercent = (secondsRemaining / durationSeconds) * 100;

  return (
    <>
      <div className={`flex items-center gap-1 font-mono font-black text-xs px-2 py-0.5 rounded-lg border ${
        isExpired ? 'bg-rose-50 text-rose-600 border-rose-200 animate-pulse' : isNationalDayTheme ? 'bg-red-950 text-amber-200 border-amber-500/40' : 'bg-sky-50 text-sky-700 border-sky-100'
      }`}>
        <Clock className={`w-3.5 h-3.5 ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-sky-600'}`} />
        <span>{isExpired ? 'HẾT HẠN' : formatTime(secondsRemaining)}</span>
      </div>
      
      {/* Exposing this as a hack since we can't easily return the progress bar inline without wrapping. Wait, let's just make it a generic wrapper for the whole header. */}
    </>
  );
};
