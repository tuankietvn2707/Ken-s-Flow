import { flushSync } from 'react-dom';
import { waveFrames, wavePath } from './tetWave';
import { paintGlitter } from './tetGlitter';
import './tetDusk.css';

let active: { transition: ViewTransition; cleanup: () => void } | undefined;

export function switchTetLight(
  event: { currentTarget: HTMLButtonElement; detail: number; clientX: number; clientY: number },
  night: boolean,
  motion: boolean,
  apply: () => void,
) {
  if (active) {
    active.transition.skipTransition();
    active.cleanup();
  }
  if (
    !motion ||
    !document.startViewTransition ||
    !window.CSSAnimation ||
    !CSS.supports('clip-path', 'path("M0 0Q1 1 2 2Z")') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    apply();
    return;
  }

  const box = event.currentTarget.getBoundingClientRect();
  // Keyboard activation has no pointer coordinates.
  const origin = event.detail
    ? { x: event.clientX, y: event.clientY }
    : { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  const frames = waveFrames(origin, innerWidth, innerHeight, night);
  const root = document.documentElement;
  const canvas = document.createElement('canvas');
  canvas.className = 'tet-glitter';
  canvas.setAttribute('aria-hidden', 'true');
  const paint = paintGlitter(canvas, frames, night);
  root.dataset.tetDusk = night ? 'night' : 'day';
  frames.forEach((points, i) =>
    root.style.setProperty('--tet-front-' + i, 'path("' + wavePath(points) + '")'),
  );

  const transition = document.startViewTransition(() => {
    flushSync(apply);
    if (active?.transition === transition) document.body.append(canvas);
  });
  let tick = 0;
  const cleanup = () => {
    if (active?.transition !== transition) return;
    active = undefined;
    cancelAnimationFrame(tick);
    canvas.remove();
    delete root.dataset.tetDusk;
    frames.forEach((_, i) => root.style.removeProperty('--tet-front-' + i));
  };
  active = { transition, cleanup };
  // Follow the browser's clip animation clock even if frames are dropped.
  void transition.ready.then(() => {
    if (active?.transition !== transition) return;
    const animation = document
      .getAnimations()
      .find((a) => a instanceof CSSAnimation && a.animationName === 'tet-tide');
    if (!animation?.effect) return;
    let lastProgress = -1;
    const draw = () => {
      const progress = animation.effect?.getComputedTiming().progress;
      if (progress == null || progress >= 1) return;
      if (progress !== lastProgress) paint(progress);
      lastProgress = progress;
      tick = requestAnimationFrame(draw);
    };
    draw();
  }, cleanup);
  void transition.finished.then(cleanup, cleanup);
}
