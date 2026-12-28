import React from 'react';

export type TetBentoVariant =
  | 'garden-swallow'
  | 'mai-bird'
  | 'dao-lantern'
  | 'gold-garden'
  | 'spring-meadow'
  | 'blossom-flock';

interface TetBentoDecorProps {
  variant?: TetBentoVariant;
  compact?: boolean;
}

/**
 * Festive golden apricot blossom + red knot charm perched on Bento icon containers.
 * Lightweight Tết counterpart to Christmas's BentoSantaHat.
 */
export const TetIconBlossomBadge: React.FC<{ variant?: 'mai' | 'dao' | 'lantern'; className?: string }> = ({
  variant = 'mai',
  className = 'w-5 h-5 sm:w-6 sm:h-6',
}) => (
  <span
    aria-hidden="true"
    className={`tet-icon-blossom pointer-events-none select-none absolute -top-2 -right-2 z-20 drop-shadow-sm transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110 ${className}`}
  >
    {variant === 'lantern' ? (
      <svg viewBox="0 0 28 28" fill="none" className="w-full h-full overflow-visible">
        <line x1="14" y1="0" x2="14" y2="5" stroke="#d97706" strokeWidth="1.8" strokeLinecap="round" />
        <rect x="10.5" y="4.5" width="7" height="2.4" rx="1" fill="#f59e0b" />
        <ellipse cx="14" cy="13.5" rx="7.5" ry="7" fill="url(#tetMiniLantern)" stroke="#fbbf24" strokeWidth="1" />
        <path d="M14 6.5C11.5 9.5 11.5 17.5 14 20.5M14 6.5C16.5 9.5 16.5 17.5 14 20.5" stroke="#fde68a" strokeWidth="0.9" opacity="0.85" />
        <rect x="10.5" y="20" width="7" height="2.2" rx="1" fill="#f59e0b" />
        <line x1="14" y1="22.2" x2="14" y2="27" stroke="#dc2626" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="14" cy="24.2" r="1.4" fill="#fbbf24" />
        <defs>
          <radialGradient id="tetMiniLantern" cx="0.38" cy="0.32" r="0.72">
            <stop stopColor="#ff6b4a" />
            <stop offset="0.65" stopColor="#c81e1e" />
            <stop offset="1" stopColor="#881313" />
          </radialGradient>
        </defs>
      </svg>
    ) : (
      <svg viewBox="0 0 28 28" fill="none" className="w-full h-full overflow-visible">
        <g transform="translate(14 14)">
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-6.2"
              rx="4.2"
              ry="5.4"
              transform={`rotate(${deg})`}
              fill={variant === 'dao' ? 'url(#tetMiniDao)' : 'url(#tetMiniMai)'}
              stroke={variant === 'dao' ? '#f43f5e' : '#d97706'}
              strokeWidth="0.65"
            />
          ))}
          <circle cx="0" cy="0" r="2.7" fill={variant === 'dao' ? '#fef08a' : '#b91c1c'} />
          <circle cx="-1" cy="-0.8" r="0.7" fill="#fffbeb" />
          <circle cx="1.2" cy="-0.6" r="0.65" fill="#fffbeb" />
          <circle cx="0" cy="1.1" r="0.65" fill="#fffbeb" />
        </g>
        <defs>
          <radialGradient id="tetMiniMai" cx="0.4" cy="0.35" r="0.7">
            <stop stopColor="#fef9c3" />
            <stop offset="0.6" stopColor="#facc15" />
            <stop offset="1" stopColor="#eab308" />
          </radialGradient>
          <radialGradient id="tetMiniDao" cx="0.4" cy="0.35" r="0.7">
            <stop stopColor="#fff1f2" />
            <stop offset="0.6" stopColor="#fda4af" />
            <stop offset="1" stopColor="#fb7185" />
          </radialGradient>
        </defs>
      </svg>
    )}
  </span>
);

/**
 * Decorative Tết spring garden, blooming mai/đào flowers, and flying spring swallows
 * layered softly behind Bento card content so numbers and text remain crystal clear.
 */
