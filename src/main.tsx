import {StrictMode, Suspense, lazy} from 'react';
import {createRoot} from 'react-dom/client';
import './index.css';
import ErrorBoundary from './components/ErrorBoundary';

const App = lazy(() => import('./App.tsx'));
const StudentPortal = lazy(() => import('./components/StudentPortal'));
const PrivacyPolicy = lazy(() => import('./components/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./components/TermsOfService'));

function InitialLoader() {
  return (
    <div className="fixed inset-0 min-h-screen flex items-center justify-center bg-slate-50 z-50">
      <div className="flex flex-col items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-white shadow-md border border-slate-100 flex items-center justify-center animate-pulse">
          <img src="/icon.svg" alt="TutorFlow" className="w-8 h-8" />
        </div>
        <div className="w-24 h-1 bg-slate-200 rounded-full overflow-hidden">
          <div className="w-full h-full bg-sky-500 rounded-full animate-indeterminate"></div>
        </div>
      </div>
    </div>
  );
}

import { getSavedStudentPortalSession, syncStudentPortalPwaState } from './utils/studentPortalPwa';

const path = window.location.pathname;
const search = window.location.search;
const urlParams = new URLSearchParams(search);

const isPortalPath = /^\/(shared|student|client|portal)\/[^/]+\/[^/]+/i.test(path);
const isPrivacyPath = path === '/privacy';
const isTermsPath = path === '/terms';

let tutorId = urlParams.get('tutorId') || urlParams.get('tutor') || urlParams.get('uid') || '';
let studentId = urlParams.get('studentId') || urlParams.get('student') || urlParams.get('sid') || '';

if (/^\/(shared|student|client|portal)\//i.test(path)) {
  const parts = path.split('/').filter(Boolean);
  if (parts.length >= 3) {
    tutorId = parts[1];
    studentId = parts[2];
  }
}

// If launched at root '/' (e.g. from an existing Home Screen shortcut or browser),
// check if this device belongs to a student who saved their Student Portal session
if ((!tutorId || !studentId) && (path === '/' || path === '') && !urlParams.get('landing')) {
  try {
    const hasTutorUid = localStorage.getItem('tf_last_uid') || '';
    const lastMode = localStorage.getItem('tf_last_active_mode') || '';
    const isStandalone =
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      (window.navigator as any).standalone === true;

    if (!hasTutorUid || (isStandalone && lastMode === 'student_portal')) {
      const savedSession = getSavedStudentPortalSession();
      if (savedSession && savedSession.tutorId && savedSession.studentId) {
        tutorId = savedSession.tutorId;
        studentId = savedSession.studentId;
        window.history.replaceState(null, '', `/shared/${tutorId}/${studentId}${search}`);
      }
    }
  } catch (e) {}
}

if (tutorId && studentId) {
  syncStudentPortalPwaState(tutorId, studentId);
}

// Cài đặt phản hồi rung (haptic feedback) toàn cầu
if (typeof navigator !== 'undefined' && navigator.vibrate) {
  document.addEventListener('pointerdown', (e) => {
    const target = e.target as HTMLElement;
    if (target && target.closest) {
      const isClickable = target.closest('button, a, [role="button"], .cursor-pointer, input[type="submit"], input[type="button"]');
      if (isClickable) {
        try {
          navigator.vibrate(15); // Rung nhẹ 15ms
        } catch (err) {}
      }
    }
  }, { passive: true });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <Suspense fallback={<InitialLoader />}>
        {(isPortalPath || (tutorId && studentId)) && tutorId && studentId ? (
          <StudentPortal tutorId={tutorId} studentId={studentId} />
        ) : isPrivacyPath ? (
          <PrivacyPolicy />
        ) : isTermsPath ? (
          <TermsOfService />
        ) : (
          <App />
        )}
      </Suspense>
    </ErrorBoundary>
  </StrictMode>,
);
