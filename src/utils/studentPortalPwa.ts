export interface SavedStudentPortalSession {
  tutorId: string;
  studentId: string;
  studentName?: string;
  basePath: string;
  updatedAt: number;
}

export const STUDENT_PORTAL_SESSION_KEY = 'tf_student_portal_session';
export const LAST_ACTIVE_MODE_KEY = 'tf_last_active_mode';
export const STUDENT_PORTAL_COOKIE_NAME = 'tf_student_portal';

export function readCookie(name: string): string {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  return match ? decodeURIComponent(match[2]) : '';
}

export function getSavedStudentPortalSession(): SavedStudentPortalSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STUDENT_PORTAL_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedStudentPortalSession;
      if (parsed && parsed.tutorId && parsed.studentId) {
        return parsed;
      }
    }
  } catch (e) {}

  try {
    const cookiePath = readCookie(STUDENT_PORTAL_COOKIE_NAME);
    if (cookiePath) {
      const parts = cookiePath.split('/').filter(Boolean);
      if (parts.length >= 3) {
        return {
          tutorId: parts[1],
          studentId: parts[2],
          basePath: `/shared/${parts[1]}/${parts[2]}`,
          updatedAt: Date.now()
        };
      }
    }
  } catch (e) {}

  return null;
}

export function parseStudentPortalFromUrlOrText(input: string): { tutorId: string; studentId: string } | null {
  if (!input || !input.trim()) return null;
  const trimmed = input.trim();
  try {
    const url = trimmed.startsWith('http')
      ? new URL(trimmed)
      : new URL(trimmed.startsWith('/') ? trimmed : `/${trimmed}`, window.location.origin);

    const params = url.searchParams;
    const qTutor = params.get('tutorId') || params.get('tutor') || params.get('uid') || '';
    const qStudent = params.get('studentId') || params.get('student') || params.get('sid') || '';
    if (qTutor && qStudent) {
      return { tutorId: qTutor, studentId: qStudent };
    }

    const parts = url.pathname.split('/').filter(Boolean);
    const portalIndex = parts.findIndex((p) => /^(shared|student|client|portal)$/i.test(p));
    if (portalIndex !== -1 && parts.length >= portalIndex + 3) {
      return {
        tutorId: parts[portalIndex + 1],
        studentId: parts[portalIndex + 2]
      };
    }
  } catch (e) {}
  return null;
}

export function syncStudentPortalPwaState(tutorId: string, studentId: string, studentName?: string) {
  if (typeof window === 'undefined' || !tutorId || !studentId) return;

  const basePath = `/shared/${tutorId}/${studentId}`;
  const cleanName = (studentName || '').trim();

  try {
    const existing = getSavedStudentPortalSession();
    const resolvedName = cleanName || (existing?.studentId === studentId ? existing?.studentName : '') || '';
    const payload: SavedStudentPortalSession = {
      tutorId,
      studentId,
      studentName: resolvedName,
      basePath,
      updatedAt: Date.now()
    };
    localStorage.setItem(STUDENT_PORTAL_SESSION_KEY, JSON.stringify(payload));
    localStorage.setItem(LAST_ACTIVE_MODE_KEY, 'student_portal');
    document.cookie = `${STUDENT_PORTAL_COOKIE_NAME}=${encodeURIComponent(basePath)}; path=/; max-age=31536000; SameSite=Lax`;

    const shortTitle = resolvedName ? `HV ${resolvedName}`.slice(0, 15) : 'Cổng Học Viên';
    const fullTitle = resolvedName ? `Cổng Học Viên - ${resolvedName}` : 'Cổng Học Viên | TutorFlow';

    const appleTitleMeta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (appleTitleMeta) {
      appleTitleMeta.setAttribute('content', shortTitle);
    }

    const isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent || '');
    const origin = window.location.origin;

    if (isIOS) {
      // On iOS Safari, ensure no <link rel="manifest"> overrides window.location.href with "/"
      const existingManifest = document.querySelector('link[rel="manifest"]');
      if (existingManifest) {
        existingManifest.parentNode?.removeChild(existingManifest);
      }
    } else {
      const startUrl = `${origin}${basePath}`;
      const dynamicManifest = {
        id: startUrl,
        name: fullTitle,
        short_name: shortTitle.slice(0, 12),
        description: 'Cổng thông tin học tập & lịch học dành cho học viên TutorFlow',
        start_url: startUrl,
        scope: `${origin}/`,
        display: 'standalone',
        background_color: '#0f172a',
        theme_color: '#1e1b4b',
        icons: [
          { src: `${origin}/icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: `${origin}/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: `${origin}/icon-maskable.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: `${origin}/apple-touch-icon.png`, sizes: '180x180', type: 'image/png' }
        ]
      };
      const dataUri = 'data:application/manifest+json;charset=utf-8,' + encodeURIComponent(JSON.stringify(dynamicManifest));
      let manifestEl = document.querySelector('link[rel="manifest"]') as HTMLLinkElement | null;
      if (!manifestEl) {
        manifestEl = document.createElement('link');
        manifestEl.rel = 'manifest';
        document.head.appendChild(manifestEl);
      }
      manifestEl.href = dataUri;
    }
  } catch (err) {
    console.warn('Error syncing Student Portal PWA state:', err);
  }
}

export function prepareStudentPortalUrlForHomeScreenPin(tutorId: string, studentId: string, studentName?: string) {
  if (typeof window === 'undefined' || !tutorId || !studentId) return;
  syncStudentPortalPwaState(tutorId, studentId, studentName);
  const targetHomePath = `/shared/${tutorId}/${studentId}`;
  if (window.location.pathname !== targetHomePath) {
    window.history.replaceState({ portalTab: 'home' }, '', targetHomePath);
  }
}
