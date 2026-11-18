import React from 'react';
import { motion } from 'motion/react';
import { Sparkles, Zap, Palette } from 'lucide-react';
import NationalDayThemeBanner, { SharpStar, NationalDaySubStyle } from '../../dashboard/NationalDayThemeBanner';

interface LevelInfo {
  levelNum: number;
  title: string;
  currentXP: number;
  nextXP: number;
  percent: number;
  label: string;
}

interface DashboardGreetingCardProps {
  studentFullName: string;
  fallbackName?: string;
  levelInfo: LevelInfo;
  latestTeacherComment: string;
  isNationalDayTheme: boolean;
  subStyle: NationalDaySubStyle;
  onChangeSubStyle?: (style: NationalDaySubStyle) => void;
  onOpenThemeSettings?: () => void;
}

export const DashboardGreetingCard: React.FC<DashboardGreetingCardProps> = ({
  studentFullName,
  fallbackName,
  levelInfo,
  latestTeacherComment,
  isNationalDayTheme,
  subStyle,
  onChangeSubStyle,
  onOpenThemeSettings,
}) => {
  const displayName = studentFullName || fallbackName || 'học viên';

  return (
    <>
      {isNationalDayTheme && (
        <div className="space-y-3">
          <NationalDayThemeBanner
            subStyle={subStyle}
            onChangeSubStyle={onChangeSubStyle}
            onOpenThemeSettings={onOpenThemeSettings}
          />

          <div className="flex items-center justify-between bg-red-950/80 backdrop-blur-md border border-[#ffc107]/40 px-4 py-2.5 rounded-2xl shadow-md">
            <div className="flex items-center gap-2">
              <SharpStar className="w-4 h-4 text-[#ffff00] fill-[#ffff00] animate-pulse" />
              <span className="text-xs font-black text-white uppercase tracking-wider">Tùy chỉnh kiểu 2/9:</span>
            </div>
            <div className="flex items-center gap-1.5">
              {[
                { id: 'classic-red', label: 'Cổ điển' },
                { id: 'crimson-gold', label: 'Đỏ nhung' },
                { id: 'clean-white', label: 'Trắng đỏ' },
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => onChangeSubStyle && onChangeSubStyle(st.id as NationalDaySubStyle)}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-xl transition-all cursor-pointer border ${
                    subStyle === st.id
                      ? 'bg-[#ffff00] text-[#da251d] border-[#ffc107] font-black shadow-xs'
                      : 'bg-red-900/60 text-amber-200 border-red-700/50 hover:bg-red-800'
                  }`}
                >
                  {st.label}
                </button>
              ))}
              {onOpenThemeSettings && (
                <button
                  onClick={onOpenThemeSettings}
                  className="p-1.5 bg-[#ffff00] text-[#da251d] hover:bg-yellow-300 rounded-xl transition-all cursor-pointer border border-[#ffc107] ml-1"
                  title="Cài đặt Theme"
                >
                  <Palette className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {isNationalDayTheme ? (
        <div className="bg-gradient-to-r from-red-950 via-red-900 to-amber-950 rounded-[22px] sm:rounded-[28px] p-4 sm:p-6 text-white shadow-xl relative overflow-hidden space-y-3 sm:space-y-4 border-2 border-[#ffc107]/60 border-b-[6px] sm:border-b-[8px] border-b-[#ffc107]/90 hover:-translate-y-0.5 transition-all duration-300">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#ffff00]/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-red-600/20 rounded-full blur-xl -ml-6 -mb-6 pointer-events-none" />

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 relative z-10">
            <div className="shrink-0 bg-[#ffff00]/20 p-3.5 rounded-2xl border-2 border-[#ffc107]/60 shadow-inner flex items-center justify-center">
              <SharpStar className="w-8 h-8 text-[#ffff00] fill-[#ffff00] animate-pulse" />
            </div>
            <div className="flex-1 space-y-1">
              <h3 className="text-xl sm:text-2xl font-black tracking-tight text-[#ffff00] drop-shadow-md">
                {`Chào mừng ${displayName} quay trở lại! ✨`}
              </h3>
              <p className="text-xs sm:text-sm font-medium text-amber-100/90 leading-relaxed">
                Hăng hái thi đua học tập tốt, hoàn thành bài tập xuất sắc và gặt hái nhiều kết quả rực rỡ nhé!
              </p>
            </div>
          </div>

          <div className="bg-red-950/70 backdrop-blur-md rounded-2xl p-4 border border-[#ffc107]/30 shadow-inner space-y-2 relative z-10">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-xl bg-[#ffff00] text-red-950 flex items-center justify-center text-xs font-black shadow-xs">
                  L{levelInfo.levelNum}
                </span>
                <span className="text-sm font-black text-[#ffff00]">{levelInfo.label}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-black text-amber-200 bg-red-900/80 px-2.5 py-1 rounded-full border border-red-700/50">
                <Zap className="w-3.5 h-3.5 fill-[#ffff00] text-[#ffff00]" />
                <span>
                  {levelInfo.currentXP} / {levelInfo.nextXP} XP
                </span>
              </div>
            </div>

            <div className="w-full bg-red-950/80 h-2.5 rounded-full overflow-hidden p-0.5 border border-red-800/60">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${levelInfo.percent}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-[#ffff00] shadow-xs"
              />
            </div>
          </div>

          <div className="bg-amber-100/10 backdrop-blur-md border border-[#ffc107]/40 rounded-2xl p-3.5 flex items-start gap-3 shadow-xs relative z-10">
            <div className="w-8 h-8 rounded-xl bg-[#ffff00]/20 text-[#ffff00] flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-200">
                  Teacher's Note • Lời khen gần nhất
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#ffff00]" />
              </div>
              <p className="text-xs sm:text-sm font-medium text-amber-100 leading-relaxed italic">
                "{latestTeacherComment}"
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-gradient-to-br from-white via-sky-50/60 to-emerald-50/40 rounded-[22px] sm:rounded-[28px] p-4 sm:p-7 text-slate-800 shadow-sm relative overflow-hidden space-y-3 sm:space-y-4 border-2 border-slate-200/90 border-b-[5px] sm:border-b-[6px] border-b-slate-300 hover:-translate-y-0.5 transition-all duration-300">
          <div className="absolute top-0 right-0 w-40 h-40 bg-sky-200/20 rounded-full blur-3xl -mr-12 -mt-12 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-emerald-200/20 rounded-full blur-2xl -ml-8 -mb-8 pointer-events-none" />

          <div className="flex flex-row items-center gap-3 sm:gap-4 relative z-10">
            <div className="shrink-0 bg-gradient-to-tr from-sky-100 to-indigo-100 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border border-sky-200/60 shadow-xs text-2xl sm:text-3xl flex items-center justify-center">
              🎓
            </div>
            <div className="flex-1 space-y-0.5 sm:space-y-1">
              <h3 className="text-base sm:text-2xl font-black tracking-tight text-slate-900 font-display leading-snug">
                {`Chào mừng ${displayName} quay trở lại! ✨`}
              </h3>
              <p className="text-xs sm:text-sm font-medium text-slate-500 leading-relaxed">
                Chúc bạn có một ngày học tập thật hứng khởi và đạt nhiều tiến bộ mới!
              </p>
            </div>
          </div>

          <div className="bg-white/85 backdrop-blur-sm rounded-2xl p-4 border border-slate-200/70 shadow-xs space-y-2.5 relative z-10">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 text-white flex items-center justify-center text-xs font-black shadow-xs">
                  L{levelInfo.levelNum}
                </span>
                <span className="text-sm font-black text-slate-800">{levelInfo.label}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-600 bg-indigo-50/80 px-2.5 py-1 rounded-full border border-indigo-100/80 shadow-2xs">
                <Zap className="w-3.5 h-3.5 fill-indigo-500 text-indigo-500" />
                <span>
                  {levelInfo.currentXP} / {levelInfo.nextXP} XP
                </span>
              </div>
            </div>

            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-200/60">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${levelInfo.percent}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-indigo-500 to-emerald-400 shadow-xs"
              />
            </div>
          </div>

          <div className="bg-amber-50/90 border border-amber-200/80 rounded-2xl p-4 flex items-start gap-3 shadow-xs relative z-10">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
              <Sparkles className="w-4 h-4 text-amber-600" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-800">
                  Teacher's Note • Lời khen gần nhất
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              </div>
              <p className="text-xs sm:text-sm font-medium text-amber-950/90 leading-relaxed italic">
                "{latestTeacherComment}"
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
