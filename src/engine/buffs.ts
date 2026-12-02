import { MARK_XP_MULT } from './marks';
import { RANKS, type Rank } from '@/data';
import { MULT_CAP } from './xp';

export interface BuffContext { hydrated: boolean; streak: number; rank: Rank; penaltyActive: boolean; fastHours: number; /** Pending Penalty Marks. */ marks?: number }
export interface ActiveBuff { id: string; name: string; detail: string; debuff?: boolean }

const rankAtLeast = (r: Rank, min: Rank) => RANKS.indexOf(r) >= RANKS.indexOf(min);

export function rankRewardMult(rank: Rank): number {
  if (rankAtLeast(rank, 'B')) return 1.15;
  if (rankAtLeast(rank, 'C')) return 1.1;
  return 1;
}

const cap = (x: number) => Math.min(x, MULT_CAP);

/** Multiplier for ordinary XP gains. */
/** WEAKENED: XP is halved while any Penalty Mark is pending. */
const weakened = (c: BuffContext) => ((c.marks ?? 0) > 0 ? MARK_XP_MULT : 1);

export function xpMult(c: BuffContext): number {
  return cap(c.hydrated ? 1.1 : 1) * weakened(c);
}

/** Gate XP: hydrated × rank reward, capped ×1.3. */
export function gateXpMult(c: BuffContext): number {
  return cap((c.hydrated ? 1.1 : 1) * rankRewardMult(c.rank)) * weakened(c);
}

export function goldMult(c: BuffContext): number {
  return cap(c.streak >= 7 ? 1.05 : 1);
}

export function activeBuffs(c: BuffContext): ActiveBuff[] {
  const out: ActiveBuff[] = [];
  if (c.hydrated) out.push({ id: 'hydrated', name: 'HYDRATED', detail: '+10% XP today' });
  if (c.fastHours >= 12) out.push({ id: 'stealth', name: 'STEALTH', detail: `${c.fastHours.toFixed(1)} h` });
  if (c.streak >= 7) out.push({ id: 'on_fire', name: 'ON FIRE', detail: '+5% gold' });
  const rr = rankRewardMult(c.rank);
  if (rr > 1) out.push({ id: 'rank_reward', name: 'RANK REWARD', detail: `gate XP ×${rr.toFixed(2)}` });
  if (c.penaltyActive) out.push({ id: 'penalty', name: 'PENALTY', detail: 'Daily Quest claim locked', debuff: true });
  if ((c.marks ?? 0) > 0) out.push({ id: 'weakened', name: 'WEAKENED', detail: `XP ×${MARK_XP_MULT} · ${c.marks} mark${c.marks === 1 ? '' : 's'}`, debuff: true });
  return out;
}
