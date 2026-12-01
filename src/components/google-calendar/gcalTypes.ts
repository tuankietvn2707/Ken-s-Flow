import type { Student, StudentGroup } from '../../types.js';

export interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  colorId?: string;
  start: {
    dateTime?: string;
    date?: string;
  };
  end: {
    dateTime?: string;
    date?: string;
  };
  htmlLink: string;
}

export interface WeekDayInfo {
  short: string;
  full: string;
  dateDisplay: string;
  dayNumber: string;
  monthNumber: string;
  isoDate: string;
  isToday: boolean;
}

export type CalendarMatchSource = 'exact' | 'smart_group' | 'smart_student' | 'ai' | 'manual';

export interface CalendarAiMatch {
  eventId: string;
  matchType: 'group' | 'student' | 'none';
  targetId: string | null;
  confidence: number;
  reason?: string;
}

export interface SmartCalendarMatchResult {
  matchedGroup: StudentGroup | null;
  matchedStudent: Student | null;
  matchedStudents: Student[];
  confidence: number;
  matchSource: CalendarMatchSource | null;
  reason: string;
  needsAi: boolean;
}

export interface SmartMatchOptions {
  tutorName?: string;
}

const GENERIC_GROUP_WORDS = new Set([
  'nhom',
  'lop',
  'hoc',
  'group',
  'class',
  'team',
  'buoi',
  'ca',
  'va',
  'and',
  'with',
  'cung',
  'chung',
]);

const GENERIC_NAME_WORDS = new Set([
  'nguyen',
  'tran',
  'le',
  'pham',
  'huynh',
  'hoang',
  'phan',
  'vu',
  'vo',
  'dang',
  'bui',
  'do',
  'ho',
  'ngo',
  'duong',
  'ly',
  'truong',
  'thi',
  'van',
  'minh',
  'hoang',
  'gia',
  'ngoc',
  'anh',
]);

const PERSONAL_CHORE_KEYWORDS = [
  'truc nhat',
  'nhat la',
  'lau nha',
  'quet nha',
  'rua chen',
  'don dep',
  'don phong',
  'cong viec',
  'phong hop',
  'hop giao ban',
  'kham benh',
  'nha si',
  'sinh nhat',
  'di cho',
  'nau an',
  'tap the duc',
  'nghi le',
  'du lich',
  'viec nha',
];

const TEACHING_CONTEXT_KEYWORDS = [
  'english',
  'lesson',
  'tieng anh',
  'gia su',
  'kem',
  'ielts',
  'toeic',
  'toefl',
  'speaking',
  'grammar',
  'listening',
  'reading',
  'writing',
  'buoi hoc',
  'lop hoc',
  'on tap',
  'luyen de',
  'giao tiep',
  'phan xa',
];

export const normalizeCalendarStr = (str: string): string =>
  String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/đ/g, 'd');

/**
 * Normalize punctuation/separators (&, +, -, /, ,, :) into spaces for robust word-boundary matching.
 */
