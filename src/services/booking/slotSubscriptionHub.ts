import {
  collection,
  query,
  where,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from '../../firebase';
import { TimeSlot } from '../../types/booking';
import { TIME_SLOTS_COLLECTION, ensureBookingAuthReady } from './constants';
import {
  fetchTimeSlotsFromServer,
  isTimeSlotsDateIndexKnownMissing,
  markTimeSlotsDateIndexMissing,
} from './slotManagement';
import { filterSlotsByDateRange, isMissingIndexError } from '../../utils/tutorQueryHelpers';
import { pruneCacheKeysByPrefix, safeSetCacheItem } from '../../utils/storageHygiene';

interface SlotHubState {
  slots: TimeSlot[] | null;
  lastFetchTime: number;
  subscribers: Set<(slots: TimeSlot[]) => void>;
  unsubFirestore: (() => void) | null;
  inFlightFetch: Promise<TimeSlot[]> | null;
}

const slotHubs = new Map<string, SlotHubState>();

/**
 * Lắng nghe toàn bộ danh sách slot của giáo viên theo thời gian thực (Real-time onSnapshot + Multi-subscriber Multiplexer + Cache)
 */
export function subscribeTimeSlotsByTutor(
  tutorId: string,
  onData: (slots: TimeSlot[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const cleanTutorId = tutorId?.trim();
  if (!cleanTutorId) {
    onData([]);
    return () => {};
  }

  let hub = slotHubs.get(cleanTutorId);
  if (!hub) {
    hub = {
      slots: null,
      lastFetchTime: 0,
      subscribers: new Set(),
      unsubFirestore: null,
      inFlightFetch: null,
    };
    slotHubs.set(cleanTutorId, hub);
  }

  if (hub.slots && hub.slots.length > 0) {
    onData(hub.slots);
  } else {
    try {
      const cached = localStorage.getItem(`tutorflow_cache_slots_${cleanTutorId}`);
      if (cached) {
        const parsed = JSON.parse(cached) as TimeSlot[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          hub.slots = parsed;
          onData(parsed);
        }
      }
    } catch {}
  }

  hub.subscribers.add(onData);

  const now = Date.now();
  if (!hub.slots || now - hub.lastFetchTime > 60000) {
    if (!hub.inFlightFetch) {
      hub.inFlightFetch = fetchTimeSlotsFromServer(cleanTutorId)
        .then((serverSlots) => {
          if (serverSlots && serverSlots.length > 0 && hub) {
            hub.slots = serverSlots;
            hub.lastFetchTime = Date.now();
            const fullKey = `tutorflow_cache_slots_${cleanTutorId}`;
            pruneCacheKeysByPrefix('tutorflow_cache_slots_', fullKey, 2);
            safeSetCacheItem(fullKey, JSON.stringify(serverSlots));
            hub.subscribers.forEach((cb) => cb(serverSlots));
          }
          return serverSlots;
        })
        .catch((err) => {
          console.warn('[BookingService] Server fallback warning:', err);
          return [];
        })
        .finally(() => {
          if (hub) hub.inFlightFetch = null;
        });
    }
  }

  if (!hub.unsubFirestore) {
    ensureBookingAuthReady().then(() => {
      if (!hub || hub.subscribers.size === 0 || hub.unsubFirestore) return;
      const q = query(
        collection(db, TIME_SLOTS_COLLECTION),
        where('tutorId', '==', cleanTutorId)
      );

      hub.unsubFirestore = onSnapshot(
        q,
        (snapshot) => {
          const slots: TimeSlot[] = [];
          snapshot.forEach((docSnap) => {
            slots.push({ id: docSnap.id, ...(docSnap.data() as Omit<TimeSlot, 'id'>) });
          });

          slots.sort((a, b) => {
            if (a.date !== b.date) return a.date.localeCompare(b.date);
            return a.startTime.localeCompare(b.startTime);
          });

          if (hub) {
            hub.slots = slots;
            hub.lastFetchTime = Date.now();
            const fullKey = `tutorflow_cache_slots_${cleanTutorId}`;
            pruneCacheKeysByPrefix('tutorflow_cache_slots_', fullKey, 2);
            safeSetCacheItem(fullKey, JSON.stringify(slots));
            hub.subscribers.forEach((cb) => cb(slots));
          }
        },
        (err) => {
          console.error('[BookingService] Lỗi onSnapshot danh sách slots:', err);
          if (onError) onError(err);
        }
      );
    });
  }

  return () => {
    const currentHub = slotHubs.get(cleanTutorId);
    if (!currentHub) return;

    currentHub.subscribers.delete(onData);

    if (currentHub.subscribers.size === 0) {
      if (currentHub.unsubFirestore) {
        try {
          currentHub.unsubFirestore();
        } catch {}
        currentHub.unsubFirestore = null;
      }
      slotHubs.delete(cleanTutorId);
    }
  };
}

/**
 * Lắng nghe danh sách slot của giáo viên theo đúng khoảng ngày [startDateStr, endDateStr]
 * (tránh tải toàn bộ lịch sử slot các tuần/tháng trước). Tự động fallback nếu thiếu index Firestore.
 */
export function subscribeTimeSlotsByDateRange(
  tutorId: string,
  startDateStr: string,
  endDateStr: string,
  onData: (slots: TimeSlot[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const cleanTutorId = tutorId?.trim();
  if (!cleanTutorId || !startDateStr || !endDateStr) {
    onData([]);
    return () => {};
  }

  const hubKey = `${cleanTutorId}__${startDateStr}__${endDateStr}`;
  const cacheStorageKey = `tutorflow_cache_slots_${cleanTutorId}_${startDateStr}_${endDateStr}`;

  let hub = slotHubs.get(hubKey);
  if (!hub) {
    hub = {
      slots: null,
      lastFetchTime: 0,
      subscribers: new Set(),
      unsubFirestore: null,
      inFlightFetch: null,
    };
    slotHubs.set(hubKey, hub);
  }

  if (hub.slots) {
    onData(hub.slots);
  } else {
    try {
      const cached = localStorage.getItem(cacheStorageKey);
      if (cached) {
        const parsed = JSON.parse(cached) as TimeSlot[];
        if (Array.isArray(parsed)) {
          hub.slots = parsed;
          onData(parsed);
        }
      }
    } catch {}
  }

  hub.subscribers.add(onData);

  const now = Date.now();
  if (!hub.slots || now - hub.lastFetchTime > 60000) {
    if (!hub.inFlightFetch) {
      hub.inFlightFetch = fetchTimeSlotsFromServer(cleanTutorId, startDateStr, endDateStr)
        .then((serverSlots) => {
          const activeHub = slotHubs.get(hubKey);
          if (activeHub) {
            activeHub.slots = serverSlots;
            activeHub.lastFetchTime = Date.now();
            pruneCacheKeysByPrefix('tutorflow_cache_slots_', cacheStorageKey, 2);
            safeSetCacheItem(cacheStorageKey, JSON.stringify(serverSlots));
            activeHub.subscribers.forEach((cb) => cb(serverSlots));
          }
          return serverSlots;
        })
        .catch((err) => {
          console.warn('[BookingService] Ranged server fallback warning:', err);
          return [];
        })
        .finally(() => {
          const activeHub = slotHubs.get(hubKey);
          if (activeHub) activeHub.inFlightFetch = null;
        });
    }
  }

  const attachSnapshot = (useClientFilterFallback: boolean) => {
    const activeHub = slotHubs.get(hubKey);
    if (!activeHub || activeHub.subscribers.size === 0 || activeHub.unsubFirestore) return;

    const slotsCol = collection(db, TIME_SLOTS_COLLECTION);
    const q = useClientFilterFallback
      ? query(slotsCol, where('tutorId', '==', cleanTutorId))
      : query(
          slotsCol,
          where('tutorId', '==', cleanTutorId),
          where('date', '>=', startDateStr),
          where('date', '<=', endDateStr)
        );

    activeHub.unsubFirestore = onSnapshot(
      q,
      (snapshot) => {
        const rawSlots: TimeSlot[] = [];
        snapshot.forEach((docSnap) => {
          rawSlots.push({ id: docSnap.id, ...(docSnap.data() as Omit<TimeSlot, 'id'>) });
        });
        const scoped = useClientFilterFallback
          ? filterSlotsByDateRange(rawSlots, startDateStr, endDateStr)
          : rawSlots;
        scoped.sort((a, b) => {
          if (a.date !== b.date) return a.date.localeCompare(b.date);
          return a.startTime.localeCompare(b.startTime);
        });

        const currentHub = slotHubs.get(hubKey);
        if (currentHub) {
          currentHub.slots = scoped;
          currentHub.lastFetchTime = Date.now();
          pruneCacheKeysByPrefix('tutorflow_cache_slots_', cacheStorageKey, 2);
          safeSetCacheItem(cacheStorageKey, JSON.stringify(scoped));
          currentHub.subscribers.forEach((cb) => cb(scoped));
        }
      },
      (err) => {
        if (!useClientFilterFallback && isMissingIndexError(err)) {
          markTimeSlotsDateIndexMissing();
          const currentHub = slotHubs.get(hubKey);
          if (currentHub) {
            if (currentHub.unsubFirestore) {
              try {
                currentHub.unsubFirestore();
              } catch {}
              currentHub.unsubFirestore = null;
            }
            attachSnapshot(true);
          }
          return;
        }
        console.error('[BookingService] Lỗi onSnapshot slots theo khoảng ngày:', err);
        if (onError) onError(err);
      }
    );
  };

  if (!hub.unsubFirestore) {
    ensureBookingAuthReady().then(() => {
      attachSnapshot(isTimeSlotsDateIndexKnownMissing());
    });
  }

  return () => {
    const currentHub = slotHubs.get(hubKey);
    if (!currentHub) return;

    currentHub.subscribers.delete(onData);

    if (currentHub.subscribers.size === 0) {
      if (currentHub.unsubFirestore) {
        try {
          currentHub.unsubFirestore();
        } catch {}
        currentHub.unsubFirestore = null;
      }
      slotHubs.delete(hubKey);
    }
  };
}
