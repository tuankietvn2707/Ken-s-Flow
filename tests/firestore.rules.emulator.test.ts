/**
 * Firebase Emulator Security Rules Test Suite (`firestore.rules`)
 *
 * Covers:
 * 1. Teacher (`tutor_1`)
 * 2. Student (`student_session_uid` bound to `tutor_1` + `student_1` via `/portal_sessions/{uid}`)
 * 3. Client (`client_session_uid` bound to `tutor_1` + `client_1` via `/portal_sessions/{uid}`)
 * 4. Unauthorized User (unauthenticated & authenticated user bound to different student/tutor)
 *
 * Usage with Firebase Local Emulator Suite (requires Java 11+ on host/CI):
 *   npx firebase emulators:exec --only firestore "npx tsx tests/firestore.rules.emulator.test.ts"
 */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

export async function runFirestoreEmulatorSuiteIfAvailable() {
  let rulesUnitTesting: any;
  try {
    const pkgName = '@firebase/rules-unit-testing';
    rulesUnitTesting = await import(/* @vite-ignore */ pkgName);
  } catch {
    console.log(
      '[EmulatorTest] @firebase/rules-unit-testing package or JVM emulator not active in this container; use `firebase emulators:exec` in CI/local JVM environment.'
    );
    return { skipped: true };
  }

  const { initializeTestEnvironment, assertSucceeds, assertFails } = rulesUnitTesting;
  const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');

  const testEnv = await initializeTestEnvironment({
    projectId: 'tutorflow-security-audit',
    firestore: {
      rules,
      host: '127.0.0.1',
      port: Number(process.env.KENS_EMULATOR_PORT || '8080'),
    },
  });

  try {
    await testEnv.clearFirestore();

    // Seed initial data using security-rules-disabled context
    await testEnv.withSecurityRulesDisabled(async (context: any) => {
      const adminDb = context.firestore();
      await adminDb.doc('users/tutor_1/students/student_1').set({
        id: 'student_1',
        name: 'Ngọc Ngà',
        phone: '0901234567',
        fee: 120000,
        role: 'student',
        status: 'active',
        xp: 100,
        gems: 50,
        streak: 3,
      });
      await adminDb.doc('users/tutor_1/students/student_2').set({
        id: 'student_2',
        name: 'Minh Khôi',
        phone: '0909999999',
        fee: 150000,
        role: 'student',
        status: 'active',
        xp: 20,
        gems: 10,
        streak: 1,
      });
      await adminDb.doc('users/tutor_1/students/client_1').set({
        id: 'client_1',
        name: 'Đối Tác A',
        phone: '0988888888',
        fee: 250000,
        role: 'client',
        status: 'active',
      });
      await adminDb.doc('users/tutor_1/classes/class_1').set({
        id: 'class_1',
        studentId: 'student_1',
        date: '2026-09-14',
        time: '18:00',
        status: 'scheduled',
        fee: 120000,
        isPaid: false,
      });
      await adminDb.doc('users/tutor_1/classes/class_1/quizAnswerKeys/default').set({
        classId: 'class_1',
        questions: [{ id: 'q1', correctOptionIndex: 2 }],
      });
      await adminDb.doc('users/tutor_1/portal_grants/student_1').set({access:'a'.repeat(64)});
      await adminDb.doc('users/tutor_1/portal_grants/client_1').set({access:'b'.repeat(64)});
      await adminDb.doc('portal_sessions/stu_auth_1').set({
        uid: 'stu_auth_1', access:'a'.repeat(64),
        tutorId: 'tutor_1',
        studentId: 'student_1',
        updatedAt: Date.now(),
      });
      await adminDb.doc('portal_sessions/cli_auth_1').set({
        uid: 'cli_auth_1', access:'b'.repeat(64),
        tutorId: 'tutor_1',
        studentId: 'client_1',
        updatedAt: Date.now(),
      });
    });

    const teacherDb = testEnv.authenticatedContext('tutor_1').firestore();
    const student1Db = testEnv.authenticatedContext('stu_auth_1').firestore();
    const client1Db = testEnv.authenticatedContext('cli_auth_1').firestore();
    const unauthDb = testEnv.unauthenticatedContext().firestore();

    // 1. Unauthorized User: blocked from reading sensitive student data
    await assertFails(unauthDb.doc('users/tutor_1/students/student_1').get());
    await assertFails(unauthDb.doc('users/tutor_1/classes/class_1').get());

    // 2. Student 1: allowed to read own profile, blocked from reading student_2
    await assertSucceeds(student1Db.doc('users/tutor_1/students/student_1').get());
    await assertFails(student1Db.doc('users/tutor_1/students/student_2').get());
    await assertFails(student1Db.doc('users/tutor_1/classes/class_1/quizAnswerKeys/default').get());

    // 3. Student 1: blocked from modifying fee, role, teacherFeedback, or isPaid
    await assertFails(
      student1Db.doc('users/tutor_1/students/student_1').update({ fee: 0 })
    );
    await assertFails(
      student1Db.doc('users/tutor_1/classes/class_1').update({
        teacherFeedback: { grade: '10/10', comment: 'Hacked' },
      })
    );
    await assertFails(
      student1Db.doc('users/tutor_1/classes/class_1').update({ isPaid: true })
    );

    // 4. Client 1: allowed to read own client profile, blocked from reading student_1
    await assertSucceeds(client1Db.doc('users/tutor_1/students/client_1').get());
    await assertFails(client1Db.doc('users/tutor_1/students/student_1').get());

    // 5. Teacher: allowed full access to own students, classes, and quizAnswerKeys
    await assertSucceeds(teacherDb.doc('users/tutor_1/students/student_1').get());
    await assertSucceeds(teacherDb.doc('users/tutor_1/classes/class_1/quizAnswerKeys/default').get());

    assert.ok(true);
    return { skipped: false };
  } finally {
    await testEnv.cleanup();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runFirestoreEmulatorSuiteIfAvailable().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
