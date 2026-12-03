import { useHunter } from '@/store/useHunter';
import { useNow } from '@/lib/hooks';
import { canSurvive, penaltyLabel, penaltyRemainingMs } from '@/engine/penalty';
import { formatMs } from '@/engine/time';
import { commitmentInfo } from '@/store/selectors';
import { Shield } from '@/components/icons';
import { SystemWindow } from './SystemWindow';
import { Button } from './Button';

export function PenaltyWindow() {
  const s = useHunter();
  const p = s.today.penalty;
  const t = useNow(1000);
  if (!p.active) return null;
  const c = commitmentInfo(s.snapshot());
  const left = penaltyRemainingMs(p, t);
  const ready = canSurvive(p, t);
  const why = p.reason === 'menu' ? 'Four off-plan days in a row. Meals stay as planned: this is movement, never less food.' : 'Yesterday’s Daily Quest was not cleared.';
  return (
    <SystemWindow red header="PENALTY QUEST" subtitle="Survive the Penalty Zone" footer="Warning: rewards stay locked until you return. Surviving grants +3 stat points and a loot box — no recovery.">
      <p className="sub center" style={{ marginBottom: 6 }}>{why} {penaltyLabel(p.mode)}.</p>
      <div className="timer pen" role="timer" aria-label="Penalty timer">{formatMs(left)}</div>
      <div className="row" style={{ marginTop: 10 }}>
        {p.startedAt === undefined ? (
          <Button variant="red" full onClick={() => void s.enterPenalty()}>Enter the Penalty Zone</Button>
        ) : (
          <Button variant="red" full disabled={!ready} onClick={() => void s.survivePenalty()}>{ready ? 'I survived — return' : 'Keep moving…'}</Button>
        )}
      </div>
      {c.allowance > 0 && (
        <div className="esc">
          <Button full disabled={c.left === 0} onClick={() => void s.escapePenalty()}>
            <span className="esc-l"><Shield size={18} aria-hidden="true" />{c.left > 0 ? `Escape · ${c.left}/${c.allowance} shields` : 'No shields left this week'}</span>
          </Button>
          <p className="note">{c.left > 0 ? `${c.left} escape shield${c.left === 1 ? '' : 's'} left this week. ` : ''}{p.reason === 'menu' ? 'An escape closes today’s Penalty Zone.' : 'An escape counts yesterday as a rest day: your streak and gate progress stay.'} No rewards. Shields refill every Saturday at 00:00.</p>
        </div>
      )}
    </SystemWindow>
  );
}
