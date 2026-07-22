import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence, inMemoryPersistence, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';

console.log(typeof initializeAuth);
