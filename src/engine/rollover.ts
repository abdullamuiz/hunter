import { RANKS } from '@/data';
import { emptyProgress } from './dailyQuest';
import { finalizeMarksDay, type MarkEvent } from './marks';
import { activatePenalty, inactivePenalty } from './penalty';
import { ALL_DAYS, dayKept, gatesOpen, isQuestDay, MENU_DEVIATION_DAYS, offPlanDay, type MissRecord } from './commitment';
import { finalizeHabit, type HabitEvent } from './shadows';
import { finalizeStreak, type MissOutcome } from './streak';
import { addDays, diffDays, gameDayKey, weekKeyOfDay, weekdayOfKey } from './time';
import type { DayLog, GameState, Habit } from './types';

export type RolloverEvent =
  | { type: 'miss'; day: string; outcome: Exclude<MissOutcome, 'counted'> }
  | { type: 'penalty'; day: string; reason: 'quest' | 'menu' }
  | { type: 'gatesUnlocked'; day: string }
  | { type: 'week'; weekKey: string }
  | MarkEvent
  | (HabitEvent & { day: string });

export function newDayLog(date: string, trainingDays: number[]): DayLog {
  return {
    date,
    dailyQuest: emptyProgress(),
    penalty: inactivePenalty(),
    cups: 0,
    trainingDay: trainingDays.includes(weekdayOfKey(date)),
    ticks: {},
    hydratedBuff: false,
    jointHotSwollen: false,
    mealTags: [],
    xpAwarded: {},
    gatesRewarded: [],
  };
}

export interface RolloverInput {
  game: GameState;
  habits: Habit[];
  days: Record<string, DayLog | undefined>;
  now: number;
  trainingDays: number[];
  kneePain: number;
  jointHotSwollen: boolean;
  /** Pregnancy or postpartum recovery: the Penalty Zone is seated mobility, never a brisk walk. */
  gentle?: boolean;
  /** Committed quest days (0 = Sunday). Missing = every day. Other days are rest days: no miss, no penalty. */
  questDays?: number[];
  /** 4 off-plan days in a row open the Penalty Zone. Off for pregnancy, postpartum, breastfeeding and food-sensitive flags. */
  menuRule?: boolean;
}

export interface RolloverResult {
  changed: boolean;
  game: GameState;
  habits: Habit[];
  today: DayLog;
  finalized: string[];
  events: RolloverEvent[];
}

/**
 * Finalise every game day between the last rollover and now (00:00 boundary).
 * Rest days (not a committed quest day) are neutral. A missed quest day uses a streak shield (not back-to-back)
 * or breaks the streak; either way the Penalty Zone opens today. So do 4 off-plan days in a row (menu rule).
 * Monarch: the Daily Quest is optional, so a miss never opens the Penalty Zone.
 */
export function rollover(inp: RolloverInput): RolloverResult {
  const today = gameDayKey(inp.now);
  let game = inp.game;
  let habits = inp.habits;
  const events: RolloverEvent[] = [];
  const finalized: string[] = [];
  const last = game.lastRolloverDay;

  if (!last || diffDays(today, last) <= 0) {
    const existing = inp.days[today] ?? newDayLog(today, inp.trainingDays);
    return { changed: !last, game: last ? game : { ...game, lastRolloverDay: today }, habits, today: existing, finalized, events };
  }

  const questDays = inp.questDays ?? ALL_DAYS;
  const wasOpen = gatesOpen(game);
  const misses: Record<string, MissRecord> = {};
  let menuHit: string | undefined;
  for (let d = last; diffDays(today, d) > 0; d = addDays(d, 1)) {
    const log = inp.days[d];
    const quest = isQuestDay(questDays, d);
    const counted = !!log && (log.dailyQuest.claimed || log.dailyQuest.excused);
    const runBefore = game.cleanRun?.count ?? 0;
    if (quest) {
      const streakBefore = game.streak;
      const res = finalizeStreak(game, d, counted);
      game = { ...game, ...res.state };
      if (res.outcome !== 'counted') {
        events.push({ type: 'miss', day: d, outcome: res.outcome });
        misses[d] = { day: d, reason: 'quest', streakBefore, shieldUsed: res.outcome === 'shield', runBefore };
      }
    }
    game = { ...game, cleanRun: { count: dayKept(questDays, d, log) ? runBefore + 1 : 0, lastDay: d } };
    // Penalty Marks: an unsurvived Penalty Zone becomes a mark; claimed days redeem marks; rest days change nothing.
    const mk = finalizeMarksDay(game.marks, d, { counted, penaltyUnsurvived: !!log?.penalty.active && !log.penalty.done, rest: !quest });
    if (mk.events.length || game.marks) game = { ...game, marks: mk.marks, gold: game.gold + mk.released };
    events.push(...mk.events);
    // Menu rule: honest off-plan days in a row (a Reward meal is never off plan).
    let run = inp.menuRule && offPlanDay(log) ? (game.menuRun ?? 0) + 1 : 0;
    if (run >= MENU_DEVIATION_DAYS) { menuHit = d; run = 0; }
    game = { ...game, menuRun: run };
    habits = habits.map((h) => {
      const r = finalizeHabit(h, !!log?.ticks[h.id], d);
      if (r.event) events.push({ ...r.event, day: d });
      return r.habit;
    });
    finalized.push(d);
  }

  const todayLog = inp.days[today] ?? newDayLog(today, inp.trainingDays);
  const isMonarch = RANKS.indexOf(game.rank) >= RANKS.indexOf('M');
  // Penalty is decided by the day that just ended (23:59 yesterday).
  const y = addDays(today, -1);
  const reason: 'quest' | 'menu' | undefined = misses[y] && !isMonarch ? 'quest' : menuHit === y ? 'menu' : undefined;
  if (reason && !todayLog.penalty.active && !todayLog.penalty.done) {
    todayLog.penalty = { ...activatePenalty(inp.kneePain, inp.jointHotSwollen || !!inp.gentle), reason };
    events.push({ type: 'penalty', day: today, reason });
    game = { ...game, lastMiss: misses[y] ?? { day: y, reason: 'menu', streakBefore: game.streak, shieldUsed: false, runBefore: game.cleanRun?.count ?? 0 } };
  } else if (game.lastMiss && game.lastMiss.day < y) {
    game = { ...game, lastMiss: undefined };
  }

  if (!wasOpen && gatesOpen(game)) {
    game = { ...game, gatesUnlocked: true };
    events.push({ type: 'gatesUnlocked', day: today });
  }

  const wk = weekKeyOfDay(today);
  if (game.weeklyXp.weekKey !== wk) {
    game = { ...game, weeklyXp: { weekKey: wk, xp: 0, gates: 0, quests: 0 } };
    events.push({ type: 'week', weekKey: wk });
  }

  game = { ...game, lastRolloverDay: today };
  return { changed: true, game, habits, today: todayLog, finalized, events };
}
