import React from 'react';

interface TetAtmosphereProps {
  motionEnabled?: boolean;
}

// Keep the middle of the painting clear for text and controls.
const petals = [
  { left: '3%', delay: '-4s', duration: '12s' },
  { left: '7%', delay: '-8s', duration: '15s' },
  { left: '5%', delay: '0s', duration: '17s' },
  { left: '94%', delay: '-6s', duration: '14s' },
  { left: '96%', delay: '-10s', duration: '16s' },
  { left: '98%', delay: '-1s', duration: '13s' },
];

export const TetAtmosphere: React.FC<TetAtmosphereProps> = ({ motionEnabled = true }) => (
  <div
    className="tet-atmosphere fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
    aria-hidden="true"
  >
    {motionEnabled &&
      petals.map(({ left, delay, duration }) => (
        <span
          key={left}
          className="tet-petal"
          style={{ left, animationDelay: delay, animationDuration: duration }}
        />
      ))}
  </div>
);

export default React.memo(TetAtmosphere);
