import { useHunter } from '@/store/useHunter';
import { useCloud } from '@/cloud/state';
import { buildCard } from '@/cloud/cardBuilder';
import { startGoogleSignIn } from '@/cloud/authEntry';
import { SystemWindow, SysLines } from '@/components/SystemWindow';
import { Toggle } from '@/components/Toggle';
import { Button } from '@/components/Button';
import { rankDisplay } from '@/engine/ranks';

export function PrivacyScreen() {
  const s = useHunter();
  const cloud = useCloud();
  const card = buildCard(cloud.guildIds);
  return (
    <>
      <SystemWindow tab="PRIVACY" tabTone="t">
        <SysLines lines={[
          { tag: 'RULE', text: 'Effort is public. The body stays private.' },
          { tag: 'PRIVATE', text: 'Weight, waist, scans, photos, health flags, journal, meals and fasting details never leave your account (owner-only).' },
          { tag: 'PHOTOS', text: 'Photos are never uploaded. They stay on this device.' },
        ]} />
        <Toggle checked={!!s.profile.shareJourney} onChange={(v) => void s.updateProfile({ shareJourney: v })} label="Share % of journey" detail="Friends see a percentage only — never kilograms. Off by default." />
      </SystemWindow>

      <SystemWindow tab="WHAT FRIENDS SEE · LIVE PREVIEW" label="Public card preview">
        <div className="lb me" style={{ marginBottom: 8 }}>
          <span className="rb">{card.rank === 'N' ? 'NL' : card.rank}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700 }}>{card.hunterName}<span className={`claimdot ${card.claimedToday ? '' : 'no'}`} aria-label={card.claimedToday ? 'Claimed today' : 'Not claimed yet'} /></div>
            <div className="it-d">Lv {card.level} · {card.title}</div>
          </div>
          <span className="val">{card.streak} d</span>
        </div>
        <dl className="sys" style={{ margin: 0 }}>
          {[
            ['Rank', rankDisplay(card.rank)], ['Weekly XP', card.weeklyXp], ['Gates this week', card.weeklyGates], ['Daily Quests this week', `${card.weeklyQuests}/7`],
            ['Shadows risen', card.shadowsRisen], ['Skill web', Object.values(card.skillWeb).join(' · ')], ['Journey', card.journeyPct === undefined ? 'hidden' : `${card.journeyPct}%`],
          ].map(([k, v]) => <p key={String(k)}><span>[{k}]</span>{String(v)}</p>)}
        </dl>
      </SystemWindow>

      <SystemWindow tab="CLOUD & SYNC">
        {!cloud.configured ? (
          <>
            <p className="sub"><b>Cloud not configured.</b> The app runs fully offline in guest mode. Sign-in, sync and Guilds switch on once Firebase settings are added (.env.local).</p>
            <Button full disabled style={{ marginTop: 10 }}>Sign in with Google</Button>
          </>
        ) : cloud.user ? (
          <>
            <p className="sub">Signed in as {cloud.user.name}. Sync: {cloud.status}{cloud.lastSync ? ` · last ${new Date(cloud.lastSync).toLocaleTimeString()}` : ''}.</p>
            <Button full style={{ marginTop: 10 }} onClick={() => void import('@/cloud/auth').then((m) => m.signOut())}>Sign out (local data stays)</Button>
          </>
        ) : (
          <Button variant="primary" full onClick={() => void startGoogleSignIn()}>Sign in with Google</Button>
        )}
      </SystemWindow>
    </>
  );
}
