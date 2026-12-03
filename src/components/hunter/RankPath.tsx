import { useHunter } from '@/store/useHunter';
import { RANKS, SYSTEM } from '@/data';
import { rankDisplay, requirementStatus } from '@/engine/ranks';
import { inRecovery, journey, rankInputs } from '@/store/selectors';
import { SystemWindow } from '../SystemWindow';

export function RankPath() {
  const s = useHunter();
  const ri = RANKS.indexOf(s.game.rank);
  const inputs = rankInputs(s.snapshot());
  const j = journey(s.profile);
  // Pregnancy and postpartum recovery: weight and waist targets pause; streak and skills still count.
  const recovery = inRecovery(s.profile, s.today.date);
  return (
    <SystemWindow tab="RANK PATH" tabTone="g">
      {recovery && <p className="note" style={{ textAlign: 'left', marginTop: 0 }}>Weight and waist targets are paused during pregnancy and recovery, so rank-ups wait until you graduate. Your streak, XP and level still grow.</p>}
      <div className="ranks">
        {SYSTEM.ranks.map((r, i) => {
          const state = i < ri ? 'done' : i === ri ? 'cur' : '';
          const reqs = requirementStatus(r, inputs, j).filter((q) => !(recovery && q.body));
          return (
            <div key={r.id} className={`rk-row ${state}`}>
              <div className="rk-b">{r.id === 'N' ? 'NL' : r.id}</div>
              <div className="rk-t">
                <div className="rk-n">{r.id === 'N' || r.id === 'M' ? rankDisplay(r.id) : `${r.id}-Rank · ${r.title}`}{r.note ? ` · ${r.note}` : ''}</div>
                {i === ri + 1 ? (
                  reqs.map((q) => (
                    <div key={q.label} className={`req ${q.met ? 'met' : ''}`}><span>{q.met ? '✓' : '○'} {q.label}</span><span className="mono">{q.progress}</span></div>
                  ))
                ) : (
                  <div className="rk-d">{reqs.map((q) => q.label).join(' · ')}</div>
                )}
              </div>
              {i === ri && <span className="mono c-gold" style={{ fontSize: 11 }}>YOU</span>}
            </div>
          );
        })}
      </div>
    </SystemWindow>
  );
}
