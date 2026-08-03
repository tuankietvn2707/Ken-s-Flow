import React, { useEffect, useRef } from 'react';

interface Firework {
  x: number;
  y: number;
  sx: number;
  sy: number;
  hue: number;
  particles: Particle[];
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  hue: number;
}

export default function Fireworks() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let fireworks: Firework[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', resize);
    resize();

    const createParticles = (x: number, y: number, hue: number) => {
      const particles: Particle[] = [];
      const particleCount = 40 + Math.random() * 40;
      for (let i = 0; i < particleCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 4 + 1;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: Math.random() * 0.015 + 0.01,
          hue: hue + Math.random() * 40 - 20, // slight variation in color
        });
      }
      return particles;
    };

    const loop = () => {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.15)'; // slow trail
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'lighter';

      // Randomly launch a firework
      if (Math.random() < 0.02 && fireworks.length < 5) { // Slowed down spawn rate
        const startX = Math.random() * canvas.width;
        const startY = canvas.height;
        const targetX = startX + (Math.random() * 200 - 100);
        const targetY = canvas.height * 0.1 + Math.random() * canvas.height * 0.4;
        
        // Use bright, vibrant hues (reds, golds, pure whites)
        const possibleHues = [0, 45, 60, 15, 30]; // Red, Gold, Yellow, Orange
        const hue = possibleHues[Math.floor(Math.random() * possibleHues.length)];
        
        const dx = targetX - startX;
        const dy = targetY - startY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const speed = 4 + Math.random() * 2; // slow rising speed
        
        fireworks.push({
          x: startX,
          y: startY,
          sx: dx / distance * speed,
          sy: dy / distance * speed,
          hue,
          particles: []
        });
      }

      // Update & draw fireworks
      for (let i = fireworks.length - 1; i >= 0; i--) {
        const fw = fireworks[i];

        if (fw.particles.length === 0) {
          // It's still a rocket rising
          ctx.beginPath();
          ctx.arc(fw.x, fw.y, 2, 0, Math.PI * 2);
          ctx.fillStyle = `hsl(${fw.hue}, 100%, 70%)`;
          ctx.fill();

          fw.x += fw.sx;
          fw.y += fw.sy;
          
          // Add gravity to rocket
          fw.sy += 0.05;

          // If it starts falling or reaches top, explode
          if (fw.sy >= 0) {
            fw.particles = createParticles(fw.x, fw.y, fw.hue);
          }
        } else {
          // Exploded, update particles
          for (let j = fw.particles.length - 1; j >= 0; j--) {
            const p = fw.particles[j];
            ctx.beginPath();
            ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
            ctx.fillStyle = `hsla(${p.hue}, 100%, 60%, ${p.alpha})`;
            ctx.fill();
            
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.05; // gravity
            p.alpha -= p.decay;

            if (p.alpha <= 0) {
              fw.particles.splice(j, 1);
            }
          }

          if (fw.particles.length === 0) {
            fireworks.splice(i, 1);
          }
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
      className="fixed inset-0 pointer-events-none z-[-15] opacity-80"
    />
  );
}