export const TetBentoDecor: React.FC<TetBentoDecorProps> = ({
  variant = 'garden-swallow',
  compact = false,
}) => {
  const showDao = variant === 'dao-lantern' || variant === 'spring-meadow' || variant === 'blossom-flock';
  const showLantern = variant === 'dao-lantern' || variant === 'gold-garden';
  const showDoubleBirds = variant === 'garden-swallow' || variant === 'blossom-flock' || variant === 'mai-bird';

  return (
    <div
      aria-hidden="true"
      className="tet-bento-decor pointer-events-none select-none absolute inset-0 overflow-hidden rounded-[inherit] z-[1]"
    >
      {/* Delicate inner gold hairline border */}
      <div className="absolute inset-[4px] rounded-[inherit] border border-[#f2c47d]/35" />

      {/* Top-left blooming branch sprig */}
      <svg
        viewBox="0 0 120 52"
        fill="none"
        className={`absolute -top-1 -left-1 ${compact ? 'w-20 sm:w-24' : 'w-24 sm:w-28'} opacity-65 transition-transform duration-500 group-hover:scale-105`}
      >
        {/* Curved branch */}
        <path
          d="M-2 10C18 14 34 11 54 19C68 24 82 22 96 14"
          stroke="#8c4a27"
          strokeWidth="2.1"
          strokeLinecap="round"
          opacity="0.65"
        />
        <path
          d="M26 14C34 22 44 27 56 29"
          stroke="#8c4a27"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.55"
        />
        {/* Fresh emerald spring leaves */}
        <ellipse cx="18" cy="18" rx="5.5" ry="2.4" transform="rotate(28 18 18)" fill="#16a34a" opacity="0.6" />
        <ellipse cx="44" cy="13" rx="5" ry="2.2" transform="rotate(-18 44 13)" fill="#15803d" opacity="0.55" />
        <ellipse cx="74" cy="24" rx="4.5" ry="2" transform="rotate(22 74 24)" fill="#22c55e" opacity="0.5" />
        {/* Blooming flower 1 */}
        <g transform="translate(15 11)">
          {[0, 72, 144, 216, 288].map((d) => (
            <circle
              key={d}
              cx={Math.cos((d * Math.PI) / 180) * 4.5}
              cy={Math.sin((d * Math.PI) / 180) * 4.5}
              r="3.2"
              fill={showDao ? '#fda4af' : '#facc15'}
            />
          ))}
          <circle cx="0" cy="0" r="1.9" fill={showDao ? '#fef08a' : '#dc2626'} />
        </g>
        {/* Blooming flower 2 */}
        <g transform="translate(55 21)">
          {[0, 72, 144, 216, 288].map((d) => (
            <circle
              key={d}
              cx={Math.cos((d * Math.PI) / 180) * 3.6}
              cy={Math.sin((d * Math.PI) / 180) * 3.6}
              r="2.6"
              fill={showDao ? '#fb7185' : '#fde047'}
            />
          ))}
          <circle cx="0" cy="0" r="1.5" fill={showDao ? '#fde68a' : '#b91c1c'} />
        </g>
        {/* Bud */}
        <circle cx="88" cy="16" r="2.6" fill={showDao ? '#f43f5e' : '#f59e0b'} opacity="0.8" />
        <circle cx="38" cy="25" r="2.2" fill={showDao ? '#fda4af' : '#facc15'} opacity="0.75" />
      </svg>

      {/* Graceful flying spring swallow bird(s) */}
      <svg
        viewBox="0 0 96 42"
        fill="none"
        className={`tet-bento-bird absolute ${
          compact ? 'top-2.5 right-[24%] w-12 sm:w-14' : 'top-3 right-[23%] w-14 sm:w-16'
        } opacity-65 transition-transform duration-500 group-hover:translate-x-1 group-hover:-translate-y-0.5`}
      >
        {/* Main swallow */}
        <g transform="translate(38 14) rotate(-8)">
          <path
            d="M0 4C-6 -4 -15 -7 -22 -4C-14 -1 -9 3 -5 7C-11 9 -17 12 -21 16C-13 14 -6 12 0 9C6 12 13 10 20 6C13 6 8 4 5 1C9 -3 14 -7 19 -8C11 -8 5 -3 0 4Z"
            fill="#8c1d13"
            opacity="0.72"
          />
          <path d="M-2 6C2 4 6 4 10 5" stroke="#fbbf24" strokeWidth="1.2" strokeLinecap="round" opacity="0.9" />
        </g>
        {/* Companion smaller swallow */}
        {showDoubleBirds && (
          <g transform="translate(74 26) scale(0.62) rotate(-14)">
            <path
              d="M0 4C-6 -4 -15 -7 -22 -4C-14 -1 -9 3 -5 7C-11 9 -17 12 -21 16C-13 14 -6 12 0 9C6 12 13 10 20 6C13 6 8 4 5 1C9 -3 14 -7 19 -8C11 -8 5 -3 0 4Z"
              fill="#146554"
              opacity="0.65"
            />
          </g>
        )}
      </svg>

      {/* Mini swaying red lantern on lantern variants */}
      {showLantern && (
        <svg
          viewBox="0 0 26 42"
          fill="none"
          className="tet-bento-lantern absolute top-0 right-[18%] w-4 sm:w-5 opacity-75"
        >
          <line x1="13" y1="0" x2="13" y2="8" stroke="#b45309" strokeWidth="1.4" />
          <rect x="9" y="7" width="8" height="2.4" rx="1" fill="#f59e0b" />
          <ellipse cx="13" cy="17" rx="7.5" ry="7.8" fill="#c32b19" stroke="#f59e0b" strokeWidth="1" />
          <path d="M13 9.2C10.5 13 10.5 21 13 24.8M13 9.2C15.5 13 15.5 21 13 24.8" stroke="#fde68a" strokeWidth="0.8" opacity="0.8" />
          <rect x="9" y="24" width="8" height="2.2" rx="1" fill="#f59e0b" />
          <line x1="13" y1="26.2" x2="13" y2="39" stroke="#dc2626" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="13" cy="29.5" r="1.4" fill="#fbbf24" />
        </svg>
      )}

      {/* Bottom mini spring flower garden ("vườn hoa xuân") */}
      <svg
        viewBox="0 0 320 44"
        preserveAspectRatio="none"
        fill="none"
        className="absolute bottom-0 left-0 right-0 w-full h-8 sm:h-10 opacity-55 transition-opacity duration-300 group-hover:opacity-80"
      >
        {/* Soft rolling spring meadow hills */}
        <path
          d="M0 44V34C36 22 76 35 120 30C166 25 208 36 254 27C282 22 302 25 320 31V44H0Z"
          fill="#d9f0df"
          opacity="0.7"
        />
        <path
          d="M0 44V37C48 31 92 40 144 35C198 30 250 40 320 33V44H0Z"
          fill="#b8e2c7"
          opacity="0.55"
        />
        {/* Left flower cluster (Mai vàng + Đào hồng + lá non) */}
        <path d="M22 42Q24 31 18 26M22 42Q28 32 33 27M46 42Q45 33 49 28" stroke="#15803d" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
        <ellipse cx="14" cy="35" rx="4.5" ry="2" transform="rotate(-24 14 35)" fill="#16a34a" opacity="0.55" />
        <ellipse cx="36" cy="36" rx="4.2" ry="1.9" transform="rotate(24 36 36)" fill="#16a34a" opacity="0.55" />
        <g transform="translate(18 25)">
          {[0, 72, 144, 216, 288].map((d) => (
            <circle key={d} cx={Math.cos((d * Math.PI) / 180) * 3.4} cy={Math.sin((d * Math.PI) / 180) * 3.4} r="2.4" fill="#facc15" />
          ))}
          <circle cx="0" cy="0" r="1.4" fill="#c32b19" />
        </g>
        <g transform="translate(33 27)">
          {[0, 72, 144, 216, 288].map((d) => (
            <circle key={d} cx={Math.cos((d * Math.PI) / 180) * 2.8} cy={Math.sin((d * Math.PI) / 180) * 2.8} r="2" fill="#fda4af" />
          ))}
          <circle cx="0" cy="0" r="1.1" fill="#f59e0b" />
        </g>
        <circle cx="49" cy="28" r="2.6" fill="#fb923c" opacity="0.85" />

        {/* Middle dainty blossoms */}
        <path d="M126 42Q128 35 124 31M148 42Q151 35 154 32" stroke="#15803d" strokeWidth="1.3" strokeLinecap="round" opacity="0.5" />
        <circle cx="124" cy="31" r="2.3" fill="#facc15" opacity="0.8" />
        <circle cx="154" cy="32" r="2.1" fill="#fb7185" opacity="0.75" />

        {/* Right flower cluster (Vườn hoa xuân bên phải) */}
        <path d="M266 42Q264 33 260 28M286 42Q288 30 284 23M302 42Q306 32 309 27" stroke="#15803d" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
        <ellipse cx="275" cy="36" rx="4.6" ry="2" transform="rotate(-22 275 36)" fill="#16a34a" opacity="0.55" />
        <ellipse cx="297" cy="36" rx="4.4" ry="2" transform="rotate(24 297 36)" fill="#16a34a" opacity="0.55" />
        <g transform="translate(284 23)">
          {[0, 72, 144, 216, 288].map((d) => (
            <circle key={d} cx={Math.cos((d * Math.PI) / 180) * 3.5} cy={Math.sin((d * Math.PI) / 180) * 3.5} r="2.4" fill={showDao ? '#fda4af' : '#fde047'} />
          ))}
          <circle cx="0" cy="0" r="1.4" fill="#c32b19" />
        </g>
        <g transform="translate(308 27)">
          {[0, 72, 144, 216, 288].map((d) => (
            <circle key={d} cx={Math.cos((d * Math.PI) / 180) * 2.8} cy={Math.sin((d * Math.PI) / 180) * 2.8} r="2" fill={showDao ? '#facc15' : '#fda4af'} />
          ))}
          <circle cx="0" cy="0" r="1.1" fill="#b45309" />
        </g>
        <circle cx="260" cy="28" r="2.5" fill="#f59e0b" opacity="0.85" />
      </svg>
    </div>
  );
};

