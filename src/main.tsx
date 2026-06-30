import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import StudentPortal from './components/StudentPortal';
import PrivacyPolicy from './components/PrivacyPolicy';
import TermsOfService from './components/TermsOfService';
import './index.css';
import ErrorBoundary from './components/ErrorBoundary';

const path = window.location.pathname;
const isSharedPath = path.startsWith('/shared/');
const isPrivacyPath = path === '/privacy';
const isTermsPath = path === '/terms';
let tutorId = '';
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
        background_color: "#ffffff",
        theme_color: "#0ea5e9",
        icons: [
          { src: "/icon.svg", sizes: "192x192", type: "image/svg+xml" },
          { src: "/icon.svg", sizes: "512x512", type: "image/svg+xml" },
          { src: "/logo.png", sizes: "512x512", type: "image/png" }
        ]
      };
      
      const blob = new Blob([JSON.stringify(portalManifest)], { type: 'application/json' });
      manifestEl.setAttribute('href', URL.createObjectURL(blob));
    }
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {isSharedPath && tutorId && studentId ? (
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
