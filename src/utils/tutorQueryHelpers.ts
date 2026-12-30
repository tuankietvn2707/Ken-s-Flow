import {attempt} from '../lib/assessment';
import { ClassSession, TimeSlot } from '../types';

/**
 * Formats a local Date into YYYY-MM-DD without UTC shift.
 */
export function formatLocalDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns YYYY-MM-DD for the 1st day of the month N months ago.
 * Used to scope initial class loading so Dashboard 6-month trends and recent views remain exact
 * without fetching years of historical paid classes.
 */
export function getInitialClassesCutoffDateStr(monthsBack = 6, baseDate: Date = new Date()): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth() - monthsBack, 1);
  return formatLocalDateISO(d);
}

/**
 * Returns YYYY-MM-DD for the active-vs-archived class boundary (default 3 months ago).
 */
export function getArchiveCutoffDateStr(monthsBack = 3, baseDate: Date = new Date()): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth() - monthsBack, 1);
  return formatLocalDateISO(d);
}

/**
 * Computes Monday..Sunday YYYY-MM-DD bounds for a week containing or starting at `weekStartDate`.
 */
export function getWeekDateBounds(weekStartDate: Date): { startDateStr: string; endDateStr: string } {
  const start = new Date(
    weekStartDate.getFullYear(),
    weekStartDate.getMonth(),
    weekStartDate.getDate()
  );
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return {
    startDateStr: formatLocalDateISO(start),
    endDateStr: formatLocalDateISO(end),
  };
}

/**
 * Determines whether the current browser location belongs to a public Student/Client Portal route.
 * Anonymous Firebase Auth fallback is ONLY safe on portal routes and must NEVER run on tutor routes,
 * otherwise `signInAnonymously` can overwrite a tutor's Google/Email session in IndexedDB during reload.
 */
export function isStudentOrClientPortalRoute(
  pathname: string = typeof window !== 'undefined' ? window.location.pathname : '/',
  search: string = typeof window !== 'undefined' ? window.location.search : ''
): boolean {
  if (/^\/(shared|student|client|portal)(\/|$)/i.test(pathname)) {
    return true;
  }
  try {
    const params = new URLSearchParams(search);
    const hasTutor = Boolean(params.get('tutorId') || params.get('tutor') || params.get('uid'));
    const hasStudent = Boolean(params.get('studentId') || params.get('student') || params.get('sid'));
    return hasTutor && hasStudent;
  } catch {
    return false;
  }
}

/**
 * Checks whether a class record in memory only carries lightweight summary stubs for heavy nested blobs.
 */
export function isClassSummaryStub(cls?: ClassSession | null): boolean {
  if (!cls) return false;
  const quizIsStub =
    cls.homeworkQuiz?.length === 1 &&
    (cls.homeworkQuiz[0]?.id === 'summary_quiz' || cls.homeworkQuiz[0]?.id === 'chunked_quiz');
  const quizSubIsStub = Boolean((cls.studentQuizSubmission as { __isSummary?: boolean } | null)?.__isSummary);
  const fileSubIsStub = Boolean((cls.studentSubmission as { __isSummary?: boolean } | null)?.__isSummary);
  const fileIsStub = cls.homeworkFile?.data === 'deferred' || cls.homeworkFile?.data === 'chunked';
  const legacyTextOmitted = Boolean((cls as ClassSession & { __detailsDeferred?: boolean }).__detailsDeferred);
  return quizIsStub || quizSubIsStub || fileSubIsStub || fileIsStub || legacyTextOmitted;
}

/**
 * Strips heavy quiz/submission/attachment payloads from class docs for startup memory & localStorage cache,
 * while preserving boolean/metadata flags needed by Dashboard KPIs, Homework counts, and lists.
 */
