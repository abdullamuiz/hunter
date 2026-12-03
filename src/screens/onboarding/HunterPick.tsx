import { HunterFigure } from '@/components/character/HunterFigure';
import type { Build } from '@/engine/physique';
import type { StepProps } from './steps';

/** The standard lean starting figure both hunters share before the numbers go in. */
export const LEAN: Build = { fat: 0.12, muscle: 0.3 };

const OPTIONS = [{ sex: 'male', label: 'Male' }, { sex: 'female', label: 'Female' }] as const;

/** Visual body-type choice. Used for the figure, calorie maths (BMR) and body-fat estimates. */
export function HunterPick({ d, up }: StepProps) {
  return (
    <>
      <p className="sub center">Choose your hunter. The figure is shaped from your own numbers on the next step.</p>
      <div className="hunter-pick" role="radiogroup" aria-label="Body type">
        {OPTIONS.map((o) => {
          const on = d.sex === o.sex;
          return (
            <button key={o.sex} type="button" role="radio" aria-checked={on} className={`hp-card${on ? ' on' : ''}`} onClick={() => up({ sex: o.sex })}>
              <HunterFigure sex={o.sex} build={LEAN} rank="E" height={220} flame={on ? 1 : 0} eyes={on ? 1 : 0} aura={on} />
              <span className="hp-name">{o.label}</span>
              <span className="hp-check" aria-hidden="true">{on ? 'SELECTED' : 'TAP TO CHOOSE'}</span>
            </button>
          );
        })}
      </div>
      <p className="note">Used for your figure and for calorie and body-fat maths (they differ by sex). You can change it later in Settings.</p>
    </>
  );
}
