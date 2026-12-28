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

/**
 * Lightweight, GPU-composited Tết Đinh Mùi 2027 (Khai Xuân Đón Lộc) atmosphere layer.
 * Adds warm spring ambient radiance, corner apricot/peach blossom watermarks,
 * and optional drifting petals + golden sparkles with zero JS animation-loop cost.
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
