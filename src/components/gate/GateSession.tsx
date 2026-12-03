import { useEffect, useRef, useState } from 'react';
import { useHunter } from '@/store/useHunter';
import { useNow } from '@/lib/hooks';
import { canClear, finisherKm, isResting, logSet, loggedSets, missionDone, restLeft, selectMission, skipRest, totalSets, type RunState } from '@/lib/gateRun';
import { canEmergencyExit, canLeave, canSkipRest, findGate, gateHeader } from '@/engine/gates';
import { acquireWakeLock, releaseWakeLock } from '@/lib/wakeLock';
import { restEnded, unlockAudio } from '@/lib/haptics';
import { SystemWindow, SysLines } from '../SystemWindow';
import { flagReminders } from '@/engine/healthFlags';
import { Timer, SetDots } from '../Timer';
import { Stepper } from '../Stepper';
import { Button } from '../Button';
import { Checklist } from './Checklist';
import { GuideSheet } from './GuideSheet';
import { SkillTreeSheet } from './SkillTreeSheet';
import { ExerciseFrames } from '../ExerciseFrames';

const UNIT_LABEL = { reps: 'reps', seconds: 's', minutes: 'min', rounds: 'rounds', km: 'km' } as const;

export function GateSession() {
  const s = useHunter();
  const run = s.activeRun as RunState;
  const gate = findGate(run.gateId)!;
  const red = gate.type === 'red';
  const t = useNow(500);
  const m = run.missions[run.current];
  const [value, setValue] = useState(m?.target ?? 0);
  const [sheet, setSheet] = useState<'guide' | 'tree' | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const wasResting = useRef(false);
  const resting = isResting(run, t);

  useEffect(() => { void acquireWakeLock(); return () => void releaseWakeLock(); }, []);
  const idx = run.current;
  useEffect(() => { setValue(m?.target ?? 0); }, [idx, m?.target]);
  useEffect(() => {
    if (wasResting.current && !resting) restEnded();
    wasResting.current = resting;
  }, [resting]);

  const save = (r: RunState) => void s.saveRun(r);
  const tap = (fn: () => void) => () => { unlockAudio(); fn(); };
  const clear = async () => {
    const res = await s.completeGate({
      gateId: run.gateId, startedAt: run.startedAt, finisherKm: finisherKm(run),
      missions: run.missions.map((mi, i) => ({ exerciseId: mi.stepId, treeId: mi.treeId, sets: run.logs[i] })),
    });
    if (res.double) s.toast('A hidden chamber appeared…', 'gold');
  };
  const emergency = () => void s.emergencyExit({ gateId: run.gateId, startedAt: run.startedAt, missions: run.missions.map((mi, i) => ({ exerciseId: mi.stepId, treeId: mi.treeId, sets: run.logs[i] })) });

  const safety = flagReminders(s.profile.healthFlags);
  return (
    <>
      {safety.length > 0 && <div className="win" role="note" style={{ padding: '10px 14px' }}><SysLines lines={safety.map((t) => ({ tag: 'SAFETY', text: t }))} /></div>}
      {!run.warmupDone && <Checklist kind="warmup" done={!!s.today.ticks.warmup} onDone={() => { save({ ...run, warmupDone: true }); if (!s.today.ticks.warmup) void s.toggleTick('warmup'); }} />}
      <SystemWindow red={red} header={gateHeader(gate)} subtitle={gate.name} footer={red ? 'Red Gate: no pause, no leave. Emergency exit is always available.' : 'Leave anytime — progress is kept.'}>
        <p className="mono center c-muted" style={{ fontSize: 11 }}>MISSION {Math.min(run.current + 1, run.missions.length)} OF {run.missions.length} · SET {loggedSets(run)}/{totalSets(run)}</p>
        {m && (
          <>
            <Timer ms={resting ? restLeft(run, t) : null} rest={resting} label={resting ? 'Rest countdown' : 'Work'} />
            <SetDots done={run.logs[run.current].length} total={m.sets} />
            {m.treeId !== 'fixed' && m.treeId !== 'mobility' && <ExerciseFrames stepId={m.stepId} name={m.name} size={150} />}
            <h2 className="center">{m.name}</h2>
            <p className="sub center">{m.prescription}{m.caution ? ` · ${m.caution}` : ''}</p>
            {!missionDone(run, run.current) && <Stepper value={value} onChange={setValue} step={m.unit === 'seconds' ? 5 : 1} label={m.unit === 'seconds' ? 'Seconds' : 'Reps'} unit={UNIT_LABEL[m.unit]} />}
            <div className="row">
              <Button variant="primary" style={{ flex: 2 }} disabled={resting || missionDone(run, run.current)} onClick={tap(() => save(logSet(run, value, t)))}>Log set</Button>
              <Button style={{ flex: 1 }} disabled={!resting || !canSkipRest(gate)} onClick={tap(() => save(skipRest(run)))}>Skip rest</Button>
            </div>
            <div className="row" style={{ marginTop: 8 }}>
              <Button small style={{ flex: 1 }} onClick={() => setSheet('guide')}>Guide</Button>
              {m.treeId !== 'fixed' && m.treeId !== 'mobility' && <Button small style={{ flex: 1 }} onClick={() => setSheet('tree')}>Skill tree</Button>}
            </div>
          </>
        )}
        <div className="hud-div" />
        {run.missions.map((mi, i) => (
          <button key={i} type="button" className={`ex ${i === run.current ? 'cur' : ''} ${missionDone(run, i) ? 'done' : ''}`} aria-current={i === run.current} onClick={() => save(selectMission(run, i))}>
            <span className="n">{i + 1}</span>
            <span className="it-t"><b style={{ display: 'block' }}>{mi.name}</b><span className="it-d">{run.logs[i].length}/{mi.sets} sets · {mi.prescription}</span></span>
          </button>
        ))}
        {run.finisher && (
          <button type="button" className={`item ${run.finisherDone ? 'on' : ''}`} role="checkbox" aria-checked={run.finisherDone} style={{ marginTop: 8 }} onClick={() => save({ ...run, finisherDone: !run.finisherDone })}>
            <span className="ck" aria-hidden="true" />
            <span className="it-t"><span className="it-n" style={{ display: 'block' }}>Finisher · {run.finisher.name}</span><span className="it-d">{run.finisher.target} {UNIT_LABEL[run.finisher.unit]}</span></span>
          </button>
        )}
        <Button variant="gold" full style={{ marginTop: 12 }} disabled={!canClear(run)} onClick={() => void clear()}>{canClear(run) ? 'Clear the gate' : 'Finish every set to clear'}</Button>
        {canLeave(gate) && <Button variant="ghost" full style={{ marginTop: 8 }} onClick={() => useHunter.setState({ runHidden: true })}>Leave gate (progress kept)</Button>}
        {canEmergencyExit(gate) && (confirmExit ? (
          <div className="row" style={{ marginTop: 8 }}>
            <Button small style={{ flex: 1 }} onClick={() => setConfirmExit(false)}>Stay</Button>
            <Button variant="red" small style={{ flex: 2 }} onClick={emergency}>Confirm exit — no reward, no penalty</Button>
          </div>
        ) : (
          <Button variant="red" full style={{ marginTop: 8 }} onClick={() => setConfirmExit(true)}>Emergency exit (pain or safety)</Button>
        ))}
      </SystemWindow>
      {canClear(run) && <Checklist kind="cooldown" done={!!s.today.ticks.cooldown} onDone={() => { if (!s.today.ticks.cooldown) void s.toggleTick('cooldown'); }} />}
      {m && sheet === 'guide' && <GuideSheet open stepId={m.stepId} onClose={() => setSheet(null)} onTree={m.treeId !== 'fixed' ? () => setSheet('tree') : undefined} />}
      {m && sheet === 'tree' && <SkillTreeSheet open treeId={m.treeId} onClose={() => setSheet(null)} />}
    </>
  );
}
