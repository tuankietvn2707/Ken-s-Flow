import { flushSync } from 'react-dom';
import './tetDusk.css';

let active: ViewTransition | undefined;

// Keep both controls (dashboard and settings portal) on a single viewport transition.
export function switchTetLight(
  button: HTMLButtonElement,
  revealNight: boolean,
  apply: () => void,
) {
  active?.skipTransition();
  if (
    !revealNight ||
    !document.startViewTransition ||
    !CSS.supports('clip-path', 'circle(0 at 0 0)') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    apply();
    return;
  }

  const box = button.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  // Overshoot the farthest corner so even the halo's inner glow exits the screen.
  const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.2);
  const root = document.documentElement;
  root.dataset.tetDusk = '';
  root.style.setProperty('--dusk-x', x + 'px');
  root.style.setProperty('--dusk-y', y + 'px');
  root.style.setProperty('--dusk-end', radius + 'px');
  root.style.setProperty('--dusk-scale', String(radius / 480));

  // React must commit the new colors before the browser captures the night view.
  const transition = document.startViewTransition(() => flushSync(apply));
  active = transition;
  // Skipping a transition rejects ready, but the browser still runs the update.
  void transition.ready.catch(() => {});
  const cleanup = () => {
    if (active !== transition) return;
    active = undefined;
    delete root.dataset.tetDusk;
    root.style.removeProperty('--dusk-x');
    root.style.removeProperty('--dusk-y');
    root.style.removeProperty('--dusk-end');
    root.style.removeProperty('--dusk-scale');
  };
  void transition.finished.then(cleanup, cleanup);
}
