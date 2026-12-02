import { Share } from '@/components/icons';
import { SystemWindow, SysLines } from '../SystemWindow';
import { HpBar, ProgressBar } from '../ProgressBar';
import { Segmented } from '../Segmented';
import { Button } from '../Button';
import { REACTIONS, leaderboard, type BoardMetric, type BoardRow, type RaidView } from '@/engine/guild';

export function GuildHeader({ name, members, gm, code, demo, onShare }: { name: string; members: number; gm: string; code: string; demo?: boolean; onShare: () => void }) {
  return (
    <SystemWindow tab="GUILD" tabTone="t">
      <div className="g-hd">
        <div className="g-em" aria-hidden="true"><span style={{ fontSize: 24 }}>🌊</span></div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2>{name} {demo && <span className="demo-badge">DEMO</span>}</h2>
          <div className="sub">{members} / 12 hunters · Guild Master: {gm}</div>
        </div>
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <div className="code" aria-label={`Invite code ${code}`}>{code}</div>
        <Button onClick={onShare} aria-label="Share invite"><Share size={16} style={{ verticalAlign: -3 }} /> Invite</Button>
      </div>
    </SystemWindow>
  );
}

export function RaidWindow({ boss, view, myDamage, resetLabel }: { boss: { name: string; lore: string }; view: RaidView; myDamage: number; resetLabel: string }) {
  return (
    <SystemWindow tab="GUILD RAID · WEEKLY" tabTone="r">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <h2>{boss.name}</h2><span className="mono c-muted" style={{ fontSize: 11 }}>{resetLabel}</span>
      </div>
      <p className="sub">{view.defeated ? 'Defeated! Members with ≥ 30 damage earn +300 gold.' : 'Daily Quest 10 · Gate 15 · Clean fast 5 · Water target 5 · Penalty survived 5'}</p>
      <HpBar value={view.hpLeft / view.hp} label={`${boss.name} HP`} />
      <div className="h-meta"><span className="num">HP {view.hpLeft} / {view.hp}</span><span className="num">Your damage {myDamage}</span></div>
      <div style={{ marginTop: 10 }}><SysLines lines={view.top3.map(([n, d], i) => ({ tag: `#${i + 1}`, text: `${n} — ${d} dmg` }))} /></div>
    </SystemWindow>
  );
}

const UNIT: Record<BoardMetric, string> = { xp: ' XP', streak: ' d', gates: '', quests: '/7' };

export function Leaderboard({ rows, metric, onMetric, onNudge, nudged }: { rows: BoardRow[]; metric: BoardMetric; onMetric: (m: BoardMetric) => void; onNudge?: (r: BoardRow) => void; nudged: string[] }) {
  return (
    <SystemWindow tab="LEADERBOARD · THIS WEEK" tabTone="g">
      <div style={{ marginBottom: 10 }}>
        <Segmented label="Leaderboard metric" value={metric} onChange={onMetric} options={[{ value: 'xp', label: 'XP' }, { value: 'streak', label: 'Streak' }, { value: 'gates', label: 'Gates' }, { value: 'quests', label: 'Quests' }]} />
      </div>
      {leaderboard(rows, metric).map((h, i) => (
        <div key={h.uid} className={`lb ${h.me ? 'me' : ''}`}>
          <span className={`pos ${i === 0 ? 'p1' : ''}`}>{i + 1}</span>
          <span className="rb">{h.rank === 'N' ? 'NL' : h.rank}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700 }}>{h.name}{h.me && <span className="mono c-cyan" style={{ fontSize: 10 }}> YOU</span>}<span className={`claimdot ${h.claimedToday ? '' : 'no'}`} aria-label={h.claimedToday ? 'claimed today' : 'not claimed yet'} /></div>
            <div className="it-d">Lv {h.level}</div>
          </div>
          <span className="val num">{h[metric].toLocaleString()}{UNIT[metric]}</span>
          {onNudge && !h.me && !h.claimedToday && (
            <button type="button" className="stp" style={{ marginLeft: 6 }} disabled={nudged.includes(h.uid)} aria-label={`Nudge ${h.name}`} onClick={() => onNudge(h)}>⚔️</button>
          )}
        </div>
      ))}
      <p className="note" style={{ textAlign: 'left' }}>● = Daily Quest claimed today. No weight boards — ever.</p>
    </SystemWindow>
  );
}

export function DuelCard({ me, rival, myScore, rivalScore, day, metricLabel }: { me: string; rival: string; myScore: number; rivalScore: number; day: number; metricLabel: string }) {
  return (
    <SystemWindow tab="RIVAL DUEL · 7 DAYS" tabTone="r">
      <p className="sub" style={{ marginBottom: 10 }}>Metric: {metricLabel} · Winner +500 gold · both +100 XP · ties both win</p>
      <div className="duel">
        <div><div className="sc c-cyan num">{myScore}</div><div className="mono" style={{ fontSize: 11 }}>{me.toUpperCase()}</div></div>
        <div className="vs">VS</div>
        <div><div className="sc c-gold num">{rivalScore}</div><div className="mono" style={{ fontSize: 11 }}>{rival.toUpperCase()}</div></div>
      </div>
      <div style={{ marginTop: 12 }}><ProgressBar value={day / 7} label="Duel progress" /></div>
      <p className="note">Day {day} of 7</p>
    </SystemWindow>
  );
}

export interface FeedItem { id: string; text: string; when: string; counts: Record<string, number>; mine?: string }

export function FeedList({ posts, onReact }: { posts: FeedItem[]; onReact: (id: string, emoji: string) => void }) {
  return (
    <SystemWindow tab="HUNTER FEED" tabTone="v">
      {posts.length === 0 && <p className="sub">The System will post here when hunters clear quests and gates.</p>}
      {posts.map((p) => (
        <div key={p.id} className="post">
          <div className="pt">{p.text}</div>
          <div className="pm">{p.when}</div>
          <div className="reacts">
            {REACTIONS.map((e) => (
              <button key={e} type="button" className={p.mine === e ? 'on' : ''} aria-pressed={p.mine === e} aria-label={`React ${e}`} onClick={() => onReact(p.id, e)}>{e} {p.counts[e] ?? 0}</button>
            ))}
          </div>
        </div>
      ))}
    </SystemWindow>
  );
}
