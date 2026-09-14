import React from 'react';

interface SnowCapTopLeftProps {
  className?: string;
  width?: number;
  height?: number;
}

/**
 * A realistic, beautifully styled snow cap that drapes over the top-left corner
 * of a bento card or container.
 * Features soft scalloped snow mounds, crystalline highlights, and gentle glints.
 */
export function SnowCapTopLeft({ className = "", width = 100, height = 44 }: SnowCapTopLeftProps) {
  return (
    <div 
      className={`absolute -top-0.5 -left-0.5 pointer-events-none z-30 select-none ${className}`}
      style={{ filter: 'drop-shadow(0 2px 5px rgba(14, 165, 233, 0.25)) drop-shadow(0 1px 2px rgba(255, 255, 255, 0.8))' }}
    >
      <svg 
        width={width} 
        height={height} 
        viewBox="0 0 100 44" 
        fill="none" 
        className="overflow-visible"
      >
        <defs>
          {/* Main snow gradient: pristine white fading to soft winter sky blue */}
          <linearGradient id="snowCapGradTopLeft" x1="0" y1="0" x2="0" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#F0F9FF" />
            <stop offset="85%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.95" />
          </linearGradient>

          {/* Under-shadow gradient for depth on the card surface */}
          <linearGradient id="snowShadowGrad" x1="0" y1="0" x2="0" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0284C7" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#0369A1" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Subtle shadow layer underneath the snow drape */}
        <path
          d="M 0 0 L 92 0 C 89 6 83 10 77 8 C 71 6 67 15 60 17 C 53 19 48 10 41 14 C 34 18 30 28 23 30 C 17 32 13 20 8 25 C 4 29 2 40 0 44 Z"
          fill="url(#snowShadowGrad)"
          transform="translate(1, 1.5)"
        />

        {/* Main snowy mass with scalloped drips along the corner */}
        <path
          d="M 0 0 L 90 0 C 88 5 82 9 76 7 C 70 5 66 14 59 16 C 52 18 47 9 40 13 C 33 17 29 27 22 29 C 16 31 12 19 7 24 C 3 28 1 38 0 42 Z"
          fill="url(#snowCapGradTopLeft)"
        />

        {/* Crisp pristine top-crest highlight */}
        <path
          d="M 0 1 L 90 1 C 82 4 75 3 69 7 C 63 11 57 7 51 10 C 45 13 39 21 32 23 C 25 25 19 16 13 19 C 7 23 2 34 0 37"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.95"
        />

        {/* Sparkling frost glints */}
        <circle cx="18" cy="13" r="1.4" fill="#FFFFFF" className="animate-pulse" />
        <circle cx="39" cy="8" r="1.2" fill="#FFFFFF" />
        <circle cx="58" cy="6" r="1.5" fill="#FFFFFF" className="animate-pulse" style={{ animationDuration: '2s' }} />
        <circle cx="78" cy="3" r="1.2" fill="#FFFFFF" />

        {/* Mini 4-point crystal star near the center drip */}
        <path
          d="M 22 28 L 23 25 L 24 28 L 27 29 L 24 30 L 23 33 L 22 30 L 19 29 Z"
          fill="#38BDF8"
          opacity="0.9"
        />
        <circle cx="23" cy="29" r="0.8" fill="#FFFFFF" />
      </svg>
    </div>
  );
}

export default React.memo(SnowCapTopLeft);
