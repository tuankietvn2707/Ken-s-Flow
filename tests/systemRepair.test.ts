import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  sanitizeChunkFileId,
  resolveSafeTempFilePath,
  createRateLimiter,
  sealQuizArrayOnServer,
  checkSingleQuizQuestionOnServer,
  gradeQuizSubmissionOnServer,
} from '../src/server/apiRoutes';
import {
  redactQuizQuestionForUnfinishedStudent,
  sanitizeClassesForStudentPortal,
  getClozeBlankCount,
} from '../src/utils/quizSecurityUtils';
import {
  getSessionUnitFee,
  calculateSessionFee,
  summarizeSessionUnitFees,
  calculateStudentFinancialSummary,
  calculateOverallClassStats,
} from '../src/utils/financialCalculations';
import {
  toHoChiMinhTime,
  doTimeIntervalsOverlap,
  getWeekBookingStatus,
  getWeekInfoFromDate,
  parseYYYYMMDD,
  getSlotBookingWindowBoundsMs,
} from '../src/utils/bookingScheduleUtils';
import { matchCalendarEventSmart } from '../src/components/google-calendar/gcalTypes';
import {
  formatLocalDateISO,
  getInitialClassesCutoffDateStr,
  getArchiveCutoffDateStr,
  mergeAndSortClasses,
  filterSlotsByDateRange,
  isMissingIndexError,
  RequestSequenceGuard,
  toLightweightClassSummary,
  isClassSummaryStub,
  isStudentOrClientPortalRoute,
} from '../src/utils/tutorQueryHelpers';
import {
  MAX_SINGLE_CACHE_ENTRY_CHARS,
  prepareLocalStorageForFirestore,
  safeSetCacheItem,
} from '../src/utils/storageHygiene';
import { sanitizeStudentsForCache } from '../src/utils/appCache';
import type { ClassSession, Student, StudentGroup } from '../src/types';

console.log('=== KEN\'S TUTORFLOW v1.34.0 — AUTOMATED REGRESSION & SECURITY SUITE ===\n');

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (err: any) {
    console.error(`  [FAIL] ${name}:`, err?.message || err);
    process.exitCode = 1;
  }
}

// ---------------------------------------------------------------------------
// 1. ISS-01: Firestore Security Rules Verification
// ---------------------------------------------------------------------------
test('ISS-01: firestore.rules enforces portal_sessions ownership and removes all public PII reads/writes', () => {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const rulesContent = fs.readFileSync(rulesPath, 'utf8');

  assert.equal(
    rulesContent.includes('allow read, write: if true'),
    false,
    'Wildcard allow read, write: if true must be completely removed'
  );
  assert.equal(
    rulesContent.includes('allow get: if true'),
    false,
    'Public allow get: if true must be completely removed from sensitive documents'
  );
  assert.ok(
    rulesContent.includes('function isAuthorizedPortalSession(userId, targetStudentId)'),
    'isAuthorizedPortalSession(userId, targetStudentId) helper must exist'
  );
  assert.ok(
    rulesContent.includes('function isValidStudentSelfUpdate(studentId)'),
    'isValidStudentSelfUpdate helper must protect fee, role, status, id'
  );
  assert.ok(
    rulesContent.includes('function isValidStudentClassSubmissionUpdate()'),
    'isValidStudentClassSubmissionUpdate helper must protect teacherFeedback, isPaid, fee, homeworkQuiz'
  );
  assert.ok(
    rulesContent.includes('function isBookingWindowOpenOnServer(slotData)'),
    'isBookingWindowOpenOnServer helper must enforce server time on slot bookings'
  );
});

// ---------------------------------------------------------------------------
// 2. ISS-02 & ISS-07: Backend Path Traversal, Rate Limiter & Unified Routes
// ---------------------------------------------------------------------------
test('ISS-02: sanitizeChunkFileId & resolveSafeTempFilePath block path traversal attacks', () => {
  assert.equal(sanitizeChunkFileId('valid_file-123'), 'valid_file-123');
  assert.equal(sanitizeChunkFileId('../../etc/passwd'), 'etcpasswd');
  assert.equal(sanitizeChunkFileId('..\\..\\windows\\system32'), 'windowssystem32');

  assert.equal(
    resolveSafeTempFilePath('/tmp/chunk_uploads/chunk_abc_01'),
    path.resolve('/tmp/chunk_uploads/chunk_abc_01')
  );
  assert.equal(resolveSafeTempFilePath('/tmp/../../etc/passwd'), null);
  assert.equal(resolveSafeTempFilePath('/var/log/syslog'), null);
});

