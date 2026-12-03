import { useHunter } from '@/store/useHunter';
import { feedback, fmtMin, shiftPreview, totals, type Feel } from '@/engine/questSession';
import { dqItems, inRecovery, kneePainNow, rankDqItems } from '@/store/selectors';
import { Button } from '../Button';

const FEELS: { v: Feel; label: string }[] = [{ v: 'easy', label: 'Easy' }, { v: 'right', label: 'Just right' }, { v: 'hard', label: 'Hard' }, { v: 'tooHard', label: 'Too hard' }];

/** After a session: stats, "how did it feel?", then the System's feedback and an easier/harder move offer. */
export function SessionSummary() {
  const s = useHunter();
  const ses = s.today.dailyQuest.session!;
  const snap = s.snapshot();
  const t = totals(ses, ses.endedAt ?? ses.since);
  const log = s.kv.questSessions ?? [];
  // The rated session is the last log entry; feedback compares against the ones before it.
  const fb = ses.feel ? feedback(ses, dqItems(snap), s.today.dailyQuest, ses.feel, log.slice(0, -1)) : null;
  const adjustable = !inRecovery(s.profile, s.today.date);
  const knee = !!s.profile.healthFlags.knee || kneePainNow(snap) >= 3;
  const preview = (d: 1 | -1) => (adjustable ? shiftPreview(rankDqItems(snap), s.profile.questLevel, d, { knee }) : []);
  const offer = fb?.suggest === 'harder' ? 1 : fb?.suggest === 'easier' ? -1 : null;
  return (
    <div className="qs done">
      <div className="qs-k">SESSION COMPLETE</div>
      <div className="qs-stats num">
        <div><b>{fmtMin(t.work)}</b><span>active</span></div>
        <div><b>{fmtMin(t.rest)}</b><span>rest</span></div>
        <div><b>{ses.rests}</b><span>breaks</span></div>
        <div><b>{fmtMin(t.total)}</b><span>total</span></div>
      </div>
      {!ses.feel ? (
        <>
          <div className="qs-sub" style={{ marginTop: 8 }}>How did that feel?</div>
          <div className="qs-feel" role="group" aria-label="How did that feel?">
            {FEELS.map((f) => <button key={f.v} type="button" className="btn sm" onClick={() => void s.rateQuestSession(f.v)}>{f.label}</button>)}
          </div>
        </>
      ) : fb && (
        <div className={`qs-fb ${fb.verdict}`} role="status">
          <div className="qs-k">[SYSTEM] {fb.title}</div>
          <ul>{fb.lines.map((l) => <li key={l}>{l}</li>)}</ul>
          {offer && preview(offer).length > 0 && (
            <Button variant="primary" full onClick={() => void s.shiftQuestLevel(offer)}>
              {offer > 0 ? 'Use harder moves' : 'Use easier moves'}: {preview(offer).join(' · ')}
            </Button>
          )}
          {adjustable && (
            <div className="row" style={{ marginTop: 8, gap: 8 }}>
              {preview(-1).length > 0 && <Button small style={{ flex: 1 }} onClick={() => void s.shiftQuestLevel(-1)}>Easier moves</Button>}
              {preview(1).length > 0 && <Button small style={{ flex: 1 }} onClick={() => void s.shiftQuestLevel(1)}>Harder moves</Button>}
            </div>
          )}
          <p className="note" style={{ textAlign: 'left', marginTop: 6 }}>Targets stay fixed for your rank; only the move changes. Ranks come from real results.</p>
        </div>
      )}
      {!s.today.dailyQuest.claimed && <Button small variant="ghost" full style={{ marginTop: 6 }} onClick={() => void s.startQuestSession()}>Start another session</Button>}
    </div>
  );
}
