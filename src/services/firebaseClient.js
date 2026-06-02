const env = import.meta.env || {};

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

const requiredKeys = ['apiKey', 'authDomain', 'projectId', 'appId'];

export const firebaseEnabled = requiredKeys.every((key) => Boolean(firebaseConfig[key]));

let db = null;
let auth = null;
let emulatorConnected = false;
let authEmulatorConnected = false;

export async function getFirebaseDb() {
  if (!firebaseEnabled) return null;
  if (db) return db;

  const { initializeApp } = await import('firebase/app');
  const { connectFirestoreEmulator, getFirestore } = await import('firebase/firestore');
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);

  if (env.VITE_USE_FIREBASE_EMULATOR === 'true' && !emulatorConnected) {
    const host = (typeof window !== 'undefined' && window.location.hostname) || env.VITE_FIRESTORE_EMULATOR_HOST || '127.0.0.1';
    connectFirestoreEmulator(
      db,
      host,
      Number(env.VITE_FIRESTORE_EMULATOR_PORT || 8080),
    );
    emulatorConnected = true;
  }

  return db;
}

export async function getFirebaseAuth() {
  if (!firebaseEnabled) return null;
  if (auth) return auth;

  const { initializeApp } = await import('firebase/app');
  const { connectAuthEmulator, getAuth } = await import('firebase/auth');
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);

  if (env.VITE_USE_FIREBASE_EMULATOR === 'true' && !authEmulatorConnected) {
    const host = (typeof window !== 'undefined' && window.location.hostname) || env.VITE_FIRESTORE_EMULATOR_HOST || '127.0.0.1';
    connectAuthEmulator(
      auth,
      `http://${host}:9099`,
      { disableWarnings: true }
    );
    authEmulatorConnected = true;
  }

  return auth;
}
