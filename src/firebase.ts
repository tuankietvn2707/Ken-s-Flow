import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, browserPopupRedirectResolver, indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence, inMemoryPersistence, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAnalytics } from 'firebase/analytics';
import { prepareLocalStorageForFirestore, emergencyCleanFirestoreStorage } from './utils/storageHygiene';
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

// Khởi tạo Firestore với kiểm tra dung lượng localStorage trước khi bật persistentMultipleTabManager,
// tránh lỗi QuotaExceededError / INTERNAL ASSERTION FAILED (ID: b815) khi trình duyệt đầy bộ nhớ đệm.
const storageHygiene = prepareLocalStorageForFirestore();

let firestoreDb;
try {
  if (storageHygiene.hasHeadroom) {
    firestoreDb = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager()
      }),
    });
  } else {
    console.warn('[Firestore] localStorage headroom unavailable; falling back to memoryLocalCache to prevent QuotaExceededError.');
    firestoreDb = initializeFirestore(app, {
      localCache: memoryLocalCache(),
    });
  }
} catch (error) {
  try {
    firestoreDb = initializeFirestore(app, {
      localCache: memoryLocalCache(),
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
      if (/QuotaExceededError|setItem|b815/i.test(msg)) {
        emergencyCleanFirestoreStorage();
      }
      console.warn('[Firestore Guard] Đã bắt và xử lý an toàn assertion nội bộ của Firestore SDK:', msg);
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);

  window.addEventListener('unhandledrejection', (event) => {
    const reasonStr = String(event?.reason?.message || event?.reason || '');
    if (reasonStr.includes('FIRESTORE') && reasonStr.includes('INTERNAL ASSERTION FAILED')) {
      if (/QuotaExceededError|setItem|b815/i.test(reasonStr)) {
        emergencyCleanFirestoreStorage();
      }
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


// Caching token (ISS-12: In-memory + expiring sessionStorage instead of persistent plaintext localStorage)
let isSigningIn = false;
let inMemoryAccessToken: string | null = null;
let inMemoryTokenExpiresAt = 0;
const SESSION_TOKEN_KEY = 'tf_gcal_session_tok';
const GOOGLE_TOKEN_TTL_MS = 55 * 60 * 1000; // 55 minutes standard OAuth2 access token lifetime

const obfuscateToken = (raw: string): string => {
  try {
    return btoa(encodeURIComponent(raw));
  } catch {
    return raw;
  }
};

const deobfuscateToken = (encoded: string): string => {
  try {
    return decodeURIComponent(atob(encoded));
  } catch {
    return encoded;
  }
};

// Purge any legacy plaintext token left in localStorage
if (typeof window !== 'undefined') {
  try {
    localStorage.removeItem('google_access_token');
  } catch {}
}

export const setSigningIn = (val: boolean) => (isSigningIn = val);

export const setCachedAccessToken = (token: string | null) => {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem('google_access_token');
    } catch {}
  }

  if (token) {
    const expiresAt = Date.now() + GOOGLE_TOKEN_TTL_MS;
    inMemoryAccessToken = token;
    inMemoryTokenExpiresAt = expiresAt;
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem(
          SESSION_TOKEN_KEY,
          JSON.stringify({ v: obfuscateToken(token), exp: expiresAt })
        );
      } catch {}
    }
  } else {
    inMemoryAccessToken = null;
    inMemoryTokenExpiresAt = 0;
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.removeItem(SESSION_TOKEN_KEY);
      } catch {}
    }
  }
};

export const getCachedAccessToken = (): string | null => {
  const now = Date.now();
  if (inMemoryAccessToken && now < inMemoryTokenExpiresAt) {
    return inMemoryAccessToken;
  }
  if (typeof window !== 'undefined') {
    try {
      const raw = sessionStorage.getItem(SESSION_TOKEN_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { v?: string; exp?: number };
        if (parsed?.v && typeof parsed.exp === 'number' && now < parsed.exp) {
          const restored = deobfuscateToken(parsed.v);
          inMemoryAccessToken = restored;
          inMemoryTokenExpiresAt = parsed.exp;
          return restored;
        }
        sessionStorage.removeItem(SESSION_TOKEN_KEY);
      }
    } catch {}
  }
  inMemoryAccessToken = null;
  inMemoryTokenExpiresAt = 0;
  return null;
};

// Khởi tạo Analytics (chỉ chạy trên trình duyệt và không lỗi trong iframe)
let initializedAnalytics = null;
if (typeof window !== 'undefined' && !window.location.hash.includes('access=')) {
  try {
    initializedAnalytics = getAnalytics(app);
  } catch (err) {
    console.warn("Analytics initialization failed (this is expected in some sandboxed iframes):", err);
  }
}
export const analytics = initializedAnalytics;