/**
 * Spring flower garden & gliding swallows ornament for chart cards and schedule panels.
 */
export const TetPanelGardenAccent: React.FC = () => (
  <div aria-hidden="true" className="pointer-events-none select-none absolute inset-0 overflow-hidden rounded-[inherit] z-0">
    <img
      src="/don-loc/en-xuan.svg"
      alt=""
      decoding="async"
      className="tet-bento-bird absolute top-4 right-28 w-11 sm:w-14 opacity-40 hidden sm:block"
    />
    <svg
      viewBox="0 0 640 52"
      preserveAspectRatio="none"
      fill="none"
      className="absolute bottom-0 left-0 right-0 w-full h-10 sm:h-12 opacity-45"
    >
      <path
        d="M0 52V40C82 26 168 42 256 35C350 28 438 42 534 32C578 27 612 31 640 37V52H0Z"
        fill="#d7efe0"
      />
      <path
        d="M0 52V44C108 36 218 46 336 40C444 35 546 46 640 39V52H0Z"
        fill="#bae2c9"
        opacity="0.7"
      />
      {[
        { x: 28, y: 31, c: '#facc15', r: 3.6 },
        { x: 52, y: 35, c: '#fda4af', r: 3.1 },
        { x: 86, y: 34, c: '#fb923c', r: 2.8 },
        { x: 162, y: 37, c: '#facc15', r: 2.7 },
        { x: 248, y: 35, c: '#fda4af', r: 3.0 },
        { x: 356, y: 36, c: '#facc15', r: 2.8 },
        { x: 468, y: 36, c: '#fb7185', r: 3.0 },
        { x: 556, y: 32, c: '#facc15', r: 3.6 },
        { x: 586, y: 35, c: '#fda4af', r: 3.2 },
        { x: 614, y: 33, c: '#f59e0b', r: 3.0 },
      ].map((f, i) => (
        <g key={i}>
          <path d={`M${f.x} 50 Q${f.x + 2} ${f.y + 8} ${f.x} ${f.y}`} stroke="#15803d" strokeWidth="1.5" opacity="0.6" />
          <g transform={`translate(${f.x} ${f.y})`}>
            {[0, 72, 144, 216, 288].map((deg) => (
              <circle
                key={deg}
                cx={Math.cos((deg * Math.PI) / 180) * f.r}
                cy={Math.sin((deg * Math.PI) / 180) * f.r}
                r={f.r * 0.72}
                fill={f.c}
              />
            ))}
            <circle cx="0" cy="0" r={f.r * 0.42} fill="#b91c1c" />
          </g>
        </g>
      ))}
    </svg>
  </div>
);

export default React.memo(TetBentoDecor);
