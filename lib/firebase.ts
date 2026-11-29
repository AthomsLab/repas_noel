import type { FirebaseApp, FirebaseOptions } from "firebase/app";
import type { Auth } from "firebase/auth";
import type { Firestore } from "firebase/firestore";
import { getApp, getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";

export type FirebaseConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
};

export type FirebaseBundle = {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
};

let bundle: FirebaseBundle | null = null;

function readEnv(value: string | undefined): string {
  return value?.trim() ?? "";
}

export function readFirebaseConfig(): FirebaseConfig | null {
  // Accès statique : Next n'inline les NEXT_PUBLIC_* dans le bundle client
  // que lorsqu'elles sont écrites en dur. Un process.env[nom] dynamique
  // reste vide dans le navigateur alors que le SSR le voit.
  const config = {
    apiKey: readEnv(process.env.NEXT_PUBLIC_FIREBASE_API_KEY),
    authDomain: readEnv(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN),
    projectId: readEnv(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID),
    storageBucket: readEnv(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET),
    messagingSenderId: readEnv(process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID),
    appId: readEnv(process.env.NEXT_PUBLIC_FIREBASE_APP_ID),
  };
  if (
    !config.apiKey ||
    !config.authDomain ||
    !config.projectId ||
    !config.storageBucket ||
    !config.messagingSenderId ||
    !config.appId
  ) {
    return null;
  }
  return config;
}

function connectLocalEmulators(auth: Auth, db: Firestore) {
  if (process.env.NEXT_PUBLIC_FIREBASE_EMULATOR !== "true") return;
  try {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  } catch (error) {
    console.debug("[Auth]", { error });
  }
  try {
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
  } catch (error) {
    console.debug("[Auth]", { error });
  }
}

export function getFirebase(): FirebaseBundle | null {
  if (typeof window === "undefined") return null;
  if (bundle) return bundle;
  const config: FirebaseOptions | null = readFirebaseConfig();
  if (!config) return null;
  const app = getApps().length > 0 ? getApp() : initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  connectLocalEmulators(auth, db);
  bundle = { app, auth, db };
  console.debug("[Auth]", { projectId: config.projectId, ready: true });
  return bundle;
}
