import { Bed, Diamond, Moon, Shield, Sparkles, Star, Tag, Gift, type IconComponent } from '@/components/icons';
import { RARITY_LABEL } from '@/engine/shop';
import type { Rarity } from '@/data';
import { Button } from './Button';

const ICONS: Record<string, IconComponent> = { bed: Bed, shield: Shield, tag: Tag, moon: Moon, gem: Diamond, sparkles: Sparkles };

export function ShopItem({ name, desc, price, rarity, icon, canBuy, reason, onBuy, onRemove }: {
  name: string; desc?: string; price: number; rarity: Rarity; icon?: string; canBuy: boolean; reason?: string; onBuy: () => void; onRemove?: () => void;
}) {
  const Icon = (icon && ICONS[icon]) || (rarity === 'l' ? Star : Gift);
  return (
    <div className="shop-it">
      <div className="ic" aria-hidden="true"><Icon size={22} /></div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><b>{name}</b><span className={`rar ${rarity}`}>{RARITY_LABEL[rarity]}</span></div>
        {desc && <div className="it-d">{desc}</div>}
        <div className="price num">◈ {price.toLocaleString()}{!canBuy && reason ? <span className="c-dim"> · {reason}</span> : null}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <Button variant={canBuy ? 'gold' : 'default'} small disabled={!canBuy} onClick={onBuy} aria-label={`Buy ${name} for ${price} gold`}>Buy</Button>
        {onRemove && <Button variant="ghost" small onClick={onRemove} aria-label={`Remove ${name}`}>✕</Button>}
      </div>
    </div>
  );
}
