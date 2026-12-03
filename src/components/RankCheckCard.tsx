import { useState } from 'react';
import { useHunter } from '@/store/useHunter';
import { rankCheckDue } from '@/engine/rankCheck';
import { tierNeeds, type Baseline, type BaselineMode } from '@/engine/baseline';
import { bodyCtx, emptyBaseline } from '@/screens/onboarding/AssessmentStep';
import { SystemWindow } from './SystemWindow';
import { Button } from './Button';
import { Sheet } from './Sheet';
import { Segmented } from './Segmented';
import { BaselineBuilder } from './baseline/BaselineBuilder';

/** Every 12 weeks: take the 20-minute circuit again (home or gym), or keep training. */
export function RankCheckCard() {
  const s = useHunter();
  const rc = s.game.rankCheck;
  const [open, setOpen] = useState(false);
  // Repeat the last circuit's moves (a fair comparison), in the hunter's current training mode.
  const [b, setB] = useState<Baseline>(() => {
    const last = rc?.last ?? s.kv.baseline;
    const mode: BaselineMode = s.profile.training?.mode ?? last?.mode ?? 'home';
    return last && last.mode === mode ? { ...last, rounds: 0, extraReps: 0, date: undefined } : emptyBaseline(mode);
  });
  if (s.game.placement?.status === 'trial' || !rankCheckDue(rc, s.game.programStartDate, s.today.date)) return null;
  const kg = s.body.filter((r) => r.weightKg).at(-1)?.weightKg ?? s.profile.startWeightKg;
  const prev = rc?.history.at(-1);
  return (
    <SystemWindow header="RANK CHECK" subtitle="12 weeks of training complete"
      footer="The check gives no XP or gold. It updates your strength steps; your rank still comes from real results.">
      <div className="sys"><p><span>[SYSTEM]</span>Twelve weeks done. Take the 20-minute circuit again to see how far you have come, or keep training and check in 12 weeks.</p></div>
      {prev && <p className="it-d" style={{ marginTop: 6 }}>Last check: {prev.rounds} rounds, {prev.points} points ({prev.mode === 'gym' ? 'gym' : 'home'}).</p>}
      <div className="row" style={{ marginTop: 10 }}>
        <Button style={{ flex: 1 }} onClick={() => void s.continueTraining()}>Keep training</Button>
        <Button variant="gold" style={{ flex: 1 }} onClick={() => setOpen(true)}>Take the Rank Check</Button>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title="RANK CHECK · 20 MINUTES">
        <p className="sub">Same as your baseline: as many rounds as you can in 20 minutes, clean form, rest when you need. Strength D: {tierNeeds('D')}. Strength C: {tierNeeds('C')}.</p>
        <div style={{ marginTop: 10 }}>
          <Segmented label="Where" value={b.mode} onChange={(m: BaselineMode) => setB(emptyBaseline(m))} options={[{ value: 'home', label: 'No equipment' }, { value: 'gym', label: 'Gym' }]} />
        </div>
        <BaselineBuilder value={b} onChange={setB} ctx={bodyCtx({ ...s.profile, startWeightKg: kg })} bodyKg={kg} sex={s.profile.sex} />
        <Button variant="primary" full style={{ marginTop: 12 }} disabled={b.rounds === 0} onClick={() => { void s.takeRankCheck(b); setOpen(false); }}>Record results</Button>
      </Sheet>
    </SystemWindow>
  );
}
