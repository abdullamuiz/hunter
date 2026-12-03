import { setThemePref, useTheme, type ThemePref } from '@/lib/theme';
import { Segmented } from './Segmented';
import { Contrast } from './icons';

const OPTS: { value: ThemePref; label: string }[] = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
  { value: 'auto', label: 'Auto' },
];

/** Dark / Light / Auto picker for onboarding and Settings. */
export function ThemePicker({ inSettings = false }: { inSettings?: boolean }) {
  const { pref, theme } = useTheme();
  return (
    <div className="fld">
      {!inSettings && <span className="fl" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Contrast size={16} /> Appearance</span>}
      <Segmented label="Appearance" value={pref} onChange={setThemePref} options={OPTS} />
      <p className="note" style={{ marginTop: 6 }}>{pref === 'auto' ? `Follows your phone (now ${theme}).` : inSettings ? 'Saved on this device.' : 'Change it any time from the quick settings button in the bottom corner, or in Settings.'} The Penalty Zone turns red in both.</p>
    </div>
  );
}
