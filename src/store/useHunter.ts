import { create } from 'zustand';
import { db } from '@/db/schema';
import { repo } from '@/db/repo';
import { currentSideBoss, defeatedFrom, scaledMainBosses, sideBossDamage, sideBossGold } from '@/engine/bosses';
import { initialGame, seedProfile, seedSettings } from '@/engine/initial';
import { defaultSkillProgress } from '@/engine/program';
import { evaluateRank } from '@/engine/ranks';
import { newDayLog, rollover as engineRollover } from '@/engine/rollover';
import { initialHabits, habitName } from '@/engine/shadows';
import { addDays, diffDays, gameDayKey, weekdayOfKey } from '@/engine/time';
import { isDungeonBreak } from '@/engine/gates';
import { now } from '@/lib/clock';
import { RANKS } from '@/data';
import type { RunState } from '@/lib/gateRun';
import { avgs, inRecovery, journey, kneePainNow, menuRuleFor, rankInputs, type Snapshot } from './selectors';
import { gatesOpen, questDaysOf } from '@/engine/commitment';
import { addGold, award, begin, type Work } from './work';
import { emptyKv, type DataState, type KvState, type Toast } from './types';
import { questActions, type QuestActions } from './actions/quest';
import { markActions, type MarkActions } from './actions/marks';
import { vitalsActions, type VitalsActions } from './actions/vitals';
import { mealActions, type MealActions } from './actions/meals';
import { placementActions, type PlacementActions } from './actions/placement';
import { rankCheckActions, type RankCheckActions } from './actions/rankCheck';
import { bodyActions, type BodyActions } from './actions/body';
import { shopActions, type ShopActions } from './actions/shop';
import { profileActions, type ProfileActions } from './actions/profile';
import { gateActions, type GateActions } from './actions/gates';
import { postpartumActions, type PostpartumActions } from './actions/postpartum';
import { sessionActions, type SessionActions } from './actions/session';

export interface CoreActions {
  init: () => Promise<void>;
  reload: () => Promise<void>;
  tick: () => Promise<void>;
  runRollover: () => Promise<void>;
  commit: (w: Work) => Promise<void>;
  snapshot: () => Snapshot;
  dismissOverlay: () => void;
  dismissToast: (id: number) => void;
  toast: (text: string, tone?: Toast['tone']) => void;
}

export type HunterState = DataState & CoreActions & QuestActions & VitalsActions & BodyActions & ShopActions & ProfileActions & GateActions & MealActions & MarkActions & PlacementActions & RankCheckActions & PostpartumActions & SessionActions;

let toastId = 1;
const KV_KEY = 'state';

export type SetFn = (p: Partial<HunterState> | ((s: HunterState) => Partial<HunterState>)) => void;
export type GetFn = () => HunterState;

const placeholder = (): DataState => {
  const t = gameDayKey(Date.now());
  return {
    ready: false, now: Date.now(), profile: seedProfile(new Date().toISOString()), settings: seedSettings(), game: initialGame(t),
    today: newDayLog(t, []), recentDays: [], habits: [], skills: [], fasts: [], body: [], journals: [], sessions: [],
    inventory: [], rewards: [], kv: emptyKv(), overlays: [], toasts: [],
  };
};

async function loadAll(): Promise<Partial<DataState>> {
  const t = now();
  const today = gameDayKey(t);
  const [profile, settings, game, habits, skills, fasts, body, journals, sessions, inventory, rewards, kv, days] = await Promise.all([
    repo.getProfile(), repo.getSettings(), repo.getGame(), repo.getHabits(), repo.getSkills(), repo.recentFasts(14), repo.getBody(),
    repo.recentJournal(30), repo.recentSessions(60), repo.getInventory(), repo.getRewards(), repo.getKV<KvState>(KV_KEY, emptyKv()),
    repo.daysBetween(addDays(today, -14), today),
  ]);
  const activeRun = await repo.getKV<RunState | null>('activeRun', null);
  const active = fasts[0] && !fasts[0].endedAt ? fasts[0] : undefined;
  return {
    profile: profile!, settings: settings!, game: game!, habits, skills, fasts, activeFast: active, body, journals, sessions, inventory,
    rewards, kv: { ...emptyKv(), ...kv }, activeRun: activeRun ?? undefined, recentDays: days, today: days.find((d) => d.date === today) ?? newDayLog(today, settings!.trainingDays), now: t,
  };
}

