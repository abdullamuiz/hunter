import { useState } from 'react';
import { BREATHING, MOBILITY, type PpSession } from '@/engine/postpartum';
import { Button } from '../Button';
import { FormCoachSheet } from '../form/FormCoachSheet';

/** Today's recovery sessions: tick each off; open one to see the moves and cues. */
export function SessionList({ sessions, done, onToggle }: { sessions: PpSession[]; done: string[]; onToggle: (id: string) => void }) {
  const [open, setOpen] = useState<string | null>(sessions.find((s) => s.kind === 'workout')?.id ?? null);
  const [help, setHelp] = useState<{ name: string; note?: string } | null>(null);
  return (
    <div className="pp-sess">
      {sessions.map((s, i) => {
        const isDone = done.includes(s.id);
        const list = s.exercises ? s.exercises.map((e) => ({ k: e.name, t: <><b>{e.name}</b> <button type="button" className="link" onClick={() => setHelp({ name: e.name, note: e.cue })}>How to</button> <span className="mono">{e.sets} × {e.reps}{e.perSide ? ' / side' : ''}{e.restSec ? ` · rest ${e.restSec}s` : ''}</span><br />{e.cue}</> }))
          : s.kind === 'mobility' || s.kind === 'grad' ? MOBILITY.map((m) => ({ k: m, t: <>{m}</> }))
            : s.kind === 'breathing' ? BREATHING.map((m) => ({ k: m, t: <>{m}</> })) : [];
        return (
          <div key={s.id} className="win" style={{ padding: 10 }}>
            <div className="row" style={{ alignItems: 'center' }}>
              <div style={{ flex: 1 }}>
                <span className="lbl" style={{ margin: 0 }}>Session {i + 1} · {s.minutes} min</span>
                <b style={{ display: 'block' }}>{s.title}</b>
              </div>
              <Button small variant={isDone ? 'ghost' : 'primary'} aria-pressed={isDone} onClick={() => onToggle(s.id)}>{isDone ? '✓ Done' : 'Mark done'}</Button>
            </div>
            {list.length > 0 && (
              <>
                <button type="button" className="link" aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)} style={{ marginTop: 6 }}>
                  {open === s.id ? 'Hide the moves' : 'Show the moves'}
                </button>
                {open === s.id && <ul className="pp-ex">{list.map((x) => <li key={x.k}>{x.t}</li>)}</ul>}
              </>
            )}
          </div>
        );
      })}
      {help && <FormCoachSheet key={help.name} open name={help.name} note={help.note} onClose={() => setHelp(null)} />}
    </div>
  );
}
