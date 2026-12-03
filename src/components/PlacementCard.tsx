import { useState } from 'react';
import { useHunter } from '@/store/useHunter';
import { TRIAL_DAYS, trialView } from '@/engine/placement';
import { tierNeeds, type Baseline, type BaselineMode } from '@/engine/baseline';
import { trialEvidence } from '@/store/actions/placement';
import { bodyCtx, emptyBaseline } from '@/screens/onboarding/AssessmentStep';
import { SystemWindow, Goal } from './SystemWindow';
import { ProgressBar } from './ProgressBar';
import { Button } from './Button';
import { Sheet } from './Sheet';
import { Segmented } from './Segmented';
import { BaselineBuilder } from './baseline/BaselineBuilder';

/** The 7-day Placement Trial: the System observes before it places a fit hunter at D or C. */
export function PlacementCard() {
  const s = useHunter();
  const p = s.game.placement;
  const [open, setOpen] = useState(false);
  // Start from the last circuit (same moves make a fair comparison), with rounds cleared.
  const [b, setB] = useState<Baseline>(() => {
    const last = p?.retest ?? s.kv.baseline;
    return last ? { ...last, rounds: 0, extraReps: 0, date: undefined } : emptyBaseline('home');
  });
  if (!p || p.status !== 'trial') return null;
  const v = trialView(p, s.today.date, trialEvidence({ ...s.snapshot(), body: s.body }, p.startDay));
  const kg = s.body.filter((r) => r.weightKg).at(-1)?.weightKg ?? s.profile.startWeightKg;
  const ctx = bodyCtx({ ...s.profile, startWeightKg: kg });
  return (
    <SystemWindow header="PLACEMENT TRIAL" subtitle={`Day ${Math.min(v.day, TRIAL_DAYS)} of ${TRIAL_DAYS} · estimate Rank ${p.estimate}`}
      footer="Placement gives no XP or gold. It only sets where you start: the lower of your body and strength results, at most Rank C.">
      <ProgressBar value={Math.min(1, v.day / TRIAL_DAYS)} label="Trial days" />
      <Goal>THE SYSTEM IS OBSERVING</Goal>
      {v.checks.map((c) => (
        <div key={c.label} className="qrow-lite">
          <div style={{ flex: 1 }}><b>{c.met ? '✓ ' : ''}{c.label}</b><div className="it-d">{c.show}</div></div>
        </div>
      ))}
      <div className="row" style={{ marginTop: 10 }}>
        <Button style={{ flex: 1 }} disabled={!v.canRetest} onClick={() => setOpen(true)}>{p.retest ? 'Redo the circuit' : '20-min circuit'}</Button>
        <Button variant="gold" style={{ flex: 1 }} disabled={!v.ready} onClick={() => void s.finishPlacement()}>Get my rank</Button>
      </div>
      <Button variant="ghost" full small style={{ marginTop: 6 }} onClick={() => void s.skipPlacement()}>Skip: start at Rank E</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="20-MINUTE BASELINE">
        <p className="sub">Do it now, with the timer and clean form. Rank D: {tierNeeds('D')}. Rank C: {tierNeeds('C')}.</p>
        <div style={{ marginTop: 10 }}>
          <Segmented label="Where" value={b.mode} onChange={(m: BaselineMode) => setB(emptyBaseline(m))} options={[{ value: 'home', label: 'No equipment' }, { value: 'gym', label: 'Gym' }]} />
        </div>
        <BaselineBuilder value={b} onChange={setB} ctx={ctx} bodyKg={kg} sex={s.profile.sex} />
        <Button variant="primary" full style={{ marginTop: 12 }} disabled={b.rounds === 0} onClick={() => { void s.retestPlacement(b); setOpen(false); }}>Record results</Button>
      </Sheet>
    </SystemWindow>
  );
}
