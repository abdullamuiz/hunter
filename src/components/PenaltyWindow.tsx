import { useHunter } from '@/store/useHunter';
import { useNow } from '@/lib/hooks';
import { canSurvive, penaltyLabel, penaltyRemainingMs } from '@/engine/penalty';
import { formatMs } from '@/engine/time';
import { SystemWindow } from './SystemWindow';
import { Button } from './Button';

export function PenaltyWindow() {
  const p = useHunter((s) => s.today.penalty);
  const enter = useHunter((s) => s.enterPenalty);
  const survive = useHunter((s) => s.survivePenalty);
  const t = useNow(1000);
  if (!p.active) return null;
  const left = penaltyRemainingMs(p, t);
  const ready = canSurvive(p, t);
  return (
    <SystemWindow red header="PENALTY QUEST" subtitle="Survive the Penalty Zone" footer="Warning: rewards stay locked until you return. Surviving grants +3 stat points and a loot box — no recovery.">
      <p className="sub center" style={{ marginBottom: 6 }}>Yesterday’s Daily Quest was not cleared. {penaltyLabel(p.mode)}.</p>
      <div className="timer pen" role="timer" aria-label="Penalty timer">{formatMs(left)}</div>
      <div className="row" style={{ marginTop: 10 }}>
        {p.startedAt === undefined ? (
          <Button variant="red" full onClick={() => void enter()}>Enter the Penalty Zone</Button>
        ) : (
          <Button variant="red" full disabled={!ready} onClick={() => void survive()}>{ready ? 'I survived — return' : 'Keep moving…'}</Button>
        )}
      </div>
    </SystemWindow>
  );
}
