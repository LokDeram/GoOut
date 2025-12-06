import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAedgy5n4yz61lr9GGk76n-e1G6CCV3Ie4",
  authDomain: "goout-app-f0172.firebaseapp.com",
  projectId: "goout-app-f0172",
  storageBucket: "goout-app-f0172.firebasestorage.app",
  messagingSenderId: "703533590514",
  appId: "1:703533590514:web:a441cb5347cb4f5625ed6b",
  measurementId: "G-4XXBVCR0NQ"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);