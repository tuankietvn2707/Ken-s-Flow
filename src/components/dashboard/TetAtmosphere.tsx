import React from 'react';

interface TetAtmosphereProps {
  motionEnabled?: boolean;
}

const PETALS = [
  { left: '4%', delay: '0s', duration: '11s', size: 12, kind: 'mai', drift: '22px' },
  { left: '12%', delay: '-3.5s', duration: '13.5s', size: 10, kind: 'dao', drift: '-18px' },
  { left: '21%', delay: '-6s', duration: '12s', size: 11, kind: 'gold', drift: '16px' },
  { left: '31%', delay: '-1.8s', duration: '14.5s', size: 13, kind: 'mai', drift: '-24px' },
  { left: '43%', delay: '-8.2s', duration: '12.5s', size: 10, kind: 'dao', drift: '20px' },
  { left: '54%', delay: '-4.4s', duration: '15s', size: 12, kind: 'mai', drift: '-16px' },
  { left: '66%', delay: '-9.6s', duration: '11.8s', size: 9, kind: 'gold', drift: '18px' },
  { left: '76%', delay: '-2.7s', duration: '13.2s', size: 13, kind: 'dao', drift: '-22px' },
  { left: '86%', delay: '-7.1s', duration: '12.2s', size: 11, kind: 'mai', drift: '15px' },
  { left: '94%', delay: '-5.0s', duration: '14s', size: 10, kind: 'dao', drift: '-20px' },
] as const;

const SWALLOWS = [
  { top: '11%', delay: '0s', duration: '24s', scale: 1, opacity: 0.42 },
  { top: '18%', delay: '-9s', duration: '28s', scale: 0.78, opacity: 0.34 },
  { top: '26%', delay: '-17s', duration: '31s', scale: 0.68, opacity: 0.28 },
] as const;

/**
 * Lightweight, GPU-composited Tết Đinh Mùi 2027 (Khai Xuân Đón Lộc) atmosphere layer.
 * Features warm spring radiance, corner apricot/peach blossoms + swaying lanterns,
 * gliding spring swallows (chim én), drifting petals, and a lush bottom spring flower garden (vườn hoa xuân).
 */
