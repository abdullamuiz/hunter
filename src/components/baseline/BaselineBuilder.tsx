import { useState } from 'react';
import { circuitReady, expectedRounds, moveBlock, moveById, MOVES, PATTERNS, repsFor, roundSeconds, safeMoves, scoreBaseline, type Baseline, type BodyCtx, type Move, type Pick } from '@/engine/baseline';
import { NumField } from '@/screens/onboarding/fields';
import { Button } from '../Button';
import { AmrapTimer } from './AmrapTimer';

interface Props { value: Baseline; onChange: (b: Baseline) => void; ctx: BodyCtx; bodyKg: number; sex: 'male' | 'female' }

/** Build a 20-minute circuit from safe moves, then record rounds. Shared by onboarding and the placement retest. */
export function BaselineBuilder({ value, onChange, ctx, bodyKg, sex }: Props) {
  const [timer, setTimer] = useState(false);
  const safe = safeMoves(value.mode, ctx);
  const held = MOVES.filter((m) => m.mode === value.mode && moveBlock(m, ctx));
  const picked = (id: string) => value.picks.some((p) => p.id === id);
  const toggle = (m: Move) => {
    const others = value.picks.filter((p) => moveById(p.id)?.pattern !== m.pattern);
    const picks = picked(m.id) ? others : [...others, { id: m.id, reps: repsFor(m, ctx) }];
    const order = PATTERNS.map((x) => x.id);
    picks.sort((a, b) => order.indexOf(moveById(a.id)!.pattern) - order.indexOf(moveById(b.id)!.pattern));
    onChange({ ...value, picks });
  };
  const setPick = (id: string, patch: Partial<Pick>) => onChange({ ...value, picks: value.picks.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
  const ready = circuitReady(value.picks);
  const sc = value.rounds > 0 && ready ? scoreBaseline(value, bodyKg, sex) : null;
  const perRound = value.picks.reduce((n, p) => n + p.reps, 0);

  return (
    <>
      <p className="sub">Pick one move for <b>Push</b>, <b>Legs</b> and <b>Core</b>, plus one <b>Extra</b> if you like. That fills 20 minutes well. Only moves that are safe for your body are shown.</p>
      {PATTERNS.map((pt) => (
        <div key={pt.id} style={{ marginTop: 12 }}>
          <div className="lbl" style={{ marginBottom: 8 }}>{pt.label}{pt.optional ? ' · optional' : ''}</div>
          <div className="pick-chips" role="group" aria-label={`${pt.label} moves`}>
            {safe.filter((m) => m.pattern === pt.id).map((m) => (
              <button key={m.id} type="button" className="pick-chip" aria-pressed={picked(m.id)} onClick={() => toggle(m)}>
                {m.name}<span className="lv" aria-label={`level ${m.level}`}>{'●'.repeat(m.level)}{'○'.repeat(3 - m.level)}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      {held.length > 0 && (
        <details className="held">
          <summary>{held.length} moves held back for your safety</summary>
          <ul>{held.map((m) => <li key={m.id}><b>{m.name}</b>: {moveBlock(m, ctx)}</li>)}</ul>
        </details>
      )}

      {value.picks.length > 0 && (
        <div className="win" style={{ padding: '10px 12px', marginTop: 14 }}>
          <div className="lbl" style={{ marginBottom: 6 }}>Your circuit · one round</div>
          {value.picks.map((p) => {
            const m = moveById(p.id)!;
            return (
              <div key={p.id} className="circ-row">
                <div><b className="num">{p.reps} ×</b> {m.name}<div className="it-d">{m.how}</div></div>
                {m.loadRef !== undefined && (
                  <NumField label={`${m.name} load`} unit="kg" step={1} min={0} value={p.loadKg ?? NaN} onChange={(v) => setPick(p.id, { loadKg: Number.isFinite(v) ? v : undefined })}
                    help="A weight you could lift about 15 times when fresh. Keep the same weight for the whole 20 minutes." />
                )}
              </div>
            );
          })}
          <p className="it-d" style={{ marginTop: 6 }}>{ready
            ? `${perRound} reps per round · about ${Math.round(roundSeconds(value.picks) / 6) / 10} min each. Most first-timers manage ${Math.max(2, expectedRounds(value.picks) - 3)}–${expectedRounds(value.picks)} rounds. Any number is a fine start.`
            : 'Add one move from each of Push, Legs and Core.'}</p>
        </div>
      )}

      {ready && (
        <>
          <div className="lbl" style={{ marginTop: 14, marginBottom: 6 }}>Do it: 20 minutes, as many rounds as you can</div>
          <Button variant="primary" full onClick={() => setTimer(true)}>Start the 20:00 timer</Button>
          <p className="it-d" style={{ marginTop: 6 }}>Not now? Continue with 0 rounds: you start gently, and you can do it later from the Quest tab.</p>
          <div className="grid3" style={{ gridTemplateColumns: '1fr 1fr', alignItems: 'start' }}>
            <NumField label="Full rounds" step={1} min={0} value={value.rounds} onChange={(v) => onChange({ ...value, rounds: Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0 })}
              help="Every move done once = 1 round. Count only rounds with clean form." />
            <NumField label="Extra reps" step={1} min={0} value={value.extraReps} onChange={(v) => onChange({ ...value, extraReps: Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0 })}
              help="Reps finished in the round you did not complete, counted from the first move." />
          </div>
          {sc && <p className="mono c-teal" style={{ fontSize: 12, marginTop: 6 }} role="status">[BASELINE] {sc.points} points · {value.rounds} rounds + {value.extraReps} reps</p>}
          <AmrapTimer open={timer} onClose={() => setTimer(false)} moves={value.picks.map((p) => `${p.reps} ${moveById(p.id)!.name.toLowerCase()}`)} onDone={(r) => onChange({ ...value, rounds: r })} />
        </>
      )}
    </>
  );
}