function normalizeForTokenMatching(str: string): string {
  return normalizeCalendarStr(str)
    .replace(/[&+\-_/|,.;:()[\]{}!?'"~`@#^*=<>\\]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getEventSummaryText(
  summaryOrEvent?: string | Pick<CalendarEvent, 'summary' | 'description' | 'location'> | null
): string {
  if (!summaryOrEvent) return '';
  if (typeof summaryOrEvent === 'string') return summaryOrEvent;
  return summaryOrEvent.summary || '';
}

function getEventExtraText(
  summaryOrEvent?: string | Pick<CalendarEvent, 'summary' | 'description' | 'location'> | null
): string {
  if (!summaryOrEvent || typeof summaryOrEvent === 'string') return '';
  return [summaryOrEvent.description, summaryOrEvent.location].filter(Boolean).join(' ');
}

function getEventSearchableText(
  summaryOrEvent?: string | Pick<CalendarEvent, 'summary' | 'description' | 'location'> | null
): string {
  if (!summaryOrEvent) return '';
  if (typeof summaryOrEvent === 'string') return summaryOrEvent;
  return [summaryOrEvent.summary, summaryOrEvent.description, summaryOrEvent.location]
    .filter(Boolean)
    .join(' ');
}

function stripTutorSelfNamePhrases(rawText: string, tutorName?: string): string {
  if (!rawText) return '';
  let cleaned = normalizeForTokenMatching(rawText);
  if (!tutorName) return cleaned;
  const normTutor = normalizeForTokenMatching(tutorName);
  if (!normTutor) return cleaned;

  const words = normTutor
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !/^\(.*\)$/.test(w));

  const phrasesToStrip = new Set<string>();
  if (words.length >= 2) {
    phrasesToStrip.add(words.join(' '));
    phrasesToStrip.add(words.slice(0, 2).join(' '));
    phrasesToStrip.add(words.slice(-2).join(' '));
  }

  for (const phrase of Array.from(phrasesToStrip).sort((a, b) => b.length - a.length)) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    cleaned = cleaned.replace(new RegExp(`(^|\\s)${escaped}(?=\\s|$)`, 'gi'), ' ');
  }
  return cleaned.replace(/\s+/g, ' ').trim();
}

