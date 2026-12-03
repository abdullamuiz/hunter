import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { docPathFor } from '@/cloud/paths';
import { clean, pullAll, pushQueue, remoteWins, wipeCloud, type SyncTarget } from '@/cloud/sync';
import { FORBIDDEN_KEYS, createThrottledWriter, toPublicCard } from '@/cloud/publicCard';
import { isCloudConfigured, readFirebaseEnv } from '@/cloud/config';
import { enqueueSync, pendingSync, setSyncEnabled } from '@/db/syncQueue';
import { initialGame, seedProfile } from '@/engine/initial';
import { initialHabits } from '@/engine/shadows';
import { useHunter } from '@/store/useHunter';
import { PrivacyScreen } from '@/screens/Privacy';
import { freshStore, onboarding } from './helpers';

function memoryTarget(fail = -1): SyncTarget & { docs: Map<string, Record<string, unknown>>; calls: number } {
  const docs = new Map<string, Record<string, unknown>>();
  const t = {
    docs, calls: 0,
    async set(path: string, data: Record<string, unknown>, merge: boolean) {
      if (t.calls++ === fail) throw new Error('offline');
      docs.set(path, merge ? { ...(docs.get(path) ?? {}), ...data } : data);
    },
    async get(path: string) { return docs.get(path) ?? null; },
    async remove(path: string) { docs.delete(path); },
    async list(col: string) { return [...docs.entries()].filter(([k]) => k.startsWith(col + '/') && !k.slice(col.length + 1).includes('/')).map(([k, v]) => ({ id: k.split('/').pop()!, data: v })); },
  };
  return t;
}

describe('cloud config flag', () => {
  it('is off unless every VITE_FIREBASE_* value is present', () => {
    expect(isCloudConfigured({})).toBe(false);
    const full = { VITE_FIREBASE_API_KEY: 'k', VITE_FIREBASE_AUTH_DOMAIN: 'd', VITE_FIREBASE_PROJECT_ID: 'p', VITE_FIREBASE_STORAGE_BUCKET: 'b', VITE_FIREBASE_MESSAGING_SENDER_ID: 'm', VITE_FIREBASE_APP_ID: 'a' };
    expect(isCloudConfigured(full)).toBe(true);
    expect(readFirebaseEnv({ ...full, VITE_FIREBASE_APP_ID: ' ' })).toBeNull();
    expect(isCloudConfigured()).toBe(false); // this build has no .env.local
  });
});

describe('Firestore paths', () => {
  it('maps top-level state to fields of users/{uid} and private data under users/{uid}/private', () => {
    expect(docPathFor('u1', 'game')).toEqual({ doc: 'users/u1', field: 'game' });
    expect(docPathFor('u1', 'private/days/2026-12-05')).toEqual({ doc: 'users/u1/private/days/entries/2026-12-05' });
    expect(docPathFor('u1', 'private/body/7').doc.split('/')).toHaveLength(6); // even = document path
    expect(() => docPathFor('u1', 'hunters/u1')).toThrow();
  });
});

