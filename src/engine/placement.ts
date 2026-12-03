// Placement: a fit hunter can start above Rank E (max C), but only after the System observes them for a 7-day trial.
// Body: best body-fat estimate (scan > tape + BMI blend > BMI) AND waist ÷ height AND, if hips are logged, waist ÷ hip.
// Strength: the 20-minute Baseline circuit (engine/baseline.ts), redone inside the app during the trial.
// Placement = the lower of body and strength.
import { addDays, diffDays } from './time';
import type { Rank } from './types';
import { scoreBaseline, tierNeeds, type Baseline } from './baseline';

export type Sex = 'male' | 'female';
export const TRIAL_DAYS = 7;
export const TRIAL_MAX_DAYS = 14;
export const RETEST_FROM_DAY = 5;
export const TRIAL_WEIGH_INS = 4;
export const TRIAL_CLAIMS = 5;

/** US Navy tape method (cm). Women include hips, so lower-body fat counts. */
export function navyBodyFat(sex: Sex, heightCm: number, waistCm: number, neckCm?: number, hipCm?: number): number | null {
  if (!neckCm) return null;
  const r = (x: number) => Math.round(x * 10) / 10;
  if (sex === 'male') {
    if (waistCm - neckCm <= 0) return null;
    return r(495 / (1.0324 - 0.19077 * Math.log10(waistCm - neckCm) + 0.15456 * Math.log10(heightCm)) - 450);
  }
  if (!hipCm || waistCm + hipCm - neckCm <= 0) return null;
  return r(495 / (1.29579 - 0.35004 * Math.log10(waistCm + hipCm - neckCm) + 0.221 * Math.log10(heightCm)) - 450);
}

export interface FatEstimate { pct: number; source: 'scan' | 'tape+BMI' | 'BMI' }
/** Scan wins. Otherwise blend tape (circumferences) with BMI (total mass) so fat on hips, thighs or arms is not missed. */
export function bestBodyFat(bmiEst: number, navy: number | null, scan?: number): FatEstimate {
  if (scan) return { pct: scan, source: 'scan' };
  if (navy !== null) return { pct: Math.round(((navy + bmiEst) / 2) * 10) / 10, source: 'tape+BMI' };
  return { pct: bmiEst, source: 'BMI' };
}

export interface BodyIn { sex: Sex; heightCm: number; kg: number; waistCm: number; hipCm?: number; fat: FatEstimate }
export interface Check { label: string; met: boolean; show: string }

const FAT_MAX = { D: { male: 24, female: 31 }, C: { male: 17, female: 24 } } as const;
const WHTR_MAX = { D: 0.55, C: 0.5 } as const;
const WHR_MAX = { D: { male: 0.95, female: 0.9 }, C: { male: 0.9, female: 0.85 } } as const;

export function bodyChecks(tier: 'D' | 'C', b: BodyIn): Check[] {
  const whtr = b.waistCm / b.heightCm;
  const out: Check[] = [
    { label: `Body fat ≤ ${FAT_MAX[tier][b.sex]}%`, met: b.fat.pct <= FAT_MAX[tier][b.sex], show: `${b.fat.pct}% (${b.fat.source})` },
    { label: `Waist ÷ height < ${WHTR_MAX[tier]}`, met: whtr < WHTR_MAX[tier], show: whtr.toFixed(2) },
  ];
  if (b.hipCm) {
    const whr = b.waistCm / b.hipCm;
    out.push({ label: `Waist ÷ hip < ${WHR_MAX[tier][b.sex]}`, met: whr < WHR_MAX[tier][b.sex], show: whr.toFixed(2) });
  }
  return out;
}

export const bodyTier = (b: BodyIn): Rank => tierOf((t) => bodyChecks(t, b).every((c) => c.met));

/** Strength check for the card: points and moves needed for a tier. */
export function strengthChecks(tier: 'D' | 'C', bl: Baseline | undefined, b: BodyIn): Check[] {
  const sc = bl && bl.rounds > 0 ? scoreBaseline(bl, b.kg, b.sex) : null;
  const ok = sc ? (tier === 'D' ? sc.tier !== 'E' : sc.tier === 'C') : false;
  return [{ label: `20-min baseline: ${tierNeeds(tier)}`, met: ok, show: sc ? `${sc.points} points · ${bl!.rounds} rounds` : 'not done yet' }];
}

function tierOf(ok: (t: 'D' | 'C') => boolean): Rank { return ok('C') ? 'C' : ok('D') ? 'D' : 'E'; }
const ORDER = ['E', 'D', 'C'];
const lower = (a: Rank, b: Rank) => ORDER[Math.min(ORDER.indexOf(a), ORDER.indexOf(b))] as Rank;

export interface Placement { rank: Rank; body: Rank; strength: Rank }
/** Final placement: the lower of body and strength (strength from a completed baseline only). */
export function placeHunter(b: BodyIn, bl: Baseline | undefined): Placement {
  const body = bodyTier(b);
  const strength: Rank = bl && bl.rounds > 0 ? scoreBaseline(bl, b.kg, b.sex).tier : 'E';
  return { rank: lower(body, strength), body, strength };
}

/** Onboarding estimate: with no baseline yet, the body decides if a trial is worth starting (the retest decides the rank). */
export function estimatePlacement(b: BodyIn, bl: Baseline | undefined): Placement {
  const p = placeHunter(b, bl);
  return bl && bl.rounds > 0 ? p : { ...p, rank: p.body, strength: p.body };
}

// ---- Trial ----
export interface PlacementState {
  status: 'trial' | 'done' | 'skipped';
  startDay: string;
  estimate: Rank;
  retest?: Baseline;
  retestDay?: string;
  result?: Rank;
  endDay?: string;
}
export interface TrialEvidence { weighIns: number; waistLogged: boolean; claims: number }
export interface TrialView { day: number; checks: Check[]; canRetest: boolean; ready: boolean; expired: boolean }

export function trialView(p: PlacementState, today: string, e: TrialEvidence): TrialView {
  const day = diffDays(today, p.startDay) + 1;
  const checks: Check[] = [
    { label: `Weigh in on ${TRIAL_WEIGH_INS} days`, met: e.weighIns >= TRIAL_WEIGH_INS, show: `${Math.min(e.weighIns, TRIAL_WEIGH_INS)}/${TRIAL_WEIGH_INS}` },
    { label: 'Log your waist (neck and hips optional)', met: e.waistLogged, show: e.waistLogged ? 'done' : 'not yet' },
    { label: `Claim ${TRIAL_CLAIMS} Daily Quests`, met: e.claims >= TRIAL_CLAIMS, show: `${Math.min(e.claims, TRIAL_CLAIMS)}/${TRIAL_CLAIMS}` },
    { label: `Redo the 20-min baseline (from day ${RETEST_FROM_DAY})`, met: !!p.retest, show: p.retest ? 'done' : day >= RETEST_FROM_DAY ? 'ready' : `day ${RETEST_FROM_DAY}` },
  ];
  return { day, checks, canRetest: day >= RETEST_FROM_DAY, ready: day >= TRIAL_DAYS && checks.every((c) => c.met), expired: day > TRIAL_MAX_DAYS };
}

export const trialEnd = (p: PlacementState) => addDays(p.startDay, TRIAL_MAX_DAYS - 1);
