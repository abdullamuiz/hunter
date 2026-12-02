import { findTree } from '@/data';
import { treeSteps } from '@/engine/program';
import { useHunter } from '@/store/useHunter';
import { Sheet } from '../Sheet';

export function SkillTreeSheet({ treeId, open, onClose }: { treeId: string; open: boolean; onClose: () => void }) {
  const eq = useHunter((s) => s.profile.equipment);
  const sp = useHunter((s) => s.skills.find((k) => k.treeId === treeId));
  const tree = findTree(treeId);
  if (!tree || !sp) return null;
  const steps = treeSteps(treeId, eq);
  const cur = steps.findIndex((x) => x.id === sp.currentStepId);
  return (
    <Sheet open={open} onClose={onClose} title={`SKILL TREE · ${tree.name.toUpperCase()}`}>
      {sp.track && <p className="sub">Track: {sp.track === 'bar' ? 'bar' : 'no bar (chair + table)'}</p>}
      <div className="ranks" style={{ marginTop: 8 }}>
        {steps.map((st, i) => {
          const state = i < cur ? 'done' : i === cur ? 'cur' : '';
          const u = st.unlock;
          return (
            <div key={st.id} className={`rk-row ${state}`}>
              <div className="rk-b">{i + 1}</div>
              <div className="rk-t">
                <div className="rk-n">{st.name}</div>
                <div className="rk-d">{st.prescription}{u ? ` · evolve at ${u.sets ?? 1}×${u.reps ?? `${u.seconds}s`}` : ''}</div>
                {i === cur && <div className="rk-d c-gold">Unlock hits: {sp.unlockHits}/2 sessions</div>}
              </div>
              <span className="mono" style={{ fontSize: 10.5 }}>{i < cur ? 'MASTERED' : i === cur ? 'CURRENT' : 'LOCKED'}</span>
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}
