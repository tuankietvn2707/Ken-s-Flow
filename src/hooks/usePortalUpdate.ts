import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { isNewerVersion, normalizeVersion, readDeployment } from '../utils/portalVersion';

interface Announcement {
  id: string;
  version: string;
  title: string;
  changelog: string;
  isMandatory: boolean;
}

const CHECK_INTERVAL = 2 * 60_000;
const RETRY_KEY = 'tutorflow_student_reload_target';

export function rememberReloadTarget(version: string) {
  try {
    sessionStorage.setItem(RETRY_KEY, version);
  } catch {
    // Verification still uses the running bundle when storage is unavailable.
  }
}

export function usePortalUpdate(tutorId: string) {
  const [attempted] = useState(() => {
    try {
      return normalizeVersion(sessionStorage.getItem(RETRY_KEY));
    } catch {
      return null;
    }
  });
  const [available, setAvailable] = useState<string | null>(
    isNewerVersion(attempted) ? attempted : null
  );
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);

  useEffect(() => {
    let pending: AbortController | undefined;
    let lastCheck = 0;
    async function check() {
      if (pending || document.hidden || !navigator.onLine) return;
      const request = new AbortController();
      pending = request;
      lastCheck = Date.now();
      const timeout = window.setTimeout(() => request.abort(), 10000);
      try {
        const version = await readDeployment(request.signal);
        if (request.signal.aborted) return;
        const newer = isNewerVersion(version);
        setAvailable(newer ? version : null);
        if (!newer && attempted) sessionStorage.removeItem(RETRY_KEY);
      } catch {
        // A failed check isn't confirmation that the update was installed.
      } finally {
        clearTimeout(timeout);
        pending = undefined;
      }
    }
    const onResume = () => {
      if (Date.now() - lastCheck > 5000) void check();
    };
    void check();
    const timer = window.setInterval(check, CHECK_INTERVAL);
    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('pageshow', onResume);
    window.addEventListener('online', check);

    // A teacher can announce a future release before Vercel has deployed it.
    // Only show its notes once the server actually serves that version.
    function receive(data: Partial<Announcement> | null) {
      const version = normalizeVersion(data?.version);
      if (!version || !isNewerVersion(version)) return;
      setAnnouncement({
        version,
        id: typeof data?.id === 'string' ? data.id : version,
        title: typeof data?.title === 'string' ? data.title : '',
        changelog: typeof data?.changelog === 'string' ? data.changelog : '',
        isMandatory: data?.isMandatory === true,
      });
      void check();
    }
    const unsubscribe = ['system/app_update', 'users/' + tutorId + '/system/app_update'].map(
      path => onSnapshot(doc(db, path), snap => receive(snap.data() ?? null), () => {
        // The public deployment marker works independently of announcement access.
      })
    );
    const onSignal = (event: Event) => receive((event as CustomEvent).detail);
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'tutorflow_app_update_signal' && event.newValue) {
        try { receive(JSON.parse(event.newValue)); } catch { /* Ignore malformed signals. */ }
      }
    };
    window.addEventListener('tutorflow_app_update', onSignal);
    window.addEventListener('storage', onStorage);
    let channel: BroadcastChannel | undefined;
    try {
      channel = new BroadcastChannel('tutorflow_app_update_channel');
      channel.onmessage = event => receive(event.data);
    } catch { /* Not supported in all embedded browsers. */ }

    return () => {
      pending?.abort();
      clearInterval(timer);
      unsubscribe.forEach(stop => stop());
      channel?.close();
      document.removeEventListener('visibilitychange', onResume);
      window.removeEventListener('pageshow', onResume);
      window.removeEventListener('online', check);
      window.removeEventListener('tutorflow_app_update', onSignal);
      window.removeEventListener('storage', onStorage);
    };
  }, [tutorId, attempted]);

  return {
    available,
    retry: attempted === available,
    announcement: announcement?.version === available ? announcement : null,
  };
}
