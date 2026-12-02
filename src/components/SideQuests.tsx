import { useHunter } from '@/store/useHunter';
import { QUESTS, SYSTEM } from '@/data';
import { habitProgressDays, habitTickXp } from '@/engine/shadows';
import { weekdayOfKey } from '@/engine/time';
import { g1Active, guardrails, programInfo } from '@/store/selectors';
import { SystemWindow } from './SystemWindow';

const DETAIL: Record<string, string> = {
  zero_roti: 'Swap for extra vegetables', cutoff: 'Water, black tea, magnesium only', protein_first: 'Chicken thighs / eggs / fish first',
  post_meal_walk: 'Blunts the blood-sugar spike', phone_off: 'Recovery happens in deep sleep', supplements: 'Reminder only — no dose changes',
};

export function TickRow({ id, label, detail, xp, on, onToggle }: { id: string; label: string; detail?: string; xp: number; on: boolean; onToggle: () => void }) {
  return (
    <button type="button" className={`item ${on ? 'on' : ''}`} role="checkbox" aria-checked={on} data-tick={id} onClick={onToggle}>
      <span className="ck" aria-hidden="true" />
      <span className="it-t"><span className="it-n" style={{ display: 'block' }}>{label}</span>{detail && <span className="it-d" style={{ display: 'block' }}>{detail}</span>}</span>
      <span className="xp">+{xp}</span>
    </button>
  );
}

export function SideQuests() {
  const s = useHunter();
  const snap = s.snapshot();
  const ticks = s.today.ticks;
  const prog = programInfo(snap);
  const dayType = prog.deload ? 'deload' : s.today.trainingDay ? 'training' : 'rest';
  const extra = [...QUESTS.recovery, ...QUESTS.training.filter((q) => q.id === 'mobility_10' || q.id === 'steps_10k')]
    .filter((q) => (!q.dayTypes || q.dayTypes.includes(dayType)) && (q.phaseMin ?? 1) <= prog.phase);
  const weekly = weekdayOfKey(s.today.date) === 6 ? QUESTS.weekly.filter((q) => q.id !== 'reassessment' || Number(s.today.date.slice(8)) <= 7) : [];
  const dyn = [
    ...(g1Active(snap) ? [QUESTS.dynamic.guardrail_fast_loss] : []),
    ...(guardrails(snap).some((g) => g.id === 'G2') ? [QUESTS.dynamic.guardrail_water] : []),
  ];
  return (
    <>
      <div className="lbl">Side quests · build your shadows</div>
      <SystemWindow tight label="Side quests">
        {SYSTEM.shadowHabits.habits.map((h) => {
          const hab = s.habits.find((x) => x.id === h.id);
          const days = hab ? habitProgressDays(hab, !!ticks[h.id]) : 0;
          return (
            <TickRow key={h.id} id={h.id} label={h.name} on={!!ticks[h.id]} xp={habitTickXp(h.id, !!hab?.risen)} onToggle={() => void s.toggleTick(h.id)}
              detail={`${DETAIL[h.id] ?? ''} · ${hab?.risen ? 'ARISEN' : `${days}/30`}`} />
          );
        })}
        {[...dyn, ...weekly, ...extra].map((q) => (
          <TickRow key={q.id} id={q.id} label={q.label} detail={q.detail} xp={q.xp} on={!!ticks[q.id]} onToggle={() => void s.toggleTick(q.id)} />
        ))}
      </SystemWindow>
    </>
  );
}
