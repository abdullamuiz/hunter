import { setThemePref, useTheme, type ThemePref } from '@/lib/theme';
import { Segmented } from './Segmented';
import { Contrast, DarkMode, Sun } from './icons';

/** One-tap sun/moon button for the home header: flips between dark and light. */
export function ThemeToggle() {
  const { theme } = useTheme();
  const next = theme === 'dark' ? 'light' : 'dark';
  const Ico = theme === 'dark' ? Sun : DarkMode;
  return (
    <button type="button" className="theme-tg" aria-label={`Switch to ${next} mode`} title={`${next[0].toUpperCase()}${next.slice(1)} mode`} onClick={() => setThemePref(next)}>
      <Ico size={20} />
    </button>
  );
}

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
      <p className="note" style={{ marginTop: 6 }}>{pref === 'auto' ? `Follows your phone (now ${theme}).` : inSettings ? 'Saved on this device.' : 'Change it any time with the sun/moon button at the top, or in Settings.'} The Penalty Zone turns red in both.</p>
    </div>
  );
}