describe('sync queue', () => {
  beforeEach(async () => { await freshStore(); });

  it('guest mode never queues; signed-in writes queue and coalesce per path', async () => {
    setSyncEnabled(false);
    await enqueueSync('game', { a: 1 });
    expect(await pendingSync()).toHaveLength(0);
    setSyncEnabled(true);
    await enqueueSync('game', { a: 1 });
    await enqueueSync('game', { a: 2 });
    await enqueueSync('private/days/2026-12-05', { cups: 3 });
    const q = await pendingSync();
    expect(q).toHaveLength(2);
    expect(q.find((x) => x.path === 'game')!.data).toEqual({ a: 2 });
    setSyncEnabled(false);
  });

  it('pushes in order, strips undefined, stops on the first failure (keeps the rest)', async () => {
    const t = memoryTarget(1);
    const done = await pushQueue('u1', [
      { id: 1, path: 'game', op: 'set', data: { level: 2, gone: undefined }, updatedAt: 10 },
      { id: 2, path: 'private/days/2026-12-05', op: 'set', data: { cups: 3 }, updatedAt: 11 },
      { id: 3, path: 'profile', op: 'set', data: { hunterName: 'M' }, updatedAt: 12 },
    ], t);
    expect(done).toEqual([1]);
    expect(t.docs.get('users/u1')).toEqual({ game: { level: 2 }, gameUpdatedAt: 10 });
  });

  it('pulls everything for a new device', async () => {
    const t = memoryTarget();
    await pushQueue('u1', [
      { id: 1, path: 'game', op: 'set', data: { level: 4 }, updatedAt: 1 },
      { id: 2, path: 'private/journal/2026-12-05', op: 'set', data: { win: 'walked' }, updatedAt: 2 },
    ], t);
    const r = await pullAll('u1', t);
    expect(r!.game).toEqual({ level: 4 });
    expect(r!.private.journal[0]).toMatchObject({ win: 'walked' });
    expect(await pullAll('nobody', t)).toBeNull();
  });

  it('start over wipes the private cloud copy (nothing to pull back) but keeps the public card', async () => {
    const t = memoryTarget();
    await pushQueue('u1', [
      { id: 1, path: 'game', op: 'set', data: { level: 4 }, updatedAt: 1 },
      { id: 2, path: 'private/days/2026-12-05', op: 'set', data: { cups: 3 }, updatedAt: 2 },
      { id: 3, path: 'private/body/2026-12-05', op: 'set', data: { weightKg: 86 }, updatedAt: 3 },
    ], t);
    await t.set('hunters/u1', { level: 4, guildIds: ['g1'] }, true);
    await wipeCloud('u1', t);
    expect(await pullAll('u1', t)).toBeNull();
    expect([...t.docs.keys()]).toEqual(['hunters/u1']);
  });

  it('last write wins and blobs never upload', () => {
    expect(remoteWins(5, 6)).toBe(true);
    expect(remoteWins(6, 5)).toBe(false);
    expect(clean({ a: new Blob(['x']), b: [1, undefined] })).toEqual({ b: [1, undefined] });
  });
});

describe('public card mapper', () => {
  const base = () => ({
    profile: { ...seedProfile('2026-12-05T00:00:00Z'), hunterName: 'Muiz' }, game: { ...initialGame('2026-12-05'), level: 7, streak: 9 },
    habits: initialHabits(), claimedToday: true, skillWeb: { persistence: 1 }, avg7: 72, ownedItems: [], guildIds: ['g1'], now: 1,
    journey: { startWeightKg: 86, goalWeightKg: 58, startWaistCm: 102.7, goalWaistCm: 80, goalType: 'lose' as const },
  });
  it('contains effort only — no body metric, health or journal field', () => {
    const c = toPublicCard(base());
    expect(c).toMatchObject({ hunterName: 'Muiz', level: 7, streak: 9, claimedToday: true, guildIds: ['g1'] });
    for (const k of FORBIDDEN_KEYS) expect(k in c).toBe(false);
    expect(JSON.stringify(c)).not.toMatch(/72|86|58|102\.7/);
  });
  it('journey % is shared only when opted in, as a percentage', () => {
    expect(toPublicCard(base()).journeyPct).toBeUndefined();
    const c = toPublicCard({ ...base(), profile: { ...base().profile, shareJourney: true } });
    expect(c.journeyPct).toBe(50);
  });
  it('the card writer sends at most one write per 30 s (latest wins)', async () => {
    let t = 0;
    const writes: number[] = [];
    const timers: (() => void)[] = [];
    const w = createThrottledWriter<number>(async (v) => { writes.push(v); }, 30_000, () => t, (fn) => { timers.push(fn); return 0 as never; });
    await w.push(1);
    t = 5_000; await w.push(2);
    t = 10_000; await w.push(3);
    expect(writes).toEqual([1]);
    t = 30_000; timers[0]();
    await Promise.resolve();
    expect(writes).toEqual([1, 3]);
  });
});

describe('Privacy screen without .env.local', () => {
  it('shows "Cloud not configured" and a live card preview', async () => {
    await freshStore();
    await useHunter.getState().completeOnboarding(onboarding);
    render(<PrivacyScreen />);
    expect(screen.getByText('Cloud not configured.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeDisabled();
    expect(screen.getByLabelText('Public card preview')).toHaveTextContent('Muiz');
    expect(screen.getByLabelText('Public card preview')).not.toHaveTextContent('86');
  });
});
