import { useEffect, useRef } from 'react';
import { useHunter } from '@/store/useHunter';
import { findStep, findTree } from '@/data';
import { rankDef, rankDisplay } from '@/engine/ranks';
import type { Overlay } from '@/store/types';
import { Tab } from './SystemWindow';
import { Button } from './Button';

function Body({ o }: { o: Overlay }) {
  const skills = useHunter((s) => s.skills);
  switch (o.kind) {
    case 'levelUp':
      return (<><Tab tone="v">SYSTEM</Tab><div className="big">LEVEL UP</div><p className="sub center">You reached level {o.level}. +2 stat points to allocate on the Hunter tab.</p></>);
    case 'questComplete':
      return (
        <>
          <Tab tone="g">{o.hidden ? 'HIDDEN QUEST' : 'QUEST COMPLETE'}</Tab>
          <div className="big" style={{ color: 'var(--gold)' }}>{o.hidden ? 'RARE LOOT' : 'CLEARED'}</div>
          <div className="sys" style={{ marginTop: 10 }}>{o.lines.map((l, i) => <p key={i}><span>[REWARD]</span>{l}</p>)}</div>
          {o.loot.length > 0 && <div className="sys" style={{ marginTop: 6 }}>{o.loot.map((l, i) => <p key={i}><span>[LOOT]</span>{l}</p>)}</div>}
        </>
      );
    case 'bossDefeated':
      return (<><Tab tone="r">BOSS</Tab><div className="big" style={{ color: 'var(--gold)' }}>BOSS DEFEATED</div><p className="sub center">{o.name} falls. +{o.xp} XP · +{o.gold} gold. Spend it on a real reward in the Shop.</p></>);
    case 'reassessment':
      return (<><Tab tone="g">RE-ASSESSMENT</Tab><div className="big">RANK {rankDisplay(o.rank).toUpperCase()}</div><p className="sub center">{rankDef(o.rank).title}. Earned with real results — it can never be taken away.{o.rank === 'M' ? ' The System is no longer needed.' : ''}</p></>);
    case 'arise':
      return (<><Tab tone="v">SHADOW ARMY</Tab><div className="big" style={{ color: 'var(--violet)' }}>ARISE</div><p className="sub center">{o.habit} — 30 days kept. It now runs on autopilot.</p></>);
    case 'penaltyCleared':
      return (<><Tab tone="r">PENALTY ZONE</Tab><div className="big">SURVIVED</div><p className="sub center">+3 stat points · +40 XP. The Daily Quest claim is unlocked.</p><div className="sys">{o.loot.map((l, i) => <p key={i}><span>[LOOT]</span>{l}</p>)}</div></>);
    case 'gateCleared':
      return (<><Tab tone={o.red ? 'r' : 'cyan'}>{o.red ? 'RED GATE' : 'GATE'}</Tab><div className="big">GATE CLEARED</div><p className="sub center">{o.name} · +{o.xp} XP · +{o.gold} gold</p></>);
    case 'evolve': {
      const sp = skills.find((k) => k.treeId === o.treeId);
      const tree = findTree(o.treeId);
      const cur = findStep(sp?.currentStepId ?? o.from);
      return (<><Tab tone="v">SKILL TREE · {tree?.name.toUpperCase()}</Tab><div className="big">EVOLVE?</div><p className="sub center">You hit the unlock target for {cur?.name} in two sessions. Ready for the next step?</p></>);
    }
    case 'message':
      return (<><Tab>SYSTEM</Tab><div className="big" style={{ fontSize: 20 }}>{o.title}</div><p className="sub center">{o.body}</p></>);
  }
}

export function OverlayHost() {
  const overlay = useHunter((s) => s.overlays[0]);
  const dismiss = useHunter((s) => s.dismissOverlay);
  const evolveTree = useHunter((s) => s.evolveTree);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (overlay) btn.current?.focus(); }, [overlay]);
  if (!overlay) return null;
  return (
    <div className="ov" role="dialog" aria-modal="true" aria-label={overlay.kind}>
      <div className="win center">
        <Body o={overlay} />
        {overlay.kind === 'evolve' ? (
          <div className="row" style={{ marginTop: 16 }}>
            <Button style={{ flex: 1 }} onClick={dismiss}>Not yet</Button>
            <Button ref={btn} variant="primary" style={{ flex: 1 }} onClick={async () => { await evolveTree(overlay.treeId); dismiss(); }}>Evolve</Button>
          </div>
        ) : (
          <Button ref={btn} variant="primary" full style={{ marginTop: 16 }} onClick={dismiss}>Continue</Button>
        )}
      </div>
    </div>
  );
}
