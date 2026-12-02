import { useEffect, useState } from 'react';
import { now } from './clock';

/** Re-render every `ms` with the injectable clock (countdowns, timers). */
export function useNow(ms = 1000): number {
  const [t, setT] = useState(() => now());
  useEffect(() => {
    const id = setInterval(() => setT(now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return t;
}

export function usePrefersReducedMotion(): boolean {
  const q = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const [v, setV] = useState(() => !!q?.matches);
  useEffect(() => {
    if (!q) return;
    const h = () => setV(q.matches);
    q.addEventListener?.('change', h);
    return () => q.removeEventListener?.('change', h);
  }, [q]);
  return v;
}
