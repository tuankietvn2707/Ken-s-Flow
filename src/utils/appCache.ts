import type { Student } from '../types';
import { safeSetCacheItem } from './storageHygiene';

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
    safeSetCacheItem(key, JSON.stringify(data));
  } catch {
    // Tránh lỗi QuotaExceeded trên trình duyệt lưu lượng thấp
  }
}

export function sanitizeStudentForCache(student: Student): Student {
  if (!student || typeof student !== 'object') return student;
  const cloned: Student = { ...student };

  if (
    typeof cloned.avatar === 'string' &&
    cloned.avatar.startsWith('data:') &&
    cloned.avatar.length > 30_000
  ) {
    delete cloned.avatar;
  }

  if (Array.isArray(cloned.curriculums)) {
    cloned.curriculums = cloned.curriculums.map((curr) => {
      if (!curr || typeof curr !== 'object') return curr;
      const nextCurr = { ...curr };
      if (
        typeof nextCurr.coverImage === 'string' &&
        nextCurr.coverImage.startsWith('data:') &&
        nextCurr.coverImage.length > 20_000
      ) {
        delete nextCurr.coverImage;
      }
      if (nextCurr.file && typeof nextCurr.file === 'object') {
        nextCurr.file = {
          name: nextCurr.file.name,
          type: nextCurr.file.type,
          size: nextCurr.file.size,
        };
      }
      return nextCurr;
    });
  }

  return cloned;
}

export function sanitizeStudentsForCache(students: Student[]): Student[] {
  return students.map((s) => sanitizeStudentForCache(s));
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
