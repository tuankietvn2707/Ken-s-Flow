export const FAST_CACHE_KEYS = {
  students: (uid: string) => `tf_cache_${uid}_students`,
  classes: (uid: string) => `tf_cache_${uid}_classes`,
  chartClasses: (uid: string) => `tf_cache_${uid}_chart_classes`,
  groups: (uid: string) => `tf_cache_${uid}_groups`,
  transactions: (uid: string) => `tf_cache_${uid}_transactions`,
  financeHistory: (uid: string) => `tf_cache_${uid}_history`,
  goals: (uid: string) => `tf_cache_${uid}_goals`,
  salarySlips: (uid: string) => `tf_cache_${uid}_salary`,
  settings: (uid: string) => `tf_cache_${uid}_settings`,
  profile: (uid: string) => `tf_cache_${uid}_profile`,
  lastUid: 'tf_last_uid',
};

export function readFastCache<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeFastCache(key: string, data: any) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Tránh lỗi QuotaExceeded trên trình duyệt lưu lượng thấp
  }
}

export function getInitialLastUid(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(FAST_CACHE_KEYS.lastUid) || '';
}

export function deepClean(obj: any): any {
  if (obj === undefined || obj === null) return null;
  if (Array.isArray(obj)) {
    return obj.map((v) => deepClean(v));
  }
  if (typeof obj === 'object') {
    const cleaned: any = {};
    for (const [key, val] of Object.entries(obj)) {
      if (val !== undefined) {
        cleaned[key] = deepClean(val);
      }
    }
    return cleaned;
  }
  return obj;
}
