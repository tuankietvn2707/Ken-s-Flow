import { auth } from '../firebase';
import type { Student } from '../types';

const LEARNING_ORIGIN = 'https://ken-learning.vercel.app';

// Use only a server-signed link provisioned for this student's existing personal portal.
export function getLearningLaunchUrl(student: Student): string | null {
  if (!student.learningAccessUrl || student.status === 'inactive' || student.role === 'client') return null;
  try {
    const url = new URL(student.learningAccessUrl);
    if (url.origin !== LEARNING_ORIGIN || url.pathname !== '/' || !url.hash.startsWith('#access=')) return null;
    if (!student.learningAccessExpiresAt || student.learningAccessExpiresAt <= Date.now()) return null;
    return url.toString();
  } catch { return null; }
}

// Provisioning is best-effort after normal enrollment; missing server setup never blocks enrollment.
export async function ensureLearningAccess(student: Student): Promise<void> {
  if (!auth.currentUser || student.status === 'inactive' || student.role === 'client') return;
  if (getLearningLaunchUrl(student) && (student.learningAccessExpiresAt || 0) > Date.now() + 7 * 86400000) return;
  const token = await auth.currentUser.getIdToken();
  const response = await fetch(LEARNING_ORIGIN + '/api/learning-access', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ action: 'provision', studentId: student.id }),
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) throw new Error('Learning account is not activated; retry from Ken’s Learning teacher area.');
}
