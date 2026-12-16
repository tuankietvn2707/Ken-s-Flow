export const MAX_SINGLE_CACHE_ENTRY_CHARS = 180_000;
export const MAX_TOTAL_APP_CACHE_CHARS = 900_000;
export const MAX_SLOT_CACHE_KEYS = 2;

const QUOTA_PROBE_KEY = '__tf_quota_probe__';

const PROTECTED_EXACT_KEYS = new Set<string>([
  'tf_last_uid',
  'tf_last_active_mode',
  'tutorflow_student_portal_session',
  'tutorflow_theme_settings',
  'tutorflow_student_theme_settings',
  'tutorflow_student_theme_forced_standard_v1',
  'tutorflow_payday_day',
  'tutorflow_work_checkins',
  'tutorflow_groups',
  'tutorflow_sortBy',
  'tutorflow_viewMode',
  'haptics_enabled',
  'tutorflow_sound_config',
  'tutorflow_applied_version',
  'tutorflow_dismissed_update_id',
  'tutorflow_app_update_signal',
]);

const PROTECTED_PREFIXES = ['tutorflow_onboarded_'];

const DISPOSABLE_APP_CACHE_PREFIXES = [
  'tf_cache_',
  'tutorflow_cache_',
  'gemini_tts_cache',
  'tutorflow_gcal_ai_cache_',
];

const FIRESTORE_WEBSTORAGE_PREFIXES = [
  'firestore_targets_',
  'firestore_mutations_',
  'firestore_clients_',
  'firestore_sequence_number_',
  'firestore_online_state_',
];

function resolveStorage(storage?: Storage): Storage | undefined {
  if (storage) return storage;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return undefined;
}

export function snapshotStorageKeys(storage: Storage): string[] {
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (typeof k === 'string') {
      keys.push(k);
    }
  }
  return keys;
}

export function isProtectedStorageKey(key: string): boolean {
  if (PROTECTED_EXACT_KEYS.has(key)) return true;
  return PROTECTED_PREFIXES.some((prefix) => key.startsWith(prefix));
}

export function isDisposableAppCacheKey(key: string): boolean {
  if (isProtectedStorageKey(key)) return false;
  return DISPOSABLE_APP_CACHE_PREFIXES.some((prefix) => key.startsWith(prefix));
}

export function isFirestoreWebStorageKey(key: string): boolean {
  return FIRESTORE_WEBSTORAGE_PREFIXES.some((prefix) => key.startsWith(prefix));
}

export function stripHeavyThemeData<T extends Record<string, any>>(themeObj: T): T {
  if (!themeObj || typeof themeObj !== 'object') return themeObj;
  if (!('customChristmasMusicData' in themeObj)) return themeObj;
  const cloned = { ...themeObj };
  delete cloned.customChristmasMusicData;
  return cloned;
}

export function persistThemeSettings(
  key: string,
  settings: Record<string, any>,
  storage?: Storage
): boolean {
  const target = resolveStorage(storage);
  if (!target) return false;
  try {
    const cleaned = stripHeavyThemeData(settings);
    target.setItem(key, JSON.stringify(cleaned));
    return true;
  } catch {
    return false;
  }
}

export function probeStorageHeadroom(
  storage: Storage,
  probeChars = 128 * 1024
): boolean {
  try {
    const payload = 'x'.repeat(Math.max(1, probeChars));
    storage.setItem(QUOTA_PROBE_KEY, payload);
    return true;
  } catch {
    return false;
  } finally {
    try {
      storage.removeItem(QUOTA_PROBE_KEY);
    } catch {}
  }
}

function removeKeyTracked(
  storage: Storage,
  key: string,
  removedKeys: string[]
): number {
  let len = 0;
  try {
    const raw = storage.getItem(key);
    len = raw ? raw.length : 0;
  } catch {}
  try {
    storage.removeItem(key);
    removedKeys.push(key);
    return len;
  } catch {
    return 0;
  }
}

function cleanHeavyThemeField(storage: Storage): number {
  let freed = 0;
  for (const themeKey of ['tutorflow_theme_settings', 'tutorflow_student_theme_settings']) {
    try {
      const raw = storage.getItem(themeKey);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && 'customChristmasMusicData' in parsed) {
        const cleaned = stripHeavyThemeData(parsed);
        const nextRaw = JSON.stringify(cleaned);
        storage.setItem(themeKey, nextRaw);
        freed += Math.max(0, raw.length - nextRaw.length);
      }
    } catch {}
  }
  return freed;
}

