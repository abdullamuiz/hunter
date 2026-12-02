import { useState } from 'react';
import { EXERCISES } from '@/data';
import { SystemWindow } from '../SystemWindow';

/** Warm-up / cool-down checklist; completing it ticks the quest once (XP via the store). */
export function Checklist({ kind, done, onDone }: { kind: 'warmup' | 'cooldown'; done: boolean; onDone: () => void }) {
  const list = kind === 'warmup' ? EXERCISES.warmup : EXERCISES.cooldown;
  const [ticks, setTicks] = useState<boolean[]>(() => list.map(() => done));
  const toggle = (i: number) => {
    const next = ticks.map((t, k) => (k === i ? !t : t));
    setTicks(next);
    if (!done && next.every(Boolean)) onDone();
  };
  return (
    <SystemWindow tab={kind === 'warmup' ? 'WARM-UP · 5 MIN' : 'COOL-DOWN'} tabTone="t" tight label={kind}>
      {list.map((x, i) => (
        <button key={x.name} type="button" className={`item ${ticks[i] ? 'on' : ''}`} role="checkbox" aria-checked={ticks[i]} onClick={() => toggle(i)}>
          <span className="ck" aria-hidden="true" />
          <span className="it-t"><span className="it-n" style={{ display: 'block' }}>{x.name}</span><span className="it-d">{x.dose}</span></span>
        </button>
      ))}
    </SystemWindow>
  );
}
