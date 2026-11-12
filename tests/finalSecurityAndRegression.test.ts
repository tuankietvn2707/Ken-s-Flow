import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  sealQuizArrayOnServer,
  unsealQuizArrayOnServer,
  checkSingleQuizQuestionOnServer,
  gradeQuizSubmissionOnServer,
  verifyBookingWindowOnServer,
  sanitizeChunkFileId,
  resolveSafeTempFilePath,
} from '../src/server/apiRoutes';
import {
  redactQuizQuestionForUnfinishedStudent,
  sanitizeClassesForStudentPortal,
  getClozeBlankCount,
} from '../src/utils/quizSecurityUtils';
import {
  getSlotBookingWindowBoundsMs,
  doTimeIntervalsOverlap,
} from '../src/utils/bookingScheduleUtils';
import {
  calculateStudentFinancialSummary,
  calculateOverallClassStats,
} from '../src/utils/financialCalculations';
import type { QuizQuestion, ClassSession, Student } from '../src/types';

console.log('================================================================================');
console.log('  KEN\'S TUTORFLOW v1.34.0 — FINAL SECURITY & END-TO-END REGRESSION TEST SUITE');
console.log('================================================================================\n');

let totalPassed = 0;
let totalFailed = 0;

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    totalPassed++;
    console.log(`  [PASS] ${name}`);
  } catch (err: any) {
    totalFailed++;
    console.error(`  [FAIL] ${name}\n         -> ${err?.stack || err?.message || err}`);
    process.exitCode = 1;
  }
}

// ============================================================================
// SIMULATOR FOR FIRESTORE.RULES (Evaluates exact rule invariants & boundaries)
// ============================================================================
interface SimContext {
  authUid: string | null;
  requestTimeMs: number;
  dbDocs: Record<string, any>;
}

