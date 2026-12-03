import { useState } from 'react';
import { Crown, Mask, Moon, Shield, Swords, Waves, Bolt, Lock } from '@/components/icons';
import { useHunter } from '@/store/useHunter';
import { skillWebNodes, type WebNode } from '@/engine/skillWeb';
import { risenCount } from '@/engine/shadows';
import { treeSteps } from '@/engine/program';
import { isRunningUnlocked } from '@/store/selectors';
import { SystemWindow } from '../SystemWindow';
import { Sheet } from '../Sheet';

const POS: Record<string, [number, number]> = { top: [160, 46], 'top-right': [268, 108], 'bottom-right': [268, 212], bottom: [160, 262], 'bottom-left': [52, 212], 'top-left': [52, 108], centre: [160, 160] };
const ICON: Record<string, [typeof Crown, string]> = {
  shadow_extraction: [Mask, 'var(--violet)'], persistence: [Shield, 'var(--gold)'], dash: [Waves, 'var(--teal)'], quicksilver: [Bolt, 'var(--cyan)'],
  stealth: [Moon, 'var(--violet)'], iron_body: [Swords, 'var(--fg-p)'], rulers_authority: [Crown, 'var(--gold)'],
};

export function SkillWeb() {
  const s = useHunter();
  const [sel, setSel] = useState<WebNode | null>(null);
  const cardio = s.skills.find((k) => k.treeId === 'cardio');
  const nodes = skillWebNodes({
    risen: risenCount(s.habits), streak: s.game.streak, km: s.game.counters.km, rank: s.game.rank, runningUnlocked: isRunningUnlocked(s.snapshot()),
    cardioStepIndex: cardio ? treeSteps('cardio', s.profile.equipment).findIndex((x) => x.id === cardio.currentStepId) : 0,
    runUnlocks: 0, counters: s.game.counters, displaySkills: s.game.skillsAchieved.length,
  });
  const c = POS.centre;
  const outer = nodes.filter((n) => n.pos !== 'centre');
  return (
    <SystemWindow tab="SKILL WEB" tabTone="v">
      <svg className="web" viewBox="0 0 320 328" role="group" aria-label="Skill web">
        {outer.map((a, i) => {
          const b = outer[(i + 1) % outer.length];
          const [ax, ay] = POS[a.pos], [bx, by] = POS[b.pos];
          return (<g key={a.id}><line x1={ax} y1={ay} x2={bx} y2={by} stroke="var(--border-glow)" strokeWidth="2" strokeLinecap="round" /><line x1={ax} y1={ay} x2={c[0]} y2={c[1]} stroke="var(--border)" strokeWidth="1.5" /></g>);
        })}
        {nodes.map((n) => {
          const [x, y] = POS[n.pos];
          const [Icon, color] = ICON[n.id];
          const act = n.level > 0;
          return (
            <g key={n.id} role="button" tabIndex={0} aria-label={`${n.name}, level ${n.level} of 5${n.locked ? ', locked' : ''}`} opacity={n.locked ? 0.45 : 1}
              onClick={() => setSel(n)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSel(n)}>
              <circle cx={x} cy={y} r="24" fill="var(--card)" stroke={act ? color : 'var(--border-glow)'} strokeWidth={act ? 3 : 1.5} style={act ? { filter: `drop-shadow(0 0 8px ${color})` } : undefined} />
              {n.locked ? <Lock x={x - 9} y={y - 9} width={18} height={18} color="var(--muted)" /> : <Icon x={x - 9} y={y - 9} width={18} height={18} color={act ? color : 'var(--muted)'} />}
              <text x={x} y={y + 40}>{n.name.toUpperCase()}</text>
              <text className="lvl" x={x} y={y + 52}>LVL {n.level}/5</text>
            </g>
          );
        })}
      </svg>
      {sel && (
        <Sheet open onClose={() => setSel(null)} title={sel.name.toUpperCase()}>
          <p className="sub">{sel.meaning}</p>
          <p className="mono" style={{ marginTop: 10 }}>LVL {sel.level}/5{sel.locked ? ' · LOCKED' : ''}</p>
          <p className="sub" style={{ marginTop: 6 }}>Next: {sel.next}</p>
        </Sheet>
      )}
    </SystemWindow>
  );
}