export function toLightweightClassSummary(cls: ClassSession): ClassSession {
  const summary: ClassSession & { __detailsDeferred?: boolean } = {
    id: cls.id,
    studentId: cls.studentId,
    date: cls.date,
    topic: cls.topic,
    duration: cls.duration,
    isPaid: cls.isPaid,
    createdAt: cls.createdAt,
  };

  if (cls.assessment) summary.assessment = cls.assessment;
  if (cls.groupId !== undefined) summary.groupId = cls.groupId;
  if (cls.groupName !== undefined) summary.groupName = cls.groupName;
  if (cls.groupSessionId !== undefined) summary.groupSessionId = cls.groupSessionId;
  if (cls.type !== undefined) summary.type = cls.type;
  if (cls.unitFee !== undefined) summary.unitFee = cls.unitFee;
  if (cls.examPrice !== undefined) summary.examPrice = cls.examPrice;
  if (cls.time !== undefined) summary.time = cls.time;
  if (cls.paymentBatchId !== undefined) summary.paymentBatchId = cls.paymentBatchId;
  if (cls.isSupplementary !== undefined) summary.isSupplementary = cls.isSupplementary;
  if (cls.isHomeworkActive !== undefined) summary.isHomeworkActive = cls.isHomeworkActive;
  if (cls.isHomeworkArchived !== undefined) summary.isHomeworkArchived = cls.isHomeworkArchived;
  if (cls.homeworkArchivedAt !== undefined) summary.homeworkArchivedAt = cls.homeworkArchivedAt;
  if (cls.homework !== undefined && cls.homework.length <= 500) summary.homework = cls.homework;
  if (cls.teacherFeedback !== undefined) summary.teacherFeedback = cls.teacherFeedback;

  if (cls.homeworkFile) {
    summary.homeworkFile = {
      uploadId: cls.homeworkFile.uploadId,
      totalChunks: cls.homeworkFile.totalChunks,
      checksum: cls.homeworkFile.checksum,
      name: cls.homeworkFile.name,
      type: cls.homeworkFile.type,
      size: cls.homeworkFile.size,
      data: cls.homeworkFile.data === 'chunked' ? 'chunked' : cls.homeworkFile.data ? 'deferred' : '',
    };
  }

  if (cls.homeworkQuiz && cls.homeworkQuiz.length > 0) {
    const markerId =
      cls.homeworkQuiz.length === 1 && cls.homeworkQuiz[0]?.id === 'chunked_quiz'
        ? 'chunked_quiz'
        : 'summary_quiz';
    const first = cls.homeworkQuiz[0];
    const wasSummary = cls.homeworkQuiz.length === 1 && ['summary_quiz', 'chunked_quiz'].includes(first.id);
    const hasEssayOrAudio =
      !!attempt(cls.studentQuizSubmission?.answers).issues?.length ||
      first.needsReview ||
      cls.homeworkQuiz.some((q) => q.type === 'essay' || q.type === 'audio');
    summary.homeworkQuiz = [
      {
        ...(markerId === 'chunked_quiz' ? cls.homeworkQuiz[0] : {}),
        id: markerId,
        originalLength: wasSummary ? first.originalLength : cls.homeworkQuiz.length,
        needsReview: hasEssayOrAudio,
        questionText: '',
        type: hasEssayOrAudio ? 'essay' : 'multiple-choice',
      },
    ];
  }

  if (cls.studentQuizSubmission) {
    summary.studentQuizSubmission = {
      revision: cls.studentQuizSubmission.revision,
      answers: {},
      submittedAt: cls.studentQuizSubmission.submittedAt,
      score: cls.studentQuizSubmission.score,
      isDraft: cls.studentQuizSubmission.isDraft,
      isForceSubmitted: cls.studentQuizSubmission.isForceSubmitted,
      __isSummary: true,
    } as ClassSession['studentQuizSubmission'];
  }

  if (cls.studentSubmission) {
    summary.studentSubmission = {
      revision: cls.studentSubmission.revision,
      text: '',
      submittedAt: cls.studentSubmission.submittedAt,
      isDraft: cls.studentSubmission.isDraft,
      isForceSubmitted: cls.studentSubmission.isForceSubmitted,
      file: cls.studentSubmission.file
        ? {
            name: cls.studentSubmission.file.name,
            type: cls.studentSubmission.file.type,
            size: cls.studentSubmission.file.size,
            data: 'deferred',
          }
        : null,
      __isSummary: true,
    } as ClassSession['studentSubmission'];
  }

  if (
    cls.notes ||
    cls.strengths ||
    cls.weaknesses ||
    cls.mistakes ||
    cls.remedies ||
    cls.nextLessonPrep ||
    (cls.homework && cls.homework.length > 500)
  ) {
    summary.__detailsDeferred = true;
  }

  return summary;
}

/**
 * Merges incoming class records with existing ones by id (descending by date),
 * preserving rich detail fields (`homeworkQuiz`, resolved `homeworkFile`, `studentSubmission`)
 * that may have been loaded on-demand if the incoming snapshot only carries summary metadata.
 */
