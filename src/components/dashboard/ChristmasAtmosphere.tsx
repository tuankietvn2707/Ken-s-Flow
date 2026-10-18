import React from 'react';
import { ChristmasSubStyle } from '../../types/theme';

interface ChristmasAtmosphereProps {
  subStyle?: ChristmasSubStyle;
}

/**
 * Super lightweight, GPU-accelerated festive Christmas atmosphere backdrop.
 * Replaces plain/empty backgrounds with a warm holiday aesthetic:
 * - Subtle ambient gradient glows
 * - Micro golden sparkle glints
 * - Evergreen pine boughs & hanging golden holiday baubles in the corners
 * Uses static SVG + CSS transforms (near 0% CPU & memory footprint).
 */
export const ChristmasAtmosphere: React.FC<ChristmasAtmosphereProps> = ({
  subStyle = 'forest-pine'
}) => {
  const isSnowBlue = subStyle === 'snow-blue' || subStyle === 'winter-silver';
  const isFestiveRed = subStyle === 'festive-red';

  return (
    <div
      style={{
        background: isSnowBlue
          ? 'radial-gradient(circle at 8% 8%, rgba(56, 189, 248, 0.16), transparent 35%), radial-gradient(circle at 92% 8%, rgba(96, 165, 250, 0.16), transparent 35%)'
          : isFestiveRed
          ? 'radial-gradient(circle at 8% 8%, rgba(244, 63, 94, 0.15), transparent 35%), radial-gradient(circle at 92% 8%, rgba(251, 191, 36, 0.15), transparent 35%)'
          : 'radial-gradient(circle at 8% 8%, rgba(16, 185, 129, 0.15), transparent 35%), radial-gradient(circle at 92% 8%, rgba(45, 212, 191, 0.15), transparent 35%)'
      }}
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
      aria-hidden="true"
    >

      {/* 3. Top Decorative Pine Garland Banner / Corner Swags */}
      {/* Top Left Pine Branch Swag with Baubles */}
      <svg 
        viewBox="0 0 320 220" 
        className="absolute top-0 left-0 w-44 sm:w-64 md:w-80 h-auto opacity-80 drop-shadow-md origin-top-left"
        fill="none"
      >
        {/* Branch 1 */}
        <path d="M-10 0 C40 30, 90 40, 160 30 C120 70, 80 80, -10 60 Z" fill="#064E3B" opacity="0.85" />
        <path d="M-20 -10 C30 50, 120 70, 200 45 C150 110, 70 120, -20 70 Z" fill="#047857" opacity="0.9" />
        <path d="M-10 10 C50 60, 100 80, 150 90 C90 120, 30 110, -10 40 Z" fill="#10B981" opacity="0.65" />
        
        {/* Pine needles details */}
        <path d="M40 25 L65 5 M70 32 L95 12 M110 33 L135 15 M140 30 L170 10" stroke="#A7F3D0" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
        <path d="M20 50 L45 80 M50 60 L85 95 M80 65 L115 95 M120 60 L160 85" stroke="#34D399" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
        
        {/* Hanging golden ribbon strings & baubles */}
        {/* Bauble 1: Red */}
        <line x1="60" y1="40" x2="60" y2="105" stroke="#F59E0B" strokeWidth="1.2" strokeDasharray="3 2" />
        <circle cx="60" cy="118" r="14" fill="url(#xmasAtmosphereRedBall)" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.25))" />
        <circle cx="56" cy="114" r="4" fill="#FFFFFF" opacity="0.45" />
        <rect x="57" y="102" width="6" height="4" rx="1" fill="#FBBF24" />

        {/* Bauble 2: Gold */}
        <line x1="120" y1="45" x2="120" y2="140" stroke="#F59E0B" strokeWidth="1.2" strokeDasharray="3 2" />
        <circle cx="120" cy="155" r="16" fill="url(#xmasAtmosphereGoldBall)" filter="drop-shadow(0 2px 5px rgba(0,0,0,0.25))" />
        <circle cx="115" cy="150" r="5" fill="#FFFFFF" opacity="0.5" />
        <rect x="117" y="137" width="6" height="4" rx="1" fill="#D97706" />

        {/* Bauble 3: Cyan/Silver */}
        <line x1="180" y1="35" x2="180" y2="90" stroke="#BAE6FD" strokeWidth="1.2" strokeDasharray="3 2" />
        <circle cx="180" cy="100" r="11" fill="url(#xmasAtmosphereSkyBall)" filter="drop-shadow(0 2px 3px rgba(0,0,0,0.2))" />
        <circle cx="177" cy="97" r="3" fill="#FFFFFF" opacity="0.5" />
        <rect x="177.5" y="87" width="5" height="3" rx="1" fill="#7DD3FC" />

        {/* Sparkle star */}
        <path d="M120 180 L122 186 L128 188 L122 190 L120 196 L118 190 L112 188 L118 186 Z" fill="#FEF08A" opacity="0.9" />

        <defs>
          <radialGradient id="xmasAtmosphereRedBall" cx="35%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#F87171" />
            <stop offset="40%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#7F1D1D" />
          </radialGradient>
          <radialGradient id="xmasAtmosphereGoldBall" cx="35%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="40%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#92400E" />
          </radialGradient>
          <radialGradient id="xmasAtmosphereSkyBall" cx="35%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="40%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0369A1" />
          </radialGradient>
        </defs>
      </svg>

      {/* Top Right Pine Branch Swag with Festive Bell */}
      <svg 
        viewBox="0 0 320 220" 
        className="absolute top-0 right-0 w-44 sm:w-64 md:w-80 h-auto opacity-80 drop-shadow-md origin-top-right scale-x-[-1]"
        fill="none"
      >
        <path d="M-10 0 C40 30, 90 40, 160 30 C120 70, 80 80, -10 60 Z" fill="#064E3B" opacity="0.85" />
        <path d="M-20 -10 C30 50, 120 70, 200 45 C150 110, 70 120, -20 70 Z" fill="#047857" opacity="0.9" />
        <path d="M-10 10 C50 60, 100 80, 150 90 C90 120, 30 110, -10 40 Z" fill="#10B981" opacity="0.65" />
        
        {/* Hanging golden bell */}
        <line x1="90" y1="40" x2="90" y2="110" stroke="#F59E0B" strokeWidth="1.2" strokeDasharray="3 2" />
        <path 
          d="M80 125 C80 115 100 115 100 125 L104 137 C105 140 98 142 90 142 C82 142 75 140 76 137 Z" 
          fill="url(#xmasAtmosphereGoldBallRight)" 
          filter="drop-shadow(0 2px 4px rgba(0,0,0,0.25))"
        />
        <ellipse cx="90" cy="141" rx="12" ry="3" fill="#D97706" />
        <circle cx="90" cy="144" r="3.5" fill="#B45309" />

        {/* Small hanging gift box */}
        <line x1="150" y1="35" x2="150" y2="95" stroke="#F59E0B" strokeWidth="1.2" strokeDasharray="3 2" />
        <rect x="139" y="95" width="22" height="22" rx="4" fill="url(#xmasAtmosphereRedBallRight)" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.25))" />
        <line x1="150" y1="95" x2="150" y2="117" stroke="#FDE047" strokeWidth="3" />
        <line x1="139" y1="106" x2="161" y2="106" stroke="#FDE047" strokeWidth="3" />

        <defs>
          <radialGradient id="xmasAtmosphereGoldBallRight" cx="35%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="40%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#92400E" />
          </radialGradient>
          <radialGradient id="xmasAtmosphereRedBallRight" cx="35%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#F87171" />
            <stop offset="40%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#7F1D1D" />
          </radialGradient>
        </defs>
      </svg>
    </div>
  );
};

export default React.memo(ChristmasAtmosphere);
