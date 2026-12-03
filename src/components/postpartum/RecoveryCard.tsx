import { useState } from 'react';
import { useHunter } from '@/store/useHunter';
import { inRecovery } from '@/store/selectors';
import { SWAPS, dayPlan, gradDue, minWeeks, needsPhysio, ppStatus, programDay, programWeek, weeksSince } from '@/engine/postpartum';
import { STOP_SIGNS } from '@/screens/onboarding/survey/LifeStageStep';
import { SystemWindow } from '../SystemWindow';
import { Button } from '../Button';
import { Sheet } from '../Sheet';
import { Toggle } from '../Toggle';
import { PpCheckForm, checkReady, emptyCheck } from './PpCheckForm';
import { SessionList } from './SessionList';
import { GradTest } from './GradTest';

/** Quest tab during pregnancy or postpartum recovery: today's sessions (each ≤ 30 min), clearance, checks, graduation. */
export function RecoveryCard() {
  const s = useHunter();
  const day = s.today.date;
  const [shortSleep, setShortSleep] = useState(false);
  const [checkOpen, setCheckOpen] = useState(false);
  const [c, setC] = useState(() => s.profile.postpartum?.check ?? emptyCheck());
  if (!inRecovery(s.profile, day)) return null;
  const pp = s.profile.postpartum;
  if (s.profile.survey?.lifeStage === 'pregnant' || !pp) {
    return (
      <SystemWindow header="PREGNANCY CARE" subtitle="Gentle mode" footer="Not medical advice. Your midwife or doctor guides exercise in pregnancy.">
        <div className="sys"><p><span>[SYSTEM]</span>Your Daily Quest is a gentle walk, breathing and stretches. No Gates, tests or fasting. Missed days bring seated mobility, never a hard walk.</p></div>
        <p className="it-d" style={{ marginTop: 8 }}>{STOP_SIGNS}</p>
      </SystemWindow>
    );
  }
  const st = ppStatus(pp, day);
  const sessions = dayPlan(pp, day, shortSleep);
  const done = pp.done?.[day] ?? [];
  const wk = Math.floor(weeksSince(pp, day));
  const sub = st === 'active' ? `Day ${Math.min(28, programDay(pp, day))} of 28 · Week ${programWeek(pp, day)}` : `${wk} week${wk === 1 ? '' : 's'} since birth`;
  return (
    <SystemWindow header="RECOVERY PROGRAM" subtitle={sub} footer="Each session is 30 minutes or less. One strength workout a day at most. Not medical advice.">
      {st === 'early' && <div className="sys"><p><span>[SYSTEM]</span>Healing time. Gentle walks and breathing only. Workouts unlock after your {minWeeks(pp.delivery)}-week check and your doctor’s OK.</p></div>}
      {st === 'awaiting' && (
        <>
          <div className="sys"><p><span>[SYSTEM]</span>Past {minWeeks(pp.delivery)} weeks. Once your doctor or midwife clears you, confirm here and do the recovery check.</p></div>
          <Button variant="gold" full style={{ marginTop: 8 }} onClick={() => void s.updatePostpartum({ cleared: true })}>My doctor has cleared me</Button>
        </>
      )}
      {st === 'check' && (
        <>
          <div className="sys"><p><span>[SYSTEM]</span>Cleared. One short recovery check sets your starting week.</p></div>
          <Button variant="gold" full style={{ marginTop: 8 }} onClick={() => setCheckOpen(true)}>Do the recovery check</Button>
        </>
      )}
      {needsPhysio(pp.check) && <p className="mono c-gold" style={{ fontSize: 12, marginTop: 8 }}>[SYSTEM] Staying at Week 1–2 intensity. A pelvic floor physio check is recommended.</p>}
      <Toggle checked={shortSleep} onChange={setShortSleep} label="I slept under 5 hours" detail="Today becomes one session with a set fewer on each move." />
      <SessionList sessions={sessions} done={done} onToggle={(id) => void s.togglePpSession(id)} />
      {gradDue(pp, day) && <GradTest onDone={(passed) => void s.takeGradTest(passed)} />}
      {st === 'active' && (
        <details style={{ marginTop: 10 }}>
          <summary className="link">If this happens, swap the move</summary>
          <ul className="pp-ex">{SWAPS.map((x) => <li key={x.when}><b>{x.when}:</b> {x.from} → {x.to}</li>)}</ul>
        </details>
      )}
      <p className="it-d" style={{ marginTop: 8 }}>{STOP_SIGNS}</p>
      <Sheet open={checkOpen} onClose={() => setCheckOpen(false)} title="RECOVERY CHECK">
        <PpCheckForm value={c} onChange={setC} capacity />
        <Button variant="primary" full style={{ marginTop: 12 }} disabled={!checkReady(c, true)} onClick={() => void s.savePpCheck(c).then(() => setCheckOpen(false))}>Save and start</Button>
      </Sheet>
    </SystemWindow>
  );
}
