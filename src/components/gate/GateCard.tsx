import type { GateDef } from '@/data';
import type { GateStatus } from '@/engine/gates';
import { Button } from '../Button';

const TYPE: Record<string, { cls: string; label: string; tone: string }> = {
  normal: { cls: '', label: 'NORMAL GATE', tone: 'cyan' }, red: { cls: 'redg', label: 'RED GATE', tone: 'red' },
  instance: { cls: 'inst', label: 'INSTANCE DUNGEON', tone: 'vio' }, double: { cls: 'spec', label: 'DOUBLE DUNGEON', tone: 'gold' },
  jobChange: { cls: 'spec', label: 'JOB CHANGE QUEST', tone: 'gold' }, safeZone: { cls: 'spec', label: 'SAFE ZONE · DELOAD', tone: 'gold' },
};

const STATUS_LABEL: Partial<Record<GateStatus, string>> = { sealed: 'SEALED', cleared: 'CLEARED ✓', closed: 'CLOSED', weekly_done: 'DONE THIS WEEK', hidden: '???' };

export function GateCard({ gate, status, onEnter, note, orb, resume }: { gate: GateDef; status: GateStatus; onEnter?: () => void; note?: string; orb?: string; resume?: boolean }) {
  const t = TYPE[gate.type];
  const lock = status === 'sealed';
  return (
    <div className={`gate ${t.cls} ${lock ? 'lock' : ''}`} aria-label={`${gate.name}: ${STATUS_LABEL[status] ?? 'open'}`}>
      <div className="orb" aria-hidden="true">{orb ?? gate.rank ?? '◆'}</div>
      <div className="g-t">
        <div className={`g-ty ${t.tone}`} style={{ color: t.tone === 'cyan' ? 'var(--hud-inner)' : t.tone === 'red' ? 'var(--pen-text)' : t.tone === 'vio' ? 'var(--violet-2)' : 'var(--gold)' }}>{t.label}{gate.place ? ` · ${gate.place.toUpperCase()}` : ''}</div>
        <div className="g-n">{gate.name}</div>
        <div className="g-d">{gate.desc}</div>
        {gate.lore && <div className="g-lore">{gate.lore}</div>}
        <div className="g-r">+{gate.xp} XP · ◈ {gate.gold}{note ? ` · ${note}` : ''}</div>
      </div>
      {status === 'open' && onEnter ? (
        <Button variant={gate.type === 'red' ? 'red' : 'primary'} small onClick={onEnter} aria-label={`Enter ${gate.name}`}>{resume ? 'Resume' : 'Enter'}</Button>
      ) : (
        <span className="mono c-dim" style={{ fontSize: 10.5, letterSpacing: 1 }}>{STATUS_LABEL[status] ?? ''}</span>
      )}
    </div>
  );
}
