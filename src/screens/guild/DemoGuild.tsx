// Shown when the cloud is not configured: the prototype's sample guild, clearly labelled DEMO.
import { useState } from 'react';
import { useHunter } from '@/store/useHunter';
import { raidBossFor, raidState, type BoardMetric, type BoardRow } from '@/engine/guild';
import { weekKeyNow } from '@/store/selectors';
import { shareInvite } from '@/lib/share';
import { DuelCard, FeedList, GuildHeader, Leaderboard, RaidWindow, type FeedItem } from '@/components/guild/GuildParts';
import { myDamage, myRow } from './myRow';

const FRIENDS: BoardRow[] = [
  { uid: 'nash', name: 'Nash', rank: 'D', level: 9, xp: 2140, streak: 16, gates: 3, quests: 6, claimedToday: true, demo: true },
  { uid: 'ali', name: 'Ali', rank: 'D', level: 7, xp: 1820, streak: 9, gates: 3, quests: 5, claimedToday: false, demo: true },
  { uid: 'shafa', name: 'Shafa', rank: 'E', level: 4, xp: 1290, streak: 5, gates: 2, quests: 5, claimedToday: true, demo: true },
  { uid: 'ibu', name: 'Ibu', rank: 'E', level: 3, xp: 640, streak: 1, gates: 1, quests: 2, claimedToday: false, demo: true },
];
const DEMO_DMG: Record<string, number> = { Nash: 150, Ali: 115, Shafa: 95, Ibu: 40 };
const BASE_FEED: { id: string; text: string; when: string; counts: Record<string, number> }[] = [
  { id: 'p1', text: 'Nash cleared Artificial Beach Gate', when: '12 min ago', counts: { '⚔️': 1, '🔥': 2 } },
  { id: 'p2', text: 'Shadow risen: Zero rotis (Shafa)', when: '2 h ago', counts: { '🔥': 2 } },
  { id: 'p3', text: 'Ali reached Rank D · Gate Walker', when: 'yesterday', counts: { '💪': 1 } },
  { id: 'p4', text: 'Guild Raid: last week’s boss defeated', when: 'last week', counts: { '⚔️': 3 } },
];

export function DemoGuild() {
  const s = useHunter();
  const [metric, setMetric] = useState<BoardMetric>('xp');
  const [mine, setMine] = useState<Record<string, string>>({});
  const [nudged, setNudged] = useState<string[]>([]);
  const me = myRow(s);
  const wk = weekKeyNow(s.snapshot());
  const dmg = { ...DEMO_DMG, [me.name]: myDamage(s) };
  const local = s.kv.feed.slice(0, 3).map((f) => ({ id: f.id, text: f.text, when: 'today', counts: {} as Record<string, number> }));
  const feed: FeedItem[] = [...local, ...BASE_FEED].map((p) => ({ ...p, mine: mine[p.id], counts: { ...p.counts, ...(mine[p.id] ? { [mine[p.id]]: (p.counts[mine[p.id]] ?? 0) + 1 } : {}) } }));
  return (
    <>
      <GuildHeader name="Reef Raiders" members={5} gm={me.name} code="REEF7Q" demo onShare={() => void shareInvite('Hunter Protocol', 'Join my guild "Reef Raiders" with code REEF7Q', `${location.origin}/join/REEF7Q`).then((r) => s.toast(r === 'copied' ? 'Invite copied (demo)' : r === 'shared' ? 'Invite shared (demo)' : 'Code: REEF7Q', 'teal'))} />
      <RaidWindow boss={raidBossFor(wk)} view={raidState(5, dmg, s.kv.raidHealed)} myDamage={dmg[me.name]} resetLabel="resets Sat 00:00" />
      <Leaderboard rows={[...FRIENDS, me]} metric={metric} onMetric={setMetric} nudged={nudged}
        onNudge={(r) => { setNudged([...nudged, r.uid]); s.toast(`Nudge sent: "The gate is closing" → ${r.name} (demo)`, 'cyan'); }} />
      <DuelCard me={me.name} rival="Nash" myScore={me.quests} rivalScore={3} day={3} metricLabel="Daily Quests claimed" />
      <FeedList posts={feed} onReact={(id, e) => setMine({ ...mine, [id]: mine[id] === e ? '' : e })} />
    </>
  );
}
