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
    
    // Dynamically update the manifest for the student portal so "Add to Home Screen" uses the portal URL
    const manifestEl = document.querySelector('link[rel="manifest"]');
    if (manifestEl) {
      const portalManifest = {
        name: "Cổng Học Viên",
        short_name: "Học Viên",
        description: "Cổng thông tin học viên TutorFlow",
        start_url: window.location.pathname + window.location.search,
        display: "standalone",
        background_color: "#0f172a",
        theme_color: "#1e1b4b",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
          { src: "/icon.svg", sizes: "512x512", type: "image/svg+xml" }
        ]
      };
      
      const blob = new Blob([JSON.stringify(portalManifest)], { type: 'application/json' });
      manifestEl.setAttribute('href', URL.createObjectURL(blob));
    }
  }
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