test('ISS-02: createRateLimiter blocks excessive requests with HTTP 429', () => {
  const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 2, bucket: 'test_bucket' });
  const reqMock: any = { headers: { 'x-forwarded-for': '203.0.113.99' }, ip: '203.0.113.99' };
  let statusCode = 200;
  let nextCalls = 0;
  const resMock: any = {
    setHeader: () => {},
    status(code: number) {
      statusCode = code;
      return this;
    },
    json() {
      return this;
    },
  };
  const nextMock = () => {
    nextCalls++;
  };

  limiter(reqMock, resMock, nextMock);
  limiter(reqMock, resMock, nextMock);
  limiter(reqMock, resMock, nextMock);

  assert.equal(nextCalls, 2, 'First 2 requests within window should pass');
  assert.equal(statusCode, 429, '3rd request exceeding maxRequests must return 429');
});

// ---------------------------------------------------------------------------
// 3. ISS-05: Quiz Answer Key Server Vault Sealing & Authoritative Backend Grading
// ---------------------------------------------------------------------------
test('ISS-05: Unfinished student quiz strips plaintext answers and grades authoritatively on Backend Server', () => {
  const rawQuiz = [
    {
      id: 'q_mc',
      type: 'multiple-choice' as const,
      questionText: 'Choose the correct past tense of go:',
      options: ['goed', 'went', 'gone', 'going'],
      correctOptionIndex: 1,
      explanation: 'Went is the simple past of go.',
    },
    {
      id: 'q_fill',
      type: 'fill-blank' as const,
      questionText: 'She ___ to school every day.',
      correctText: 'goes',
    },
    {
      id: 'q_cloze',
      type: 'cloze' as const,
      questionText: 'I [1] a book and [2] it.',
      clozeAnswers: ['bought', 'read'],
    },
  ];

  // Teacher seals quiz on server before storing on class document
  const sealedQuiz = sealQuizArrayOnServer(rawQuiz);
  const rawClasses: ClassSession[] = [
    {
      id: 'cls_1',
      studentId: 'stu_1',
      date: '2026-09-10',
      time: '18:00',
      topic: 'Grammar & Vocabulary Review',
      duration: 1,
      isPaid: false,
      homeworkQuiz: sealedQuiz,
    },
  ];

  const sanitized = sanitizeClassesForStudentPortal(rawClasses);
  const qMc = sanitized[0].homeworkQuiz![0] as any;
  const qFill = sanitized[0].homeworkQuiz![1] as any;
  const qCloze = sanitized[0].homeworkQuiz![2] as any;

  // Verify plaintext answer keys and client hashes are completely absent
  assert.equal(qMc.correctOptionIndex, undefined, 'correctOptionIndex must be stripped');
  assert.equal(qMc.explanation, undefined, 'explanation must be stripped before submission');
  assert.equal(qMc.answerVerifier, undefined, 'FNV-1a answerVerifier must not exist');
  assert.ok(typeof qMc.serverVaultToken === 'string', 'AES-256-GCM serverVaultToken must exist');
  assert.equal(qFill.correctText, undefined, 'correctText must be stripped');
  assert.equal(qCloze.clozeAnswers, undefined, 'clozeAnswers must be stripped');
  assert.equal(getClozeBlankCount(qCloze), 2, 'clozeBlankCount must be preserved');

  // Verify interactive checks on server
  assert.equal(checkSingleQuizQuestionOnServer(qMc, 1).isCorrect, true);
  assert.equal(checkSingleQuizQuestionOnServer(qMc, 0).isCorrect, false);
  assert.equal(checkSingleQuizQuestionOnServer(qFill, 'Goes!').isCorrect, true);
  assert.equal(checkSingleQuizQuestionOnServer(qFill, 'go').isCorrect, false);

  // Verify full quiz submission evaluation on server
  const evalRes = gradeQuizSubmissionOnServer(
    sanitized[0].homeworkQuiz as any,
    {
      q_mc: 1,
      q_fill: 'goes',
      q_cloze: JSON.stringify({ 0: 'bought', 1: 'wrong' }),
    },
    'cls_1',
    'stu_1'
  );
  assert.equal(evalRes.correctCount, 3);
  assert.equal(evalRes.gradableCount, 4);
  assert.equal(evalRes.scoreStr, '3/4');
  assert.ok(evalRes.serverGradingSignature.length === 64, 'HMAC-SHA256 server signature must be generated');
});

