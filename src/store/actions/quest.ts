import { QUESTS, type DqKey } from '@/data';
import { claimRewards, dqSetRank, hiddenQuestTriggered, isClaimable, addToCounter } from '@/engine/dailyQuest';
import { rollHiddenQuestLoot, rollLoot } from '@/engine/loot';
import { PENALTY_REWARDS, startPenalty, survivePenalty } from '@/engine/penalty';
import { effortMet } from '@/engine/marks';
import { applyMarkClear } from './marks';
import { habitTickXp } from '@/engine/shadows';
import { countDay } from '@/engine/streak';
import { hhmmToMin } from '@/engine/time';
import { repo } from '@/db/repo';
import { now, rng } from '@/lib/clock';
import { endSession } from '@/engine/questSession';
import type { JournalEntry } from '@/engine/types';
import { SYSTEM } from '@/data';
import { escapeGame } from '@/engine/commitment';
import { baseDqItems, commitmentInfo, dqItems, inRecovery, kneePainNow, mults, questWhere, weekKeyNow } from '../selectors';
import type { TrainMode } from '@/engine/gymQuest';
import { planSwap, type SwapKey } from '@/engine/indoorSwap';
import { addGold, applyLoot, award, begin, reverse, type Work } from '../work';
import type { GetFn, SetFn } from '../useHunter';

export interface QuestActions {
  addCounter: (key: DqKey, delta: number) => Promise<void>;
  claimDailyQuest: () => Promise<boolean>;
  /** Swap today's walk for indoor work (picks = quest items that get extra reps; empty = cardio only). null = back to the walk. */
  swapWalk: (picks: SwapKey[] | null) => Promise<void>;
  /** Gym hunters: do today's quest at the gym or at home. Counts in the same unit carry over; others restart. */
  setQuestWhere: (where: TrainMode) => Promise<void>;
  enterPenalty: () => Promise<void>;
  survivePenalty: () => Promise<boolean>;
  /** Spend a Penalty Escape Shield: today's Penalty Zone closes and the missed day counts as rest. */
  escapePenalty: () => Promise<boolean>;
  toggleTick: (id: string) => Promise<void>;
  setJointFlag: (on: boolean) => Promise<void>;
  saveJournal: (j: Omit<JournalEntry, 'date'>) => Promise<void>;
}

const HABIT_IDS = SYSTEM.shadowHabits.habits.map((h) => h.id);
const QUEST_XP = Object.fromEntries([...QUESTS.vitals, ...QUESTS.training, ...QUESTS.recovery, ...QUESTS.weekly].map((q) => [q.id, q]));
const NUTRITION_SET = ['zero_roti', 'cutoff', 'protein_first'];

function feed(w: Work, text: string) {
  if (!w.kv) return;
  w.kv.feed = [{ id: `f${now()}${Math.random()}`, text, at: now() }, ...w.kv.feed].slice(0, 30);
}

