import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import StudentPortal from './components/StudentPortal';
import './index.css';
import ErrorBoundary from './components/ErrorBoundary';

const path = window.location.pathname;
const isSharedPath = path.startsWith('/shared/');
let tutorId = '';
let studentId = '';

if (isSharedPath) {
  const parts = path.split('/');
  if (parts.length >= 4) {
    tutorId = parts[2];
    studentId = parts[3];
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {isSharedPath && tutorId && studentId ? (
        <StudentPortal tutorId={tutorId} studentId={studentId} />
      ) : (
        <App />
      )}
    </ErrorBoundary>
  </StrictMode>,
);
