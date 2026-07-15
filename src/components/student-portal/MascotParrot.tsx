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

  const leftLegVariants: any = {
    idle: {
      y: [0, 1, 0],
      rotate: [0, -3, 0],
      transition: { repeat: Infinity, duration: 3.0, ease: 'easeInOut' }
    },
    excited: {
      y: [0, -15, 2, 0],
      rotate: [0, -25, 5, 0],
      transition: { duration: 1.0, times: [0, 0.3, 0.7, 1] }
    },
    thinking: {
      y: [0, -1, 0],
      rotate: [0, -4, 0],
      transition: { repeat: Infinity, duration: 2.2, ease: 'easeInOut' }
    },
    victory: {
      y: [0, -8, 0],
      rotate: [0, -12, 0],
      transition: { repeat: Infinity, duration: 0.8, ease: 'easeInOut' }
    }
  };

  const rightLegVariants: any = {
    idle: {
      y: [0, 1, 0],
      rotate: [0, 3, 0],
      transition: { repeat: Infinity, duration: 3.0, ease: 'easeInOut', delay: 0.3 }
    },
    excited: {
      y: [0, -15, 2, 0],
      rotate: [0, 25, -5, 0],
      transition: { duration: 1.0, times: [0, 0.3, 0.7, 1], delay: 0.15 }
    },
    thinking: {
      y: [0, 0, 0],
      transition: { duration: 2.2 }
    },
    victory: {
      y: [0, -8, 0],
      rotate: [0, 12, 0],
      transition: { repeat: Infinity, duration: 0.8, ease: 'easeInOut', delay: 0.1 }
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
            <path d="M 100 155 L 125 212 L 100 225 L 100 155 Z" fill="#eab308" />
          </motion.g>

          {/* DYNAMIC FEATHER CREST (Mào vẹt dài dựng đứng dính CHẶT vào đỉnh đầu!) */}
          <motion.g
            variants={crestVariants}
            animate={state}
            style={{ transformOrigin: '100px 72px' }}
          >
            {/* Red main crest feather - Lowered down to y=65 to attach perfectly to head */}
            <path d="M 85 70 C 65 35, 115 25, 105 65 Z" fill="#ef4444" />
            {/* Yellow middle crest feather */}
            <path d="M 96 68 C 88 43, 128 35, 115 68 Z" fill="#eab308" />
            {/* Blue small crest feather */}
            <path d="M 76 75 C 66 52, 98 48, 92 75 Z" fill="#3b82f6" />
          </motion.g>

          {/* main parrot rounded chest & torso */}
          <path
            d="M 64 95 C 64 68, 136 68, 136 95 C 136 138, 124 168, 100 168 C 76 168, 64 138, 64 95 Z"
            fill="url(#parrotGradient)"
          />

          {/* Golden Yellow Parrot Breast (Ngực vẹt màu vàng tươi đặc trưng) */}
          <path
            d="M 74 102 C 74 90, 126 90, 126 102 C 126 134, 115 158, 100 158 C 85 158, 74 134, 74 102 Z"
            fill="#eab308"
          />

          {/* ELEGANT WHITE CHEEK PATCH (Vùng da má trắng quanh mắt của vẹt - KHÔNG dùng mặt nạ kính kiểu cú) */}
          <path
            d="M 68 76 C 68 66, 92 66, 92 76 C 92 84, 82 86, 68 76 Z"
            fill="#f8fafc"
          />

          {/* LARGE CURVED HOOK BEAK (Mỏ khoằm to bản cực kỳ đặc trưng của loài vẹt) */}
          {/* Upper large beak: yellow ivory */}
          <path
            d="M 90 73 C 94 65, 128 66, 126 94 C 114 96, 102 84, 90 73 Z"
            fill="#fef08a"
            stroke="#eab308"
            strokeWidth="1.5"
          />
          {/* Lower beak: dark slate */}
          <path
            d="M 98 84 C 98 80, 114 80, 112 92 C 106 92, 102 88, 98 84 Z"
            fill="#334155"
          />

          {/* EXPRESSIVE PARROT ROUND EYE (Mắt vẹt tròn sáng lấp lánh tinh nghịch) */}
          <motion.g
            variants={eyeVariants}
            animate={state}
            style={{ transformOrigin: '80px 75px' }}
          >
            {state === 'excited' ? (
              <path d="M 74 75 Q 80 67, 86 75" stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            ) : state === 'victory' ? (
              <g>
                <path d="M 74 75 Q 80 81, 86 75" stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" fill="none" />
                <circle cx="80" cy="75" r="7.5" fill="#ef4444" />
                <circle cx="80" cy="75" r="4.5" fill="#0f172a" />
                <circle cx="78" cy="73" r="2" fill="#ffffff" />
              </g>
            ) : (
              <g>
                {/* Yellow-orange iris */}
                <circle cx="80" cy="75" r="8.5" fill="#f97316" />
                <circle cx="80" cy="75" r="5" fill="#0f172a" />
                {/* Catchlights */}
                <circle cx="78" cy="72" r="2.2" fill="#ffffff" />
                <circle cx="82" cy="77" r="0.8" fill="#ffffff" />
              </g>
            )}
          </motion.g>

          {/* Cute pink cheek blush */}
          <circle cx="70" cy="90" r="5" fill="#fda4af" opacity="0.85" />

          {/* LEFT MULTI-COLOR WING (Cánh vẹt sắc màu rực rỡ) */}
          <motion.g
            variants={leftWingVariants}
            animate={state}
            style={{ transformOrigin: '70px 105px' }}
          >
            {/* Red outer wing with gloss highlight */}
            <path d="M 70 100 C 42 108, 48 145, 72 152 C 78 138, 78 114, 70 100 Z" fill="#ef4444" />
            <path d="M 66 104 C 48 111, 52 135, 68 140" stroke="#fca5a5" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" fill="none" />
            {/* Yellow middle */}
            <path d="M 68 105 C 52 110, 56 136, 72 140 Z" fill="#eab308" />
            <path d="M 64 109 Q 55 113 67 128" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" opacity="0.5" fill="none" />
            {/* Blue tip */}
            <path d="M 66 112 C 58 115, 60 128, 70 130 Z" fill="#3b82f6" />
          </motion.g>

          {/* RIGHT MULTI-COLOR WING */}
          <motion.g
            variants={rightWingVariants}
            animate={state}
            style={{ transformOrigin: '130px 105px' }}
          >
            {/* Red outer wing with gloss highlight */}
            <path d="M 130 100 C 158 108, 152 145, 128 152 C 122 138, 122 114, 130 100 Z" fill="#ef4444" />
            <path d="M 134 104 C 152 111, 148 135, 132 140" stroke="#fca5a5" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" fill="none" />
            {/* Yellow middle */}
            <path d="M 132 105 C 148 110, 144 136, 128 140 Z" fill="#eab308" />
            <path d="M 136 109 Q 145 113 133 128" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" opacity="0.5" fill="none" />
            {/* Blue tip */}
            <path d="M 134 112 C 142 115, 140 128, 130 130 Z" fill="#3b82f6" />
          </motion.g>

          {/* Cute jointed feet grasping branch */}
          {/* LEFT LEG & GRASPING CLAW */}
          <motion.g
            variants={leftLegVariants}
            animate={state}
            style={{ transformOrigin: '88px 165px' }}
          >
            {/* leg bone */}
            <line x1="88" y1="162" x2="88" y2="171" stroke="#f59e0b" strokeWidth="5.5" strokeLinecap="round" />
            {/* 3 grasping toes wrapping around the branch */}
            <path d="M 83 171 Q 83 182 87 182" stroke="#d97706" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M 88 171 Q 88 184 91 184" stroke="#d97706" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M 93 171 Q 93 182 89 182" stroke="#d97706" strokeWidth="3" strokeLinecap="round" fill="none" />
          </motion.g>

          {/* RIGHT LEG & GRASPING CLAW */}
          <motion.g
            variants={rightLegVariants}
            animate={state}
            style={{ transformOrigin: '112px 165px' }}
          >
            {/* leg bone */}
            <line x1="112" y1="162" x2="112" y2="171" stroke="#f59e0b" strokeWidth="5.5" strokeLinecap="round" />
            {/* 3 grasping toes wrapping around the branch */}
            <path d="M 107 171 Q 107 182 111 182" stroke="#d97706" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M 112 171 Q 112 184 115 184" stroke="#d97706" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M 117 171 Q 117 182 113 182" stroke="#d97706" strokeWidth="3" strokeLinecap="round" fill="none" />
          </motion.g>

          {/* Victory Graduation Cap */}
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

