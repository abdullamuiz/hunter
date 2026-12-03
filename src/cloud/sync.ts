// Sync engine: Dexie queue → Firestore (last-write-wins by updatedAt), and pull on a new device.
import { docPathFor, privateCollection, PRIVATE_KINDS } from './paths';

export interface SyncTarget {
  set(doc: string, data: Record<string, unknown>, merge: boolean): Promise<void>;
  get(doc: string): Promise<Record<string, unknown> | null>;
  list(collection: string): Promise<{ id: string; data: Record<string, unknown> }[]>;
  remove(doc: string): Promise<void>;
}

export interface QueueItem { id?: number; path: string; op: 'set' | 'delete'; data?: unknown; updatedAt: number }

/** Strip undefined (Firestore rejects it) and Blobs (photos never leave the device). */
export function clean(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(clean);
  if (v && typeof v === 'object') {
    if (typeof Blob !== 'undefined' && v instanceof Blob) return undefined;
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) if (x !== undefined) { const c = clean(x); if (c !== undefined) out[k] = c; }
    return out;
  }
  return v;
}

/** Push queued writes; returns ids that synced. Stops at the first failure (offline) and keeps the rest queued. */
export async function pushQueue(uid: string, items: QueueItem[], target: SyncTarget): Promise<number[]> {
  const done: number[] = [];
  for (const it of items) {
    const t = docPathFor(uid, it.path);
    try {
      if (t.field) await target.set(t.doc, { [t.field]: clean(it.data), [`${t.field}UpdatedAt`]: it.updatedAt }, true);
      else await target.set(t.doc, { ...(clean(it.data) as Record<string, unknown>), updatedAt: it.updatedAt }, false);
      if (it.id !== undefined) done.push(it.id);
    } catch {
      break;
    }
  }
  return done;
}

export interface PulledData { profile?: unknown; settings?: unknown; game?: unknown; private: Record<(typeof PRIVATE_KINDS)[number], Record<string, unknown>[]> }

/** Pull everything for a signed-in user (new device). */
export async function pullAll(uid: string, target: SyncTarget): Promise<PulledData | null> {
  const root = await target.get(`users/${uid}`);
  if (!root) return null;
  const priv = {} as PulledData['private'];
  for (const k of PRIVATE_KINDS) priv[k] = (await target.list(privateCollection(uid, k))).map((d) => d.data);
  return { profile: root.profile, settings: root.settings, game: root.game, private: priv };
}

/**
 * Start over: delete this user's private cloud copy (profile, game, days, body, journal, fasts, sessions) so the next
 * sign-in cannot pull the old hunter back. The public card and guild memberships are kept; the card is overwritten by the new hunter.
 */
export async function wipeCloud(uid: string, target: SyncTarget): Promise<void> {
  for (const k of PRIVATE_KINDS) {
    const col = privateCollection(uid, k);
    for (const d of await target.list(col)) await target.remove(`${col}/${d.id}`);
  }
  await target.remove(`users/${uid}`);
}

/** Last-write-wins: the remote copy is used only if it is newer than the local one. */
export const remoteWins = (localUpdatedAt: number | undefined, remoteUpdatedAt: number | undefined) => (remoteUpdatedAt ?? 0) > (localUpdatedAt ?? 0);
