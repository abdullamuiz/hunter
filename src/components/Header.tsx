import { HunterAvatar } from './character/HunterAvatar';
import { currentForm } from '@/store/selectors';
import { useHunter } from '@/store/useHunter';
import { hunterTitle, nextRank, rankDef } from '@/engine/ranks';
import { xpToNext } from '@/engine/xp';
import { ProgressBar } from './ProgressBar';
import { navigate } from '@/lib/router';
import { ThemeToggle } from './ThemeSwitch';

export function Header() {
  const name = useHunter((s) => s.profile.hunterName);
  const g = useHunter((s) => s.game);
  const hydrated = useHunter((s) => s.today.hydratedBuff);
  const photo = useHunter((s) => s.profile.avatarPhoto);
  const sex = useHunter((s) => s.profile.sex);
  useHunter((s) => s.body); // re-render when weight entries change
  const form = currentForm(useHunter.getState().snapshot());
  const need = xpToNext(g.level);
  const nr = nextRank(g.rank);
  const badge = g.rank === 'N' ? 'NL' : g.rank;
  return (
    <header className="hdr">
      <div className="hdr-in">
        <div className="hdr-av">
          <HunterAvatar photo={photo} sex={sex} build={form.build} rank={g.rank} size={48} label={`${name}, Rank ${badge}`} />
        </div>
        <div className="h-info">
          <div className="h-name">{name}</div>
          <div className="h-title">{hunterTitle(g.rank)}{hydrated ? ' · HYDRATED' : ''}</div>
          <ProgressBar value={g.xp / need} label="XP to next level" />
          <div className="h-meta">
            <span className="num">{g.xp} / {need} XP</span>
            <span>{nr ? `Next: ${rankDef(nr).title}` : 'The System steps back'}</span>
          </div>
        </div>
        <div className="h-right">
          <div className="lv-row"><ThemeToggle /><div className="lv num" aria-label={`Level ${g.level}`}>{g.level}</div></div>
          <div className="lv-l">LEVEL</div>
          <div className="chips">
            <button type="button" className="chip g num" aria-label={`Gold ${g.gold}. Open shop`} onClick={() => navigate('shop')}>◈ {g.gold.toLocaleString()}</button>
            <span className="chip s num" aria-label={`Streak ${g.streak} days`}>🔥 {g.streak}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
