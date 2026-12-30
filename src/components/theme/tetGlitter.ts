import { waveAt, wavePath, type Point } from './tetWave';

// Prepaint each glint once instead of blurring individual particles every frame.
function glint(tint: string) {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 64;
  const g = sprite.getContext('2d')!;
  g.translate(32, 32);
  const halo = g.createRadialGradient(0, 0, 0, 0, 0, 32);
  halo.addColorStop(0, '#fffbe9');
  halo.addColorStop(0.2, tint + 'df');
  halo.addColorStop(0.52, tint + '45');
  halo.addColorStop(1, tint + '00');
  g.fillStyle = halo;
  g.fillRect(-32, -32, 64, 64);
  g.fillStyle = '#fffff5';
  g.fill(new Path2D('M0 -29 Q2 -2 22 0 Q2 2 0 29 Q-2 2 -22 0 Q-2 -2 0 -29Z'));
  return sprite;
}

export function paintGlitter(canvas: HTMLCanvasElement, frames: Point[][], night: boolean) {
  const w = innerWidth;
  const h = innerHeight;
  const scale = Math.min(devicePixelRatio, 1.5, Math.sqrt(1_800_000 / (w * h)));
  canvas.width = Math.ceil(w * scale);
  canvas.height = Math.ceil(h * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  const gold = glint(night ? '#ffb441' : '#ff943c');
  const accent = glint(night ? '#ade5ff' : '#ffb989');
  const count = Math.min(600, Math.round((w + h) / 3.7));
  const softness = Math.min(1, w / 560);
  const dust = Array.from({ length: count }, (_, i) => ({
    ray: Math.random() * frames[0].length,
    lag: Math.random() ** 2 * 0.165 - (night ? 0.021 : 0.043),
    phase: Math.random() * 2 * Math.PI,
    size: i % 7 === 0 ? 14 + Math.random() * 16 : 2 + Math.random() * 9,
    sprite: i % 4 === 0 ? accent : gold,
  }));

  const stroke = (shape: Path2D, width: number, color: string) => {
    ctx.lineWidth = width * softness;
    ctx.strokeStyle = color;
    ctx.stroke(shape);
  };

  return (t: number) => {
    ctx.clearRect(0, 0, w, h);
    const points = waveAt(frames, t);
    const path = new Path2D(wavePath(points));
    const opacity = Math.min(1, t * 9, (1 - t) * 7);
    ctx.globalAlpha = opacity;
    // Layered penumbra, a fine gold crest, then a second receding ripple.
    const haze = night ? '#8664d01a' : '#ffbb4522';
    for (const width of [60, 46, 35, 27]) stroke(path, width, haze);
    stroke(path, 21, '#ffa86636');
    stroke(path, 15, '#ffb25550');
    stroke(path, 10, '#ffc26473');
    stroke(path, 6, '#ffd684ac');
    stroke(path, 3, '#ffe7a8de');
    stroke(path, 1.6, '#fffdeb');
    stroke(new Path2D(wavePath(waveAt(frames, t - 0.022))), 1.1, night ? '#fff2c991' : '#dc8724ad');

    // Lag each mote along its own ray, so it lingers behind the passing arc.
    for (const spark of dust) {
      const u = (t - spark.lag) * (frames.length - 1);
      if (u <= 0 || u >= frames.length - 1) continue;
      const index = Math.floor(u);
      const angle = Math.floor(spark.ray);
      const next = (angle + 1) % points.length;
      const f = spark.ray - angle;
      const a = frames[index];
      const b = frames[index + 1];
      const dx = a[angle].x * (1 - f) + a[next].x * f;
      const dy = a[angle].y * (1 - f) + a[next].y * f;
      const x = dx + (b[angle].x * (1 - f) + b[next].x * f - dx) * (u - index);
      const y = dy + (b[angle].y * (1 - f) + b[next].y * f - dy) * (u - index);
      if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue;
      const flash = Math.sin(t * (15 + spark.phase) + spark.phase) ** 4;
      const size = spark.size * (0.5 + 0.65 * flash);
      const fade = Math.min(1, u * 2.5, (frames.length - 1 - u) * 3);
      ctx.globalAlpha = opacity * (0.3 + 0.7 * flash) * fade;
      const lift = Math.max(0, spark.lag) * 95 * Math.sin(t * 6 + spark.phase);
      ctx.drawImage(spark.sprite, x - size / 2, y - size / 2 - lift, size, size);
    }
  };
}
