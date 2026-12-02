import { useEffect, useRef, useState } from 'react';
import { useHunter } from '@/store/useHunter';
import { localMinutes } from '@/engine/time';
import { reminderDue, notify } from '@/lib/reminders';
import { todayCupTarget } from '@/store/selectors';
import { Button } from './Button';

/** In-app hydration banner every 90 min (09:00–20:00) while the app is open; mirrors to a notification if allowed. */
export function ReminderBanner() {
  const now = useHunter((s) => s.now);
  const s = useHunter.getState();
  const last = useRef<number | null>(null);
  const [show, setShow] = useState(false);
  const cups = useHunter((x) => x.today.cups);
  useEffect(() => {
    const st = useHunter.getState();
    if (!st.profile.onboardingDone) return;
    const m = localMinutes(now);
    const rw = st.settings.hydroReminderWindow;
    if (reminderDue(m, last.current, { ...rw, everyMin: st.settings.hydroReminderEveryMin }, st.today.cups, todayCupTarget(st.snapshot()))) {
      last.current = m;
      setShow(true);
      if (st.settings.notifications) notify('[SYSTEM] Water check', 'Drink a cup now. Uric acid clears with water.');
    }
  }, [now, cups]);
  if (!show) return null;
  return (
    <div className="win" role="alert" style={{ padding: '12px 14px' }}>
      <div className="sys"><p><span>[WATER]</span>Water check — drink a cup now.</p></div>
      <div className="row" style={{ marginTop: 8 }}>
        <Button variant="primary" small style={{ flex: 1 }} onClick={() => { void s.addCup(); setShow(false); }}>+ Cup</Button>
        <Button small onClick={() => setShow(false)}>Later</Button>
      </div>
    </div>
  );
}
