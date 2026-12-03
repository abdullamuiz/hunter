import { HunterFigure } from '@/components/character/HunterFigure';
import { Multi, Pick, type Opt } from '@/components/survey/Choice';
import type { BestShape, BuildAns, DreamBody, WeightPattern, Zone } from '@/engine/survey';
import type { StepProps } from '../steps';
import { useSurvey } from './common';

const BUILD: Record<BuildAns, { fat: number; muscle: number }> = { slim: { fat: 0.05, muscle: 0.18 }, mid: { fat: 0.3, muscle: 0.18 }, plus: { fat: 0.58, muscle: 0.15 }, heavy: { fat: 0.9, muscle: 0.12 } };
const DREAM: Record<DreamBody, { fat: number; muscle: number }> = { lean: { fat: 0, muscle: 0.2 }, toned: { fat: 0.04, muscle: 0.45 }, athletic: { fat: 0.08, muscle: 0.65 }, strong: { fat: 0.18, muscle: 0.88 } };

/** Survey 2: build now, the body they want, focus zones and how weight usually behaves. Figures are our own art. */
export function BodyStep(p: StepProps) {
  const [a, set] = useSurvey(p);
  const sex = p.d.sex;
  const fig = (b: { fat: number; muscle: number }, label: string) => <HunterFigure sex={sex} build={b} rank="E" height={150} label={label} />;
  const builds: Opt<BuildAns>[] = [
    { value: 'slim', label: 'Slim' }, { value: 'mid', label: 'Mid-sized' }, { value: 'plus', label: 'Plus-sized' }, { value: 'heavy', label: 'Well above my healthy weight' },
  ].map((o) => ({ ...o, value: o.value as BuildAns, art: fig(BUILD[o.value as BuildAns], o.label) }));
  const dreamLabels: Record<DreamBody, string> = sex === 'female'
    ? { lean: 'Slim & lean', toned: 'Toned', athletic: 'Athletic', strong: 'Curvy & strong' }
    : { lean: 'Lean', toned: 'Toned', athletic: 'Athletic', strong: 'Muscular' };
  const dreams: Opt<DreamBody>[] = (Object.keys(DREAM) as DreamBody[]).map((k) => ({ value: k, label: dreamLabels[k], art: fig(DREAM[k], dreamLabels[k]) }));
  return (
    <>
      <Pick q="How would you describe your build now?" opts={builds} value={a.build} onChange={(v) => set({ build: v })} />
      <Pick q="What body are you working towards?" help="This guides the balance of strength work and cardio. Your goal weight comes from your own numbers later." opts={dreams} value={a.dream} onChange={(v) => set({ dream: v })} />
      <Multi<Zone> q="Which areas do you most want to work on?" none={false} value={a.zones} onChange={(v) => set({ zones: v })} help="You cannot burn fat from one spot. Training these areas builds shape there while overall fat loss reveals it." opts={[
        { value: 'belly', label: 'Belly' }, { value: 'glutes', label: 'Glutes' }, { value: 'legs', label: 'Legs' },
        { value: 'chest', label: 'Chest' }, { value: 'arms', label: 'Arms' }, { value: 'back', label: 'Back' },
      ]} />
      <Pick<WeightPattern> q="How does your weight usually change?" value={a.pattern} onChange={(v) => set({ pattern: v })} opts={[
        { value: 'gainFast', label: 'I gain fast and lose slowly' }, { value: 'easy', label: 'I gain and lose fairly easily' }, { value: 'hardGain', label: 'I struggle to gain weight or muscle' },
      ]} />
      <Pick<BestShape> q="When were you last in your best shape?" grid value={a.bestShape} onChange={(v) => set({ bestShape: v })} opts={[
        { value: 'lt1', label: 'Under a year ago' }, { value: '1to2', label: '1–2 years ago' }, { value: 'gt3', label: '3+ years ago' }, { value: 'never', label: 'Not yet' },
      ]} />
    </>
  );
}
