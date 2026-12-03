import { useEffect, useState } from 'react';
import { useHunter } from '@/store/useHunter';
import { markCount } from '@/engine/marks';
import { notify } from '@/lib/reminders';
import { commitmentInfo } from '@/store/selectors';
import { dueAlert, type QuestAlert } from '@/lib/questAlerts';
import { Button } from './Button';

const KEY = 'hp-quest-alerts';

function shownFor(day: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as { day?: string; ids?: string[] };
    return v.day === day ? v.ids ?? [] : [];
  } catch { return []; }
}
function markShown(day: string, id: string) {
  try { localStorage.setItem(KEY, JSON.stringify({ day, ids: [...shownFor(day), id] })); } catch { /* private mode */ }
}

/** Theme switch: the whole app turns crimson in the Penalty Zone, and carries a red edge while marked. */
export function useZoneTheme() {
  const pz = useHunter((s) => s.today.penalty.active && !s.today.penalty.done);
  const marks = useHunter((s) => markCount(s.game.marks));
  useEffect(() => {
    const root = document.documentElement;
    if (pz) root.dataset.zone = 'penalty';
    else if (marks > 0) root.dataset.zone = 'marked';
    else delete root.dataset.zone;
    return () => { delete root.dataset.zone; };
  }, [pz, marks]);
}

/** Daily Quest countdown warnings and Penalty Zone reminders while the app is open (mirrored to a notification if allowed). */
export function QuestAlerts() {
  const now = useHunter((s) => s.now);
  const day = useHunter((s) => s.today.date);
  const dq = useHunter((s) => s.today.dailyQuest);
  const pen = useHunter((s) => s.today.penalty);
  const marks = useHunter((s) => markCount(s.game.marks));
  const [alert, setAlert] = useState<QuestAlert | null>(null);
  useEffect(() => {
    const st = useHunter.getState();
    if (!st.profile.onboardingDone) return;
    // Rest days (not a committed quest day): no quest warnings, only an open Penalty Zone can alert.
    const rest = !commitmentInfo(st.snapshot()).questToday && !pen.active;
    if (rest) return;
    const a = dueAlert(now, { claimed: dq.claimed, excused: dq.excused, penaltyActive: pen.active, penaltyDone: pen.done, marks }, shownFor(day));
    if (!a) return;
    markShown(day, a.id);
    setAlert(a);
    if (st.settings.notifications) notify(a.title, a.body);
  }, [now, day, dq.claimed, dq.excused, pen.active, pen.done, marks]);
  useEffect(() => { if (dq.claimed) setAlert(null); }, [dq.claimed]);
  if (!alert) return null;
  return (
    <div className={`win${alert.tone === 'red' ? ' red' : ''}`} role="alert" style={{ padding: '12px 14px' }}>
      <div className="sys"><p className={alert.tone === 'red' ? 'c-red' : undefined}><span>{alert.title.match(/^\[[^\]]+\]/)?.[0]}</span>{alert.title.replace(/^\[[^\]]+\]\s*/, '')}</p></div>
      <p className="sub" style={{ margin: '6px 0 8px' }}>{alert.body}</p>
      <Button small onClick={() => setAlert(null)}>Got it</Button>
    </div>
  );
}
