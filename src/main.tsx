import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import StudentPortal from './components/StudentPortal';
import PrivacyPolicy from './components/PrivacyPolicy';
import TermsOfService from './components/TermsOfService';
import './index.css';
import ErrorBoundary from './components/ErrorBoundary';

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
      {(isPortalPath || (tutorId && studentId)) && tutorId && studentId ? (
        <StudentPortal tutorId={tutorId} studentId={studentId} />
      ) : isPrivacyPath ? (
        <PrivacyPolicy />
      ) : isTermsPath ? (
        <TermsOfService />
      ) : (
        <App />
      )}
    </ErrorBoundary>
  </StrictMode>,
);
