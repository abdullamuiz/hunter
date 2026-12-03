// Tiny path router (no dependency): '/', '/gates', '/meals', '/hunter' (old '/vitals' links land here), '/guild', '/shop', '/settings', '/credits',
// '/join/:code' and the dev-only '/dev/components'.
import { useEffect, useState } from 'react';

export type Screen = 'quest' | 'gates' | 'meals' | 'hunter' | 'guild' | 'shop' | 'settings' | 'credits' | 'privacy' | 'dev';
export interface Route { screen: Screen; joinCode?: string }

const MAP: Record<string, Screen> = {
  '/': 'quest', '/quest': 'quest', '/gates': 'gates', '/meals': 'meals', '/vitals': 'hunter', '/hunter': 'hunter', '/guild': 'guild',
  '/shop': 'shop', '/settings': 'settings', '/credits': 'credits', '/privacy': 'privacy', '/dev/components': 'dev', '/dev/character': 'dev', '/dev/penalty': 'dev', '/dev/form': 'dev',
};

export function parsePath(path: string): Route {
  const join = path.match(/^\/join\/([A-Za-z0-9]{6})\/?$/);
  if (join) return { screen: 'guild', joinCode: join[1].toUpperCase() };
  return { screen: MAP[path.replace(/\/$/, '') || '/'] ?? 'quest' };
}

export const pathFor = (s: Screen) => (s === 'quest' ? '/' : s === 'dev' ? '/dev/components' : `/${s}`);

const listeners = new Set<() => void>();
export function navigate(to: Screen | string) {
  const path = to.startsWith('/') ? to : pathFor(to as Screen);
  if (window.location.pathname !== path) window.history.pushState({}, '', path);
  listeners.forEach((l) => l());
  window.scrollTo?.(0, 0);
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parsePath(window.location.pathname));
  useEffect(() => {
    const update = () => setRoute(parsePath(window.location.pathname));
    listeners.add(update);
    window.addEventListener('popstate', update);
    return () => {
      listeners.delete(update);
      window.removeEventListener('popstate', update);
    };
  }, []);
  return route;
}
