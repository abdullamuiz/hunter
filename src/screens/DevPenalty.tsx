// Dev-only renders (/dev/penalty?part=…): proposed notifications, Penalty Marks, seal broken, reward meal.
import { useEffect } from 'react';
import { SystemWindow, SysLines, Goal } from '@/components/SystemWindow';
import { Button } from '@/components/Button';
import { ProgressBar } from '@/components/ProgressBar';
import { HPLogo } from '@/components/HPLogo';

const NOTES = [
  ['08:00', 'Daily Quest is live', 'E-Rank: 30 push-ups · 3 min plank · 40 sit-to-stands · 3 km walk. Reset 00:00.'],
  ['20:00', 'Daily Quest · 4 hours left', '2 of 4 done. Walk 3 km and 40 sit-to-stands to clear it.'],
  ['22:00', 'Warning: 1 hour before phone-off', 'Penalty Zone opens at midnight if the quest is not claimed. Quick finish ≈ 14 min.'],
  ['22:45', 'Final warning', 'Claim now or the System opens the Penalty Zone at dawn.'],
  ['08:00', '⚠ PENALTY ZONE', 'Yesterday’s quest was not cleared. Survive 15 min of walking to return. Rewards are sealed until then.'],
  ['20:00', 'Penalty Zone still open', 'Walk 15 min before midnight or it becomes a Penalty Mark (XP halved).'],
];

function Notifications() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 14, borderRadius: 24, background: 'linear-gradient(160deg,#1b2a4a,#0b1020)' }}>
      <div className="center" style={{ color: '#fff', fontFamily: 'system-ui', fontSize: 44, fontWeight: 300 }}>20:00</div>
      {NOTES.map(([t, title, body], i) => (
        <div key={i} className="ntf" style={i >= 4 ? { background: 'rgba(80,16,22,.85)' } : undefined}>
          <HPLogo size={36} />
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><b>{title}</b><small>{t}</small></div>
            <p>{body}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function Marks() {
  return (
    <>
      <SystemWindow red header="PENALTY MARKS" subtitle="The Penalty Zone was not survived" footer="Marks never take ranks, levels or items you own.">
        <div className="marks" aria-label="1 of 3 penalty marks">
          <div className="mark on">I</div><div className="mark">II</div><div className="mark">III</div>
        </div>
        <SysLines lines={[{ tag: 'DEBUFF', text: 'WEAKENED · XP ×0.5 while a mark is pending' }, { tag: 'SEALED', text: '140 gold · 1 loot box (released when cleared)' }, { tag: 'EXPIRES', text: 'Sealed rewards crumble in 6 days' }]} />
        <Goal>CLEAR A MARK (any one)</Goal>
        <div className="qrow-lite">
          <div><b>Survive the Penalty Quest</b><div className="it-d">15 min brisk walk · or 10 min seated mobility</div></div>
          <Button variant="red" small>Start</Button>
        </div>
        <div className="qrow-lite">
          <div style={{ flex: 1 }}><b>Redemption streak</b><div className="it-d">Claim 3 Daily Quests in a row · 1 / 3</div><ProgressBar value={1 / 3} label="Redemption" /></div>
        </div>
        <div className="qrow-lite">
          <div style={{ flex: 1 }}><b>Extra effort</b><div className="it-d">Bonus set: +50% reps on today’s quest, or one extra gate · 0 / 1 today</div></div>
        </div>
        <p className="mono c-red" style={{ fontSize: 12, marginTop: 10 }}>[WARNING] Three marks: the shop closes until one is cleared.</p>
      </SystemWindow>
    </>
  );
}

function SealBroken() {
  return (
    <SystemWindow header="SEAL BROKEN" subtitle="Penalty cleared · you have returned">
      <div className="disp c-cyan center glow" style={{ fontSize: 30, margin: '6px 0' }}>WELCOME BACK</div>
      <SysLines lines={[{ tag: 'RELEASED', text: '+140 gold · +1 loot box' }, { tag: 'BUFF', text: 'WEAKENED removed · XP ×1.0' }, { tag: 'SYSTEM', text: 'Falling is allowed. Staying down is not.' }]} />
      <Button variant="primary" full style={{ marginTop: 12 }}>Continue</Button>
    </SystemWindow>
  );
}

function RewardMeal() {
  return (
    <SystemWindow header="REWARD MEAL UNLOCKED" subtitle="5 on-plan days this week">
      <div className="disp center" style={{ fontSize: 26, color: 'var(--gold)', textShadow: '0 0 12px rgba(247,201,72,.6)', margin: '6px 0' }}>FEAST TOKEN ×1</div>
      <SysLines lines={[{ tag: 'RULE', text: 'Plan it ahead, eat it slowly, enjoy it fully. No guilt.' }, { tag: 'XP', text: '+40 XP when the planned reward meal is eaten' }, { tag: 'TIP', text: 'Start with protein and a big salad, then the rest.' }]} />
      <Goal>PICK YOUR REWARD</Goal>
      <div className="buffs" style={{ justifyContent: 'center' }}>
        {['Chicken biryani', 'Mas riha + roshi', 'Kottu roshi', 'Pizza night', 'Family feast'].map((n) => <span key={n} className="buff" style={{ borderColor: 'var(--violet)', color: '#d8ccff', padding: '10px 12px' }}>{n}</span>)}
      </div>
      <p className="note">The weekly treat meal is always allowed. A Reward Meal is the bonus version for a strong week.</p>
    </SystemWindow>
  );
}

const PARTS = { notifications: Notifications, marks: Marks, seal: SealBroken, reward: RewardMeal };

export default function DevPenalty() {
  const q = new URLSearchParams(location.search);
  const Part = PARTS[(q.get('part') ?? 'marks') as keyof typeof PARTS] ?? Marks;
  useEffect(() => {
    const z = q.get('zone');
    if (z) document.documentElement.dataset.zone = z;
  });
  return <main className="app-main"><div className="wrap"><Part /></div></main>;
}
