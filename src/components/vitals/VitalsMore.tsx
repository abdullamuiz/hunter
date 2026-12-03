import { useHunter } from '@/store/useHunter';
import { SystemWindow, SysLines } from '@/components/SystemWindow';
import { Button } from '@/components/Button';
import { fastHours, MIN_CUPS } from '@/engine/fasting';
import { localHHMM } from '@/engine/time';
import { buildHydrationIcs, buildQuestIcs, downloadText } from '@/lib/ics';
import { QUEST_ALERTS } from '@/lib/questAlerts';
import { requestNotifications } from '@/lib/reminders';
import { todayCupTarget } from '@/store/selectors';
import { now } from '@/lib/clock';

/** The quieter vitals: XP rules, reminders (calendar files, notifications) and fasting history. */
export function VitalsMore() {
  const s = useHunter();
  const target = todayCupTarget(s.snapshot());
  const exportIcs = () => {
    const rw = s.settings.hydroReminderWindow;
    downloadText('hunter-hydration.ics', buildHydrationIcs({ startDate: s.today.date, start: rw.start, end: rw.end, everyMin: s.settings.hydroReminderEveryMin, nowMs: now(), cupsTarget: target }));
  };
  const exportQuestIcs = () => downloadText('hunter-daily-quest.ics', buildQuestIcs({ startDate: s.today.date, nowMs: now(), alerts: QUEST_ALERTS }));
  const enableNotif = async () => {
    const ok = await requestNotifications();
    await s.updateSettings({ notifications: ok });
    s.toast(ok ? 'Notifications on while the app is open' : 'Notifications blocked — use the calendar reminders instead', ok ? 'teal' : 'red');
  };
  return (
    <>
      <SystemWindow tab="XP RULES" tabTone="v">
        <SysLines lines={[
          { tag: 'WATER', text: '+5 XP per cup up to target · +30 at target' },
          { tag: 'BUFF', text: 'Target before 17:00 → HYDRATED: +10% XP all day' },
          { tag: 'FAST', text: '12h +20 · 16h +40 · 18h +60 · 20h +80 (max)' },
          { tag: 'GUARD', text: 'Fast XP needs ≥ 4 cups during the fast. Break any fast at 24h.' },
        ]} />
      </SystemWindow>

      <SystemWindow tab="REMINDERS">
        <p className="sub">Daily Quest warnings at 08:00, 20:00, 22:00 and 22:45 until it is claimed; Penalty Zone reminders when one is open. In-app water checks every {s.settings.hydroReminderEveryMin} min, {s.settings.hydroReminderWindow.start}–{s.settings.hydroReminderWindow.end}, while the app is open.</p>
        <Button variant="primary" full style={{ marginTop: 10 }} onClick={exportIcs}>Add water reminders to my phone calendar (.ics)</Button>
        <Button full style={{ marginTop: 8 }} onClick={exportQuestIcs}>Add Daily Quest warnings to my calendar (.ics)</Button>
        <Button full style={{ marginTop: 8 }} onClick={() => void enableNotif()} disabled={s.settings.notifications}>{s.settings.notifications ? 'Notifications on ✓' : 'Allow notifications'}</Button>
      </SystemWindow>

      <SystemWindow tab="FASTING HISTORY" tabTone="v">
        {s.fasts.length === 0 && <p className="sub">No fasts yet. Stealth Mode auto-starts at {s.settings.cutoff}.</p>}
        {s.fasts.map((f) => (
          <div key={f.id ?? f.startedAt} className="shadow">
            <div className="sh-i mono" style={{ fontSize: 11 }}>{fastHours(f, s.now).toFixed(0)}h</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700 }}>{new Date(f.startedAt).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Indian/Maldives' })} · {localHHMM(f.startedAt)}</div>
              <div className="it-d">Water {f.cupsDuring}/{MIN_CUPS} · {f.endedAt ? `ended by ${f.endedBy?.replace('_', ' ')}` : 'in progress'}</div>
            </div>
            <span className={`mono ${f.clean ? 'c-teal' : 'c-dim'}`} style={{ fontSize: 12 }}>{f.clean ? 'CLEAN ✓' : '—'}</span>
          </div>
        ))}
      </SystemWindow>
    </>
  );
}
