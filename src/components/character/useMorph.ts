import { useEffect, useRef, useState } from 'react';
import type { Build } from '@/engine/physique';

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Smoothly morphs a build toward `target` (≈ 700 ms ease-out). Jumps straight there with reduced motion. */
export function useMorph(target: Build, from?: Build): Build {
  const [cur, setCur] = useState<Build>(from ?? target);
  const curRef = useRef(cur);
  curRef.current = cur;
  useEffect(() => {
    if (reduced()) { setCur(target); return; }
    const a = curRef.current;
    if (Math.abs(a.fat - target.fat) < 0.002 && Math.abs(a.muscle - target.muscle) < 0.002) return;
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 700);
      const e = 1 - (1 - p) ** 3;
      setCur({ fat: a.fat + (target.fat - a.fat) * e, muscle: a.muscle + (target.muscle - a.muscle) * e });
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target.fat, target.muscle]); // eslint-disable-line react-hooks/exhaustive-deps
  return cur;
}
