import React, { useEffect, useRef } from 'react';
import { shadeTray } from './tetShadows';

export function TetShadowMap({ night }: { night: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const frame = canvas?.parentElement;
    const grid = frame?.querySelector<HTMLElement>('.grid');
    const context = canvas?.getContext('2d');
    if (!frame || !grid || !canvas || !context || typeof ResizeObserver === 'undefined') return;
    const cards = Array.from<HTMLElement>(grid.querySelectorAll('.tet-card'));
    const paint = () => {
      const w = frame.clientWidth;
      const h = frame.clientHeight;
      if (!w || !h) return;
      // Use layout offsets so the mount/hover transforms never get baked in.
      const scale = Math.min(0.5, 640 / w, 640 / h);
      const tiles = cards.map((card) => ({
        x: (card.offsetLeft + grid.offsetLeft) * scale,
        y: (card.offsetTop + grid.offsetTop) * scale,
        w: Math.round(card.offsetWidth * scale),
        h: Math.round(card.offsetHeight * scale),
        radius: 22 * scale,
        z: Math.max(1, Math.round((w < 700 ? 5 : 9) * scale)),
      }));
      canvas.width = Math.ceil(w * scale);
      canvas.height = Math.ceil(h * scale);
      const image = context.createImageData(canvas.width, canvas.height);
      shadeTray(canvas.width, canvas.height, tiles, night, image.data);
      context.putImageData(image, 0, 0);
    };
    const observer = new ResizeObserver(paint);
    [frame, grid, ...cards].forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [night]);
  return <canvas ref={ref} className="tet-shadow-map" aria-hidden="true" />;
}
