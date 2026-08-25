import React, { useState, useEffect, useRef } from 'react';
import { 
  Timer, Play, Pause, RotateCcw, Award, Star, 
  Volume2, VolumeX, Dices, Users, Eye, EyeOff, 
  StickyNote, Search, Camera, Copy, Plus, X, 
  Check, Trash2, Maximize2, Minimize2, Move, 
  Sparkles, RefreshCw, Bookmark, PenTool, Eraser,
  Flame, Gem, ChevronUp, ChevronDown, Download,
  Undo2, Redo2, Circle, Square, ArrowRight, Minus,
  Sliders, Volume1, Shuffle, CheckCircle2, GripHorizontal,
  Lightbulb, Music, VolumeOff, Trophy, Heart, HelpCircle, Type
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { Student, PageTextBox } from '../../types';

// =============================================================
// HIGH-FIDELITY WEB AUDIO SYNTHESIZER FOR ONLINE CLASSROOM
// =============================================================
let sharedAudioCtx: AudioContext | null = null;
let lastPaperChimeTime = 0;

function getSharedAudioContext(): AudioContext | null {
  try {
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return null;
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function playAlertChime(type: 'timer' | 'win' | 'star' | 'dice' | 'tick' | 'click' | 'paper') {
  try {
    const now = Date.now();
    // Throttle fast paper sound to prevent audio pipeline congestion during rapid flipping
    if (type === 'paper') {
      if (now - lastPaperChimeTime < 100) return;
      lastPaperChimeTime = now;
    }

    const ctx = getSharedAudioContext();
    if (!ctx) return;

    if (type === 'timer') {
      // Warm, joyful resonant harmonic chord progression
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.12);
        gain.gain.setValueAtTime(0.18, ctx.currentTime + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.12 + 0.85);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.12);
        osc.stop(ctx.currentTime + idx * 0.12 + 0.9);
      });
    } else if (type === 'star') {
      // Crisp crystal star chime
      [783.99, 1046.5, 1318.51, 1567.98].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.06);
        gain.gain.setValueAtTime(0.15, ctx.currentTime + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.06 + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.06);
        osc.stop(ctx.currentTime + idx * 0.06 + 0.45);
      });
    } else if (type === 'win') {
      // Victory fanfare
      [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.08);
        gain.gain.setValueAtTime(0.2, ctx.currentTime + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.08 + 0.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.08);
        osc.stop(ctx.currentTime + idx * 0.08 + 0.65);
      });
    } else if (type === 'dice') {
      for (let i = 0; i < 5; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(260 + Math.random() * 320, ctx.currentTime + i * 0.035);
        gain.gain.setValueAtTime(0.09, ctx.currentTime + i * 0.035);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.035 + 0.04);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.035);
        osc.stop(ctx.currentTime + i * 0.035 + 0.05);
      }
    } else if (type === 'tick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.035);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.04);
    } else if (type === 'click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.035);
    } else if (type === 'paper') {
      // Ultra-gentle, soothing, soft organic book paper turn
      const bufferSize = Math.round(ctx.sampleRate * 0.16); // 160ms
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      
      // Warm brown/pink noise with soft gentle envelope (gentle attack, soft roll-off)
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        const progress = i / bufferSize;
        const env = Math.sin(progress * Math.PI) * Math.exp(-progress * 1.8);
        data[i] = (lastOut * 3.5 + white * 0.15) * env;
      }
      
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      
      // Gentle lowpass filter
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(650, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(280, ctx.currentTime + 0.16);
      filter.Q.setValueAtTime(0.7, ctx.currentTime);
      
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
      
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    }
  } catch (e) {
    // Ignore audio error if unsupported
  }
}

// =============================================================
// DRAGGABLE FLOATING CONTAINER COMPONENT
// =============================================================
interface DraggableCardProps {
  children: React.ReactNode;
  title: string;
  icon: React.ReactNode;
  onClose: () => void;
  isMinimized?: boolean;
  onToggleMinimize?: () => void;
  headerActions?: React.ReactNode;
  initialPos?: { x: number; y: number };
  widthClass?: string;
  badge?: string;
}