export function mergeAndSortClasses(
  baseList: ClassSession[],
  incomingList: ClassSession[]
): ClassSession[] {
  const byId = new Map<string, ClassSession>();

  for (const cls of baseList) {
    if (cls && cls.id) {
      byId.set(cls.id, cls);
    }
  }

  for (const inc of incomingList) {
    if (!inc || !inc.id) continue;
    const prev = byId.get(inc.id);
    if (!prev) {
      byId.set(inc.id, inc);
      continue;
    }

    const merged: ClassSession = { ...inc };
    const incQuizIsStub =
      inc.homeworkQuiz?.length === 1 &&
      (inc.homeworkQuiz[0]?.id === 'chunked_quiz' || inc.homeworkQuiz[0]?.id === 'summary_quiz');
    const prevQuizIsStub =
      prev.homeworkQuiz?.length === 1 &&
      (prev.homeworkQuiz[0]?.id === 'chunked_quiz' || prev.homeworkQuiz[0]?.id === 'summary_quiz');

    if (prev.homeworkQuiz && prev.homeworkQuiz.length > 0 && !prevQuizIsStub && (incQuizIsStub || !inc.homeworkQuiz)) {
      merged.homeworkQuiz = prev.homeworkQuiz;
    }
    if (
      prev.homeworkFile?.data &&
      prev.homeworkFile.data !== 'chunked' &&
      prev.homeworkFile.data !== 'deferred' &&
      (inc.homeworkFile?.data === 'chunked' || inc.homeworkFile?.data === 'deferred')
    ) {
      merged.homeworkFile = prev.homeworkFile;
    }
    if (
      prev.studentQuizSubmission &&
      prev.studentQuizSubmission.revision === inc.studentQuizSubmission?.revision &&
      prev.studentQuizSubmission.submittedAt === inc.studentQuizSubmission?.submittedAt &&
      !(prev.studentQuizSubmission as { __isSummary?: boolean }).__isSummary &&
      (inc.studentQuizSubmission as { __isSummary?: boolean } | undefined)?.__isSummary
    ) {
      merged.studentQuizSubmission = prev.studentQuizSubmission;
    }
    if (
      prev.studentSubmission &&
      prev.studentSubmission.revision === inc.studentSubmission?.revision &&
      prev.studentSubmission.submittedAt === inc.studentSubmission?.submittedAt &&
      !(prev.studentSubmission as { __isSummary?: boolean }).__isSummary &&
      (inc.studentSubmission as { __isSummary?: boolean } | undefined)?.__isSummary
    ) {
      merged.studentSubmission = prev.studentSubmission;
    }
    const incDetailsDeferred = (inc as ClassSession & { __detailsDeferred?: boolean }).__detailsDeferred;
    const prevDetailsDeferred = (prev as ClassSession & { __detailsDeferred?: boolean }).__detailsDeferred;
    if (incDetailsDeferred && !prevDetailsDeferred) {
      if (merged.notes === undefined && prev.notes !== undefined) merged.notes = prev.notes;
      if (merged.strengths === undefined && prev.strengths !== undefined) merged.strengths = prev.strengths;
      if (merged.weaknesses === undefined && prev.weaknesses !== undefined) merged.weaknesses = prev.weaknesses;
      if (merged.mistakes === undefined && prev.mistakes !== undefined) merged.mistakes = prev.mistakes;
      if (merged.remedies === undefined && prev.remedies !== undefined) merged.remedies = prev.remedies;
      if (merged.nextLessonPrep === undefined && prev.nextLessonPrep !== undefined) merged.nextLessonPrep = prev.nextLessonPrep;
      if (merged.homework === undefined && prev.homework !== undefined) merged.homework = prev.homework;
      delete (merged as ClassSession & { __detailsDeferred?: boolean }).__detailsDeferred;
    }
    byId.set(inc.id, merged);
  }

  return Array.from(byId.values()).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

/**
 * Filters booking slots cleanly by inclusive [startDateStr, endDateStr] YYYY-MM-DD bounds.
 */
export function filterSlotsByDateRange(
  slots: TimeSlot[],
  startDateStr: string,
  endDateStr: string
): TimeSlot[] {
  return slots.filter((slot) => slot.date >= startDateStr && slot.date <= endDateStr);
}

/**
 * Checks whether a Firestore query error occurred due to a missing composite index.
 */
export function isMissingIndexError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: string }).code;
  const message = String((err as { message?: string }).message || '').toLowerCase();
  return code === 'failed-precondition' || message.includes('requires an index');
}

/**
 * Monotonic token generator to ignore stale async responses when users switch items or close panels rapidly.
 */
export class RequestSequenceGuard {
  private currentSeq = 0;

  next(): number {
    this.currentSeq += 1;
    return this.currentSeq;
  }

  invalidate(): void {
    this.currentSeq += 1;
  }

  isCurrent(seq: number): boolean {
    return seq === this.currentSeq;
  }
}

/**
 * Lightweight startup milestone recorder (writes to dataset.tfPerf in dev mode only).
 */
export function recordDevStartupPerf(event: string, data: Record<string, unknown>): void {
  if (typeof document === 'undefined') return;
  try {
    const existingRaw = document.documentElement.dataset.tfPerf;
    const existing = existingRaw ? (JSON.parse(existingRaw) as Record<string, unknown>) : {};
    existing[event] = { ...data, tMs: Math.round(performance.now()) };
    document.documentElement.dataset.tfPerf = JSON.stringify(existing);
  } catch {}
}

// One index per listener. Firestore reports every matching doc as added on first delivery.
export function createClassIndex(project: (cls: ClassSession) => ClassSession = cls => cls) {
  const rows = new Map<string, ClassSession>();
  return (changes: readonly {type: string; doc: {id: string; data(): unknown}}[]) => {
    for (const {type, doc} of changes) {
      if (type === 'removed') rows.delete(doc.id);
      else rows.set(doc.id, project({...(doc.data() as ClassSession), id: doc.id}));
    }
    return Array.from(rows.values());
  };
}
