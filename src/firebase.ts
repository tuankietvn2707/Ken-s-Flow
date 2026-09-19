import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, browserPopupRedirectResolver, indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence, inMemoryPersistence, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentSingleTabManager, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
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

// Khởi tạo Auth với các cơ chế lưu trữ bền vững phù hợp cho cả Web thường, PWA, Safari và Native Hybrid WebView (Capacitor)
let authInstance;
try {
  authInstance = initializeAuth(app, {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence, inMemoryPersistence],
    popupRedirectResolver: browserPopupRedirectResolver
  });
} catch (error) {
  // Dự phòng nếu Auth đã được khởi tạo trước đó ở chỗ khác hoặc cấu hình bị hạn chế
  authInstance = getAuth(app);
}

export const auth = authInstance;

// Khởi tạo Firestore với cấu hình ổn định cao, tương thích tối đa cho iframe, PWA, Safari, Zalo WebView và tránh lỗi race condition
let firestoreDb;
try {
  firestoreDb = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentSingleTabManager({})
    }),
    experimentalAutoDetectLongPolling: true,
  });
} catch (error) {
  try {
    firestoreDb = initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true,
    });
  } catch (innerError) {
    firestoreDb = getFirestore(app);
  }
}

// Tự động ngăn chặn lỗi assertion nội bộ của Firebase SDK (như ID: ca9 / b815) làm gián đoạn ứng dụng
if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    const msg = String(event?.message || event?.error?.message || '');
    if (msg.includes('FIRESTORE') && msg.includes('INTERNAL ASSERTION FAILED')) {
      console.warn('[Firestore Guard] Đã bắt và xử lý an toàn assertion nội bộ của Firestore SDK:', msg);
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);

  window.addEventListener('unhandledrejection', (event) => {
    const reasonStr = String(event?.reason?.message || event?.reason || '');
    if (reasonStr.includes('FIRESTORE') && reasonStr.includes('INTERNAL ASSERTION FAILED')) {
      console.warn('[Firestore Guard] Đã bắt và xử lý an toàn rejection assertion của Firestore SDK:', reasonStr);
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
}

export const db = firestoreDb;
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

export const googleCalendarProvider = new GoogleAuthProvider();
googleCalendarProvider.addScope('https://www.googleapis.com/auth/calendar.events');
googleCalendarProvider.addScope('https://www.googleapis.com/auth/calendar.readonly');
googleCalendarProvider.setCustomParameters({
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