// ---------------------------------------------------------------------------
// 4. ISS-03 & ISS-04: Supplementary Session Filtering & Revenue Parity
// ---------------------------------------------------------------------------
test('ISS-03 & ISS-04: Supplementary classes are excluded from tuition/revenue across all modules', () => {
  const baseStudentProps = {
    birthYear: 2010 as const,
    occupation: 'Học sinh',
    currentLevel: 'B1',
    goal: 'IELTS 6.5',
    expectedDuration: '6 tháng',
    status: 'active' as const,
    feeCycle: 8,
    schedule: 'T2-T4',
    notes: '',
  };
  const students: Student[] = [
    { ...baseStudentProps, id: 's1', name: 'Ngọc Ngà', phone: '0901', fee: 120000, role: 'student' },
    { ...baseStudentProps, id: 'c1', name: 'Trung Tâm A', phone: '0902', fee: 200000, role: 'client' },
  ];

  const classes: ClassSession[] = [
    { id: '1', studentId: 's1', date: '2026-09-01', time: '18:00', topic: 'Unit 1', duration: 2, isPaid: false },
    { id: '2', studentId: 's1', date: '2026-09-02', time: '18:00', topic: 'Extra HW', duration: 1, isPaid: false, isSupplementary: true },
    { id: '3', studentId: 's1', date: '2026-09-03', time: '18:00', topic: 'Unit 2', duration: 1, isPaid: true },
    { id: '4', studentId: 'c1', date: '2026-09-04', time: '19:00', topic: 'Service 1', duration: 1, isPaid: false },
    { id: '5', studentId: 'c1', date: '2026-09-05', time: '19:00', topic: 'Extra', duration: 3, isPaid: false, isSupplementary: true },
  ];

  const s1Summary = calculateStudentFinancialSummary(students[0], classes);
  assert.equal(s1Summary.unpaidUnits, 2);
  assert.equal(s1Summary.unpaidAmount, 240000);
  assert.equal(s1Summary.paidAmount, 120000);

  const c1Summary = calculateStudentFinancialSummary(students[1], classes);
  assert.equal(c1Summary.unpaidUnits, 1, 'Client supplementary class must be excluded');
  assert.equal(c1Summary.unpaidAmount, 200000);

  const globalSummary = calculateOverallClassStats(classes, students);
  assert.equal(globalSummary.paidRevenue, 120000);
  assert.equal(globalSummary.unpaidRevenue, 440000);
  assert.equal(globalSummary.paidSessions, 1);
  assert.equal(globalSummary.unpaidSessions, 3);
});

// ---------------------------------------------------------------------------
// 5. ISS-08 & ISS-10: Vietnam Timezone Normalization & Slot Overlap Detection
// ---------------------------------------------------------------------------
test('ISS-08: toHoChiMinhTime & getSlotBookingWindowBoundsMs enforce Saturday 20:00 in Asia/Ho_Chi_Minh (UTC+7)', () => {
  const sat1945VN = new Date('2026-09-12T12:45:00.000Z');
  const vnDate1945 = toHoChiMinhTime(sat1945VN);
  assert.equal(vnDate1945.getHours(), 19);
  assert.equal(vnDate1945.getMinutes(), 45);

  const nextWeek = getWeekInfoFromDate(parseYYYYMMDD('2026-09-14'), vnDate1945);
  const statusBefore2000 = getWeekBookingStatus(nextWeek, sat1945VN, {
    tutorId: 't1',
    mode: 'auto',
    updatedAt: 0,
  });
  assert.equal(statusBefore2000.isOpen, false, 'Next week must NOT be open at 19:45 Vietnam time');

  const sat2005VN = new Date('2026-09-12T13:05:00.000Z');
  const statusAfter2000 = getWeekBookingStatus(nextWeek, sat2005VN, {
    tutorId: 't1',
    mode: 'auto',
    updatedAt: 0,
  });
  assert.equal(statusAfter2000.isOpen, true, 'Next week MUST be open at 20:05 Vietnam time');

  const bounds = getSlotBookingWindowBoundsMs('2026-09-14');
  assert.equal(bounds.weekStartDateStr, '2026-09-14');
  assert.equal(sat1945VN.getTime() < bounds.bookingOpensAtMs, true);
  assert.equal(sat2005VN.getTime() >= bounds.bookingOpensAtMs, true);
});

test('ISS-10: doTimeIntervalsOverlap detects exact and partial time slot overlaps', () => {
  assert.equal(doTimeIntervalsOverlap('18:00', '19:30', '18:00', '19:30'), true, 'Exact duplicate');
  assert.equal(doTimeIntervalsOverlap('18:00', '19:30', '19:00', '20:30'), true, 'Partial overlap');
  assert.equal(doTimeIntervalsOverlap('18:00', '20:00', '18:30', '19:00'), true, 'Contained overlap');
  assert.equal(doTimeIntervalsOverlap('18:00', '19:30', '19:30', '21:00'), false, 'Adjacent back-to-back slots do not overlap');
  assert.equal(doTimeIntervalsOverlap('08:00', '09:30', '18:00', '19:30'), false, 'Disjoint slots do not overlap');
});

