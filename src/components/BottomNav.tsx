import { WaterDrop, ShieldCheck, Target, IdCard, Group, type IconComponent } from '@/components/icons';
import { navigate, type Screen } from '@/lib/router';

const TABS: { id: Screen; label: string; Icon: IconComponent }[] = [
  { id: 'quest', label: 'Quest', Icon: ShieldCheck },
  { id: 'gates', label: 'Gates', Icon: Target },
  { id: 'vitals', label: 'Vitals', Icon: WaterDrop },
  { id: 'hunter', label: 'Hunter', Icon: IdCard },
  { id: 'guild', label: 'Guild', Icon: Group },
];

export function BottomNav({ active }: { active: Screen }) {
  return (
    <nav className="nav" aria-label="Main">
      <div className="nav-in">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} type="button" className={`nb ${active === id ? 'on' : ''}`} aria-current={active === id ? 'page' : undefined} onClick={() => navigate(id)}>
            <Icon aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
    </nav>
  );
}
