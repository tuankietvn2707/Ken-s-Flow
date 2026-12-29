import { CURRENT_APP_VERSION } from '../appVersion';

export function normalizeVersion(value: unknown): string | null {
  if (typeof value !== 'string' || !/^v?\d{1,6}\.\d{1,6}\.\d{1,6}$/i.test(value.trim())) return null;
  return 'v' + value.trim().replace(/^v/i, '').split('.').map(Number).join('.');
}

export function isNewerVersion(value: unknown, running: string = CURRENT_APP_VERSION) {
  const candidate = normalizeVersion(value);
  const current = normalizeVersion(running);
  if (!candidate || !current) return false;
  const next = candidate.slice(1).split('.').map(Number);
  const previous = current.slice(1).split('.').map(Number);
  const index = next.findIndex((part, i) => part !== previous[i]);
  return index !== -1 && next[index] > previous[index];
}

export async function readDeployment(signal: AbortSignal) {
  const response = await fetch(import.meta.env.BASE_URL + 'version.json', {
    cache: 'no-store',
    signal,
    referrerPolicy: 'no-referrer',
  });
  if (!response.ok) throw new Error('Version unavailable');
  const version = normalizeVersion((await response.json())?.version);
  if (!version) throw new Error('Invalid deployment version');
  return version;
}

// VitePWA uses skipWaiting + clientsClaim. Reloading during install can still
// serve the previous precached index.html. Never wipe caches or portal data.
export async function preparePortalReload() {
  if (!('serviceWorker' in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) return;
  await registration.update();
  const worker = registration.installing || registration.waiting || registration.active;
  if (!worker || worker.state === 'activated') return;
  await new Promise<void>((resolve, reject) => {
    function changed() {
      if (worker.state !== 'activated' && worker.state !== 'redundant') return;
      cleanup();
      if (worker.state === 'activated') resolve();
      else reject(new Error('Worker installation failed'));
    }
    function cleanup() {
      worker.removeEventListener('statechange', changed);
      clearTimeout(timeout);
    }
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error('Worker activation timed out'));
    }, 15000);
    worker.addEventListener('statechange', changed);
    changed();
  });
}
