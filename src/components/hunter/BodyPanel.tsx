import { lazy, Suspense, useState } from 'react';
import { useHunter } from '@/store/useHunter';
import { latestWaist } from '@/engine/bosses';
import { journeyPct } from '@/engine/ranks';
import { RATE_BAND } from '@/engine/guardrails';
import { goalCalories, proteinRange } from '@/engine/nutrition';
import { avgs, journey } from '@/store/selectors';
import { SystemWindow } from '../SystemWindow';
import { Segmented } from '../Segmented';
import { Button } from '../Button';
import { NumField } from '@/screens/onboarding/fields';
import { HIP_HELP, NECK_HELP } from '@/screens/onboarding/tapeHelp';

const BodyChart = lazy(() => import('./BodyChart'));

export function BodyPanel() {
  const s = useHunter();
  const [metric, setMetric] = useState<'weight' | 'waist'>('weight');
  const [w, setW] = useState(NaN);
  const [waist, setWaist] = useState(NaN);
  const [bf, setBf] = useState(NaN);
  const [vfl, setVfl] = useState(NaN);
  const [neck, setNeck] = useState(NaN);
  const [hip, setHip] = useState(NaN);
  const f = (x: number) => (Number.isFinite(x) ? x : undefined);
  const a = avgs(s.snapshot());
  const lw = latestWaist(s.body);
  const kcal = goalCalories(s.profile.goalType, a.avg7 ?? s.profile.startWeightKg, s.profile.heightCm, s.profile.age, s.profile.sex, s.profile.activityFactor);
  const [p0, p1] = proteinRange(s.profile.goalWeightKg);
  const delta = a.avg7 !== null && a.prev !== null ? a.prev - a.avg7 : null;
  const save = async () => {
    const scan = Number.isFinite(bf) || Number.isFinite(vfl) ? { bodyFatPct: Number.isFinite(bf) ? bf : undefined, vfl: Number.isFinite(vfl) ? vfl : undefined } : undefined;
    await s.logBody({ weightKg: f(w), waistCm: f(waist), neckCm: f(neck), hipCm: f(hip), scan });
    setW(NaN); setWaist(NaN); setBf(NaN); setVfl(NaN); setNeck(NaN); setHip(NaN);
  };
  return (
    <SystemWindow tab="BODY · PRIVATE">
      <div className="grid3">
        <div className="tile"><div className="t-l">7-day avg</div><div className="t-v num">{a.avg7?.toFixed(1) ?? '—'}<small>kg</small></div><div className="t-s">Goal {s.profile.goalWeightKg}</div></div>
        <div className="tile"><div className="t-l">Waist</div><div className="t-v c-gold num">{lw?.cm.toFixed(1) ?? s.profile.startWaistCm}</div><div className="t-s">{lw ? lw.date.slice(5) : 'start'}</div></div>
        <div className="tile"><div className="t-l">Journey</div><div className="t-v c-teal num">{Math.round(journeyPct(a.avg7, journey(s.profile)) * 100)}%</div><div className="t-s">{delta === null ? 'rate —' : `${delta.toFixed(1)} kg/wk`}</div></div>
      </div>
      <p className="it-d" style={{ marginTop: 8 }}>Target band {RATE_BAND.min}–{RATE_BAND.max} kg/week · ~{kcal.toLocaleString()} kcal/day · protein {p0}–{p1} g, protein first.</p>
      <div style={{ marginTop: 10 }}><Segmented label="Chart" value={metric} onChange={setMetric} options={[{ value: 'weight', label: 'Weight' }, { value: 'waist', label: 'Waist' }]} /></div>
      <div style={{ marginTop: 10 }}><Suspense fallback={<p className="sub">Loading chart…</p>}><BodyChart body={s.body} metric={metric} /></Suspense></div>
      <div className="grid3" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 4 }}>
        <NumField label="Weight" unit="kg" value={w} onChange={setW} />
        <NumField label="Waist at navel" unit="cm" value={waist} onChange={setWaist} />
        <NumField label="Neck" unit="cm" value={neck} onChange={setNeck} help={NECK_HELP} />
        <NumField label="Hips" unit="cm" value={hip} onChange={setHip} help={HIP_HELP} />
        <NumField label="Scan body fat" unit="%" value={bf} onChange={setBf} />
        <NumField label="Scan visceral fat" step={1} value={vfl} onChange={setVfl} />
      </div>
      <Button variant="primary" full style={{ marginTop: 10 }} onClick={() => void save()} disabled={![w, waist, neck, hip, bf, vfl].some(Number.isFinite)}>Log body entry</Button>
    </SystemWindow>
  );
}
