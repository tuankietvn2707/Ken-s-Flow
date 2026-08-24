import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import StudentPortal from './components/StudentPortal';
import PrivacyPolicy from './components/PrivacyPolicy';
import TermsOfService from './components/TermsOfService';
import { CurriculumMaterialManager } from './components/materials/CurriculumMaterialManager';
import './index.css';
import ErrorBoundary from './components/ErrorBoundary';

const path = window.location.pathname;
const search = window.location.search;
const urlParams = new URLSearchParams(search);

// Support bookId from query parameters (?bookId=..., ?book=..., ?id=..., ?materialId=...)
let initialBookId = urlParams.get('bookId') || urlParams.get('book') || urlParams.get('id') || urlParams.get('materialId') || undefined;

// Support bookId from RESTful path: /materials/:bookId, /book/:bookId, /curriculum/:bookId
if (!initialBookId) {
  if (path.startsWith('/materials/') && path.split('/')[2]) {
    initialBookId = path.split('/')[2];
  } else if (path.startsWith('/book/') && path.split('/')[2]) {
    initialBookId = path.split('/')[2];
  } else if (path.startsWith('/curriculum/') && path.split('/')[2]) {
    initialBookId = path.split('/')[2];
  }
}

const isSharedPath = path.startsWith('/shared/');
const isPrivacyPath = path === '/privacy';
const isTermsPath = path === '/terms';
const isMaterialsPath = path === '/materials' || path.startsWith('/materials') || 
  path === '/curriculum' || path.startsWith('/curriculum') || 
  path === '/book' || path.startsWith('/book') || 
  urlParams.get('view') === 'materials' ||
  Boolean(initialBookId);

let tutorId = urlParams.get('tutorId') || urlParams.get('tutor') || urlParams.get('uid') || '';
let studentId = '';

if (isSharedPath) {
  const parts = path.split('/');
  if (parts.length >= 4) {
    tutorId = parts[2];
    studentId = parts[3];
    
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
      {isSharedPath && tutorId && studentId ? (
        <StudentPortal tutorId={tutorId} studentId={studentId} />
      ) : isMaterialsPath ? (
        <CurriculumMaterialManager 
          initialMaterialId={initialBookId}
          tutorId={tutorId || undefined}
          onBackToApp={() => {
            window.location.href = '/';
          }}
          standalone={true}
        />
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
