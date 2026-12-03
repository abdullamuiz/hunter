// Indoor swap for the Daily Quest walk: skip the walk today, do indoor work with the same energy instead.
// Energy in MET-minutes (Compendium of Physical Activities): brisk walk ≈ 3.8 MET at 12 min/km, run-walk ≈ 52 and
// run ≈ 59 MET-min per km, indoor cardio (marching, stairs, step-ups, dancing, shadow boxing) ≈ 4 MET.
// Reps cost far less than walking, so the "more reps" option adds a doable +50% to the moves the hunter picks and
// shortens the cardio by exactly the energy those reps cover. It never replaces the walk with reps alone.
import type { QuestItem } from './dailyQuest';

export type SwapKey = 'push' | 'core' | 'legs';
export interface WalkSwap {
  mode: 'cardio' | 'reps';
  /** Indoor cardio minutes (the walk counter now counts minutes). */
  minutes: number;
  /** Extra reps or seconds added to the chosen quest items. */
  extra: Partial<Record<SwapKey, number>>;
  /** km already walked when swapping (restored if the hunter goes back to the walk). */
  walkedKm: number;
}

export const CARDIO_MET = 4;
export const EXTRA_SHARE = 0.5;
/** MET-minutes per km by walk type. */
export function metMinPerKm(label: string): number {
  const l = label.toLowerCase();
  return l.startsWith('run-walk') ? 52 : l.startsWith('run') ? 59 : 3.8 * 12;
}
/** MET-minutes per rep (or per second for holds): push-ups ~8 MET at ~2.5 s, squats/sit-to-stands ~5 MET at ~2.5 s, sit-ups ~6 MET, holds ~3.8 MET. */
export function metMinPerUnit(key: SwapKey, unit: string): number {
  if (unit === 'sec') return 3.8 / 60;
  return key === 'push' ? 0.33 : key === 'legs' ? 0.21 : 0.25;
}

const walkItem = (items: QuestItem[]) => items.find((i) => i.key === 'walk' && i.unit === 'km');

/** Energy of the walk still to do (MET-min). */
export function walkEnergyLeft(items: QuestItem[], walkedKm: number): number {
  const w = walkItem(items);
  return w ? Math.max(0, w.target - walkedKm) * metMinPerKm(w.label) : 0;
}

/** Plan a swap. `picks` empty → cardio only. Minutes are rounded up; at least 5 when any walk is left. */
export function planSwap(items: QuestItem[], walkedKm: number, picks: SwapKey[]): WalkSwap {
  const energy = walkEnergyLeft(items, walkedKm);
  const extra: Partial<Record<SwapKey, number>> = {};
  let covered = 0;
  for (const k of picks) {
    const it = items.find((i) => i.key === k);
    if (!it) continue;
    const step = it.unit === 'sec' ? 10 : 5;
    const add = Math.max(step, Math.round((it.target * EXTRA_SHARE) / step) * step);
    extra[k] = add;
    covered += add * metMinPerUnit(k, it.unit);
  }
  const left = Math.max(0, energy - covered);
  const minutes = energy <= 0 ? 0 : Math.max(5, Math.ceil(left / CARDIO_MET));
  return { mode: picks.length ? 'reps' : 'cardio', minutes, extra, walkedKm };
}

/** Quest items with a swap applied: the walk becomes indoor cardio minutes, picked items gain their extra. */
export function withSwap(items: QuestItem[], s: WalkSwap | undefined): QuestItem[] {
  if (!s) return items;
  return items.map((it) => {
    if (it.key === 'walk') return { ...it, label: 'Indoor cardio', target: s.minutes, unit: 'min', substituted: true, reason: 'walk swapped indoors' };
    const add = s.extra[it.key as SwapKey];
    return add ? { ...it, target: it.target + add, substituted: true, reason: `+${add}${it.unit === 'sec' ? 's' : ''} for the walk` } : it;
  });
}

export interface CardioIdea { id: string; name: string; how: string; impact?: boolean; stairs?: boolean }
export const CARDIO_IDEAS: CardioIdea[] = [
  { id: 'march', name: 'Marching in place', how: 'High-ish knees, swinging arms, brisk pace. Music helps.' },
  { id: 'stepup', name: 'Step-ups', how: 'On the bottom stair or a sturdy low step, alternate legs. Hold a rail.', stairs: true },
  { id: 'stairs', name: 'Stair walking', how: 'Up and down your stairs at a steady pace.', stairs: true },
  { id: 'shadow', name: 'Shadow boxing', how: 'Light punches with a bounce in the knees, feet moving.' },
  { id: 'dance', name: 'Dancing', how: 'Any music, keep moving the whole song.' },
  { id: 'bike', name: 'Exercise bike', how: 'Easy-moderate pace, you can still talk.' },
  { id: 'jacks', name: 'Jumping jacks / skipping', how: 'Short bursts, land softly.', impact: true },
];
/** Cardio ideas safe for this body: no jumping with knee, gout or BMI 30+; no stairs with a sore knee. */
export function cardioIdeas(o: { bmi: number; knee: boolean; gout: boolean }): CardioIdea[] {
  return CARDIO_IDEAS.filter((c) => !(c.impact && (o.knee || o.gout || o.bmi >= 30)) && !(c.stairs && o.knee));
}
