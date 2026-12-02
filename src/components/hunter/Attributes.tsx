import { useHunter } from '@/store/useHunter';
import { ATTRS, attrDef, attrValue, focusEffect } from '@/engine/attributes';
import { SystemWindow } from '../SystemWindow';
import { ProgressBar } from '../ProgressBar';

export function Attributes() {
  const s = useHunter();
  const g = s.game;
  const vals = ATTRS.map((id) => attrValue(id, g.counters, g.focus));
  const max = Math.max(40, ...vals);
  return (
    <SystemWindow tab="ATTRIBUTES">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <p className="sub">Base = real progress. Points = training focus (next program week).</p>
        <span className="chip g num" aria-label={`${g.statPoints} stat points available`}>{g.statPoints} pts</span>
      </div>
      <div style={{ marginTop: 6 }}>
        {ATTRS.map((id, i) => {
          const d = attrDef(id);
          return (
            <div key={id}>
              <div className="attr">
                <span className="a-n" style={{ color: d.color }}>{id}</span>
                <ProgressBar value={vals[i] / max} label={`${d.name} ${vals[i]}`} color={d.color} />
                <span className="a-v num">{vals[i]}</span>
                <button type="button" className="plus" aria-label={`Add a point to ${d.name}`} disabled={g.statPoints <= 0} onClick={() => void s.allocatePoint(id)}>+</button>
              </div>
              <p className="it-d" style={{ margin: '-4px 0 4px 106px' }}>{d.name}: {focusEffect(id, g.focus[id])}{g.focus[id] ? ` (${g.focus[id]} pts)` : ''}</p>
            </div>
          );
        })}
      </div>
    </SystemWindow>
  );
}
