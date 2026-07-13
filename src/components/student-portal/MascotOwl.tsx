import React, { useEffect } from 'react';
import { motion, useAnimation } from 'motion/react';

interface MascotOwlProps {
  state?: 'idle' | 'excited' | 'thinking' | 'victory';
  className?: string;
  size?: number;
}

export const MascotOwl: React.FC<MascotOwlProps> = ({
  state = 'idle',
  className = '',
  size = 120,
}) => {
  const headControls = useAnimation();
  const leftWingControls = useAnimation();
  const rightWingControls = useAnimation();
  const bodyControls = useAnimation();
  const eyesControls = useAnimation();

  // Control coordinated animations based on the state
  useEffect(() => {
    const triggerAnimations = async () => {
      if (state === 'excited') {
        // Joyous high bounce with wing flapping
        bodyControls.start({
          y: [0, -20, 0],
          scaleY: [1, 0.9, 1.1, 1],
          transition: { duration: 0.6, times: [0, 0.2, 0.5, 1], ease: 'easeInOut' }
        });
        headControls.start({
          y: [0, -12, 0],
          rotate: [0, -5, 5, 0],
          transition: { duration: 0.6, times: [0, 0.2, 0.5, 1] }
        });
        leftWingControls.start({
          rotate: [0, -50, -10, -50, 0],
          y: [0, -5, 0, -5, 0],
          transition: { duration: 0.6 }
        });
        rightWingControls.start({
          rotate: [0, 50, 10, 50, 0],
          y: [0, -5, 0, -5, 0],
          transition: { duration: 0.6 }
        });
        eyesControls.start({
          scaleY: [1, 0.1, 1],
          transition: { duration: 0.3 }
        });
      } else if (state === 'victory') {
        // Continuous happy hovering celebration
        bodyControls.start({
          y: [0, -8, 0],
          transition: { repeat: Infinity, duration: 1.8, ease: 'easeInOut' }
        });
        headControls.start({
          rotate: [-3, 3, -3],
          transition: { repeat: Infinity, duration: 2.2, ease: 'easeInOut' }
        });
        leftWingControls.start({
          rotate: [-15, 30, -15],
          transition: { repeat: Infinity, duration: 1.2, ease: 'easeInOut' }
        });
        rightWingControls.start({
          rotate: [15, -30, 15],
          transition: { repeat: Infinity, duration: 1.2, ease: 'easeInOut' }
        });
      } else if (state === 'thinking') {
        // Curiously tilting left and right, thinking deeply
        bodyControls.start({
          y: [0, -2, 0],
          transition: { repeat: Infinity, duration: 2.5, ease: 'easeInOut' }
        });
        headControls.start({
          rotate: [-6, 6, -6],
          transition: { repeat: Infinity, duration: 3, ease: 'easeInOut' }
        });
        leftWingControls.start({
          rotate: [-5, 5, -5],
          transition: { repeat: Infinity, duration: 2.5, ease: 'easeInOut' }
        });
        rightWingControls.start({
          rotate: [5, -5, 5],
          transition: { repeat: Infinity, duration: 2.5, ease: 'easeInOut' }
        });
      } else {
        // Idle state: gentle breathing and natural blinks
        bodyControls.start({
          y: [0, -4, 0],
          scaleY: [1, 0.98, 1],
          transition: { repeat: Infinity, duration: 3, ease: 'easeInOut' }
        });
        headControls.start({
          y: [0, -2, 0],
          transition: { repeat: Infinity, duration: 3, ease: 'easeInOut' }
        });
        leftWingControls.start({
          rotate: [0, -10, 0],
          transition: { repeat: Infinity, duration: 3, ease: 'easeInOut' }
        });
        rightWingControls.start({
          rotate: [0, 10, 0],
          transition: { repeat: Infinity, duration: 3, ease: 'easeInOut' }
        });
      }
    };

    triggerAnimations();
  }, [state, bodyControls, headControls, leftWingControls, rightWingControls, eyesControls]);

  // Handle auto-blinking cycle for the eyes in idle/thinking mode
  useEffect(() => {
    if (state === 'idle' || state === 'thinking') {
      const interval = setInterval(() => {
        eyesControls.start({
          scaleY: [1, 0.1, 1],
          transition: { duration: 0.25, ease: 'easeInOut' }
        });
      }, 4000);
      return () => clearInterval(interval);
    }
  }, [state, eyesControls]);

  return (
    <div className={`relative flex items-center justify-center select-none ${className}`} style={{ width: size, height: size }}>
      <svg
        viewBox="0 0 200 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-lg"
      >
        {/* SHADOW BASE */}
        <ellipse cx="100" cy="195" rx="55" ry="10" fill="#e2e8f0" opacity="0.8" />

        {/* CUTE FEET */}
        <g id="feet">
          {/* Left Foot */}
          <path d="M 75 180 C 70 180, 60 190, 68 196 C 75 200, 85 190, 82 182 Z" fill="#f59e0b" />
          <circle cx="68" cy="192" r="4" fill="#d97706" />
          <circle cx="75" cy="194" r="4" fill="#d97706" />

          {/* Right Foot */}
          <path d="M 125 180 C 130 180, 140 190, 132 196 C 125 200, 115 190, 118 182 Z" fill="#f59e0b" />
          <circle cx="132" cy="192" r="4" fill="#d97706" />
          <circle cx="125" cy="194" r="4" fill="#d97706" />
        </g>

        {/* MAIN BODY */}
        <motion.g animate={bodyControls}>
          {/* Outer Rounded Body Shape */}
          <path
            d="M 50 110 C 50 70, 150 70, 150 110 C 150 155, 140 185, 100 185 C 60 185, 50 155, 50 110 Z"
            fill="url(#owlGradient)"
          />

          {/* Golden Chest Feather Badge */}
          <path
            d="M 68 125 C 68 105, 132 105, 132 125 C 132 160, 100 172, 100 172 C 100 172, 68 160, 68 125 Z"
            fill="#fef08a"
          />
          {/* Cute feather details */}
          <path d="M 85 125 Q 92 130 100 125 Q 108 130 115 125" stroke="#eab308" strokeWidth="3" strokeLinecap="round" />
          <path d="M 78 140 Q 89 145 100 140 Q 111 145 122 140" stroke="#eab308" strokeWidth="3" strokeLinecap="round" />
          <path d="M 88 153 Q 100 158 112 153" stroke="#eab308" strokeWidth="3" strokeLinecap="round" />

          {/* LEFT WING */}
          <motion.g
            animate={leftWingControls}
            style={{ transformOrigin: '55px 115px' }}
          >
            <path
              d="M 52 105 C 30 105, 20 145, 48 155 C 55 145, 58 120, 52 105 Z"
              fill="#0284c7"
            />
          </motion.g>

          {/* RIGHT WING */}
          <motion.g
            animate={rightWingControls}
            style={{ transformOrigin: '145px 115px' }}
          >
            <path
              d="M 148 105 C 170 105, 180 145, 152 155 C 145 145, 142 120, 148 105 Z"
              fill="#0284c7"
            />
          </motion.g>

          {/* OWL HEAD (Covers eyes, beak, ears, face patch) */}
          <motion.g
            animate={headControls}
            style={{ transformOrigin: '100px 95px' }}
          >
            {/* Main Head Base with Cute Ears */}
            <path
              d="M 45 75 C 40 45, 70 38, 100 52 C 130 38, 160 45, 155 75 C 158 115, 42 115, 45 75 Z"
              fill="url(#owlGradient)"
            />

            {/* Inner Face Glasses-Patch for Eyes */}
            <path
              d="M 52 82 C 60 62, 95 62, 100 78 C 105 62, 140 62, 148 82 C 152 102, 122 115, 100 108 C 78 115, 48 102, 52 82 Z"
              fill="#ffffff"
            />

            {/* EYES LAYER */}
            <motion.g animate={eyesControls} style={{ transformOrigin: '100px 82px' }}>
              {state === 'excited' ? (
                // Happy closed curved eyes (^^)
                <g>
                  <path d="M 62 82 Q 74 70 86 82" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" fill="none" />
                  <path d="M 114 82 Q 126 70 138 82" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" fill="none" />
                </g>
              ) : state === 'victory' ? (
                // Winking Left Eye, Happy Right Eye
                <g>
                  {/* Wink eye (curved line) */}
                  <path d="M 62 82 Q 74 90 86 82" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" fill="none" />
                  {/* Huge shiny right eye */}
                  <circle cx="126" cy="82" r="16" fill="#38bdf8" />
                  <circle cx="126" cy="82" r="11" fill="#0f172a" />
                  <circle cx="122" cy="77" r="4.5" fill="#ffffff" />
                  <circle cx="131" cy="86" r="2" fill="#ffffff" />
                </g>
              ) : (
                // Normal shiny eyes
                <g>
                  {/* Left Eye */}
                  <circle cx="74" cy="82" r="16" fill="#38bdf8" />
                  <circle cx="74" cy="82" r="11" fill="#0f172a" />
                  <circle cx="70" cy="77" r="4.5" fill="#ffffff" />
                  <circle cx="79" cy="86" r="2" fill="#ffffff" />

                  {/* Right Eye */}
                  <circle cx="126" cy="82" r="16" fill="#38bdf8" />
                  <circle cx="126" cy="82" r="11" fill="#0f172a" />
                  <circle cx="122" cy="77" r="4.5" fill="#ffffff" />
                  <circle cx="131" cy="86" r="2" fill="#ffffff" />
                </g>
              )}
            </motion.g>

            {/* Rosy Cheeks */}
            <circle cx="53" cy="95" r="5" fill="#fca5a5" opacity="0.7" />
            <circle cx="147" cy="95" r="5" fill="#fca5a5" opacity="0.7" />

            {/* CUTE ORANGE BEAK */}
            <polygon
              points="94,88 106,88 100,105"
              fill="#f97316"
              stroke="#ea580c"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />

            {/* GRADUATION CAP (Appears only on victory or optional decoration) */}
            {state === 'victory' && (
              <g id="graduation-cap" className="origin-center">
                {/* Cap diamond */}
                <polygon points="100,15 155,27 100,39 45,27" fill="#1e293b" />
                {/* Cap base band */}
                <path d="M 75 29 L 75 39 C 75 44, 125 44, 125 39 L 125 29" fill="#0f172a" />
                {/* Cute yellow tassel */}
                <path d="M 100,27 L 138,32 L 142,48" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                <polygon points="139,46 145,46 142,54" fill="#d97706" />
              </g>
            )}
          </motion.g>
        </motion.g>

        {/* GLOBAL DEFINITIONS */}
        <defs>
          <linearGradient id="owlGradient" x1="100" y1="40" x2="100" y2="185" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#0369a1" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};
