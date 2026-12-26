import { initializeApp, getApps, getApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

function readViteEnv(key: string): string {
  if (typeof import.meta === 'undefined') return '';
  const env = (import.meta as { env?: Record<string, string | undefined> }).env;
  return env?.[key]?.trim() ?? '';
}

/** Web SDK configuration loaded from `VITE_FIREBASE_*` environment variables. */
const DEFAULT_FIREBASE_CONFIG: FirebaseOptions = {
  apiKey: readViteEnv('VITE_FIREBASE_API_KEY'),
  authDomain: readViteEnv('VITE_FIREBASE_AUTH_DOMAIN'),
  projectId: readViteEnv('VITE_FIREBASE_PROJECT_ID'),
  storageBucket: readViteEnv('VITE_FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: readViteEnv('VITE_FIREBASE_MESSAGING_SENDER_ID'),
  appId: readViteEnv('VITE_FIREBASE_APP_ID'),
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
