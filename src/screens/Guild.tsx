import { useEffect, useState } from 'react';
import { useCloud } from '@/cloud/state';
import { startGoogleSignIn } from '@/cloud/authEntry';
import { SystemWindow, SysLines } from '@/components/SystemWindow';
import { Button } from '@/components/Button';
import { DemoGuild } from './guild/DemoGuild';
import { GuildSetup } from './guild/GuildSetup';
import { LiveGuild } from './guild/LiveGuild';

export function GuildScreen({ joinCode }: { joinCode?: string }) {
  const cloud = useCloud();
  const [gid, setGid] = useState<string | null>(null);
  useEffect(() => { setGid(cloud.guildIds[0] ?? null); }, [cloud.guildIds]);

  const intro = (
    <SystemWindow tab="SYSTEM" tabTone="v">
      <SysLines lines={[
        { tag: 'GUILD', text: 'Hunters grow faster together. Effort is shared — your body stays private.' },
        ...(!cloud.configured ? [{ tag: 'DEMO', text: 'Sample friends below. Real guilds switch on once Firebase is set up (Google sign-in).' }] : []),
        ...(joinCode ? [{ tag: 'INVITE', text: `Invite code ${joinCode} received.` }] : []),
      ]} />
    </SystemWindow>
  );

  if (!cloud.configured) return (<>{intro}<DemoGuild /></>);
  if (!cloud.user)
    return (
      <>
        {intro}
        <SystemWindow tab="SIGN IN">
          <p className="sub">Sign in with Google to create or join a guild. Guest mode keeps working without it.</p>
          <Button variant="primary" full style={{ marginTop: 10 }} onClick={() => void startGoogleSignIn()}>Sign in with Google</Button>
        </SystemWindow>
      </>
    );
  if (!gid)
    return (
      <>
        {intro}
        <GuildSetup uid={cloud.user.uid} joinCode={joinCode} onDone={(id) => { useCloud.setState({ guildIds: [...cloud.guildIds, id] }); setGid(id); }} />
      </>
    );
  return (
    <>
      {intro}
      <LiveGuild uid={cloud.user.uid} gid={gid} onLeft={() => { useCloud.setState({ guildIds: cloud.guildIds.filter((x) => x !== gid) }); setGid(null); }} />
    </>
  );
}
