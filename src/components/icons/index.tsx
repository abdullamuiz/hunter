import type { CSSProperties, SVGProps } from 'react';
import { PATHS, type IconName } from './paths';

export type IconProps = Omit<SVGProps<SVGSVGElement>, 'ref' | 'name'> & { size?: number | string; color?: string; style?: CSSProperties };

/** A Material Symbols icon (outlined, 400). Decorative by default: give it aria-label to make it meaningful. */
export function Icon({ name, size = 24, color = 'currentColor', width, height, ...rest }: IconProps & { name: IconName }) {
  const labelled = rest['aria-label'] !== undefined;
  return (
    <svg viewBox="0 -960 960 960" width={width ?? size} height={height ?? size} fill={color}
      aria-hidden={labelled ? undefined : true} focusable="false" {...rest}>
      <path d={PATHS[name]} />
    </svg>
  );
}

const make = (name: IconName) => {
  const C = (p: IconProps) => <Icon {...p} name={name} />;
  C.displayName = name;
  return C;
};
export type IconComponent = ReturnType<typeof make>;

export const Bed = make('Bed'); export const Camera = make('Camera'); export const Check = make('Check');
export const Close = make('Close'); export const Crown = make('Crown'); export const Diamond = make('Diamond');
export const Dumbbell = make('Dumbbell'); export const Gift = make('Gift'); export const Group = make('Group');
export const IdCard = make('IdCard'); export const Lock = make('Lock'); export const Mask = make('Mask');
export const Moon = make('Moon'); export const Person = make('Person'); export const Settings = make('Settings');
export const Share = make('Share'); export const Shield = make('Shield'); export const ShieldCheck = make('ShieldCheck');
export const Sparkles = make('Sparkles'); export const Star = make('Star'); export const Swords = make('Swords');
export const Tag = make('Tag'); export const Target = make('Target'); export const TrendingUp = make('TrendingUp');
export const WaterDrop = make('WaterDrop'); export const Waves = make('Waves'); export const Bolt = make('Bolt');
export const Info = make('Info'); export const ExpandMore = make('ExpandMore');
export const Sun = make('Sun'); export const DarkMode = make('DarkMode'); export const Contrast = make('Contrast');
export const Upgrade = make('Upgrade'); export const OfflinePin = make('OfflinePin');
export const Tune = make('Tune'); export const ChevronRight = make('ChevronRight'); export const PrivacyTip = make('PrivacyTip');
export const Restaurant = make('Restaurant'); export const Fire = make('Fire'); export const Verified = make('Verified');
export const Toll = make('Toll'); export const Calendar = make('Calendar');
