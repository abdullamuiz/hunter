// Local queue of documents to push to Firestore when signed in (see src/cloud/sync.ts). Last-write-wins by updatedAt.
import { db } from './schema';

let enabled = false;
/** The cloud layer enables queueing once a user signs in; guest mode never queues. */
export function setSyncEnabled(on: boolean) { enabled = on; }
export const syncEnabled = () => enabled;

export async function enqueueSync(path: string, data: unknown, op: 'set' | 'delete' = 'set') {
  if (!enabled) return;
  const existing = await db.syncQueue.where('path').equals(path).first();
  const item = { path, op, data, updatedAt: Date.now() };
  if (existing?.id !== undefined) await db.syncQueue.put({ ...item, id: existing.id });
  else await db.syncQueue.add(item);
}

export const pendingSync = () => db.syncQueue.orderBy('id').toArray();
export const clearSynced = (ids: number[]) => db.syncQueue.bulkDelete(ids);
