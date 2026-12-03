import { useHunter } from '@/store/useHunter';
import { rankDef, rankDisplay } from '@/engine/ranks';
import { commitmentInfo, currentForm, mults } from '@/store/selectors';
import { navigate } from '@/lib/router';
import { Bolt, Fire, Shield, Toll, Verified } from '@/components/icons';
import { HunterFigure, RANK_HUE } from '../character/HunterFigure';
import { Button } from '../Button';
import { HunterCode } from './HunterCode';

/** The Hunter License: a crisp ID card at the top of the Hunter page (portrait, member, rank, gold, streak, shields, buffs). */
export function LicenseCard() {
  const s = useHunter();
  const g = s.game, p = s.profile;
  const buffs = mults(s.snapshot()).buffs;
  const form = currentForm(s.snapshot());
  const c = commitmentInfo(s.snapshot());
  const hue = RANK_HUE[g.rank];
  const owns = (id: string) => s.inventory.some((i) => i.itemId === id);
  const claimed = s.inventory.some((i) => i.realLifeClaimedAt);
  const handle = p.username ? `@${p.username}` : '';
  return (
    <section className={`lic2 ${owns('frame_abyssal') ? 'abyss' : ''}`} aria-label="Hunter License" style={{ ['--hue' as string]: hue }}>
      <span className="lic2-mark disp" aria-hidden="true">{g.rank}</span>
      <div className="lic2-top">
        <div className="lic2-pic">
          {p.avatarPhoto
            ? <img src={p.avatarPhoto} alt={`${p.hunterName} profile picture`} />
            : <HunterFigure sex={p.sex} build={form.build} rank={g.rank} crop="portrait" height={104} eyes={g.rank === 'E' ? 0 : 1} label={`${p.hunterName} portrait`} />}
          <span className="lic2-badge disp" aria-hidden="true">{g.rank}</span>
        </div>
        <div className="lic2-id">
          <h2 className="lic2-h disp">HUNTER LICENSE <Verified size={18} aria-label="Verified" /></h2>
          <div className="lic2-l"><span>MEMBER:</span> <b>{p.hunterName.toUpperCase()}</b></div>
          {handle && <div className="lic2-l dim">{handle}</div>}
          <div className="lic2-l">LV {g.level} · SHADOW HUNTER{g.activeTitle ? ` · ${g.activeTitle.toUpperCase()}` : ''}</div>
          <div className="lic2-l gold">RANK: {rankDisplay(g.rank).toUpperCase()} · {rankDef(g.rank).title.toUpperCase()}</div>
        </div>
        <div className="lic2-side" aria-hidden="true">
          <span className={`lic2-chip ${owns('emblem_gold') ? 'gold' : ''}`} />
          <HunterCode seed={`${p.hunterName}|${p.createdAt}`} />
        </div>
      </div>

      <div className="lic2-tiles">
        <div className="lic2-t"><Toll size={18} aria-hidden="true" /><span className="t-l">Gold</span><b className="num c-gold">{g.gold.toLocaleString()}</b></div>
        <div className="lic2-t"><Fire size={18} aria-hidden="true" /><span className="t-l">Streak</span><b className="num">{g.streak}</b><small>best {g.bestStreak}</small><small>streak shield {g.shields}/2</small></div>
        <div className="lic2-t"><Shield size={18} aria-hidden="true" /><span className="t-l">Shields</span><b className="num c-teal" aria-label={`${c.left} of ${c.allowance} escape shields left this week`}>{c.left}<small>/{c.allowance}</small></b><small>{c.days.length} days/wk</small></div>
      </div>

      {claimed && <span className="lic2-stamp disp" aria-label="Real-life reward redeemed">REWARD REDEEMED</span>}

      <div className="lic2-buffs">
        <span className="lbl">Active buffs</span>
        <div className="buffs">
          {buffs.length ? buffs.map((b) => <span key={b.id} className={`buff ${b.debuff ? 'de' : ''}`}><Bolt size={13} aria-hidden="true" /> {b.name} · {b.detail}</span>) : <span className="buff off">No active buffs</span>}
        </div>
      </div>
      <Button variant="gold" full style={{ marginTop: 14 }} onClick={() => navigate('shop')}>Open Hunter’s Shop</Button>
    </section>
  );
}
