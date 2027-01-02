import {
  doc,
  onSnapshot,
  deleteField,
  setDoc,
  getDoc,
  getDocFromServer,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from '../../firebase';
import {
  BookingSystemConfig,
  DEFAULT_BOOKING_SYSTEM_CONFIG,
} from '../../types/booking';
import {
  BOOKING_CONFIGS_COLLECTION,
  LOCAL_STORAGE_CONFIG_PREFIX,
  ensureBookingAuthReady,
} from './constants';

/**
 * Lấy trực tiếp cấu hình đặt lịch từ Firestore Server qua HTTP (bỏ qua cache IndexedDB của WebView Zalo/Safari)
 */
export async function fetchBookingConfigFromServer(tutorId: string): Promise<BookingSystemConfig | null> {
  const cleanTutorId = tutorId?.trim();
  if (!cleanTutorId) return null;

  await ensureBookingAuthReady();
  const docRef2 = doc(db, `users/${cleanTutorId}/settings/booking_config`);
  const docRef1 = doc(db, BOOKING_CONFIGS_COLLECTION, cleanTutorId);

  let bestConfig: BookingSystemConfig | null = null;

  const consider = (data: any) => {
    if (!data) return;
    const cfg: BookingSystemConfig = {
      ...DEFAULT_BOOKING_SYSTEM_CONFIG,
      ...data,
      tutorId: cleanTutorId,
    };
    if (!bestConfig) {
      bestConfig = cfg;
    } else {
      const bestScore = bestConfig.updatedAt || 0;
      const newScore = cfg.updatedAt || 0;
      if (newScore >= bestScore) {
        bestConfig = cfg;
      }
    }
  };

  try {
    const snap2 = await getDocFromServer(docRef2).catch(() => getDoc(docRef2));
    if (snap2.exists()) {
      consider(snap2.data());
    }
  } catch {}

  if (!bestConfig) {
    try {
      const snap1 = await getDocFromServer(docRef1).catch(() => getDoc(docRef1));
      if (snap1.exists()) {
        consider(snap1.data());
      }
    } catch {}
  }

  if (bestConfig) {
    try {
      localStorage.setItem(`${LOCAL_STORAGE_CONFIG_PREFIX}${cleanTutorId}`, JSON.stringify(bestConfig));
    } catch {}
  }

  return bestConfig;
}

interface ConfigHubState {
  config: BookingSystemConfig | null;
  latestTimestamp: number;
  subscribers: Set<(config: BookingSystemConfig) => void>;
  unsub1: (() => void) | null;
  unsub2: (() => void) | null;
  broadcastChannel: BroadcastChannel | null;
  handleCustomEvent: ((e: Event) => void) | null;
  handleStorageEvent: ((e: StorageEvent) => void) | null;
  inFlightFetch: Promise<BookingSystemConfig | null> | null;
}

const configHubs = new Map<string, ConfigHubState>();

/**
 * Lắng nghe cấu hình hệ thống đăng ký của giáo viên theo thời gian thực (Real-time onSnapshot + Multi-subscriber Multiplexer + Cache)
 */
export function subscribeBookingSystemConfig(
  tutorId: string,
  onData: (config: BookingSystemConfig) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const cleanTutorId = tutorId?.trim();
  if (!cleanTutorId) {
    onData(DEFAULT_BOOKING_SYSTEM_CONFIG);
    return () => {};
  }

  let hub = configHubs.get(cleanTutorId);
  if (!hub) {
    hub = {
      config: null,
      latestTimestamp: 0,
      subscribers: new Set(),
      unsub1: null,
      unsub2: null,
      broadcastChannel: null,
      handleCustomEvent: null,
      handleStorageEvent: null,
      inFlightFetch: null,
    };
    configHubs.set(cleanTutorId, hub);
  }

  const emitToAll = (cfg: BookingSystemConfig, forceServerUpdate = false) => {
    if (!hub) return;
    const ts = cfg.updatedAt || 0;
    if (forceServerUpdate || ts >= hub.latestTimestamp) {
      hub.latestTimestamp = Math.max(hub.latestTimestamp, ts);
      hub.config = cfg;
      hub.subscribers.forEach((cb) => cb(cfg));
    }
  };

  if (hub.config) {
    onData(hub.config);
  } else {
    try {
      const cached = localStorage.getItem(`${LOCAL_STORAGE_CONFIG_PREFIX}${cleanTutorId}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        const resolved = { ...DEFAULT_BOOKING_SYSTEM_CONFIG, ...parsed, tutorId: cleanTutorId };
        hub.config = resolved;
        onData(resolved);
      }
    } catch (e) {
      console.warn('[BookingService] Error reading cached booking config:', e);
    }
  }

  hub.subscribers.add(onData);

  if (!hub.inFlightFetch && (!hub.config || Date.now() - (hub.config.updatedAt || 0) > 60000)) {
    hub.inFlightFetch = fetchBookingConfigFromServer(cleanTutorId)
      .then((serverCfg) => {
        if (serverCfg && hub) {
          emitToAll(serverCfg, true);
        }
        return serverCfg;
      })
      .catch(() => null)
      .finally(() => {
        if (hub) hub.inFlightFetch = null;
      });
  }

  if (!hub.unsub1) {
    const customEventHandler = (e: Event) => {
      try {
        const detail = (e as CustomEvent).detail;
        if (detail && detail.tutorId === cleanTutorId) {
          emitToAll({ ...DEFAULT_BOOKING_SYSTEM_CONFIG, ...detail, tutorId: cleanTutorId }, true);
        }
      } catch {}
    };

    const storageEventHandler = (e: StorageEvent) => {
      try {
        if (e.key === `${LOCAL_STORAGE_CONFIG_PREFIX}${cleanTutorId}` && e.newValue) {
          const parsed = JSON.parse(e.newValue);
          emitToAll({ ...DEFAULT_BOOKING_SYSTEM_CONFIG, ...parsed, tutorId: cleanTutorId });
        }
      } catch {}
    };

    window.addEventListener('tutorflow_booking_config_update', customEventHandler);
    window.addEventListener('storage', storageEventHandler);
    hub.handleCustomEvent = customEventHandler;
    hub.handleStorageEvent = storageEventHandler;

    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel('tutorflow_booking_channel');
        bc.onmessage = (event) => {
          if (event.data && event.data.tutorId === cleanTutorId) {
            emitToAll({ ...DEFAULT_BOOKING_SYSTEM_CONFIG, ...event.data, tutorId: cleanTutorId }, true);
          }
        };
        hub.broadcastChannel = bc;
      }
    } catch {}

    const docRef2 = doc(db, `users/${cleanTutorId}/settings/booking_config`);

    let snapData2: BookingSystemConfig | null = null;

    const reconcileSnaps = () => {
      if (snapData2) {
        try {
          localStorage.setItem(`${LOCAL_STORAGE_CONFIG_PREFIX}${cleanTutorId}`, JSON.stringify(snapData2));
        } catch {}
        emitToAll(snapData2, true);
      }
    };

    ensureBookingAuthReady().then(() => {
      if (!hub || hub.subscribers.size === 0) return;
      try {
        hub.unsub1 = onSnapshot(
          docRef2,
          (docSnap2) => {
            if (docSnap2.exists()) {
              const remoteData = docSnap2.data() as BookingSystemConfig;
              snapData2 = {
                ...DEFAULT_BOOKING_SYSTEM_CONFIG,
                ...remoteData,
                tutorId: cleanTutorId,
              };
              reconcileSnaps();
            }
          },
          (err) => {
            console.warn('[BookingService] onSnapshot users/settings/booking_config warning:', err);
            if (onError) onError(err);
          }
        );
      } catch {}
    });
  }

  return () => {
    const currentHub = configHubs.get(cleanTutorId);
    if (!currentHub) return;

    currentHub.subscribers.delete(onData);

    if (currentHub.subscribers.size === 0) {
      if (currentHub.handleCustomEvent) {
        window.removeEventListener('tutorflow_booking_config_update', currentHub.handleCustomEvent);
      }
      if (currentHub.handleStorageEvent) {
        window.removeEventListener('storage', currentHub.handleStorageEvent);
      }
      if (currentHub.broadcastChannel) {
        try {
          currentHub.broadcastChannel.close();
        } catch {}
      }
      if (currentHub.unsub1) {
        try {
          currentHub.unsub1();
        } catch {}
      }
      if (currentHub.unsub2) {
        try {
          currentHub.unsub2();
        } catch {}
      }
      configHubs.delete(cleanTutorId);
    }
  };
}

/**
 * Cập nhật cấu hình mở/đóng/chốt hệ thống đăng ký của giáo viên
 */
export async function updateBookingSystemConfig(
  tutorId: string,
  configUpdate: Partial<BookingSystemConfig>
): Promise<BookingSystemConfig> {
  const cleanTutorId = tutorId?.trim();
  if (!cleanTutorId) {
    throw new Error('Mã giáo viên không hợp lệ.');
  }

  let currentConfig: BookingSystemConfig = {
    ...DEFAULT_BOOKING_SYSTEM_CONFIG,
    tutorId: cleanTutorId,
  };

  try {
    const cached = localStorage.getItem(`${LOCAL_STORAGE_CONFIG_PREFIX}${cleanTutorId}`);
    if (cached) {
      currentConfig = { ...currentConfig, ...JSON.parse(cached) };
    }
  } catch {}

  const updatedConfig: BookingSystemConfig = {
    ...currentConfig,
    ...configUpdate,
    tutorId: cleanTutorId,
    updatedAt: Date.now(),
  };

  if (configUpdate.mode === 'manual_open_next' || configUpdate.mode === 'manual_open_current') {
    if (configUpdate.manualTargetWeekStartDate) updatedConfig.lastOpenedWeek = configUpdate.manualTargetWeekStartDate;
  } else if (configUpdate.mode) {
    delete updatedConfig.manualTargetWeekStartDate;
  }

  try {
    localStorage.setItem(`${LOCAL_STORAGE_CONFIG_PREFIX}${cleanTutorId}`, JSON.stringify(updatedConfig));
  } catch {}

  try {
    window.dispatchEvent(
      new CustomEvent('tutorflow_booking_config_update', {
        detail: updatedConfig,
      })
    );
  } catch {}

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel('tutorflow_booking_channel');
      channel.postMessage(updatedConfig);
      setTimeout(() => channel.close(), 200);
    }
  } catch {}

  const savePromises: Promise<any>[] = [];

  const firestoreData: any = {
    ...updatedConfig,
  };
  if (configUpdate.mode && !updatedConfig.manualTargetWeekStartDate) {
    firestoreData.manualTargetWeekStartDate = deleteField();
  }

  try {
    const docRef2 = doc(db, `users/${cleanTutorId}/settings/booking_config`);
    savePromises.push(setDoc(docRef2, firestoreData, { merge: true }));
  } catch (err) {
    console.warn('[BookingService] Lưu users/settings/booking_config lỗi:', err);
  }

  try {
    const docRef1 = doc(db, BOOKING_CONFIGS_COLLECTION, cleanTutorId);
    savePromises.push(setDoc(docRef1, firestoreData, { merge: true }).catch(() => {}));
  } catch {}

  try {
    await Promise.allSettled(savePromises);
  } catch (err) {
    console.warn('[BookingService] Lưu Firestore config gặp lỗi, đã lưu cục bộ:', err);
  }

  return updatedConfig;
}
