import React from 'react';
import { motion } from 'motion/react';

interface MascotParrotProps {
  state: 'idle' | 'excited' | 'thinking' | 'victory';
  size: number;
}

export const MascotParrot: React.FC<MascotParrotProps> = ({ state, size }) => {
  // Coordinated animations for Parrot
  const bodyVariants: any = {
    idle: {
      y: [0, -4, 0],
      rotate: [0, 2, 0],
      transition: { repeat: Infinity, duration: 3.0, ease: 'easeInOut' }
    },
    excited: {
      y: [0, -25, 0],
      rotate: [0, 15, -15, 10, 0],
      scale: [1, 1.12, 0.95, 1.05, 1],
      transition: { duration: 1.0, ease: 'easeInOut' }
    },
    thinking: {
      y: [0, -2, 0],
      rotate: [-5, 5, -5],
      transition: { repeat: Infinity, duration: 2.2, ease: 'easeInOut' }
    },
    victory: {
      y: [0, -12, 0],
      rotate: [-8, 8, -8],
      transition: { repeat: Infinity, duration: 0.8, ease: 'easeInOut' }
    }
  };

  const leftWingVariants: any = {
    idle: {
      rotate: [0, -8, 0],
      transition: { repeat: Infinity, duration: 3.0, ease: 'easeInOut' }
    },
    excited: {
      rotate: [0, -85, 30, -60, 0],
      transition: { duration: 1.0 }
    },
    thinking: {
      // Scratching head crest!
      rotate: [0, -140, -100, -140, -100, -140, 0],
      y: [0, -15, -5, -15, -5, -15, 0],
      transition: { duration: 2.2, repeat: Infinity, repeatDelay: 0.8 }
    },
    victory: {
      rotate: [-15, 75, -15],
      transition: { repeat: Infinity, duration: 0.6, ease: 'easeInOut' }
    }
  };

  const rightWingVariants: any = {
    idle: {
      rotate: [0, 8, 0],
      transition: { repeat: Infinity, duration: 3.0, ease: 'easeInOut' }
    },
    excited: {
      rotate: [0, 85, -30, 60, 0],
      transition: { duration: 1.0 }
    },
    thinking: {
      rotate: [0, 15, -10, 0],
      transition: { repeat: Infinity, duration: 2.0 }
    },
    victory: {
      rotate: [15, -75, 15],
      transition: { repeat: Infinity, duration: 0.6, ease: 'easeInOut' }
    }
  };

  const tailVariants: any = {
    idle: {
      rotate: [0, -6, 6, 0],
      transition: { repeat: Infinity, duration: 2.5, ease: 'easeInOut' }
    },
    excited: {
      rotate: [0, -25, 25, 0],
      scale: [1, 1.2, 1],
      transition: { duration: 1.0 }
    },
    thinking: {
      rotate: [0, -4, 4, 0],
      transition: { repeat: Infinity, duration: 2.0 }
    },
    victory: {
      rotate: [-15, 15, -15],
      transition: { repeat: Infinity, duration: 0.7, ease: 'easeInOut' }
    }
  };

  const crestVariants: any = {
    idle: {
      rotate: [0, 5, 0],
      transition: { repeat: Infinity, duration: 4.0, ease: 'easeInOut' }
    },
    excited: {
      rotate: [0, -35, 15, 0],
      scale: [1, 1.3, 1],
      transition: { duration: 1.0 }
    },
    thinking: {
      rotate: [0, -12, 0],
      transition: { repeat: Infinity, duration: 2.5 }
    },
    victory: {
      rotate: [-10, 25, -10],
      transition: { repeat: Infinity, duration: 0.8, ease: 'easeInOut' }
    }
  };

  const eyeVariants: any = {
    idle: {
      scaleY: [1, 1, 0.05, 1, 1],
      transition: { repeat: Infinity, duration: 5.0, times: [0, 0.92, 0.94, 0.97, 1] }
    },
    excited: {
      scaleY: 1
    },
    thinking: {
      scaleY: [1, 1, 0.1, 1, 1],
      transition: { repeat: Infinity, duration: 3.5, times: [0, 0.88, 0.9, 0.93, 1] }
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
        {/* PARROT BRANCH (Cành cây đứng) */}
        <g id="parrot-branch">
          <rect x="35" y="185" width="130" height="12" rx="6" fill="#78350f" />
          <path d="M 45 190 Q 55 200 65 195" stroke="#15803d" strokeWidth="4" strokeLinecap="round" />
          <path d="M 145 190 Q 152 198 158 191" stroke="#15803d" strokeWidth="4" strokeLinecap="round" />
        </g>

        {/* PARROT STRUCTURE */}
        <motion.g
          variants={bodyVariants}
          animate={state}
          style={{ transformOrigin: '100px 140px' }}
        >
          {/* LONG POINTED PARROT TAIL (Đuôi vẹt rực rỡ dài nhọn, xếp lớp) */}
          <motion.g
            variants={tailVariants}
            animate={state}
            style={{ transformOrigin: '100px 165px' }}
          >
            {/* Blue outer tail layer */}
            <path d="M 88 155 L 75 212 L 100 225 L 100 155 Z" fill="#2563eb" />
            {/* Red central tail layer */}
            <path d="M 94 155 L 100 235 L 106 235 L 106 155 Z" fill="#ef4444" />
            {/* Yellow accent tail layer */}
            <path d="M 100 155 L 125 212 L 100 225 L 100 155 Z" fill="#f59e0b" />
          </motion.g>

          {/* DYNAMIC FEATHER CREST (Mào vẹt dài vuốt ngược - điểm phân biệt tuyệt đối với cú) */}
          <motion.g
            variants={crestVariants}
            animate={state}
            style={{ transformOrigin: '90px 48px' }}
          >
            {/* Red main crest feather */}
            <path d="M 72 48 C 50 20, 105 10, 100 42 Z" fill="#ef4444" />
            {/* Yellow middle crest feather */}
            <path d="M 85 45 C 75 25, 120 18, 110 45 Z" fill="#eab308" />
            {/* Blue small crest feather */}
            <path d="M 64 54 C 52 35, 88 30, 85 54 Z" fill="#3b82f6" />
          </motion.g>

          {/* main parrot rounded chest & torso */}
          <path
            d="M 64 95 C 64 68, 136 68, 136 95 C 136 138, 124 168, 100 168 C 76 168, 64 138, 64 95 Z"
            fill="url(#parrotGradient)"
          />

          {/* Golden Yellow Parrot Breast (Ngực vẹt màu vàng tươi đặc trưng) */}
          <path
            d="M 74 100 C 74 88, 126 88, 126 100 C 126 134, 115 158, 100 158 C 85 158, 74 134, 74 100 Z"
            fill="#eab308"
          />

          {/* DISTINCT MACAW WHITE EYE PATCH (Mảng da mặt trắng của vẹt, loại bỏ vòng kính đồng tâm của cú) */}
          <path
            d="M 68 76 C 68 64, 112 64, 112 76 C 112 86, 95 90, 82 86 C 74 84, 68 81, 68 76 Z"
            fill="#f1f5f9"
          />

          {/* LARGE CURVED HOOK BEAK (Mỏ vẹt vát cong khoằm xuống, cực to, không giống cú) */}
          {/* Upper beak: large, overlapping hook */}
          <path
            d="M 96 74 C 96 64, 130 65, 126 90 C 118 90, 110 82, 96 74 Z"
            fill="#fef08a"
            stroke="#eab308"
            strokeWidth="1.5"
          />
          {/* Lower beak: dark small base */}
          <path
            d="M 104 84 C 104 80, 118 80, 114 90 C 108 90, 104 86, 104 84 Z"
            fill="#475569"
          />

          {/* EXPRESSIVE PARROT ROUND EYE (Mắt vẹt sâu tròn sáng trong) */}
          <motion.g
            variants={eyeVariants}
            animate={state}
            style={{ transformOrigin: '84px 76px' }}
          >
            {state === 'excited' ? (
              <path d="M 76 76 Q 84 66, 92 76" stroke="#0f172a" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            ) : state === 'victory' ? (
              <g>
                <path d="M 76 76 Q 84 84, 92 76" stroke="#0f172a" strokeWidth="5.5" strokeLinecap="round" fill="none" />
                <circle cx="84" cy="76" r="9" fill="#ef4444" />
                <circle cx="84" cy="76" r="5.5" fill="#0f172a" />
                <circle cx="81" cy="73" r="2.5" fill="#ffffff" />
              </g>
            ) : (
              <g>
                {/* Yellow-orange iris */}
                <circle cx="84" cy="76" r="10.5" fill="#f97316" />
                <circle cx="84" cy="76" r="6" fill="#0f172a" />
                {/* Catchlight */}
                <circle cx="81" cy="73" r="2.8" fill="#ffffff" />
                <circle cx="86" cy="79" r="1.0" fill="#ffffff" />
              </g>
            )}
          </motion.g>

          {/* Cute blush */}
          <circle cx="74" cy="91" r="5.5" fill="#fda4af" opacity="0.8" />

          {/* LEFT MULTI-COLOR WING (Cánh vẹt xếp lớp sắc màu) */}
          <motion.g
            variants={leftWingVariants}
            animate={state}
            style={{ transformOrigin: '70px 105px' }}
          >
            {/* Red outer primary feathers */}
            <path d="M 70 100 C 42 108, 48 145, 72 152 C 78 138, 78 114, 70 100 Z" fill="#ef4444" />
            {/* Yellow middle feathers */}
            <path d="M 68 105 C 52 110, 56 136, 72 140 Z" fill="#eab308" />
            {/* Blue inner feathers */}
            <path d="M 66 112 C 58 115, 60 128, 70 130 Z" fill="#3b82f6" />
          </motion.g>

          {/* RIGHT MULTI-COLOR WING */}
          <motion.g
            variants={rightWingVariants}
            animate={state}
            style={{ transformOrigin: '130px 105px' }}
          >
            {/* Red outer primary feathers */}
            <path d="M 130 100 C 158 108, 152 145, 128 152 C 122 138, 122 114, 130 100 Z" fill="#ef4444" />
            {/* Yellow middle feathers */}
            <path d="M 132 105 C 148 110, 144 136, 128 140 Z" fill="#eab308" />
            {/* Blue inner feathers */}
            <path d="M 134 112 C 142 115, 140 128, 130 130 Z" fill="#3b82f6" />
          </motion.g>

          {/* Cute feet grasping branch */}
          <g id="parrot-feet">
            <ellipse cx="88" cy="173" rx="5" ry="3.5" fill="#f59e0b" />
            <ellipse cx="112" cy="173" rx="5" ry="3.5" fill="#f59e0b" />
          </g>

          {/* Victory Cap */}
          {state === 'victory' && (
            <g id="parrot-victory-cap">
              <polygon points="100,28 135,35 100,42 65,35" fill="#1e293b" />
              <path d="M 82 37 L 82 43 C 82 47, 118 47, 118 43 L 118 37" fill="#0f172a" />
              <path d="M 100 35 L 124 38 L 126 50" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              <polygon points="124,49 128,49 126,55" fill="#d97706" />
            </g>
          )}
        </motion.g>

        {/* PARROT GRADIENT */}
        <defs>
          <linearGradient id="parrotGradient" x1="100" y1="65" x2="100" y2="168" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#dc2626" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};