export function questActions(get: GetFn, _set: SetFn): QuestActions {
  const iso = () => new Date(now()).toISOString();

  function checkHidden(w: Work) {
    const s = get();
    const snap = { ...s.snapshot(), game: w.game, today: w.today };
    const wk = weekKeyNow(snap);
    if (!w.today.dailyQuest.claimed || w.today.hiddenQuestDone) return;
    if (inRecovery(snap.profile, snap.today.date)) return; // no 'do double' challenge during pregnancy or recovery
    if (!hiddenQuestTriggered(w.today.dailyQuest, dqItems(snap), w.game.rank, kneePainNow(snap), wk, w.game.lastHiddenQuestWeek)) return;
    w.today.hiddenQuestDone = true;
    w.game.lastHiddenQuestWeek = wk;
    w.game.hiddenQuestDiscovered = true;
    if (!w.game.titles.includes('Hidden Path Walker')) w.game.titles = [...w.game.titles, 'Hidden Path Walker'];
    const loot = applyLoot(w, rollHiddenQuestLoot(), iso());
    w.overlays.push({ kind: 'questComplete', lines: ['HIDDEN QUEST CLEARED', 'Rare title: Hidden Path Walker'], loot, hidden: true });
  }

  return {
    addCounter: async (key, delta) => {
      const s = get();
      const w = begin(s);
      w.today.dailyQuest = addToCounter(w.today.dailyQuest, key, delta);
      // Only a walk counted in km adds to the distance counter (recovery walks count minutes).
      const walkKm = dqItems(s.snapshot()).find((i) => i.key === 'walk')?.unit === 'km';
      if (key === 'walk' && walkKm && delta !== 0 && !w.today.dailyQuest.walkSwap) w.game.counters.km = Math.max(0, Math.round((w.game.counters.km + delta) * 10) / 10);
      w.kv = { ...s.kv };
      checkHidden(w);
      await s.commit(w);
    },

    swapWalk: async (picks) => {
      const s = get();
      const p = s.today.dailyQuest;
      if (p.claimed || p.excused) return;
      const w = begin(s);
      const dq = { ...p };
      if (picks === null) {
        if (!p.walkSwap) return;
        dq.walk = p.walkSwap.walkedKm; // minutes done indoors do not become km
        delete dq.walkSwap;
      } else {
        const walked = p.walkSwap ? p.walkSwap.walkedKm : p.walk;
        dq.walkSwap = planSwap(baseDqItems(s.snapshot()), walked, picks);
        if (!p.walkSwap) dq.walk = 0; // the walk counter now counts indoor minutes
      }
      w.today.dailyQuest = dq;
      await s.commit(w);
    },

    setQuestWhere: async (where) => {
      const s = get();
      const p = s.today.dailyQuest;
      const snap = s.snapshot();
      if (p.claimed || p.excused || questWhere(snap) === where) return;
      const before = baseDqItems(snap);
      const dq = { ...p, where };
      const after = baseDqItems({ ...snap, today: { ...snap.today, dailyQuest: dq } });
      if (questWhere({ ...snap, today: { ...snap.today, dailyQuest: dq } }) !== where) return; // no gym routine yet
      for (const it of after) if (before.find((b) => b.key === it.key)?.unit !== it.unit) dq[it.key] = 0;
      if (p.walkSwap) dq.walkSwap = planSwap(after, p.walkSwap.walkedKm, Object.keys(p.walkSwap.extra) as SwapKey[]);
      const w = begin(s);
      w.today.dailyQuest = dq;
      await s.commit(w);
    },

    claimDailyQuest: async () => {
      const s = get();
      const snap = s.snapshot();
      const items = dqItems(snap);
      if (!isClaimable(s.today.dailyQuest, items, s.today.penalty.active)) return false;
      const m = mults(snap);
      const w = begin(s);
      w.kv = { ...s.kv };
      w.today.dailyQuest.claimed = true;
      // A running session ends with the claim; the hunter can still rate it.
      if (w.today.dailyQuest.session && w.today.dailyQuest.session.state !== 'done') w.today.dailyQuest.session = endSession(w.today.dailyQuest.session, now());
      w.today.dailyQuest.substitutions = items.filter((i) => i.substituted).map((i) => `${i.key}: ${i.label}`);
      Object.assign(w.game, countDay(w.game));
      const r = claimRewards(w.game.shields);
      w.game.shields += r.shield;
      w.game.statPoints += r.statPoints;
      const xp = award(w, r.xp, 'Daily Quest', 'dq:claim', m.xp);
      const gold = addGold(w, r.gold + r.recoveryGold, m.gold);
      const loot = applyLoot(w, rollLoot(rng), iso());
      w.game.counters.dailyQuests += 1;
      w.game.weeklyXp.quests += 1;
      if (dqSetRank(w.game.rank) === 'S') w.game.dqRankSCompleted += 1;
      const lines = [
        r.shield ? 'Status Recovery: +1 streak shield' : 'Status Recovery: shields full → +30 gold',
        `+${r.statPoints} stat points`, `+${xp} XP · +${gold} gold${(w.game.marks?.count ?? 0) > 0 ? ' (sealed)' : ''}`,
      ];
      w.overlays.push({ kind: 'questComplete', lines, loot });
      feed(w, `${s.profile.hunterName} claimed the Daily Quest`);
      // Extra effort: every item at 150 % clears one Penalty Mark (once a day).
      if ((w.game.marks?.count ?? 0) > 0 && w.game.marks!.effortDay !== w.today.date && effortMet(w.today.dailyQuest, items.map((i) => ({ key: i.key, target: i.target })))) {
        w.game = { ...w.game, marks: { ...w.game.marks!, effortDay: w.today.date } };
        applyMarkClear(w, 'Extra effort');
      }
      checkHidden(w);
      await s.commit(w);
      return true;
    },

    enterPenalty: async () => {
      const s = get();
      if (!s.today.penalty.active) return;
      const w = begin(s);
      w.today.penalty = startPenalty(w.today.penalty, now());
      await s.commit(w);
    },

    escapePenalty: async () => {
      const s = get();
      const p = s.today.penalty;
      if (!p.active || p.done) return false;
      const c = commitmentInfo(s.snapshot());
      const g = escapeGame(s.game, weekKeyNow(s.snapshot()), c.allowance);
      if (!g) return false;
      const w = begin(s);
      w.game = { ...g, counters: { ...g.counters } };
      w.today.penalty = { ...p, active: false, done: true, escaped: true };
      w.toasts.push({ text: `Escape shield used. Yesterday counts as a rest day. ${c.left - 1} left this week.`, tone: 'teal' });
      await s.commit(w);
      return true;
    },

    survivePenalty: async () => {
      const s = get();
      const done = survivePenalty(s.today.penalty, now());
      if (!done) return false;
      const w = begin(s);
      w.kv = { ...s.kv };
      w.today.penalty = done;
      w.game.statPoints += PENALTY_REWARDS.statPoints;
      award(w, PENALTY_REWARDS.xp, 'Penalty survived', 'penalty', mults(s.snapshot()).xp);
      w.game.counters.penaltiesSurvived += 1;
      const loot = applyLoot(w, rollLoot(rng), iso());
      w.overlays.push({ kind: 'penaltyCleared', loot });
      await s.commit(w);
      return true;
    },

    toggleTick: async (id) => {
      const s = get();
      const w = begin(s);
      const on = !w.today.ticks[id];
      w.today.ticks[id] = on;
      const key = `tick:${id}`;
      const habit = s.habits.find((h) => h.id === id);
      if (on) {
        const xp = HABIT_IDS.includes(id) ? habitTickXp(id, !!habit?.risen) : (QUEST_XP[id]?.xp ?? 0);
        const label = HABIT_IDS.includes(id) ? SYSTEM.shadowHabits.habits.find((h) => h.id === id)!.name : QUEST_XP[id]?.label ?? id;
        award(w, xp, label, key, mults(s.snapshot()).xp);
        if (id === 'lights_out') w.game.counters.lightsOutNights += 1;
        if (NUTRITION_SET.every((n) => w.today.ticks[n]) && w.today.xpAwarded['nutrition:day'] === undefined) {
          w.today.xpAwarded['nutrition:day'] = 0;
          w.game.counters.nutritionDays += 1;
        }
      } else {
        reverse(w, key);
        if (id === 'lights_out') w.game.counters.lightsOutNights = Math.max(0, w.game.counters.lightsOutNights - 1);
      }
      await s.commit(w);
    },

    setJointFlag: async (on) => {
      const s = get();
      const w = begin(s);
      w.today.jointHotSwollen = on;
      w.kv = { ...s.kv, jointFlagDays: on ? [...new Set([...s.kv.jointFlagDays, s.today.date])] : s.kv.jointFlagDays.filter((d) => d !== s.today.date) };
      if (on && w.today.penalty.active) w.today.penalty = { ...w.today.penalty, mode: 'mobility' };
      await s.commit(w);
    },

    saveJournal: async (j) => {
      const s = get();
      const entry: JournalEntry = { ...j, date: s.today.date };
      await repo.putJournal(entry);
      const w = begin(s);
      if (award(w, 25, 'Journal', 'journal', mults(s.snapshot()).xp) > 0) w.game.counters.journals += 1;
      if (entry.lightsOut && hhmmToMin(entry.lightsOut) <= hhmmToMin('23:30') && hhmmToMin(entry.lightsOut) >= 18 * 60 && !w.today.ticks.lights_out) {
        // Lights-out time reported in the journal counts for VIT once per day.
        w.today.ticks.lights_out = true;
        w.game.counters.lightsOutNights += 1;
      }
      _set({ journals: [entry, ...s.journals.filter((x) => x.date !== entry.date)] });
      await s.commit(w);
    },
  };
}
