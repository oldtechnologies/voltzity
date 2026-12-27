import { initializeApp, getApps, getApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getRuntimeEnv } from '../utils/runtimeEnv';

/** Reads Web SDK configuration lazily from host runtime `VITE_FIREBASE_*` environment variables. */
function readFirebaseConfig(): FirebaseOptions {
  return {
    apiKey: getRuntimeEnv('VITE_FIREBASE_API_KEY'),
    authDomain: getRuntimeEnv('VITE_FIREBASE_AUTH_DOMAIN'),
    projectId: getRuntimeEnv('VITE_FIREBASE_PROJECT_ID'),
    storageBucket: getRuntimeEnv('VITE_FIREBASE_STORAGE_BUCKET'),
    messagingSenderId: getRuntimeEnv('VITE_FIREBASE_MESSAGING_SENDER_ID'),
    appId: getRuntimeEnv('VITE_FIREBASE_APP_ID'),
  };
}

/**
 * Returns the singleton Firebase App instance for Voltzity.
 *
 * @param config - Optional Firebase options override (defaults to host runtime env config).
 * @returns Initialized {@link FirebaseApp}.
 */
export function getFirebaseApp(config?: FirebaseOptions): FirebaseApp {
  return getApps().length > 0 ? getApp() : initializeApp(config ?? readFirebaseConfig());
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