export const TetAtmosphere: React.FC<TetAtmosphereProps> = ({ motionEnabled = true }) => {
  return (
    <div
      className="tet-atmosphere fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
      data-motion={motionEnabled}
      aria-hidden="true"
    >
      {/* Warm imperial red & apricot gold ambient glows */}
      <div className="tet-atmosphere-glow" />

      {/* Subtle traditional wave filigree band at top */}
      <div className="tet-atmosphere-pattern" />

      {/* Corner spring blossoms */}
      <img
        src="/don-loc/xuan/mai-vang.svg"
        alt=""
        decoding="async"
        className="tet-corner-blossom tet-corner-blossom-left"
      />
      <img
        src="/don-loc/xuan/dao-hong.svg"
        alt=""
        decoding="async"
        className="tet-corner-blossom tet-corner-blossom-right"
      />

      {/* Swaying corner lanterns on wider screens */}
      <img
        src="/don-loc/xuan/den-long.svg"
        alt=""
        decoding="async"
        className="tet-corner-lantern tet-corner-lantern-left hidden lg:block"
      />
      <img
        src="/don-loc/xuan/den-long.svg"
        alt=""
        decoding="async"
        className="tet-corner-lantern tet-corner-lantern-right hidden lg:block"
      />

      {/* Gliding spring swallows (chim én báo xuân) */}
      <div className="tet-swallows-layer">
        {SWALLOWS.map((bird, idx) => (
          <div
            key={idx}
            className="tet-swallow-runner"
            style={{
              top: bird.top,
              animationDelay: bird.delay,
              animationDuration: bird.duration,
              opacity: bird.opacity,
            }}
          >
            <img
              src="/don-loc/en-xuan.svg"
              alt=""
              decoding="async"
              style={{ transform: `scale(${bird.scale})` }}
              className="w-14 sm:w-16 h-auto drop-shadow-xs"
            />
          </div>
        ))}
      </div>

      {/* Bottom spring flower garden (Vườn hoa xuân: mai vàng, đào hồng, hoa cúc, chim én đậu cành) */}
      <div className="tet-spring-garden">
        <svg
          viewBox="0 0 1440 130"
          preserveAspectRatio="none"
          fill="none"
          className="w-full h-[84px] sm:h-[118px] block"
        >
          {/* Rolling spring meadow layers */}
          <path
            d="M0 130V88C140 54 290 96 460 76C635 55 795 94 980 68C1150 44 1310 74 1440 58V130H0Z"
            fill="url(#tetGardenHillBack)"
          />
          <path
            d="M0 130V102C180 78 360 112 560 92C760 72 950 108 1160 86C1280 74 1375 84 1440 94V130H0Z"
            fill="url(#tetGardenHillFront)"
          />

          {/* Decorative spring flowers across the garden */}
          {[
            { x: 46, y: 74, kind: 'mai', s: 1.25 },
            { x: 96, y: 84, kind: 'dao', s: 1.05 },
            { x: 152, y: 78, kind: 'cuc', s: 1.1 },
            { x: 224, y: 90, kind: 'mai', s: 0.92 },
            { x: 310, y: 86, kind: 'dao', s: 0.88 },
            { x: 416, y: 82, kind: 'mai', s: 1.0 },
            { x: 520, y: 92, kind: 'cuc', s: 0.9 },
            { x: 645, y: 84, kind: 'dao', s: 0.95 },
            { x: 760, y: 90, kind: 'mai', s: 0.9 },
            { x: 882, y: 82, kind: 'dao', s: 1.05 },
            { x: 992, y: 76, kind: 'mai', s: 1.15 },
            { x: 1110, y: 88, kind: 'cuc', s: 0.95 },
            { x: 1218, y: 82, kind: 'mai', s: 1.05 },
            { x: 1308, y: 76, kind: 'dao', s: 1.15 },
            { x: 1384, y: 68, kind: 'mai', s: 1.28 },
          ].map((f, idx) => (
            <g key={idx}>
              <path
                d={`M${f.x} 126 Q${f.x + (idx % 2 === 0 ? 5 : -5)} ${(f.y + 126) / 2} ${f.x} ${f.y}`}
                stroke="#15803d"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.58"
              />
              <ellipse
                cx={f.x - 7}
                cy={f.y + 18}
                rx="7"
                ry="3"
                transform={`rotate(-28 ${f.x - 7} ${f.y + 18})`}
                fill="#16a34a"
                opacity="0.52"
              />
              <ellipse
                cx={f.x + 7}
                cy={f.y + 22}
                rx="6.5"
                ry="2.8"
                transform={`rotate(26 ${f.x + 7} ${f.y + 22})`}
                fill="#15803d"
                opacity="0.48"
              />
              <g transform={`translate(${f.x} ${f.y}) scale(${f.s})`}>
                {f.kind === 'cuc' ? (
                  <>
                    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                      <ellipse
                        key={deg}
                        cx="0"
                        cy="-6"
                        rx="2.6"
                        ry="5"
                        transform={`rotate(${deg})`}
                        fill="#f59e0b"
                        opacity="0.9"
                      />
                    ))}
                    <circle cx="0" cy="0" r="3.4" fill="#b45309" />
                  </>
                ) : (
                  <>
                    {[0, 72, 144, 216, 288].map((deg) => (
                      <circle
                        key={deg}
                        cx={Math.cos((deg * Math.PI) / 180) * 5.6}
                        cy={Math.sin((deg * Math.PI) / 180) * 5.6}
                        r="4.2"
                        fill={f.kind === 'dao' ? '#fda4af' : '#facc15'}
                      />
                    ))}
                    <circle cx="0" cy="0" r="2.5" fill={f.kind === 'dao' ? '#fef08a' : '#c32b19'} />
                  </>
                )}
              </g>
            </g>
          ))}

          {/* Pair of swallows swooping low above the flower garden */}
          <g transform="translate(270 52) rotate(-7) scale(0.95)" opacity="0.65">
            <path
              d="M0 4C-6 -4 -15 -7 -22 -4C-14 -1 -9 3 -5 7C-11 9 -17 12 -21 16C-13 14 -6 12 0 9C6 12 13 10 20 6C13 6 8 4 5 1C9 -3 14 -7 19 -8C11 -8 5 -3 0 4Z"
              fill="#8c1d13"
            />
          </g>
          <g transform="translate(1165 44) rotate(8) scale(-0.9 0.9)" opacity="0.65">
            <path
              d="M0 4C-6 -4 -15 -7 -22 -4C-14 -1 -9 3 -5 7C-11 9 -17 12 -21 16C-13 14 -6 12 0 9C6 12 13 10 20 6C13 6 8 4 5 1C9 -3 14 -7 19 -8C11 -8 5 -3 0 4Z"
              fill="#146554"
            />
          </g>

          <defs>
            <linearGradient id="tetGardenHillBack" x1="720" y1="44" x2="720" y2="130" gradientUnits="userSpaceOnUse">
              <stop stopColor="#d4eedc" stopOpacity="0.6" />
              <stop offset="1" stopColor="#b2dfc4" stopOpacity="0.78" />
            </linearGradient>
            <linearGradient id="tetGardenHillFront" x1="720" y1="70" x2="720" y2="130" gradientUnits="userSpaceOnUse">
              <stop stopColor="#c6ead2" stopOpacity="0.7" />
              <stop offset="1" stopColor="#9cd3b2" stopOpacity="0.82" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Gentle drifting apricot/peach petals and golden spring glints */}
      {motionEnabled && (
        <div className="tet-petals-layer">
          {PETALS.map((petal, idx) => (
            <span
              key={idx}
              className={`tet-petal tet-petal-${petal.kind}`}
              style={
                {
                  left: petal.left,
                  width: `${petal.size}px`,
                  height: `${petal.size}px`,
                  animationDelay: petal.delay,
                  animationDuration: petal.duration,
                  '--tet-drift': petal.drift,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default React.memo(TetAtmosphere);
