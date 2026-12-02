// Dev-only gallery (/dev/components): every design-system component in blue and red System variants.
import { useState } from 'react';
import { SystemWindow, SysLines } from '@/components/SystemWindow';
import { PortalRing } from '@/components/PortalRing';
import { ProgressBar, HpBar } from '@/components/ProgressBar';
import { Button } from '@/components/Button';
import { Segmented } from '@/components/Segmented';
import { Toggle } from '@/components/Toggle';
import { Stepper } from '@/components/Stepper';
import { Sheet } from '@/components/Sheet';
import { QuestRow } from '@/components/QuestRow';
import { Emblem } from '@/components/Emblem';

export default function DevComponents() {
  const [seg, setSeg] = useState('a');
  const [on, setOn] = useState(true);
  const [n, setN] = useState(10);
  const [sheet, setSheet] = useState(false);
  const variants = [false, true];
  return (
    <main className="app-main">
      <div className="wrap">
        <h1 className="lbl">Design system · dev only</h1>
        {variants.map((red) => (
          <div key={String(red)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="lbl">{red ? 'Red System' : 'Blue System'}</div>
            <SystemWindow red={red} header={red ? 'PENALTY QUEST' : 'QUEST INFO'} subtitle="Preparation to Become Powerful" footer="Caution: incomplete daily goals trigger the Penalty Zone.">
              <div className="portal">
                <PortalRing pct={0.62} big="62%" small="RESET 06:12:09" label="Daily progress" />
                <div className="dq-head"><div className="dq-name">Daily Quest</div><div className="dq-meta">E-Rank set</div></div>
              </div>
              <QuestRow label="Incline push-ups" value={18} target={30} unit="reps" steps={[1, 5]} onAdd={() => {}} selected />
              <QuestRow label="Plank / dead bug" value={180} target={180} unit="sec" steps={[10, 30]} onAdd={() => {}} />
              <QuestRow label="Walk" value={1.5} target={3} unit="km" steps={[0.5, 1]} onAdd={() => {}} altNote="Brisk walk (running locked)" />
            </SystemWindow>
            <SystemWindow red={red} tab="SYSTEM" tabTone={red ? 'r' : 'v'}>
              <SysLines lines={[{ tag: 'SYSTEM', text: 'Daily quests generated.' }, { tag: 'WATER', text: 'Drink 2 cups now.', level: 'warn' }, { tag: 'GUARD', text: 'Joint hot? See a doctor.', level: 'stop' }]} />
            </SystemWindow>
            <SystemWindow red={red} tab="CONTROLS">
              <ProgressBar value={0.4} label="XP" />
              <HpBar value={0.7} label="Boss HP" />
              <div className="row" style={{ marginTop: 10 }}>
                <Button>Default</Button><Button variant="primary">Primary</Button><Button variant="gold">Gold</Button><Button variant="red">Red</Button><Button variant="ghost">Ghost</Button><Button disabled>Disabled</Button>
              </div>
              <div style={{ marginTop: 10 }}><Segmented label="Demo" value={seg} onChange={setSeg} options={[{ value: 'a', label: 'Training' }, { value: 'b', label: 'Rest' }]} /></div>
              <Toggle checked={on} onChange={setOn} label="Joint hot / swollen?" detail="Locks legs for 3 days" />
              <Stepper value={n} onChange={setN} label="Reps" />
              <div className="portal"><PortalRing violet pct={0.7} big="14.0h" small="STEALTH II" label="Fast" /><Emblem size={48} /></div>
              <Button full onClick={() => setSheet(true)}>Open sheet</Button>
            </SystemWindow>
          </div>
        ))}
        <Sheet open={sheet} onClose={() => setSheet(false)} title="SHEET"><p className="sub">Bottom sheet content.</p></Sheet>
      </div>
    </main>
  );
}
