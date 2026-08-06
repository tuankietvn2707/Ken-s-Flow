import React, { useId } from 'react';
import { motion } from 'motion/react';

export function SharpStar(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      viewBox="0 0 24 24" 
      fill="currentColor"
      {...props}
    >
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  );
}

export type NationalDaySubStyle = 'classic-red' | 'crimson-gold' | 'clean-white';

interface NationalDayThemeBannerProps {
  subStyle?: NationalDaySubStyle;
  onChangeSubStyle?: (style: NationalDaySubStyle) => void;
  onOpenThemeSettings?: () => void;
}

export function Emblem29({ className = "" }: { className?: string }) {
  const baseId = useId();
  const gradId = `gold29Grad-${baseId.replace(/:/g, '')}`;
  const emblemShadowId = `emblemShadow-${baseId.replace(/:/g, '')}`;
  const starShadowId = `starShadow-${baseId.replace(/:/g, '')}`;

  return (
    <div className={`relative flex flex-col items-center justify-center select-none ${className}`}>
      {/* 2/9 Interlocked Emblem Artwork */}
      <div className="relative flex items-center justify-center">
        {/* Soft glowing ambient aura behind the emblem */}
        <div className="absolute inset-0 bg-amber-500/20 blur-3xl rounded-full pointer-events-none" />

        <svg
          viewBox="0 0 240 135"
          className="w-56 h-32 sm:w-64 sm:h-36 md:w-80 md:h-44 overflow-visible"
        >
          <defs>
            {/* Elegant Champagne Cream & Gold Gradient */}
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF5ED" />
              <stop offset="35%" stopColor="#F8D7C4" />
              <stop offset="70%" stopColor="#E9B294" />
              <stop offset="100%" stopColor="#D89170" />
            </linearGradient>

            {/* Drop Shadow for Emblem Depth */}
            <filter id={emblemShadowId} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#4C0505" floodOpacity="0.4" />
            </filter>

            {/* Shadow for Red Star */}
            <filter id={starShadowId} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#5C0000" floodOpacity="0.5" />
            </filter>
          </defs>

          {/* Main 2 and 9 Graphic Group */}
          <g filter={`url(#${emblemShadowId})`}>
            {/* Number 2 */}
            <path
              d="M 30 60 A 35 35 0 1 1 100 60 C 100 95 30 100 30 125 L 100 125"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="30"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Number 9 Loop & Tail */}
            <path
              d="M 210 60 A 35 35 0 1 0 140 60 A 35 35 0 1 0 210 60 C 210 105 185 125 140 125"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="30"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Red Star (Ngôi sao đỏ 5 cánh) in the middle between 2 and 9 */}
            <g transform="translate(120, 75) scale(1.6)" filter={`url(#${starShadowId})`}>
              <path
                d="M 0 -13 L 3.8 -3.9 L 12.3 -2.7 L 6.2 3.4 L 7.6 11.8 L 0 7.8 L -7.6 11.8 L -6.2 3.4 L -12.3 -2.7 L -3.8 -3.9 Z"
                fill="#DA251D"
                stroke="#991B1B"
                strokeWidth="0.8"
              />
            </g>
          </g>
        </svg>
      </div>

      {/* Date Pill: 1945 — 2026 */}
      <div className="flex items-center gap-2 -mt-1 md:-mt-2 px-4 py-1 rounded-full bg-black/25 border border-amber-200/20 backdrop-blur-md shadow-lg">
        <span className="text-[#FAD3C0] font-black text-xs sm:text-sm md:text-base tracking-[0.25em] uppercase">
          1945 &mdash; 2026
        </span>
      </div>
    </div>
  );
}

export default function NationalDayThemeBanner({
  subStyle,
  onChangeSubStyle,
  onOpenThemeSettings
}: NationalDayThemeBannerProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: -15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="relative overflow-hidden rounded-[28px] border-2 shadow-xl border-red-500/80 shadow-red-900/40 bg-gradient-to-r from-red-900 via-red-800 to-red-950"
    >
      {/* Background Graphic Elements (Simulating Ribbons and Patterns) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden flex items-center justify-center">
        {/* Abstract Ribbons */}
        <svg className="absolute w-[150%] h-[150%] opacity-20 text-red-500" viewBox="0 0 800 400" preserveAspectRatio="none" fill="currentColor">
          <path d="M-100,200 C150,300 250,50 400,200 C550,350 700,100 900,200 L900,450 L-100,450 Z" />
          <path d="M-100,100 C150,0 250,250 400,100 C550,-50 700,200 900,100 L900,450 L-100,450 Z" className="text-red-700 opacity-40" />
        </svg>
        <div 
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full pointer-events-none" 
          style={{ background: 'radial-gradient(circle, rgba(220,38,38,0.2) 0%, rgba(220,38,38,0) 60%)' }}
        ></div>
        
        {/* Giant Watermark text */}
        <div className="absolute right-0 top-1/2 -translate-y-1/2 opacity-[0.03] select-none pointer-events-none leading-none">
           <h1 className="text-[200px] md:text-[300px] font-black text-white whitespace-nowrap">VIỆT NAM</h1>
        </div>
      </div>

      <div className="px-6 py-10 md:py-14 sm:px-10 relative z-10 flex flex-col md:flex-row justify-center items-center gap-8 md:gap-16 w-full text-white">
        
        {/* Left Side: 2/9 Stylized Graphic Logo & 1945 - 2026 */}
        <div className="shrink-0 flex flex-col items-center justify-center relative">
          <Emblem29 />
        </div>

        {/* Right Side: Main Typographic Layout */}
        <div className="flex flex-col items-center md:items-start text-center md:text-left space-y-1 max-w-2xl">
          <div className="flex items-baseline gap-2 mb-1">
            <span className="font-['Playfair_Display'] italic text-3xl md:text-5xl text-[#F2D7C4]">Tự hào</span>
          </div>
          
          <h1 className="text-6xl md:text-8xl lg:text-[100px] font-black tracking-tight text-white mb-2 leading-none" style={{ textShadow: '0 4px 24px rgba(0,0,0,0.4)' }}>
            VIỆT NAM
          </h1>
          
          <div className="flex flex-col space-y-2 mt-4 md:mt-6 border-l-[4px] border-[#F5D2C1] pl-5 md:pl-6">
            <h2 className="text-xl md:text-3xl font-black text-white uppercase tracking-widest">
              Chào mừng Quốc Khánh
            </h2>
            <p className="text-sm md:text-base font-bold text-[#F5D2C1] uppercase tracking-widest max-w-xl">
              Nước Cộng hòa Xã hội Chủ nghĩa Việt Nam
            </p>
          </div>
        </div>

      </div>
    </motion.div>
  );
}
