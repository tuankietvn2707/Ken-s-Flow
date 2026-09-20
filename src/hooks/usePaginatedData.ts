import { useState, useEffect, useCallback, useRef } from 'react';
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  getDocs,
  QueryConstraint,
  QueryDocumentSnapshot,
  DocumentData,
} from 'firebase/firestore';
import { db } from '../firebase';

export type TimeRangeFilter = '3months' | '6months' | 'thisYear' | 'all';

export interface UsePaginatedDataOptions<T> {
  collectionPath: string;
  pageSize?: number;
  dateField?: string;
  defaultTimeRange?: TimeRangeFilter;
  additionalConstraints?: QueryConstraint[];
  transform?: (doc: QueryDocumentSnapshot<DocumentData>) => T;
  cacheTimeMs?: number; // Thời gian giữ cache trong bộ nhớ (mặc định 3 phút)
}

export interface UsePaginatedDataResult<T> {
  data: T[];
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  error: Error | null;
  timeRange: TimeRangeFilter;
  setTimeRange: (range: TimeRangeFilter) => void;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
}

// Bộ nhớ đệm Memory Cache cấp module (sống theo phiên làm việc)
interface CacheEntry<T> {
  data: T[];
  lastVisible: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
  timestamp: number;
}
const memoryCache = new Map<string, CacheEntry<any>>();

/**
 * Tính toán mốc thời gian YYYY-MM-DD dựa trên bộ lọc
 */
export function getStartDateForFilter(filter: TimeRangeFilter): string | null {
  const now = new Date();
  if (filter === '3months') {
    const d = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
    return d.toISOString().split('T')[0];
  }
  if (filter === '6months') {
    const d = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
    return d.toISOString().split('T')[0];
  }
  if (filter === 'thisYear') {
    return `${now.getFullYear()}-01-01`;
  }
  return null; // 'all' -> không giới hạn mốc ngày bắt đầu
}

/**
 * Custom Hook: usePaginatedData
 * Triển khai Cursor-based Pagination (startAfter) + In-memory Stale Cache + Date Range Filter
 */
export function usePaginatedData<T extends { id: string }>({
  collectionPath,
  pageSize = 25,
  dateField = 'date',
  defaultTimeRange = '3months',
  additionalConstraints = [],
  transform,
  cacheTimeMs = 3 * 60 * 1000, // 3 phút
}: UsePaginatedDataOptions<T>): UsePaginatedDataResult<T> {
  const [data, setData] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const [timeRange, setTimeRange] = useState<TimeRangeFilter>(defaultTimeRange);

  // Lưu trữ con trỏ Cursor của document cuối cùng để phân trang
  const lastVisibleRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);

  // Tạo cache key độc nhất theo path + timeRange
  const cacheKey = `${collectionPath}__${timeRange}__${pageSize}`;

  // Xây dựng các QueryConstraint theo bộ lọc
  const buildConstraints = useCallback(
    (cursorDoc?: QueryDocumentSnapshot<DocumentData> | null): QueryConstraint[] => {
      const constraints: QueryConstraint[] = [...additionalConstraints];
      const startDate = getStartDateForFilter(timeRange);

      if (startDate) {
        constraints.push(where(dateField, '>=', startDate));
      }

      constraints.push(orderBy(dateField, 'desc'));

      if (cursorDoc) {
        constraints.push(startAfter(cursorDoc));
      }

      constraints.push(limit(pageSize));
      return constraints;
    },
    [additionalConstraints, dateField, pageSize, timeRange]
  );

  // Hàm tải dữ liệu trang đầu tiên
  const fetchData = useCallback(
    async (ignoreCache = false) => {
      if (!collectionPath) return;

      // Kiểm tra Memory Cache trước khi gọi Firestore
      const cached = memoryCache.get(cacheKey);
      const isFresh = cached && Date.now() - cached.timestamp < cacheTimeMs;

      if (!ignoreCache && isFresh && cached) {
        setData(cached.data);
        lastVisibleRef.current = cached.lastVisible;
        setHasMore(cached.hasMore);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const colRef = collection(db, collectionPath);
        const q = query(colRef, ...buildConstraints(null));
        const snapshot = await getDocs(q);

        const items: T[] = snapshot.docs.map((docSnap) => {
          if (transform) {
            return transform(docSnap);
          }
          return { id: docSnap.id, ...(docSnap.data() as any) } as T;
        });

        const newLastVisible = snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null;
        const moreAvailable = snapshot.docs.length >= pageSize;

        lastVisibleRef.current = newLastVisible;
        setHasMore(moreAvailable);
        setData(items);

        // Lưu vào Memory Cache
        memoryCache.set(cacheKey, {
          data: items,
          lastVisible: newLastVisible,
          hasMore: moreAvailable,
          timestamp: Date.now(),
        });
      } catch (err: any) {
        console.error(`[usePaginatedData] Lỗi truy vấn tại ${collectionPath}:`, err);
        setError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setIsLoading(false);
      }
    },
    [buildConstraints, cacheKey, cacheTimeMs, collectionPath, pageSize, transform]
  );

  // Hàm tải tiếp trang sau (Cursor-based loadMore)
  const loadMore = useCallback(async () => {
    if (isLoading || isLoadingMore || !hasMore || !lastVisibleRef.current || !collectionPath) {
      return;
    }

    setIsLoadingMore(true);
    setError(null);

    try {
      const colRef = collection(db, collectionPath);
      const q = query(colRef, ...buildConstraints(lastVisibleRef.current));
      const snapshot = await getDocs(q);

      const nextItems: T[] = snapshot.docs.map((docSnap) => {
        if (transform) {
          return transform(docSnap);
        }
        return { id: docSnap.id, ...(docSnap.data() as any) } as T;
      });

      const newLastVisible = snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null;
      const moreAvailable = snapshot.docs.length >= pageSize;

      lastVisibleRef.current = newLastVisible;
      setHasMore(moreAvailable);

      setData((prev) => {
        const updated = [...prev, ...nextItems];
        // Cập nhật lại cache hiện tại
        memoryCache.set(cacheKey, {
          data: updated,
          lastVisible: newLastVisible,
          hasMore: moreAvailable,
          timestamp: Date.now(),
        });
        return updated;
      });
    } catch (err: any) {
      console.error(`[usePaginatedData] Lỗi khi loadMore tại ${collectionPath}:`, err);
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsLoadingMore(false);
    }
  }, [buildConstraints, cacheKey, collectionPath, hasMore, isLoading, isLoadingMore, pageSize, transform]);

  // Làm mới bỏ qua cache
  const refresh = useCallback(async () => {
    lastVisibleRef.current = null;
    await fetchData(true);
  }, [fetchData]);

  // Tự động tải lại khi đổi timeRange hoặc collectionPath
  useEffect(() => {
    lastVisibleRef.current = null;
    fetchData();
  }, [fetchData]);

  return {
    data,
    isLoading,
    isLoadingMore,
    hasMore,
    error,
    timeRange,
    setTimeRange,
    loadMore,
    refresh,
  };
}
