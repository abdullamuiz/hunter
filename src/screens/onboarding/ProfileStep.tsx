import { HunterFigure } from '@/components/character/HunterFigure';
import { useMorph } from '@/components/character/useMorph';
import { bmi, bmiBand, buildFor, estBodyFat, healthyTarget } from '@/engine/physique';
import { goalCalories, maintenance, waistToHeight } from '@/engine/nutrition';
import { bestBodyFat, navyBodyFat } from '@/engine/placement';
import { FieldLabel, NumField } from './fields';
import { LEAN } from './HunterPick';
import type { StepProps } from './steps';
import { HIP_HELP, NECK_HELP } from './tapeHelp';

const BAND = { under: 'Underweight', healthy: 'Healthy', over: 'Overweight', obese: 'Obese range' } as const;
const WHTR = { healthy: 'healthy', raised: 'raised risk', high: 'high risk' } as const;

export const ACTIVITY = [
  { v: 1.2, t: 'Mostly sitting', d: 'Desk job, little walking, no workouts.' },
  { v: 1.375, t: 'Lightly active', d: 'On your feet some of the day, or 1–3 workouts a week.' },
  { v: 1.55, t: 'Active', d: '3–5 workouts a week, or a job where you walk a lot.' },
  { v: 1.725, t: 'Very active', d: 'Hard training most days, or heavy physical work.' },
];
const nearest = (v: number) => ACTIVITY.reduce((a, b) => (Math.abs(b.v - v) < Math.abs(a.v - v) ? b : a)).v;

const ok = (n: number, lo: number, hi: number) => Number.isFinite(n) && n >= lo && n <= hi;

