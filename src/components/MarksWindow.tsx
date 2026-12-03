import { useHunter } from '@/store/useHunter';
import { useNow } from '@/lib/hooks';
import { MAX_MARKS, REDEMPTION_DAYS, SEAL_DAYS, markCount, sealedTotal } from '@/engine/marks';
import { canSurvive, penaltyLabel, penaltyRemainingMs } from '@/engine/penalty';
import { diffDays, formatMs } from '@/engine/time';
import { SystemWindow, SysLines, Goal } from './SystemWindow';
import { ProgressBar } from './ProgressBar';
import { Button } from './Button';

const ROMAN = ['I', 'II', 'III'];

/** Pending Penalty Marks: the WEAKENED debuff, sealed gold and the three ways to clear a mark. */
export function MarksWindow() {
  const marks = useHunter((s) => s.game.marks);
  const today = useHunter((s) => s.today);
  const start = useHunter((s) => s.startMarkQuest);
  const survive = useHunter((s) => s.surviveMarkQuest);
  const t = useNow(1000);
  const n = markCount(marks);
  if (!marks || n === 0 || today.penalty.active) return null;
  const sealed = sealedTotal(marks);
  const oldest = marks.sealed[0]?.day;
  const daysLeft = oldest ? Math.max(0, SEAL_DAYS - diffDays(today.date, oldest)) : SEAL_DAYS;
  const q = today.markQuest;
  const running = q?.startedAt !== undefined && !q.done;
  const effortToday = marks.effortDay === today.date;
  return (
    <SystemWindow red header="PENALTY MARKS" subtitle="A Penalty Zone was not survived" footer="Marks never take ranks, levels, shields or items you own, and never touch food.">
      <div className="marks" role="img" aria-label={`${n} of ${MAX_MARKS} penalty marks`}>
        {ROMAN.map((r, i) => <div key={r} className={`mark${i < n ? ' on' : ''}`}>{r}</div>)}
      </div>
      <SysLines lines={[
        { tag: 'DEBUFF', text: 'WEAKENED · XP ×0.5 while a mark is pending' },
        { tag: 'SEALED', text: sealed ? `${sealed} gold (released when every mark is cleared)` : 'Gold earned now is sealed until every mark is cleared' },
        ...(sealed ? [{ tag: 'EXPIRES', text: `Oldest sealed gold is lost in ${daysLeft} day${daysLeft === 1 ? '' : 's'}` }] : []),
      ]} />
      <Goal>CLEAR A MARK (any one)</Goal>
      <div className="qrow-lite">
        <div style={{ flex: 1 }}>
          <b>Survive the Penalty Quest</b>
          <div className="it-d">{q?.done ? 'Survived today ✓' : q ? `${penaltyLabel(q.mode)} · ${formatMs(penaltyRemainingMs(q, t))} left` : '15 min brisk walk · or 10 min seated mobility'}</div>
        </div>
        {!q?.done && (running
          ? <Button variant="red" small disabled={!canSurvive(q, t)} onClick={() => void survive()}>{canSurvive(q, t) ? 'Survived' : 'Moving…'}</Button>
          : <Button variant="red" small onClick={() => void start()}>Start</Button>)}
      </div>
      <div className="qrow-lite">
        <div style={{ flex: 1 }}>
          <b>Redemption streak</b>
          <div className="it-d">Claim {REDEMPTION_DAYS} Daily Quests in a row · {marks.redemption} / {REDEMPTION_DAYS}</div>
          <ProgressBar value={marks.redemption / REDEMPTION_DAYS} label="Redemption" />
        </div>
      </div>
      <div className="qrow-lite">
        <div style={{ flex: 1 }}>
          <b>Extra effort</b>
          <div className="it-d">{effortToday ? 'Used today ✓' : 'Push every Daily Quest counter to 150% before you claim · once a day'}</div>
        </div>
      </div>
      {n >= MAX_MARKS && <p className="mono c-red" style={{ fontSize: 12, marginTop: 10 }}>[WARNING] Three marks: the shop is closed until one is cleared.</p>}
    </SystemWindow>
  );
}