test('GCal Smart Group Matcher recognizes group classes like Thư & Linh by group name, tokens, or member names', () => {
  const students: Student[] = [
    {
      id: 'stu_thu',
      name: 'Nguyễn Minh Thư',
      firstName: 'Thư',
      lastName: 'Nguyễn Minh',
      birthYear: 2010,
      occupation: 'Student',
      currentLevel: 'B1',
      goal: 'Speaking',
      fee: 150000,
      feeCycle: 8,
      schedule: '',
      notes: '',
      status: 'active',
    },
    {
      id: 'stu_linh',
      name: 'Trần Khánh Linh',
      firstName: 'Linh',
      lastName: 'Trần Khánh',
      birthYear: 2010,
      occupation: 'Student',
      currentLevel: 'B1',
      goal: 'Speaking',
      fee: 150000,
      feeCycle: 8,
      schedule: '',
      notes: '',
      status: 'active',
    },
    {
      id: 'stu_khang',
      name: 'Lê Minh Khang',
      birthYear: 2012,
      occupation: 'Student',
      currentLevel: 'A2',
      goal: 'Grammar',
      fee: 120000,
      feeCycle: 8,
      schedule: '',
      notes: '',
      status: 'active',
    },
  ];

  const groups: StudentGroup[] = [
    {
      id: 'grp_thu_linh',
      name: 'Nhóm Thư - Linh',
      studentIds: ['stu_thu', 'stu_linh'],
      createdAt: '',
    },
  ];

  // Case 1: Group name written differently ("Học nhóm Thư và Linh")
  const m1 = matchCalendarEventSmart({ summary: 'Học nhóm Thư và Linh 19h', description: '' }, students, groups);
  assert.equal(m1.matchedGroup?.id, 'grp_thu_linh', 'Should match group via core tokens Thư + Linh');

  // Case 2: Group name unrelated to members ("IELTS Speaking A1"), event only says "Thu & Linh"
  const unrelatedNamedGroups: StudentGroup[] = [
    { id: 'grp_ielts', name: 'IELTS Speaking A1', studentIds: ['stu_thu', 'stu_linh'], createdAt: '' },
  ];
  const m2 = matchCalendarEventSmart({ summary: 'Thu & Linh 19:00', description: '' }, students, unrelatedNamedGroups);
  assert.equal(m2.matchedGroup?.id, 'grp_ielts', 'Should infer group from co-occurring members Thu & Linh');

  // Case 3: Generic title with members listed in description
  const m3 = matchCalendarEventSmart(
    { summary: 'English Group Class', description: 'Học viên: Nguyễn Minh Thư, Khánh Linh' },
    students,
    unrelatedNamedGroups
  );
  assert.equal(m3.matchedGroup?.id, 'grp_ielts', 'Should match group from event description');

  // Case 4: Single student event still matches single student (not group)
  const m4 = matchCalendarEventSmart({ summary: 'Lớp Khang 18h', description: '' }, students, unrelatedNamedGroups);
  assert.equal(m4.matchedGroup, null);
  assert.equal(m4.matchedStudent?.id, 'stu_khang');
});

