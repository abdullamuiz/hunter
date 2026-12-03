import { useMemo, useState, type ReactNode } from 'react';
import { guideFor, movesIn, PAIN_LIGHTS } from '@/engine/form';
import { useHunter } from '@/store/useHunter';
import { inRecovery } from '@/store/selectors';
import { Sheet } from '../Sheet';
import { Segmented } from '../Segmented';
import { ExerciseFrames, frameSlug } from '../ExerciseFrames';
import { MoveFigure } from './MoveFigure';
import { faultMotions, goodMotion } from './poses';

/** How-to popup for any exercise: animated good form, animated faults to avoid, written steps and stop signs.
 *  Opens over the Daily Quest, a Gate or a recovery session without leaving it. */
export function FormCoachSheet({ name, stepId, note, open, onClose, footer }: { name: string; stepId?: string; note?: string; open: boolean; onClose: () => void; footer?: ReactNode }) {
  const recovery = useHunter((s) => inRecovery(s.profile, s.today.date));
  const moves = stepId ? [name] : movesIn(name);
  const [pick, setPick] = useState(0);
  const [tab, setTab] = useState<'do' | 'avoid'>('do');
  const move = moves[Math.min(pick, moves.length - 1)];
  const g = useMemo(() => guideFor(move, { stepId, note, recovery }), [move, stepId, note, recovery]);
  const good = useMemo(() => (g.pattern ? goodMotion(g.pattern, g.prop, g.name) : null), [g]);
  const faults = useMemo(() => (g.pattern ? faultMotions(g.pattern, g.prop, g.name) : {}), [g]);
  return (
    <Sheet open={open} onClose={onClose} title={`HOW TO · ${g.name.toUpperCase()}`}>
      {moves.length > 1 && (
        <div className="chips coach-moves" role="group" aria-label="Choose a move" style={{ marginBottom: 8 }}>
          {moves.map((m, i) => <button key={m} type="button" className="chip" aria-pressed={i === pick} onClick={() => setPick(i)}>{m}</button>)}
        </div>
      )}
      <Segmented label="Form guide" value={tab} onChange={setTab} options={[{ value: 'do', label: 'Do it right' }, { value: 'avoid', label: 'Avoid' }]} />
      {tab === 'do' ? (
        <div className="coach">
          {g.pattern && good ? (
            <div className="coach-fig ok"><MoveFigure motion={good} pattern={g.pattern} prop={g.prop} label={`${g.name}: good form, animated`} /><span className="coach-tag ok">✓ GOOD FORM</span></div>
          ) : (
            <p className="note" style={{ textAlign: 'left' }}>No animation for this move yet. Follow the written steps.</p>
          )}
          {g.guide && (
            <div className="coach-meta mono"><span>⏱ {g.guide.tempo}</span><span>◌ {g.guide.breathe}</span></div>
          )}
          {g.note && <p className="guide"><b>How:</b> {g.note}</p>}
          {g.step && <p className="guide"><b>Setup:</b> {g.step.setup}</p>}
          {g.guide && (
            <>
              <div className="lbl" style={{ marginTop: 10 }}>STEPS</div>
              <ol className="coach-list">{g.guide.steps.map((x) => <li key={x}>{x}</li>)}</ol>
            </>
          )}
          <div className="lbl" style={{ marginTop: 10 }}>CUES</div>
          <ul className="coach-list">{[...(g.step?.cues ?? []), ...(g.guide?.cues ?? [])].map((x) => <li key={x}>{x}</li>)}</ul>
          {stepId && frameSlug(stepId) && (
            <details style={{ marginTop: 10 }}>
              <summary className="link">Photo reference</summary>
              <ExerciseFrames stepId={stepId} name={g.name} size={180} />
            </details>
          )}
        </div>
      ) : (
        <div className="coach">
          {(g.guide?.faults ?? []).map((ft) => {
            const mo = faults[ft.id];
            return (
              <div key={ft.id} className="coach-fault">
                {mo && g.pattern && (
                  <div className="coach-fig bad"><MoveFigure motion={mo} pattern={g.pattern} prop={g.prop} label={`Avoid: ${ft.label}, animated`} fault maxHeight={150} /><span className="coach-tag bad">✕ AVOID</span></div>
                )}
                <p className="c-red" style={{ margin: '6px 0 2px', fontWeight: 700 }}>✕ {ft.label}</p>
                <p style={{ margin: 0, color: "var(--ok)" }}>✓ Fix: {ft.fix}</p>
              </div>
            );
          })}
          {g.step && g.step.mistakes.length > 0 && <p className="guide"><b>Also watch for:</b> {g.step.mistakes.join(' · ')}</p>}
        </div>
      )}
      <div className="coach-stop" role="note">
        <div className="lbl c-red">STOP AND REST IF YOU NOTICE</div>
        <ul className="coach-list">{g.stop.map((x) => <li key={x}>{x}</li>)}</ul>
        {g.step?.safety && <p className="guide" style={{ marginTop: 4 }}>{g.step.safety}</p>}
        <div className="lbl" style={{ marginTop: 10 }}>PAIN CHECK · FOR AN ACHE, NOT SHARP PAIN</div>
        <ul className="pain-lights">
          {PAIN_LIGHTS.map((p) => (
            <li key={p.level} className={`pl-${p.level}`}><span className="pl-dot" aria-hidden="true" /><span><b>{p.level === 'green' ? 'Green' : p.level === 'amber' ? 'Amber' : 'Red'} · {p.range}.</b> {p.text}</span></li>
          ))}
        </ul>
      </div>
      {g.more && (
        <p className="guide coach-more">
          More on this move: <a className="link" href={g.more.url} target="_blank" rel="noopener noreferrer">{g.more.title} (DAREBEE) ↗</a>
        </p>
      )}
      {footer}
    </Sheet>
  );
}
