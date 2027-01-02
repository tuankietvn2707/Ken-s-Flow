import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TetMusicControls, TetMusicProvider } from '../src/components/theme/TetMusic';

const mp3 = readFileSync(new URL('../public/music/van-su-nhu-y-lounge.mp3', import.meta.url));
assert.equal(createHash('sha256').update(mp3).digest('hex'),
  '5fdcd5c9233c57f3a83c2474b2735398e508cae92badf37471ed9ad61a085d5e',
  'Expected the selected 4:03 Premium Lounge recording');

const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
function render(track?: string) {
  const saved = track ? JSON.stringify({ track, custom: [], repeat: false }) : null;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: { getItem: () => saved },
  });
  return renderToStaticMarkup(
    <TetMusicProvider uid="test" active><TetMusicControls /></TetMusicProvider>
  );
}
try {
  const initial = render();
  assert.match(initial, /<option [^>]*value="van-su-nhu-y-lounge"[^>]*selected/);
  assert.match(initial, /Trúc Nhân · Premium Lounge · 4:03/);
  assert.match(initial, /<audio [^>]*loop=/);
  assert.match(render('missing'), /<option [^>]*value="van-su-nhu-y-lounge"[^>]*selected/);
  const saved = render('loc-xuan');
  assert.match(saved, /<option [^>]*value="loc-xuan"[^>]*selected/);
  assert.doesNotMatch(saved, /<audio [^>]*loop=/);
} finally {
  if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
  else Reflect.deleteProperty(globalThis, 'localStorage');
}
console.log('PASS Tết music asset, default, fallback and saved selection');
