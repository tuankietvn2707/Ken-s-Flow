import React, { useId } from 'react';
import { motion } from 'motion/react';
import { Trees, Snowflake, Gift, Bell } from 'lucide-react';

import { ChristmasSubStyle } from '../../types/theme';

export type { ChristmasSubStyle };

interface ChristmasThemeBannerProps {
  subStyle?: ChristmasSubStyle;
  onChangeSubStyle?: (style: ChristmasSubStyle) => void;
  onOpenThemeSettings?: () => void;
}

export function ChristmasPineTree({ className = "" }: { className?: string }) {
  const baseId = useId();
  const gradId = `treeGrad-${baseId.replace(/:/g, '')}`;

  return (
    <svg viewBox="0 0 100 120" className={`overflow-visible ${className}`} fill="none">
      {/* Golden Star on Top */}
      <polygon
        points="50,6 53,16 63,16 55,22 58,32 50,26 42,32 45,22 37,16 47,16"
        fill="#FBBF24"
        stroke="#F59E0B"
        strokeWidth="1.5"
        className="animate-pulse"
      />
      {/* Tree Layers */}
      {/* Top tier */}
      <path
        d="M 50 18 L 30 42 C 37 42, 40 40, 42 40 L 24 64 C 33 64, 38 62, 40 62 L 18 90 C 35 90, 65 90, 82 90 L 60 62 C 62 62, 67 64, 76 64 L 58 40 C 60 40, 63 42, 70 42 Z"
        fill={`url(#${gradId})`}
        stroke="#064E3B"
        strokeWidth="2"
      />
      {/* Tree Trunk */}
      <rect x="44" y="90" width="12" height="16" rx="2" fill="#78350F" stroke="#451A03" strokeWidth="1.5" />
      {/* Baubles / Ornaments */}
      <circle cx="48" cy="36" r="3.2" fill="#EF4444" stroke="#991B1B" strokeWidth="1" />
      <circle cx="38" cy="56" r="3.5" fill="#FBBF24" stroke="#D97706" strokeWidth="1" />
      <circle cx="62" cy="58" r="3.5" fill="#38BDF8" stroke="#0284C7" strokeWidth="1" />
      <circle cx="32" cy="80" r="4" fill="#F43F5E" stroke="#BE123C" strokeWidth="1" />
      <circle cx="50" cy="74" r="3.8" fill="#FBBF24" stroke="#D97706" strokeWidth="1" />
      <circle cx="68" cy="82" r="4" fill="#A855F7" stroke="#7E22CE" strokeWidth="1" />
      {/* Snow patches on branches */}
      <path d="M 32 42 Q 50 46 68 42" stroke="white" strokeWidth="3" strokeLinecap="round" opacity="0.9" />
      <path d="M 26 64 Q 50 69 74 64" stroke="white" strokeWidth="3.5" strokeLinecap="round" opacity="0.9" />
      <path d="M 20 90 Q 50 96 80 90" stroke="white" strokeWidth="4" strokeLinecap="round" opacity="0.95" />
      <defs>
        <linearGradient id={gradId} x1="50" y1="18" x2="50" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="60%" stopColor="#059669" />
          <stop offset="100%" stopColor="#064E3B" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function ChristmasEmblem2026({ className = "" }: { className?: string }) {
  return (
    <div className={`relative flex flex-col items-center justify-center select-none ${className}`}>
      <div className="relative flex items-center justify-center">
        {/* Glowing aura */}
        <div className="absolute w-44 h-44 rounded-full bg-amber-400/20 blur-2xl pointer-events-none" />

        {/* Tree & Presents illustration */}
        <div className="flex items-end justify-center gap-2">
          {/* Left mini Gift box */}
          <div className="hidden sm:flex flex-col items-center -mb-1 animate-bounce" style={{ animationDuration: '3s' }}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 border-2 border-amber-200 shadow-lg flex items-center justify-center relative">
              <div className="absolute inset-x-0 h-2 bg-red-600/80 top-4" />
              <div className="absolute inset-y-0 w-2 bg-red-600/80 left-4" />
              <Gift className="w-5 h-5 text-white relative z-10" />
            </div>
          </div>

          {/* Main Pine Tree */}
          <ChristmasPineTree className="w-28 h-36 sm:w-36 sm:h-44 md:w-44 md:h-52 drop-shadow-2xl" />

          {/* Right mini Gift box */}
          <div className="hidden sm:flex flex-col items-center -mb-1 animate-bounce" style={{ animationDuration: '3.6s', animationDelay: '0.4s' }}>
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-rose-500 to-red-700 border-2 border-rose-300 shadow-lg flex items-center justify-center relative">
              <div className="absolute inset-x-0 h-2 bg-amber-300/90 top-4.5" />
              <div className="absolute inset-y-0 w-2 bg-amber-300/90 left-4.5" />
              <Bell className="w-5 h-5 text-amber-200 relative z-10" />
            </div>
          </div>
        </div>
      </div>

      {/* Pill: Giáng Sinh 2026 */}
      <div className="flex items-center gap-2 mt-2 px-4 py-1.5 rounded-full bg-slate-950/40 border border-emerald-300/30 backdrop-blur-md shadow-xl">
        <span className="w-2 h-2 rounded-full bg-red-400 animate-ping" />
        <span className="text-amber-200 font-black text-xs sm:text-sm tracking-[0.25em] uppercase font-mono">
          MERRY CHRISTMAS 2026
        </span>
        <Snowflake className="w-3.5 h-3.5 text-sky-200 animate-spin" style={{ animationDuration: '8s' }} />
      </div>
    </div>
  );
}

export function ChristmasThemeBanner({
  subStyle = 'snow-blue',
  onChangeSubStyle,
  onOpenThemeSettings
}: ChristmasThemeBannerProps) {
  const isSnowBlue = subStyle === 'snow-blue' || subStyle === 'winter-silver';
  const isFestiveRed = subStyle === 'festive-red';

  const bgClasses = isSnowBlue
    ? 'bg-gradient-to-r from-slate-950 via-sky-950 to-blue-950 border-sky-400/80 shadow-[0_12px_40px_rgba(14,165,233,0.35)]'
    : isFestiveRed
    ? 'bg-gradient-to-r from-red-950 via-rose-900 to-amber-950 border-rose-500/70 shadow-rose-950/50'
    : 'bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-950 border-emerald-500/70 shadow-emerald-950/50';

  return (
    <motion.div
      initial={{ opacity: 0, y: -15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className={`relative overflow-hidden rounded-[32px] border-2 shadow-2xl ${bgClasses}`}
    >
      {/* Subtle Snow & Glow background accents */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden flex items-center justify-center">
        {/* Soft Radial ambient light */}
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[850px] h-[550px] rounded-full pointer-events-none"
          style={{ 
            background: isSnowBlue
              ? 'radial-gradient(circle, rgba(56, 189, 248, 0.25) 0%, rgba(14, 165, 233, 0.15) 40%, transparent 70%)'
              : 'radial-gradient(circle, rgba(16, 185, 129, 0.22) 0%, rgba(245, 158, 11, 0.12) 40%, transparent 70%)' 
          }}
        />

        {/* Decorative Top Icicles / Snow Crest effect */}
        <div className="absolute top-0 inset-x-0 h-4 bg-gradient-to-b from-white/40 via-white/15 to-transparent pointer-events-none" />

        {/* Big Watermark text */}
        <div className="absolute right-0 top-1/2 -translate-y-1/2 opacity-[0.04] select-none pointer-events-none leading-none font-black text-white text-[160px] md:text-[240px] whitespace-nowrap">
          XMAS 2026
        </div>
      </div>

      <div className="px-6 py-8 md:py-12 sm:px-10 relative z-10 flex flex-col md:flex-row justify-center items-center gap-8 md:gap-14 w-full text-white">
        {/* Left Side: Christmas Tree & Gift Emblem */}
        <div className="shrink-0 flex flex-col items-center justify-center relative">
          <ChristmasEmblem2026 />
        </div>

        {/* Right Side: Festive Typographic Headline */}
        <div className="flex flex-col items-center md:items-start text-center md:text-left space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 mb-1">
            <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-sm flex items-center gap-1.5 ${
              isSnowBlue
                ? 'bg-sky-500/90 border border-sky-300 text-white shadow-sky-500/30'
                : 'bg-red-600/90 border border-red-400 text-amber-100 shadow-red-600/30'
            }`}>
              <Snowflake className="w-3.5 h-3.5 text-sky-200 animate-spin" style={{ animationDuration: '7s' }} />
              Chủ Đề Giáng Sinh & Năm Mới 2026 - Xanh Tuyết Trắng
            </span>
          </div>

          <h1
            className="text-5xl sm:text-6xl md:text-7xl lg:text-[84px] font-black tracking-tight text-white mb-2 leading-none"
            style={{
              textShadow: isSnowBlue
                ? '0 4px 20px rgba(0,0,0,0.6), 0 0 45px rgba(56, 189, 248, 0.45)'
                : '0 4px 20px rgba(0,0,0,0.6), 0 0 40px rgba(251, 191, 36, 0.35)',
              fontFamily: 'system-ui, -apple-system, sans-serif'
            }}
          >
            GIÁNG SINH
          </h1>

          <div className={`flex flex-col space-y-1.5 border-l-[4px] pl-4 md:pl-5 ${
            isSnowBlue ? 'border-sky-400' : 'border-amber-300'
          }`}>
            <h2 className={`text-xl sm:text-2xl md:text-3xl font-black tracking-wide flex items-center gap-2 ${
              isSnowBlue ? 'text-sky-200' : 'text-amber-200'
            }`}>
              <span>MÙA LỄ HỘI AN LÀNH & HẠNH PHÚC</span>
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-sky-100/90 max-w-xl leading-relaxed">
              Chúc quý gia sư, học viên và quý phụ huynh một mùa Giáng sinh 2026 ngập tràn niềm vui, tuyết trắng an lành và gặt hái nhiều thành tích học tập rực rỡ! 🎄❄️✨
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default React.memo(ChristmasThemeBanner);
