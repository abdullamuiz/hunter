import { useHunter } from '@/store/useHunter';
import { activeFlags, fastingOff } from '@/engine/healthFlags';
import { bmi, bmiBand, estBodyFat, healthyTarget } from '@/engine/physique';
import { goalCalories, maintenance, proteinRange, waistToHeight, weeksToGoal } from '@/engine/nutrition';
import type { OnboardingData } from '@/store/actions/profile';
import { bestBodyFat, navyBodyFat } from '@/engine/placement';

const BAND = { under: 'Underweight', healthy: 'Healthy', over: 'Overweight', obese: 'Obese range' } as const;
const WHTR = { healthy: 'Healthy (under 0.5)', raised: 'Raised risk (aim under 0.5)', high: 'High risk (aim under 0.5)' } as const;

/** A plain-language picture of where the hunter starts: body, energy, targets and active guardrails. */
export function StartingStats({ d }: { d: OnboardingData }) {
  const cups = useHunter((s) => s.settings.hydroTargetTraining);
  const cupMl = 250;
  const b = bmi(d.startWeightKg, d.heightCm);
  const h = healthyTarget(d.heightCm, d.sex);
  const w = waistToHeight(d.startWaistCm, d.heightCm);
  const fat = bestBodyFat(estBodyFat(b, d.age, d.sex), navyBodyFat(d.sex, d.heightCm, d.startWaistCm, d.startNeckCm, d.startHipCm));
  const mt = maintenance(d.startWeightKg, d.heightCm, d.age, d.sex, d.activityFactor);
  const eat = goalCalories(d.goalType, d.startWeightKg, d.heightCm, d.age, d.sex, d.activityFactor);
  const [p0, p1] = proteinRange(d.goalWeightKg);
  const weeks = d.goalType === 'lose' ? weeksToGoal(d.startWeightKg, d.goalWeightKg) : null;
  const flags = activeFlags(d.healthFlags);
  const rows: [string, string, string?][] = [
    ['BMI', `${b}`, `${BAND[bmiBand(b)]} · healthy for your height: ${h.minKg}–${h.maxKg} kg`],
    ['Body fat', `~${fat.pct}%`, fat.source === 'BMI' ? 'Estimate from BMI, age and sex. Add neck and hips, or a scan, for a better one.' : 'Tape measures blended with BMI, so fat on hips and thighs counts too.'],
    ['Waist ÷ height', `${w.ratio}`, WHTR[w.band]],
    ['Maintenance', `${mt.toLocaleString()} kcal`, 'Calories a normal day burns at your activity level.'],
    ['Eat', `${eat.toLocaleString()} kcal`, d.goalType === 'lose' ? 'Fat loss: about 500 below maintenance (never under 1,500).' : 'Recomposition: around maintenance.'],
    ['Protein', `${p0}–${p1} g`, 'Each day, from your goal weight. Protein first at every meal.'],
    ['Water', `${cups} cups`, `${(cups * cupMl) / 1000} L on training days.`],
    ['Goal', `${d.goalWeightKg} kg`, weeks ? `${Math.round((d.startWeightKg - d.goalWeightKg) * 10) / 10} kg to go · about ${weeks[0]}–${weeks[1]} weeks at a safe pace` : 'Recomposition: track waist and strength more than weight.'],
  ];
  return (
    <div className="start-stats" aria-label="Your starting stats">
      <div className="lbl" style={{ marginTop: 14 }}>Your starting stats</div>
      {rows.map(([k, v, note]) => (
        <div key={k} className="ss-row"><span className="ss-k">{k}</span><span className="ss-v">{v}</span>{note && <span className="ss-n">{note}</span>}</div>
      ))}
      <div className="ss-row"><span className="ss-k">Guardrails</span><span className="ss-v">{flags.length}</span>
        <span className="ss-n">{flags.length ? flags.map((f) => f.label).join(' · ') : 'None switched on.'}{fastingOff(d.healthFlags) ? ' Fasting is off for you.' : ''}</span></div>
    </div>
  );
}
