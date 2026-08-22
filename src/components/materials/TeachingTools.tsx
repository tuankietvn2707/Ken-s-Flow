import React, { useState, useEffect, useRef } from 'react';
import { 
  Timer, Play, Pause, RotateCcw, Award, Star, 
  Volume2, VolumeX, Dices, Users, Eye, EyeOff, 
  StickyNote, Search, Camera, Copy, Plus, X, 
  Check, Trash2, Maximize2, Minimize2, Move, 
  Sparkles, RefreshCw, Bookmark, PenTool, Eraser
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { Student } from '../../types';

// Audio Chime Synthesis using Web Audio API
function playAlertChime(type: 'timer' | 'win' | 'star' | 'dice') {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    if (type === 'timer') {
      // Gentle school bell chime
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.15);
        gain.gain.setValueAtTime(0.3, ctx.currentTime + idx * 0.15);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.15 + 0.8);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.15);
        osc.stop(ctx.currentTime + idx * 0.15 + 0.85);
      });
    } else if (type === 'star') {
      // Pleasant coin/star chime
      [587.33, 880, 1174.66].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.08);
        gain.gain.setValueAtTime(0.2, ctx.currentTime + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.08 + 0.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.08);
        osc.stop(ctx.currentTime + idx * 0.08 + 0.55);
      });
    } else if (type === 'win') {
      // Victory fanfare
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.1);
        gain.gain.setValueAtTime(0.25, ctx.currentTime + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.1 + 0.7);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.1);
        osc.stop(ctx.currentTime + idx * 0.1 + 0.75);
      });
    } else if (type === 'dice') {
      // Dice rattle
      for (let i = 0; i < 5; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(200 + Math.random() * 300, ctx.currentTime + i * 0.05);
        gain.gain.setValueAtTime(0.15, ctx.currentTime + i * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.05 + 0.06);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.05);
        osc.stop(ctx.currentTime + i * 0.05 + 0.07);
      }
    }
  } catch (e) {
    // Ignore audio context error
  }
}