test('GCal Personal Chore Guard & Tutor Self-Name Protection prevent false matches like Trực Nhật -> Ngô Quốc Kiệt', () => {
  const students: Student[] = [
    {
      id: 'stu_kiet',
      name: 'Ngô Quốc Kiệt',
      firstName: 'Kiệt',
      lastName: 'Ngô Quốc',
      birthYear: 2010,
      occupation: 'Student',
      currentLevel: 'B1',
      goal: 'English',
      fee: 150000,
      feeCycle: 8,
      schedule: '',
      notes: '',
      status: 'active',
    },
  ];

  // Chore event mentioning tutor's own name ("Kiệt" / "Tuấn Kiệt") in description must NOT match student Ngô Quốc Kiệt
  const chore1 = matchCalendarEventSmart(
    {
      summary: 'CÔNG VIỆC TRỰC NHẬT – NHẶT LÁ',
      description: 'Người phụ trách: Kiệt',
    },
    students,
    [],
    { tutorName: 'Võ Nguyễn Tuấn Kiệt' }
  );
  assert.equal(chore1.matchedStudent, null, 'Chore event must not match Ngô Quốc Kiệt');
  assert.equal(chore1.needsAi, false, 'Chore event should not trigger AI matching');

  const chore2 = matchCalendarEventSmart(
    {
      summary: 'CÔNG VIỆC TRỰC NHẬT – LAU NHÀ + PHÒNG HỌP',
      description: 'Phân công trực nhật hàng tuần - Tuấn Kiệt',
    },
    students,
    [],
    { tutorName: 'Võ Nguyễn Tuấn Kiệt' }
  );
  assert.equal(chore2.matchedStudent, null);

  // Even for non-chore generic events, a 1-word mention in description alone must NOT match a student
  const descOnly = matchCalendarEventSmart(
    {
      summary: 'Họp gia đình cuối tuần',
      description: 'Liên hệ Kiệt trước 18h',
    },
    students,
    [],
    { tutorName: 'Võ Nguyễn Tuấn Kiệt' }
  );
  assert.equal(descOnly.matchedStudent, null);

  // Real lesson for Ngô Quốc Kiệt in summary DOES still match
  const realLesson = matchCalendarEventSmart(
    { summary: 'Ngô Quốc Kiệt · English Lesson', description: '' },
    students,
    [],
    { tutorName: 'Võ Nguyễn Tuấn Kiệt' }
  );
  assert.equal(realLesson.matchedStudent?.id, 'stu_kiet');
});

test('Demand-driven query helpers: cutoffs, slot range filtering, merge preserving chunks, and stale request cancellation', () => {
  const baseDate = new Date(2026, 11, 5); // 2026-12-05
  assert.equal(formatLocalDateISO(baseDate), '2026-12-05');
  assert.equal(getInitialClassesCutoffDateStr(6, baseDate), '2026-06-01');
  assert.equal(getArchiveCutoffDateStr(3, baseDate), '2026-09-01');

  const slots: any[] = [
    { id: '1', tutorId: 't1', date: '2026-11-29', startTime: '08:00', endTime: '09:00', status: 'available', createdAt: 1, updatedAt: 1 },
    { id: '2', tutorId: 't1', date: '2026-11-30', startTime: '08:00', endTime: '09:00', status: 'available', createdAt: 1, updatedAt: 1 },
    { id: '3', tutorId: 't1', date: '2026-12-06', startTime: '08:00', endTime: '09:00', status: 'available', createdAt: 1, updatedAt: 1 },
    { id: '4', tutorId: 't1', date: '2026-12-07', startTime: '08:00', endTime: '09:00', status: 'available', createdAt: 1, updatedAt: 1 },
  ];
  const weekSlots = filterSlotsByDateRange(slots, '2026-11-30', '2026-12-06');
  assert.deepEqual(
    weekSlots.map((s) => s.id),
    ['2', '3']
  );

  const existing: ClassSession[] = [
    {
      id: 'c1',
      studentId: 's1',
      date: '2026-12-01',
      topic: 'Grammar',
      duration: 1,
      isPaid: false,
      createdAt: '',
      homeworkQuiz: [{ id: 'q1', type: 'multiple-choice', questionText: 'Test?', options: ['A', 'B'], correctOptionIndex: 0 }],
    },
  ];
  const incomingSummary: ClassSession[] = [
    {
      id: 'c1',
      studentId: 's1',
      date: '2026-12-01',
      topic: 'Grammar Updated',
      duration: 1,
      isPaid: true,
      createdAt: '',
      homeworkQuiz: [{ id: 'chunked_quiz', type: 'multiple-choice', questionText: '', options: [], correctOptionIndex: 0 }],
    },
    {
      id: 'c2',
      studentId: 's1',
      date: '2026-12-05',
      topic: 'Speaking',
      duration: 1,
      isPaid: false,
      createdAt: '',
    },
  ];
  const merged = mergeAndSortClasses(existing, incomingSummary);
  assert.deepEqual(
    merged.map((m) => m.id),
    ['c2', 'c1']
  );
  assert.equal(merged[1].topic, 'Grammar Updated');
  assert.equal(merged[1].homeworkQuiz?.length, 1, 'Resolved quiz must survive incoming summary overwrite');

  const guard = new RequestSequenceGuard();
  const token1 = guard.next();
  const token2 = guard.next();
  assert.equal(guard.isCurrent(token1), false, 'Older request token must become stale');
  assert.equal(guard.isCurrent(token2), true);
  guard.invalidate();
  assert.equal(guard.isCurrent(token2), false, 'Invalidate on close must cancel in-flight token');

  assert.equal(isMissingIndexError({ code: 'failed-precondition', message: 'The query requires an index' }), true);
  assert.equal(isMissingIndexError({ code: 'permission-denied', message: 'Denied' }), false);

  // Lightweight summary stripping preserves KPI, unitFee & Homework flags while removing heavy blobs
  const heavyClass: ClassSession = {
    id: 'heavy-1',
    studentId: 'stu-1',
    date: '2026-12-02',
    topic: 'IELTS Writing Task 2',
    duration: 1.5,
    unitFee: 80000,
    isPaid: false,
    notes: 'Very long pedagogical notes'.repeat(50),
    homeworkFile: { name: 'worksheet.pdf', type: 'application/pdf', size: 120000, data: 'data:application/pdf;base64,' + 'A'.repeat(20000) },
    homeworkQuiz: [
      { id: 'q1', type: 'essay', questionText: 'Write an essay...', correctOptionIndex: undefined },
      { id: 'q2', type: 'multiple-choice', questionText: 'Pick one', options: ['A', 'B'], correctOptionIndex: 0 },
    ],
    studentQuizSubmission: {
      answers: { q1: 'B'.repeat(20000) },
      submittedAt: '2026-12-03T10:00:00Z',
      score: '1/1',
      isDraft: false,
    },
    teacherFeedback: { grade: '9/10', comment: 'Good', feedbackAt: '2026-12-03T12:00:00Z' },
  };
  const light = toLightweightClassSummary(heavyClass);
  assert.equal(isClassSummaryStub(light), true);
  assert.equal(isClassSummaryStub(heavyClass), false);
  assert.equal(light.unitFee, 80000, 'Lightweight summary must preserve locked per-session unitFee');
  assert.equal(light.homeworkQuiz?.length, 1);
  assert.equal(light.homeworkQuiz?.[0]?.type, 'essay', 'Essay flag must remain preserved for review status');
  assert.equal(light.homeworkFile?.data, 'deferred');
  assert.equal(light.studentQuizSubmission?.submittedAt, '2026-12-03T10:00:00Z');
  assert.equal(JSON.stringify(light).length < 1000, true, 'Lightweight summary must drop multi-KB/MB payloads');

  // Hydrated full record survives incoming summary snapshot updates
  const mergedBack = mergeAndSortClasses([heavyClass], [light]);
  assert.equal(mergedBack[0].homeworkQuiz?.length, 2, 'Hydrated full quiz must survive lightweight snapshot update');
  assert.equal(isClassSummaryStub(mergedBack[0]), false);

  // Anonymous booking auth must NEVER trigger on tutor routes
  assert.equal(isStudentOrClientPortalRoute('/', ''), false);
  assert.equal(isStudentOrClientPortalRoute('/booking', ''), false);
  assert.equal(isStudentOrClientPortalRoute('/students', ''), false);
  assert.equal(isStudentOrClientPortalRoute('/shared/tutor1/stu1', ''), true);
  assert.equal(isStudentOrClientPortalRoute('/student/tutor1/stu1', ''), true);
  assert.equal(isStudentOrClientPortalRoute('/', '?tutorId=t1&studentId=s1'), true);
});

