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

// A single strip of painted flowers, clear of the card's content.
export const TetBentoDecor: React.FC<TetBentoDecorProps> = ({
  variant = 'garden-swallow',
  compact = false,
}) => (
  <span
    aria-hidden="true"
    className={`tet-garden-edge ${compact ? 'tet-garden-small' : ''}`}
    data-garden={variant}
  />
);

export const TetPanelGardenAccent = () => (
  <span aria-hidden="true" className="tet-garden-edge tet-garden-panel" />
);

export default React.memo(TetBentoDecor);