export function prepareLocalStorageForFirestore(storage?: Storage): {
  hasHeadroom: boolean;
  removedKeys: string[];
  freedChars: number;
} {
  const target = resolveStorage(storage);
  if (!target) {
    return { hasHeadroom: false, removedKeys: [], freedChars: 0 };
  }

  const removedKeys: string[] = [];
  let freedChars = 0;

  // Tier 1: Always-safe hygiene
  const initialKeys = snapshotStorageKeys(target);

  for (const key of initialKeys) {
    if (key.startsWith('gemini_tts_cache') || key.startsWith('tf_cache_quiz_')) {
      freedChars += removeKeyTracked(target, key, removedKeys);
    }
  }

  freedChars += cleanHeavyThemeField(target);

  const afterBaseKeys = snapshotStorageKeys(target);
  const slotKeys: string[] = [];
  const remainingCacheEntries: { key: string; len: number }[] = [];

  for (const key of afterBaseKeys) {
    if (!isDisposableAppCacheKey(key)) continue;
    let len = 0;
    try {
      len = target.getItem(key)?.length || 0;
    } catch {}

    if (len > MAX_SINGLE_CACHE_ENTRY_CHARS) {
      freedChars += removeKeyTracked(target, key, removedKeys);
      continue;
    }

    if (key.startsWith('tutorflow_cache_slots_')) {
      slotKeys.push(key);
    }
    remainingCacheEntries.push({ key, len });
  }

  if (slotKeys.length > MAX_SLOT_CACHE_KEYS) {
    const excessCount = slotKeys.length - MAX_SLOT_CACHE_KEYS;
    for (let i = 0; i < excessCount; i++) {
      const slotKey = slotKeys[i];
      freedChars += removeKeyTracked(target, slotKey, removedKeys);
      const idx = remainingCacheEntries.findIndex((e) => e.key === slotKey);
      if (idx !== -1) remainingCacheEntries.splice(idx, 1);
    }
  }

  let totalAppCacheChars = remainingCacheEntries.reduce((sum, e) => sum + e.len, 0);
  if (totalAppCacheChars > MAX_TOTAL_APP_CACHE_CHARS) {
    const sortedBySizeDesc = [...remainingCacheEntries].sort((a, b) => b.len - a.len);
    for (const entry of sortedBySizeDesc) {
      if (totalAppCacheChars <= MAX_TOTAL_APP_CACHE_CHARS) break;
      freedChars += removeKeyTracked(target, entry.key, removedKeys);
      totalAppCacheChars -= entry.len;
    }
  }

  if (probeStorageHeadroom(target, 128 * 1024)) {
    return { hasHeadroom: true, removedKeys, freedChars };
  }

  // Tier 2: Aggressive app cache eviction
  const tier2Keys = snapshotStorageKeys(target);
  for (const key of tier2Keys) {
    if (isDisposableAppCacheKey(key)) {
      freedChars += removeKeyTracked(target, key, removedKeys);
    }
  }

  if (probeStorageHeadroom(target, 128 * 1024)) {
    return { hasHeadroom: true, removedKeys, freedChars };
  }

  // Tier 3: Emergency Firestore WebStorage cleanup when quota is still exhausted
  const tier3Keys = snapshotStorageKeys(target);
  for (const key of tier3Keys) {
    if (isFirestoreWebStorageKey(key)) {
      freedChars += removeKeyTracked(target, key, removedKeys);
    }
  }

  const hasHeadroom = probeStorageHeadroom(target, 64 * 1024);
  return { hasHeadroom, removedKeys, freedChars };
}

export function emergencyCleanFirestoreStorage(storage?: Storage): {
  removedKeys: string[];
  freedChars: number;
} {
  const target = resolveStorage(storage);
  if (!target) {
    return { removedKeys: [], freedChars: 0 };
  }

  const removedKeys: string[] = [];
  let freedChars = 0;

  freedChars += cleanHeavyThemeField(target);

  const keys = snapshotStorageKeys(target);
  for (const key of keys) {
    if (isDisposableAppCacheKey(key) || isFirestoreWebStorageKey(key)) {
      freedChars += removeKeyTracked(target, key, removedKeys);
    }
  }

  return { removedKeys, freedChars };
}

export function pruneCacheKeysByPrefix(
  prefix: string,
  keepKey: string,
  maxKeep = 1,
  storage?: Storage
): void {
  const target = resolveStorage(storage);
  if (!target) return;

  const matchingOtherKeys = snapshotStorageKeys(target).filter(
    (k) => k.startsWith(prefix) && k !== keepKey && !isProtectedStorageKey(k)
  );
  const maxOthers = Math.max(0, maxKeep - 1);
  if (matchingOtherKeys.length <= maxOthers) return;

  const toRemoveCount = matchingOtherKeys.length - maxOthers;
  for (let i = 0; i < toRemoveCount; i++) {
    try {
      target.removeItem(matchingOtherKeys[i]);
    } catch {}
  }
}

export function safeSetCacheItem(
  key: string,
  serializedValue: string,
  options?: { maxChars?: number; storage?: Storage }
): boolean {
  const target = resolveStorage(options?.storage);
  if (!target) return false;

  const maxChars = options?.maxChars ?? MAX_SINGLE_CACHE_ENTRY_CHARS;
  if (serializedValue.length > maxChars) {
    try {
      target.removeItem(key);
    } catch {}
    return false;
  }

  const getDisposableOthers = () => {
    const others: { key: string; len: number }[] = [];
    let total = 0;
    for (const k of snapshotStorageKeys(target)) {
      if (k === key || !isDisposableAppCacheKey(k)) continue;
      let len = 0;
      try {
        len = target.getItem(k)?.length || 0;
      } catch {}
      total += len;
      others.push({ key: k, len });
    }
    return { others, total };
  };

  let { others, total } = getDisposableOthers();
  if (total + serializedValue.length > MAX_TOTAL_APP_CACHE_CHARS) {
    others.sort((a, b) => b.len - a.len);
    for (const entry of others) {
      if (total + serializedValue.length <= MAX_TOTAL_APP_CACHE_CHARS) break;
      try {
        target.removeItem(entry.key);
        total -= entry.len;
      } catch {}
    }
    if (total + serializedValue.length > MAX_TOTAL_APP_CACHE_CHARS) {
      return false;
    }
  }

  try {
    target.setItem(key, serializedValue);
    return true;
  } catch {
    // Evict other disposable cache keys once and retry
    const retryInfo = getDisposableOthers();
    for (const entry of retryInfo.others) {
      try {
        target.removeItem(entry.key);
      } catch {}
    }
    try {
      target.setItem(key, serializedValue);
      return true;
    } catch {
      return false;
    }
  }
}
