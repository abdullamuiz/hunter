import { formatMs } from '@/engine/time';

export function Timer({ ms, rest, label }: { ms: number | null; rest?: boolean; label: string }) {
  return (
    <div className={`timer ${rest ? 'rest' : ''}`} role="timer" aria-label={label} aria-live="off">
      {ms === null ? 'GO' : formatMs(ms)}
    </div>
  );
}

export function SetDots({ done, total }: { done: number; total: number }) {
  return (
    <div className="dots" role="img" aria-label={`${done} of ${total} sets done`}>
      {Array.from({ length: total }, (_, i) => <span key={i} className={`dot ${i < done ? 'on' : ''}`} />)}
    </div>
  );
}
