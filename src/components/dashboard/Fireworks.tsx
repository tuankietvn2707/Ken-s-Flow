import React, { useEffect, useRef } from 'react';

type BurstType = 'peony' | 'willow' | 'ring' | 'crossette' | 'star' | 'strobe' | 'palm';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  history: { x: number; y: number }[];
  alpha: number;
  decay: number;
  color: { h: number; s: number; l: number };
  size: number;
  friction: number;
  gravity: number;
  flicker: boolean;
  flickerRate: number;
  canSplit?: boolean;
  hasSplit?: boolean;
}

interface Shell {
  x: number;
  y: number;
  targetY: number;
  vx: number;
  vy: number;
  hue: number;
  burstType: BurstType;
  sparks: Spark[];
}

export default function Fireworks({ zIndex = -15 }: { zIndex?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let shells: Shell[] = [];
    let particles: Particle[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', resize);
    resize();

    const BURST_TYPES: BurstType[] = ['peony', 'willow', 'ring', 'crossette', 'star', 'strobe', 'palm'];

    const getRandomColor = (baseHue?: number) => {
      const h = baseHue !== undefined ? (baseHue + Math.random() * 30 - 15 + 360) % 360 : Math.floor(Math.random() * 360);
      return { h, s: 90 + Math.random() * 10, l: 60 + Math.random() * 25 };
    };

    const explode = (x: number, y: number, burstType: BurstType, baseHue: number) => {
      const mainColor = getRandomColor(baseHue);

      switch (burstType) {
        case 'peony': {
          const count = 100 + Math.floor(Math.random() * 40);
          for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 6 + 1.5;
            particles.push({
              x,
              y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              history: [],
              alpha: 1,
              decay: 0.008 + Math.random() * 0.008,
              color: getRandomColor(baseHue),
              size: Math.random() * 2.2 + 1.2,
              friction: 0.96,
              gravity: 0.06,
              flicker: Math.random() > 0.4,
              flickerRate: Math.random() * 0.3 + 0.1,
            });
          }
          break;
        }

        case 'willow': {
          // Golden / Silver weeping willow effect with long lingering trails
          const count = 120;
          const goldHue = Math.random() > 0.5 ? 42 : 30; // Warm gold / champagne
          for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 5 + 0.5;
            particles.push({
              x,
              y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              history: [],
              alpha: 1,
              decay: 0.003 + Math.random() * 0.004, // Very slow decay
              color: { h: goldHue + Math.random() * 15, s: 95, l: 65 + Math.random() * 20 },
              size: Math.random() * 2.5 + 1.5,
              friction: 0.94, // Strong air friction
              gravity: 0.03, // Soft floating gravity
              flicker: true,
              flickerRate: Math.random() * 0.4 + 0.2,
            });
          }
          break;
        }

        case 'ring': {
          const count = 70;
          const ringSpeed = 4.5 + Math.random() * 2;
          for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2;
            particles.push({
              x,
              y,
              vx: Math.cos(angle) * ringSpeed,
              vy: Math.sin(angle) * ringSpeed,
              history: [],
              alpha: 1,
              decay: 0.01 + Math.random() * 0.005,
              color: mainColor,
              size: 2.2,
              friction: 0.97,
              gravity: 0.04,
              flicker: Math.random() > 0.5,
              flickerRate: 0.2,
            });
          }
          // Inner core burst
          for (let i = 0; i < 25; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 2;
            particles.push({
              x,
              y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              history: [],
              alpha: 1,
              decay: 0.015,
              color: { h: 50, s: 100, l: 80 },
              size: 1.8,
              friction: 0.95,
              gravity: 0.05,
              flicker: true,
              flickerRate: 0.3,
            });
          }
          break;
        }

        case 'crossette': {
          // Particles split mid-air into 4 cross-shots
          const count = 40;
          for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 6 + 3;
            particles.push({
              x,
              y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              history: [],
              alpha: 1,
              decay: 0.012,
              color: mainColor,
              size: 2.8,
              friction: 0.96,
              gravity: 0.05,
              flicker: false,
              flickerRate: 0,
              canSplit: true,
              hasSplit: false,
            });
          }
          break;
        }

        case 'star': {
          // 5-pointed star pattern
          const points = 5;
          const particlesPerArm = 20;
          for (let i = 0; i < points * 2; i++) {
            const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
            const radius = i % 2 === 0 ? 6 : 2.8;
            for (let j = 1; j <= particlesPerArm; j++) {
              const speed = (j / particlesPerArm) * radius;
              particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                history: [],
                alpha: 1,
                decay: 0.009 + Math.random() * 0.004,
                color: { h: 48, s: 100, l: 65 }, // Golden yellow star
                size: 2.2,
                friction: 0.96,
                gravity: 0.04,
                flicker: true,
                flickerRate: 0.25,
              });
            }
          }
          break;
        }

        case 'strobe': {
          // Pulsating white/gold sparkling flashers
          const count = 90;
          for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 5.5 + 1;
            particles.push({
              x,
              y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              history: [],
              alpha: 1,
              decay: 0.007 + Math.random() * 0.005,
              color: { h: Math.random() > 0.5 ? 0 : 50, s: 0, l: 95 }, // Brilliant White
              size: Math.random() * 3 + 1.5,
              friction: 0.95,
              gravity: 0.05,
              flicker: true,
              flickerRate: Math.random() * 0.6 + 0.3,
            });
          }
          break;
        }

        case 'palm': {
          // Thick rising streams with gold trails
          const arms = 12 + Math.floor(Math.random() * 6);
          for (let i = 0; i < arms; i++) {
            const angle = ((i / arms) * Math.PI) - Math.PI / 2 + (Math.random() * 0.2 - 0.1);
            const speed = Math.random() * 4 + 5;
            for (let k = 0; k < 5; k++) {
              particles.push({
                x,
                y,
                vx: Math.cos(angle) * (speed - k * 0.4),
                vy: Math.sin(angle) * (speed - k * 0.4),
                history: [],
                alpha: 1,
                decay: 0.006 + Math.random() * 0.003,
                color: { h: 32 + Math.random() * 15, s: 95, l: 60 },
                size: 3.2 - k * 0.4,
                friction: 0.97,
                gravity: 0.07,
                flicker: true,
                flickerRate: 0.2,
              });
            }
          }
          break;
        }
      }
    };

    const loop = () => {
      // Semi-transparent clearing for motion blur trails
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.globalCompositeOperation = 'lighter';

      // Launch new shells randomly
      if (Math.random() < 0.06 && shells.length < 6) {
        const startX = Math.random() * (canvas.width * 0.8) + canvas.width * 0.1;
        const startY = canvas.height;
        const targetY = canvas.height * 0.1 + Math.random() * (canvas.height * 0.45);
        const angle = -Math.PI / 2 + (Math.random() * 0.3 - 0.15);
        const speed = Math.sqrt(2 * 0.12 * (startY - targetY)) + Math.random() * 1.5;

        const burstType = BURST_TYPES[Math.floor(Math.random() * BURST_TYPES.length)];
        const hue = Math.floor(Math.random() * 360);

        shells.push({
          x: startX,
          y: startY,
          targetY,
          vx: Math.cos(angle) * 1.8,
          vy: -speed,
          hue,
          burstType,
          sparks: [],
        });
      }

      // Update & render shells (rockets rising)
      for (let i = shells.length - 1; i >= 0; i--) {
        const s = shells[i];

        // Draw rising tail sparks
        for (let k = 0; k < 3; k++) {
          s.sparks.push({
            x: s.x + (Math.random() * 4 - 2),
            y: s.y + (Math.random() * 4 - 2),
            vx: (Math.random() - 0.5) * 1.2,
            vy: Math.random() * 2 + 1,
            alpha: 1,
            decay: 0.04 + Math.random() * 0.03,
            size: Math.random() * 2 + 1,
            color: `hsl(${s.hue}, 100%, 75%)`,
          });
        }

        // Render sparks
        for (let j = s.sparks.length - 1; j >= 0; j--) {
          const spark = s.sparks[j];
          ctx.beginPath();
          ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
          ctx.fillStyle = spark.color;
          ctx.globalAlpha = spark.alpha;
          ctx.fill();

          spark.x += spark.vx;
          spark.y += spark.vy;
          spark.alpha -= spark.decay;

          if (spark.alpha <= 0) {
            s.sparks.splice(j, 1);
          }
        }
        ctx.globalAlpha = 1;

        // Draw shell head
        ctx.beginPath();
        ctx.arc(s.x, s.y, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = `hsl(${s.hue}, 100%, 85%)`;
        ctx.fill();

        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.12; // Gravity on rising shell

        // Check if reached apex
        if (s.vy >= -0.5 || s.y <= s.targetY) {
          explode(s.x, s.y, s.burstType, s.hue);
          shells.splice(i, 1);
        }
      }

      // Update & render particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        // Save history for light trails
        p.history.push({ x: p.x, y: p.y });
        if (p.history.length > 5) {
          p.history.shift();
        }

        // Draw light trail line
        if (p.history.length > 1) {
          ctx.beginPath();
          ctx.moveTo(p.history[0].x, p.history[0].y);
          for (let h = 1; h < p.history.length; h++) {
            ctx.lineTo(p.history[h].x, p.history[h].y);
          }
          ctx.lineTo(p.x, p.y);

          let currentAlpha = p.alpha;
          if (p.flicker && Math.random() < p.flickerRate) {
            currentAlpha = Math.random() * 0.4 + 0.1;
          }

          ctx.strokeStyle = `hsla(${p.color.h}, ${p.color.s}%, ${p.color.l}%, ${currentAlpha})`;
          ctx.lineWidth = p.size;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        // Crossette split logic
        if (p.canSplit && !p.hasSplit && p.alpha < 0.65) {
          p.hasSplit = true;
          const splitAngles = [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2];
          for (const sa of splitAngles) {
            const splitSpeed = 2.5 + Math.random();
            particles.push({
              x: p.x,
              y: p.y,
              vx: Math.cos(sa) * splitSpeed,
              vy: Math.sin(sa) * splitSpeed,
              history: [],
              alpha: 0.9,
              decay: 0.025,
              color: { h: (p.color.h + 40) % 360, s: 100, l: 75 },
              size: 1.6,
              friction: 0.95,
              gravity: 0.04,
              flicker: true,
              flickerRate: 0.4,
            });
          }
        }

        // Physics movement
        p.vx *= p.friction;
        p.vy *= p.friction;
        p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
        }
      }

      animationFrameId = requestAnimationFrame(loop);
    };

    loop();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas 
      ref={canvasRef} 
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex }}
    />
  );
}
