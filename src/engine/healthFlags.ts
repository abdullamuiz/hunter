// Health screening flags (PAR-Q+ style, as used on gym intake forms). Each flag says exactly what the app changes.
// Private: healthFlags never leave users/{uid}/private and are never on the public card.
import type { HealthFlags } from './types';

export type FlagId = Exclude<keyof HealthFlags, 'other'>;
export interface FlagDef { id: FlagId; group: 'screen' | 'joints' | 'metabolic' | 'other'; label: string; detail: string; effect: string; female?: boolean }

export const FLAG_GROUPS: { id: FlagDef['group']; label: string; note?: string }[] = [
  { id: 'screen', label: 'Heart and circulation', note: 'Any yes here: get a doctor’s OK before hard training. The app keeps efforts moderate.' },
  { id: 'joints', label: 'Joints, nerves and back' },
  { id: 'metabolic', label: 'Metabolic and food' },
  { id: 'other', label: 'Other' },
];

export const HEALTH_FLAGS: FlagDef[] = [
  { id: 'heart', group: 'screen', label: 'Heart condition', detail: 'A doctor has said you have a heart condition, or you had heart surgery or a stent.', effect: 'Doctor-clearance reminder; base test stays sub-maximal.' },
  { id: 'chestPain', group: 'screen', label: 'Chest pain on effort', detail: 'Chest pain, pressure or tightness during activity or at rest in the last 12 months.', effect: 'Doctor-clearance reminder; a stop rule shows on every gate.' },
  { id: 'dizziness', group: 'screen', label: 'Dizziness or fainting', detail: 'Lost balance from dizziness or fainted in the last 12 months.', effect: 'A stop rule shows on every gate; fasting capped at 14 h.' },
  { id: 'bloodPressure', group: 'screen', label: 'High blood pressure', detail: 'Diagnosed high blood pressure, treated or not.', effect: 'Breathing reminder on every gate: breathe out on effort, never hold your breath.' },
  { id: 'medication', group: 'screen', label: 'Medication for heart, blood pressure or sugar', detail: 'Pills that change heart rate, blood pressure or blood sugar.', effect: 'Doctor-clearance reminder; fasting capped at 14 h.' },
  { id: 'gout', group: 'joints', label: 'Gout history', detail: 'Uric-acid attacks in a joint (often the big toe or knee).', effect: 'Water, purine and weight-rate guardrails.' },
  { id: 'knee', group: 'joints', label: 'Knee issues', detail: 'Knee pain, injury or surgery.', effect: 'Low-impact legs; running stays locked until the knee is calm.' },
  { id: 'back', group: 'joints', label: 'Lower back pain', detail: 'Ongoing or recurring lower back pain, or a disc problem.', effect: 'Deep hip-flexion core moves held back in Phase 1; back reminder on every gate.' },
  { id: 'shoulder', group: 'joints', label: 'Shoulder or wrist issues', detail: 'Pain or injury in a shoulder, elbow or wrist.', effect: 'Gate reminder to stay on incline push-ups and use fists for sore wrists.' },
  { id: 'nerve', group: 'joints', label: 'Nerve tingling or numbness', detail: 'Tingling, burning or numbness, e.g. in the outer thigh.', effect: 'Thigh-nerve care; deep hip-flexion moves held back in Phase 1.' },
  { id: 'diabetes', group: 'metabolic', label: 'Diabetes or blood-sugar problems', detail: 'Type 1 or 2 diabetes, or low-sugar episodes.', effect: 'Stealth Mode fasting off (no fasting XP). Eat on a regular schedule.' },
  { id: 'eatingHistory', group: 'metabolic', label: 'History of disordered eating', detail: 'Past or current restrictive eating, bingeing or purging.', effect: 'Stealth Mode fasting off. Food is never a penalty here.' },
  { id: 'pregnancy', group: 'metabolic', label: 'Pregnant or recently gave birth', detail: 'Pregnant now, or given birth in the last 6 months.', effect: 'Fasting off; doctor-clearance reminder before training.', female: true },
  { id: 'asthma', group: 'other', label: 'Asthma or breathing problems', detail: 'Asthma, COPD or getting very short of breath.', effect: 'Gate reminder: 10-minute warm-up, inhaler nearby.' },
];

const on = (f: HealthFlags, ids: FlagId[]) => ids.some((id) => !!f[id]);

/** A doctor's OK is advised before hard training (PAR-Q+ "yes" answers). */
export const needsClearance = (f: HealthFlags) => on(f, ['heart', 'chestPain', 'dizziness', 'medication', 'pregnancy']);
/** Stealth Mode fasting is switched off for these flags. */
export const fastingOff = (f: HealthFlags) => on(f, ['diabetes', 'eatingHistory', 'pregnancy']);
/** Fasting is allowed but capped (hours). */
export const fastCapHours = (f: HealthFlags): number | null => (fastingOff(f) ? 0 : on(f, ['dizziness', 'medication']) ? 14 : null);
export const activeFlags = (f: HealthFlags) => HEALTH_FLAGS.filter((d) => !!f[d.id]);

/** Short safety lines shown on the Quest tab and in gates for the user's own flags. */
export function flagReminders(f: HealthFlags): string[] {
  const out: string[] = [];
  if (needsClearance(f)) out.push('Get a doctor’s OK before hard training. Stop at once for chest pain, unusual breathlessness or dizziness.');
  if (f.bloodPressure) out.push('Breathe out as you push. Never hold your breath under effort.');
  if (f.back) out.push('Back: keep a neutral spine; pain must stay at or below 2/10.');
  if (f.shoulder) out.push('Shoulders and wrists: incline push-ups first; make fists if wrists hurt.');
  if (f.asthma) out.push('Breathing: warm up 10 minutes and keep your inhaler nearby.');
  return out;
}
