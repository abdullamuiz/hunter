// Cloud is enabled only when every VITE_FIREBASE_* value is present (from .env.local). Otherwise: full guest/local mode.
export interface FirebaseEnv {
  apiKey: string; authDomain: string; projectId: string; storageBucket: string; messagingSenderId: string; appId: string;
}

export function readFirebaseEnv(env: Record<string, string | undefined> = import.meta.env): FirebaseEnv | null {
  const cfg = {
    apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN, projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET, messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID, appId: env.VITE_FIREBASE_APP_ID,
  };
  return Object.values(cfg).every((v) => typeof v === 'string' && v.trim().length > 0) ? (cfg as FirebaseEnv) : null;
}

export const isCloudConfigured = (env?: Record<string, string | undefined>) => readFirebaseEnv(env) !== null;
