import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Public client identifiers (same project as the mobile app). Access is
// controlled by firestore.rules and the admin claim, not by hiding these.
const app = initializeApp({
  apiKey: 'AIzaSyDJisyU0EFkzvzVLsOZP6byIHwkbmyv38g',
  authDomain: 'aquapure-435fd.firebaseapp.com',
  projectId: 'aquapure-435fd',
  storageBucket: 'aquapure-435fd.firebasestorage.app',
  messagingSenderId: '358614183494',
  appId: '1:358614183494:web:42c9b56677b3dd1be5e447',
});

export const auth = getAuth(app);
export const db = getFirestore(app);
