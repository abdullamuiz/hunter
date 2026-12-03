// The Rank Check: every 12 weeks of training the System offers the 20-minute circuit again (home or gym).
// The hunter takes it or keeps training. It updates strength steps (raise only); rank still comes from real results.
import type { BaselineMode, Baseline } from './baseline';
import { addDays, diffDays } from './time';

export const RANK_CHECK_DAYS = 84;

export interface RankCheckEntry { date: string; mode: BaselineMode; points: number; rounds: number; tier: 'E' | 'D' | 'C' }
export interface RankCheckState {
  /** First game day the check is offered. */
  nextDay: string;
  history: RankCheckEntry[];
  /** The last circuit, so the next check can repeat the same moves for a fair comparison. */
  last?: Baseline;
}

/** Before the first check the date comes from the program start: 12 weeks of training. */
export const rankCheckNext = (st: RankCheckState | undefined, programStart: string) => st?.nextDay ?? addDays(programStart, RANK_CHECK_DAYS);
export const rankCheckDue = (st: RankCheckState | undefined, programStart: string, today: string) => today >= rankCheckNext(st, programStart);
export const daysToCheck = (st: RankCheckState | undefined, programStart: string, today: string) => Math.max(0, diffDays(rankCheckNext(st, programStart), today));
/** Taking the check or choosing to keep training both move the next offer 12 weeks on. */
export const nextCheckFrom = (today: string) => addDays(today, RANK_CHECK_DAYS);