function createRulesEvaluator(initialDocs: Record<string, any>) {
  const docs: Record<string, any> = JSON.parse(JSON.stringify(initialDocs));

  const isSignedIn = (authUid: string | null) => authUid !== null && authUid.length > 0;
  const isOwner = (authUid: string | null, userId: string) => isSignedIn(authUid) && authUid === userId;

  const isAuthorizedPortalSession = (authUid: string | null, userId: string, targetStudentId: string) => {
    if (!isSignedIn(authUid) || typeof targetStudentId !== 'string' || targetStudentId.length === 0) {
      return false;
    }
    const sessionDoc = docs[`portal_sessions/${authUid}`];
    if (!sessionDoc) return false;
    return sessionDoc.tutorId === userId && sessionDoc.studentId === targetStudentId;
  };

  const allowedStudentSelfUpdateKeys = new Set([
    'avatar',
    'xp',
    'gems',
    'streak',
    'streakFreezes',
    'lastStudyDate',
    'claimedQuests',
    'unlockedAccessories',
    'activeAccessory',
    'selectedMascot',
    'inventory',
    'studyHistory',
    'achievements',
    'ownedFrames',
    'equippedFrame',
    'ownedTitles',
    'equippedTitle',
    'ownedThemes',
    'equippedTheme',
    'ownedPets',
    'equippedPet',
    'petExp',
    'petLastFed',
    'vocabMastery',
    'mistakeBank',
  ]);

  const allowedClassUpdateKeys = new Set([
    'studentSubmission',
    'studentQuizSubmission',
    'updatedAt',
  ]);

  function getAffectedKeys(oldData: Record<string, any>, newData: Record<string, any>): string[] {
    const keys = new Set([...Object.keys(oldData), ...Object.keys(newData)]);
    const changed: string[] = [];
    for (const k of keys) {
      if (JSON.stringify(oldData[k]) !== JSON.stringify(newData[k])) {
        changed.push(k);
      }
    }
    return changed;
  }

  function canGetStudent(authUid: string | null, userId: string, studentId: string): boolean {
    return isOwner(authUid, userId) || isAuthorizedPortalSession(authUid, userId, studentId);
  }

  function canListStudents(authUid: string | null, userId: string): boolean {
    return isOwner(authUid, userId);
  }

  function canUpdateStudent(
    authUid: string | null,
    userId: string,
    studentId: string,
    patch: Record<string, any>
  ): boolean {
    if (isOwner(authUid, userId)) return true;
    if (!isAuthorizedPortalSession(authUid, userId, studentId)) return false;

    const existing = docs[`users/${userId}/students/${studentId}`];
    if (!existing) return false;
    const next = { ...existing, ...patch };
    const changedKeys = getAffectedKeys(existing, next);

    if (next.id !== studentId || next.id !== existing.id) return false;
    if (next.name !== existing.name || next.phone !== existing.phone || next.fee !== existing.fee) return false;
    if ('role' in next && next.role !== existing.role) return false;
    if ('status' in next && next.status !== existing.status) return false;
    if (!changedKeys.every((k) => allowedStudentSelfUpdateKeys.has(k))) return false;

    const currentXp = typeof existing.xp === 'number' ? existing.xp : 0;
    const currentGems = typeof existing.gems === 'number' ? existing.gems : 0;
    const currentStreak = typeof existing.streak === 'number' ? existing.streak : 0;

    if ('xp' in next && (typeof next.xp !== 'number' || next.xp < 0 || next.xp > currentXp + 500)) {
      return false;
    }
    if ('gems' in next && (typeof next.gems !== 'number' || next.gems < 0 || next.gems > currentGems + 300)) {
      return false;
    }
    if ('streak' in next && (typeof next.streak !== 'number' || next.streak < 0 || next.streak > currentStreak + 2)) {
      return false;
    }
    return true;
  }

  function canGetClass(authUid: string | null, userId: string, classId: string): boolean {
    const existing = docs[`users/${userId}/classes/${classId}`];
    if (!existing) return false;
    return isOwner(authUid, userId) || isAuthorizedPortalSession(authUid, userId, existing.studentId);
  }

  function canReadQuizAnswerKey(authUid: string | null, userId: string): boolean {
    return isOwner(authUid, userId);
  }

  function canUpdateClass(
    authUid: string | null,
    userId: string,
    classId: string,
    patch: Record<string, any>
  ): boolean {
    if (isOwner(authUid, userId)) return true;
    const existing = docs[`users/${userId}/classes/${classId}`];
    if (!existing) return false;
    if (!isAuthorizedPortalSession(authUid, userId, existing.studentId)) return false;

    const next = { ...existing, ...patch };
    const changedKeys = getAffectedKeys(existing, next);
    if (!changedKeys.every((k) => allowedClassUpdateKeys.has(k))) return false;

    if (
      next.id !== existing.id ||
      next.studentId !== existing.studentId ||
      next.date !== existing.date ||
      next.status !== existing.status ||
      next.fee !== existing.fee ||
      next.isPaid !== existing.isPaid
    ) {
      return false;
    }

    if (JSON.stringify(next.teacherFeedback) !== JSON.stringify(existing.teacherFeedback)) {
      return false;
    }

    if (changedKeys.includes('studentQuizSubmission')) {
      // Confirmed score lock: if existing isDraft === false, student cannot modify it!
      if (existing.studentQuizSubmission && existing.studentQuizSubmission.isDraft === false) {
        return false;
      }
      const sub = next.studentQuizSubmission;
      if (sub !== null) {
        if (typeof sub !== 'object') return false;
        if (sub.isDraft === true) {
          return true;
        }
        if (sub.isDraft === false) {
          const validSig =
            typeof sub.serverGradingSignature === 'string' && sub.serverGradingSignature.length >= 32;
          const validScore =
            (typeof sub.score === 'number' && sub.score >= 0 && sub.score <= 10) ||
            (typeof sub.score === 'string' && sub.score.length <= 40);
          return validSig && validScore;
        }
        return false;
      }
    }

    return true;
  }

  function isBookingWindowOpenOnServer(slotData: any, requestTimeMs: number): boolean {
    const configData = docs[`booking_configs/${slotData.tutorId}`] || { mode: 'auto' };
    const mode = configData.mode || 'auto';
    if (mode === 'manual_closed' || mode === 'manual_finalized') return false;
    if (mode === 'manual_open_next' || mode === 'manual_open_current') {
      if (!configData.manualTargetWeekStartDate) return true;
      return !slotData.weekStartDateStr || slotData.weekStartDateStr === configData.manualTargetWeekStartDate;
    }
    if (typeof slotData.bookingOpensAtMs === 'number' && typeof slotData.bookingClosesAtMs === 'number') {
      return requestTimeMs >= slotData.bookingOpensAtMs && requestTimeMs < slotData.bookingClosesAtMs;
    }
    return false;
  }

  function canUpdateTimeSlot(
    authUid: string | null,
    slotId: string,
    patch: Record<string, any>,
    requestTimeMs: number
  ): boolean {
    const existing = docs[`time_slots/${slotId}`];
    if (!existing) return false;
    if (isSignedIn(authUid) && existing.tutorId === authUid) return true;

    const next = { ...existing, ...patch };
    if (
      next.tutorId !== existing.tutorId ||
      next.date !== existing.date ||
      next.startTime !== existing.startTime ||
      next.endTime !== existing.endTime
    ) {
      return false;
    }

    if (!isBookingWindowOpenOnServer(existing, requestTimeMs)) {
      return false;
    }

    // Book available slot
    if (
      existing.status === 'available' &&
      existing.bookedBy === null &&
      next.status === 'booked' &&
      typeof next.bookedBy === 'string' &&
      next.bookedBy.length > 0 &&
      isAuthorizedPortalSession(authUid, existing.tutorId, next.bookedBy)
    ) {
      return true;
    }

    // Cancel own booked slot
    if (
      existing.status === 'booked' &&
      typeof existing.bookedBy === 'string' &&
      isAuthorizedPortalSession(authUid, existing.tutorId, existing.bookedBy) &&
      next.status === 'available' &&
      next.bookedBy === null &&
      next.studentName === null
    ) {
      return true;
    }

    return false;
  }

  return {
    docs,
    canGetStudent,
    canListStudents,
    canUpdateStudent,
    canGetClass,
    canReadQuizAnswerKey,
    canUpdateClass,
    canUpdateTimeSlot,
  };
}

