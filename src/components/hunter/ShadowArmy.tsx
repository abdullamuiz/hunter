import { useHunter } from '@/store/useHunter';
import { SYSTEM } from '@/data';
import { habitProgressDays } from '@/engine/shadows';
import { SystemWindow } from '../SystemWindow';
import { ProgressBar } from '../ProgressBar';

export function ShadowArmy() {
  const habits = useHunter((s) => s.habits);
  const ticks = useHunter((s) => s.today.ticks);
  return (
    <SystemWindow tab="SHADOW ARMY" tabTone="v">
      <p className="sub">A habit kept 30 days rises as a shadow and runs on autopilot (+50% XP when ticked).</p>
      <div style={{ marginTop: 6 }}>
        {SYSTEM.shadowHabits.habits.map((d) => {
          const h = habits.find((x) => x.id === d.id);
          const days = h ? habitProgressDays(h, !!ticks[d.id]) : 0;
          const risen = !!h?.risen;
          return (
            <div key={d.id} className={`shadow ${risen ? 'risen' : ''}`}>
              <div className="sh-i" aria-hidden="true">{risen ? '◆' : '◇'}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700 }}>{d.name}</div>
                <div style={{ marginTop: 6 }}><ProgressBar value={risen ? 1 : days / 30} label={`${d.name} ${days} of 30 days`} color="var(--violet)" height={4} /></div>
              </div>
              <span className={`mono ${risen ? 'c-vio' : ''}`} style={{ fontSize: 12 }}>{risen ? 'ARISEN' : `${days}/30`}</span>
            </div>
          );
        })}
      </div>
    </SystemWindow>
  );
}
