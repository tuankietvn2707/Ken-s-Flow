import assert from 'node:assert/strict';
import { waveAt, waveFrames, wavePath } from '../src/components/theme/tetWave';

for (const [width, height, x, y] of [
  [1366, 820, 444, 350],
  [390, 844, 95, 241],
  [1920, 1080, 960, 540],
  [320, 740, 0, 0],
]) {
  for (const night of [true, false]) {
    const origin = { x, y };
    const frames = waveFrames(origin, width, height, night);
    assert.equal(frames.length, 6);
    const distance = (point: typeof origin) => Math.hypot(point.x - x, point.y - y);
    assert.ok(frames[0].every((point) => distance(point) === 0));
    for (const [i, frame] of frames.entries()) {
      assert.equal(wavePath(waveAt(frames, i / 5)), wavePath(frame));
      if (i) assert.ok(frame.every((point, j) => distance(point) > distance(frames[i - 1][j])));
    }
    const middle = waveAt(frames, 0.5).map(distance);
    assert.ok(Math.max(...middle) > Math.min(...middle) * 1.15);
    const far = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
    // Include clearance for curved joins between neighboring rays.
    assert.ok(Math.min(...frames[5].map(distance)) > far * 1.01);
  }
}
console.log('Pointer origin, arc variation, continuous expansion and viewport coverage passed');
