import type { Rank } from '@/data';
import type { Build, Sex } from '@/engine/physique';
import { HunterFigure, RANK_HUE } from './HunterFigure';

interface Props { photo?: string; sex: Sex; build: Build; rank: Rank; size?: number; label: string }

/** Round profile picture: the uploaded photo, or the hunter's own portrait at their current rank. */
export function HunterAvatar({ photo, sex, build, rank, size = 64, label }: Props) {
  const hue = RANK_HUE[rank];
  return (
    <div className="hav" style={{ width: size, height: size, ['--hue' as string]: hue }}>
      {photo ? <img src={photo} alt={label} width={size} height={size} /> : <HunterFigure sex={sex} build={build} rank={rank} crop="portrait" height={size} eyes={rank === 'E' ? 0 : 1} label={label} />}
      <span className="hav-r disp" aria-hidden="true">{rank}</span>
    </div>
  );
}
