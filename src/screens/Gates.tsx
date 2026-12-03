import { useState } from 'react';
import { useHunter } from '@/store/useHunter';
import { SystemWindow, SysLines } from '@/components/SystemWindow';
import { GateCard } from '@/components/gate/GateCard';
import { GateSession } from '@/components/gate/GateSession';
import { JobChangeSheet } from '@/components/gate/JobChangeSheet';
import { DoubleDungeonCard } from '@/components/gate/DoubleDungeonCard';
import { gateSections, jobChangeState, missionsFor } from '@/lib/gateView';
import { newRun } from '@/lib/gateRun';
import { findGate } from '@/engine/gates';
import { gatesOpen } from '@/engine/commitment';
import { GatesSealed } from '@/components/gate/GatesSealed';
import { inRecovery, programInfo } from '@/store/selectors';
import { navigate } from '@/lib/router';
import { Button } from '@/components/Button';
import { now } from '@/lib/clock';
import type { GateDef } from '@/data';

export function GatesScreen() {
  const s = useHunter();
  const [trial, setTrial] = useState(false);
  if (s.activeRun && !s.runHidden) return <GateSession />;
  if (inRecovery(s.profile, s.today.date)) {
    return (
      <SystemWindow header="GATES SEALED" subtitle="Recovery comes first">
        <div className="sys"><p><span>[SYSTEM]</span>{s.profile.survey?.lifeStage === 'pregnant'
          ? 'Gates stay sealed during pregnancy. Your Daily Quest is gentle walking and breathing.'
          : 'Gates open when you graduate the 28-day Recovery Program. Your sessions are on the Quest tab, 30 minutes or less each.'}</p></div>
        <Button variant="primary" full style={{ marginTop: 10 }} onClick={() => navigate('quest')}>Go to the Quest tab</Button>
      </SystemWindow>
    );
  }
  if (!gatesOpen(s.game)) return <GatesSealed />;
  const sec = gateSections(s);
  const prog = programInfo(s.snapshot());
  const job = jobChangeState(s);
  const enter = (g: GateDef) => {
    if (s.activeRun?.gateId === g.id) {
      useHunter.setState({ runHidden: false });
      return;
    }
    useHunter.setState({ runHidden: false });
    const m = missionsFor(s, g);
    void s.saveRun(newRun(g.id, now(), m.missions, m.finisher));
    m.notes.forEach((n) => s.toast(n, 'red'));
  };
  const special = sec.special.filter((x) => x.gate.type !== 'double');
  return (
    <>
      <SystemWindow tab="SYSTEM" tabTone="v">
        <SysLines lines={[
          { tag: 'GATES', text: 'Every workout is a gate, ranked by threat from E to S across the atolls.' },
          { tag: 'RULE', text: 'Gates above your rank stay sealed. Normal gates open on training days for 48 h. Red Gates seal on entry.' },
          { tag: 'WEEK', text: `Program week ${Math.max(1, prog.week)} · Phase ${prog.phase}${prog.deload ? ' · DELOAD — the Safe Zone is open' : ''}` },
        ]} />
      </SystemWindow>
      {s.pendingDouble && <DoubleDungeonCard />}
      {sec.instances.length > 0 && (<><div className="lbl">Instance dungeons · key held</div>{sec.instances.map((x) => <GateCard key={x.gate.id} {...x} onEnter={() => enter(x.gate)} />)}</>)}
      <div className="lbl">Gates · E → S</div>
      {sec.normal.map((x) => <GateCard key={x.gate.id} {...x} resume={s.activeRun?.gateId === x.gate.id} onEnter={() => enter(x.gate)} />)}
      <div className="lbl">Red gates · B-Rank+</div>
      {sec.red.map((x) => <GateCard key={x.gate.id} {...x} onEnter={() => enter(x.gate)} />)}
      <div className="lbl">Special</div>
      {special.map((x) => {
        if (x.gate.type === 'jobChange')
          return <GateCard key={x.gate.id} gate={x.gate} orb="⚜" status={job === 'due' ? 'open' : 'closed'} note={job === 'retry' ? `retry from ${s.game.jobChangeRetryAfter}` : `Phase ${s.game.phase}`} onEnter={() => setTrial(true)} />;
        return <GateCard key={x.gate.id} {...x} orb="⛱" onEnter={() => enter(x.gate)} note={sec.deload ? undefined : 'opens in deload weeks'} />;
      })}
      <GateCard gate={findGate('g_double_hidden_lagoon')!} status="hidden" orb="◎" note="C-Rank+, 10% after a cleared gate" />
      <SystemWindow tab="GATE TYPES">
        <div className="legend">
          <div><b className="c-cyan">NORMAL</b>Training days, open 48 h. Leave anytime, progress kept.</div>
          <div><b style={{ color: 'var(--pen-text)' }}>RED GATE</b>No pause or leave. ×2 rewards. Emergency exit always.</div>
          <div><b className="c-vio">INSTANCE</b>Needs a key from loot. 2× gold.</div>
          <div><b className="c-gold">SPECIAL</b>Job Change, Safe Zone, Double Dungeon.</div>
        </div>
      </SystemWindow>
      {trial && <JobChangeSheet open onClose={() => setTrial(false)} />}
    </>
  );
}
