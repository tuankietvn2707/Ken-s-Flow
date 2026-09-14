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
    const count = Math.min(density, Math.floor((width * height) / 25000));

    for (let i = 0; i < count; i++) {
      snowflakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 2.8 + 1,
        speedY: Math.random() * 0.8 + 0.4,
        speedX: (Math.random() - 0.5) * 0.4,
        swaySpeed: Math.random() * 0.02 + 0.008,
        swayOffset: Math.random() * Math.PI * 2,
        opacity: Math.random() * 0.55 + 0.35,
        type: i % 5 === 0 ? 'crystal' : i % 8 === 0 ? 'sparkle' : 'simple',
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.02,
      });
    }

    let time = 0;

    const drawSnowflake = (flake: Snowflake) => {
      ctx.save();
      ctx.translate(flake.x, flake.y);
      ctx.rotate(flake.rotation);

      if (flake.type === 'crystal') {
        // Detailed 6-arm crystal snowflake
        ctx.strokeStyle = `rgba(255, 255, 255, ${flake.opacity * 0.9})`;
        ctx.lineWidth = 1.2;
        ctx.shadowColor = 'rgba(186, 230, 253, 0.8)';
        ctx.shadowBlur = 4;

        for (let a = 0; a < 6; a++) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -flake.radius * 2.4);
          // Branch
          const armY = -flake.radius * 1.3;
          ctx.moveTo(-flake.radius * 0.6, armY - flake.radius * 0.4);
          ctx.lineTo(0, armY);
          ctx.lineTo(flake.radius * 0.6, armY - flake.radius * 0.4);
          ctx.stroke();
          ctx.rotate(Math.PI / 3);
        }
      } else if (flake.type === 'sparkle') {
        // 4-point glowing glint/sparkle
        const r = flake.radius * 1.5;
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2);
        grad.addColorStop(0, `rgba(255, 255, 255, ${flake.opacity})`);
        grad.addColorStop(0.4, `rgba(186, 230, 253, ${flake.opacity * 0.6})`);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r * 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 255, 255, ${flake.opacity})`;
        ctx.beginPath();
        ctx.arc(0, 0, flake.radius * 0.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Soft fluffy snowflake
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, flake.radius);
        grad.addColorStop(0, `rgba(255, 255, 255, ${flake.opacity})`);
        grad.addColorStop(0.7, `rgba(240, 249, 255, ${flake.opacity * 0.8})`);
        grad.addColorStop(1, `rgba(224, 242, 254, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, flake.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      time += 1;

      for (let i = 0; i < snowflakes.length; i++) {
        const flake = snowflakes[i];
        flake.y += flake.speedY;
        flake.x += Math.sin(time * flake.swaySpeed + flake.swayOffset) * 0.6 + flake.speedX;
        flake.rotation += flake.rotationSpeed;

        if (flake.y > height + 10) {
          flake.y = -10;
          flake.x = Math.random() * width;
        }
        if (flake.x > width + 10) flake.x = -10;
        if (flake.x < -10) flake.x = width + 10;

        drawSnowflake(flake);
      }

      animId = requestAnimationFrame(render);
    };

    render();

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
