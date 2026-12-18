import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";

/**
 * Client-side Firebase only. Values come from NEXT_PUBLIC_FIREBASE_* in .env.local.
 * Each variable is read by its full name so Next.js can inline it at build time.
 */
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export interface FirebaseClients {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  storage: FirebaseStorage;
}

let clients: FirebaseClients | null = null;

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.storageBucket &&
      firebaseConfig.appId,
  );
}

export const FIREBASE_NOT_CONFIGURED_MESSAGE =
  "Firebase isn't set up yet. Add the NEXT_PUBLIC_FIREBASE_* values to .env.local and restart the dev server.";

/** Lazily creates the Firebase clients in the browser. Null if not configured or on the server. */
export function getFirebase(): FirebaseClients | null {
  if (typeof window === "undefined" || !isFirebaseConfigured()) return null;
  if (!clients) {
    const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    clients = {
      app,
      auth: getAuth(app),
      db: getFirestore(app),
      storage: getStorage(app),
    };
  }
  return clients;
}

/** Like getFirebase(), but throws a readable error when Firebase is missing. */
export function requireFirebase(): FirebaseClients {
  const firebase = getFirebase();
  if (!firebase) throw new Error(FIREBASE_NOT_CONFIGURED_MESSAGE);
  return firebase;
}
