import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { firebase } from './firebase';
import type { SyncTarget } from './sync';

export const firestoreTarget = (): SyncTarget => ({
  async set(path, data, merge) {
    await setDoc(doc(firebase().db, path), data, { merge });
  },
  async get(path) {
    const s = await getDoc(doc(firebase().db, path));
    return s.exists() ? (s.data() as Record<string, unknown>) : null;
  },
  async list(path) {
    const s = await getDocs(collection(firebase().db, path));
    return s.docs.map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }));
  },
  async remove(path) {
    await deleteDoc(doc(firebase().db, path));
  },
});
