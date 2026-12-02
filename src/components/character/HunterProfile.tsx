import { useState } from 'react';
import { RANKS } from '@/data';
import { useHunter } from '@/store/useHunter';
import { currentForm } from '@/store/selectors';
import { bmi, buildFor, estBodyFat, rankStages } from '@/engine/physique';
import { rankDisplay } from '@/engine/ranks';
import { SystemWindow } from '@/components/SystemWindow';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { HunterFigure, RANK_HUE } from './HunterFigure';
import { HunterAvatar } from './HunterAvatar';
import { ProfileEdit } from './ProfileEdit';
import { GlowUp } from './GlowUp';

const sign = (x: number, unit: string) => `${x > 0 ? '+' : x < 0 ? '−' : '±'}${Math.abs(Math.round(x * 10) / 10)} ${unit}`;

/** Hunter profile: picture, @username, full figure at the current rank, current stats and Day 1 → now. */
export function HunterProfile() {
  const s = useHunter();
  const [edit, setEdit] = useState(false);
  const [replay, setReplay] = useState(false);
  const p = s.profile, g = s.game, rank = g.rank;
  const form = currentForm(s.snapshot());
  const b = bmi(form.kg, p.heightCm), b0 = bmi(p.startWeightKg, p.heightCm);
  const bf = form.scanBodyFat ?? estBodyFat(b, p.age, p.sex);
  const day = Math.max(1, Math.floor((s.now - Date.parse(p.createdAt)) / 864e5) + 1);
  const at = RANKS.indexOf(rank);
  const stages = rankStages(p);
  const earned = (r: string) => g.rankHistory.find((h) => h.rank === r)?.date;

  return (
    <>
      <SystemWindow header="HUNTER PROFILE" subtitle={`Day ${day} of the journey`}>
        <div className="hp-top">
          <HunterAvatar photo={p.avatarPhoto} sex={p.sex} build={form.build} rank={rank} size={64} label={`${p.hunterName} profile picture`} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="disp hp-name">{p.hunterName}</div>
            {p.username && <div className="mono c-cyan" style={{ fontSize: 12 }}>@{p.username}</div>}
            <div className="mono c-muted" style={{ fontSize: 11 }}>{rankDisplay(rank).toUpperCase()} · LV {g.level}</div>
          </div>
          <Button small onClick={() => setEdit(true)}>Edit</Button>
        </div>

        <div className="gu-stage" style={{ ['--hue' as string]: RANK_HUE[rank], marginTop: 12 }}>
          <HunterFigure sex={p.sex} build={form.build} rank={rank} flame={1} eyes={at >= 2 ? 1 : 0.4} aura height={300} label={`Your hunter at ${rank}-Rank`} />
          <div className="gu-rank disp">{rank}</div>
          <div className="lbl hp-cap">CURRENT FORM</div>
        </div>
        <div className="grid3 hp-stats">
          <div className="tile"><div className="t-l">Weight</div><div className="t-v num">{form.kg}<small> kg</small></div><div className="t-s">7-day avg</div></div>
          <div className="tile"><div className="t-l">BMI</div><div className="t-v num">{b}</div></div>
          <div className="tile"><div className="t-l">Body fat</div><div className="t-v num">{form.scanBodyFat ? '' : '~'}{bf}<small>%</small></div><div className="t-s">{form.scanBodyFat ? 'scan' : 'estimate'}</div></div>
          <div className="tile"><div className="t-l">Waist</div><div className="t-v num">{form.waistCm}<small> cm</small></div></div>
        </div>
      </SystemWindow>

      <SystemWindow tab="SINCE DAY 1" tabTone="v">
        <div className="hp-vs">
          <div className="center"><HunterFigure sex={p.sex} build={buildFor(p.startWeightKg, p.heightCm, 'E')} rank="E" height={170} label="You on day 1" /><div className="lbl">DAY 1</div></div>
          <div className="hp-delta mono">
            <div className={form.kg <= p.startWeightKg ? 'c-ok' : 'c-red'}>{sign(form.kg - p.startWeightKg, 'kg')}</div>
            <div className={form.waistCm <= p.startWaistCm ? 'c-ok' : 'c-red'}>{sign(form.waistCm - p.startWaistCm, 'cm')}</div>
            <div className="c-muted">BMI {b0} → {b}</div>
            <div className="c-muted">E → {rank}</div>
          </div>
          <div className="center"><HunterFigure sex={p.sex} build={form.build} rank={rank} flame={1} height={170} label="You now" /><div className="lbl">NOW · DAY {day}</div></div>
        </div>
        <div className="lbl" style={{ marginTop: 12 }}>RANK ROAD</div>
        <div className="hp-road">
          {stages.map((st) => {
            const got = RANKS.indexOf(st.rank) <= at;
            return (
              <div key={st.rank} className={`hp-step ${got ? 'on' : ''}`} aria-label={`${st.rank}-Rank ${got ? `earned ${earned(st.rank) ?? ''}` : `target ${st.kg} kg`}`}>
                <HunterAvatar sex={p.sex} build={st.build} rank={st.rank} size={40} label={`${st.rank}-Rank form`} />
                <div className="mono">{got ? earned(st.rank)?.slice(5) ?? '✓' : `${st.kg}kg`}</div>
              </div>
            );
          })}
        </div>
        <Button full style={{ marginTop: 12 }} onClick={() => setReplay(true)}>Replay my glow-up</Button>
      </SystemWindow>

      <ProfileEdit key={String(edit)} open={edit} onClose={() => setEdit(false)} />
      <Sheet open={replay} onClose={() => setReplay(false)} title="GLOW-UP">
        {replay && <GlowUp input={p} height={280} />}
      </Sheet>
    </>
  );
}
