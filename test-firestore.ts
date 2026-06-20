import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, collection, getDocs, query, where, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  projectId: "tutorflow-def01",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function run() {
  try {
    const d = await getDoc(doc(db, "users/test/students/test"));
    console.log("getDoc:", d.exists());
    const classesRef = collection(db, `users/test/classes`);
    const q = query(classesRef, where('studentId', '==', "test"));
    const classesSnap = await getDocs(q);
    console.log("getDocs:", classesSnap.size);

    const goalRef = doc(db, 'users/test/goals/test');
    try {
      await setDoc(goalRef, { test: 1 });
      console.log('setDoc success');
    } catch (e) {
      console.error('setDoc error:', e.message);
    }
  } catch (e) {
    console.error(e.message);
  }
  process.exit(0);
}
run();
