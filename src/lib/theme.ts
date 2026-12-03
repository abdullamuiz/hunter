// Display theme: dark (Reef), light (Glacier) or auto (follows the phone). A device setting kept in localStorage,
// applied to <html data-theme> before the app paints (see the inline script in index.html).
import { useSyncExternalStore } from 'react';

export type ThemePref = 'dark' | 'light' | 'auto';
export type Theme = 'dark' | 'light';
export const THEME_KEY = 'hp-theme';
const META: Record<Theme, string> = { dark: '#182537', light: '#eaf4f7' };

const mq = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null);

export function getThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === 'light' || v === 'auto' || v === 'dark' ? v : 'dark';
  } catch { return 'dark'; }
}

export const resolveTheme = (pref: ThemePref, prefersLight = mq()?.matches ?? false): Theme =>
  pref === 'auto' ? (prefersLight ? 'light' : 'dark') : pref;

const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

/** Put the resolved theme on <html> and update the browser bar colour. */
export function applyTheme(pref: ThemePref = getThemePref()): Theme {
  const t = resolveTheme(pref);
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = t;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META[t]);
  }
  return t;
}

export function setThemePref(pref: ThemePref) {
  try { localStorage.setItem(THEME_KEY, pref); } catch { /* private mode: still apply for this session */ }
  applyTheme(pref);
  emit();
}

/** Keep "auto" in step with the phone's setting. Call once at start-up. */
export function watchSystemTheme() {
  mq()?.addEventListener?.('change', () => { if (getThemePref() === 'auto') { applyTheme('auto'); emit(); } });
}

const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
/** The saved preference and the theme actually shown. */
export function useTheme(): { pref: ThemePref; theme: Theme } {
  const pref = useSyncExternalStore(subscribe, getThemePref, () => 'dark' as ThemePref);
  const theme = useSyncExternalStore(subscribe, () => resolveTheme(getThemePref()), () => 'dark' as Theme);
  return { pref, theme };
}
