import { initializeApp, getApps, getApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

/** Default Web SDK configuration for the `voltzity` Firebase project. */
const DEFAULT_FIREBASE_CONFIG: FirebaseOptions = {
  apiKey:
    (typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string> }).env?.VITE_FIREBASE_API_KEY) ||
    'AIzaSyCGgy0HuwznyOEzpRH3rriC-43fOMlybMc',
  authDomain:
    (typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string> }).env?.VITE_FIREBASE_AUTH_DOMAIN) ||
    'voltzity.firebaseapp.com',
  projectId:
    (typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string> }).env?.VITE_FIREBASE_PROJECT_ID) ||
    'voltzity',
  storageBucket:
    (typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string> }).env?.VITE_FIREBASE_STORAGE_BUCKET) ||
    'voltzity.firebasestorage.app',
  messagingSenderId:
    (typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string> }).env?.VITE_FIREBASE_MESSAGING_SENDER_ID) ||
    '237898333135',
  appId:
    (typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string> }).env?.VITE_FIREBASE_APP_ID) ||
    '1:237898333135:web:400b05cb86a617bd2070ba',
};

/**
 * Returns the singleton Firebase App instance for Voltzity.
 *
 * @param config - Optional Firebase options override (defaults to `voltzity` project config).
 * @returns Initialized {@link FirebaseApp}.
 */
export function getFirebaseApp(config: FirebaseOptions = DEFAULT_FIREBASE_CONFIG): FirebaseApp {
  return getApps().length > 0 ? getApp() : initializeApp(config);
}

/**
 * Returns the singleton Firebase Auth instance.
 *
 * @returns {@link Auth} instance.
 */
export function getFirebaseAuth(): Auth {
  return getAuth(getFirebaseApp());
}

/**
 * Returns the singleton Cloud Firestore instance (`voltzity-db`).
 *
 * @returns {@link Firestore} instance.
 */
export function getFirebaseDb(): Firestore {
  return getFirestore(getFirebaseApp(), 'voltzity-db');
}
