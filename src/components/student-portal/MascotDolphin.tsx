import React from 'react';
import { motion } from 'motion/react';

interface MascotDolphinProps {
  state: 'idle' | 'excited' | 'thinking' | 'victory';
  size: number;
}

export const MascotDolphin: React.FC<MascotDolphinProps> = ({ state, size }) => {
  // Coordinated animations for Dolphin
  const bodyVariants: any = {
    idle: {
      y: [0, -6, 0],
      rotate: [-1, 2, -1],
      transition: { repeat: Infinity, duration: 3.5, ease: 'easeInOut' }
    },
    excited: {
      y: [0, -45, 0],
      rotate: [0, 360],
      scaleY: [1, 0.85, 1.15, 1],
      transition: { duration: 1.0, times: [0, 0.25, 0.75, 1], ease: 'easeInOut' }
    },
    thinking: {
      y: [0, -3, 0],
      rotate: [-8, -4, -8],
      transition: { repeat: Infinity, duration: 2.8, ease: 'easeInOut' }
    },
    victory: {
      y: [0, -18, 0],
      rotate: [-5, 12, -5],
      transition: { repeat: Infinity, duration: 1.4, ease: 'easeInOut' }
    }
  };

  const leftFlipperVariants: any = {
    idle: {
      rotate: [0, -15, 0],
      transition: { repeat: Infinity, duration: 3.5, ease: 'easeInOut' }
    },
    excited: {
      rotate: [0, -60, 30, 0],
      transition: { duration: 1.0 }
    },
    thinking: {
      // Scratching snout/melon dynamically!
      rotate: [0, -115, -85, -115, -85, -115, 0],
      y: [0, -10, -5, -10, -5, -10, 0],
      transition: { duration: 2.0, repeat: Infinity, repeatDelay: 1.0 }
    },
    victory: {
      rotate: [-15, 50, -15],
      transition: { repeat: Infinity, duration: 0.8, ease: 'easeInOut' }
    }
  };

  const rightFlipperVariants: any = {
    idle: {
      rotate: [0, 15, 0],
      transition: { repeat: Infinity, duration: 3.5, ease: 'easeInOut' }
    },
    excited: {
      rotate: [0, 60, -30, 0],
      transition: { duration: 1.0 }
    },
    thinking: {
      rotate: [0, 10, -10, 0],
      transition: { repeat: Infinity, duration: 2.5 }
    },
    victory: {
      rotate: [15, -50, 15],
      transition: { repeat: Infinity, duration: 0.8, ease: 'easeInOut' }
    }
  };

  const tailVariants: any = {
    idle: {
      rotate: [0, -8, 8, 0],
      transition: { repeat: Infinity, duration: 4.0, ease: 'easeInOut' }
    },
    excited: {
      rotate: [0, -35, 35, -20, 0],
      transition: { duration: 1.0 }
    },
    thinking: {
      rotate: [0, -5, 5, 0],
      transition: { repeat: Infinity, duration: 3.0 }
    },
    victory: {
      rotate: [-20, 20, -20],
      transition: { repeat: Infinity, duration: 0.8, ease: 'easeInOut' }
    }
  };

  const splashVariants: any = {
    excited: {
      scale: [0.5, 1.6, 0.2],
      opacity: [0, 1, 0],
      transition: { duration: 0.8, delay: 0.4 }
    },
    victory: {
      scale: [0.8, 1.2, 0.8],
      opacity: [0.4, 0.8, 0.4],
      transition: { repeat: Infinity, duration: 1.4 }
    }
  };

  const eyeVariants: any = {
    idle: {
      scaleY: [1, 1, 0.08, 1, 1],
      transition: { repeat: Infinity, duration: 4.5, times: [0, 0.9, 0.93, 0.96, 1] }
    },
    excited: {
      scaleY: 1
    },
    thinking: {
      scaleY: [1, 1, 0.1, 1, 1],
      transition: { repeat: Infinity, duration: 3.0, times: [0, 0.85, 0.88, 0.91, 1] }
    },
    victory: {
      scaleY: 1
    }
  };

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg
        viewBox="0 0 200 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-xl"
      >
        {/* WATER SPLASHES */}
        <g id="dolphin-splashes">
          <motion.circle
            cx="45"
            cy="185"
            r="4.5"
            fill="#60a5fa"
            variants={splashVariants}
            animate={state === 'excited' || state === 'victory' ? state : 'idle'}
          />
          <motion.circle
            cx="75"
            cy="190"
            r="5.5"
            fill="#93c5fd"
            variants={splashVariants}
            animate={state === 'excited' || state === 'victory' ? state : 'idle'}
          />
          <motion.circle
            cx="125"
            cy="190"
            r="5.5"
            fill="#93c5fd"
            variants={splashVariants}
            animate={state === 'excited' || state === 'victory' ? state : 'idle'}
          />
          <motion.circle
            cx="155"
            cy="185"
            r="4.5"
            fill="#60a5fa"
            variants={splashVariants}
            animate={state === 'excited' || state === 'victory' ? state : 'idle'}
          />
          {/* Base Splash Ring */}
          <path
            d="M 35 195 Q 100 180 165 195 Q 100 205 35 195"
            fill="#bfdbfe"
            opacity="0.5"
          />
        </g>

        {/* DOLPHIN STRUCTURE */}
        <motion.g
          variants={bodyVariants}
          animate={state}
          style={{ transformOrigin: '100px 115px' }}
        >
          {/*sleek lower body & tail curve */}
          <motion.path
            d="M 92 135 C 80 155, 78 175, 95 195 C 104 195, 114 178, 110 148 Z"
            fill="url(#dolphinGradient)"
            variants={tailVariants}
            animate={state}
            style={{ transformOrigin: '95px 135px' }}
          />

          {/* horizontal tail fluke */}
          <motion.path
            d="M 95 195 Q 75 210 65 202 Q 85 194 95 195 Q 105 194 125 202 Q 115 210 95 195"
            fill="#0284c7"
            variants={tailVariants}
            animate={state}
            style={{ transformOrigin: '95px 195px' }}
          />

          {/* prominent backward-curved Dorsal Fin (Vây lưng đặc trưng cá heo) */}
          <path
            d="M 125 95 Q 158 80, 140 112 C 132 110, 126 102, 125 95 Z"
            fill="#0284c7"
          />

          {/* DOLPHIN INTEGRATED MAIN BODY & SNOUT (Không ghép mảnh rời!) */}
          <path
            d="M 24 122 C 16 122, 16 128, 28 131 C 42 135, 52 135, 62 130 C 72 148, 105 156, 134 142 C 148 135, 154 115, 148 95 C 144 80, 128 72, 110 72 C 92 72, 72 78, 62 86 C 50 94, 40 106, 32 118 C 28 120, 26 122, 24 122 Z"
            fill="url(#dolphinGradient)"
          />

          {/* white soft chest & belly underbelly (Khớp dải mịn dọc bụng) */}
          <path
            d="M 42 131 C 52 135, 65 142, 85 145 C 108 148, 125 138, 132 124 C 135 118, 128 112, 120 115 C 105 120, 85 125, 65 125 C 52 125, 45 128, 42 131 Z"
            fill="#f8fafc"
          />

          {/* Blowhole on head (Lỗ thở đặc trưng) */}
          <ellipse cx="94" cy="74" rx="4" ry="1.5" fill="#0369a1" opacity="0.8" />

          {/* cute happy dolphin smile line (Dọc mỏ thon) */}
          <path
            d="M 22 125 Q 32 129, 40 124"
            stroke="#0369a1"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />

          {/* LEFT PECTORAL FLIPPER (Vây bơi trái) */}
          <motion.g
            variants={leftFlipperVariants}
            animate={state}
            style={{ transformOrigin: '65px 132px' }}
          >
            {/* Base flipper shoulder */}
            <path
              d="M 64 130 C 46 133, 35 152, 54 154 C 62 146, 66 136, 64 130 Z"
              fill="#0284c7"
            />
            {/* Upper detailed layer */}
            <path
              d="M 62 131 C 48 134, 40 148, 52 148 C 58 142, 62 136, 62 131 Z"
              fill="#38bdf8"
            />
            {/* Soft tip highlight */}
            <path
              d="M 54 133 C 44 136, 36 142, 44 144"
              stroke="#bae6fd"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.6"
            />
            {/* Detailed Ridge Lines (Gân vây tăng tính động học chi tiết) */}
            <path d="M 58 134 Q 48 142 54 146" stroke="#0284c7" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
            <path d="M 60 138 Q 52 144 56 146" stroke="#0284c7" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
          </motion.g>

          {/* RIGHT PECTORAL FLIPPER (Vây bơi phải) */}
          <motion.g
            variants={rightFlipperVariants}
            animate={state}
            style={{ transformOrigin: '112px 132px' }}
          >
            {/* Base flipper shoulder */}
            <path
              d="M 112 130 C 130 133, 141 152, 122 154 C 114 146, 110 136, 112 130 Z"
              fill="#0284c7"
            />
            {/* Upper detailed layer */}
            <path
              d="M 114 131 C 128 134, 136 148, 124 148 C 118 142, 114 136, 114 131 Z"
              fill="#38bdf8"
            />
            {/* Soft tip highlight */}
            <path
              d="M 122 133 C 132 133, 140 142, 132 144"
              stroke="#bae6fd"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.6"
            />
            {/* Detailed Ridge Lines */}
            <path d="M 118 134 Q 128 142 122 146" stroke="#0284c7" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
            <path d="M 116 138 Q 124 144 120 146" stroke="#0284c7" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
          </motion.g>

          {/* CUTE GLASSY DOLPHIN EYE */}
          <motion.g
            variants={eyeVariants}
            animate={state}
            style={{ transformOrigin: '76px 98px' }}
          >
            {state === 'excited' ? (
              <g>
                <path d="M 68 98 Q 78 88, 88 98" stroke="#0f172a" strokeWidth="5.5" strokeLinecap="round" fill="none" />
              </g>
            ) : state === 'victory' ? (
              <g>
                <path d="M 68 98 Q 78 106, 88 98" stroke="#0f172a" strokeWidth="5.5" strokeLinecap="round" fill="none" />
                <circle cx="78" cy="98" r="10" fill="#38bdf8" />
                <circle cx="78" cy="98" r="6.5" fill="#0f172a" />
                <circle cx="75" cy="95" r="2.8" fill="#ffffff" />
              </g>
            ) : (
              <g>
                <circle cx="78" cy="98" r="12" fill="#38bdf8" />
                <circle cx="78" cy="98" r="8" fill="#0f172a" />
                <circle cx="75" cy="94" r="3.2" fill="#ffffff" />
                <circle cx="81" cy="101" r="1.2" fill="#ffffff" />
              </g>
            )}
          </motion.g>

          {/* blush */}
          <circle cx="90" cy="108" r="4.5" fill="#fda4af" opacity="0.8" />
          <circle cx="58" cy="110" r="4" fill="#fda4af" opacity="0.8" />

          {/* Victory Cap */}
          {state === 'victory' && (
            <g id="dolphin-victory-cap">
              <polygon points="102,40 142,48 102,56 62,48" fill="#1e293b" />
              <path d="M 84 50 L 84 57 C 84 61, 120 61, 120 57 L 120 50" fill="#0f172a" />
              <path d="M 102 48 L 129 51 L 132 63" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" fill="none" />
              <polygon points="130,62 134,62 132,68" fill="#d97706" />
            </g>
          )}
        </motion.g>

        {/* DOLPHIN GRADIENT */}
        <defs>
          <linearGradient id="dolphinGradient" x1="100" y1="75" x2="100" y2="190" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};

