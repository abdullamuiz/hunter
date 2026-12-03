import { COMMIT_PRESETS, escapeAllowance, MIN_QUEST_DAYS } from '@/engine/commitment';
import { Shield } from '@/components/icons';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ORDER = [6, 0, 1, 2, 3, 4, 5]; // the week starts Saturday
const PRESETS = [3, 5, 6, 7] as const;

/** How many days a week the hunter commits to the Daily Quest, and which ones. The rest are rest days. */
export function CommitPicker({ value, onChange }: { value: number[]; onChange: (days: number[]) => void }) {
  const n = value.length;
  const shields = escapeAllowance(n);
  const toggle = (d: number) => {
    const next = value.includes(d) ? value.filter((x) => x !== d) : [...value, d].sort();
    if (next.length >= MIN_QUEST_DAYS) onChange(next);
  };
  return (
    <div className="commit">
      <div className="seg" role="group" aria-label="Days per week">
        {PRESETS.map((p) => (
          <button key={p} type="button" aria-pressed={n === p} onClick={() => onChange([...COMMIT_PRESETS[p]])}>{p} days</button>
        ))}
      </div>
      <div className="row" role="group" aria-label="Quest days" style={{ marginTop: 12 }}>
        {ORDER.map((d) => (
          <button key={d} type="button" className="chip" style={{ minHeight: 44, minWidth: 44 }} aria-pressed={value.includes(d)} onClick={() => toggle(d)}>
            {value.includes(d) ? '✓ ' : ''}{DAYS[d]}
          </button>
        ))}
      </div>
      <p className="commit-sh"><Shield size={18} aria-hidden="true" /> <b>{shields}</b> Penalty Escape Shield{shields === 1 ? '' : 's'} a week</p>
      <p className="note" style={{ textAlign: 'left' }}>
        {n} quest days, {7 - n} rest days. The Daily Quest only counts on your quest days. 5 days earns 1 escape shield a week, 6–7 days earn 2. At least {MIN_QUEST_DAYS} days.
      </p>
    </div>
  );
}
