// Cloud runtime: started only when configured. Auth → enable queue → push loop, public card writer, pull on a new device.
import { useHunter } from '@/store/useHunter';
import { setSyncEnabled, pendingSync, clearSynced } from '@/db/syncQueue';
import { db } from '@/db/schema';
import { useCloud } from './state';
import { completeRedirect, watchAuth } from './auth';
import { firestoreTarget } from './firestoreTarget';
import { pullAll, pushQueue, wipeCloud } from './sync';
import { createThrottledWriter, type PublicCard } from './publicCard';
import { buildCard } from './cardBuilder';
import { hunterDoc } from './paths';

let started = false;

export async function startCloud() {
  if (started) return;
  started = true;
  const target = firestoreTarget();
  await completeRedirect();
  const card = createThrottledWriter<PublicCard>((c) => target.set(hunterDoc(useCloud.getState().user!.uid), c as unknown as Record<string, unknown>, true), 30_000, Date.now);
  const push = async () => {
    const u = useCloud.getState().user;
    if (!u || !navigator.onLine) return;
    useCloud.setState({ status: 'syncing' });
    try {
      const done = await pushQueue(u.uid, await pendingSync(), target);
      await clearSynced(done);
      await card.push(buildCard(useCloud.getState().guildIds));
      useCloud.setState({ status: 'idle', lastSync: Date.now() });
    } catch {
      useCloud.setState({ status: 'error' });
    }
  };
  watchAuth(async (u) => {
    if (!u) {
      setSyncEnabled(false);
      useCloud.setState({ user: null, status: 'off' });
      return;
    }
    useCloud.setState({ user: { uid: u.uid, name: u.displayName ?? 'Hunter' }, status: 'idle' });
    const mine = await target.get(hunterDoc(u.uid)).catch(() => null);
    useCloud.setState({ guildIds: ((mine?.guildIds as string[] | undefined) ?? []).slice(0, 2) });
    setSyncEnabled(true);
    const local = await db.days.count();
    if (local <= 1) {
      const remote = await pullAll(u.uid, target);
      if (remote?.game) {
        await db.transaction('rw', [db.profile, db.settings, db.game, db.days, db.body, db.journal, db.fasts, db.sessions], async () => {
          if (remote.profile) await db.profile.put({ ...(remote.profile as object), avatarPhoto: useHunter.getState().profile.avatarPhoto } as never);
          if (remote.settings) await db.settings.put(remote.settings as never);
          await db.game.put(remote.game as never);
          await db.days.bulkPut(remote.private.days as never[]);
          await db.body.bulkPut(remote.private.body as never[]);
          await db.journal.bulkPut(remote.private.journal as never[]);
          await db.fasts.bulkPut(remote.private.fasts as never[]);
          await db.sessions.bulkPut(remote.private.sessions as never[]);
        });
        await useHunter.getState().reload();
      }
    } else {
      // First sign-in on this device: queue everything once.
      const s = useHunter.getState();
      await Promise.all([db.profile.put(s.profile), db.game.put(s.game)]);
      const { enqueueSync } = await import('@/db/syncQueue');
      const { profileForCloud } = await import('@/db/repo');
      await enqueueSync('profile', profileForCloud(s.profile));
      await enqueueSync('settings', s.settings);
      await enqueueSync('game', s.game);
    }
    await push();
  });
  setInterval(() => void push(), 60_000);
  window.addEventListener('online', () => void push());
  useHunter.subscribe((s, prev) => { if (s.game !== prev.game) void push(); });
}

/** Delete the signed-in user's private cloud copy (for "Start over"). Throws if offline so local data is never wiped alone. */
export async function wipeMyCloud(): Promise<void> {
  const u = useCloud.getState().user;
  if (!u) return;
  if (!navigator.onLine) throw new Error('offline');
  setSyncEnabled(false);
  try {
    await wipeCloud(u.uid, firestoreTarget());
  } finally {
    setSyncEnabled(true);
  }
}
