import { useState } from 'react';
import { useHunter } from '@/store/useHunter';
import { BASE_TESTS, trackFor } from '@/engine/program';
import { EXTRA_TESTS, STRENGTH, TRIAL_DAYS, trialView } from '@/engine/placement';
import { trialEvidence } from '@/store/actions/placement';
import { BASE_HELP } from '@/screens/onboarding/AssessmentStep';
import { NumField } from '@/screens/onboarding/fields';
import { SystemWindow, Goal } from './SystemWindow';
import { ProgressBar } from './ProgressBar';
import { Button } from './Button';
import { Sheet } from './Sheet';

/** The 7-day Placement Trial: the System observes before it places a fit hunter at D or C. */
export function PlacementCard() {
  const s = useHunter();
  const p = s.game.placement;
  const [open, setOpen] = useState(false);
  const [vals, setVals] = useState<Record<string, number>>(() => ({ ...(s.kv.baseTests ?? {}) }));
  if (!p || p.status !== 'trial') return null;
  const v = trialView(p, s.today.date, trialEvidence({ ...s.snapshot(), body: s.body }, p.startDay));
  const bar = trackFor(s.profile.equipment) === 'bar';
  const tests = [...Object.entries(BASE_TESTS).map(([k, t]) => [k, t.label, BASE_HELP[k]] as const), ...Object.entries(EXTRA_TESTS).map(([k, t]) => [k, t.label, t.help] as const)];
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
        <Button style={{ flex: 1 }} disabled={!v.canRetest} onClick={() => setOpen(true)}>{p.retest ? 'Redo placement test' : 'Placement test'}</Button>
        <Button variant="gold" style={{ flex: 1 }} disabled={!v.ready} onClick={() => void s.finishPlacement()}>Get my rank</Button>
      </div>
      <Button variant="ghost" full small style={{ marginTop: 6 }} onClick={() => void s.skipPlacement()}>Skip: start at Rank E</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Placement test">
        <p className="sub">Same tests as day 1, done now with a timer and clean form. Rank C needs: {STRENGTH.C.map((x) => x.show).join(' · ')}.{bar ? ' Pull = dead-hang seconds.' : ''}</p>
        {tests.map(([k, label, help]) => (
          <NumField key={k} label={label} step={k === 'walk1k' ? 0.5 : 1} min={0} value={vals[k] ?? 0} help={help}
            onChange={(n) => setVals((x) => ({ ...x, [k]: Number.isFinite(n) ? n : 0 }))} />
        ))}
        <Button variant="primary" full style={{ marginTop: 12 }} onClick={() => { void s.retestPlacement(vals); setOpen(false); }}>Record results</Button>
      </Sheet>
    </SystemWindow>
  );
}
