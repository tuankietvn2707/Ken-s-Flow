import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics } from 'firebase/analytics';
import firebaseAppletConfig from '../firebase-applet-config.json';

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
export const googleProvider = new GoogleAuthProvider(); // For basic login

// Khởi tạo app thứ 2 để dùng cho Calendar OAuth (cung cấp bởi hệ thống AI Studio)
const calendarApp = initializeApp(firebaseAppletConfig, 'calendarApp');
export const calendarAuth = getAuth(calendarApp);

export const calendarGoogleProvider = new GoogleAuthProvider();
// Request Calendar scopes ONLY for calendar sync
calendarGoogleProvider.addScope('https://www.googleapis.com/auth/calendar.events');
calendarGoogleProvider.addScope('https://www.googleapis.com/auth/calendar.readonly');
calendarGoogleProvider.setCustomParameters({
  prompt: 'consent'
});

// Caching token
let cachedAccessToken: string | null = null;
let isSigningIn = false;

export const setSigningIn = (val: boolean) => isSigningIn = val;
export const setCachedAccessToken = (token: string | null) => cachedAccessToken = token;
export const getCachedAccessToken = () => cachedAccessToken;

// Khởi tạo Analytics (chỉ chạy trên trình duyệt)
export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;
