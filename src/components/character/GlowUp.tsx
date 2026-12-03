import { useEffect, useMemo, useState } from 'react';
import { bmi, bmiBand, estBodyFat, healthyTarget, lerpBuild, rankStages, type Build, type Sex } from '@/engine/physique';
import { HunterFigure, RANK_HUE } from './HunterFigure';

export interface GlowUpInput { sex: Sex; age: number; heightCm: number; startWeightKg: number; goalWeightKg: number }

// Timeline (ms): scan → lock on today's body → ignite → five rank shifts → target.
const SCAN = 1800, LOCK = 3300, IGNITE = 4600, STEP = 820, END = IGNITE + STEP * 5 + 200;
const BAND = { under: 'Underweight', healthy: 'Healthy', over: 'Overweight', obese: 'Obese range' } as const;
const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const ease = (x: number) => 1 - (1 - x) ** 3;

/** Onboarding reveal: the System finds the hunter's body, lights the flame and shows the road to S-Rank. */
export function GlowUp({ input, onDone, height = 300 }: { input: GlowUpInput; onDone?: () => void; height?: number }) {
  const stages = useMemo(() => rankStages(input), [input]);
  const target = healthyTarget(input.heightCm, input.sex);
  const [t, setT] = useState(() => (reduced() ? END : 0));
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (reduced()) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const e = now - t0;
      setT(Math.min(e, END));
      if (e < END) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run]);

  let build: Build = stages[0].build, rank = stages[0].rank, flame = 0, eyes = 0, msg = '[SYSTEM] Scanning body…';
  let stage = stages[0];
  if (t < SCAN) {
    const k = Math.floor(t / 130);
    build = { fat: 0.5 + 0.5 * Math.sin(k * 2.3), muscle: 0.5 + 0.45 * Math.sin(k * 1.7 + 1) };
  } else if (t < LOCK) {
    msg = '[SYSTEM] Body found. This is you today.';
  } else if (t < IGNITE) {
    const p = ease((t - LOCK) / (IGNITE - LOCK));
    flame = p; eyes = p; msg = '[SYSTEM] The flame is lit.';
  } else {
    flame = 1; eyes = 1;
    const i = Math.min(4, Math.floor((t - IGNITE) / STEP));
    const p = Math.min(1, ((t - IGNITE) % STEP) / (STEP * 0.6));
    const done = t >= END;
    const from = stages[i], to = stages[i + 1];
    build = done ? stages[5].build : lerpBuild(from.build, to.build, ease(p));
    stage = done || p > 0.5 ? to : from;
    rank = stage.rank;
    msg = done ? '[SYSTEM] Target form. Earn it with real results.' : `[SYSTEM] Rank ${stage.rank} · ${stage.kg} kg`;
  }
  const scanning = t < SCAN;
  const final = t >= END;
  const shown = scanning ? null : stage;
  const b = shown ? bmi(shown.kg, input.heightCm) : 0;

  return (
    <div className="glowup">
      <div className="gu-stage" style={{ ['--hue' as string]: RANK_HUE[rank] }}>
        <HunterFigure sex={input.sex} build={build} rank={rank} flame={flame} eyes={eyes} aura={t >= IGNITE} height={height} dim={scanning} label={final ? 'Your S-Rank target form' : 'Your hunter form'} />
        {scanning && <div className="gu-scan" style={{ top: `${((t % 900) / 900) * 100}%` }} />}
        {!scanning && <div key={rank} className="gu-rank disp">{rank}</div>}
      </div>
      <p className="mono gu-msg" aria-live="polite">{msg}</p>
      {shown && (
        <div className="grid3 gu-stats">
          <div className="tile"><div className="t-l">{final ? 'Target' : rank === 'E' ? 'Today' : 'Weight'}</div><div className="t-v num">{shown.kg}<small> kg</small></div></div>
          <div className="tile"><div className="t-l">BMI</div><div className="t-v num">{b}</div><div className="t-s">{BAND[bmiBand(b)]}</div></div>
          <div className="tile"><div className="t-l">Body fat*</div><div className="t-v num">~{estBodyFat(b, input.age, input.sex)}<small>%</small></div></div>
        </div>
      )}
      {final && (
        <>
          <p className="sub" style={{ marginTop: 10 }}>
            Healthy range for {input.heightCm} cm: <b>{target.minKg}–{target.maxKg} kg</b> (BMI 18.5–24.9). A lean, strong target is about <b>{target.idealKg} kg</b> (BMI {target.idealBmi}).
          </p>
          <p className="note">*Estimated from BMI, age and sex. A body scan is more accurate. Not medical advice.</p>
          <div className="row" style={{ marginTop: 10 }}>
            <button type="button" className="btn" style={{ flex: 1 }} onClick={() => { setT(0); setRun((r) => r + 1); }}>Replay</button>
            {onDone && <button type="button" className="btn p" style={{ flex: 2 }} onClick={onDone}>Continue</button>}
          </div>
        </>
      )}
    </div>
  );
}
