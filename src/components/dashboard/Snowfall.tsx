import React, { useEffect, useRef } from 'react';

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  swaySpeed: number;
  swayOffset: number;
  opacity: number;
  type: 'simple' | 'crystal' | 'sparkle';
  rotation: number;
  rotationSpeed: number;
}

interface SnowfallProps {
  zIndex?: number;
  density?: number;
}

export default function Snowfall({ zIndex = 1, density = 45 }: SnowfallProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    const snowflakes: Snowflake[] = [];
    const count = Math.min(density, 24, Math.floor((width * height) / 40000));

    for (let i = 0; i < count; i++) {
      snowflakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 2.4 + 1.2,
        speedY: Math.random() * 0.9 + 0.5,
        speedX: (Math.random() - 0.5) * 0.35,
        swaySpeed: Math.random() * 0.02 + 0.008,
        swayOffset: Math.random() * Math.PI * 2,
        opacity: Math.random() * 0.5 + 0.35,
        type: 'simple',
        rotation: 0,
        rotationSpeed: 0,
      });
    }

    let time = 0;
    let lastFrameTime = 0;
    const startTime = performance.now();
    const MAX_SNOW_DURATION_MS = 15000; // Settles after 15s to keep CPU/GPU at 0%

    const render = (timestamp?: number) => {
      const ts = timestamp || performance.now();
      if (ts - startTime > MAX_SNOW_DURATION_MS) {
        // Leave a calm static frost sprinkle with 0% CPU usage
        return;
      }
      if (document.hidden || ts - lastFrameTime < 45) {
        animId = requestAnimationFrame(render);
        return;
      }
      lastFrameTime = ts;

      ctx.clearRect(0, 0, width, height);
      time += 1;

      for (let i = 0; i < snowflakes.length; i++) {
        const flake = snowflakes[i];
        flake.y += flake.speedY;
        flake.x += Math.sin(time * flake.swaySpeed + flake.swayOffset) * 0.5 + flake.speedX;

        if (flake.y > height + 10) {
          flake.y = -10;
          flake.x = Math.random() * width;
        }
        if (flake.x > width + 10) flake.x = -10;
        if (flake.x < -10) flake.x = width + 10;

        ctx.fillStyle = `rgba(255, 255, 255, ${flake.opacity})`;
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [density]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex }}
      aria-hidden="true"
    />
  );
}
