import React, { useEffect, useRef } from 'react';

type BurstType = 'peony' | 'willow' | 'ring' | 'crossette' | 'star' | 'strobe' | 'palm' | 'brocade' | 'heart' | 'chrysanthemum' | 'ghost' | 'waterfall';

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
    
    // Celebratory burst duration: auto-stop launching after 10 seconds so CPU/GPU drops to 0%
    const startTime = performance.now();
    const MAX_BURST_DURATION_MS = 10000;
    let nextLaunchTime = startTime + 400;
    let burstRemaining = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', resize);
    resize();

    const BURST_TYPES: BurstType[] = ['peony', 'willow', 'ring', 'star', 'palm', 'heart', 'chrysanthemum'];

    const getRandomColor = (baseHue?: number) => {
      const h = baseHue !== undefined ? (baseHue + Math.random() * 30 - 15 + 360) % 360 : Math.floor(Math.random() * 360);
      return { h, s: 90 + Math.random() * 10, l: 60 + Math.random() * 25 };
    };

    const explode = (x: number, y: number, burstType: BurstType, baseHue: number) => {
      const mainColor = getRandomColor(baseHue);

      // Lightweight sparkling dust
      const dustCount = 14;
      for (let i = 0; i < dustCount; i++) {
        particles.push({
          x: x + (Math.random() * 30 - 15),
          y: y + (Math.random() * 30 - 15),
          vx: (Math.random() - 0.5) * 1.2,
          vy: (Math.random() - 0.5) * 1.2 + 0.2,
          history: [],
          alpha: 1,
          decay: 0.012 + Math.random() * 0.008,
          color: { h: 45 + Math.random() * 20, s: 90, l: 80 },
          size: Math.random() * 1.2 + 0.4,
          friction: 0.97,
          gravity: 0.01,
          flicker: false,
          flickerRate: 0,
        });
      }

      const count = burstType === 'ring' ? 36 : 48;
      for (let i = 0; i < count; i++) {
        const angle = burstType === 'ring' ? (i / count) * Math.PI * 2 : Math.random() * Math.PI * 2;
        const speed = burstType === 'ring' ? 4.5 : Math.random() * 5.5 + 1.5;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          history: [],
          alpha: 1,
          decay: 0.018 + Math.random() * 0.01,
          color: burstType === 'willow' ? { h: 42, s: 95, l: 72 } : mainColor,
          size: 2.0,
          friction: 0.96,
          gravity: 0.05,
          flicker: false,
          flickerRate: 0,
        });
      }
    };

    let lastFrameTime = 0;
    const loop = (timestamp?: number) => {
      const ts = timestamp || performance.now();
      if (ts - lastFrameTime < 36) {
        animationFrameId = requestAnimationFrame(loop);
        return;
      }
      lastFrameTime = ts;
      if (document.hidden) {
        animationFrameId = requestAnimationFrame(loop);
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'lighter';

      const canStillLaunch = ts - startTime < MAX_BURST_DURATION_MS;

      if (canStillLaunch && ts > nextLaunchTime && shells.length < 3) {
        if (burstRemaining <= 0) {
          burstRemaining = 2;
        }
        const startX = Math.random() * (canvas.width * 0.7) + canvas.width * 0.15;
        const startY = canvas.height;
        const targetY = canvas.height * 0.15 + Math.random() * (canvas.height * 0.35);
        const angle = -Math.PI / 2 + (Math.random() * 0.2 - 0.1);
        const speed = Math.sqrt(2 * 0.12 * (startY - targetY)) + Math.random();

        const burstType = BURST_TYPES[Math.floor(Math.random() * BURST_TYPES.length)];
        const hue = Math.floor(Math.random() * 360);

        shells.push({
          x: startX,
          y: startY,
          targetY,
          vx: Math.cos(angle) * 1.5,
          vy: -speed,
          hue,
          burstType,
          sparks: [],
        });

        burstRemaining--;
        nextLaunchTime = burstRemaining > 0 ? ts + 350 : ts + 1400;
      }

      // Update & render shells
      for (let i = shells.length - 1; i >= 0; i--) {
        const s = shells[i];
        ctx.beginPath();
        ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = `hsl(${s.hue}, 100%, 85%)`;
        ctx.fill();

        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.12;

        if (s.vy >= -0.5 || s.y <= s.targetY) {
          explode(s.x, s.y, s.burstType, s.hue);
          shells.splice(i, 1);
        }
      }

      // Update & render particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        const currentAlpha = Math.max(0, p.alpha);

        if (currentAlpha > 0.02) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${p.color.h}, ${p.color.s}%, ${p.color.l}%, ${currentAlpha})`;
          ctx.fill();
        }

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

      // Completely stop the RAF loop once the burst finishes and all particles fade out
      if (!canStillLaunch && shells.length === 0 && particles.length === 0) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }

      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);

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
