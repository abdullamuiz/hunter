import { useState } from 'react';
import { useHunter } from '@/store/useHunter';
import { questItems } from '@/engine/dailyQuest';
import { cardioIdeas, planSwap, walkEnergyLeft, CARDIO_MET, type SwapKey } from '@/engine/indoorSwap';
import { bmi } from '@/engine/physique';
import { questFlags } from '@/store/selectors';
import { Sheet } from './Sheet';
import { Button } from './Button';

const KEYS: SwapKey[] = ['push', 'legs', 'core'];

/** Swap today's walk for indoor work with the same energy: cardio minutes, or extra reps + shorter cardio. */
export function IndoorSwapSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useHunter();
  const p = s.today.dailyQuest;
  const [mode, setMode] = useState<'cardio' | 'reps'>(p.walkSwap?.mode ?? 'cardio');
  const [picks, setPicks] = useState<SwapKey[]>(() => (Object.keys(p.walkSwap?.extra ?? {}) as SwapKey[]));
  const items = questItems(s.game.rank, questFlags(s.snapshot()));
  const walk = items.find((i) => i.key === 'walk')!;
  const walked = p.walkSwap ? p.walkSwap.walkedKm : p.walk;
  const cardioOnly = planSwap(items, walked, []);
  const plan = planSwap(items, walked, mode === 'reps' ? picks : []);
  const kg = s.body.filter((r) => r.weightKg).at(-1)?.weightKg ?? s.profile.startWeightKg;
  const ideas = cardioIdeas({ bmi: bmi(kg, s.profile.heightCm), knee: !!s.profile.healthFlags.knee, gout: !!s.profile.healthFlags.gout });
  const toggle = (k: SwapKey) => setPicks((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]));
  const left = Math.max(0, walk.target - walked);
  const ready = mode === 'cardio' || picks.length > 0;
  return (
    <Sheet open={open} onClose={onClose} title="INDOOR TODAY">
      <p className="sub">Staying in? Skip the {left.toFixed(1)} km {walk.label.toLowerCase()} and do indoor work with the same energy (~{Math.round(walkEnergyLeft(items, walked))} MET-minutes). It still counts as a full Daily Quest.</p>
      <div className="swap-opts" role="radiogroup" aria-label="Indoor swap">
        <button type="button" role="radio" aria-checked={mode === 'cardio'} className={`hp-card${mode === 'cardio' ? ' on' : ''}`} onClick={() => setMode('cardio')}>
          <span className="hp-name">Indoor cardio</span>
          <span className="swap-big num">{cardioOnly.minutes} min</span>
          <p>Brisk, steady movement at home. Split it up through the day if you like.</p>
        </button>
        <button type="button" role="radio" aria-checked={mode === 'reps'} className={`hp-card${mode === 'reps' ? ' on' : ''}`} onClick={() => setMode('reps')}>
          <span className="hp-name">More reps</span>
          <span className="swap-big num">+50%</span>
          <p>Extra reps on the moves you pick, and a shorter cardio block.</p>
        </button>
      </div>
      {mode === 'reps' && (
        <>
          <div className="lbl" style={{ marginTop: 12, marginBottom: 8 }}>Add reps to</div>
          <div className="pick-chips" role="group" aria-label="Moves that get extra reps">
            {KEYS.map((k) => {
              const it = items.find((i) => i.key === k)!;
              return <button key={k} type="button" className="pick-chip" aria-pressed={picks.includes(k)} onClick={() => toggle(k)}>{it.label}</button>;
            })}
          </div>
        </>
      )}
      <div className="win" style={{ padding: '10px 12px', marginTop: 12 }} role="status">
        <div className="lbl" style={{ marginBottom: 6 }}>Today instead of the walk</div>
        {KEYS.filter((k) => plan.extra[k]).map((k) => {
          const it = items.find((i) => i.key === k)!;
          return <p key={k} className="it-d"><b className="num">+{plan.extra[k]}{it.unit === 'sec' ? ' s' : ''}</b> {it.label.toLowerCase()} (now {it.target + plan.extra[k]!}{it.unit === 'sec' ? ' s' : ''})</p>;
        })}
        <p className="it-d"><b className="num">{plan.minutes} min</b> indoor cardio</p>
        {mode === 'reps' && picks.length > 0 && <p className="it-d" style={{ marginTop: 4 }}>Reps burn less energy than walking (~{CARDIO_MET} MET cardio vs short sets), so they cut the cardio by {cardioOnly.minutes - plan.minutes} min, not all of it.</p>}
      </div>
      <div className="lbl" style={{ marginTop: 12, marginBottom: 6 }}>Cardio ideas safe for you</div>
      <ul className="swap-ideas">{ideas.map((c) => <li key={c.id}><b>{c.name}</b>: {c.how}</li>)}</ul>
      <Button variant="primary" full style={{ marginTop: 12 }} disabled={!ready} onClick={() => { void s.swapWalk(mode === 'reps' ? picks : []); onClose(); }}>
        {p.walkSwap ? 'Update the swap' : 'Swap the walk'}
      </Button>
      {p.walkSwap && <Button variant="ghost" full small style={{ marginTop: 6 }} onClick={() => { void s.swapWalk(null); onClose(); }}>Back to the walk</Button>}
    </Sheet>
  );
}
