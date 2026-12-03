import { RANKS } from '@/data';
import { emptyProgress } from './dailyQuest';
import { finalizeMarksDay, type MarkEvent } from './marks';
import { activatePenalty, inactivePenalty } from './penalty';
import { finalizeHabit, type HabitEvent } from './shadows';
import { finalizeStreak, type MissOutcome } from './streak';
import { addDays, diffDays, gameDayKey, weekKeyOfDay, weekdayOfKey } from './time';
import type { DayLog, GameState, Habit } from './types';

export type RolloverEvent =
  | { type: 'miss'; day: string; outcome: Exclude<MissOutcome, 'counted'> }
  | { type: 'penalty'; day: string }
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
 * Finalise every game day between the last rollover and now (04:00 boundary).
 * A missed day uses a shield (not back-to-back) or breaks the streak; either way the Penalty Zone opens today.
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

  for (let d = last; diffDays(today, d) > 0; d = addDays(d, 1)) {
    const log = inp.days[d];
    const counted = !!log && (log.dailyQuest.claimed || log.dailyQuest.excused);
    const res = finalizeStreak(game, d, counted);
    game = { ...game, ...res.state };
    if (res.outcome !== 'counted') {
      events.push({ type: 'miss', day: d, outcome: res.outcome });
    }
    // Penalty Marks: an unsurvived Penalty Zone becomes a mark; claimed days redeem marks; old sealed gold is lost.
    const mk = finalizeMarksDay(game.marks, d, { counted, penaltyUnsurvived: !!log?.penalty.active && !log.penalty.done });
    if (mk.events.length || game.marks) game = { ...game, marks: mk.marks, gold: game.gold + mk.released };
    events.push(...mk.events);
    habits = habits.map((h) => {
      const r = finalizeHabit(h, !!log?.ticks[h.id], d);
      if (r.event) events.push({ ...r.event, day: d });
      return r.habit;
    });
    finalized.push(d);
  }

  const todayLog = inp.days[today] ?? newDayLog(today, inp.trainingDays);
  const isMonarch = RANKS.indexOf(game.rank) >= RANKS.indexOf('M');
  // Penalty is decided by the day that just ended.
  const yesterdayMissed = events.some((e) => e.type === 'miss' && e.day === addDays(today, -1));
  if (yesterdayMissed && !isMonarch && !todayLog.penalty.active && !todayLog.penalty.done) {
    todayLog.penalty = activatePenalty(inp.kneePain, inp.jointHotSwollen || !!inp.gentle);
    events.push({ type: 'penalty', day: today });
  }

  const wk = weekKeyOfDay(today);
  if (game.weeklyXp.weekKey !== wk) {
    game = { ...game, weeklyXp: { weekKey: wk, xp: 0, gates: 0, quests: 0 } };
    events.push({ type: 'week', weekKey: wk });
  }

  game = { ...game, lastRolloverDay: today };
  return { changed: true, game, habits, today: todayLog, finalized, events };
}
