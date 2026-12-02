import { useHunter } from '@/store/useHunter';
import { systemLines } from '@/lib/systemLines';
import { SystemWindow, SysLines } from './SystemWindow';
import { Toggle } from './Toggle';

export function SystemMessages() {
  const s = useHunter();
  const lines = systemLines(s);
  return (
    <SystemWindow tab="SYSTEM" tabTone="v" label="System messages">
      <SysLines lines={lines} />
      <div style={{ marginTop: 6, borderTop: '1px solid var(--hud-div)', paddingTop: 4 }}>
        <Toggle checked={s.today.jointHotSwollen} onChange={(v) => void s.setJointFlag(v)} label="Joint hot / swollen?" detail="Locks squats, lunges, jumps and runs for 3 days" />
      </div>
    </SystemWindow>
  );
}
