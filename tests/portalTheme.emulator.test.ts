import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assertFails, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { portalThemePath, readSharedTheme, studentTheme, visualTheme } from '../src/utils/portalTheme';
import type { ThemeSettings } from '../src/types/theme';

// Run with FIRESTORE_EMULATOR_HOST pointing at a local Firestore emulator.
const env = await initializeTestEnvironment({
  projectId: 'demo-kensflow',
  firestore: { rules: readFileSync('firestore.rules', 'utf8') },
});
try {
  const tutorId = 'theme-teacher';
  const owner = env.authenticatedContext(tutorId).firestore();
  const path = portalThemePath(tutorId);
  const teacherDoc = owner.doc(path);
  await teacherDoc.delete();
  async function openStudent(id: string) {
    const student = env.authenticatedContext(id).firestore();
    const access = 'b'.repeat(64);
    await owner.doc(`users/${tutorId}/students/${id}`).set({ id });
    await owner.doc(`users/${tutorId}/portal_grants/${id}`).set({ access });
    await student.doc('portal_sessions/' + id).set({ uid: id, studentId: id, tutorId, access });
    return student.doc(path);
  }
  const first = await openStudent('theme-one');
  const local: ThemeSettings = {
    activeThemeId: 'default',
    subStyle: 'classic-red',
    isNationalDayEnabled: false,
  };
  assert.equal(studentTheme(local, readSharedTheme((await first.get()).data())), local);
  const themed = visualTheme({
    ...local,
    activeThemeId: 'tet',
    showTetBanner: true,
    enableTetMotion: false,
    enableChristmasMusic: true,
    customChristmasMusicData: 'local file',
    customChristmasMusicName: 'name',
  });
  assert.ok(!('customChristmasMusicData' in themed) && !('customChristmasMusicName' in themed));
  assert.ok(!('enableChristmasMusic' in themed));
  // Wait for an actual subscription before enabling sharing, then require a
  // second snapshot without reloading the page or fetching the document.
  await new Promise<void>((resolve, reject) => {
    let published = false;
    const timer = setTimeout(() => finish(Error('No shared theme snapshot')), 15000);
    const stop = first.onSnapshot(
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.fromCache) return;
        if (!published) {
          published = true;
          void teacherDoc.set({ enabled: true, appearance: themed }).catch(finish);
        } else if (readSharedTheme(snap.data())?.activeThemeId === 'tet') {
          finish();
        }
      },
      finish,
    );
    function finish(error?: Error) {
      clearTimeout(timer);
      stop();
      if (error) reject(error);
      else resolve();
    }
  });
  const late = await openStudent('theme-two');
  for (const student of [first, late]) {
    const applied = studentTheme(local, readSharedTheme((await student.get()).data()));
    assert.equal(applied.activeThemeId, 'tet');
    assert.equal(applied.enableTetMotion, false);
    assert.equal(applied.showTetBanner, true);
  }
  await assertFails(late.update({ enabled: false }));
  await assertFails(env.authenticatedContext('another-teacher').firestore().doc(path).get());
  await assertFails(env.unauthenticatedContext().firestore().doc(path).get());
  await teacherDoc.update({ appearance: visualTheme({ ...local, activeThemeId: 'national-day' }) });
  assert.equal(readSharedTheme((await late.get()).data())?.isNationalDayEnabled, true);
  await teacherDoc.update({ appearance: visualTheme({ ...local, activeThemeId: 'christmas' }) });
  assert.equal(
    studentTheme(local, readSharedTheme((await first.get()).data())).enableChristmasMusic,
    false,
  );
  await teacherDoc.update({ appearance: visualTheme(local) });
  assert.equal(readSharedTheme((await first.get()).data())?.activeThemeId, 'default');
  await teacherDoc.set({ enabled: false });
  assert.equal(studentTheme(local, readSharedTheme((await late.get()).data())), local);
  assert.equal(readSharedTheme({ enabled: true, appearance: { activeThemeId: 'unknown' } }), null);
  console.log('Shared theme, late join, isolation, personal fallback and visual-only scope passed');
} finally {
  await env.cleanup();
}
