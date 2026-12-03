import { useHunter } from '@/store/useHunter';
import { REST_GUIDE, fmtMin, totals } from '@/engine/questSession';
import { Button } from '../Button';
import { SessionSummary } from './SessionSummary';

/** One timer for the whole Daily Quest: Start → Rest / Resume → Finish. Counts active work and breaks separately. */
export function SessionBar({ now, claimed }: { now: number; claimed: boolean }) {
  const s = useHunter();
  const ses = s.today.dailyQuest.session;
  if (!ses) {
    if (claimed) return null;
    return (
      <div className="qs">
        <div className="qs-row">
          <div style={{ flex: 1 }}>
            <div className="qs-k">WORKOUT TIMER</div>
            <div className="qs-sub">Do the quest as one session. Tap Rest between sets; the System times work and breaks.</div>
          </div>
          <Button variant="primary" onClick={() => void s.startQuestSession()}>▶ Start</Button>
        </div>
      </div>
    );
  }
  if (ses.state === 'done') return <SessionSummary />;
  const t = totals(ses, now);
  const resting = ses.state === 'rest';
  const long = resting && t.current > 90000;
  return (
    <div className={`qs live ${resting ? 'rest' : ''}`} role="timer" aria-live="off" aria-label={resting ? 'Resting' : 'Session running'}>
      <div className="qs-row">
        <div style={{ flex: 1 }}>
          <div className="qs-k">{resting ? 'RESTING' : 'ACTIVE'}</div>
          <div className="qs-time num">{fmtMin(resting ? t.current : t.work)}</div>
          <div className="qs-sub num">
            {resting ? (long ? 'Ready? Resume when you are.' : `Aim for ${REST_GUIDE}`) : `Active ${fmtMin(t.work)} · rest ${fmtMin(t.rest)} · ${ses.rests} break${ses.rests === 1 ? '' : 's'}`}
          </div>
        </div>
        <div className="qs-btns">
          <Button variant={resting ? 'primary' : 'ghost'} onClick={() => void s.toggleQuestRest()}>{resting ? '▶ Resume' : '❚❚ Rest'}</Button>
          <Button small onClick={() => void s.endQuestSession()}>■ Finish</Button>
        </div>
      </div>
    </div>
  );
}
