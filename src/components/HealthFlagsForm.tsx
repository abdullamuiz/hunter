import { FLAG_GROUPS, HEALTH_FLAGS, needsClearance, type FlagId } from '@/engine/healthFlags';
import type { HealthFlags } from '@/engine/types';
import { FieldLabel, TextField } from '@/screens/onboarding/fields';
import { Toggle } from './Toggle';

/** Grouped health screening (PAR-Q+ style). Each flag explains what it changes; private to this user. */
export function HealthFlagsForm({ flags, sex, onChange }: { flags: HealthFlags; sex: 'male' | 'female'; onChange: (f: HealthFlags) => void }) {
  const set = (id: FlagId, v: boolean) => onChange({ ...flags, [id]: v });
  return (
    <>
      {FLAG_GROUPS.map((g) => (
        <div key={g.id} className="flag-group">
          <div className="fld" style={{ marginTop: 14 }}>
            <FieldLabel as="span" label={g.label} help={g.note ?? `Switch on what applies to you. Each one changes the plan only for you.`} />
          </div>
          {HEALTH_FLAGS.filter((d) => d.group === g.id && (!d.female || sex === 'female')).map((d) => (
            <div key={d.id}>
              <Toggle checked={!!flags[d.id]} onChange={(v) => set(d.id, v)} label={d.label} detail={d.detail} />
              {flags[d.id] && <p className="flag-effect"><span>[SYSTEM]</span> {d.effect}</p>}
            </div>
          ))}
        </div>
      ))}
      {needsClearance(flags) && (
        <p className="mono c-red" role="status" style={{ fontSize: 12, marginTop: 10 }}>
          [SYSTEM] Talk to a doctor before hard training. You can still use the app: walks, water and logging are always safe to start.
        </p>
      )}
      <TextField label="Other (optional)" value={flags.other} placeholder="Anything else a coach should know" onChange={(v) => onChange({ ...flags, other: v })}
        help="Injuries, surgeries or conditions not listed. This is a note for you only; it does not change the plan." />
    </>
  );
}
