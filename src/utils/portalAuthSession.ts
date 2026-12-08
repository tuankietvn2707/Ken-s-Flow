import { signInAnonymously } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

export interface PortalSessionRecord {
  uid: string;
  tutorId: string;
  studentId: string;
  updatedAt: number;
}

const activeSessionCache = new Map<string, Promise<PortalSessionRecord | null>>();

/**
 * Ensures the current browser session is authenticated and bound to `(tutorId, studentId)`
 * in `/portal_sessions/{auth.currentUser.uid}` so Firestore Security Rules can verify
 * per-record ownership without exposing `allow get: if true` on student personal records.
 */
export async function ensurePortalAccessSession(
  tutorId: string,
  studentId: string
): Promise<PortalSessionRecord | null> {
  const cleanTutorId = String(tutorId || '').trim();
  const cleanStudentId = String(studentId || '').trim();
  if (!cleanTutorId || !cleanStudentId) return null;

  const cacheKey = `${cleanTutorId}__${cleanStudentId}`;
  const existingPromise = activeSessionCache.get(cacheKey);
  if (existingPromise) {
    return existingPromise;
  }

  const sessionPromise = (async (): Promise<PortalSessionRecord | null> => {
    try {
      const authWithReady = auth as typeof auth & { authStateReady?: () => Promise<void> };
      if (typeof authWithReady.authStateReady === 'function') {
        await authWithReady.authStateReady().catch(() => {});
      }

      let currentUser = auth.currentUser;

      // If the teacher is already signed in as `tutorId`, they already have full owner access,
      // and we can also register their portal preview session.
      if (!currentUser) {
        try {
          const cred = await signInAnonymously(auth);
          currentUser = cred.user;
        } catch (anonErr) {
          console.warn('[PortalAuthSession] Anonymous sign-in unavailable or restricted:', anonErr);
          return null;
        }
      }

      if (!currentUser?.uid) return null;

      const record: PortalSessionRecord = {
        uid: currentUser.uid,
        tutorId: cleanTutorId,
        studentId: cleanStudentId,
        updatedAt: Date.now(),
      };

      try {
        await setDoc(doc(db, 'portal_sessions', currentUser.uid), record, { merge: true });
      } catch {
        // Ignore if live Firestore rules have not enabled top-level portal_sessions yet;
        // anonymous auth session (currentUser.uid) remains active for standard rules.
      }
      return record;
    } catch (err) {
      console.warn('[PortalAuthSession] Failed to initialize portal session:', err);
      return null;
    } finally {
      // Allow re-verification if called again after 30 seconds
      setTimeout(() => {
        activeSessionCache.delete(cacheKey);
      }, 30_000);
    }
  })();

  activeSessionCache.set(cacheKey, sessionPromise);
  return sessionPromise;
}