async function seed() {
  const t = now();
  const day = gameDayKey(t);
  const profile = seedProfile(new Date(t).toISOString());
  await db.transaction('rw', [db.profile, db.settings, db.game, db.habits, db.skills, db.kv], async () => {
    await db.profile.put(profile);
    await db.settings.put(seedSettings());
    await db.game.put(initialGame(day));
    await db.habits.bulkPut(initialHabits());
    await db.skills.bulkPut(defaultSkillProgress(profile.equipment));
    await db.kv.put({ key: KV_KEY, value: emptyKv() });
  });
}

/** Boss and rank checks after any change. */
function progressChecks(w: Work, s: Snapshot) {
  if (!s.profile.onboardingDone) return;
  const snap: Snapshot = { ...s, game: w.game, today: w.today };
  const { avg7 } = avgs(snap);
  if (s.profile.goalType === 'lose') {
    const bosses = scaledMainBosses(s.profile.startWeightKg, s.profile.goalWeightKg);
    for (const b of defeatedFrom(bosses, w.game.bossIndex, avg7)) {
      const xp = award(w, b.xp, b.name, `boss:${b.id}`);
      const gold = addGold(w, b.gold);
      w.game.bossIndex = b.index + 1;
      w.game.defeatedBosses = [...w.game.defeatedBosses, { id: b.id, date: s.today.date }];
      w.overlays.push({ kind: 'bossDefeated', name: b.name, xp, gold });
    }
  }
  for (;;) {
    const side = currentSideBoss(w.game.defeatedSideBosses, s.profile.equipment);
    if (!side) break;
    const dmg = sideBossDamage(side, { streak: w.game.streak, waist: rankInputs(snap).waist, startWaistCm: s.profile.startWaistCm, prs: w.game.prs, equipment: s.profile.equipment });
    if (dmg < side.hp) break;
    const xp = award(w, side.xp, side.name, `side:${side.id}`);
    const gold = addGold(w, sideBossGold(side));
    w.game.defeatedSideBosses = [...w.game.defeatedSideBosses, side.id];
    w.overlays.push({ kind: 'bossDefeated', name: side.name, xp, gold });
  }
  const next = evaluateRank(w.game.rank, rankInputs(snap), journey(s.profile));
  if (RANKS.indexOf(next) > RANKS.indexOf(w.game.rank)) {
    w.game.rank = next;
    w.game.rankHistory = [...w.game.rankHistory, { rank: next, date: s.today.date }];
    if (next === 'S' && !w.game.sReachedOn) w.game.sReachedOn = s.today.date;
    w.overlays.push({ kind: 'reassessment', rank: next });
  }
}