/** Starting numbers. The figure morphs from the standard lean hunter to the body these numbers describe. */
export function ProfileStep({ d, up }: StepProps) {
  const valid = ok(d.heightCm, 120, 230) && ok(d.startWeightKg, 30, 300);
  const b = valid ? bmi(d.startWeightKg, d.heightCm) : 0;
  const build = useMorph(valid ? buildFor(d.startWeightKg, d.heightCm, 'E') : LEAN, LEAN);
  const range = valid ? healthyTarget(d.heightCm, d.sex) : null;
  const whtr = valid && ok(d.startWaistCm, 40, 250) ? waistToHeight(d.startWaistCm, d.heightCm) : null;
  const age = ok(d.age, 13, 100) ? d.age : 30;
  const fat = valid ? bestBodyFat(estBodyFat(b, age, d.sex), navyBodyFat(d.sex, d.heightCm, d.startWaistCm, d.startNeckCm, d.startHipCm)) : null;
  const recommend = b >= 25 ? 'lose' : 'recomp';
  const kcal = (g: 'lose' | 'recomp') => valid ? goalCalories(g, d.startWeightKg, d.heightCm, age, d.sex, d.activityFactor).toLocaleString() : '—';

  return (
    <>
      <div className="morph">
        <HunterFigure sex={d.sex} build={build} rank="E" height={200} flame={valid ? 1 : 0} eyes={valid ? 1 : 0} label="Your figure from these numbers" />
        <div className="morph-stats" aria-live="polite">
          <div className="ms">BMI<b>{valid ? b : '—'}</b>{valid ? BAND[bmiBand(b)] : 'Enter height and weight'}</div>
          <div className="ms">Body fat ({fat?.source ?? 'estimate'})<b>{fat ? `~${fat.pct}%` : '—'}</b></div>
          <div className="ms">Waist ÷ height<b>{whtr ? whtr.ratio : '—'}</b>{whtr ? WHTR[whtr.band] : ''}</div>
        </div>
      </div>
      <div className="grid3" style={{ gridTemplateColumns: '1fr 1fr', alignItems: 'start' }}>
        <NumField label="Height" unit="cm" step={1} value={d.heightCm} onChange={(v) => up({ heightCm: v })}
          help="Barefoot, back against a wall, heels together, look straight ahead. Mark the top of your head with a flat object and measure from the floor in centimetres." />
        <NumField label="Age" step={1} value={d.age} onChange={(v) => up({ age: v })} help="Your age in years. It adjusts the calorie maths a little." />
        <NumField label="Weight" unit="kg" value={d.startWeightKg} onChange={(v) => up({ startWeightKg: v })}
          help={<><p>Weigh in the morning after the toilet, before food or drink, in light clothes, on the same scale every time.</p><p>The app ranks you on a 7-day average, so one heavy day never counts against you.</p></>} />
        <NumField label="Waist" unit="cm" value={d.startWaistCm} onChange={(v) => up({ startWaistCm: v })}
          help={<><p>Stand relaxed. Wrap a soft tape around your belly at the level of your belly button, level all the way round.</p><p>Breathe out normally, then read it. Snug, not squeezing. Use the same spot every time.</p></>} />
      </div>
      <div className="grid3" style={{ gridTemplateColumns: '1fr 1fr', alignItems: 'start' }}>
        <NumField label="Neck (optional)" unit="cm" value={d.startNeckCm ?? NaN} onChange={(v) => up({ startNeckCm: Number.isFinite(v) ? v : undefined })} help={NECK_HELP} />
        <NumField label="Hips (optional)" unit="cm" value={d.startHipCm ?? NaN} onChange={(v) => up({ startHipCm: Number.isFinite(v) ? v : undefined })} help={HIP_HELP} />
      </div>
      <NumField label="Goal weight" unit="kg" value={d.goalWeightKg} onChange={(v) => up({ goalWeightKg: v })}
        help={range ? <><p>A healthy weight for {d.heightCm} cm is {range.minKg}–{range.maxKg} kg (BMI 18.5–24.9). A lean target is about {range.idealKg} kg.</p><p>Start with any goal in that range; you can change it any time. Ranks use your own journey, so a different goal still works.</p></> : 'Enter your height first to see a healthy range.'} />

      <div className="fld">
        <FieldLabel as="span" label="Daily activity (outside planned workouts too)" help="This scales your maintenance calories. Pick the row that matches a normal week. If unsure, choose the lower one: it is safer to under-estimate." />
        <div className="opt-cards" role="radiogroup" aria-label="Daily activity">
          {ACTIVITY.map((a) => (
            <button key={a.v} type="button" role="radio" aria-checked={nearest(d.activityFactor) === a.v} className={`opt-card${nearest(d.activityFactor) === a.v ? ' on' : ''}`} onClick={() => up({ activityFactor: a.v })}>
              <span className="oc-t">{a.t}<span className="mono c-dim" style={{ fontSize: 11 }}>×{a.v}</span></span>
              <span className="oc-d">{a.d}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="fld">
        <FieldLabel as="span" label="Goal type" help={<><p><b>Fat loss</b>: a steady calorie deficit. Your weight bosses fall as the 7-day average drops. Best when BMI is 25 or more.</p><p><b>Recomposition</b>: eat around maintenance with high protein and progressive training. Fat drops slowly while muscle grows, so the scale may hardly move: waist, strength and photos show progress. Best when you are near a healthy weight.</p><p>Both use the same quests and ranks. Switch any time in Settings.</p></>} />
        <div className="opt-cards" role="radiogroup" aria-label="Goal type">
          {([['lose', 'Fat loss', `Eat ~${kcal('lose')} kcal/day (maintenance ${valid ? maintenance(d.startWeightKg, d.heightCm, age, d.sex, d.activityFactor).toLocaleString() : '—'} − 500). Lose 0.5–0.9 kg a week.`],
            ['recomp', 'Recomposition', `Eat ~${kcal('recomp')} kcal/day (maintenance), high protein. Build muscle, lose fat slowly.`]] as const).map(([v, t, desc]) => (
            <button key={v} type="button" role="radio" aria-checked={d.goalType === v} className={`opt-card${d.goalType === v ? ' on' : ''}`} onClick={() => up({ goalType: v })}>
              <span className="oc-t">{t}{valid && recommend === v && <span className="oc-tag">Suggested for you</span>}</span>
              <span className="oc-d">{desc}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
