import { useEffect, useRef, useState } from 'react';
import { navigate } from '@/lib/router';
import { IDLE_TUCK_MS, isPull, nextHandleState, type HandleState } from '@/lib/edgeHandle';
import { Sheet } from './Sheet';
import { ThemePicker } from './ThemeSwitch';
import { ChevronRight, Diamond, PrivacyTip, Settings as SettingsIcon, Star, Tune } from './icons';

const LINKS = [
  { to: 'settings', label: 'All settings', hint: 'Schedule, water, plan, equipment, backup', Ico: SettingsIcon },
  { to: 'shop', label: 'Shop', hint: 'Spend gold on rewards', Ico: Diamond },
  { to: 'privacy', label: 'Privacy & hunter card', hint: 'What friends can see', Ico: PrivacyTip },
  { to: 'credits', label: 'Credits', hint: 'Fonts, icons and exercise art', Ico: Star },
] as const;

/** Quick settings: a small handle in the bottom-right corner, above the tab bar (clear of the phone's own
 *  status-bar, home-bar and edge-swipe gestures). It tucks away while you scroll down and comes back when you stop.
 *  Tap it, or pull it up or inwards, to open. */
export function QuickSettings() {
  const [open, setOpen] = useState(false);
  const [st, setSt] = useState<HandleState>('out');
  const last = useRef(0);
  const start = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    last.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
      setSt((cur) => nextHandleState(last.current, y, max, cur));
      last.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  // Once out, it tucks itself away again after a few idle seconds (not while the menu is open).
  useEffect(() => {
    if (st !== 'out' || open) return;
    const t = setTimeout(() => setSt('tucked'), IDLE_TUCK_MS);
    return () => clearTimeout(t);
  }, [st, open]);

  const go = (to: (typeof LINKS)[number]['to']) => { setOpen(false); navigate(to); };
  return (
    <>
      <button type="button" className={`qs-handle ${st}`} aria-label="Quick settings" aria-haspopup="dialog" aria-expanded={open}
        onClick={() => setOpen(true)}
        onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY }; }}
        onPointerMove={(e) => {
          const s = start.current;
          if (s && isPull(e.clientX - s.x, e.clientY - s.y)) { start.current = null; setOpen(true); }
        }}
        onPointerUp={() => { start.current = null; }}>
        <Tune size={22} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="QUICK SETTINGS">
        <div className="qs-sec">
          <p className="qs-h">Appearance</p>
          <ThemePicker inSettings />
        </div>
        <nav className="qs-links" aria-label="More settings">
          {LINKS.map(({ to, label, hint, Ico }) => (
            <button key={to} type="button" className="qs-link" onClick={() => go(to)}>
              <Ico size={20} aria-hidden="true" />
              <span><b>{label}</b><small>{hint}</small></span>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          ))}
        </nav>
      </Sheet>
    </>
  );
}
