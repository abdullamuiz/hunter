import { useEffect, useRef, useState } from 'react';
import { formatMs } from '@/engine/time';
import { acquireWakeLock, releaseWakeLock } from '@/lib/wakeLock';
import { beep, vibrate } from '@/lib/haptics';
import { Sheet } from '../Sheet';
import { Button } from '../Button';

const TOTAL = 20 * 60 * 1000;

/** 20:00 countdown with a big "round done" button. Rest whenever you need: the clock keeps running. */
export function AmrapTimer({ open, onClose, onDone, moves }: { open: boolean; onClose: () => void; onDone: (rounds: number) => void; moves: string[] }) {
  const [start, setStart] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [rounds, setRounds] = useState(0);
  const finished = useRef(false);
  const left = start === null ? TOTAL : Math.max(0, TOTAL - (now - start));
  useEffect(() => {
    if (start === null) return;
    void acquireWakeLock();
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => { clearInterval(id); void releaseWakeLock(); };
  }, [start]);
  useEffect(() => {
    if (start !== null && left === 0 && !finished.current) { finished.current = true; vibrate([200, 100, 200]); beep(); }
  }, [left, start]);
  const close = () => { setStart(null); finished.current = false; onClose(); };
  return (
    <Sheet open={open} onClose={close} title="20-MINUTE BASELINE">
      <p className="sub">One round = {moves.join(' → ')}. Rest whenever you need; the clock keeps running. Stop at any pain above 2/10.</p>
      <div className="timer" role="timer" aria-label="Time left" style={{ margin: '14px 0' }}>{formatMs(left)}</div>
      <p className="center mono" aria-live="polite" style={{ fontSize: 18 }}>Rounds: <b className="num">{rounds}</b></p>
      {start === null ? (
        <Button variant="primary" full style={{ marginTop: 12 }} onClick={() => { setStart(Date.now()); setNow(Date.now()); setRounds(0); }}>Start 20:00</Button>
      ) : left > 0 ? (
        <>
          <Button variant="gold" full style={{ marginTop: 12, minHeight: 72, fontSize: 20 }} onClick={() => { setRounds((r) => r + 1); vibrate(30); }}>Round done +1</Button>
          <div className="row" style={{ marginTop: 8 }}>
            <Button small style={{ flex: 1 }} disabled={rounds === 0} onClick={() => setRounds((r) => r - 1)}>Undo round</Button>
            <Button small style={{ flex: 1 }} onClick={() => { onDone(rounds); close(); }}>Stop early</Button>
          </div>
        </>
      ) : (
        <>
          <div className="sys" style={{ marginTop: 10 }}><p><span>[SYSTEM]</span>Time. {rounds} full rounds. Enter the reps of your unfinished round on the next screen.</p></div>
          <Button variant="gold" full style={{ marginTop: 12 }} onClick={() => { onDone(rounds); close(); }}>Save {rounds} rounds</Button>
        </>
      )}
    </Sheet>
  );
}
