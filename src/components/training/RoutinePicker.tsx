import { DAILY_QUEST } from '@/data';
import { GYM_SLOTS, MAX_PER_SLOT, emptyRoutine, slotMoves, type GymRoutine } from '@/engine/gymQuest';
import type { BodyCtx } from '@/engine/baseline';

interface Props { value: GymRoutine | undefined; onChange: (r: GymRoutine) => void; ctx: BodyCtx }

/** Pick the gym moves you already do: up to 3 per slot. Only moves that are safe for this body are offered. */
export function RoutinePicker({ value, onChange, ctx }: Props) {
  const r = value ?? emptyRoutine();
  const E = DAILY_QUEST.gymRanks.E;
  const toggle = (slot: keyof GymRoutine, id: string) => {
    const cur = r[slot];
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : cur.length < MAX_PER_SLOT ? [...cur, id] : cur;
    onChange({ ...r, [slot]: next });
  };
  const held = GYM_SLOTS.flatMap((sl) => slotMoves(sl.id, ctx).filter((x) => x.block));
  return (
    <>
      <p className="sub">Pick the moves you already do at the gym: 1 to {MAX_PER_SLOT} for each. Every rep on any of them counts towards that line of your Daily Quest. Use a weight you could lift about 15 times.</p>
      {GYM_SLOTS.map((sl) => (
        <div key={sl.id} style={{ marginTop: 12 }}>
          <div className="lbl" style={{ marginBottom: 8 }}>{sl.label} · {r[sl.id].length}/{MAX_PER_SLOT} <span className="it-d" style={{ textTransform: 'none', letterSpacing: 0 }}>{sl.hint}</span></div>
          <div className="pick-chips" role="group" aria-label={`${sl.label} moves`}>
            {slotMoves(sl.id, ctx).filter((x) => !x.block).map(({ move: m }) => (
              <button key={m.id} type="button" className="pick-chip" aria-pressed={r[sl.id].includes(m.id)}
                disabled={!r[sl.id].includes(m.id) && r[sl.id].length >= MAX_PER_SLOT} onClick={() => toggle(sl.id, m.id)}>{m.name}</button>
            ))}
          </div>
        </div>
      ))}
      {held.length > 0 && (
        <details className="held">
          <summary>{held.length} moves held back for your safety</summary>
          <ul>{held.map(({ move: m, block }) => <li key={m.id}><b>{m.name}</b>: {block}</li>)}</ul>
        </details>
      )}
      <p className="it-d" style={{ marginTop: 10 }}>Rank E gym set: {E.push} upper-body reps, {E.legs} leg reps, {E.core} core reps, plus the walk (a treadmill counts). Targets rise with your rank, never inside it.</p>
    </>
  );
}
