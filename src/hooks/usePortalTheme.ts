import { useCallback, useEffect, useMemo, useState, type SetStateAction } from 'react';
import { doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { toast } from 'sonner';
import { db } from '../firebase';
import type { ThemeSettings } from '../types/theme';
import { portalThemePath, readSharedTheme, visualTheme, type VisualTheme } from '../utils/portalTheme';
import { persistThemeSettings } from '../utils/storageHygiene';

type Status = 'loading' | 'ready' | 'saving' | 'offline' | 'error';
interface Snapshot {
  tutorId: string;
  appearance: VisualTheme | null;
  status: Status;
}

export function usePortalTheme(tutorId?: string) {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!tutorId) return;
    return onSnapshot(
      doc(db, portalThemePath(tutorId)),
      { includeMetadataChanges: true },
      (snap) => {
        setSnapshot({
          tutorId,
          appearance: readSharedTheme(snap.data()),
          status: snap.metadata.hasPendingWrites
            ? 'saving'
            : snap.metadata.fromCache
              ? 'offline'
              : 'ready',
        });
      },
      () => setSnapshot({ tutorId, appearance: null, status: 'error' }),
    );
  }, [tutorId, attempt]);

  const current = tutorId && snapshot?.tutorId === tutorId ? snapshot : undefined;
  const retry = useCallback(() => {
    setSnapshot(undefined);
    setAttempt((count) => count + 1);
  }, []);
  return { appearance: current?.appearance ?? null, status: current?.status ?? 'loading', retry };
}

export interface ThemeSharing {
  enabled: boolean;
  status: Status;
  toggle: () => void;
  retry: () => void;
}

function initialTutorTheme(): ThemeSettings {
  try {
    const saved = localStorage.getItem('tutorflow_theme_settings');
    if (saved) return JSON.parse(saved);
  } catch {}
  return { isNationalDayEnabled: true, subStyle: 'classic-red', activeThemeId: 'national-day' };
}

export function useTutorTheme(tutorId?: string) {
  const [local, setLocal] = useState(initialTutorTheme);
  const { appearance, status, retry } = usePortalTheme(tutorId);
  const themeSettings = useMemo(
    () => (appearance ? { ...local, ...appearance } : local),
    [local, appearance],
  );

  // Publish only explicit teacher changes. Opening a second device must never
  // overwrite the shared document with that browser's last local selection.
  const setThemeSettings = useCallback(
    (action: SetStateAction<ThemeSettings>) => {
      const next = typeof action === 'function' ? action(themeSettings) : action;
      setLocal(next);
      if (!tutorId || !appearance) return;
      const nextVisual = visualTheme(next);
      if (JSON.stringify(nextVisual) === JSON.stringify(appearance)) return;
      // This cannot re-enable sharing after another teacher tab switched it off.
      void updateDoc(doc(db, portalThemePath(tutorId)), { appearance: nextVisual }).catch(() =>
        toast.error('Chưa đồng bộ được giao diện học viên. Vui lòng thử lại.'),
      );
    },
    [tutorId, appearance, themeSettings],
  );

  const sharing: ThemeSharing = {
    status,
    enabled: Boolean(appearance),
    retry,
    toggle: () => {
      if (!tutorId || status !== 'ready') return;
      const enabled = !appearance;
      if (!enabled) {
        setLocal(themeSettings);
        persistThemeSettings('tutorflow_theme_settings', themeSettings);
      }
      void setDoc(
        doc(db, portalThemePath(tutorId)),
        enabled ? { enabled, appearance: visualTheme(themeSettings) } : { enabled },
      )
        .then(() =>
          toast.success(
            enabled
              ? 'Đã bật đồng bộ giao diện cho tất cả học viên.'
              : 'Học viên đã trở về giao diện cá nhân.',
          ),
        )
        .catch(() => toast.error('Không thể thay đổi đồng bộ giao diện. Vui lòng thử lại.'));
    },
  };
  return { themeSettings, setThemeSettings, sharing };
}
