import { useHunter } from '@/store/useHunter';
import { rankDef, rankDisplay } from '@/engine/ranks';
import { mults } from '@/store/selectors';
import { navigate } from '@/lib/router';
import { Emblem } from '../Emblem';
import { Tab } from '../SystemWindow';
import { Button } from '../Button';

export function LicenseCard() {
  const s = useHunter();
  const g = s.game;
  const buffs = mults(s.snapshot()).buffs;
  const owns = (id: string) => s.inventory.some((i) => i.itemId === id);
  return (
    <section className="win lic" aria-label="Hunter License">
      <Tab tone="g">HUNTER LICENSE</Tab>
      <div className={`av ${owns('frame_abyssal') ? 'abyss' : ''}`}><div><Emblem size={56} gold={owns('emblem_gold')} /></div></div>
      <div className="nm">{s.profile.hunterName}</div>
      <div className="cl">LV {g.level} · SHADOW HUNTER{g.activeTitle ? ` · ${g.activeTitle.toUpperCase()}` : ''}</div>
      <div className="rk">RANK: {rankDisplay(g.rank).toUpperCase()} · {rankDef(g.rank).title.toUpperCase()}</div>
      <div className="grid3" style={{ marginTop: 14 }}>
        <div className="tile"><div className="t-l">Gold</div><div className="t-v c-gold num">{g.gold.toLocaleString()}</div></div>
        <div className="tile"><div className="t-l">Streak</div><div className="t-v num">{g.streak}</div><div className="t-s">best {g.bestStreak}</div></div>
        <div className="tile"><div className="t-l">Shields</div><div className="t-v c-teal num">{g.shields}<small>/2</small></div></div>
      </div>
      <div className="lbl" style={{ marginTop: 14 }}>Active buffs</div>
      <div className="buffs">
        {buffs.length ? buffs.map((b) => <span key={b.id} className={`buff ${b.debuff ? 'de' : ''}`}>{b.name} · {b.detail}</span>) : <span className="buff off">No active buffs</span>}
      </div>
      <Button variant="gold" full style={{ marginTop: 14 }} onClick={() => navigate('shop')}>Open Hunter’s Shop</Button>
    </section>
  );
}
