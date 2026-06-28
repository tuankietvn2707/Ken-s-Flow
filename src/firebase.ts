import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics } from 'firebase/analytics';
// Cấu hình Firebase của bạn
export const firebaseConfig = {
  apiKey: "AIzaSyCrvihJ12N8HqznCRL0-JJzHfl04qyNBjw",
  authDomain: "tutorflow-def01.firebaseapp.com",
  databaseURL: "https://tutorflow-def01-default-rtdb.firebaseio.com",
  projectId: "tutorflow-def01",
  storageBucket: "tutorflow-def01.firebasestorage.app",
  messagingSenderId: "11163283172",
  appId: "1:11163283172:web:455dde44215387a48506f1",
  measurementId: "G-7FDQMGN1J4"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('https://www.googleapis.com/auth/calendar.events');
googleProvider.addScope('https://www.googleapis.com/auth/calendar.readonly');
googleProvider.setCustomParameters({
  prompt: 'consent'
});


// Caching token
let isSigningIn = false;

export const setSigningIn = (val: boolean) => isSigningIn = val;
export const setCachedAccessToken = (token: string | null) => {
  if (token) {
    localStorage.setItem('google_access_token', token);
  } else {
    localStorage.removeItem('google_access_token');
  }
};
export const getCachedAccessToken = () => {
  return localStorage.getItem('google_access_token');
};

// Khởi tạo Analytics (chỉ chạy trên trình duyệt và không lỗi trong iframe)
let initializedAnalytics = null;
if (typeof window !== 'undefined') {
  try {
    initializedAnalytics = getAnalytics(app);
  } catch (err) {
    console.warn("Analytics initialization failed (this is expected in some sandboxed iframes):", err);
  }
}
export const analytics = initializedAnalytics;