// -------------------------------------------------------------
// 1. TEACHING TIMER & STOPWATCH
// -------------------------------------------------------------
interface TimerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TeachingTimerModal: React.FC<TimerModalProps> = ({ isOpen, onClose }) => {
  const [mode, setMode] = useState<'countdown' | 'stopwatch'>('countdown');
  const [secondsLeft, setSecondsLeft] = useState<number>(300); // 5 min default
  const [initialSeconds, setInitialSeconds] = useState<number>(300);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [stopwatchSeconds, setStopwatchSeconds] = useState<number>(0);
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
  };

  const handleReset = () => {
    setIsRunning(false);
    if (mode === 'countdown') {
      setSecondsLeft(initialSeconds);
    } else {
      setStopwatchSeconds(0);
    }
  };

  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!isOpen) return null;

  return (
    <div className={`fixed z-50 transition-all pointer-events-none ${isMinimized ? 'bottom-4 right-4' : 'bottom-20 right-6 flex items-end justify-end p-4'}`}>
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className={`bg-white border border-slate-200 rounded-2xl shadow-2xl p-5 pointer-events-auto ${isMinimized ? 'w-64 p-3 border-2 border-sky-400' : 'w-full max-w-sm'}`}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 font-bold text-slate-800 text-sm">
            <Timer className="w-4 h-4 text-sky-600" />
            <span>{mode === 'countdown' ? 'Đồng Hồ Đếm Ngược' : 'Bấm Giờ Bài Học'}</span>
          </div>
          <div className="flex items-center gap-1">
            <button 
              onClick={() => setIsMinimized(!isMinimized)} 
              className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
              title={isMinimized ? 'Mở rộng' : 'Thu nhỏ'}
            >
              {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
            </button>
            <button 
              onClick={onClose} 
              className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!isMinimized && (
          <div className="flex items-center gap-2 my-3 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
            <button
              onClick={() => { setMode('countdown'); setIsRunning(false); }}
              className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${mode === 'countdown' ? 'bg-white text-sky-700 shadow-xs font-bold' : 'text-slate-600'}`}
            >
              Đếm ngược
            </button>
            <button
              onClick={() => { setMode('stopwatch'); setIsRunning(false); }}
              className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${mode === 'stopwatch' ? 'bg-white text-sky-700 shadow-xs font-bold' : 'text-slate-600'}`}
            >
              Bấm giờ
            </button>
          </div>
        )}

        {/* TIME DISPLAY */}
        <div className="py-4 text-center">
          <div className={`font-mono font-black tracking-tight text-slate-900 ${isMinimized ? 'text-3xl' : 'text-5xl'}`}>
            {formatTime(mode === 'countdown' ? secondsLeft : stopwatchSeconds)}
          </div>
          {mode === 'countdown' && !isMinimized && (
            <div className="w-full bg-slate-100 h-2 rounded-full mt-3 overflow-hidden">
              <div 
                className="bg-sky-500 h-full transition-all duration-1000"
                style={{ width: `${(secondsLeft / Math.max(initialSeconds, 1)) * 100}%` }}
              />
            </div>
          )}
        </div>

        {/* PRESET QUICK BUTTONS FOR COUNTDOWN */}
        {mode === 'countdown' && !isMinimized && (
          <div className="grid grid-cols-5 gap-1.5 mb-4">
            {[30, 60, 120, 180, 300].map(s => (
              <button
                key={s}
                onClick={() => handleSetCountdown(s)}
                className={`py-1.5 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                  initialSeconds === s ? 'bg-sky-50 border-sky-400 text-sky-700 font-black' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {s < 60 ? `${s}s` : `${s / 60}m`}
              </button>
            ))}
          </div>
        )}

        {/* CONTROLS */}
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setIsRunning(!isRunning)}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs ${
              isRunning 
                ? 'bg-amber-500 hover:bg-amber-600 text-white' 
                : 'bg-sky-600 hover:bg-sky-700 text-white'
            }`}
          >
            {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isRunning ? 'Tạm dừng' : 'Bắt đầu'}</span>
          </button>

          <button
            onClick={handleReset}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1 cursor-pointer"
            title="Đặt lại"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </div>
  );
};

// -------------------------------------------------------------
// 2. RANDOM STUDENT PICKER & LUCKY WHEEL
// -------------------------------------------------------------
interface StudentPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
}

export const RandomStudentPickerModal: React.FC<StudentPickerModalProps> = ({ isOpen, onClose, students }) => {
  const [namesText, setNamesText] = useState<string>('');
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [selectedWinner, setSelectedWinner] = useState<string | null>(null);

  useEffect(() => {
    if (students.length > 0) {
      setNamesText(students.map(s => s.name).join('\n'));
    } else {
      setNamesText('Nguyễn Văn An\nTrần Thị Mai\nLê Hoàng Nam\nPhạm Quốc Huy\nĐỗ Hải Yến\nVũ Đức Minh');
    }
  }, [students]);

  const candidateList = namesText.split('\n').map(n => n.trim()).filter(Boolean);

  const handlePickRandom = () => {
    if (candidateList.length === 0) {
      toast.error('Vui lòng nhập danh sách học sinh!');
      return;
    }

    setIsSpinning(true);
    setSelectedWinner(null);

    let count = 0;
    const maxCycles = 20;
    const interval = setInterval(() => {
      const randomIdx = Math.floor(Math.random() * candidateList.length);
      setSelectedWinner(candidateList[randomIdx]);
      count++;
      if (count >= maxCycles) {
        clearInterval(interval);
        const finalWinner = candidateList[Math.floor(Math.random() * candidateList.length)];
        setSelectedWinner(finalWinner);
        setIsSpinning(false);
        playAlertChime('win');
        toast.success(`🎉 Chúc mừng bạn: ${finalWinner}`);
      }
    }, 100);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-20 right-6 z-50 flex items-end justify-end p-4 pointer-events-none">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="bg-white border border-slate-200 rounded-3xl shadow-2xl p-6 w-[360px] space-y-4 pointer-events-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 font-bold text-slate-800 text-sm">
            <Sparkles className="w-4 h-4 text-purple-600" />
            <span>Gọi Tên Học Sinh Ngẫu Nhiên</span>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* WINNER SPOTLIGHT */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-purple-50 via-indigo-50 to-sky-50 border border-purple-200 text-center relative overflow-hidden">
          <div className="text-xs font-semibold text-purple-700 uppercase tracking-wider mb-2">
            {isSpinning ? 'Đang quay ngẫu nhiên...' : 'Học sinh được chọn'}
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 min-h-[44px] flex items-center justify-center">
            {selectedWinner ? (
              <span className={`transition-transform duration-150 ${isSpinning ? 'scale-105 opacity-80' : 'scale-110 text-purple-700 font-extrabold'}`}>
                {selectedWinner}
              </span>
            ) : (
              <span className="text-slate-400 text-base font-normal">Nhấn nút bên dưới để chọn</span>
            )}
          </div>
        </div>

        {/* CANDIDATES LIST */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
            <span>Danh sách ({candidateList.length} bạn):</span>
            <span className="text-[11px] text-slate-400">1 học sinh mỗi dòng</span>
          </div>
          <textarea
            rows={4}
            value={namesText}
            onChange={(e) => setNamesText(e.target.value)}
            placeholder="Nhập tên học sinh..."
            className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-purple-500 focus:ring-1 focus:ring-purple-400 outline-none resize-none text-slate-800"
          />
        </div>

        <button
          onClick={handlePickRandom}
          disabled={isSpinning || candidateList.length === 0}
          className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-purple-600/20 disabled:opacity-50 cursor-pointer active:scale-98 transition-all"
        >
          <RefreshCw className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
          <span>{isSpinning ? 'Đang quay...' : '🎲 Quay Ngẫu Nhiên'}</span>
        </button>
      </motion.div>
    </div>
  );
};

// -------------------------------------------------------------
// 3. REWARD STARS & LIVE SCOREBOARD
// -------------------------------------------------------------
interface RewardScoresModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
}

export const RewardScoresModal: React.FC<RewardScoresModalProps> = ({ isOpen, onClose, students }) => {
  const [scores, setScores] = useState<{ [id: string]: number }>({});

  const studentList = students.length > 0 ? students : [
    { id: '1', name: 'Nguyễn Văn An' },
    { id: '2', name: 'Trần Thị Mai' },
    { id: '3', name: 'Lê Hoàng Nam' },
    { id: '4', name: 'Phạm Quốc Huy' },
    { id: '5', name: 'Đỗ Hải Yến' },
  ];

  const handleAddStar = (id: string) => {
    setScores(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
    playAlertChime('star');
  };

  const handleMinusStar = (id: string) => {
    setScores(prev => ({ ...prev, [id]: Math.max(0, (prev[id] || 0) - 1) }));
  };

  const handleResetStars = () => {
    if (window.confirm('Đặt lại tất cả điểm thưởng về 0?')) {
      setScores({});
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-20 right-6 z-50 flex items-end justify-end p-4 pointer-events-none">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="bg-white border border-slate-200 rounded-3xl shadow-2xl p-6 w-[360px] space-y-4 max-h-[85vh] flex flex-col pointer-events-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2 font-bold text-slate-800 text-sm">
            <Award className="w-4 h-4 text-amber-500" />
            <span>Bảng Sao Thưởng & Tích Điểm</span>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {studentList.map(st => {
            const count = scores[st.id] || 0;
            return (
              <div 
                key={st.id} 
                className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 hover:border-amber-300 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 font-black text-xs flex items-center justify-center">
                    {st.name.charAt(0)}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">{st.name}</div>
                    <div className="flex items-center gap-1 text-[11px] text-amber-600 font-bold">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                      <span>{count} sao</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleMinusStar(st.id)}
                    className="w-7 h-7 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs flex items-center justify-center cursor-pointer"
                    title="Trừ 1 sao"
                  >
                    -
                  </button>
                  <button
                    onClick={() => handleAddStar(st.id)}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center gap-1 cursor-pointer shadow-xs active:scale-95"
                    title="Cộng 1 sao"
                  >
                    <Plus className="w-3 h-3" />
                    <span>+1 ⭐</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs shrink-0">
          <button 
            onClick={handleResetStars}
            className="text-rose-500 hover:text-rose-700 font-medium cursor-pointer"
          >
            Đặt lại điểm
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </motion.div>
    </div>
  );
};

// -------------------------------------------------------------
// 4. VIRTUAL READING FOCUS RULER (THƯỚC KẺ DẪN ĐỌC TẬP TRUNG)
// -------------------------------------------------------------
interface ReadingRulerProps {
  active: boolean;
  onClose: () => void;
}

export const ReadingRulerOverlay: React.FC<ReadingRulerProps> = ({ active, onClose }) => {
  const [topPos, setTopPos] = useState<number>(300);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        setTopPos(Math.max(60, Math.min(window.innerHeight - 80, e.clientY - 25)));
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
      className="fixed inset-x-0 z-40 pointer-events-none select-none h-0"
      style={{ top: `${topPos}px` }}
    >
      <div 
        onMouseDown={() => setIsDragging(true)}
        className="w-full h-14 bg-amber-400/25 border-y-2 border-amber-500/80 shadow-md backdrop-blur-[1px] flex items-center justify-between px-6 cursor-grab active:cursor-grabbing group transition-colors hover:bg-amber-400/35 pointer-events-auto"
      >
        <div className="flex items-center gap-2 bg-amber-500 text-slate-950 px-2.5 py-1 rounded-full text-[10px] font-black tracking-wide shadow-xs">
          <Move className="w-3 h-3" />
          <span>Thước kẻ tập trung (Kéo lên/xuống)</span>
        </div>

        <button
          onClick={onClose}
          className="w-6 h-6 rounded-full bg-slate-900/60 hover:bg-slate-900 text-white flex items-center justify-center cursor-pointer pointer-events-auto"
          title="Tắt thước kẻ"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// 5. CLASSROOM CURTAIN / ANSWER MASK (RÈM CHE BÀI HỌC)
// -------------------------------------------------------------
interface ClassroomCurtainProps {
  active: boolean;
  onClose: () => void;
}

export const ClassroomCurtainOverlay: React.FC<ClassroomCurtainProps> = ({ active, onClose }) => {
  const [curtainHeight, setCurtainHeight] = useState<number>(240);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        setCurtainHeight(Math.max(80, Math.min(window.innerHeight - 100, e.clientY)));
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
      className="fixed inset-x-0 top-12 z-35 bg-slate-900/90 text-white flex flex-col justify-between shadow-2xl backdrop-blur-md transition-all select-none pointer-events-auto"
      style={{ height: `${curtainHeight}px` }}
    >
      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
          <EyeOff className="w-4 h-4 text-sky-400" />
          <span>Rèm che nội dung & đáp án bài học</span>
        </div>
        <button onClick={onClose} className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer pointer-events-auto">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div 
        onMouseDown={() => setIsDragging(true)}
        className="w-full h-8 bg-sky-600 hover:bg-sky-500 cursor-row-resize flex items-center justify-center gap-2 text-[11px] font-bold text-white shadow-lg pointer-events-auto"
      >
        <Move className="w-3.5 h-3.5 rotate-90" />
        <span>Kéo để che hoặc mở dần đáp án</span>
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// 6. QUICK FLOATING WHITEBOARD / SCRATCHPAD (BẢNG TRẮNG NHÁP)
// -------------------------------------------------------------
interface WhiteboardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WhiteboardModal: React.FC<WhiteboardModalProps> = ({ isOpen, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState<string>('#0284c7');
  const [lineWidth, setLineWidth] = useState<number>(3);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [boardType, setBoardType] = useState<'white' | 'grid' | 'black'>('white');

  const startDraw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const stopDraw = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-4xl h-[80vh] flex flex-col overflow-hidden pointer-events-auto"
      >
        {/* HEADER TOOLBAR */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 bg-slate-50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <PenTool className="w-4 h-4 text-sky-600" />
              <span>Bảng Trắng Giảng Giải Nhanh</span>
            </div>

            <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
              {['#0f172a', '#0284c7', '#16a34a', '#dc2626', '#d97706', '#9333ea'].map(c => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${color === c ? 'scale-125 ring-2 ring-slate-400' : 'opacity-70'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>

            <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 text-xs">
              <button 
                onClick={() => setBoardType('white')}
                className={`px-2 py-1 rounded-lg ${boardType === 'white' ? 'bg-slate-200 font-bold' : 'text-slate-600'}`}
              >
                Trắng
              </button>
              <button 
                onClick={() => setBoardType('grid')}
                className={`px-2 py-1 rounded-lg ${boardType === 'grid' ? 'bg-slate-200 font-bold' : 'text-slate-600'}`}
              >
                Ô ly
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={clearCanvas}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
              <span>Xóa bảng</span>
            </button>
            <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* CANVAS DRAWING AREA */}
        <div 
          className={`flex-1 relative overflow-hidden ${
            boardType === 'grid' 
              ? 'bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:16px_16px] bg-white' 
              : 'bg-white'
          }`}
        >
          <canvas
            ref={canvasRef}
            width={1200}
            height={800}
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

// -------------------------------------------------------------
// 7. TEXT-TO-SPEECH PRONUNCIATION (PHÁT ÂM TIẾNG ANH CHUẨN)
// -------------------------------------------------------------
interface TtsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TextToSpeechModal: React.FC<TtsModalProps> = ({ isOpen, onClose }) => {
  const [text, setText] = useState<string>('Welcome to today\'s lesson! Please listen and repeat carefully.');
  const [rate, setRate] = useState<number>(1.0);
  const [lang, setLang] = useState<string>('en-US');
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const handleSpeak = () => {
    if (!('speechSynthesis' in window)) {
      toast.error('Trình duyệt không hỗ trợ phát âm giọng nói SpeechSynthesis');
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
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

  return (
    <div className="fixed bottom-20 right-6 z-50 flex items-end justify-end p-4 pointer-events-none">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="bg-white border border-slate-200 rounded-3xl shadow-2xl p-6 w-[360px] space-y-4 pointer-events-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 font-bold text-slate-800 text-sm">
            <Volume2 className="w-4 h-4 text-sky-600" />
            <span>Phát Âm & Luyện Nghe Chuẩn Bản Xứ</span>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700">Đoạn văn bản cần phát âm mẫu:</label>
          <textarea
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Nhập từ vựng hoặc đoạn văn..."
            className="w-full text-xs sm:text-sm p-3 rounded-2xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-sky-500 focus:ring-1 focus:ring-sky-400 outline-none resize-none text-slate-800"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="text-[11px] font-semibold text-slate-600">Giọng đọc / Ngôn ngữ:</label>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="w-full mt-1 p-2 rounded-xl border border-slate-300 bg-slate-50 text-slate-800 font-medium outline-none"
            >
              <option value="en-US">🇺🇸 Tiếng Anh (Mỹ - US)</option>
              <option value="en-GB">🇬🇧 Tiếng Anh (Anh - UK)</option>
              <option value="en-AU">🇦🇺 Tiếng Anh (Úc - AU)</option>
              <option value="vi-VN">🇻🇳 Tiếng Việt (VN)</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-600">Tốc độ đọc: {rate}x</label>
            <input 
              type="range"
              min={0.5}
              max={1.5}
              step={0.1}
              value={rate}
              onChange={(e) => setRate(parseFloat(e.target.value))}
              className="w-full mt-2 accent-sky-600"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2">
          <button
            onClick={handleSpeak}
            className={`flex-1 py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md ${
              isSpeaking 
                ? 'bg-amber-500 text-white animate-pulse' 
                : 'bg-sky-600 hover:bg-sky-700 text-white'
            }`}
          >
            <Volume2 className="w-4 h-4" />
            <span>{isSpeaking ? 'Đang phát âm...' : '🔊 Đọc To Đoạn Này'}</span>
          </button>

          {isSpeaking && (
            <button
              onClick={handleStop}
              className="px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
            >
              Dừng
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};

// -------------------------------------------------------------
// 8. VIRTUAL 3D DICE & GROUP GENERATOR (XÚC XẮC & CHIA NHÓM)
// -------------------------------------------------------------
interface DiceAndTeamsModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
}

export const DiceAndTeamsModal: React.FC<DiceAndTeamsModalProps> = ({ isOpen, onClose, students }) => {
  const [diceValue, setDiceValue] = useState<number>(6);
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [numTeams, setNumTeams] = useState<number>(2);
  const [teams, setTeams] = useState<{ [teamName: string]: string[] }>({});

  const handleRollDice = () => {
    setIsRolling(true);
    let count = 0;
    playAlertChime('dice');
    const interval = setInterval(() => {
      setDiceValue(Math.floor(Math.random() * 6) + 1);
      count++;
      if (count >= 12) {
        clearInterval(interval);
        setDiceValue(Math.floor(Math.random() * 6) + 1);
        setIsRolling(false);
      }
    }, 80);
  };

  const handleGenerateTeams = () => {
    const studentNames = students.length > 0 
      ? students.map(s => s.name)
      : ['An', 'Bình', 'Chi', 'Dũng', 'Hương', 'Khánh', 'Linh', 'Minh'];

    // Shuffle
    const shuffled = [...studentNames].sort(() => 0.5 - Math.random());
    const result: { [teamName: string]: string[] } = {};
    for (let i = 1; i <= numTeams; i++) {
      result[`Đội ${i}`] = [];
    }

    shuffled.forEach((name, idx) => {
      const teamKey = `Đội ${(idx % numTeams) + 1}`;
      result[teamKey].push(name);
    });

    setTeams(result);
    playAlertChime('win');
    toast.success(`Đã chia thành ${numTeams} nhóm ngẫu nhiên!`);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-20 right-6 z-50 flex items-end justify-end p-4 pointer-events-none">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="bg-white border border-slate-200 rounded-3xl shadow-2xl p-6 w-[360px] space-y-4 max-h-[85vh] flex flex-col pointer-events-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2 font-bold text-slate-800 text-sm">
            <Dices className="w-4 h-4 text-emerald-600" />
            <span>Thảy Xúc Xắc & Chia Nhóm Trò Chơi</span>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* DICE SECTION */}
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-around">
          <div 
            onClick={handleRollDice}
            className={`w-20 h-20 bg-white rounded-2xl border-2 border-emerald-400 shadow-md flex items-center justify-center text-4xl font-black text-emerald-700 cursor-pointer transition-transform ${isRolling ? 'rotate-180 scale-95' : 'hover:scale-105'}`}
            title="Nhấp để thảy xúc xắc"
          >
            {diceValue}
          </div>
          <div>
            <div className="text-xs font-bold text-emerald-950">Xúc xắc may mắn</div>
            <div className="text-[11px] text-emerald-700 mb-2">Dùng cho game board trong sách</div>
            <button
              onClick={handleRollDice}
              disabled={isRolling}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer shadow-xs"
            >
              {isRolling ? 'Đang lăn...' : '🎲 Thảy xúc xắc'}
            </button>
          </div>
        </div>

        {/* TEAM GENERATOR SECTION */}
        <div className="flex-1 overflow-y-auto space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700">Chia nhóm học tập:</span>
            <div className="flex items-center gap-1">
              {[2, 3, 4].map(n => (
                <button
                  key={n}
                  onClick={() => setNumTeams(n)}
                  className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${numTeams === n ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}`}
                >
                  {n} Nhóm
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleGenerateTeams}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Users className="w-4 h-4" />
            <span>Chia Nhóm Tự Động</span>
          </button>

          {Object.keys(teams).length > 0 && (
            <div className="grid grid-cols-2 gap-2 pt-2">
              {Object.entries(teams).map(([teamName, members]) => (
                <div key={teamName} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="font-black text-slate-900 mb-1 text-emerald-700">{teamName} ({members.length})</div>
                  <div className="space-y-0.5 text-slate-600">
                    {members.map((m, i) => (
                      <div key={i} className="line-clamp-1">• {m}</div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

// -------------------------------------------------------------
// 9. INTERACTIVE STICKY NOTES ON PAGE (GHI CHÚ DÁN)
// -------------------------------------------------------------
export interface PageStickyNote {
  id: string;
  pageNumber: number;
  x: number; // percentage
  y: number; // percentage
  color: 'yellow' | 'green' | 'blue' | 'pink';
  content: string;
}

interface StickyNotesProps {
  pageNumber: number;
  notes: PageStickyNote[];
  onAddNote: (note: PageStickyNote) => void;
  onUpdateNote: (noteId: string, content: string) => void;
  onDeleteNote: (noteId: string) => void;
}

export const StickyNotesLayer: React.FC<StickyNotesProps> = ({
  pageNumber,
  notes,
  onUpdateNote,
  onDeleteNote
}) => {
  const pageNotes = notes.filter(n => n.pageNumber === pageNumber);

  return (
    <>
      {pageNotes.map(note => {
        const bgColors = {
          yellow: 'bg-amber-100 border-amber-300 text-amber-950',
          green: 'bg-emerald-100 border-emerald-300 text-emerald-950',
          blue: 'bg-sky-100 border-sky-300 text-sky-950',
          pink: 'bg-rose-100 border-rose-300 text-rose-950',
        };

        return (
          <div
            key={note.id}
            className={`sticky-note absolute z-25 p-2.5 rounded-xl border shadow-lg w-40 text-xs space-y-1.5 transition-transform duration-100 group ${bgColors[note.color] || bgColors.yellow}`}
            style={{ left: `${note.x}%`, top: `${note.y}%` }}
          >
            <div className="flex items-center justify-between pb-1 border-b border-black/10">
              <div className="flex items-center gap-1 font-bold text-[10px] opacity-70">
                <StickyNote className="w-3 h-3" />
                <span>Ghi chú</span>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteNote(note.id);
                }}
                className="text-rose-600 hover:text-rose-800 opacity-0 group-hover:opacity-100 cursor-pointer font-bold text-xs"
                title="Xóa ghi chú"
              >
                ×
              </button>
            </div>

            <textarea
              rows={3}
              value={note.content}
              onChange={(e) => onUpdateNote(note.id, e.target.value)}
              placeholder="Gõ ghi chú từ vựng/bài giảng..."
              className="w-full bg-transparent resize-none outline-none font-sans text-xs placeholder:text-black/40 leading-snug"
            />
          </div>
        );
      })}
    </>
  );
};
