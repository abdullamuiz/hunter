// Firebase init (auth + firestore only). Imported lazily, and only when isCloudConfigured().
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, type Firestore } from 'firebase/firestore';
import { readFirebaseEnv } from './config';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let fs: Firestore | null = null;

export function firebase(): { app: FirebaseApp; auth: Auth; db: Firestore } {
  if (!app) {
    const cfg = readFirebaseEnv();
    if (!cfg) throw new Error('Cloud not configured');
    app = initializeApp(cfg);
    auth = getAuth(app);
    fs = initializeFirestore(app, { localCache: persistentLocalCache() });
  }
  return { app, auth: auth!, db: fs! };
}
