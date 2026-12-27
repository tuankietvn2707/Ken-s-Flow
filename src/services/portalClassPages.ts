import {
  collection, getCountFromServer, limit, onSnapshot, orderBy, query, startAfter, where,
  type Firestore, type QueryDocumentSnapshot, type Unsubscribe,
} from 'firebase/firestore';
import { compareClassesDescending, type ClassSession } from '../types';
import { createClassIndex, isMissingIndexError } from '../utils/tutorQueryHelpers';

export const PAID_PAGE_SIZE = 20;
export interface PortalPage {
  classes: ClassSession[];
  hasMore: boolean;
  loadingMore: boolean;
}

interface PaidPage {
  stop: Unsubscribe;
  rows: Map<string, ClassSession>;
  cursor?: QueryDocumentSnapshot;
  more: boolean;
  ready: boolean;
}

// Keep tuition independent of history pagination. Each paid page has its own
// live cursor. If the boundary moves, only the suffix needs new subscriptions.
export function watchPortalClasses(
  db: Firestore, tutorId: string, studentId: string,
  publish: (state: PortalPage) => void, onError: (error: unknown) => void,
) {
  const all = query(collection(db, 'users', tutorId, 'classes'), where('studentId', '==', studentId));
  const paid = query(all, where('isPaid', '==', true), orderBy('date', 'desc'));
  const unpaid = query(all, where('isPaid', '==', false));
  const pages: PaidPage[] = [];
  let mode: 'paged' | 'legacy' | 'stopped' = 'paged';
  let stopBase: Unsubscribe = () => {};
  let requested = 1;
  let outstanding: ClassSession[] | undefined;
  let expectedUnpaid: number | undefined;
  let checked = false;
  let lastPaid: ClassSession[] = [];

  function truncate(start: number) {
    for (const page of pages.splice(start)) page.stop();
  }

  function stop() {
    mode = 'stopped';
    stopBase();
    truncate(0);
  }

  function fail(error: unknown) {
    if (mode === 'stopped') return;
    if (mode === 'paged' && isMissingIndexError(error)) return legacy();
    stop();
    onError(error);
  }

  // Old documents missing date or isPaid are invisible to filtered queries.
  // Use the original student-scoped query if the partition is incomplete.
  function legacy() {
    if (mode !== 'paged') return;
    mode = 'legacy';
    stopBase();
    truncate(0);
    const update = createClassIndex();
    stopBase = onSnapshot(all, {includeMetadataChanges: true}, snap => {
      const rows = update(snap.docChanges());
      if (mode === 'legacy' && !snap.metadata.fromCache)
        publish({classes: rows.sort(compareClassesDescending), hasMore: false, loadingMore: false});
    }, fail);
  }

  function emit() {
    if (mode !== 'paged' || !outstanding || expectedUnpaid === undefined || !pages[0]?.ready) return;
    if (!checked && expectedUnpaid !== outstanding.length) return legacy();
    checked = true;
    const last = pages[pages.length - 1];
    // Keep the current form mounted while a shifted boundary is being refreshed.
    if (last.ready) lastPaid = pages.flatMap(page => Array.from(page.rows.values()));
    const merged = new Map(lastPaid.map(row => [row.id, row]));
    for (const row of outstanding) merged.set(row.id, row);
    publish({
      classes: [...merged.values()].sort(compareClassesDescending),
      hasMore: !last.ready || last.more,
      loadingMore: !last.ready,
    });
  }

  function watchPage(cursor?: QueryDocumentSnapshot) {
    const index = pages.length;
    const page: PaidPage = {stop: () => {}, rows: new Map(), more: false, ready: false};
    pages.push(page);
    const window = query(paid, ...(cursor ? [startAfter(cursor)] : []), limit(PAID_PAGE_SIZE + 1));
    page.stop = onSnapshot(window, {includeMetadataChanges: true}, snap => {
      if (mode !== 'paged' || pages[index] !== page || snap.metadata.fromCache) return;
      const docs = snap.docs.slice(0, PAID_PAGE_SIZE);
      const changed = new Set(snap.docChanges().map(c => c.doc.id));
      const rows = new Map<string, ClassSession>();
      for (const doc of docs) {
        const existing = page.rows.get(doc.id);
        rows.set(doc.id, existing && !changed.has(doc.id)
          ? existing : {...doc.data(), id: doc.id} as ClassSession);
      }
      const next = docs.at(-1);
      const moved = page.cursor?.id !== next?.id || page.cursor?.get('date') !== next?.get('date');
      page.cursor = next;
      page.rows = rows;
      page.ready = true;
      page.more = snap.size > PAID_PAGE_SIZE;
      if (moved || !page.more) truncate(index + 1);
      if (!page.more) requested = index + 1;
      if (page.more && pages.length === index + 1 && pages.length < requested) watchPage(next);
      emit();
    }, error => { if (pages[index] === page) fail(error); });
  }

  const updateUnpaid = createClassIndex();
  stopBase = onSnapshot(unpaid, {includeMetadataChanges: true}, snap => {
    if (mode !== 'paged') return;
    const rows = updateUnpaid(snap.docChanges());
    if (snap.metadata.fromCache) return;
    outstanding = rows;
    emit();
  }, fail);
  watchPage();
  Promise.all([
    getCountFromServer(all),
    getCountFromServer(query(paid, where('date', '>=', ''))),
  ]).then(([total, dated]) => {
    if (mode !== 'paged') return;
    expectedUnpaid = total.data().count - dated.data().count;
    emit();
  }).catch(error => { if (mode === 'paged') fail(error); });

  return {
    stop,
    more() {
      const last = pages.at(-1);
      if (mode !== 'paged' || !checked || !last?.ready || !last.more || !last.cursor) return;
      requested++;
      watchPage(last.cursor);
      emit();
    },
  };
}