function hasWholePhrase(haystackNorm: string, phraseNorm: string): boolean {
  if (!haystackNorm || !phraseNorm) return false;
  const escaped = phraseNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(^|\\s)${escaped}(?=\\s|$)`, 'i');
  return regex.test(haystackNorm);
}

export function isLikelyPersonalNonTeachingEvent(
  summaryOrEvent?: string | Pick<CalendarEvent, 'summary' | 'description' | 'location'> | null
): boolean {
  const normSummary = normalizeForTokenMatching(getEventSummaryText(summaryOrEvent));
  if (!normSummary) return false;

  const hasTeachingCue = TEACHING_CONTEXT_KEYWORDS.some((kw) => hasWholePhrase(normSummary, kw));
  if (hasTeachingCue) return false;

  return PERSONAL_CHORE_KEYWORDS.some((kw) => hasWholePhrase(normSummary, kw));
}

interface StudentMatchCandidate {
  student: Student;
  score: number;
  isStrongMatch: boolean;
  matchedBy: string;
}

function scoreStudentInText(
  student: Student,
  normSummary: string,
  normCombined: string,
  givenNameCounts: Map<string, number>
): StudentMatchCandidate | null {
  if ((!normSummary && !normCombined) || student.status === 'inactive') return null;

  const normName = normalizeForTokenMatching(student.name || '');
  const normFull = normalizeForTokenMatching(`${student.lastName || ''} ${student.firstName || ''}`);
  const normFirst = normalizeForTokenMatching(student.firstName || '');
  const normClassCode = normalizeForTokenMatching(student.classCode || '');

  // 1. Exact classCode match (only in summary to avoid accidental code collisions inside descriptions/URLs)
  if (normClassCode && normClassCode.length >= 2 && hasWholePhrase(normSummary, normClassCode)) {
    return {
      student,
      score: 100,
      isStrongMatch: true,
      matchedBy: `mã lớp ${student.classCode}`,
    };
  }

  // 2. Full name or 2+ word suffix/prefix combinations (allowed in both summary & description)
  const multiWordCombs = new Set<string>();
  const addMultiWordCombs = (str: string) => {
    const words = str.split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      multiWordCombs.add(words.join(' '));
      if (words.length >= 3) {
        multiWordCombs.add(words.slice(-2).join(' '));
        multiWordCombs.add(words.slice(0, 2).join(' '));
      }
    } else if (words.length === 1 && words[0].length >= 2) {
      multiWordCombs.add(words[0]);
    }
  };

  if (normName) addMultiWordCombs(normName);
  if (normFull) addMultiWordCombs(normFull);

  let bestMultiLen = 0;
  let bestMultiPhrase = '';
  let matchedInSummary = false;

  for (const comb of multiWordCombs) {
    const wordCount = comb.split(/\s+/).length;
    const inSummary = hasWholePhrase(normSummary, comb);
    const inCombined = wordCount >= 2 && hasWholePhrase(normCombined, comb);
    if (inSummary || inCombined) {
      if (
        wordCount > bestMultiLen ||
        (wordCount === bestMultiLen && comb.length > bestMultiPhrase.length)
      ) {
        bestMultiLen = wordCount;
        bestMultiPhrase = comb;
        matchedInSummary = inSummary;
      }
    }
  }

  if (bestMultiLen > 0) {
    return {
      student,
      score: bestMultiLen >= 2 ? 90 + bestMultiLen * 3 : 75,
      isStrongMatch: bestMultiLen >= 2 || (matchedInSummary && givenNameCounts.get(bestMultiPhrase) === 1),
      matchedBy: bestMultiPhrase,
    };
  }

  // 3. Single given name match — ONLY check inside event summary (never description/location alone)
  const nameWords = normName.split(/\s+/).filter(Boolean);
  const givenName = normFirst || (nameWords.length > 0 ? nameWords[nameWords.length - 1] : '');
  if (givenName && givenName.length >= 2 && !GENERIC_NAME_WORDS.has(givenName)) {
    if (hasWholePhrase(normSummary, givenName)) {
      const freq = givenNameCounts.get(givenName) || 1;
      return {
        student,
        score: freq === 1 ? 65 : 42,
        isStrongMatch: freq === 1,
        matchedBy: givenName,
      };
    }
  }

  return null;
}

function buildGivenNameFrequencyMap(students: Student[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const s of students) {
    if (s.status === 'inactive') continue;
    const normName = normalizeForTokenMatching(s.name || '');
    const normFirst = normalizeForTokenMatching(s.firstName || '');
    const words = normName.split(/\s+/).filter(Boolean);
    const given = normFirst || (words.length > 0 ? words[words.length - 1] : '');
    if (given && given.length >= 2) {
      counts.set(given, (counts.get(given) || 0) + 1);
    }
  }
  return counts;
}

export function matchCalendarEventSmart(
  summaryOrEvent: string | Pick<CalendarEvent, 'summary' | 'description' | 'location'> | null | undefined,
  students: Student[],
  groups: StudentGroup[],
  options: SmartMatchOptions = {}
): SmartCalendarMatchResult {
  const rawSummary = getEventSummaryText(summaryOrEvent);
  const rawExtra = getEventExtraText(summaryOrEvent);
  const rawText = getEventSearchableText(summaryOrEvent);

  const normSummary = stripTutorSelfNamePhrases(rawSummary, options.tutorName);
  const normExtra = stripTutorSelfNamePhrases(rawExtra, options.tutorName);
  const normText = [normSummary, normExtra].filter(Boolean).join(' ').trim();
  const lowerSummaryRaw = normalizeCalendarStr(rawText).trim();

  if (!normText) {
    return {
      matchedGroup: null,
      matchedStudent: null,
      matchedStudents: [],
      confidence: 0,
      matchSource: null,
      reason: '',
      needsAi: false,
    };
  }

  // Personal / chore events (e.g. "CÔNG VIỆC TRỰC NHẬT - NHẶT LÁ") are filtered out early
  // unless the summary itself explicitly names a full 2+ word student or group.
  const looksPersonalChore = isLikelyPersonalNonTeachingEvent(summaryOrEvent);
  if (looksPersonalChore) {
    const activeStudents = students.filter((s) => s.status !== 'inactive');
    const summaryHasFullName = activeStudents.some((s) => {
      const fullNorm = normalizeForTokenMatching(s.name || '');
      return fullNorm.split(/\s+/).length >= 2 && hasWholePhrase(normSummary, fullNorm);
    });
    const summaryHasGroupName = groups.some((g) => {
      const gNorm = normalizeForTokenMatching(g.name);
      return gNorm.length >= 3 && hasWholePhrase(normSummary, gNorm);
    });
    if (!summaryHasFullName && !summaryHasGroupName) {
      return {
        matchedGroup: null,
        matchedStudent: null,
        matchedStudents: [],
        confidence: 0,
        matchSource: null,
        reason: 'Lịch công việc cá nhân / trực nhật',
        needsAi: false,
      };
    }
  }

  const activeStudents = students.filter((s) => s.status !== 'inactive');
  const givenNameCounts = buildGivenNameFrequencyMap(activeStudents);

  const studentCandidates = activeStudents
    .map((s) => scoreStudentInText(s, normSummary, normText, givenNameCounts))
    .filter((c): c is StudentMatchCandidate => c !== null)
    .sort((a, b) => b.score - a.score);

  const matchedStudentIds = new Set(studentCandidates.map((c) => c.student.id));

  // Step 1: Check direct / token-set group name matches
  let bestDirectGroup: { group: StudentGroup; score: number; reason: string } | null = null;
  for (const g of groups) {
    const rawGroupNorm = normalizeCalendarStr(g.name).trim();
    const tokenGroupNorm = normalizeForTokenMatching(g.name);
    if (!tokenGroupNorm) continue;

    if (rawGroupNorm && lowerSummaryRaw.includes(rawGroupNorm)) {
      const score = 120 + tokenGroupNorm.length;
      if (!bestDirectGroup || score > bestDirectGroup.score) {
        bestDirectGroup = {
          group: g,
          score,
          reason: `Khớp tên nhóm "${g.name}"`,
        };
      }
      continue;
    }

    if (hasWholePhrase(normText, tokenGroupNorm)) {
      const score = 110 + tokenGroupNorm.length;
      if (!bestDirectGroup || score > bestDirectGroup.score) {
        bestDirectGroup = {
          group: g,
          score,
          reason: `Khớp tên nhóm "${g.name}"`,
        };
      }
      continue;
    }

    // Token-set match (e.g. Group "Nhóm Thư - Linh" vs Event "Lớp học Thư và Linh")
    const groupWords = tokenGroupNorm.split(/\s+/).filter(Boolean);
    const coreWords = groupWords.filter((w) => !GENERIC_GROUP_WORDS.has(w) && w.length >= 2);
    const targetWords = coreWords.length >= 1 ? coreWords : groupWords;

    if (targetWords.length >= 2 && targetWords.every((w) => hasWholePhrase(normText, w))) {
      const score = 95 + targetWords.length * 5;
      if (!bestDirectGroup || score > bestDirectGroup.score) {
        bestDirectGroup = {
          group: g,
          score,
          reason: `Khớp các từ khóa của nhóm "${g.name}"`,
        };
      }
    }
  }

  if (bestDirectGroup) {
    const groupMembers = activeStudents.filter((s) => bestDirectGroup!.group.studentIds.includes(s.id));
    return {
      matchedGroup: bestDirectGroup.group,
      matchedStudent: null,
      matchedStudents: groupMembers,
      confidence: 0.98,
      matchSource: 'exact',
      reason: bestDirectGroup.reason,
      needsAi: false,
    };
  }

  // Step 2: Member co-occurrence inference (e.g. "Thư và Linh" -> Group containing Thư & Linh)
  let bestInferredGroup: {
    group: StudentGroup;
    matchedMembers: StudentMatchCandidate[];
    score: number;
  } | null = null;

  for (const g of groups) {
    const uniqueIds = Array.from(new Set((g.studentIds || []).filter(Boolean)));
    if (uniqueIds.length === 0) continue;

    const matchedMembers = studentCandidates.filter((c) => uniqueIds.includes(c.student.id));
    if (matchedMembers.length >= 2) {
      const coverage = matchedMembers.length / uniqueIds.length;
      const memberScoreSum = matchedMembers.reduce((sum, m) => sum + m.score, 0);
      const totalScore = matchedMembers.length * 50 + coverage * 40 + memberScoreSum * 0.2;

      if (!bestInferredGroup || totalScore > bestInferredGroup.score) {
        bestInferredGroup = {
          group: g,
          matchedMembers,
          score: totalScore,
        };
      }
    }
  }

  if (bestInferredGroup) {
    const namesPreview = bestInferredGroup.matchedMembers
      .map((m) => m.student.firstName || m.student.name.split(/\s+/).slice(-1)[0])
      .join(', ');
    const groupMembers = activeStudents.filter((s) =>
      bestInferredGroup!.group.studentIds.includes(s.id)
    );
    const hasAmbiguousMember = bestInferredGroup.matchedMembers.some((m) => !m.isStrongMatch);
    return {
      matchedGroup: bestInferredGroup.group,
      matchedStudent: null,
      matchedStudents: groupMembers,
      confidence: hasAmbiguousMember ? 0.82 : 0.94,
      matchSource: 'smart_group',
      reason: `Nhận diện thành viên nhóm: ${namesPreview}`,
      needsAi: hasAmbiguousMember,
    };
  }

  // Step 3: Individual student match (when not a group)
  if (studentCandidates.length === 1) {
    const only = studentCandidates[0];
    return {
      matchedGroup: null,
      matchedStudent: only.student,
      matchedStudents: [only.student],
      confidence: only.isStrongMatch ? 0.95 : 0.72,
      matchSource: only.isStrongMatch ? 'exact' : 'smart_student',
      reason: `Khớp học viên (${only.matchedBy})`,
      needsAi: !only.isStrongMatch,
    };
  }

  if (studentCandidates.length > 1) {
    const top = studentCandidates[0];
    const second = studentCandidates[1];
    if (top.score >= 90 && top.score - second.score >= 20) {
      return {
        matchedGroup: null,
        matchedStudent: top.student,
        matchedStudents: [top.student],
        confidence: 0.9,
        matchSource: 'exact',
        reason: `Khớp họ tên học viên (${top.matchedBy})`,
        needsAi: false,
      };
    }

    const fallbackGroup = groups.find((g) => {
      const ids = g.studentIds || [];
      return ids.filter((id) => matchedStudentIds.has(id)).length >= 1 && /\b(nhom|group|chung)\b/i.test(normText);
    });
    if (fallbackGroup) {
      return {
        matchedGroup: fallbackGroup,
        matchedStudent: null,
        matchedStudents: activeStudents.filter((s) => fallbackGroup.studentIds.includes(s.id)),
        confidence: 0.75,
        matchSource: 'smart_group',
        reason: `Suy luận lịch nhóm "${fallbackGroup.name}"`,
        needsAi: true,
      };
    }

    return {
      matchedGroup: null,
      matchedStudent: top.student,
      matchedStudents: studentCandidates.map((c) => c.student),
      confidence: 0.6,
      matchSource: 'smart_student',
      reason: `Nhiều tên trùng khớp (${studentCandidates.map((c) => c.student.name).slice(0, 2).join(', ')})`,
      needsAi: true,
    };
  }

  return {
    matchedGroup: null,
    matchedStudent: null,
    matchedStudents: [],
    confidence: 0,
    matchSource: null,
    reason: '',
    needsAi: true,
  };
}

export const getMatchedGroup = (
  groups: StudentGroup[],
  summaryOrEvent?: string | Pick<CalendarEvent, 'summary' | 'description' | 'location'> | null,
  students: Student[] = [],
  options: SmartMatchOptions = {}
): StudentGroup | null => {
  return matchCalendarEventSmart(summaryOrEvent, students, groups, options).matchedGroup;
};

export const getMatchedStudent = (
  students: Student[],
  summaryOrEvent?: string | Pick<CalendarEvent, 'summary' | 'description' | 'location'> | null,
  options: SmartMatchOptions = {}
): Student | null => {
  return matchCalendarEventSmart(summaryOrEvent, students, [], options).matchedStudent;
};

export const getWeekStart = (d: Date) => {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(date.setDate(diff));
  monday.setHours(0, 0, 0, 0);

  const year = monday.getFullYear();
  const month = String(monday.getMonth() + 1).padStart(2, '0');
  const dayStr = String(monday.getDate()).padStart(2, '0');
  return `${year}-${month}-${dayStr}`;
};

export const formatSyncedTime = (isoString: string | null) => {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${hours}:${minutes} · ${day}/${month}`;
  } catch {
    return '';
  }
};
