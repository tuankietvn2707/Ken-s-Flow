import React from 'react';
import { motion } from 'motion/react';

interface MascotOwlOnlyProps {
  state: 'idle' | 'excited' | 'thinking' | 'victory';
  size: number;
}

export const MascotOwlOnly: React.FC<MascotOwlOnlyProps> = ({ state, size }) => {
  const bodyVariants: any = {
    idle: {
      y: [0, -4, 0],
      scaleY: [1, 0.98, 1],
      transition: { repeat: Infinity, duration: 3.0, ease: 'easeInOut' }
    },
    excited: {
      y: [0, -24, 0],
      scaleY: [1, 0.88, 1.12, 1],
      transition: { duration: 0.6, times: [0, 0.2, 0.5, 1], ease: 'easeInOut' }
    },
    thinking: {
      y: [0, -2, 0],
      transition: { repeat: Infinity, duration: 3.0 }
    },
    victory: {
      y: [0, -10, 0],
      transition: { repeat: Infinity, duration: 1.6, ease: 'easeInOut' }
    }
  };

  const headVariants: any = {
    idle: {
      y: [0, -2, 0],
      transition: { repeat: Infinity, duration: 3.0, ease: 'easeInOut' }
    },
    excited: {
      y: [0, -10, 0],
      rotate: [0, -7, 7, 0],
      transition: { duration: 0.6 }
    },
    thinking: {
      rotate: [-15, 10, -15],
      transition: { repeat: Infinity, duration: 3.0, ease: 'easeInOut' }
    },
    victory: {
      rotate: [-10, 10, -10],
      transition: { repeat: Infinity, duration: 2.0, ease: 'easeInOut' }
    }
  };

  const leftWingVariants: any = {
    idle: {
      rotate: [0, -10, 0],
      transition: { repeat: Infinity, duration: 3.0, ease: 'easeInOut' }
    },
    excited: {
      rotate: [0, -65, -15, -65, 0],
      y: [0, -8, 0],
      transition: { duration: 0.6 }
    },
    thinking: {
      rotate: [0, -145, -120, -145, -120, -145, 0],
      y: [0, -10, -5, -10, -5, -10, 0],
      transition: { duration: 1.8, repeat: Infinity, repeatDelay: 1.0 }
    },
    victory: {
      rotate: [-20, 50, -20],
      transition: { repeat: Infinity, duration: 1.0, ease: 'easeInOut' }
    }
  };

  const rightWingVariants: any = {
    idle: {
      rotate: [0, 10, 0],
      transition: { repeat: Infinity, duration: 3.0, ease: 'easeInOut' }
    },
    excited: {
      rotate: [0, 65, 15, 65, 0],
      y: [0, -8, 0],
      transition: { duration: 0.6 }
    },
    thinking: {
      rotate: [0, 12, 0],
      transition: { repeat: Infinity, duration: 3.0 }
    },
    victory: {
      rotate: [20, -50, 20],
      transition: { repeat: Infinity, duration: 1.0, ease: 'easeInOut' }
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
      transition: { repeat: Infinity, duration: 3.5, times: [0, 0.85, 0.88, 0.91, 1] }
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
        {/* SHADOW BASE */}
        <motion.ellipse
          cx="100"
          cy="195"
          rx="52"
          ry="9"
          fill="#cbd5e1"
          opacity="0.6"
          animate={{
            scaleX: state === 'excited' ? [1, 0.6, 1.1, 1] : 1,
            opacity: state === 'excited' ? [0.6, 0.2, 0.7, 0.6] : 0.6
          }}
          transition={{ duration: 0.6 }}
        />

        {/* OWL FEET */}
        <g id="feet">
          <path d="M 74 180 C 69 180, 59 190, 67 196 C 74 200, 84 190, 81 182 Z" fill="#f59e0b" />
          <circle cx="67" cy="192" r="3.5" fill="#d97706" />
          <circle cx="74" cy="194" r="3.5" fill="#d97706" />

          <path d="M 126 180 C 131 180, 141 190, 133 196 C 126 200, 116 190, 119 182 Z" fill="#f59e0b" />
          <circle cx="133" cy="192" r="3.5" fill="#d97706" />
          <circle cx="126" cy="194" r="3.5" fill="#d97706" />
        </g>

        {/* MAIN BODY GROUP */}
        <motion.g
          variants={bodyVariants}
          animate={state}
          style={{ transformOrigin: '100px 145px' }}
        >
          {/* Body shape */}
          <path
            d="M 50 110 C 50 70, 150 70, 150 110 C 150 155, 140 185, 100 185 C 60 185, 50 155, 50 110 Z"
            fill="url(#owlGradientOnly)"
          />

          {/* Chest Feather Area */}
          <path
            d="M 68 123 C 68 103, 132 103, 132 123 C 132 158, 100 170, 100 170 C 100 170, 68 158, 68 123 Z"
            fill="#fef08a"
          />
          <path d="M 85 125 Q 92 129 100 125 Q 108 129 115 125" stroke="#eab308" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 78 139 Q 89 143 100 139 Q 111 143 122 139" stroke="#eab308" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 88 151 Q 100 155 112 151" stroke="#eab308" strokeWidth="2.5" strokeLinecap="round" />

          {/* LEFT WING (Pivot point at 55px 115px) */}
          <motion.g
            variants={leftWingVariants}
            animate={state}
            style={{ transformOrigin: '55px 115px' }}
          >
            <path d="M 52 105 C 32 105, 16 142, 45 154 C 53 145, 58 120, 52 105 Z" fill="#0284c7" />
          </motion.g>

          {/* RIGHT WING (Pivot point at 145px 115px) */}
          <motion.g
            variants={rightWingVariants}
            animate={state}
            style={{ transformOrigin: '145px 115px' }}
          >
            <path d="M 148 105 C 168 105, 184 142, 155 154 C 147 145, 142 120, 148 105 Z" fill="#0284c7" />
          </motion.g>

          {/* OWL HEAD (Pivot point at 100px 95px) */}
          <motion.g
            variants={headVariants}
            animate={state}
            style={{ transformOrigin: '100px 95px' }}
          >
            {/* Outer Head Base */}
            <path
              d="M 45 75 C 40 45, 70 38, 100 52 C 130 38, 160 45, 155 75 C 158 115, 42 115, 45 75 Z"
              fill="url(#owlGradientOnly)"
            />

            {/* Glasses White Patch */}
            <path
              d="M 52 82 C 60 62, 95 62, 100 78 C 105 62, 140 62, 148 82 C 152 102, 122 115, 100 108 C 78 115, 48 102, 52 82 Z"
              fill="#ffffff"
            />

            {/* EYES */}
            <motion.g
              variants={eyeVariants}
              animate={state}
              style={{ transformOrigin: '100px 82px' }}
            >
              {state === 'excited' ? (
                <g>
                  <path d="M 62 82 Q 74 70 86 82" stroke="#0f172a" strokeWidth="5.5" strokeLinecap="round" fill="none" />
                  <path d="M 114 82 Q 126 70 138 82" stroke="#0f172a" strokeWidth="5.5" strokeLinecap="round" fill="none" />
                </g>
              ) : state === 'victory' ? (
                <g>
                  <path d="M 62 82 Q 74 90 86 82" stroke="#0f172a" strokeWidth="5.5" strokeLinecap="round" fill="none" />
                  <circle cx="126" cy="82" r="15" fill="#38bdf8" />
                  <circle cx="126" cy="82" r="10.5" fill="#0f172a" />
                  <circle cx="122" cy="77" r="4" fill="#ffffff" />
                  <circle cx="131" cy="86" r="1.8" fill="#ffffff" />
                </g>
              ) : (
                <g>
                  <circle cx="74" cy="82" r="15" fill="#38bdf8" />
                  <circle cx="74" cy="82" r="10.5" fill="#0f172a" />
                  <circle cx="70" cy="77" r="4" fill="#ffffff" />
                  <circle cx="79" cy="86" r="1.8" fill="#ffffff" />

                  <circle cx="126" cy="82" r="15" fill="#38bdf8" />
                  <circle cx="126" cy="82" r="10.5" fill="#0f172a" />
                  <circle cx="122" cy="77" r="4" fill="#ffffff" />
                  <circle cx="131" cy="86" r="1.8" fill="#ffffff" />
                </g>
              )}
            </motion.g>

            {/* Cheeks */}
            <circle cx="53" cy="95" r="4.5" fill="#fca5a5" opacity="0.65" />
            <circle cx="147" cy="95" r="4.5" fill="#fca5a5" opacity="0.65" />

            {/* Orange Beak */}
            <polygon points="94,88 106,88 100,104" fill="#f97316" stroke="#ea580c" strokeWidth="1.2" strokeLinejoin="round" />

            {/* Grad cap */}
            {state === 'victory' && (
              <g id="grad-cap">
                <polygon points="100,15 152,26 100,37 48,26" fill="#1e293b" />
                <path d="M 76 28 L 76 37 C 76 42, 124 42, 124 37 L 124 28" fill="#0f172a" />
                <path d="M 100 26 L 136 30 L 140 45" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                <polygon points="137,44 143,44 140,51" fill="#d97706" />
              </g>
            )}
          </motion.g>
        </motion.g>

        {/* OWL GRADIENT */}
        <defs>
          <linearGradient id="owlGradientOnly" x1="100" y1="50" x2="100" y2="185" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#0369a1" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};
