import React, { useEffect, useMemo } from 'react';
import { motion, useAnimation } from 'motion/react';

export type MascotSpecies = 'owl' | 'dolphin' | 'parrot';
export type MascotState = 'idle' | 'excited' | 'thinking' | 'victory';

interface MascotOwlProps {
  species?: MascotSpecies;
  state?: MascotState;
  className?: string;
  size?: number;
}

export const MascotOwl: React.FC<MascotOwlProps> = ({
  species = 'owl',
  state = 'idle',
  className = '',
  size = 120,
}) => {
  const headControls = useAnimation();
  const leftWingControls = useAnimation();
  const rightWingControls = useAnimation();
  const bodyControls = useAnimation();
  const eyesControls = useAnimation();
  const tailControls = useAnimation();
  const splashControls = useAnimation();
  const crestControls = useAnimation();

  // Coordinated fluid animation state controller
  useEffect(() => {
    const triggerAnimations = async () => {
      // Clean up past animation states
      bodyControls.stop();
      headControls.stop();
      leftWingControls.stop();
      rightWingControls.stop();
      eyesControls.stop();
      tailControls.stop();
      splashControls.stop();
      crestControls.stop();

      if (state === 'excited') {
        if (species === 'dolphin') {
          // Dolphin does a joyful backflip with water splashes!
          bodyControls.start({
            y: [0, -45, 0],
            rotate: [0, 360],
            scaleY: [1, 0.85, 1.1, 1],
            transition: { duration: 1.0, times: [0, 0.25, 0.75, 1], ease: 'easeInOut' }
          });
          leftWingControls.start({
            rotate: [0, -45, 30, 0],
            transition: { duration: 1.0 }
          });
          rightWingControls.start({
            rotate: [0, 45, -30, 0],
            transition: { duration: 1.0 }
          });
          tailControls.start({
            rotate: [0, -30, 30, -15, 0],
            transition: { duration: 1.0 }
          });
          splashControls.start({
            scale: [0.5, 1.5, 0.2],
            opacity: [0, 1, 0],
            transition: { duration: 0.8, delay: 0.4 }
          });
        } else if (species === 'parrot') {
          // Parrot hops excitedly, flaps wings wildly, perks its crest up!
          bodyControls.start({
            y: [0, -25, 0],
            scaleY: [1, 0.85, 1.15, 1],
            transition: { duration: 0.5, times: [0, 0.2, 0.5, 1] }
          });
          crestControls.start({
            scale: [1, 1.4, 1],
            rotate: [0, -10, 10, 0],
            transition: { duration: 0.5 }
          });
          leftWingControls.start({
            rotate: [0, -75, 20, -75, 20, 0],
            transition: { duration: 0.5 }
          });
          rightWingControls.start({
            rotate: [0, 75, -20, 75, -20, 0],
            transition: { duration: 0.5 }
          });
          eyesControls.start({
            scale: [1, 1.3, 1],
            transition: { duration: 0.3 }
          });
        } else {
          // Owl joyous high bounce with wings flapping
          bodyControls.start({
            y: [0, -24, 0],
            scaleY: [1, 0.88, 1.12, 1],
            transition: { duration: 0.6, times: [0, 0.2, 0.5, 1], ease: 'easeInOut' }
          });
          headControls.start({
            y: [0, -10, 0],
            rotate: [0, -7, 7, 0],
            transition: { duration: 0.6 }
          });
          leftWingControls.start({
            rotate: [0, -65, -15, -65, 0],
            y: [0, -8, 0],
            transition: { duration: 0.6 }
          });
          rightWingControls.start({
            rotate: [0, 65, 15, 65, 0],
            y: [0, -8, 0],
            transition: { duration: 0.6 }
          });
          eyesControls.start({
            scaleY: [1, 0.1, 1],
            transition: { duration: 0.3 }
          });
        }
      } else if (state === 'thinking') {
        if (species === 'dolphin') {
          // Dolphin tilts body, rubs/scratches snout with left pectoral flipper, blinks in confusion
          bodyControls.start({
            y: [0, -2, 0],
            rotate: [-10, -5, -10],
            transition: { repeat: Infinity, duration: 3.0, ease: 'easeInOut' }
          });
          leftWingControls.start({
            rotate: [0, -110, -80, -110, -80, -110, 0],
            transition: { duration: 2.0, repeat: Infinity, repeatDelay: 1.0 }
          });
          rightWingControls.start({
            rotate: [0, 15, -15, 0],
            transition: { repeat: Infinity, duration: 2.5 }
          });
        } else if (species === 'parrot') {
          // Parrot tilts its head left/right, uses left wing to scratch head/crest, crest quivers!
          headControls.start({
            rotate: [12, -8, 12],
            transition: { repeat: Infinity, duration: 3.2, ease: 'easeInOut' }
          });
          crestControls.start({
            rotate: [-15, 15, -15],
            transition: { repeat: Infinity, duration: 1.6 }
          });
          leftWingControls.start({
            rotate: [0, -135, -110, -135, -110, -135, 0],
            y: [0, -12, -8, -12, -8, -12, 0],
            transition: { duration: 2.0, repeat: Infinity, repeatDelay: 1.2 }
          });
          rightWingControls.start({
            rotate: [0, 8, 0],
            transition: { repeat: Infinity, duration: 3.0 }
          });
        } else {
          // Owl tilts head sideways, rotates left wing all the way up to scratch head dynamically!
          headControls.start({
            rotate: [-15, 10, -15],
            transition: { repeat: Infinity, duration: 3.0, ease: 'easeInOut' }
          });
          leftWingControls.start({
            // Scratch action: Wing flips up to side of face (-145deg) and vibrates
            rotate: [0, -145, -120, -145, -120, -145, 0],
            y: [0, -10, -5, -10, -5, -10, 0],
            transition: { duration: 1.8, repeat: Infinity, repeatDelay: 1.0 }
          });
          rightWingControls.start({
            rotate: [0, 12, 0],
            transition: { repeat: Infinity, duration: 3.0 }
          });
        }
      } else if (state === 'victory') {
        // Continuous celebratory dancing
        if (species === 'dolphin') {
          bodyControls.start({
            y: [0, -15, 0],
            rotate: [-5, 15, -5],
            transition: { repeat: Infinity, duration: 1.5, ease: 'easeInOut' }
          });
          leftWingControls.start({
            rotate: [-20, 45, -20],
            transition: { repeat: Infinity, duration: 0.8, ease: 'easeInOut' }
          });
          rightWingControls.start({
            rotate: [20, -45, 20],
            transition: { repeat: Infinity, duration: 0.8, ease: 'easeInOut' }
          });
          tailControls.start({
            rotate: [-25, 25, -25],
            transition: { repeat: Infinity, duration: 0.8, ease: 'easeInOut' }
          });
        } else if (species === 'parrot') {
          bodyControls.start({
            y: [0, -12, 0],
            transition: { repeat: Infinity, duration: 1.4, ease: 'easeInOut' }
          });
          headControls.start({
            rotate: [-8, 8, -8],
            transition: { repeat: Infinity, duration: 1.8, ease: 'easeInOut' }
          });
          leftWingControls.start({
            rotate: [-30, 45, -30],
            transition: { repeat: Infinity, duration: 0.9 }
          });
          rightWingControls.start({
            rotate: [30, -45, 30],
            transition: { repeat: Infinity, duration: 0.9 }
          });
        } else {
          // Owl celebratory dance
          bodyControls.start({
            y: [0, -10, 0],
            transition: { repeat: Infinity, duration: 1.6, ease: 'easeInOut' }
          });
          headControls.start({
            rotate: [-10, 10, -10],
            transition: { repeat: Infinity, duration: 2.0, ease: 'easeInOut' }
          });
          leftWingControls.start({
            rotate: [-20, 50, -20],
            transition: { repeat: Infinity, duration: 1.0, ease: 'easeInOut' }
          });
          rightWingControls.start({
            rotate: [20, -50, 20],
            transition: { repeat: Infinity, duration: 1.0, ease: 'easeInOut' }
          });
        }
      } else {
        // IDLE STATE - Gentle breathing cycles
        if (species === 'dolphin') {
          bodyControls.start({
            y: [0, -5, 0],
            rotate: [-2, 2, -2],
            transition: { repeat: Infinity, duration: 3.5, ease: 'easeInOut' }
          });
          leftWingControls.start({
            rotate: [0, -12, 0],
            transition: { repeat: Infinity, duration: 3.5, ease: 'easeInOut' }
          });
          rightWingControls.start({
            rotate: [0, 12, 0],
            transition: { repeat: Infinity, duration: 3.5, ease: 'easeInOut' }
          });
          tailControls.start({
            rotate: [0, -10, 10, 0],
            transition: { repeat: Infinity, duration: 4.0, ease: 'easeInOut' }
          });
        } else if (species === 'parrot') {
          bodyControls.start({
            y: [0, -4, 0],
            scaleY: [1, 0.97, 1],
            transition: { repeat: Infinity, duration: 2.8, ease: 'easeInOut' }
          });
          headControls.start({
            y: [0, -2, 0],
            rotate: [-1, 1, -1],
            transition: { repeat: Infinity, duration: 2.8, ease: 'easeInOut' }
          });
          leftWingControls.start({
            rotate: [0, -8, 0],
            transition: { repeat: Infinity, duration: 2.8, ease: 'easeInOut' }
          });
          rightWingControls.start({
            rotate: [0, 8, 0],
            transition: { repeat: Infinity, duration: 2.8, ease: 'easeInOut' }
          });
          crestControls.start({
            scaleY: [1, 1.05, 1],
            transition: { repeat: Infinity, duration: 5.6, ease: 'easeInOut' }
          });
        } else {
          // Owl Idle breathing
          bodyControls.start({
            y: [0, -4, 0],
            scaleY: [1, 0.98, 1],
            transition: { repeat: Infinity, duration: 3.0, ease: 'easeInOut' }
          });
          headControls.start({
            y: [0, -2, 0],
            transition: { repeat: Infinity, duration: 3.0, ease: 'easeInOut' }
          });
          leftWingControls.start({
            rotate: [0, -10, 0],
            transition: { repeat: Infinity, duration: 3.0, ease: 'easeInOut' }
          });
          rightWingControls.start({
            rotate: [0, 10, 0],
            transition: { repeat: Infinity, duration: 3.0, ease: 'easeInOut' }
          });
        }
      }
    };

    triggerAnimations();
  }, [state, species, bodyControls, headControls, leftWingControls, rightWingControls, eyesControls, tailControls, splashControls, crestControls]);

  // Periodic natural eye blinks for idle and thinking states
  useEffect(() => {
    if (state === 'idle' || state === 'thinking') {
      const interval = setInterval(() => {
        eyesControls.start({
          scaleY: [1, 0.08, 1],
          transition: { duration: 0.22, ease: 'easeInOut' }
        });
      }, 4500);
      return () => clearInterval(interval);
    }
  }, [state, eyesControls]);

  return (
    <div className={`relative flex items-center justify-center select-none ${className}`} style={{ width: size, height: size }}>
      <svg
        viewBox="0 0 200 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-md"
      >
        {/* SHADOW BASE (RESPONSIVE TO BOUNCES) */}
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
          transition={{ duration: species === 'dolphin' ? 1.0 : 0.6 }}
        />

        {/* =========================================================================
            1. OWL MASCOT (CÚ)
           ========================================================================= */}
        {species === 'owl' && (
          <g id="owl-mascot">
            {/* CUTE FEET */}
            <g id="feet">
              <path d="M 74 180 C 69 180, 59 190, 67 196 C 74 200, 84 190, 81 182 Z" fill="#f59e0b" />
              <circle cx="67" cy="192" r="3.5" fill="#d97706" />
              <circle cx="74" cy="194" r="3.5" fill="#d97706" />

              <path d="M 126 180 C 131 180, 141 190, 133 196 C 126 200, 116 190, 119 182 Z" fill="#f59e0b" />
              <circle cx="133" cy="192" r="3.5" fill="#d97706" />
              <circle cx="126" cy="194" r="3.5" fill="#d97706" />
            </g>

            {/* MAIN BODY GROUP */}
            <motion.g animate={bodyControls}>
              {/* Body shape */}
              <path
                d="M 50 110 C 50 70, 150 70, 150 110 C 150 155, 140 185, 100 185 C 60 185, 50 155, 50 110 Z"
                fill="url(#owlGradient)"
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
              <motion.g animate={leftWingControls} style={{ transformOrigin: '55px 115px' }}>
                <path d="M 52 105 C 32 105, 16 142, 45 154 C 53 145, 58 120, 52 105 Z" fill="#0284c7" />
              </motion.g>

              {/* RIGHT WING (Pivot point at 145px 115px) */}
              <motion.g animate={rightWingControls} style={{ transformOrigin: '145px 115px' }}>
                <path d="M 148 105 C 168 105, 184 142, 155 154 C 147 145, 142 120, 148 105 Z" fill="#0284c7" />
              </motion.g>

              {/* OWL HEAD (Pivot point at 100px 95px) */}
              <motion.g animate={headControls} style={{ transformOrigin: '100px 95px' }}>
                {/* Outer Head Base */}
                <path
                  d="M 45 75 C 40 45, 70 38, 100 52 C 130 38, 160 45, 155 75 C 158 115, 42 115, 45 75 Z"
                  fill="url(#owlGradient)"
                />

                {/* Glasses White Patch */}
                <path
                  d="M 52 82 C 60 62, 95 62, 100 78 C 105 62, 140 62, 148 82 C 152 102, 122 115, 100 108 C 78 115, 48 102, 52 82 Z"
                  fill="#ffffff"
                />

                {/* EYES */}
                <motion.g animate={eyesControls} style={{ transformOrigin: '100px 82px' }}>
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
          </g>
        )}

        {/* =========================================================================
            2. DOLPHIN MASCOT (CÁ HEO)
           ========================================================================= */}
        {species === 'dolphin' && (
          <g id="dolphin-mascot">
            {/* Splash Droplets */}
            <g id="water-splashes">
              <motion.circle cx="50" cy="180" r="4" fill="#60a5fa" initial={{ scale: 0, opacity: 0 }} animate={splashControls} />
              <motion.circle cx="70" cy="185" r="5" fill="#93c5fd" initial={{ scale: 0, opacity: 0 }} animate={splashControls} />
              <motion.circle cx="130" cy="185" r="5" fill="#93c5fd" initial={{ scale: 0, opacity: 0 }} animate={splashControls} />
              <motion.circle cx="150" cy="180" r="4" fill="#60a5fa" initial={{ scale: 0, opacity: 0 }} animate={splashControls} />
              {/* Dynamic Splash arcs */}
              <path d="M 40 190 Q 70 175 100 190 Q 130 175 160 190" stroke="#93c5fd" strokeWidth="4" strokeLinecap="round" opacity="0.6" fill="none" />
            </g>

            {/* MAIN DOLPHIN GROUP */}
            <motion.g animate={bodyControls} style={{ transformOrigin: '100px 110px' }}>
              {/* Dolphin Curvy Backtail */}
              <motion.path
                d="M 100 130 C 100 130, 85 160, 100 190 C 105 190, 115 170, 115 145 Z"
                fill="url(#dolphinGradient)"
                animate={tailControls}
                style={{ transformOrigin: '100px 130px' }}
              />

              {/* Tail fluke (vây đuôi) */}
              <motion.path
                d="M 100 190 Q 80 205 70 198 Q 90 190 100 190 Q 110 190 130 198 Q 120 205 100 190"
                fill="#0284c7"
                animate={tailControls}
                style={{ transformOrigin: '100px 190px' }}
              />

              {/* Dorsal Fin (Vây lưng) */}
              <path d="M 130 90 Q 155 75 142 105 Z" fill="#0284c7" />

              {/* Dolphin Rounded Body */}
              <path
                d="M 52 110 C 48 80, 142 74, 138 115 C 134 150, 100 162, 74 150 C 58 142, 54 125, 52 110 Z"
                fill="url(#dolphinGradient)"
              />

              {/* White Underbelly */}
              <path
                d="M 58 120 C 58 108, 120 105, 122 128 C 112 152, 94 154, 74 146 C 64 141, 60 132, 58 120 Z"
                fill="#f8fafc"
              />

              {/* CUTE SNOUT / MOUTH */}
              <path d="M 46 116 Q 30 120 44 128 Q 54 128 54 118 Z" fill="url(#dolphinGradient)" />
              {/* Warm Smile Line */}
              <path d="M 33 121 Q 42 125 48 121" stroke="#0369a1" strokeWidth="2.5" strokeLinecap="round" fill="none" />

              {/* LEFT FLIPPER (Pivot 65px 130px) */}
              <motion.g animate={leftWingControls} style={{ transformOrigin: '65px 130px' }}>
                <path d="M 64 128 C 45 130, 32 155, 58 152 C 68 144, 68 135, 64 128 Z" fill="#0284c7" />
              </motion.g>

              {/* RIGHT FLIPPER (Pivot 115px 130px) */}
              <motion.g animate={rightWingControls} style={{ transformOrigin: '115px 130px' }}>
                <path d="M 116 128 C 135 130, 148 155, 122 152 C 112 144, 112 135, 116 128 Z" fill="#0284c7" />
              </motion.g>

              {/* GLASSY EYES */}
              <motion.g animate={eyesControls} style={{ transformOrigin: '82px 100px' }}>
                {state === 'excited' ? (
                  <g>
                    {/* Rainbow Curved Joyful Eyes */}
                    <path d="M 72 100 Q 82 90 92 100" stroke="#0f172a" strokeWidth="5.5" strokeLinecap="round" fill="none" />
                  </g>
                ) : state === 'victory' ? (
                  <g>
                    {/* Wink left, big happy right */}
                    <path d="M 72 100 Q 82 108 92 100" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" fill="none" />
                    <circle cx="82" cy="100" r="11" fill="#38bdf8" />
                    <circle cx="82" cy="100" r="7" fill="#0f172a" />
                    <circle cx="79" cy="97" r="3" fill="#ffffff" />
                  </g>
                ) : (
                  <g>
                    <circle cx="82" cy="100" r="13" fill="#38bdf8" />
                    <circle cx="82" cy="100" r="8.5" fill="#0f172a" />
                    <circle cx="79" cy="96" r="3.5" fill="#ffffff" />
                    <circle cx="85" cy="103" r="1.5" fill="#ffffff" />
                  </g>
                )}
              </motion.g>

              {/* Rosy blush */}
              <circle cx="94" cy="112" r="5" fill="#fda4af" opacity="0.8" />
              <circle cx="62" cy="114" r="4.5" fill="#fda4af" opacity="0.8" />

              {/* Victory Cap */}
              {state === 'victory' && (
                <g id="dolphin-cap">
                  <polygon points="105,42 145,50 105,58 65,50" fill="#1e293b" />
                  <path d="M 87 52 L 87 59 C 87 63, 123 63, 123 59 L 123 52" fill="#0f172a" />
                  <path d="M 105 50 L 132 53 L 135 65" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" fill="none" />
                  <polygon points="133,64 137,64 135,70" fill="#d97706" />
                </g>
              )}
            </motion.g>
          </g>
        )}

        {/* =========================================================================
            3. PARROT MASCOT (VẸT)
           ========================================================================= */}
        {species === 'parrot' && (
          <g id="parrot-mascot">
            {/* Cute Yellow claws */}
            <g id="parrot-feet">
              <path d="M 76 182 Q 68 190 73 196 Q 81 193 82 184 Z" fill="#fbbf24" />
              <path d="M 124 182 Q 132 190 127 196 Q 119 193 118 184 Z" fill="#fbbf24" />
            </g>

            {/* MAIN PARROT GROUP */}
            <motion.g animate={bodyControls}>
              {/* Dynamic Tail feathers */}
              <path d="M 92 170 Q 100 215 95 218 Q 100 215 108 215 Q 100 215 108 170 Z" fill="#0284c7" />
              <path d="M 86 170 Q 80 205 84 210 Q 94 180 94 170 Z" fill="#e11d48" />

              {/* Main tropical body */}
              <path
                d="M 52 110 C 52 70, 148 70, 148 110 C 148 152, 138 182, 100 182 C 62 182, 52 152, 52 110 Z"
                fill="url(#parrotBodyGradient)"
              />

              {/* Yellow belly overlay */}
              <path
                d="M 68 120 C 68 102, 132 102, 132 120 C 132 155, 100 168, 100 168 C 100 168, 68 155, 68 120 Z"
                fill="#fef08a"
              />

              {/* LEFT WING (Primary yellow/blue feather layers - pivot 55px 115px) */}
              <motion.g animate={leftWingControls} style={{ transformOrigin: '55px 115px' }}>
                {/* Red shoulder */}
                <path d="M 54 105 C 34 105, 20 138, 48 150 C 56 142, 58 120, 54 105 Z" fill="#e11d48" />
                {/* Blue-teal tip */}
                <path d="M 45 125 C 28 128, 18 152, 42 155 C 48 145, 48 135, 45 125 Z" fill="#06b6d4" />
              </motion.g>

              {/* RIGHT WING (pivot 145px 115px) */}
              <motion.g animate={rightWingControls} style={{ transformOrigin: '145px 115px' }}>
                <path d="M 146 105 C 166 105, 180 138, 152 150 C 144 142, 142 120, 146 105 Z" fill="#e11d48" />
                <path d="M 155 125 C 172 128, 182 152, 158 155 C 152 145, 152 135, 155 125 Z" fill="#06b6d4" />
              </motion.g>

              {/* PARROT HEAD GROUP (pivot 100px 92px) */}
              <motion.g animate={headControls} style={{ transformOrigin: '100px 92px' }}>
                {/* Red Head shape */}
                <path
                  d="M 48 76 C 44 48, 72 38, 100 50 C 128 38, 156 48, 152 76 C 155 110, 45 110, 48 76 Z"
                  fill="url(#parrotBodyGradient)"
                />

                {/* Crest feathers on top (Mào vẹt) */}
                <motion.g animate={crestControls} style={{ transformOrigin: '100px 42px' }}>
                  <path d="M 100 46 Q 105 20 115 24 Q 108 35 100 46" fill="#e11d48" />
                  <path d="M 90 48 Q 85 24 93 22 Q 95 35 90 48" fill="#facc15" />
                  <path d="M 110 48 Q 122 28 126 34 Q 118 42 110 48" fill="#06b6d4" />
                </motion.g>

                {/* White face mask patch */}
                <path
                  d="M 55 80 C 62 64, 94 65, 100 78 C 106 65, 138 64, 145 80 C 148 95, 124 105, 100 102 C 76 105, 52 95, 55 80 Z"
                  fill="#f8fafc"
                />

                {/* EXOTIC EYES */}
                <motion.g animate={eyesControls} style={{ transformOrigin: '100px 78px' }}>
                  {state === 'excited' ? (
                    <g>
                      <path d="M 64 78 Q 74 68 84 78" stroke="#1e293b" strokeWidth="5" strokeLinecap="round" fill="none" />
                      <path d="M 116 78 Q 126 68 136 78" stroke="#1e293b" strokeWidth="5" strokeLinecap="round" fill="none" />
                    </g>
                  ) : state === 'victory' ? (
                    <g>
                      <path d="M 64 78 Q 74 86 84 78" stroke="#1e293b" strokeWidth="5" strokeLinecap="round" fill="none" />
                      {/* Big emerald green eye */}
                      <circle cx="126" cy="78" r="13" fill="#10b981" />
                      <circle cx="126" cy="78" r="9" fill="#0f172a" />
                      <circle cx="123" cy="74" r="3" fill="#ffffff" />
                    </g>
                  ) : (
                    <g>
                      {/* Left */}
                      <circle cx="74" cy="78" r="13" fill="#10b981" />
                      <circle cx="74" cy="78" r="9" fill="#0f172a" />
                      <circle cx="71" cy="74" r="3" fill="#ffffff" />
                      <circle cx="77" cy="81" r="1" fill="#ffffff" />

                      {/* Right */}
                      <circle cx="126" cy="78" r="13" fill="#10b981" />
                      <circle cx="126" cy="78" r="9" fill="#0f172a" />
                      <circle cx="123" cy="74" r="3" fill="#ffffff" />
                      <circle cx="129" cy="81" r="1" fill="#ffffff" />
                    </g>
                  )}
                </motion.g>

                {/* Blush cheeks */}
                <circle cx="56" cy="90" r="4" fill="#fda4af" />
                <circle cx="144" cy="90" r="4" fill="#fda4af" />

                {/* BEAUTIFUL IVORY/BLACK CURVED PARROT BEAK */}
                <path d="M 92 82 C 92 82, 100 82, 108 82 C 108 94, 104 108, 100 112 C 96 108, 92 94, 92 82 Z" fill="#fef08a" stroke="#ca8a04" strokeWidth="1" />
                <path d="M 94 82 Q 100 106 100 112" stroke="#ea580c" strokeWidth="1.5" strokeLinecap="round" fill="none" />

                {/* Grad cap */}
                {state === 'victory' && (
                  <g id="parrot-cap">
                    <polygon points="100,10 148,20 100,30 52,20" fill="#1e293b" />
                    <path d="M 78 22 L 78 30 C 78 34, 122 34, 122 30 L 122 22" fill="#0f172a" />
                    <path d="M 100 20 L 132 23 L 135 36" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" fill="none" />
                    <polygon points="133,35 137,35 135,41" fill="#d97706" />
                  </g>
                )}
              </motion.g>
            </motion.g>
          </g>
        )}

        {/* DEFINITIONS OF GRADIENTS */}
        <defs>
          <linearGradient id="owlGradient" x1="100" y1="40" x2="100" y2="185" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#0369a1" />
          </linearGradient>

          <linearGradient id="dolphinGradient" x1="100" y1="75" x2="100" y2="190" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>

          <linearGradient id="parrotBodyGradient" x1="100" y1="40" x2="100" y2="182" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#b91c1c" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};