export const DraggableCard: React.FC<DraggableCardProps> = ({
  children,
  title,
  icon,
  onClose,
  isMinimized = false,
  onToggleMinimize,
  headerActions,
  widthClass = 'w-88 sm:w-96',
  badge
}) => {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; posX: number; posY: number }>({ startX: 0, startY: 0, posX: 0, posY: 0 });

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, input, textarea, select, a')) return;
    setIsDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      posX: pos.x,
      posY: pos.y
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      setPos({
        x: dragRef.current.posX + dx,
        y: dragRef.current.posY + dy
      });
    };

    const handleMouseUp = () => setIsDragging(false);

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  return (
    <div 
      className="fixed z-50 bottom-16 right-6 pointer-events-auto select-none"
      style={{
        transform: `translate(${pos.x}px, ${pos.y}px)`
      }}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 15 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 15 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        className={`bg-white/95 backdrop-blur-xl border border-slate-200/90 rounded-2xl shadow-2xl overflow-hidden transition-all duration-150 ${widthClass}`}
        style={{
          boxShadow: '0 20px 45px -12px rgba(15, 23, 42, 0.18), 0 0 0 1px rgba(15, 23, 42, 0.05)'
        }}
      >
        {/* DRAGGABLE HEADER */}
        <div 
          onMouseDown={handleMouseDown}
          className="px-4 py-2.5 bg-gradient-to-r from-slate-50 via-slate-100/80 to-slate-50 border-b border-slate-200/80 flex items-center justify-between cursor-grab active:cursor-grabbing select-none"
        >
          <div className="flex items-center gap-2 font-black text-slate-800 text-xs">
            <GripHorizontal className="w-3.5 h-3.5 text-slate-400" />
            <div className="flex items-center gap-1.5">
              {icon}
              <span className="tracking-tight">{title}</span>
              {badge && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-700 font-black">
                  {badge}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1">
            {headerActions}
            {onToggleMinimize && (
              <button
                onClick={onToggleMinimize}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
                title={isMinimized ? 'Mở rộng' : 'Thu gọn'}
              >
                {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              title="Đóng tiện ích"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* CONTENT */}
        {!isMinimized && (
          <div className="p-4 select-text max-h-[75vh] overflow-y-auto">
            {children}
          </div>
        )}
      </motion.div>
    </div>
  );
};

// =============================================================
// 1. PRO TEACHING TIMER & STOPWATCH
// =============================================================
interface TimerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TeachingTimerModal: React.FC<TimerModalProps> = ({ isOpen, onClose }) => {
  const [mode, setMode] = useState<'countdown' | 'stopwatch'>('countdown');
  const [secondsLeft, setSecondsLeft] = useState<number>(300); // 5 min
  const [initialSeconds, setInitialSeconds] = useState<number>(300);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [stopwatchSeconds, setStopwatchSeconds] = useState<number>(0);
  const [laps, setLaps] = useState<number[]>([]);
  const [isMinimized, setIsMinimized] = useState<boolean>(false);

  useEffect(() => {
    let interval: any = null;
    if (isRunning) {
      interval = setInterval(() => {
        if (mode === 'countdown') {
          setSecondsLeft(prev => {
            if (prev <= 1) {
              setIsRunning(false);
              playAlertChime('timer');
              toast.success('🔔 Hết giờ làm bài!');
              return 0;
            }
            if (prev === 11 || prev === 6) {
              playAlertChime('tick');
            }
            return prev - 1;
          });
        } else {
          setStopwatchSeconds(prev => prev + 1);
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning, mode]);

  const handleSetCountdown = (secs: number) => {
    setIsRunning(false);
    setSecondsLeft(secs);
    setInitialSeconds(secs);
    playAlertChime('click');
  };

  const handleAddExtraTime = (extraSecs: number) => {
    setSecondsLeft(prev => prev + extraSecs);
    setInitialSeconds(prev => prev + extraSecs);
    playAlertChime('click');
    toast.info(`+${extraSecs < 60 ? `${extraSecs}s` : `${extraSecs / 60} phút`}`);
  };

  const handleReset = () => {
    setIsRunning(false);
    if (mode === 'countdown') {
      setSecondsLeft(initialSeconds);
    } else {
      setStopwatchSeconds(0);
      setLaps([]);
    }
    playAlertChime('click');
  };

  const handleRecordLap = () => {
    setLaps(prev => [stopwatchSeconds, ...prev]);
    playAlertChime('tick');
  };

  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const progressPercent = mode === 'countdown' 
    ? (secondsLeft / Math.max(initialSeconds, 1)) * 100 
    : 100;

  if (!isOpen) return null;

  return (
    <DraggableCard
      title={mode === 'countdown' ? 'Đồng Hồ Đếm Ngược' : 'Bấm Giờ Lớp Học'}
      icon={<Timer className="w-4 h-4 text-sky-600" />}
      onClose={onClose}
      isMinimized={isMinimized}
      onToggleMinimize={() => setIsMinimized(!isMinimized)}
      badge={mode === 'countdown' ? `${Math.ceil(secondsLeft / 60)}m` : 'Bấm giờ'}
    >
      {/* MODE SELECTOR */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl mb-4 text-xs font-bold">
        <button
          onClick={() => { setMode('countdown'); setIsRunning(false); }}
          className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            mode === 'countdown' ? 'bg-white text-sky-700 font-black shadow-xs' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Timer className="w-3.5 h-3.5" />
          <span>Đếm ngược</span>
        </button>
        <button
          onClick={() => { setMode('stopwatch'); setIsRunning(false); }}
          className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            mode === 'stopwatch' ? 'bg-white text-sky-700 font-black shadow-xs' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Bấm giờ</span>
        </button>
      </div>

      {/* CIRCULAR TIMER DISPLAY */}
      <div className="relative flex flex-col items-center justify-center my-2">
        <div className="relative w-44 h-44 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="44"
              className="stroke-slate-100"
              strokeWidth="6"
              fill="transparent"
            />
            <circle
              cx="50"
              cy="50"
              r="44"
              className={`transition-all duration-1000 ${
                secondsLeft <= 10 && mode === 'countdown'
                  ? 'stroke-rose-500'
                  : secondsLeft <= 30 && mode === 'countdown'
                  ? 'stroke-amber-500'
                  : 'stroke-sky-500'
              }`}
              strokeWidth="6"
              strokeDasharray={276.46}
              strokeDashoffset={276.46 - (276.46 * progressPercent) / 100}
              strokeLinecap="round"
              fill="transparent"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-4xl font-black text-slate-900 tracking-tight">
              {formatTime(mode === 'countdown' ? secondsLeft : stopwatchSeconds)}
            </span>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
              {isRunning ? 'Đang chạy...' : 'Tạm dừng'}
            </span>
          </div>
        </div>
      </div>

      {/* QUICK PRESETS & EXTRA TIME */}
      {mode === 'countdown' && (
        <div className="space-y-2 my-3">
          <div className="grid grid-cols-5 gap-1 text-[11px] font-bold">
            {[60, 180, 300, 600, 900].map(secs => (
              <button
                key={secs}
                onClick={() => handleSetCountdown(secs)}
                className={`py-1.5 rounded-lg border transition-all cursor-pointer ${
                  initialSeconds === secs && !isRunning
                    ? 'bg-sky-50 border-sky-400 text-sky-700 font-black shadow-xs'
                    : 'bg-slate-50 border-slate-200/80 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {secs < 60 ? `${secs}s` : `${secs / 60}p`}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-center gap-1.5">
            <button
              onClick={() => handleAddExtraTime(30)}
              className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
            >
              +30s
            </button>
            <button
              onClick={() => handleAddExtraTime(60)}
              className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
            >
              +1 phút
            </button>
            <button
              onClick={() => handleAddExtraTime(300)}
              className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
            >
              +5 phút
            </button>
          </div>
        </div>
      )}

      {/* STOPWATCH LAPS */}
      {mode === 'stopwatch' && laps.length > 0 && (
        <div className="my-3 max-h-24 overflow-y-auto space-y-1 pr-1 text-xs">
          {laps.map((lapTime, i) => (
            <div key={i} className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/60">
              <span className="text-slate-500 font-medium">Vòng {laps.length - i}:</span>
              <span className="font-mono font-bold text-slate-900">{formatTime(lapTime)}</span>
            </div>
          ))}
        </div>
      )}

      {/* CONTROLS */}
      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
        <button
          onClick={() => {
            setIsRunning(!isRunning);
            playAlertChime('click');
          }}
          className={`flex-1 py-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md ${
            isRunning
              ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/25'
              : 'bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white shadow-sky-600/25'
          }`}
        >
          {isRunning ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white" />}
          <span>{isRunning ? 'Tạm Dừng' : 'Bắt Đầu'}</span>
        </button>

        {mode === 'stopwatch' && isRunning && (
          <button
            onClick={handleRecordLap}
            className="px-3.5 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs cursor-pointer border border-indigo-200"
            title="Ghi mốc thời gian"
          >
            Lưu vòng
          </button>
        )}

        <button
          onClick={handleReset}
          className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center cursor-pointer transition-colors"
          title="Đặt lại từ đầu"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </DraggableCard>
  );
};

// =============================================================
// 2. PRO FORTUNE WHEEL & RANDOM STUDENT PICKER
// =============================================================
interface StudentPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
}

export const RandomStudentPickerModal: React.FC<StudentPickerModalProps> = ({ isOpen, onClose, students }) => {
  const [namesText, setNamesText] = useState<string>('');
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [selectedWinner, setSelectedWinner] = useState<string | null>(null);
  const [pickedHistory, setPickedHistory] = useState<string[]>([]);
  const [excludePicked, setExcludePicked] = useState<boolean>(false);
  const [wheelRotation, setWheelRotation] = useState<number>(0);

  useEffect(() => {
    if (students.length > 0) {
      setNamesText(students.map(s => s.name).join('\n'));
    } else {
      setNamesText('Nguyễn Văn An\nTrần Thị Mai\nLê Hoàng Nam\nPhạm Quốc Huy\nĐỗ Hải Yến\nVũ Đức Minh\nBùi Gia Linh\nHoàng Trung Kiên');
    }
  }, [students]);

  const allCandidates = namesText.split('\n').map(n => n.trim()).filter(Boolean);
  const activeCandidates = excludePicked
    ? allCandidates.filter(name => !pickedHistory.includes(name))
    : allCandidates;

  const handleSpinWheel = () => {
    if (activeCandidates.length === 0) {
      toast.error('Tất cả học sinh đều đã được gọi! Vui lòng đặt lại.');
      return;
    }

    setIsSpinning(true);
    setSelectedWinner(null);
    playAlertChime('dice');

    const randomIdx = Math.floor(Math.random() * activeCandidates.length);
    const chosenName = activeCandidates[randomIdx];

    const sectorAngle = 360 / Math.max(activeCandidates.length, 1);
    const targetSector = randomIdx * sectorAngle;
    const fullSpins = (5 + Math.floor(Math.random() * 4)) * 360;
    const finalAngle = wheelRotation + fullSpins + targetSector;

    setWheelRotation(finalAngle);

    const spinTicks = setInterval(() => {
      playAlertChime('tick');
    }, 150);

    setTimeout(() => {
      clearInterval(spinTicks);
      setSelectedWinner(chosenName);
      setPickedHistory(prev => [chosenName, ...prev]);
      setIsSpinning(false);
      playAlertChime('win');
      toast.success(`🎉 Chúc mừng bạn: ${chosenName}`);
    }, 3500);
  };

  const handleResetHistory = () => {
    setPickedHistory([]);
    setSelectedWinner(null);
    playAlertChime('click');
  };

  if (!isOpen) return null;

  const colors = [
    '#f43f5e', '#8b5cf6', '#0ea5e9', '#10b981', 
    '#f59e0b', '#ec4899', '#6366f1', '#14b8a6'
  ];

  return (
    <DraggableCard
      title="Vòng Quay Gọi Tên Ngẫu Nhiên"
      icon={<Sparkles className="w-4 h-4 text-purple-600" />}
      onClose={onClose}
      badge={`${activeCandidates.length} bạn`}
      widthClass="w-96"
    >
      {/* LUCKY WHEEL ANIMATION */}
      <div className="relative flex flex-col items-center justify-center my-1">
        {/* WHEEL POINTER ARROW */}
        <div className="absolute top-0 z-20 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[18px] border-t-rose-600 drop-shadow-md" />

        {/* SVG ROTATING WHEEL */}
        <div className="w-48 h-48 relative rounded-full overflow-hidden shadow-xl border-4 border-white bg-slate-900 mt-2">
          <div
            className="w-full h-full transition-transform duration-[3500ms] ease-out flex items-center justify-center"
            style={{
              transform: `rotate(${wheelRotation}deg)`,
              transitionTimingFunction: 'cubic-bezier(0.15, 0.9, 0.25, 1)'
            }}
          >
            <svg viewBox="0 0 100 100" className="w-full h-full">
              {activeCandidates.map((cand, idx) => {
                const angle = 360 / activeCandidates.length;
                const startAngle = idx * angle;
                const endAngle = (idx + 1) * angle;
                const x1 = 50 + 50 * Math.cos((Math.PI * (startAngle - 90)) / 180);
                const y1 = 50 + 50 * Math.sin((Math.PI * (startAngle - 90)) / 180);
                const x2 = 50 + 50 * Math.cos((Math.PI * (endAngle - 90)) / 180);
                const y2 = 50 + 50 * Math.sin((Math.PI * (endAngle - 90)) / 180);
                const pathData = `M 50 50 L ${x1} ${y1} A 50 50 0 0 1 ${x2} ${y2} Z`;

                return (
                  <g key={idx}>
                    <path d={pathData} fill={colors[idx % colors.length]} />
                    <text
                      x="50"
                      y="20"
                      transform={`rotate(${startAngle + angle / 2}, 50, 50)`}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="5"
                      fontWeight="bold"
                    >
                      {cand.split(' ').pop()}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* WHEEL CENTER HUB */}
          <div className="absolute inset-0 m-auto w-10 h-10 rounded-full bg-white shadow-lg border-2 border-purple-500 flex items-center justify-center text-xs font-black text-purple-700">
            ⭐
          </div>
        </div>
      </div>

      {/* WINNER SPOTLIGHT */}
      <div className="mt-3 p-3 rounded-2xl bg-gradient-to-r from-purple-50 via-indigo-50 to-purple-50 border border-purple-200/80 text-center">
        <div className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">
          {isSpinning ? 'Đang quay...' : 'Học sinh may mắn'}
        </div>
        <div className="text-xl font-black text-slate-900 min-h-[32px] flex items-center justify-center">
          {selectedWinner ? (
            <motion.span
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-purple-700 drop-shadow-xs"
            >
              {selectedWinner}
            </motion.span>
          ) : (
            <span className="text-slate-400 text-xs font-normal">Nhấn nút bên dưới để quay</span>
          )}
        </div>
      </div>

      {/* TOGGLES & SETTINGS */}
      <div className="flex items-center justify-between text-xs text-slate-600 my-2 px-1">
        <label className="flex items-center gap-1.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={excludePicked}
            onChange={(e) => setExcludePicked(e.target.checked)}
            className="rounded accent-purple-600"
          />
          <span className="text-[11px] font-semibold">Loại trừ bạn đã trả lời</span>
        </label>

        {pickedHistory.length > 0 && (
          <button
            onClick={handleResetHistory}
            className="text-[11px] text-purple-600 hover:text-purple-800 font-bold cursor-pointer"
          >
            Đặt lại ({pickedHistory.length})
          </button>
        )}
      </div>

      {/* SPIN BUTTON */}
      <button
        onClick={handleSpinWheel}
        disabled={isSpinning || activeCandidates.length === 0}
        className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-purple-600/25 active:scale-98 transition-all cursor-pointer disabled:opacity-50"
      >
        <RefreshCw className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
        <span>{isSpinning ? 'Đang quay...' : '🎡 Quay Vòng Ngẫu Nhiên'}</span>
      </button>
    </DraggableCard>
  );
};

// =============================================================
// 3. GAMIFIED STAR REWARD & LIVE LEADERBOARD
// =============================================================
interface RewardScoresModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
}

export const RewardScoresModal: React.FC<RewardScoresModalProps> = ({ isOpen, onClose, students }) => {
  const [scores, setScores] = useState<{ [id: string]: number }>({});
  const [searchTerm, setSearchTerm] = useState<string>('');

  const studentList = students.length > 0 ? students : [
    { id: '1', name: 'Nguyễn Văn An' },
    { id: '2', name: 'Trần Thị Mai' },
    { id: '3', name: 'Lê Hoàng Nam' },
    { id: '4', name: 'Phạm Quốc Huy' },
    { id: '5', name: 'Đỗ Hải Yến' },
    { id: '6', name: 'Vũ Đức Minh' },
  ];

  const handleAddStar = (id: string, count = 1) => {
    setScores(prev => ({ ...prev, [id]: (prev[id] || 0) + count }));
    playAlertChime('star');
  };

  const handleMinusStar = (id: string) => {
    setScores(prev => ({ ...prev, [id]: Math.max(0, (prev[id] || 0) - 1) }));
    playAlertChime('click');
  };

  const handleAwardClass = () => {
    const updated = { ...scores };
    studentList.forEach(st => {
      updated[st.id] = (updated[st.id] || 0) + 1;
    });
    setScores(updated);
    playAlertChime('win');
    toast.success('🎉 Đã thưởng +1 ⭐ cho cả lớp!');
  };

  const handleResetStars = () => {
    if (window.confirm('Đặt lại tất cả điểm thưởng về 0?')) {
      setScores({});
      playAlertChime('click');
    }
  };

  const filteredStudents = studentList.filter(s =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const sortedStudents = [...filteredStudents].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));

  if (!isOpen) return null;

  return (
    <DraggableCard
      title="Bảng Sao Thưởng & Thi Đua"
      icon={<Award className="w-4 h-4 text-amber-500" />}
      onClose={onClose}
      badge={`${studentList.length} học viên`}
      widthClass="w-96"
    >
      {/* TOP PODIUM */}
      <div className="p-3 bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 border border-amber-200 rounded-2xl mb-3 flex items-center justify-around text-center">
        {sortedStudents.slice(0, 3).map((st, rank) => {
          const medals = ['🥇', '🥈', '🥉'];
          const rankColors = ['text-amber-600', 'text-slate-500', 'text-amber-800'];
          return (
            <div key={st.id} className="flex flex-col items-center">
              <span className="text-xl">{medals[rank]}</span>
              <span className="text-xs font-black text-slate-800 line-clamp-1 max-w-[80px]">
                {st.name.split(' ').pop()}
              </span>
              <span className={`text-[11px] font-black ${rankColors[rank]}`}>
                {scores[st.id] || 0} ⭐
              </span>
            </div>
          );
        })}
      </div>

      {/* QUICK SEARCH & BATCH AWARD */}
      <div className="flex items-center gap-2 mb-3">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm học sinh..."
            className="w-full pl-8 pr-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 outline-none focus:border-amber-400 focus:bg-white transition-colors"
          />
        </div>
        <button
          onClick={handleAwardClass}
          className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-xs font-black flex items-center gap-1 cursor-pointer transition-all active:scale-95"
          title="Tặng 1 sao cho tất cả học sinh"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>+1 Cả Lớp</span>
        </button>
      </div>

      {/* STUDENT LIST */}
      <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
        {sortedStudents.map(st => {
          const count = scores[st.id] || 0;
          return (
            <div
              key={st.id}
              className="flex items-center justify-between p-2 rounded-xl bg-slate-50/80 border border-slate-200/70 hover:border-amber-300 hover:bg-amber-50/40 transition-colors"
            >
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-amber-100 text-amber-800 font-black text-xs flex items-center justify-center shrink-0">
                  {st.name.charAt(0)}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800 line-clamp-1">{st.name}</div>
                  <div className="flex items-center gap-1 text-[10px] font-extrabold text-amber-600">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                    <span>{count} sao</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleMinusStar(st.id)}
                  disabled={count <= 0}
                  className="w-6 h-6 rounded-lg bg-slate-200/80 hover:bg-slate-300 text-slate-700 font-bold text-xs flex items-center justify-center cursor-pointer disabled:opacity-40"
                  title="Trừ 1 sao"
                >
                  -
                </button>
                <button
                  onClick={() => handleAddStar(st.id, 1)}
                  className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-black text-xs flex items-center gap-1 cursor-pointer shadow-xs active:scale-95 transition-transform"
                  title="Cộng 1 sao"
                >
                  +1 ⭐
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* FOOTER ACTIONS */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
        <button
          onClick={handleResetStars}
          className="text-rose-500 hover:text-rose-700 font-medium cursor-pointer text-[11px]"
        >
          Đặt lại điểm
        </button>
        <button
          onClick={onClose}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold cursor-pointer"
        >
          Xong
        </button>
      </div>
    </DraggableCard>
  );
};

// =============================================================
// 4. SPOTLIGHT & READING FOCUS RULER
// =============================================================
interface ReadingRulerProps {
  active: boolean;
  onClose: () => void;
}

export const ReadingRulerOverlay: React.FC<ReadingRulerProps> = ({ active, onClose }) => {
  const [topPos, setTopPos] = useState<number>(300);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [rulerHeight, setRulerHeight] = useState<number>(56);
  const [mode, setMode] = useState<'ruler' | 'spotlight'>('ruler');
  const [colorTheme, setColorTheme] = useState<'amber' | 'mint' | 'sky' | 'violet'>('amber');

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        setTopPos(Math.max(60, Math.min(window.innerHeight - 80, e.clientY - rulerHeight / 2)));
      }
    };
    const handleMouseUp = () => setIsDragging(false);

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, rulerHeight]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!active) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setTopPos(prev => Math.max(60, prev - 24));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setTopPos(prev => Math.min(window.innerHeight - 80, prev + 24));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [active]);

  if (!active) return null;

  const themes = {
    amber: 'bg-amber-400/25 border-amber-500/80 text-amber-950',
    mint: 'bg-emerald-400/25 border-emerald-500/80 text-emerald-950',
    sky: 'bg-sky-400/25 border-sky-500/80 text-sky-950',
    violet: 'bg-purple-400/25 border-purple-500/80 text-purple-950',
  };

  return (
    <>
      {/* SPOTLIGHT DARKENING MASK IF IN SPOTLIGHT MODE */}
      {mode === 'spotlight' && (
        <div className="fixed inset-0 z-38 pointer-events-none select-none">
          <div className="absolute inset-x-0 top-0 bg-slate-950/75 backdrop-blur-[1px] transition-all" style={{ height: `${topPos}px` }} />
          <div 
            className="absolute inset-x-0 bottom-0 bg-slate-950/75 backdrop-blur-[1px] transition-all" 
            style={{ top: `${topPos + rulerHeight}px` }} 
          />
        </div>
      )}

      {/* RULER BAR */}
      <div
        className="fixed inset-x-0 z-40 pointer-events-none select-none"
        style={{ top: `${topPos}px` }}
      >
        <div
          onMouseDown={() => setIsDragging(true)}
          style={{ height: `${rulerHeight}px` }}
          className={`w-full border-y-2 shadow-lg backdrop-blur-[1px] flex items-center justify-between px-6 cursor-grab active:cursor-grabbing group transition-colors pointer-events-auto ${themes[colorTheme]}`}
        >
          {/* LEFT BADGE */}
          <div className="flex items-center gap-2 bg-slate-900/85 text-white px-3 py-1 rounded-full text-[10px] font-black tracking-wide shadow-md">
            <Move className="w-3 h-3 text-sky-400" />
            <span>Thước Kẻ Dẫn Đọc (Kéo chuột hoặc nhấn phím ↑ / ↓)</span>
          </div>

          {/* CONTROLS */}
          <div className="flex items-center gap-2 pointer-events-auto">
            {/* Mode Switch */}
            <div className="bg-slate-900/80 text-white rounded-lg p-0.5 flex items-center text-[10px] font-bold">
              <button
                onClick={() => setMode('ruler')}
                className={`px-2 py-1 rounded cursor-pointer ${mode === 'ruler' ? 'bg-sky-600 text-white' : 'text-slate-300'}`}
              >
                Thước kẻ
              </button>
              <button
                onClick={() => setMode('spotlight')}
                className={`px-2 py-1 rounded cursor-pointer ${mode === 'spotlight' ? 'bg-sky-600 text-white' : 'text-slate-300'}`}
              >
                Đèn rọi Focus
              </button>
            </div>

            {/* Height presets */}
            <div className="bg-slate-900/80 text-white rounded-lg p-0.5 flex items-center text-[10px] font-bold">
              {[40, 56, 80].map(h => (
                <button
                  key={h}
                  onClick={() => setRulerHeight(h)}
                  className={`px-2 py-1 rounded cursor-pointer ${rulerHeight === h ? 'bg-white/20 text-white font-bold' : 'text-slate-400'}`}
                >
                  {h === 40 ? 'Hẹp' : h === 56 ? 'Vừa' : 'Rộng'}
                </button>
              ))}
            </div>

            {/* Color Switcher */}
            <div className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-lg">
              {(['amber', 'mint', 'sky', 'violet'] as const).map(c => (
                <button
                  key={c}
                  onClick={() => setColorTheme(c)}
                  className={`w-3.5 h-3.5 rounded-full cursor-pointer transition-transform ${colorTheme === c ? 'scale-125 ring-2 ring-white' : 'opacity-70'}`}
                  style={{
                    backgroundColor: c === 'amber' ? '#f59e0b' : c === 'mint' ? '#10b981' : c === 'sky' ? '#0ea5e9' : '#8b5cf6'
                  }}
                />
              ))}
            </div>

            <button
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white flex items-center justify-center cursor-pointer shadow-md"
              title="Đóng thước kẻ"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

// =============================================================
// 5. CLASSROOM CURTAIN / ANSWER REVEAL MASK
// =============================================================
interface ClassroomCurtainProps {
  active: boolean;
  onClose: () => void;
}

export const ClassroomCurtainOverlay: React.FC<ClassroomCurtainProps> = ({ active, onClose }) => {
  const [curtainHeight, setCurtainHeight] = useState<number>(260);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [opacity, setOpacity] = useState<number>(95);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        setCurtainHeight(Math.max(60, Math.min(window.innerHeight - 80, e.clientY)));
      }
    };
    const handleMouseUp = () => setIsDragging(false);

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  if (!active) return null;

  return (
    <div
      className="fixed inset-x-0 top-12 z-35 text-white flex flex-col justify-between shadow-2xl backdrop-blur-md transition-all select-none pointer-events-auto"
      style={{
        height: `${curtainHeight}px`,
        backgroundColor: `rgba(15, 23, 42, ${opacity / 100})`
      }}
    >
      {/* CURTAIN TOP HEADER */}
      <div className="p-4 flex items-center justify-between border-b border-slate-800/80">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
          <EyeOff className="w-4 h-4 text-sky-400" />
          <span>Rèm Che Bài Giảng & Giấu Đáp Án</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick presets */}
          <div className="flex items-center gap-1 bg-slate-800/80 px-2 py-1 rounded-lg text-[10px] font-bold">
            <span className="text-slate-400 mr-1">Mở nhanh:</span>
            {[25, 50, 75, 100].map(pct => (
              <button
                key={pct}
                onClick={() => setCurtainHeight((window.innerHeight * pct) / 100)}
                className="px-1.5 py-0.5 rounded hover:bg-slate-700 cursor-pointer"
              >
                {pct}%
              </button>
            ))}
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            title="Tắt rèm"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* CURTAIN CENTER MOTIF */}
      <div className="flex-1 flex flex-col items-center justify-center opacity-40">
        <Lightbulb className="w-8 h-8 text-sky-400 mb-1" />
        <span className="text-xs font-semibold">Nội dung bài học đang được che tạm thời</span>
      </div>

      {/* DRAG HANDLE BAR */}
      <div
        onMouseDown={() => setIsDragging(true)}
        className="w-full h-8 bg-sky-600 hover:bg-sky-500 cursor-row-resize flex items-center justify-center gap-2 text-[11px] font-black text-white shadow-lg tracking-wide transition-colors"
      >
        <Move className="w-3.5 h-3.5 rotate-90" />
        <span>KÉO LÊN / XUỐNG ĐỂ HÉ MỞ ĐÁP ÁN</span>
      </div>
    </div>
  );
};

// =============================================================
// 6. PRO PEDAGOGICAL WHITEBOARD & SCRATCHPAD
// =============================================================
interface WhiteboardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WhiteboardModal: React.FC<WhiteboardModalProps> = ({ isOpen, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState<string>('#0284c7');
  const [lineWidth, setLineWidth] = useState<number>(3);
  const [tool, setTool] = useState<'pen' | 'highlighter' | 'eraser' | 'rect' | 'circle' | 'arrow'>('pen');
  const [boardType, setBoardType] = useState<'white' | 'grid' | 'black' | 'transparent'>('white');
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [startPos, setStartPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [history, setHistory] = useState<ImageData[]>([]);
  const [historyStep, setHistoryStep] = useState<number>(-1);

  const saveState = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const newHist = history.slice(0, historyStep + 1);
    newHist.push(imgData);
    setHistory(newHist);
    setHistoryStep(newHist.length - 1);
  };

  const handleUndo = () => {
    if (historyStep > 0) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.putImageData(history[historyStep - 1], 0, 0);
      setHistoryStep(historyStep - 1);
      playAlertChime('click');
    }
  };

  const startDraw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setStartPos({ x, y });
    setIsDrawing(true);

    if (tool === 'pen' || tool === 'highlighter' || tool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.strokeStyle = tool === 'eraser' ? (boardType === 'black' ? '#0f172a' : '#ffffff') : color;
      ctx.lineWidth = tool === 'highlighter' ? lineWidth * 4 : tool === 'eraser' ? lineWidth * 5 : lineWidth;
      ctx.globalAlpha = tool === 'highlighter' ? 0.35 : 1.0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (tool === 'pen' || tool === 'highlighter' || tool === 'eraser') {
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  const stopDraw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (tool === 'rect') {
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.globalAlpha = 1.0;
      ctx.strokeRect(startPos.x, startPos.y, x - startPos.x, y - startPos.y);
    } else if (tool === 'circle') {
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.globalAlpha = 1.0;
      ctx.beginPath();
      const radius = Math.sqrt(Math.pow(x - startPos.x, 2) + Math.pow(y - startPos.y, 2));
      ctx.arc(startPos.x, startPos.y, radius, 0, 2 * Math.PI);
      ctx.stroke();
    } else if (tool === 'arrow') {
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.globalAlpha = 1.0;
      ctx.beginPath();
      ctx.moveTo(startPos.x, startPos.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      const angle = Math.atan2(y - startPos.y, x - startPos.x);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 15 * Math.cos(angle - Math.PI / 6), y - 15 * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(x - 15 * Math.cos(angle + Math.PI / 6), y - 15 * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }

    setIsDrawing(false);
    ctx.globalAlpha = 1.0;
    saveState();
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    saveState();
    playAlertChime('click');
  };

  const handleExportImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `bang-nhap-tutorflow-${Date.now()}.png`;
    a.click();
    toast.success('Đã tải ảnh bảng trắng!');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none select-none">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className={`border border-slate-200/90 rounded-3xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden pointer-events-auto ${
          boardType === 'black' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'
        }`}
      >
        {/* HEADER TOOLBAR */}
        <div className="flex flex-wrap items-center justify-between px-5 py-3 border-b border-slate-200/80 bg-slate-50/90 shrink-0 gap-2">
          {/* TOOLS */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-xs">
            <button
              onClick={() => setTool('pen')}
              className={`p-2 rounded-lg cursor-pointer ${tool === 'pen' ? 'bg-sky-100 text-sky-700 font-bold' : 'text-slate-600'}`}
              title="Bút vẽ mượt"
            >
              <PenTool className="w-4 h-4" />
            </button>
            <button
              onClick={() => setTool('highlighter')}
              className={`p-2 rounded-lg cursor-pointer ${tool === 'highlighter' ? 'bg-amber-100 text-amber-700 font-bold' : 'text-slate-600'}`}
              title="Bút dạ quang trong suốt"
            >
              <Sparkles className="w-4 h-4" />
            </button>
            <button
              onClick={() => setTool('rect')}
              className={`p-2 rounded-lg cursor-pointer ${tool === 'rect' ? 'bg-sky-100 text-sky-700 font-bold' : 'text-slate-600'}`}
              title="Hình chữ nhật"
            >
              <Square className="w-4 h-4" />
            </button>
            <button
              onClick={() => setTool('circle')}
              className={`p-2 rounded-lg cursor-pointer ${tool === 'circle' ? 'bg-sky-100 text-sky-700 font-bold' : 'text-slate-600'}`}
              title="Hình tròn"
            >
              <Circle className="w-4 h-4" />
            </button>
            <button
              onClick={() => setTool('arrow')}
              className={`p-2 rounded-lg cursor-pointer ${tool === 'arrow' ? 'bg-sky-100 text-sky-700 font-bold' : 'text-slate-600'}`}
              title="Mũi tên chỉ dẫn"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setTool('eraser')}
              className={`p-2 rounded-lg cursor-pointer ${tool === 'eraser' ? 'bg-rose-100 text-rose-700 font-bold' : 'text-slate-600'}`}
              title="Cục tẩy"
            >
              <Eraser className="w-4 h-4" />
            </button>
          </div>

          {/* PALETTE */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-xs">
            {['#0f172a', '#0284c7', '#16a34a', '#dc2626', '#d97706', '#9333ea'].map(c => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${color === c ? 'scale-125 ring-2 ring-slate-400' : 'opacity-70'}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          {/* BACKGROUND STYLES */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-xs text-xs font-bold text-slate-700">
            {(['white', 'grid', 'black', 'transparent'] as const).map(b => (
              <button
                key={b}
                onClick={() => setBoardType(b)}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${boardType === b ? 'bg-slate-200 text-slate-900' : 'text-slate-500'}`}
              >
                {b === 'white' ? 'Trắng' : b === 'grid' ? 'Ô ly' : b === 'black' ? 'Bảng đen' : 'Trong suốt'}
              </button>
            ))}
          </div>

          {/* ACTIONS */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleUndo}
              disabled={historyStep <= 0}
              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
              title="Hoàn tác (Undo)"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              onClick={clearCanvas}
              className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xóa hết</span>
            </button>
            <button
              onClick={handleExportImage}
              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
              title="Lưu ảnh bảng trắng"
            >
              <Download className="w-4 h-4 text-emerald-600" />
            </button>
            <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* DRAWING CANVAS */}
        <div
          className={`flex-1 relative overflow-hidden ${
            boardType === 'grid'
              ? 'bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px] bg-white'
              : boardType === 'black'
              ? 'bg-slate-950'
              : boardType === 'transparent'
              ? 'bg-white/40 backdrop-blur-xs'
              : 'bg-white'
          }`}
        >
          <canvas
            ref={canvasRef}
            width={1600}
            height={1000}
            onMouseDown={startDraw}
            onMouseMove={draw}
            onMouseUp={stopDraw}
            onMouseLeave={stopDraw}
            className="w-full h-full cursor-crosshair block"
          />
        </div>
      </motion.div>
    </div>
  );
};

// =============================================================
// 7. TEXT-TO-SPEECH PRONUNCIATION STUDIO
// =============================================================
interface TtsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TextToSpeechModal: React.FC<TtsModalProps> = ({ isOpen, onClose }) => {
  const [text, setText] = useState<string>("Hello class! Welcome to today's English lesson. Listen carefully and repeat after me.");
  const [rate, setRate] = useState<number>(1.0);
  const [lang, setLang] = useState<string>('en-US');
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const handleSpeak = (customText?: string) => {
    if (!('speechSynthesis' in window)) {
      toast.error('Trình duyệt không hỗ trợ phát âm giọng nói');
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(customText || text);
    utterance.lang = lang;
    utterance.rate = rate;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const handleStop = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  if (!isOpen) return null;

  const words = text.split(/\s+/).filter(Boolean);

  return (
    <DraggableCard
      title="Phát Âm & Luyện Nghe AI"
      icon={<Volume2 className="w-4 h-4 text-sky-600" />}
      onClose={onClose}
      badge={lang.split('-')[0].toUpperCase()}
      widthClass="w-96"
    >
      <div className="space-y-3">
        {/* TEXT INPUT */}
        <div>
          <label className="text-[11px] font-bold text-slate-700 mb-1 block">Văn bản / Từ vựng cần luyện đọc:</label>
          <textarea
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Nhập câu tiếng Anh..."
            className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 outline-none resize-none text-slate-800 leading-relaxed font-sans"
          />
        </div>

        {/* CLICKABLE WORD PILLS FOR QUICK DRILL */}
        {words.length > 0 && words.length <= 20 && (
          <div>
            <div className="text-[10px] font-bold text-slate-400 mb-1">Nhấp vào từ để nghe đọc riêng:</div>
            <div className="flex flex-wrap gap-1">
              {words.map((w, i) => (
                <button
                  key={i}
                  onClick={() => handleSpeak(w)}
                  className="px-2 py-0.5 rounded-md bg-sky-50 hover:bg-sky-100 text-sky-700 text-[11px] font-bold border border-sky-200/60 cursor-pointer active:scale-95 transition-all"
                >
                  {w}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* VOICE & SPEED CONTROLS */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <label className="text-[10px] font-bold text-slate-500">Giọng chuẩn:</label>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="w-full mt-1 p-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 text-xs font-semibold outline-none"
            >
              <option value="en-US">🇺🇸 Mỹ (US)</option>
              <option value="en-GB">🇬🇧 Anh (UK)</option>
              <option value="en-AU">🇦🇺 Úc (AU)</option>
              <option value="vi-VN">🇻🇳 Tiếng Việt</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-500">Tốc độ: {rate}x</label>
            <input
              type="range"
              min={0.5}
              max={1.5}
              step={0.1}
              value={rate}
              onChange={(e) => setRate(parseFloat(e.target.value))}
              className="w-full mt-2 accent-sky-600 cursor-pointer"
            />
          </div>
        </div>

        {/* PLAY CONTROLS */}
        <div className="flex items-center gap-2 pt-1">
          <button
            onClick={() => handleSpeak()}
            className={`flex-1 py-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md ${
              isSpeaking
                ? 'bg-amber-500 text-white animate-pulse'
                : 'bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white'
            }`}
          >
            <Volume2 className="w-4 h-4" />
            <span>{isSpeaking ? 'Đang phát âm...' : '🔊 Đọc To Đoạn Văn'}</span>
          </button>

          {isSpeaking && (
            <button
              onClick={handleStop}
              className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
            >
              Dừng
            </button>
          )}
        </div>
      </div>
    </DraggableCard>
  );
};

// =============================================================
// 8. 3D DICE & TEAM BATTLE ARENA
// =============================================================
interface DiceAndTeamsModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
}

export const DiceAndTeamsModal: React.FC<DiceAndTeamsModalProps> = ({ isOpen, onClose, students }) => {
  const [numDice, setNumDice] = useState<number>(1);
  const [diceValues, setDiceValues] = useState<number[]>([6]);
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [numTeams, setNumTeams] = useState<number>(2);
  const [teams, setTeams] = useState<{ [teamName: string]: string[] }>({});
  const [teamScores, setTeamScores] = useState<{ [teamName: string]: number }>({});

  const handleRollDice = () => {
    setIsRolling(true);
    let count = 0;
    playAlertChime('dice');
    const interval = setInterval(() => {
      setDiceValues(Array.from({ length: numDice }, () => Math.floor(Math.random() * 6) + 1));
      count++;
      if (count >= 12) {
        clearInterval(interval);
        setDiceValues(Array.from({ length: numDice }, () => Math.floor(Math.random() * 6) + 1));
        setIsRolling(false);
      }
    }, 70);
  };

  const handleGenerateTeams = () => {
    const studentNames = students.length > 0
      ? students.map(s => s.name)
      : ['An', 'Bình', 'Chi', 'Dũng', 'Hương', 'Khánh', 'Linh', 'Minh', 'Ngọc', 'Phúc'];

    const shuffled = [...studentNames].sort(() => 0.5 - Math.random());
    const teamMascots = ['Rồng Lửa 🔥', 'Phượng Hoàng 🦅', 'Sư Tử 🦁', 'Cá Mập 🦈'];
    const result: { [teamName: string]: string[] } = {};

    for (let i = 0; i < numTeams; i++) {
      const name = teamMascots[i] || `Đội ${i + 1}`;
      result[name] = [];
    }

    shuffled.forEach((name, idx) => {
      const teamKeys = Object.keys(result);
      const targetTeam = teamKeys[idx % numTeams];
      result[targetTeam].push(name);
    });

    setTeams(result);
    playAlertChime('win');
    toast.success(`Đã chia ${numTeams} đội thi đấu!`);
  };

  const handleAddTeamScore = (teamName: string, delta: number) => {
    setTeamScores(prev => ({
      ...prev,
      [teamName]: Math.max(0, (prev[teamName] || 0) + delta)
    }));
    playAlertChime('star');
  };

  if (!isOpen) return null;

  const totalSum = diceValues.reduce((a, b) => a + b, 0);

  return (
    <DraggableCard
      title="Xúc Xắc & Đấu Trường Chia Đội"
      icon={<Dices className="w-4 h-4 text-emerald-600" />}
      onClose={onClose}
      widthClass="w-96"
    >
      {/* 3D DICE ROLLING ARENA */}
      <div className="p-3 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/80 rounded-2xl mb-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-black text-emerald-950">Xúc xắc ảo (Board Game)</span>
          <div className="flex items-center gap-1 bg-white px-2 py-0.5 rounded-lg border border-emerald-200 text-[10px] font-bold text-emerald-800">
            <span>Số hạt:</span>
            {[1, 2, 3].map(n => (
              <button
                key={n}
                onClick={() => {
                  setNumDice(n);
                  setDiceValues(Array.from({ length: n }, () => 6));
                }}
                className={`px-1 rounded cursor-pointer ${numDice === n ? 'bg-emerald-600 text-white font-black' : ''}`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-center gap-3 py-2">
          {diceValues.map((v, i) => (
            <div
              key={i}
              onClick={handleRollDice}
              className={`w-14 h-14 bg-white rounded-2xl border-2 border-emerald-400 shadow-md flex items-center justify-center text-3xl font-black text-emerald-700 cursor-pointer transition-transform ${
                isRolling ? 'rotate-180 scale-90' : 'hover:scale-105 active:scale-95'
              }`}
              title="Nhấp để thảy"
            >
              {v}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-emerald-200/60 text-xs">
          <span className="font-extrabold text-emerald-900">Tổng điểm: {totalSum}</span>
          <button
            onClick={handleRollDice}
            disabled={isRolling}
            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs cursor-pointer shadow-xs active:scale-95 transition-transform"
          >
            🎲 Thảy Ngay
          </button>
        </div>
      </div>

      {/* TEAM BATTLE ARENA */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-black text-slate-800">Chia nhóm thi đấu:</span>
          <div className="flex items-center gap-1">
            {[2, 3, 4].map(n => (
              <button
                key={n}
                onClick={() => setNumTeams(n)}
                className={`px-2 py-0.5 rounded-lg text-xs font-bold cursor-pointer ${
                  numTeams === n ? 'bg-slate-900 text-white font-black' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {n} Đội
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleGenerateTeams}
          className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
        >
          <Shuffle className="w-3.5 h-3.5" />
          <span>Chia Đội Tự Động</span>
        </button>

        {Object.keys(teams).length > 0 && (
          <div className="grid grid-cols-2 gap-2 pt-1 max-h-48 overflow-y-auto">
            {Object.entries(teams).map(([teamName, members]) => (
              <div key={teamName} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div className="flex items-center justify-between font-black text-slate-900 mb-1 border-b border-slate-200/60 pb-1">
                  <span className="line-clamp-1">{teamName}</span>
                  <span className="text-amber-600">{teamScores[teamName] || 0}đ</span>
                </div>
                <div className="space-y-0.5 text-slate-600 text-[11px] mb-2">
                  {members.map((m, i) => (
                    <div key={i} className="line-clamp-1">• {m}</div>
                  ))}
                </div>
                <div className="flex items-center justify-end gap-1">
                  <button
                    onClick={() => handleAddTeamScore(teamName, 1)}
                    className="px-2 py-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-800 font-bold text-[10px] cursor-pointer"
                  >
                    +1đ
                  </button>
                  <button
                    onClick={() => handleAddTeamScore(teamName, 5)}
                    className="px-2 py-0.5 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold text-[10px] cursor-pointer"
                  >
                    +5đ ⭐
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DraggableCard>
  );
};

// =============================================================
// 9. PRO STICKY NOTES LAYER ON FLIPBOOK (DRAGGABLE & VOICE TTS)
// =============================================================
export interface PageStickyNote {
  id: string;
  pageNumber: number;
  x: number;
  y: number;
  color: 'yellow' | 'green' | 'blue' | 'pink';
  content: string;
}

interface StickyNotesProps {
  pageNumber: number;
  notes: PageStickyNote[];
  onAddNote?: (note: PageStickyNote) => void;
  onUpdateNote: (noteId: string, content: string) => void;
  onDeleteNote: (noteId: string) => void;
  onUpdateColor?: (noteId: string, color: 'yellow' | 'green' | 'blue' | 'pink') => void;
  onUpdatePosition?: (noteId: string, x: number, y: number) => void;
}

export const StickyNotesLayer: React.FC<StickyNotesProps> = ({
  pageNumber,
  notes,
  onUpdateNote,
  onDeleteNote,
  onUpdateColor,
  onUpdatePosition
}) => {
  const pageNotes = notes.filter(n => n.pageNumber === pageNumber);
  const [collapsedNotes, setCollapsedNotes] = useState<{ [id: string]: boolean }>({});

  const handleSpeakNote = (content: string) => {
    if (!content.trim()) return;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(content);
      window.speechSynthesis.speak(utt);
    }
  };

  const toggleCollapse = (id: string) => {
    setCollapsedNotes(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <>
      {pageNotes.map(note => {
        const bgColors = {
          yellow: 'bg-amber-100/95 border-amber-300 text-amber-950 shadow-amber-900/10 focus-within:border-amber-500',
          green: 'bg-emerald-100/95 border-emerald-300 text-emerald-950 shadow-emerald-900/10 focus-within:border-emerald-500',
          blue: 'bg-sky-100/95 border-sky-300 text-sky-950 shadow-sky-900/10 focus-within:border-sky-500',
          pink: 'bg-rose-100/95 border-rose-300 text-rose-950 shadow-rose-900/10 focus-within:border-rose-500',
        };

        const isCollapsed = collapsedNotes[note.id];

        return (
          <div
            key={note.id}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            className={`sticky-note absolute z-25 p-2.5 rounded-2xl border shadow-xl text-xs space-y-1.5 transition-all group backdrop-blur-[4px] pointer-events-auto ${
              isCollapsed ? 'w-32' : 'w-48 sm:w-56'
            } ${bgColors[note.color] || bgColors.yellow}`}
            style={{ 
              left: `${note.x}%`, 
              top: `${note.y}%`,
              transform: 'translate(0, 0)'
            }}
          >
            {/* STICKY HEADER */}
            <div className="flex items-center justify-between pb-1 border-b border-black/10">
              <div 
                onClick={() => toggleCollapse(note.id)}
                className="flex items-center gap-1 font-black text-[10px] opacity-80 cursor-pointer select-none"
                title="Nhấp để thu gọn / mở rộng"
              >
                <StickyNote className="w-3 h-3" />
                <span className="truncate max-w-[80px]">Ghi chú #{note.id.slice(-3)}</span>
              </div>

              <div className="flex items-center gap-1">
                {/* TTS button */}
                {note.content && (
                  <button
                    onClick={() => handleSpeakNote(note.content)}
                    className="p-0.5 text-black/50 hover:text-black hover:bg-black/5 rounded cursor-pointer"
                    title="Đọc nội dung ghi chú"
                  >
                    <Volume2 className="w-3 h-3" />
                  </button>
                )}

                {/* Color dots */}
                {(['yellow', 'green', 'blue', 'pink'] as const).map(c => (
                  <button
                    key={c}
                    onClick={() => onUpdateColor && onUpdateColor(note.id, c)}
                    className={`w-2.5 h-2.5 rounded-full cursor-pointer transition-transform ${
                      note.color === c ? 'scale-125 ring-1 ring-black/40' : 'opacity-40 hover:opacity-100'
                    }`}
                    style={{
                      backgroundColor: c === 'yellow' ? '#f59e0b' : c === 'green' ? '#10b981' : c === 'blue' ? '#0ea5e9' : '#f43f5e'
                    }}
                  />
                ))}

                {/* Delete button */}
                <button
                  onClick={() => onDeleteNote(note.id)}
                  className="text-rose-600 hover:text-rose-800 opacity-60 group-hover:opacity-100 cursor-pointer font-black text-sm px-0.5 leading-none"
                  title="Xóa ghi chú"
                >
                  ×
                </button>
              </div>
            </div>

            {/* STICKY BODY */}
            {!isCollapsed && (
              <textarea
                rows={3}
                value={note.content}
                autoFocus={!note.content}
                onChange={(e) => onUpdateNote(note.id, e.target.value)}
                placeholder="Gõ ghi chú bài giảng, lưu ý ngữ pháp, từ vựng..."
                className="w-full bg-transparent resize-none outline-none font-sans text-xs placeholder:text-black/40 leading-snug font-medium"
              />
            )}
          </div>
        );
      })}
    </>
  );
};

// =============================================================
// 10. PRO TEXT BOXES LAYER ON FLIPBOOK (DRAGGABLE & RICH STYLING)
// =============================================================
export interface PageTextBoxItemProps {
  textBox: PageTextBox;
  onUpdate: (id: string, updates: Partial<PageTextBox>) => void;
  onDelete: (id: string) => void;
}

export const PageTextBoxItem: React.FC<PageTextBoxItemProps> = ({
  textBox,
  onUpdate,
  onDelete
}) => {
  const [isEditing, setIsEditing] = useState<boolean>(!textBox.text);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{ startX: number; startY: number; startLeft: number; startTop: number } | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('textarea, button, input, select')) return;
    
    e.stopPropagation();
    setIsDragging(true);
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startLeft: textBox.x,
      startTop: textBox.y
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging || !dragStartRef.current || !boxRef.current?.parentElement) return;
      const parentRect = boxRef.current.parentElement.getBoundingClientRect();
      if (parentRect.width === 0 || parentRect.height === 0) return;

      const deltaXPercent = ((e.clientX - dragStartRef.current.startX) / parentRect.width) * 100;
      const deltaYPercent = ((e.clientY - dragStartRef.current.startY) / parentRect.height) * 100;

      const newX = Math.max(1, Math.min(88, dragStartRef.current.startLeft + deltaXPercent));
      const newY = Math.max(1, Math.min(92, dragStartRef.current.startTop + deltaYPercent));

      onUpdate(textBox.id, { x: newX, y: newY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      dragStartRef.current = null;
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, textBox.id, onUpdate]);

  // Background styles
  const bgStyles: Record<string, string> = {
    transparent: 'bg-transparent border border-dashed border-slate-300/80 hover:border-sky-400 focus-within:border-sky-500 focus-within:bg-white/80',
    white: 'bg-white/95 border border-slate-200/90 shadow-md focus-within:ring-2 focus-within:ring-sky-400/50',
    yellow: 'bg-amber-50/95 border border-amber-300/90 shadow-sm focus-within:ring-2 focus-within:ring-amber-400/50',
    blue: 'bg-sky-50/95 border border-sky-300/90 shadow-sm focus-within:ring-2 focus-within:ring-sky-400/50',
    dark: 'bg-slate-900/95 border border-slate-700 shadow-md text-white focus-within:ring-2 focus-within:ring-slate-500',
    red: 'bg-rose-50/95 border border-rose-300/90 shadow-sm focus-within:ring-2 focus-within:ring-rose-400/50'
  };

  const fontSize = textBox.fontSize || 16;
  const color = textBox.color || (textBox.bgColor === 'dark' ? '#ffffff' : '#0f172a');
  const isBold = textBox.isBold || false;
  const currentBg = textBox.bgColor || 'transparent';

  return (
    <div
      ref={boxRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onMouseDown={handleMouseDown}
      onClick={(e) => e.stopPropagation()}
      className={`page-textbox absolute z-25 rounded-xl transition-all duration-75 select-none pointer-events-auto p-1.5 min-w-[140px] max-w-[80%] ${
        bgStyles[currentBg] || bgStyles.transparent
      } ${isDragging ? 'cursor-grabbing opacity-90 scale-[1.01]' : 'cursor-grab'}`}
      style={{
        left: `${textBox.x}%`,
        top: `${textBox.y}%`,
      }}
    >
      {/* FLOATING ACTION TOOLBAR ON HOVER OR EDITING */}
      {(isHovered || isEditing) && (
        <div 
          className="absolute -top-9 left-0 flex items-center gap-1 bg-slate-900/95 backdrop-blur-md text-white px-2 py-1 rounded-xl shadow-xl z-30 select-none text-xs whitespace-nowrap"
          onMouseDown={(e) => e.stopPropagation()}
        >
          {/* Drag grip icon */}
          <GripHorizontal className="w-3.5 h-3.5 text-slate-400 cursor-grab active:cursor-grabbing mr-0.5" />

          {/* Font size presets */}
          <div className="flex items-center gap-0.5 border-r border-slate-700 pr-1.5">
            {[13, 16, 20, 26].map(s => (
              <button
                key={s}
                onClick={() => onUpdate(textBox.id, { fontSize: s })}
                className={`px-1 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                  fontSize === s ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
                title={`Cỡ chữ ${s}px`}
              >
                {s === 13 ? 'S' : s === 16 ? 'M' : s === 20 ? 'L' : 'XL'}
              </button>
            ))}
          </div>

          {/* Bold toggle */}
          <button
            onClick={() => onUpdate(textBox.id, { isBold: !isBold })}
            className={`px-1.5 py-0.5 rounded text-[11px] font-black cursor-pointer transition-colors ${
              isBold ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="In đậm (Bold)"
          >
            B
          </button>

          {/* Color palette */}
          <div className="flex items-center gap-1 border-x border-slate-700 px-1.5">
            {['#0f172a', '#2563eb', '#dc2626', '#059669', '#d97706', '#7c3aed', '#ffffff'].map(c => (
              <button
                key={c}
                onClick={() => onUpdate(textBox.id, { color: c })}
                className={`w-3 h-3 rounded-full cursor-pointer transition-transform ${
                  color === c ? 'scale-125 ring-2 ring-sky-400' : 'opacity-80 hover:opacity-100'
                }`}
                style={{ backgroundColor: c }}
                title="Đổi màu chữ"
              />
            ))}
          </div>

          {/* Background switcher */}
          <div className="flex items-center gap-0.5 border-r border-slate-700 pr-1.5">
            {[
              { id: 'transparent', label: '∅', title: 'Trong suốt' },
              { id: 'white', label: '⬜', title: 'Nền trắng' },
              { id: 'yellow', label: '🟨', title: 'Nền vàng' },
              { id: 'blue', label: '🟦', title: 'Nền xanh' },
              { id: 'dark', label: '⬛', title: 'Nền tối' }
            ].map(b => (
              <button
                key={b.id}
                onClick={() => onUpdate(textBox.id, { bgColor: b.id as any })}
                className={`px-1 py-0.5 rounded text-[9px] cursor-pointer ${
                  currentBg === b.id ? 'bg-white/20' : 'opacity-70 hover:opacity-100'
                }`}
                title={b.title}
              >
                {b.label}
              </button>
            ))}
          </div>

          {/* Delete button */}
          <button
            onClick={() => onDelete(textBox.id)}
            className="p-0.5 text-rose-400 hover:text-rose-200 hover:bg-rose-900/50 rounded cursor-pointer"
            title="Xóa hộp văn bản"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* TEXTAREA INPUT */}
      <textarea
        ref={textareaRef}
        rows={1}
        value={textBox.text}
        autoFocus={!textBox.text}
        onFocus={() => setIsEditing(true)}
        onBlur={() => setIsEditing(false)}
        onChange={(e) => {
          onUpdate(textBox.id, { text: e.target.value });
          // Auto resize height
          e.target.style.height = 'auto';
          e.target.style.height = `${e.target.scrollHeight}px`;
        }}
        placeholder="Nhấp để gõ lời giải, ghi chú..."
        className="w-full bg-transparent resize-none outline-none leading-relaxed overflow-hidden block font-sans"
        style={{
          fontSize: `${fontSize}px`,
          color: color,
          fontWeight: isBold ? 700 : 500,
          minHeight: '28px'
        }}
      />
    </div>
  );
};

export interface PageTextBoxesLayerProps {
  pageNumber: number;
  textBoxes: PageTextBox[];
  onUpdateTextBox: (id: string, updates: Partial<PageTextBox>) => void;
  onDeleteTextBox: (id: string) => void;
}

export const PageTextBoxesLayer: React.FC<PageTextBoxesLayerProps> = ({
  pageNumber,
  textBoxes,
  onUpdateTextBox,
  onDeleteTextBox
}) => {
  const currentBoxes = textBoxes.filter(b => b.pageNumber === pageNumber);

  return (
    <>
      {currentBoxes.map(box => (
        <PageTextBoxItem
          key={box.id}
          textBox={box}
          onUpdate={onUpdateTextBox}
          onDelete={onDeleteTextBox}
        />
      ))}
    </>
  );
};

// =============================================================
// 11. TEACHER SPOTLIGHT OVERLAY (RỌI ĐÈN ĐIỂM NHẤN THEO CHUỘT)
// =============================================================
export interface SpotlightOverlayProps {
  active: boolean;
  onClose: () => void;
}

export const SpotlightOverlay: React.FC<SpotlightOverlayProps> = ({ active, onClose }) => {
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const [radius, setRadius] = useState<number>(140);

  useEffect(() => {
    if (!active) return;
    const handleMouseMove = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
    };
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.altKey || e.shiftKey) {
        e.preventDefault();
        setRadius(r => Math.max(70, Math.min(320, r - Math.sign(e.deltaY) * 15)));
      }
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('wheel', handleWheel);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div className="fixed inset-0 z-45 pointer-events-none select-none overflow-hidden">
      {/* Dark overlay with radial spotlight cut-out */}
      <div
        className="absolute inset-0 transition-opacity duration-300 pointer-events-none"
        style={{
          background: `radial-gradient(circle ${radius}px at ${pos.x}px ${pos.y}px, transparent 0%, transparent 95%, rgba(15, 23, 42, 0.78) 100%)`
        }}
      />

      {/* Spotlight ring highlight */}
      <div
        className="absolute rounded-full border-2 border-amber-400/80 shadow-[0_0_30px_rgba(251,191,36,0.35)] pointer-events-none transition-all duration-75"
        style={{
          left: `${pos.x - radius}px`,
          top: `${pos.y - radius}px`,
          width: `${radius * 2}px`,
          height: `${radius * 2}px`
        }}
      />

      {/* Floating control helper badge */}
      <div 
        className="fixed top-4 right-20 pointer-events-auto bg-slate-900/90 text-white backdrop-blur-md px-3 py-1.5 rounded-full border border-amber-500/30 text-xs shadow-xl flex items-center gap-2"
      >
        <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
        <span className="font-bold text-amber-300">Đèn rọi Spotlight</span>
        <span className="text-slate-400 text-[10px]">(Giữ Ctrl + Cuộn chuột đổi cỡ)</span>
        <div className="flex items-center gap-1 border-l border-slate-700 pl-2">
          <button 
            onClick={() => setRadius(r => Math.max(70, r - 25))} 
            className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold cursor-pointer"
            title="Thu nhỏ vùng rọi"
          >
            -
          </button>
          <span className="text-[10px] min-w-[28px] text-center font-mono">{radius}px</span>
          <button 
            onClick={() => setRadius(r => Math.min(320, r + 25))} 
            className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold cursor-pointer"
            title="Phóng to vùng rọi"
          >
            +
          </button>
          <button 
            onClick={onClose} 
            className="ml-1 px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 hover:bg-rose-500 hover:text-white text-[10px] font-bold cursor-pointer"
          >
            Tắt (S)
          </button>
        </div>
      </div>
    </div>
  );
};

// =============================================================
// 12. BLACKOUT SCREEN OVERLAY (TẬP TRUNG NHÌN GIÁO VIÊN)
// =============================================================
export interface BlackoutOverlayProps {
  active: boolean;
  onClose: () => void;
}

export const BlackoutOverlay: React.FC<BlackoutOverlayProps> = ({ active, onClose }) => {
  if (!active) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/98 backdrop-blur-xl flex flex-col items-center justify-center text-white cursor-pointer select-none p-6"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="text-center max-w-md space-y-4"
      >
        <div className="w-16 h-16 rounded-3xl bg-slate-900 border border-slate-800 text-sky-400 mx-auto flex items-center justify-center shadow-2xl">
          <Eye className="w-8 h-8 animate-pulse" />
        </div>
        <h2 className="text-2xl font-black tracking-tight text-slate-100">
          Tạm dừng chia sẻ màn hình
        </h2>
        <p className="text-sm text-slate-400 leading-relaxed">
          Hãy hướng sự chú ý lên giáo viên và webcam giảng bài. Nhấp chuột hoặc bấm phím <kbd className="px-2 py-0.5 bg-slate-800 rounded font-mono text-sky-400 border border-slate-700">B</kbd> để tiếp tục bài học.
        </p>
        <div className="pt-4">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-full bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs shadow-lg shadow-sky-500/25 transition-all cursor-pointer"
          >
            Tiếp tục hiển thị sách (Bấm B hoặc nhấp chuột)
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

// =============================================================
// 13. KEYBOARD SHORTCUTS QUICK CHEATSHEET MODAL
// =============================================================
export interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const shortcuts = [
    { key: 'Phím cách / Space', desc: 'Chuyển sang trang tiếp theo' },
    { key: '← / Mũi tên Trái', desc: 'Quay lại trang trước' },
    { key: '→ / Mũi tên Phải', desc: 'Sang trang tiếp theo' },
    { key: 'P', desc: 'Bật / Tắt Chế độ trình chiếu siêu gọn (Presenter Mode)' },
    { key: 'M', desc: 'Bật / Tắt Trình phát Audio & Video bài giảng' },
    { key: 'T', desc: 'Bật / Tắt Hộp văn bản (gõ chữ trực tiếp lên trang)' },
    { key: 'L', desc: 'Bật / Tắt Bút Laser chỉ điểm' },
    { key: 'S', desc: 'Bật / Tắt Đèn rọi Spotlight' },
    { key: 'C', desc: 'Bật / Tắt Rèm che bài & giấu đáp án' },
    { key: 'B', desc: 'Bật / Tắt Màn hình đen tập trung (Blackout)' },
    { key: 'F', desc: 'Bật / Tắt Toàn màn hình (Fullscreen)' },
    { key: 'Ctrl + Cuộn chuột', desc: 'Phóng to / Thu nhỏ trang sách' },
    { key: 'Esc', desc: 'Thoát chế độ trình chiếu / Đặt lại con trỏ chuột' },
    { key: '?', desc: 'Mở bảng phím tắt này' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm select-none pointer-events-auto">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden flex flex-col"
      >
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-black text-sm">
            <Sliders className="w-4 h-4 text-sky-400" />
            <span>Phím Tắt Trình Chiếu Nhanh Cho Giáo Viên</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 max-h-[65vh] overflow-y-auto divide-y divide-slate-100">
          {shortcuts.map((sc, i) => (
            <div key={i} className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-slate-700">{sc.desc}</span>
              <kbd className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-900 border border-slate-300/80 font-mono text-[11px] font-bold shrink-0 shadow-2xs">
                {sc.key}
              </kbd>
            </div>
          ))}
        </div>

        <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Dạy online qua Google Meet / Zoom mượt mà</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-full bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 cursor-pointer"
          >
            Đã hiểu
          </button>
        </div>
      </motion.div>
    </div>
  );
};


