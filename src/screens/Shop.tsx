import { useState } from 'react';
import { useHunter } from '@/store/useHunter';
import { allShopItems, canBuy } from '@/engine/shop';
import { stealthLevel } from '@/engine/skillWeb';
import { SystemWindow } from '@/components/SystemWindow';
import { ShopItem } from '@/components/ShopItem';
import { Button } from '@/components/Button';
import { navigate } from '@/lib/router';

export function ShopScreen() {
  const s = useHunter();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const ctx = { gold: s.game.gold, shields: s.game.shields, inventory: s.inventory, rank: s.game.rank, stealthLevel: stealthLevel(s.game.counters.cleanFasts) };
  const items = allShopItems(s.rewards);
  const buy = async (id: string) => {
    const r = await s.buy(id);
    if (!r.ok && r.reason) s.toast(r.reason, 'red');
  };
  const use = async (id: number) => {
    const r = await s.useItem(id);
    if (!r.ok && r.reason) s.toast(r.reason, 'red');
  };
  const inv = [...s.inventory].sort((a, b) => b.boughtAt.localeCompare(a.boughtAt));
  return (
    <>
      <SystemWindow tab="HUNTER'S SHOP" tabTone="g">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <p className="sub">Spend gold on real rewards. No stats for sale — strength is earned.</p>
          <span className="chip g num" style={{ fontSize: 14 }}>◈ {s.game.gold.toLocaleString()}</span>
        </div>
      </SystemWindow>
      <div className="lbl">Utility · cosmetic</div>
      {items.filter((i) => !i.real).map((it) => {
        const c = canBuy(it, ctx);
        return <ShopItem key={it.id} {...it} canBuy={c.ok} reason={c.ok ? undefined : c.reason} onBuy={() => void buy(it.id)} />;
      })}
      <div className="lbl">Real rewards</div>
      {items.filter((i) => i.real).map((it) => {
        const c = canBuy(it, ctx);
        const custom = s.rewards.some((r) => r.id === it.id);
        return <ShopItem key={it.id} {...it} canBuy={c.ok} reason={c.ok ? undefined : c.reason} onBuy={() => void buy(it.id)} onRemove={custom ? () => void s.removeReward(it.id) : undefined} />;
      })}
      <SystemWindow tab="ADD YOUR OWN REWARD">
        <div className="row">
          <label htmlFor="rw-name" className="sr-only">Reward name</label>
          <input id="rw-name" className="inp" placeholder="e.g. New gym shorts" value={name} onChange={(e) => setName(e.target.value)} />
          <label htmlFor="rw-cost" className="sr-only">Gold cost</label>
          <input id="rw-cost" className="inp num" type="number" inputMode="numeric" placeholder="Gold" style={{ maxWidth: 96 }} value={price} onChange={(e) => setPrice(e.target.value)} />
          <Button variant="primary" disabled={!name.trim() || !(parseInt(price) > 0)} onClick={() => void s.addReward(name, parseInt(price)).then(() => { setName(''); setPrice(''); })}>Add</Button>
        </div>
      </SystemWindow>
      <div className="lbl">Inventory</div>
      <SystemWindow tight label="Inventory">
        {inv.length === 0 && <p className="sub" style={{ padding: 10 }}>Empty. Clear quests and gates to earn gold.</p>}
        {inv.map((it) => (
          <div key={it.id} className="item" style={{ cursor: 'default' }}>
            <div className="it-t"><div className="it-n">{it.name}</div><div className="it-d">{it.usedAt ? `used ${it.usedAt.slice(0, 10)}` : it.realLifeClaimedAt ? `claimed in real life ${it.realLifeClaimedAt.slice(0, 10)}` : `bought ${it.boughtAt.slice(0, 10)}`}</div></div>
            {['rest_pass', 'shield', 'xp_potion'].includes(it.itemId) && !it.usedAt && <Button small onClick={() => void use(it.id!)}>Use</Button>}
            {it.itemId === 'instant_key' && !it.usedAt && <Button small onClick={() => navigate('gates')}>Open gate</Button>}
            {it.real && !it.realLifeClaimedAt && <Button small variant="gold" onClick={() => void s.claimReal(it.id!)}>Claimed in real life</Button>}
            {it.real && it.realLifeClaimedAt && <span className="mono c-teal" style={{ fontSize: 11 }}>CLAIMED ✓</span>}
            {it.itemId.startsWith('title_') && (
              <Button small onClick={() => void s.setActiveTitle(s.game.activeTitle === it.name.replace(/^Title: /, '') ? undefined : it.name.replace(/^Title: /, ''))}>
                {s.game.activeTitle === it.name.replace(/^Title: /, '') ? 'Unequip' : 'Equip'}
              </Button>
            )}
          </div>
        ))}
      </SystemWindow>
    </>
  );
}
