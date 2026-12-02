import { useState } from 'react';
import { useHunter } from '@/store/useHunter';
import { mainBossView, scaledMainBosses } from '@/engine/bosses';
import { avgs } from '@/store/selectors';
import { SystemWindow } from './SystemWindow';
import { HpBar } from './ProgressBar';
import { Button } from './Button';

export function BossCard() {
  const s = useHunter();
  const [w, setW] = useState('');
  const { avg7 } = avgs(s.snapshot());
  const bosses = scaledMainBosses(s.profile.startWeightKg, s.profile.goalWeightKg);
  const v = s.profile.goalType === 'lose' ? mainBossView(bosses, s.game.bossIndex, avg7) : null;
  const log = async () => {
    const kg = parseFloat(w);
    if (!(kg > 25 && kg < 300)) return;
    await s.logBody({ weightKg: kg });
    setW('');
  };
  return (
    <SystemWindow tab="BOSS" tabTone="r">
      {v ? (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
            <h2>{v.boss.name}</h2>
            <span className="mono c-gold" style={{ fontSize: 12 }}>+{v.boss.xp} XP · ◈ {v.boss.gold}</span>
          </div>
          <p className="sub">{v.boss.lore}</p>
          <HpBar value={v.pct} label={`${v.boss.name} HP`} />
          <div className="h-meta"><span className="num">HP {v.hpLeft.toFixed(1)} / {v.boss.hp.toFixed(1)} kg</span><span className="num">7-day avg {avg7 === null ? '—' : `${avg7.toFixed(1)} kg`}</span></div>
        </>
      ) : (
        <><h2>{s.profile.goalType === 'lose' ? 'All weight bosses defeated' : 'Recomp path'}</h2><p className="sub">Keep logging — the 7-day average guards your rank.</p></>
      )}
      <div className="row" style={{ marginTop: 10 }}>
        <label htmlFor="weight-in" className="sr-only">Today’s weight in kg</label>
        <input id="weight-in" className="inp num" type="number" inputMode="decimal" step="0.1" placeholder="Today's weight (kg)" value={w} onChange={(e) => setW(e.target.value)} />
        <Button variant="primary" onClick={() => void log()} disabled={!w}>Log</Button>
      </div>
    </SystemWindow>
  );
}