export const useHunter = create<HunterState>()((set, get) => {
  const core: CoreActions = {
    snapshot: () => {
      const s = get();
      return {
        profile: s.profile, settings: s.settings, game: s.game, today: s.today, body: s.body, journals: s.journals, activeFast: s.activeFast,
        skills: s.skills, jointFlagDays: s.kv.jointFlagDays, supplements: s.kv.supplements, recentDays: s.recentDays, now: s.now,
      };
    },

    init: async () => {
      if (!(await repo.getProfile())) await seed();
      set({ ...(await loadAll()), ready: true });
      await get().runRollover();
      await get().checkFast();
    },

    reload: async () => {
      set({ ...(await loadAll()), ready: true });
    },

    commit: async (w) => {
      progressChecks(w, get().snapshot());
      const s = get();
      const ids = await Promise.all(w.newItems.map((i) => repo.putInventoryItem(i)));
      const items = w.newItems.map((i, k) => ({ ...i, id: ids[k] }));
      await repo.putGame(w.game);
      await repo.putDay(w.today);
      if (w.habits) await repo.putHabits(w.habits);
      if (w.skills) await repo.putSkills(w.skills);
      if (w.kv) await repo.putKV(KV_KEY, w.kv);
      const toasts = w.toasts.map((t) => ({ ...t, id: toastId++ }));
      set({
        game: w.game,
        today: w.today,
        recentDays: [...s.recentDays.filter((d) => d.date !== w.today.date), w.today],
        habits: w.habits ?? s.habits,
        skills: w.skills ?? s.skills,
        kv: w.kv ?? s.kv,
        inventory: [...s.inventory, ...items],
        overlays: [...s.overlays, ...w.overlays],
        toasts: [...s.toasts, ...toasts].slice(-4),
      });
    },

    runRollover: async () => {
      const s = get();
      const t = now();
      const today = gameDayKey(t);
      const from = s.game.lastRolloverDay || today;
      const span = Math.max(0, diffDays(today, from));
      const keys = Array.from({ length: span + 1 }, (_, i) => addDays(from, i));
      const logs = await repo.getDays(keys);
      const days = Object.fromEntries(keys.map((k, i) => [k, logs[i]]));
      const r = engineRollover({
        game: s.game, habits: s.habits, days, now: t, trainingDays: s.settings.trainingDays, kneePain: kneePainNow(s.snapshot()),
        jointHotSwollen: false, gentle: inRecovery(s.profile, today),
        questDays: questDaysOf(s.settings), menuRule: menuRuleFor(s.profile),
      });
      if (!r.changed && s.today.date === today) return;
      const kv: KvState = { ...s.kv };
      const w: Work = { ...begin({ ...s, game: r.game, today: r.today }), habits: r.habits, kv };
      w.today.trainingDay = s.settings.trainingDays.includes(weekdayOfKey(today));
      for (const e of r.events) {
        if (e.type === 'miss') w.toasts.push({ text: e.outcome === 'shield' ? 'One day missed. Shield used. Do not miss two.' : 'Dungeon break — the streak resets. Rise again today.', tone: 'red' });
        if (e.type === 'risen') {
          w.overlays.push({ kind: 'arise', habit: habitName(e.habitId) });
          kv.feed = [{ id: `f${t}${e.habitId}`, text: `Shadow risen: ${habitName(e.habitId)}`, at: t }, ...kv.feed].slice(0, 30);
        }
        if (e.type === 'mark') w.overlays.push({ kind: 'message', title: 'PENALTY MARK', body: `The Penalty Zone was not survived. Mark ${'I'.repeat(Math.min(3, e.count))} is now pending: XP is halved and new gold is sealed until every mark is cleared. Clear a mark with a 15-min Penalty Quest, 3 claimed Daily Quests in a row, or extra effort (150 % on every Daily Quest item).` });
        if (e.type === 'redeemed') {
          if (e.count === 0) w.overlays.push({ kind: 'message', title: 'SEAL BROKEN', body: `Three Daily Quests in a row. Every Penalty Mark is cleared.${e.released ? ` +${e.released} sealed gold released.` : ''} XP is back to normal.` });
          else w.toasts.push({ text: `Redemption: one Penalty Mark cleared. ${e.count} left.`, tone: 'teal' });
        }
        if (e.type === 'sealExpired') w.toasts.push({ text: `${e.lost} sealed gold crumbled (older than 7 days).`, tone: 'red' });
        if (e.type === 'penalty' && e.reason === 'menu') w.overlays.push({ kind: 'message', title: 'MENU DEVIATION', body: "Four off-plan days in a row. The Penalty Zone is open today: a 15-minute walk, never less food. Eat your planned meals as normal. Logging honestly is always right." });
        if (e.type === 'gatesUnlocked') w.overlays.push({ kind: 'message', title: 'GATES UNLOCKED', body: 'Fourteen days kept and 1,500 XP earned. The Gates are open. Enter your first one from the Gates tab.' });
        if (e.type === 'faded') w.toasts.push({ text: `${habitName(e.habitId)} has faded. Build it back, one day at a time.`, tone: 'violet' });
      }
      const clearDays = s.sessions.filter((x) => x.rewarded).map((x) => x.date);
      if (s.profile.onboardingDone)
        for (const f of r.finalized) {
          const d = addDays(f, -1);
          if (d >= s.game.programStartDate && gatesOpen(w.game) && !inRecovery(s.profile, d) && s.settings.trainingDays.includes(weekdayOfKey(d)) && isDungeonBreak(d, clearDays)) {
            kv.dungeonBreaks += 1;
            kv.raidHealed += 15;
          }
        }
      if (w.game.sReachedOn) w.game.monthsAtS = Math.floor(diffDays(today, w.game.sReachedOn) / 30);
      await get().commit(w);
      set({ now: t });
      await get().checkPlacement();
    },

    tick: async () => {
      const t = now();
      set({ now: t });
      if (gameDayKey(t) !== get().today.date) await get().runRollover();
      await get().checkFast();
    },

    dismissOverlay: () => set((s) => ({ overlays: s.overlays.slice(1) })),
    dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
    toast: (text, tone) => set((s) => ({ toasts: [...s.toasts, { id: toastId++, text, tone }].slice(-4) })),
  };

  const get2 = get as GetFn;
  const set2 = set as SetFn;
  return {
    ...placeholder(),
    ...core,
    ...questActions(get2, set2),
    ...markActions(get2, set2),
    ...vitalsActions(get2, set2),
    ...mealActions(get2, set2),
    ...placementActions(get2, set2),
    ...rankCheckActions(get2, set2),
    ...bodyActions(get2, set2),
    ...shopActions(get2, set2),
    ...profileActions(get2, set2),
    ...gateActions(get2, set2),
    ...postpartumActions(get2, set2),
    ...sessionActions(get2, set2),
  };
});

export const nowIso = () => new Date(now()).toISOString();