test('Historical Tuition Snapshot (unitFee) — Mid-month Fee Change Isolation & Mixed Bill Summary', () => {
  const studentWithUpdatedFee: Student = {
    id: 'thu-1',
    name: 'Thư',
    role: 'student',
    birthYear: 2010,
    occupation: 'Student',
    currentLevel: 'B1',
    goal: 'Speaking',
    fee: 65000,
    feeCycle: 8,
    schedule: '',
    notes: '',
  };

  // 1. Direct unit fee resolution rules
  assert.equal(
    getSessionUnitFee({ unitFee: 80000, type: 'class' }, studentWithUpdatedFee),
    80000,
    'Locked unitFee on session must take precedence over current student.fee'
  );
  assert.equal(
    getSessionUnitFee({ type: 'class' }, studentWithUpdatedFee),
    65000,
    'Legacy session without unitFee falls back to current student.fee'
  );
  assert.equal(
    getSessionUnitFee({ unitFee: 80000, type: 'exam_solve', examPrice: 50000 }, studentWithUpdatedFee),
    50000,
    'Exam solve session must use examPrice instead of student.fee or unitFee'
  );
  assert.equal(
    calculateSessionFee(
      { duration: 1.5, unitFee: 80000, isSupplementary: true, type: 'class' },
      studentWithUpdatedFee
    ),
    0,
    'Supplementary session must cost 0 regardless of unitFee'
  );
  assert.equal(
    calculateSessionFee(
      { duration: 2, unitFee: 80000, isSupplementary: false, type: 'class' },
      studentWithUpdatedFee
    ),
    160000,
    'Session fee must multiply units * locked unitFee'
  );

  // 2. Group scenario: 3 sessions at 80k before Thiện joined + 2 sessions at 65k after fee lowered to 65k
  const mixedSessions: ClassSession[] = [
    { id: 'c1', studentId: 'thu-1', date: '2026-12-01', topic: 'B1', duration: 1, unitFee: 80000, isPaid: false },
    { id: 'c2', studentId: 'thu-1', date: '2026-12-03', topic: 'B2', duration: 1, unitFee: 80000, isPaid: false },
    { id: 'c3', studentId: 'thu-1', date: '2026-12-05', topic: 'B3', duration: 1, unitFee: 80000, isPaid: false },
    { id: 'c4', studentId: 'thu-1', date: '2026-12-10', topic: 'B4', duration: 1, unitFee: 65000, isPaid: false },
    { id: 'c5', studentId: 'thu-1', date: '2026-12-12', topic: 'B5', duration: 1, unitFee: 65000, isPaid: false },
  ];

  const summary = calculateStudentFinancialSummary(studentWithUpdatedFee, mixedSessions);
  assert.equal(summary.unpaidAmount, 370000, '3*80k + 2*65k must equal 370,000 instead of 325,000');
  assert.equal(summary.unpaidUnits, 5);

  const unitSummary = summarizeSessionUnitFees(mixedSessions, studentWithUpdatedFee);
  assert.deepEqual(unitSummary, {
    isMixed: true,
    singleFee: 65000,
    minFee: 65000,
    maxFee: 80000,
  });

  const singleRateSummary = summarizeSessionUnitFees(mixedSessions.slice(0, 3), studentWithUpdatedFee);
  assert.deepEqual(singleRateSummary, {
    isMixed: false,
    singleFee: 80000,
    minFee: 80000,
    maxFee: 80000,
  });

  const overall = calculateOverallClassStats(mixedSessions, [studentWithUpdatedFee]);
  assert.equal(overall.unpaidRevenue, 370000);
});

