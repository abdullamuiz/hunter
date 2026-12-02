import { useState } from 'react';
import { useHunter } from '@/store/useHunter';
import { validCode } from '@/engine/guild';
import { SystemWindow } from '@/components/SystemWindow';
import { Button } from '@/components/Button';
import { Segmented } from '@/components/Segmented';

const COLORS = [{ value: '#5fd4c4', label: 'Teal' }, { value: '#22d3ee', label: 'Cyan' }, { value: '#a084ff', label: 'Violet' }, { value: '#f7c948', label: 'Gold' }];

export function GuildSetup({ uid, joinCode, onDone }: { uid: string; joinCode?: string; onDone: (gid: string) => void }) {
  const toast = useHunter((s) => s.toast);
  const [name, setName] = useState('');
  const [color, setColor] = useState(COLORS[0].value);
  const [code, setCode] = useState(joinCode ?? '');
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<string>) => {
    setBusy(true);
    try { onDone(await fn()); } catch (e) { toast((e as Error).message, 'red'); } finally { setBusy(false); }
  };
  const g = () => import('@/cloud/guilds');
  return (
    <>
      <SystemWindow tab="JOIN A GUILD" tabTone="t">
        <label htmlFor="join-code" className="fl mono c-muted" style={{ fontSize: 10.5 }}>INVITE CODE</label>
        <div className="row" style={{ marginTop: 6 }}>
          <input id="join-code" className="inp mono" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="REEF7Q" />
          <Button variant="primary" disabled={!validCode(code) || busy} onClick={() => void run(async () => (await g()).joinGuild(uid, code))}>Join</Button>
        </div>
      </SystemWindow>
      <SystemWindow tab="CREATE A GUILD" tabTone="t">
        <label htmlFor="guild-name" className="fl mono c-muted" style={{ fontSize: 10.5 }}>GUILD NAME</label>
        <input id="guild-name" className="inp" style={{ width: '100%', marginTop: 6 }} value={name} maxLength={32} onChange={(e) => setName(e.target.value)} placeholder="Reef Raiders" />
        <div style={{ marginTop: 10 }}><Segmented label="Emblem colour" value={color} onChange={setColor} options={COLORS} /></div>
        <Button variant="gold" full style={{ marginTop: 12 }} disabled={!name.trim() || busy} onClick={() => void run(async () => (await (await g()).createGuild(uid, name, color)).id)}>Create guild</Button>
      </SystemWindow>
    </>
  );
}
