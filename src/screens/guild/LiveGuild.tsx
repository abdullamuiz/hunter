import { useCallback, useEffect, useState } from 'react';
import { useHunter } from '@/store/useHunter';
import { canNudge, duelDay, raidBossFor, raidState, type BoardMetric, type BoardRow } from '@/engine/guild';
import { localMinutes, msToReset } from '@/engine/time';
import { weekKeyNow } from '@/store/selectors';
import { shareInvite } from '@/lib/share';
import { SystemWindow } from '@/components/SystemWindow';
import { Button } from '@/components/Button';
import { DuelCard, FeedList, GuildHeader, Leaderboard, RaidWindow } from '@/components/guild/GuildParts';
import type { GuildBundle } from '@/cloud/guilds';
import { myDamage, myRow } from './myRow';

const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };

export function LiveGuild({ uid, gid, onLeft }: { uid: string; gid: string; onLeft: () => void }) {
  const s = useHunter();
  const wk = weekKeyNow(s.snapshot());
  const [b, setB] = useState<GuildBundle | null>(null);
  const [metric, setMetric] = useState<BoardMetric>('xp');
  const [nudged, setNudged] = useState<string[]>([]);
  const dmg = myDamage(s);
  const g = () => import('@/cloud/guilds');

  const refresh = useCallback(async () => {
    const m = await g();
    await m.reportDamage(gid, wk, uid, dmg).catch(() => undefined);
    setB(await m.loadGuild(gid, wk));
  }, [gid, wk, uid, dmg]);
  useEffect(() => {
    void refresh();
    const id = setInterval(() => void refresh(), 60_000);
    return () => clearInterval(id);
  }, [refresh]);

  if (!b) return <SystemWindow tab="GUILD"><p className="sub">Loading guild…</p></SystemWindow>;
  const rows: BoardRow[] = b.guild.memberUids.map((u) => {
    if (u === uid) return myRow(s, uid);
    const c = b.cards[u];
    return { uid: u, name: c?.hunterName ?? 'Hunter', rank: c?.rank ?? 'E', level: c?.level ?? 1, xp: c?.weekKey === wk ? c.weeklyXp : 0, streak: c?.streak ?? 0, gates: c?.weekKey === wk ? c.weeklyGates : 0, quests: c?.weekKey === wk ? c.weeklyQuests : 0, claimedToday: !!c?.claimedToday };
  });
  const names = Object.fromEntries(rows.map((r) => [r.uid, r.name]));
  const damage = Object.fromEntries(Object.entries({ ...(b.raid?.damage ?? {}), [uid]: dmg }).map(([k, v]) => [names[k] ?? 'Hunter', v]));
  const duel = b.duels.find((d) => d.status === 'active' && (d.a === uid || d.b === uid));
  const rival = duel ? (duel.a === uid ? duel.b : duel.a) : null;
  const hrsToReset = Math.round(msToReset(s.now) / 3_600_000);
  const isGm = b.guild.ownerUid === uid;
  const nowMin = localMinutes(s.now);

  return (
    <>
      <GuildHeader name={b.guild.name} members={b.guild.memberUids.length} gm={names[b.guild.ownerUid] ?? '—'} code={b.guild.inviteCode}
        onShare={() => void shareInvite('Hunter Protocol', `Join my guild "${b.guild.name}" with code ${b.guild.inviteCode}`, `${location.origin}/join/${b.guild.inviteCode}`).then((r) => r === 'copied' && s.toast('Invite copied', 'teal'))} />
      <RaidWindow boss={raidBossFor(wk)} view={raidState(b.guild.memberUids.length, damage)} myDamage={dmg} resetLabel={`resets Sat 00:00 · ${hrsToReset} h today`} />
      <Leaderboard rows={rows} metric={metric} onMetric={setMetric} nudged={nudged}
        onNudge={canNudge(nowMin, false, false) ? (r) => { setNudged([...nudged, r.uid]); void g().then((m) => m.postFeed(gid, uid, 'nudge', `⚔️ The gate is closing, ${r.name}`, r.uid)); } : undefined} />
      {duel && rival ? (
        <DuelCard me={s.profile.hunterName} rival={names[rival] ?? 'Rival'} myScore={duel.scores[uid] ?? 0} rivalScore={duel.scores[rival] ?? 0} day={duelDay(duel.startDay, s.today.date)} metricLabel={duel.metric} />
      ) : (
        <SystemWindow tab="RIVAL DUEL" tabTone="r">
          <p className="sub">Challenge a guild-mate to 7 days of Daily Quests claimed.</p>
          <div className="row" style={{ marginTop: 8 }}>
            {rows.filter((r) => r.uid !== uid).map((r) => <Button key={r.uid} small onClick={() => void g().then((m) => m.challenge(gid, uid, r.uid, 'Daily Quests claimed', wk, s.today.date)).then(refresh)}>Challenge {r.name}</Button>)}
          </div>
        </SystemWindow>
      )}
      <FeedList posts={b.feed.map((p) => ({ id: p.id, text: p.text, when: ago(p.createdAt), mine: p.reactions[uid], counts: Object.values(p.reactions).reduce<Record<string, number>>((a, e) => ({ ...a, [e]: (a[e] ?? 0) + 1 }), {}) }))}
        onReact={(id, e) => { const p = b.feed.find((x) => x.id === id)!; void g().then((m) => m.reactToPost(gid, p, uid, e)).then(refresh); }} />
      <SystemWindow tab="MEMBERS">
        {rows.filter((r) => r.uid !== uid).map((r) => (
          <div key={r.uid} className="req" style={{ padding: '6px 0', fontSize: 14 }}><span>{r.name}</span>{isGm && <Button small variant="ghost" onClick={() => void g().then((m) => m.removeMember(gid, r.uid)).then(refresh)}>Remove</Button>}</div>
        ))}
        <Button variant="red" full style={{ marginTop: 10 }} onClick={() => void g().then((m) => m.leaveGuild(uid, gid)).then(onLeft)}>Leave guild</Button>
      </SystemWindow>
    </>
  );
}