test('Storage Hygiene: prepareLocalStorageForFirestore purges bloat, preserves protected keys, and handles QuotaExceededError', () => {
  function createMockStorage(maxChars: number, alwaysThrow = false): Storage {
    const store = new Map<string, string>();
    const totalSize = () => Array.from(store.values()).reduce((s, v) => s + v.length, 0);
    return {
      get length() {
        return store.size;
      },
      clear() {
        store.clear();
      },
      getItem(key: string) {
        return store.has(key) ? store.get(key)! : null;
      },
      key(index: number) {
        return Array.from(store.keys())[index] ?? null;
      },
      removeItem(key: string) {
        store.delete(key);
      },
      setItem(key: string, value: string) {
        if (alwaysThrow) {
          const err = new Error('QuotaExceededError: disabled storage');
          err.name = 'QuotaExceededError';
          throw err;
        }
        const prevLen = store.get(key)?.length ?? 0;
        if (totalSize() - prevLen + value.length > maxChars) {
          const err = new Error(`QuotaExceededError: Failed to execute 'setItem' on 'Storage' for ${key}`);
          err.name = 'QuotaExceededError';
          throw err;
        }
        store.set(key, value);
      },
    };
  }

  // 1. Tier 1 cleanup: removes TTS cache, chunked quiz cache, excess slot caches, oversized class cache, and heavy theme audio
  const mock1 = createMockStorage(1_500_000);
  mock1.setItem('tf_last_uid', 'tutor-1');
  mock1.setItem('tutorflow_student_portal_session', JSON.stringify({ tutorId: 't1', studentId: 's1' }));
  mock1.setItem('tutorflow_payday_day', '15');
  mock1.setItem('gemini_tts_cache_v2', JSON.stringify({ hello: 'A'.repeat(20_000) }));
  mock1.setItem('tf_cache_quiz_c1', 'Q'.repeat(50_000));
  mock1.setItem(
    'tutorflow_theme_settings',
    JSON.stringify({
      activeThemeId: 'christmas',
      customChristmasMusicName: 'song.mp3',
      customChristmasMusicData: 'data:audio/mp3;base64,' + 'M'.repeat(120_000),
    })
  );
  mock1.setItem('tutorflow_cache_slots_t1_w1', '[]');
  mock1.setItem('tutorflow_cache_slots_t1_w2', '[]');
  mock1.setItem('tutorflow_cache_slots_t1_w3', '[]');
  mock1.setItem('tutorflow_cache_slots_t1_w4', '[]');
  mock1.setItem('tutorflow_cache_classes_s1', 'C'.repeat(MAX_SINGLE_CACHE_ENTRY_CHARS + 500));

  const res1 = prepareLocalStorageForFirestore(mock1);
  assert.equal(res1.hasHeadroom, true);
  assert.equal(mock1.getItem('gemini_tts_cache_v2'), null);
  assert.equal(mock1.getItem('tf_cache_quiz_c1'), null);
  assert.equal(mock1.getItem('tutorflow_cache_classes_s1'), null);
  assert.equal(mock1.getItem('tf_last_uid'), 'tutor-1');
  assert.equal(mock1.getItem('tutorflow_payday_day'), '15');
  assert.ok(mock1.getItem('tutorflow_student_portal_session'));

  const cleanedTheme = JSON.parse(mock1.getItem('tutorflow_theme_settings')!);
  assert.equal(cleanedTheme.activeThemeId, 'christmas');
  assert.equal(cleanedTheme.customChristmasMusicName, 'song.mp3');
  assert.equal(cleanedTheme.customChristmasMusicData, undefined);

  let remainingSlotKeys = 0;
  for (let i = 0; i < mock1.length; i++) {
    if (mock1.key(i)?.startsWith('tutorflow_cache_slots_')) remainingSlotKeys++;
  }
  assert.ok(remainingSlotKeys <= 2, 'Should keep at most 2 slot cache keys');

  // 2. Tier 3 cleanup: recovers browser stuck in QuotaExceededError due to leaked firestore_targets_* keys
  const mockTight = createMockStorage(160_000);
  mockTight.setItem('tf_last_uid', 'tutor-1');
  mockTight.setItem('firestore_targets_firestore/[DEFAULT]/tutorflow-def01/_1', 'T'.repeat(60_000));
  mockTight.setItem('firestore_targets_firestore/[DEFAULT]/tutorflow-def01/_2456', 'T'.repeat(60_000));
  const resTight = prepareLocalStorageForFirestore(mockTight);
  assert.equal(resTight.hasHeadroom, true);
  assert.equal(mockTight.getItem('firestore_targets_firestore/[DEFAULT]/tutorflow-def01/_2456'), null);
  assert.equal(mockTight.getItem('tf_last_uid'), 'tutor-1');

  // 3. Read-only / Private mode storage: returns hasHeadroom=false without throwing
  const mockBlocked = createMockStorage(0, true);
  const resBlocked = prepareLocalStorageForFirestore(mockBlocked);
  assert.equal(resBlocked.hasHeadroom, false);

  // 4. safeSetCacheItem rejects oversized payloads, removes stale key, and handles QuotaExceededError safely
  mock1.setItem('tutorflow_cache_student_s1', '{"small":true}');
  const rejectedOversize = safeSetCacheItem(
    'tutorflow_cache_student_s1',
    'X'.repeat(MAX_SINGLE_CACHE_ENTRY_CHARS + 1),
    { storage: mock1 }
  );
  assert.equal(rejectedOversize, false);
  assert.equal(mock1.getItem('tutorflow_cache_student_s1'), null);
  assert.equal(safeSetCacheItem('tutorflow_cache_student_s2', '{"ok":1}', { storage: mockBlocked }), false);

  // 5. sanitizeStudentsForCache strips large base64 curriculum files, cover images, and avatars
  const rawStudents: Student[] = [
    {
      id: 'st-1',
      name: 'Học viên A',
      birthYear: 2010,
      occupation: 'HS',
      currentLevel: 'A2',
      goal: 'IELTS',
      fee: 100000,
      feeCycle: 8,
      schedule: 'T2',
      notes: '',
      avatar: 'data:image/png;base64,' + 'A'.repeat(35_000),
      curriculums: [
        {
          id: 'cur-1',
          title: 'English File',
          totalUnits: 10,
          completedUnits: 2,
          units: [],
          coverImage: 'data:image/png;base64,' + 'B'.repeat(25_000),
          file: {
            name: 'book.pdf',
            type: 'application/pdf',
            size: 1024000,
            data: 'data:application/pdf;base64,' + 'C'.repeat(50_000),
          },
          createdAt: '2026-01-01',
        },
      ],
    },
  ];
  const sanitized = sanitizeStudentsForCache(rawStudents);
  assert.equal(sanitized[0].name, 'Học viên A');
  assert.equal(sanitized[0].avatar, undefined);
  assert.equal(sanitized[0].curriculums?.[0].coverImage, undefined);
  assert.equal(sanitized[0].curriculums?.[0].file?.name, 'book.pdf');
  assert.equal(sanitized[0].curriculums?.[0].file?.data, undefined);
});

console.log(`\nAll ${passed} test suites completed.`);
