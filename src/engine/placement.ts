// Placement: a fit hunter can start above Rank E (max C), but only after the System observes them for a 7-day trial.
// Body: best body-fat estimate (scan > tape + BMI blend > BMI) AND waist ÷ height AND, if hips are logged, waist ÷ hip.
// Strength: the Hunter Assessment, retested inside the app during the trial. Placement = the lower of body and strength.
import { addDays, diffDays } from './time';
import type { Rank } from './types';

export type Sex = 'male' | 'female';
export const TRIAL_DAYS = 7;
export const TRIAL_MAX_DAYS = 14;
export const RETEST_FROM_DAY = 5;
export const TRIAL_WEIGH_INS = 4;
export const TRIAL_CLAIMS = 5;

/** Extra assessment items (the five starting-step tests live in program.BASE_TESTS). */
export const EXTRA_TESTS: Record<string, { label: string; unit: 'reps' | 'seconds' | 'minutes'; help: string }> = {
  pushFloor: { label: 'Floor push-ups (strict)', unit: 'reps', help: 'Hands under shoulders, body straight from head to heels, chest down to a fist’s height, full lockout. Stop when form breaks. Enter 0 if you cannot do one yet.' },
  splitSquat: { label: 'Split squats, each leg', unit: 'reps', help: 'Long stance, back knee lowers to a cushion, front heel stays down. Count the weaker leg. Skip (0) if your knee hurts.' },
  hollow: { label: 'Hollow body hold (seconds)', unit: 'seconds', help: 'Lie on your back, lower back pressed into the floor, arms and legs raised. Stop the clock when your lower back lifts. Knees bent is fine.' },
  walk1k: { label: 'Brisk 1 km walk (minutes)', unit: 'minutes', help: 'Walk 1 km as fast as you comfortably can on flat ground: no running. Use a map app or a known route. Lower is better; 0 = not done.' },
};

export interface Standard { id: string; label: string; need: (v: Record<string, number>, bar: boolean) => boolean; show: string }
const v0 = (v: Record<string, number>, k: string) => v[k] ?? 0;
const walk = (v: Record<string, number>, max: number) => v0(v, 'walk1k') > 0 && v0(v, 'walk1k') <= max;

export const STRENGTH: Record<'D' | 'C', Standard[]> = {
  D: [
    { id: 'push', label: 'Push', show: '5 floor or 15 incline push-ups', need: (v) => v0(v, 'pushFloor') >= 5 || v0(v, 'push') >= 15 },
    { id: 'squat', label: 'Squat', show: '20 squats', need: (v) => v0(v, 'squat') >= 20 },
    { id: 'core', label: 'Core', show: '30 s plank', need: (v) => v0(v, 'core') >= 30 },
    { id: 'pull', label: 'Pull', show: '8 rows (or 20 s hang)', need: (v, bar) => v0(v, 'pull') >= (bar ? 20 : 8) },
    { id: 'walk', label: 'Engine', show: '1 km walk ≤ 14 min', need: (v) => walk(v, 14) },
  ],
  C: [
    { id: 'push', label: 'Push', show: '15 floor push-ups', need: (v) => v0(v, 'pushFloor') >= 15 },
    { id: 'squat', label: 'Squat', show: '40 squats', need: (v) => v0(v, 'squat') >= 40 },
    { id: 'split', label: 'Single leg', show: '10 split squats each leg', need: (v) => v0(v, 'splitSquat') >= 10 },
    { id: 'core', label: 'Core', show: '60 s plank + 20 s hollow hold', need: (v) => v0(v, 'core') >= 60 && v0(v, 'hollow') >= 20 },
    { id: 'pull', label: 'Pull', show: '15 rows (or 45 s hang)', need: (v, bar) => v0(v, 'pull') >= (bar ? 45 : 15) },
    { id: 'walk', label: 'Engine', show: '1 km walk ≤ 11 min', need: (v) => walk(v, 11) },
  ],
};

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

export interface BodyIn { sex: Sex; heightCm: number; waistCm: number; hipCm?: number; fat: FatEstimate }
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

export function strengthChecks(tier: 'D' | 'C', v: Record<string, number>, bar: boolean): Check[] {
  return STRENGTH[tier].map((s) => ({ label: s.label, met: s.need(v, bar), show: s.show }));
}

const tierOf = (ok: (t: 'D' | 'C') => boolean): Rank => (ok('C') ? 'C' : ok('D') ? 'D' : 'E');

export interface Placement { rank: Rank; body: Rank; strength: Rank }
export function placeHunter(b: BodyIn, v: Record<string, number>, bar: boolean): Placement {
  const body = tierOf((t) => bodyChecks(t, b).every((c) => c.met));
  const strength = tierOf((t) => strengthChecks(t, v, bar).every((c) => c.met));
  const order = ['E', 'D', 'C'];
  return { rank: order[Math.min(order.indexOf(body), order.indexOf(strength))] as Rank, body, strength };
}

// ---- Trial ----
export interface PlacementState {
  status: 'trial' | 'done' | 'skipped';
  startDay: string;
  estimate: Rank;
  retest?: Record<string, number>;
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
    { label: `Placement test (from day ${RETEST_FROM_DAY})`, met: !!p.retest, show: p.retest ? 'done' : day >= RETEST_FROM_DAY ? 'ready' : `day ${RETEST_FROM_DAY}` },
  ];
  return { day, checks, canRetest: day >= RETEST_FROM_DAY, ready: day >= TRIAL_DAYS && checks.every((c) => c.met), expired: day > TRIAL_MAX_DAYS };
}

export const trialEnd = (p: PlacementState) => addDays(p.startDay, TRIAL_MAX_DAYS - 1);
