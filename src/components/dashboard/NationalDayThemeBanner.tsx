import React from 'react';
import { Sparkles, Flag, Award, Eye, RotateCcw, Check, Flame, Palette } from 'lucide-react';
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
  subStyle: NationalDaySubStyle;
  onChangeSubStyle: (style: NationalDaySubStyle) => void;
  onOpenThemeSettings?: () => void;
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
      className="relative overflow-hidden rounded-[28px] border-2 shadow-xl transition-all duration-500"
    >
      <div className={`p-5 sm:p-7 relative text-white transition-all duration-500 ${
        subStyle === 'classic-red' 
          ? 'bg-gradient-to-r from-red-700 via-rose-700 to-red-800 border-red-500/80 shadow-red-900/20' 
          : subStyle === 'crimson-gold'
          ? 'bg-gradient-to-r from-red-900 via-rose-800 to-amber-900 border-amber-400/80 shadow-amber-900/30'
          : 'bg-white text-slate-900 border-red-500 shadow-red-500/10'
      }`}>
        {/* Background Ambient Floating Stars & Light Particles */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-30">
          <div className="absolute -top-10 -right-10 w-64 h-64 bg-amber-400 rounded-full blur-[80px]"></div>
          <div className="absolute bottom-0 left-1/4 w-48 h-48 bg-rose-500 rounded-full blur-[70px]"></div>
        </div>

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          
          {/* Left Content Column */}
          <div className="space-y-3 max-w-2xl">
            
            {/* Badge */}
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border shadow-sm ${
                subStyle === 'clean-white'
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-amber-400/20 text-amber-300 border-amber-400/40 backdrop-blur-md'
              }`}>
                <span className="text-base">🇻🇳</span>
                <span>Mừng Quốc Khánh 2/9 - Độc Lập • Tự Do • Hạnh Phúc</span>
              </span>

              <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                subStyle === 'clean-white'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-white/15 text-white/90 border-white/20'
              }`}>
                Phiên bản Lễ Hội 2/9
              </span>
            </div>

            {/* Main Headline */}
            <h2 className={`text-2xl sm:text-3xl font-black tracking-tight leading-tight ${
              subStyle === 'clean-white' ? 'text-slate-900' : 'text-white'
            }`}>
              Chào mừng Lễ Quốc Khánh Nước Cộng hòa Xã hội Chủ nghĩa Việt Nam!
            </h2>

            <p className={`text-xs sm:text-sm font-medium leading-relaxed ${
              subStyle === 'clean-white' ? 'text-slate-600' : 'text-red-100/90'
            }`}>
              Không khí hào hùng 2/9 được tích hợp trực tiếp vào Dashboard TutorFlow. Tôn vinh tinh thần hiếu học, hỗ trợ thầy cô quản lý lớp học & thu học phí nhanh chóng.
            </p>

            {/* Sub-style Selector buttons */}
            <div className="pt-2 flex flex-wrap items-center gap-2">
              <span className={`text-xs font-bold mr-1 ${subStyle === 'clean-white' ? 'text-slate-500' : 'text-amber-200'}`}>
                Biến thể giao diện:
              </span>

              {[
                { id: 'classic-red', label: '🔴 Cờ Đỏ Sao Vàng', bg: 'bg-red-600' },
                { id: 'crimson-gold', label: '🌟 Đỏ Rực & Viền Vàng 3D', bg: 'bg-amber-600' },
                { id: 'clean-white', label: '⚪ Theme Trắng Cờ Hoa', bg: 'bg-slate-800' },
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => onChangeSubStyle(st.id as NationalDaySubStyle)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border ${
                    subStyle === st.id
                      ? 'bg-amber-400 text-slate-950 font-black border-amber-300 shadow-md scale-105'
                      : subStyle === 'clean-white'
                      ? 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                      : 'bg-black/20 text-white/90 border-white/20 hover:bg-black/40'
                  }`}
                >
                  <span>{st.label}</span>
                  {subStyle === st.id && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </button>
              ))}

              {onOpenThemeSettings && (
                <button
                  type="button"
                  onClick={onOpenThemeSettings}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 border ${
                    subStyle === 'clean-white'
                      ? 'bg-red-600 text-amber-300 border-red-500 shadow-sm hover:bg-red-700'
                      : 'bg-amber-400 text-slate-950 border-amber-300 shadow-md hover:bg-amber-300'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>Cài Đặt & Kho Theme</span>
                </button>
              )}
            </div>

          </div>

          {/* Right Side: 3D Yellow Star Badge */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-center gap-4 shrink-0 w-full lg:w-auto justify-between lg:justify-center">
            
            {/* 3D Gold Star Emblem */}
            <motion.div 
              whileHover={{ scale: 1.1, rotate: 10 }}
              transition={{ type: "spring", stiffness: 300 }}
              className="relative group cursor-pointer"
            >
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-tr from-amber-400 via-amber-300 to-yellow-200 flex items-center justify-center shadow-lg shadow-amber-500/40 ring-4 ring-amber-300/40 border-2 border-white/80 transform group-hover:rotate-6 transition-transform">
                <SharpStar className="w-12 h-12 text-red-600 fill-red-600 drop-shadow-[0_2px_8px_rgba(220,38,38,0.5)] animate-pulse" />
              </div>
              <div className="absolute -bottom-2 -right-2 bg-red-600 text-amber-300 text-[10px] font-black px-2 py-0.5 rounded-full border border-amber-300 shadow-sm">
                2/9 VIỆT NAM
              </div>
            </motion.div>

          </div>

        </div>
      </div>
    </motion.div>
  );
}
