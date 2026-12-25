
import { initializeApp, getApps, getApp } from 'firebase/app';

import {
  initializeAuth,
  getAuth,
  getReactNativePersistence
} from 'firebase/auth';

import { getFirestore } from 'firebase/firestore';

import AsyncStorage from '@react-native-async-storage/async-storage';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDJisyU0EFkzvzVLsOZP6byIHwkbmyv38g",
  authDomain: "aquapure-435fd.firebaseapp.com",
  projectId: "aquapure-435fd",
  storageBucket: "aquapure-435fd.firebasestorage.app",
  messagingSenderId: "358614183494",
  appId: "1:358614183494:web:42c9b56677b3dd1be5e447"
};

// Initialize Firebase
const app = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

// Initialize Authentication
let auth;

try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
} catch (error) {
  if (error.code === 'auth/already-initialized') {
    auth = getAuth(app);
  } else {
    throw error;
  }
}

// Initialize Firestore
const db = getFirestore(app);

export { app, auth, db };
