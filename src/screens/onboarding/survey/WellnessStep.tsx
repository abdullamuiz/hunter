import { Pick } from '@/components/survey/Choice';
import { format } from 'date-fns';
import { bmiBand, healthyTarget } from '@/engine/physique';
import { PROGRAM_TEXT, TENDENCY_TEXT, projection, weeklyRate, wellness, type Confidence } from '@/engine/survey';
import { parseKey } from '@/engine/time';
import { useHunter } from '@/store/useHunter';
import type { StepProps } from '../steps';
import { useSurvey } from './common';

const LEVEL = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' } as const;
const LIFE = { sedentary: 'Sedentary', light: 'Lightly active', active: 'Active', veryActive: 'Very active' } as const;
const BAND = { under: 'Under the healthy range', healthy: 'Healthy range', over: 'Above the healthy range', obese: 'Well above the healthy range' } as const;

/** Simple projection line (our own SVG): honest pace, easing near the goal. */
function ProjectionChart({ points }: { points: number[] }) {
  const hi = points[0], lo = points[points.length - 1], span = Math.max(0.1, hi - lo);
  const xy = points.map((v, i) => `${10 + i * 35},${10 + ((hi - v) / span) * 70}`).join(' ');
  return (
    <svg className="proj" viewBox="0 0 300 100" role="img" aria-label={`From ${hi} kg to ${lo} kg`}>
      <polyline points={xy} fill="none" stroke="var(--hud-acc)" strokeWidth="3" strokeLinecap="round" />
      <text x="10" y="98" fill="var(--muted)" fontSize="10">Now · {hi} kg</text>
      <text x="290" y="98" fill="var(--muted)" fontSize="10" textAnchor="end">Goal · {lo} kg</text>
    </svg>
  );
}

/** The wellness profile: BMI, tendency, lifestyle, fitness, program and an honest timeline. */
export function WellnessStep(p: StepProps) {
  const today = useHunter((s) => s.today.date);
  const [a, set] = useSurvey(p);
  const d = p.d;
  const w = wellness(a, { sex: d.sex, heightCm: d.heightCm, weightKg: d.startWeightKg, goalKg: d.goalWeightKg, age: d.age });
  const t = TENDENCY_TEXT[w.tendency];
  const prog = PROGRAM_TEXT[w.program];
  const pr = projection(d.startWeightKg, d.goalWeightKg, weeklyRate(w.program, w.bmi, d.startWeightKg, !!d.postpartum?.breastfeeding), today);
  const pos = Math.min(100, Math.max(0, ((w.bmi - 15) / 25) * 100));
  const range = healthyTarget(d.heightCm, d.sex);
  return (
    <>
      <div className="lbl">Body mass index</div>
      <div className="bmi-bar" aria-hidden="true"><span className="pin" style={{ left: `${pos}%` }} /><span className="tip" style={{ left: `${pos}%` }}>You · {w.bmi}</span></div>
      <div className="bmi-scale" aria-hidden="true"><span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span></div>
      <p className="sub" style={{ marginTop: 6 }}>BMI {w.bmi}: {BAND[bmiBand(w.bmi)]}. A healthy weight for your height is {range.minKg}–{range.maxKg} kg.</p>
      <div className="well-grid">
        <div className="ms">Body type<b>{t.name}</b><span>{t.metabolism}</span></div>
        <div className="ms">Lifestyle<b>{LIFE[w.lifestyle]}</b><span>Activity ×{w.activityFactor}</span></div>
        <div className="ms">Fitness level<b>{LEVEL[w.level]}</b><span>{w.level === 'beginner' ? 'Start gentle, build fast' : w.level === 'intermediate' ? 'Ready for steady progress' : 'Ready to push'}</span></div>
        <div className="ms">Your plan<b>{prog.name}</b><span>{w.goalType === 'lose' ? 'Calorie deficit' : 'Maintenance calories'}</span></div>
      </div>
      <p className="sub" style={{ marginTop: 10 }}>{prog.text} {t.plan}</p>
      <p className="note">Body type is a rough tendency from your answers, not a medical test.</p>
      {pr ? (
        <div className="win" style={{ padding: 12, marginTop: 12 }}>
          <div className="lbl">Your timeline</div>
          <p className="sub">At about {pr.rate} kg a week you could reach <b>{d.goalWeightKg} kg</b> around <b>{format(parseKey(pr.date) + 43_200_000, 'd MMMM yyyy')}</b>.</p>
          <ProjectionChart points={pr.points} />
          {a.eventDate && a.eventDate < pr.date && <p className="note">Your event comes first. You will be well on the way; a safe pace beats a crash.</p>}
          <p className="note">An estimate, not a promise. Real weeks go up and down; the System ranks you on 7-day averages.</p>
        </div>
      ) : w.program !== 'pregnancy' && <p className="sub" style={{ marginTop: 12 }}>Your goal is not a lower weight, so progress shows in your waist, strength steps and photos.</p>}
      {w.tips.length > 0 && (
        <div className="sys" style={{ marginTop: 12 }}>{w.tips.map((x) => <p key={x}><span>[TIP]</span>{x}</p>)}</div>
      )}
      <Pick<Confidence> q="How sure do you feel about reaching your goal?" value={a.confidence} onChange={(v) => set({ confidence: v })} opts={[
        { value: 'sure', label: 'I believe I can do it' }, { value: 'willing', label: 'Unsure, but willing to try' }, { value: 'unsure', label: 'Really unsure' },
      ]} />
    </>
  );
}
