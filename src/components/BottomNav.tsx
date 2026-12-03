import { Restaurant, Settings, ShieldCheck, Target, IdCard, Group, type IconComponent } from '@/components/icons';
import { navigate, type Screen } from '@/lib/router';

const TABS: { id: Screen; label: string; Icon: IconComponent }[] = [
  { id: 'quest', label: 'Quest', Icon: ShieldCheck },
  { id: 'gates', label: 'Gates', Icon: Target },
  { id: 'meals', label: 'Meals', Icon: Restaurant },
  { id: 'hunter', label: 'Hunter', Icon: IdCard },
  { id: 'guild', label: 'Guild', Icon: Group },
  { id: 'settings', label: 'Settings', Icon: Settings },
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
