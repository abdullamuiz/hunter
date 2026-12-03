import { useHunter } from '@/store/useHunter';
import { SystemWindow, SysLines } from '@/components/SystemWindow';
import { ProgressBar } from '@/components/ProgressBar';
import { Button } from '@/components/Button';
import { Segmented } from '@/components/Segmented';
import { TickRow } from '@/components/SideQuests';
import { QUESTS } from '@/data';
import { hydroStatus, litres, maxCups } from '@/engine/hydration';
import { fastHours, MIN_CUPS } from '@/engine/fasting';
import { localHHMM } from '@/engine/time';
import { buildHydrationIcs, buildQuestIcs, downloadText } from '@/lib/ics';
import { QUEST_ALERTS } from '@/lib/questAlerts';
import { requestNotifications } from '@/lib/reminders';
import { todayCupTarget } from '@/store/selectors';
import { now } from '@/lib/clock';
import { MealSection } from '@/components/meals/Dishes';

export function VitalsScreen() {
  const s = useHunter();
  const target = todayCupTarget(s.snapshot());
  const cups = s.today.cups;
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
      <SystemWindow tab="HYDRATION">
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
          <div>
            <div className="disp c-cyan num" style={{ fontSize: 40, lineHeight: 1 }} aria-label={`${cups} cups`}>{cups}</div>
            <div className="sub">/ {target} cups · {litres(target)} L</div>
          </div>
          <div style={{ flex: 1 }}>
            <ProgressBar value={cups / target} label="Water progress" height={9} />
            <div className="mono" style={{ fontSize: 11, color: 'var(--muted)', marginTop: 5 }}>{hydroStatus(cups, target)}{s.today.hydratedBuff ? ' · BUFF HYDRATED' : ''}</div>
          </div>
        </div>
        <div className="cups" role="group" aria-label="Cups">
          {Array.from({ length: Math.max(target, cups) }, (_, i) => (
            <button key={i} type="button" className={`cup ${i < cups ? 'on' : ''}`} aria-label={i < cups ? `Cup ${i + 1} logged` : `Log cup ${i + 1}`} onClick={() => i >= cups && void s.addCup()} />
          ))}
        </div>
        <div className="row">
          <Button variant="primary" style={{ flex: 1 }} disabled={cups >= maxCups(target)} onClick={() => void s.addCup()}>+ Cup (250 ml)</Button>
          <Button aria-label="Remove a cup" disabled={cups === 0} onClick={() => void s.removeCup()}>−</Button>
        </div>
        <div style={{ marginTop: 10 }}>
          <Segmented label="Day type" value={s.today.trainingDay ? 'T' : 'R'} onChange={(v) => void s.setTrainingDay(v === 'T')}
            options={[{ value: 'T', label: `Training day · ${s.settings.hydroTargetTraining}` }, { value: 'R', label: `Rest day · ${s.settings.hydroTargetRest}` }]} />
        </div>
      </SystemWindow>

      <MealSection />

      <SystemWindow tight label="Water ticks">
        {QUESTS.vitals.map((q) => (
          <TickRow key={q.id} id={q.id} label={q.label} detail={q.detail ?? (q.id === 'morning_500' ? 'First thing, before coffee' : undefined)} xp={q.xp} on={!!s.today.ticks[q.id]} onToggle={() => void s.toggleTick(q.id)} />
        ))}
      </SystemWindow>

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