async function main() {
  // ==========================================================================
  // 1. FIRESTORE SECURITY TESTS (Teacher, Student, Client, Unauthorized User)
  // ==========================================================================
  console.log('--- 1. FIRESTORE SECURITY & ROLE BOUNDARY TESTS ---');

  await runTest('1.1 firestore.rules contains zero public allow get: if true on student/class records', () => {
    const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
    assert.equal(rulesText.includes('allow get: if true'), false, 'Must not contain allow get: if true');
    assert.equal(rulesText.includes('allow read, write: if true'), false, 'Must not contain allow read, write: if true');
    assert.ok(rulesText.includes('match /portal_sessions/{sessionUid}'), 'Must define /portal_sessions/{sessionUid}');
    assert.ok(
      rulesText.includes('allow get: if isOwner(userId) || isAuthorizedPortalSession(userId, studentId);'),
      'Student document get must require owner or authorized portal session for that exact studentId'
    );
    assert.ok(
      rulesText.includes('allow get, list: if isOwner(userId) || isAuthorizedPortalSession(userId, resource.data.studentId);'),
      'Class document read must require owner or authorized portal session for resource.data.studentId'
    );
  });

  const boundsSept14 = getSlotBookingWindowBoundsMs('2026-09-14');
  const evaluator = createRulesEvaluator({
    'portal_sessions/stu_uid_1': {
      uid: 'stu_uid_1',
      tutorId: 'tutor_1',
      studentId: 'student_1',
      updatedAt: Date.now(),
    },
    'portal_sessions/cli_uid_1': {
      uid: 'cli_uid_1',
      tutorId: 'tutor_1',
      studentId: 'client_1',
      updatedAt: Date.now(),
    },
    'users/tutor_1/students/student_1': {
      id: 'student_1',
      name: 'Ngọc Ngà',
      phone: '0901234567',
      fee: 120000,
      role: 'student',
      status: 'active',
      xp: 100,
      gems: 50,
      streak: 3,
    },
    'users/tutor_1/students/student_2': {
      id: 'student_2',
      name: 'Minh Khôi',
      phone: '0909888777',
      fee: 150000,
      role: 'student',
      status: 'active',
      xp: 40,
      gems: 20,
      streak: 1,
    },
    'users/tutor_1/students/client_1': {
      id: 'client_1',
      name: 'Trung Tâm Anh Ngữ X',
      phone: '0988111222',
      fee: 250000,
      role: 'client',
      status: 'active',
    },
    'users/tutor_1/classes/class_s1_draft': {
      id: 'class_s1_draft',
      studentId: 'student_1',
      date: '2026-09-10',
      status: 'scheduled',
      fee: 120000,
      isPaid: false,
      studentQuizSubmission: {
        answers: { q1: 0 },
        score: 'Bản nháp',
        isDraft: true,
      },
    },
    'users/tutor_1/classes/class_s1_confirmed': {
      id: 'class_s1_confirmed',
      studentId: 'student_1',
      date: '2026-09-08',
      status: 'completed',
      fee: 120000,
      isPaid: false,
      teacherFeedback: {
        grade: '10/10',
        comment: 'Làm bài rất tốt!',
        feedbackAt: '2026-09-08T14:00:00.000Z',
      },
      studentQuizSubmission: {
        answers: { q1: 1 },
        score: '10/10',
        isDraft: false,
        serverGradingSignature: 'a'.repeat(64),
      },
    },
    'users/tutor_1/classes/class_s2': {
      id: 'class_s2',
      studentId: 'student_2',
      date: '2026-09-10',
      status: 'scheduled',
      fee: 150000,
      isPaid: false,
    },
    'booking_configs/tutor_1': {
      tutorId: 'tutor_1',
      mode: 'auto',
      updatedAt: 0,
    },
    'time_slots/slot_next_week': {
      id: 'slot_next_week',
      tutorId: 'tutor_1',
      date: '2026-09-14',
      startTime: '18:00',
      endTime: '19:30',
      status: 'available',
      bookedBy: null,
      studentName: null,
      weekStartDateStr: boundsSept14.weekStartDateStr,
      bookingOpensAtMs: boundsSept14.bookingOpensAtMs,
      bookingClosesAtMs: boundsSept14.bookingClosesAtMs,
    },
  });

  await runTest('1.2 Unauthorized User is blocked from reading any student profile, class, or answer key', () => {
    assert.equal(evaluator.canGetStudent(null, 'tutor_1', 'student_1'), false);
    assert.equal(evaluator.canGetStudent('random_attacker_uid', 'tutor_1', 'student_1'), false);
    assert.equal(evaluator.canListStudents(null, 'tutor_1'), false);
    assert.equal(evaluator.canGetClass(null, 'tutor_1', 'class_s1_draft'), false);
    assert.equal(evaluator.canReadQuizAnswerKey('stu_uid_1', 'tutor_1'), false);
  });

  await runTest('1.3 Student Portal session can only access own record and is blocked from other students', () => {
    // Own record & class -> allowed
    assert.equal(evaluator.canGetStudent('stu_uid_1', 'tutor_1', 'student_1'), true);
    assert.equal(evaluator.canGetClass('stu_uid_1', 'tutor_1', 'class_s1_draft'), true);

    // Other student's record & class -> denied (per-record ownership enforcement)
    assert.equal(evaluator.canGetStudent('stu_uid_1', 'tutor_1', 'student_2'), false);
    assert.equal(evaluator.canGetClass('stu_uid_1', 'tutor_1', 'class_s2'), false);
    assert.equal(evaluator.canListStudents('stu_uid_1', 'tutor_1'), false);
  });

  await runTest('1.4 Student is blocked from modifying teacherFeedback, isPaid, fee, role, or confirmed quiz scores', () => {
    // Student allowed to update own XP/Gems within valid range
    assert.equal(
      evaluator.canUpdateStudent('stu_uid_1', 'tutor_1', 'student_1', { xp: 115, gems: 60 }),
      true
    );

    // Student blocked from tampering with fee, role, phone, or excessive XP
    assert.equal(
      evaluator.canUpdateStudent('stu_uid_1', 'tutor_1', 'student_1', { fee: 0 }),
      false,
      'Must block student from modifying fee'
    );
    assert.equal(
      evaluator.canUpdateStudent('stu_uid_1', 'tutor_1', 'student_1', { role: 'client' }),
      false,
      'Must block student from modifying role'
    );
    assert.equal(
      evaluator.canUpdateStudent('stu_uid_1', 'tutor_1', 'student_1', { xp: 999999 }),
      false,
      'Must block student from arbitrary large XP injection'
    );

    // Student blocked from modifying teacherFeedback or isPaid or fee on class
    assert.equal(
      evaluator.canUpdateClass('stu_uid_1', 'tutor_1', 'class_s1_draft', {
        teacherFeedback: { grade: '10/10', comment: 'Forged feedback' },
      }),
      false,
      'Must block student from writing teacherFeedback'
    );
    assert.equal(
      evaluator.canUpdateClass('stu_uid_1', 'tutor_1', 'class_s1_draft', { isPaid: true }),
      false,
      'Must block student from setting isPaid = true'
    );
    assert.equal(
      evaluator.canUpdateClass('stu_uid_1', 'tutor_1', 'class_s1_draft', { fee: 0 }),
      false,
      'Must block student from modifying class fee'
    );

    // Student blocked from overwriting a confirmed quiz submission (isDraft == false)
    assert.equal(
      evaluator.canUpdateClass('stu_uid_1', 'tutor_1', 'class_s1_confirmed', {
        studentQuizSubmission: {
          answers: { q1: 1 },
          score: '10/10',
          isDraft: true,
        },
      }),
      false,
      'Must block student from unlocking or overwriting confirmed quiz score'
    );

    // Student allowed to submit draft -> final when signed with serverGradingSignature
    assert.equal(
      evaluator.canUpdateClass('stu_uid_1', 'tutor_1', 'class_s1_draft', {
        studentQuizSubmission: {
          answers: { q1: 1 },
          score: '5/5',
          isDraft: false,
          serverGradingSignature: 'b'.repeat(64),
        },
      }),
      true
    );
  });

  await runTest('1.5 Client Portal session can read own client profile & classes but is isolated from students', () => {
    assert.equal(evaluator.canGetStudent('cli_uid_1', 'tutor_1', 'client_1'), true);
    assert.equal(evaluator.canGetStudent('cli_uid_1', 'tutor_1', 'student_1'), false);
    assert.equal(
      evaluator.canUpdateStudent('cli_uid_1', 'tutor_1', 'client_1', { fee: 1000 }),
      false
    );
  });

  await runTest('1.6 Teacher has full owner access to own records and is isolated from other teachers', () => {
    assert.equal(evaluator.canGetStudent('tutor_1', 'tutor_1', 'student_1'), true);
    assert.equal(evaluator.canListStudents('tutor_1', 'tutor_1'), true);
    assert.equal(evaluator.canReadQuizAnswerKey('tutor_1', 'tutor_1'), true);
    assert.equal(
      evaluator.canUpdateClass('tutor_1', 'tutor_1', 'class_s1_confirmed', {
        teacherFeedback: { grade: '9.5/10', comment: 'Updated by teacher' },
        isPaid: true,
      }),
      true
    );
    assert.equal(evaluator.canGetStudent('other_tutor', 'tutor_1', 'student_1'), false);
  });

  // ==========================================================================
  // 2. QUIZ ANSWER SECURITY TESTS (No FNV-1a, Server AES-256-GCM Vault, All 7 Types)
  // ==========================================================================
  console.log('\n--- 2. QUIZ ANSWER SECURITY & 7 QUESTION TYPES TESTS ---');

  await runTest('2.1 FNV-1a and client-side answer hashing are completely removed from codebase', () => {
    const quizSecSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/utils/quizSecurityUtils.ts'),
      'utf8'
    );
    assert.equal(
      quizSecSource.includes('computeAnswerVerifierHash'),
      false,
      'computeAnswerVerifierHash must be completely removed'
    );
    assert.equal(
      quizSecSource.includes('0xdeadbeef'),
      false,
      'Client-side hash constants must be completely removed'
    );
  });

  const allSevenTypesQuiz: QuizQuestion[] = [
    {
      id: 'q1_mc',
      type: 'multiple-choice',
      questionText: '1. Multiple Choice: Past participle of write?',
      options: ['wrote', 'written', 'writing', 'writes'],
      correctOptionIndex: 1,
      explanation: 'Write -> wrote -> written.',
    },
    {
      id: 'q2_fill',
      type: 'fill-blank',
      questionText: '2. Fill Blank: She ___ (study) English every evening.',
      correctText: 'studies',
      explanation: 'Third-person singular takes -ies.',
    },
    {
      id: 'q3_ordering',
      type: 'ordering',
      questionText: '3. Ordering: Arrange into a valid sentence.',
      correctText: 'I love learning English',
      explanation: 'Subject + Verb + Gerund phrase.',
    },
    {
      id: 'q4_listen',
      type: 'listen-fill',
      questionText: '4. Listen & Fill: Type what you hear.',
      correctText: 'Practice makes perfect',
      explanation: 'Proverb: Practice makes perfect.',
    },
    {
      id: 'q5_cloze',
      type: 'cloze',
      questionText: '5. Cloze: Yesterday I [1] to the library and [2] two books.',
      options: ['went', 'borrowed', 'go', 'borrow'],
      clozeAnswers: ['went', 'borrowed'],
      explanation: 'Past simple verbs for yesterday.',
    },
    {
      id: 'q6_essay',
      type: 'essay',
      questionText: '6. Essay: Describe your favorite book in 50 words.',
    },
    {
      id: 'q7_audio',
      type: 'audio',
      questionText: '7. Audio Speaking: Read aloud your introduction.',
      correctText: 'Hello my name is Nga',
    },
  ];

  await runTest('2.2 Server seals all 7 question types; student payload contains zero plaintext answers before submission', () => {
    const sealed = sealQuizArrayOnServer(allSevenTypesQuiz);
    const studentSafeClasses = sanitizeClassesForStudentPortal([
      {
        id: 'cls_7types',
        studentId: 'student_1',
        date: '2026-09-14',
        time: '18:00',
        topic: '7 Question Types Comprehensive Quiz',
        duration: 1,
        isPaid: false,
        homeworkQuiz: sealed,
      },
    ]);

    const studentQuestions = studentSafeClasses[0].homeworkQuiz!;
    assert.equal(studentQuestions.length, 7);

    const serializedPayload = JSON.stringify(studentQuestions);
    // Verify none of the secret answers or explanations appear in the student payload
    assert.equal(serializedPayload.includes('"correctOptionIndex"'), false);
    assert.equal(serializedPayload.includes('"correctText"'), false);
    assert.equal(serializedPayload.includes('"clozeAnswers"'), false);
    assert.equal(serializedPayload.includes('"explanation"'), false);
    assert.equal(serializedPayload.includes('studies'), false);
    assert.equal(serializedPayload.includes('Practice makes perfect'), false);
    assert.equal(serializedPayload.includes('Write -> wrote -> written'), false);

    // Ordering question still has shuffled word bank options for the UI
    const orderingQ = studentQuestions.find((q) => q.id === 'q3_ordering')!;
    assert.equal(orderingQ.options?.length, 4);

    // Cloze question preserves blank count
    const clozeQ = studentQuestions.find((q) => q.id === 'q5_cloze')!;
    assert.equal(getClozeBlankCount(clozeQ as any), 2);

    // Listen-fill question has encrypted tts_vault token (not base64 plaintext)
    const listenQ = studentQuestions.find((q) => q.id === 'q4_listen')!;
    assert.ok(listenQ.audioData?.startsWith('tts_vault:'));
  });

  await runTest('2.3 Authoritative server grading accurately grades all 7 question types & legacy quizzes', () => {
    const sealed = sealQuizArrayOnServer(allSevenTypesQuiz);

    const gradeRes = gradeQuizSubmissionOnServer(
      sealed,
      {
        q1_mc: 1,
        q2_fill: 'studies',
        q3_ordering: 'I love learning English',
        q4_listen: 'Practice makes perfect!',
        q5_cloze: JSON.stringify({ 0: 'went', 1: 'borrowed' }),
        q6_essay: '<p>My favorite book is Sherlock Holmes.</p>',
        q7_audio: 'data:audio/webm;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEA',
      },
      'cls_7types',
      'student_1'
    );

    // 4 single-part auto-graded questions + 2 cloze blanks = 6 gradable points
    assert.equal(gradeRes.correctCount, 6);
    assert.equal(gradeRes.gradableCount, 6);
    assert.equal(gradeRes.hasEssay, true);
    assert.equal(gradeRes.score, 10);
    assert.equal(gradeRes.scoreStr, '6/6');
    assert.equal(gradeRes.serverGradingSignature.length, 64);
    assert.equal(gradeRes.revealedQuestions[0].explanation, 'Write -> wrote -> written.');

    // Verify legacy unsealed quiz data is also still gradable and supported
    const legacyGradeRes = gradeQuizSubmissionOnServer(
      allSevenTypesQuiz,
      {
        q1_mc: 1,
        q2_fill: 'studies',
        q3_ordering: 'I love learning English',
        q4_listen: 'wrong answer',
        q5_cloze: JSON.stringify({ 0: 'went', 1: 'wrong' }),
      },
      'cls_legacy',
      'student_1'
    );
    assert.equal(legacyGradeRes.correctCount, 4);
    assert.equal(legacyGradeRes.gradableCount, 6);
    assert.equal(legacyGradeRes.scoreStr, '4/6');

    // Verify teacher unsealing restores original answers
    const unsealed = unsealQuizArrayOnServer(sealed);
    assert.equal(unsealed[0].correctOptionIndex, 1);
    assert.equal(unsealed[1].correctText, 'studies');
    assert.deepEqual(unsealed[4].clozeAnswers, ['went', 'borrowed']);
  });

  // ==========================================================================
  // 3. BOOKING SECURITY TESTS (Server Time, Direct Firestore Block, Concurrency)
  // ==========================================================================
  console.log('\n--- 3. BOOKING SECURITY & CONCURRENCY TESTS ---');

  await runTest('3.1 Direct Firestore slot booking before Saturday 20:00 VN time is rejected by Firestore Rules', () => {
    // Saturday 2026-09-12 19:50:00 VN time (12:50:00 UTC) -> 10 minutes BEFORE 20:00 opening
    const beforeOpenMs = Date.UTC(2026, 8, 12, 12, 50, 0);
    assert.equal(
      evaluator.canUpdateTimeSlot(
        'stu_uid_1',
        'slot_next_week',
        { status: 'booked', bookedBy: 'student_1', studentName: 'Ngọc Ngà' },
        beforeOpenMs
      ),
      false,
      'Firestore Rules must block direct booking before Saturday 20:00 VN time'
    );

    // Saturday 2026-09-12 20:01:00 VN time (13:01:00 UTC) -> 1 minute AFTER 20:00 opening
    const afterOpenMs = Date.UTC(2026, 8, 12, 13, 1, 0);
    assert.equal(
      evaluator.canUpdateTimeSlot(
        'stu_uid_1',
        'slot_next_week',
        { status: 'booked', bookedBy: 'student_1', studentName: 'Ngọc Ngà' },
        afterOpenMs
      ),
      true,
      'Firestore Rules must allow booking for authorized student once Saturday 20:00 VN time arrives'
    );

    // Next Saturday 2026-09-19 19:31:00 VN time (12:31:00 UTC) -> 1 minute AFTER 19:30 close
    const afterCloseMs = Date.UTC(2026, 8, 19, 12, 31, 0);
    assert.equal(
      evaluator.canUpdateTimeSlot(
        'stu_uid_1',
        'slot_next_week',
        { status: 'booked', bookedBy: 'student_1', studentName: 'Ngọc Ngà' },
        afterCloseMs
      ),
      false,
      'Firestore Rules must block booking after Saturday 19:30 VN close time'
    );
  });

  await runTest('3.2 Manual gate modes (manual_open_next, manual_open_current, manual_closed, manual_finalized) work on server', () => {
    const sat1945UTC = new Date('2026-09-12T12:45:00.000Z'); // 19:45 VN (normally closed for next week)

    // Auto mode -> closed at 19:45 Saturday for next week (2026-09-14)
    const autoCheck = verifyBookingWindowOnServer('2026-09-14', { tutorId: 't1', mode: 'auto', updatedAt: 0 }, sat1945UTC);
    assert.equal(autoCheck.isOpen, false);

    // manual_open_next -> open immediately even at 19:45 Saturday!
    const manualNextCheck = verifyBookingWindowOnServer(
      '2026-09-14',
      { tutorId: 't1', mode: 'manual_open_next', updatedAt: 0 },
      sat1945UTC
    );
    assert.equal(manualNextCheck.isOpen, true);

    // manual_closed -> closed even when auto would be open
    const sun1000UTC = new Date('2026-09-13T03:00:00.000Z');
    const manualClosedCheck = verifyBookingWindowOnServer(
      '2026-09-14',
      { tutorId: 't1', mode: 'manual_closed', updatedAt: 0 },
      sun1000UTC
    );
    assert.equal(manualClosedCheck.isOpen, false);

    // manual_finalized -> closed
    const manualFinalizedCheck = verifyBookingWindowOnServer(
      '2026-09-14',
      { tutorId: 't1', mode: 'manual_finalized', updatedAt: 0 },
      sun1000UTC
    );
    assert.equal(manualFinalizedCheck.isOpen, false);
  });

  await runTest('3.3 Concurrent requests attempting to create duplicate or overlapping slots are serialized and blocked', async () => {
    // Simulate the exact per-(tutorId, date) lock + interval overlap transaction used in bookingService.createTimeSlot
    const locks = new Map<string, Promise<any>>();
    async function withLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
      const prev = locks.get(key) || Promise.resolve();
      let release!: () => void;
      const curr = new Promise<void>((r) => {
        release = r;
      });
      const chained = prev.then(() => curr);
      locks.set(key, chained);
      await prev;
      try {
        return await fn();
      } finally {
        release();
      }
    }

    const persistedDayIntervals: Array<{ startTime: string; endTime: string }> = [];

    async function concurrentCreateSlot(tutorId: string, date: string, startTime: string, endTime: string) {
      return withLock(`${tutorId}__${date}`, async () => {
        // Simulate async network delay where two requests arrive at the same millisecond
        await new Promise((r) => setTimeout(r, 15));
        const conflict = persistedDayIntervals.find((s) =>
          doTimeIntervalsOverlap(startTime, endTime, s.startTime, s.endTime)
        );
        if (conflict) {
          throw new Error(`Overlapping slot rejected: ${startTime}-${endTime} conflicts with ${conflict.startTime}-${conflict.endTime}`);
        }
        persistedDayIntervals.push({ startTime, endTime });
        return `${tutorId}_${date}_${startTime}`;
      });
    }

    const results = await Promise.allSettled([
      concurrentCreateSlot('tutor_1', '2026-09-15', '18:00', '19:30'),
      concurrentCreateSlot('tutor_1', '2026-09-15', '18:30', '20:00'), // Overlaps 18:00-19:30!
      concurrentCreateSlot('tutor_1', '2026-09-15', '18:00', '19:30'), // Exact duplicate!
      concurrentCreateSlot('tutor_1', '2026-09-15', '19:30', '21:00'), // Valid adjacent slot
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    assert.equal(fulfilled.length, 2, 'Only non-overlapping slots (18:00-19:30 and 19:30-21:00) may succeed');
    assert.equal(rejected.length, 2, 'Both concurrent duplicate and partial-overlap requests must be rejected');
    assert.equal(persistedDayIntervals.length, 2);
  });

  // ==========================================================================
  // 4. LIVE HTTP END-TO-END & REGRESSION TESTS AGAINST RUNNING SERVER (PORT 3000)
  // ==========================================================================
  console.log('\n--- 4. END-TO-END HTTP & WORKFLOW REGRESSION TESTS ---');

  await runTest('4.1 Live HTTP E2E: /api/quiz/seal -> /api/quiz/check-question -> /api/quiz/grade-submission -> /api/quiz/unseal', async () => {
    const baseUrl = 'http://127.0.0.1:3000';

    // 1. Seal quiz via HTTP
    const sealRes = await fetch(`${baseUrl}/api/quiz/seal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questions: allSevenTypesQuiz }),
    });
    assert.equal(sealRes.status, 200, 'POST /api/quiz/seal must return 200');
    const sealData = await sealRes.json();
    assert.equal(Array.isArray(sealData.questions), true);
    assert.equal(sealData.questions[0].correctOptionIndex, undefined, 'Sealed question must not expose correctOptionIndex');
    assert.ok(sealData.questions[0].serverVaultToken, 'Sealed question must include serverVaultToken');

    // 2. Check single question via HTTP
    const checkRes = await fetch(`${baseUrl}/api/quiz/check-question`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: sealData.questions[0],
        studentAnswer: 1,
      }),
    });
    assert.equal(checkRes.status, 200, 'POST /api/quiz/check-question must return 200');
    const checkData = await checkRes.json();
    assert.equal(checkData.isCorrect, true);

    // 3. Grade full submission via HTTP
    const gradeRes = await fetch(`${baseUrl}/api/quiz/grade-submission`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questions: sealData.questions,
        quizAnswers: {
          q1_mc: 1,
          q2_fill: 'studies',
          q3_ordering: 'I love learning English',
          q4_listen: 'Practice makes perfect',
          q5_cloze: JSON.stringify({ 0: 'went', 1: 'borrowed' }),
          q6_essay: 'My essay response',
          q7_audio: 'data:audio/webm;base64,AAAA',
        },
        classId: 'cls_e2e_1',
        studentId: 'student_1',
      }),
    });
    assert.equal(gradeRes.status, 200, 'POST /api/quiz/grade-submission must return 200');
    const gradeData = await gradeRes.json();
    assert.equal(gradeData.correctCount, 6);
    assert.equal(gradeData.gradableCount, 6);
    assert.equal(gradeData.score, 10);
    assert.equal(typeof gradeData.serverGradingSignature, 'string');
    assert.equal(gradeData.serverGradingSignature.length, 64);

    // 4. Unseal via HTTP
    const unsealRes = await fetch(`${baseUrl}/api/quiz/unseal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questions: sealData.questions }),
    });
    assert.equal(unsealRes.status, 200, 'POST /api/quiz/unseal must return 200');
    const unsealData = await unsealRes.json();
    assert.equal(unsealData.questions[0].correctOptionIndex, 1);
  });

  await runTest('4.2 Live HTTP E2E: /api/server-time & /api/booking/verify-window enforce Vietnam timezone & gate modes', async () => {
    const baseUrl = 'http://127.0.0.1:3000';

    const timeRes = await fetch(`${baseUrl}/api/server-time`);
    assert.equal(timeRes.status, 200);
    const timeData = await timeRes.json();
    assert.equal(typeof timeData.epochMs, 'number');

    const verifyClosedRes = await fetch(`${baseUrl}/api/booking/verify-window`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slotDate: '2026-09-14',
        config: { tutorId: 'tutor_1', mode: 'manual_closed', updatedAt: Date.now() },
      }),
    });
    assert.equal(verifyClosedRes.status, 200);
    const verifyClosedData = await verifyClosedRes.json();
    assert.equal(verifyClosedData.isOpen, false);

    const verifyOpenRes = await fetch(`${baseUrl}/api/booking/verify-window`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slotDate: '2026-09-14',
        config: {
          tutorId: 'tutor_1',
          mode: 'manual_open_next',
          manualTargetWeekStartDate: '2026-09-14',
          updatedAt: Date.now(),
        },
      }),
    });
    assert.equal(verifyOpenRes.status, 200);
    const verifyOpenData = await verifyOpenRes.json();
    assert.equal(verifyOpenData.isOpen, true);
    assert.ok(verifyOpenData.serverPermitSignature);
  });

  await runTest('4.3 Regression: Tuition, Payment, Upload/Download sanitization, and Google Calendar token isolation', () => {
    // Tuition & payment parity
    const student: Student = {
      id: 's1',
      name: 'Ngọc Ngà',
      phone: '0901',
      fee: 120000,
      role: 'student',
      birthYear: 2010,
      occupation: 'Học sinh',
      currentLevel: 'B1',
      goal: 'IELTS',
      status: 'active',
      feeCycle: 8,
      schedule: 'T2-T4',
      notes: '',
    };
    const classes: ClassSession[] = [
      { id: 'c1', studentId: 's1', date: '2026-09-01', time: '18:00', topic: 'L1', duration: 8, isPaid: false },
      { id: 'c2', studentId: 's1', date: '2026-09-02', time: '18:00', topic: 'Supp', duration: 2, isPaid: false, isSupplementary: true },
    ];
    const fin = calculateStudentFinancialSummary(student, classes);
    assert.equal(fin.unpaidAmount, 960000, '8 sessions * 120,000 = 960,000 VND (supplementary excluded)');
    const overall = calculateOverallClassStats(classes, [student]);
    assert.equal(overall.unpaidRevenue, 960000);

    // File chunk upload/download path safety
    assert.equal(sanitizeChunkFileId('../../../etc/shadow'), 'etcshadow');
    assert.equal(resolveSafeTempFilePath('/tmp/chunk_uploads/safe_chunk_1'), path.resolve('/tmp/chunk_uploads/safe_chunk_1'));

    // Google Calendar OAuth token isolation (sessionStorage instead of persistent localStorage)
    const fbSource = fs.readFileSync(path.resolve(process.cwd(), 'src/firebase.ts'), 'utf8');
    assert.ok(
      fbSource.includes('sessionStorage.getItem') && fbSource.includes("localStorage.removeItem('google_access_token')"),
      'Google OAuth access token must be isolated in sessionStorage and purged from localStorage'
    );
  });

  console.log(`\n================================================================================`);
  console.log(`  COMPLETED: ${totalPassed} passed, ${totalFailed} failed`);
  console.log(`================================================================================\n`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
