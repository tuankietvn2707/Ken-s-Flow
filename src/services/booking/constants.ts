import { signInAnonymously } from 'firebase/auth';
import { auth } from '../../firebase';

export const TIME_SLOTS_COLLECTION = 'time_slots';
export const TIME_SLOT_DAYS_COLLECTION = 'time_slot_days';
export const BOOKING_CONFIGS_COLLECTION = 'booking_configs';
export const LOCAL_STORAGE_CONFIG_PREFIX = 'tutorflow_booking_config_';

export async function ensureBookingAuthReady(): Promise<void> {
  if (auth.currentUser) return;
  try {
    await signInAnonymously(auth);
  } catch {
    // Fallback if offline or restricted
  }
}
