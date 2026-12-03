import { useHunter } from '@/store/useHunter';
import { gateUnlockProgress } from '@/engine/commitment';
import { commitmentInfo } from '@/store/selectors';
import { navigate } from '@/lib/router';
import { SystemWindow, SysLines } from '../SystemWindow';
import { ProgressBar } from '../ProgressBar';
import { Button } from '../Button';
import { Lock } from '../icons';

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Gates stay sealed until 14 days in a row with every committed quest day kept, and 1,500 XP. */
export function GatesSealed() {
  const s = useHunter();
  const g = gateUnlockProgress(s.game);
  const c = commitmentInfo(s.snapshot());
  return (
    <SystemWindow header="GATES SEALED" subtitle="Prove the habit first">
      <div className="center" style={{ margin: '6px 0 12px' }}><Lock size={40} aria-hidden="true" className="c-cyan" /></div>
      <div className="sys"><p><span>[SYSTEM]</span>Keep every committed quest day for 14 days in a row and earn 1,500 XP. Then the Gates open for good.</p></div>
      <div className="fld" style={{ marginTop: 14 }}>
        <span className="fl">Days kept in a row · {g.days} / {g.daysNeeded}</span>
        <ProgressBar value={g.days / g.daysNeeded} label="Days kept in a row" height={9} />
      </div>
      <div className="fld">
        <span className="fl">XP · {g.xp.toLocaleString()} / {g.xpNeeded.toLocaleString()}</span>
        <ProgressBar value={g.xp / g.xpNeeded} label="XP toward the Gates" height={9} />
      </div>
      <SysLines lines={[
        { tag: 'DAYS', text: `Your quest days: ${c.days.map((d) => DAY[d]).join(', ')}. Rest days and escaped days keep the run.` },
        { tag: 'MISS', text: 'A missed quest day restarts the 14 days. XP is never lost.' },
      ]} />
      <Button variant="primary" full style={{ marginTop: 12 }} onClick={() => navigate('quest')}>Go to today’s quest</Button>
    </SystemWindow>
  );
}
