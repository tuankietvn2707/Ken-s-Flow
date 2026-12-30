export type Point = { x: number; y: number };

// All contours share the same set of rays so CSS can morph between them.
// The phase and depth of each lobe change as the front spreads.
export function waveFrames(origin: Point, width: number, height: number, night: boolean) {
  const angles = Array.from({ length: 96 }, (_, index) => (2 * Math.PI * index) / 96);
  const reach = Math.hypot(Math.max(origin.x, width - origin.x), Math.max(origin.y, height - origin.y));
  return [0, 0.115, 0.335, 0.61, 0.875, 1.18].map((distance) =>
    angles.map((a) => {
      const phase = a + (night ? 0.32 : -0.28);
      const swell = 0.075 * Math.sin(3 * phase + distance * 2) + 0.045 * Math.sin(5 * phase - distance);
      const arc = Math.sin(4 * phase + 0.52 * Math.sin(3 * a) + distance * 0.9);
      const lobe = 0.22 * (Math.sqrt(0.06 + arc * arc) - 0.52);
      // Smooth out the troughs as the last arcs clear the corners.
      const radius = reach * distance * (1 + (swell + lobe) * (1 - distance * 0.49));
      return { x: origin.x + radius * Math.cos(a), y: origin.y + radius * Math.sin(a) };
    }),
  );
}

export function waveAt(frames: Point[][], progress: number) {
  const position = Math.min(1, Math.max(0, progress)) * (frames.length - 1);
  const key = Math.min(frames.length - 2, Math.floor(position));
  const t = position - key;
  return frames[key].map(({ x, y }, i) => ({
    x: x + (frames[key + 1][i].x - x) * t,
    y: y + (frames[key + 1][i].y - y) * t,
  }));
}

// Join midpoints with quadratic arcs. The light and the clip use this exact path.
export function wavePath(points: Point[]) {
  const mid = (a: Point, b: Point) => ((a.x + b.x) / 2).toFixed(1) + ' ' + ((a.y + b.y) / 2).toFixed(1);
  let d = 'M' + mid(points[points.length - 1], points[0]);
  points.forEach((point, i) => {
    d +=
      'Q' + point.x.toFixed(1) + ' ' + point.y.toFixed(1) + ' ' + mid(point, points[(i + 1) % points.length]);
  });
  return d + 'Z';
}
