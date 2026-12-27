import { signInAnonymously } from 'firebase/auth';
import { doc, getDocFromServer, runTransaction, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

const pattern = /^[a-f0-9]{64}$/;
const portalUrl = (tutorId:string,studentId:string) =>
  window.location.origin + '/shared/' + tutorId + '/' + studentId;
const keyFromFragment = () => new URLSearchParams(window.location.hash.slice(1)).get('access');

// The teacher owns grants. IDs alone are never sufficient for a new pupil session.
export async function getTeacherShareLink(tutorId:string,studentId:string) {
  if (auth.currentUser?.uid !== tutorId) throw new Error('Cần tài khoản giáo viên.');
  const ref = doc(db,'users',tutorId,'portal_grants',studentId);
  const access = await runTransaction(db,async tx => {
    const grant = await tx.get(ref);
    if (grant.exists()) {
      if (!pattern.test(grant.get('access'))) throw new Error('Liên kết không hợp lệ.');
      return grant.get('access') as string;
    }
    const value = crypto.randomUUID().replaceAll('-','') + crypto.randomUUID().replaceAll('-','');
    tx.set(ref,{access:value});
    return value;
  });
  return portalUrl(tutorId,studentId) + '#access=' + access;
}

export async function currentShareLink(tutorId:string,studentId:string) {
  const uid = auth.currentUser?.uid;
  if (uid === tutorId) return getTeacherShareLink(tutorId,studentId);
  if (!uid) throw new Error('Cần đăng nhập.');
  const session = await getDocFromServer(doc(db,'portal_sessions',uid));
  if (session.get('tutorId') !== tutorId || session.get('studentId') !== studentId ||
      !pattern.test(session.get('access'))) throw new Error('Cần mở lại liên kết.');
  return portalUrl(tutorId,studentId) + '#access=' + session.get('access');
}

let pending: Promise<void> | undefined;
export function ensurePortalAccessSession(tutorId:string,studentId:string) {
  if (pending) return pending;
  pending = (async () => {
    await auth.authStateReady();
    const access = keyFromFragment();
    if (auth.currentUser?.uid !== tutorId) {
      if (!auth.currentUser && !access) throw new Error('Cần liên kết có mã truy cập.');
      const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
      if (access) {
        if (!pattern.test(access)) throw new Error('Mã truy cập không hợp lệ.');
        await setDoc(doc(db,'portal_sessions',user.uid),{uid:user.uid,tutorId,studentId,access});
      }
    }
    // Revalidate access online before rendering any previously cached profile.
    const student = await getDocFromServer(doc(db,'users',tutorId,'students',studentId));
    if (!student.exists()) throw new Error('Không tìm thấy học viên.');
    if (access) window.history.replaceState(null,'',location.pathname + location.search);
  })().finally(() => { pending = undefined; });
  return pending;
}
