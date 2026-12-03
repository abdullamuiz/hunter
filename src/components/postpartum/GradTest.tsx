import { useState } from 'react';
import { GRAD_TESTS } from '@/engine/postpartum';
import { Toggle } from '../Toggle';
import { Button } from '../Button';

/** Day 27–28: the five return-to-impact checks. All five pass → graduate; otherwise Weeks 3–4 repeat. */
export function GradTest({ onDone }: { onDone: (passed: boolean) => void }) {
  const [ok, setOk] = useState<boolean[]>(GRAD_TESTS.map(() => false));
  return (
    <div className="win" style={{ padding: 12, marginTop: 10 }}>
      <div className="lbl">Graduation test</div>
      <p className="it-d">Pass each with no leaking, heaviness, joint pain or doming. Be honest: repeating two weeks is normal and safe.</p>
      {GRAD_TESTS.map((t, i) => <Toggle key={t} checked={ok[i]} onChange={(v) => setOk(ok.map((x, j) => (j === i ? v : x)))} label={t} />)}
      <div className="row" style={{ marginTop: 10 }}>
        <Button style={{ flex: 1 }} onClick={() => onDone(false)}>Not all yet</Button>
        <Button variant="gold" style={{ flex: 1 }} disabled={!ok.every(Boolean)} onClick={() => onDone(true)}>All five passed</Button>
      </div>
    </div>
  );
}
