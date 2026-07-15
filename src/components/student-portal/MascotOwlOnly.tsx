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

  const leftLegVariants: any = {
    idle: {
      y: [0, 1.5, 0],
      rotate: [0, -4, 0],
      transition: { repeat: Infinity, duration: 3.0, ease: 'easeInOut' }
    },
    excited: {
      y: [0, -14, 2, 0],
      rotate: [0, -20, 5, 0],
      transition: { duration: 0.6, times: [0, 0.3, 0.7, 1] }
    },
    thinking: {
      y: [0, -2, 0],
      rotate: [0, -6, 0],
      transition: { repeat: Infinity, duration: 1.5, ease: 'easeInOut' }
    },
    victory: {
      y: [0, -10, 0],
      rotate: [0, -12, 0],
      transition: { repeat: Infinity, duration: 0.8, ease: 'easeInOut' }
    }
  };

  const rightLegVariants: any = {
    idle: {
      y: [0, 1.5, 0],
      rotate: [0, 4, 0],
      transition: { repeat: Infinity, duration: 3.0, ease: 'easeInOut', delay: 0.25 }
    },
    excited: {
      y: [0, -14, 2, 0],
      rotate: [0, 20, -5, 0],
      transition: { duration: 0.6, times: [0, 0.3, 0.7, 1], delay: 0.12 }
    },
    thinking: {
      y: [0, 0, 0],
      transition: { duration: 3.0 }
    },
    victory: {
      y: [0, -10, 0],
      rotate: [0, 12, 0],
      transition: { repeat: Infinity, duration: 0.8, ease: 'easeInOut', delay: 0.1 }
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

        {/* OWL FEET (REMOVED FROM STATIC OUTER POSITION AND INTEGRATED DYNAMICALLY BELOW) */}

        {/* MAIN BODY GROUP */}
        <motion.g
          variants={bodyVariants}
          animate={state}
          style={{ transformOrigin: '100px 145px' }}
        >
          {/* LEFT LEG & CLAW */}
          <motion.g
            variants={leftLegVariants}
            animate={state}
            style={{ transformOrigin: '74px 175px' }}
          >
            {/* Thigh / leg bone */}
            <line x1="74" y1="175" x2="70" y2="190" stroke="#f59e0b" strokeWidth="6" strokeLinecap="round" />
            {/* Claws / Toes with detailing */}
            <path d="M 62 192 C 60 192, 58 195, 62 198 C 66 200, 72 195, 70 190" fill="#f59e0b" stroke="#d97706" strokeWidth="1" />
            <path d="M 70 190 C 70 194, 72 198, 76 198 C 80 198, 78 193, 70 190" fill="#f59e0b" stroke="#d97706" strokeWidth="1" />
            <path d="M 70 190 C 74 190, 80 193, 78 196 C 76 198, 72 194, 70 190" fill="#f59e0b" stroke="#d97706" strokeWidth="1" />
            <circle cx="67" cy="192" r="1.5" fill="#ffffff" opacity="0.6" />
            <circle cx="74" cy="194" r="1.5" fill="#ffffff" opacity="0.6" />
          </motion.g>

          {/* RIGHT LEG & CLAW */}
          <motion.g
            variants={rightLegVariants}
            animate={state}
            style={{ transformOrigin: '126px 175px' }}
          >
            {/* Thigh / leg bone */}
            <line x1="126" y1="175" x2="130" y2="190" stroke="#f59e0b" strokeWidth="6" strokeLinecap="round" />
            {/* Claws / Toes with detailing */}
            <path d="M 138 192 C 140 192, 142 195, 138 198 C 134 200, 128 195, 130 190" fill="#f59e0b" stroke="#d97706" strokeWidth="1" />
            <path d="M 130 190 C 130 194, 128 198, 124 198 C 120 198, 122 193, 130 190" fill="#f59e0b" stroke="#d97706" strokeWidth="1" />
            <path d="M 130 190 C 126 190, 120 193, 122 196 C 124 198, 128 194, 130 190" fill="#f59e0b" stroke="#d97706" strokeWidth="1" />
            <circle cx="133" cy="192" r="1.5" fill="#ffffff" opacity="0.6" />
            <circle cx="126" cy="194" r="1.5" fill="#ffffff" opacity="0.6" />
          </motion.g>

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

          {/* LEFT WING WITH LAYERED FEATHERS */}
          <motion.g
            variants={leftWingVariants}
            animate={state}
            style={{ transformOrigin: '55px 115px' }}
          >
            {/* Main wing shoulder */}
            <path d="M 52 105 C 32 105, 20 135, 45 145 C 52 140, 56 120, 52 105 Z" fill="#0ea5e9" />
            {/* Outer feathers layer 1 */}
            <path d="M 38 125 C 22 125, 10 148, 30 155 C 38 152, 42 135, 38 125 Z" fill="#38bdf8" />
            {/* Outer feathers layer 2 */}
            <path d="M 28 135 C 12 135, 4 158, 22 164 C 30 160, 32 145, 28 135 Z" fill="#7dd3fc" />
            {/* Wing highlight border */}
            <path d="M 50 110 C 35 110, 24 130, 42 140" stroke="#bae6fd" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
          </motion.g>

          {/* RIGHT WING WITH LAYERED FEATHERS */}
          <motion.g
            variants={rightWingVariants}
            animate={state}
            style={{ transformOrigin: '145px 115px' }}
          >
            {/* Main wing shoulder */}
            <path d="M 148 105 C 168 105, 180 135, 155 145 C 148 140, 144 120, 148 105 Z" fill="#0ea5e9" />
            {/* Outer feathers layer 1 */}
            <path d="M 162 125 C 178 125, 190 148, 170 155 C 162 152, 158 135, 162 125 Z" fill="#38bdf8" />
            {/* Outer feathers layer 2 */}
            <path d="M 172 135 C 188 135, 196 158, 178 164 C 170 160, 168 145, 172 135 Z" fill="#7dd3fc" />
            {/* Wing highlight border */}
            <path d="M 150 110 C 165 110, 176 130, 158 140" stroke="#bae6fd" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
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
