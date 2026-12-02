import { food } from '@/engine/meals';
import type { FoodGroup } from '@/data';

export const GROUP_TONE: Record<FoodGroup, string> = { protein: 'fg-p', volume: 'fg-v', fat: 'fg-f', carb: 'fg-c', free: 'fg-x' };
export const GROUP_SHORT: Record<FoodGroup, string> = { protein: 'P', volume: 'V', fat: 'F', carb: 'C', free: '+' };

/** Compact food summary: one chip per food, coloured and lettered by group (P protein, V volume, F fat, C carb, + extra). */
export function FoodChips({ ids }: { ids: string[] }) {
  return (
    <div className="fchips">
      {ids.map((id) => {
        const f = food(id);
        if (!f) return null;
        return (
          <span key={id} className={`fchip ${GROUP_TONE[f.group]}`}>
            <b aria-hidden="true">{GROUP_SHORT[f.group]}</b> {f.name.split(' (')[0].split(' · ')[0]}
          </span>
        );
      })}
    </div>
  );
}
