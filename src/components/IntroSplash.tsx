import { useEffect, useRef, useState } from 'react';
import { HPLogo } from './HPLogo';

const WORD = 'HUNTER PROTOCOL';
const KEEP = new Set([0, 7]); // the H of HUNTER and the P of PROTOCOL

interface Props {
  /** 'full' = first launch (wordmark → HP → flame → zoom). 'short' = returning launch (logo only). */
  mode: 'full' | 'short';
  onDone: () => void;
}

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Launch sequence: "HUNTER PROTOCOL" glows in, collapses to "HP", becomes the monogram,
 * the heart flame ignites and the camera dives into it. Tap anywhere to skip.
 */
export function IntroSplash({ mode, onDone }: Props) {
  const [phase, setPhase] = useState(0);
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };

  useEffect(() => {
    // Phase times (ms): 1 collapse, 2 monogram, 3 ignite, 4 dive, then finish.
    const plan = reduced() ? [0, 0, 300, 300, 900] : mode === 'short' ? [0, 0, 150, 700, 1300] : [1300, 2100, 2800, 3600, 4700];
    if (mode === 'short' || reduced()) setPhase(2);
    const timers = plan.map((t, i) => window.setTimeout(() => (i === 4 ? finish() : setPhase((p) => Math.max(p, i + 1))), t));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  return (
    <div className={`intro p${phase}`} role="presentation" onClick={finish}>
      <h1 className="intro-word" aria-label="Hunter Protocol">
        {[...WORD].map((ch, i) => (
          <span key={i} className={KEEP.has(i) ? 'k' : ch === ' ' ? 'sp' : 'x'} style={{ ['--i' as string]: i * 45 }} aria-hidden="true">{ch === ' ' ? '\u00a0' : ch}</span>
        ))}
      </h1>
      <div className="intro-logo"><HPLogo size={200} label="Hunter Protocol" /></div>
      <div className="intro-flash" />
      <button type="button" className="intro-skip" onClick={finish}>Skip</button>
    </div>
  );
}
