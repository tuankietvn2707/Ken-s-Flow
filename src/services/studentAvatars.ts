import {doc, runTransaction, type Firestore} from 'firebase/firestore';
import { portraitById } from '../lib/learnerAvatars';

export type Assignment = {id: string; profileAvatar: string};

export async function assignMissingAvatars(db: Firestore, tutor: string, assignments: Assignment[]) {
  if (assignments.some(row => !portraitById(row.profileAvatar))) throw new Error('Ảnh không hợp lệ.');
  const refs = assignments.map(row => doc(db,'users',tutor,'students',row.id));
  return runTransaction(db, async tx => {
    const students = await Promise.all(refs.map(ref => tx.get(ref)));
    const updated: string[] = [];
    students.forEach((snap, i) => {
      if (!snap.exists() || snap.get('profileAvatar') || snap.get('avatar') || snap.get('status') === 'inactive') return;
      tx.update(refs[i], {profileAvatar: assignments[i].profileAvatar});
      updated.push(snap.id);
    });
    return updated;
  });
}
