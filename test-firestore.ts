import { initializeApp } from 'firebase/app';
import { getFirestore, doc, updateDoc, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  projectId: "tutorflow-def01",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function run() {
  try {
    const classRef = doc(db, 'users/7eFqCrWwuAbKehTAxrPmbHxCSAP2/classes/a16dadc4-b89f-4128-94ed-9ae03233d1b7');
    try {
      await updateDoc(classRef, { studentStatus: 'completed' });
      console.log('updateDoc success');
    } catch (e: any) {
      console.error('updateDoc error:', e.message);
    }
  } catch (e: any) {
    console.error(e.message);
  }
  process.exit(0);
}
run();
