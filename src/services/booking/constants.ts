import { signInAnonymously } from 'firebase/auth';
import { auth } from '../../firebase';
import { isStudentOrClientPortalRoute } from '../../utils/tutorQueryHelpers';

export const TIME_SLOTS_COLLECTION = 'time_slots';
export const TIME_SLOT_DAYS_COLLECTION = 'time_slot_days';
export const BOOKING_CONFIGS_COLLECTION = 'booking_configs';
export const LOCAL_STORAGE_CONFIG_PREFIX = 'tutorflow_booking_config_';

let inFlightAuthReadyPromise: Promise<void> | null = null;

export async function ensureBookingAuthReady(): Promise<void> {
  if (auth.currentUser) return;
  if (inFlightAuthReadyPromise) return inFlightAuthReadyPromise;

  inFlightAuthReadyPromise = (async () => {
    try {
      const authWithReady = auth as typeof auth & { authStateReady?: () => Promise<void> };
      if (typeof authWithReady.authStateReady === 'function') {
        await authWithReady.authStateReady();
      }
      if (auth.currentUser) return;

      // Only fall back to anonymous auth inside Student/Client Portal routes so a slow reload
      // on a Tutor route (e.g. /booking) never overwrites the tutor's real session with an anonymous UID.
      if (isStudentOrClientPortalRoute()) {
        await signInAnonymously(auth);
      }
    } catch {
      // Fallback if offline or restricted
    } finally {
      inFlightAuthReadyPromise = null;
    }
  })();

  return inFlightAuthReadyPromise;
}
