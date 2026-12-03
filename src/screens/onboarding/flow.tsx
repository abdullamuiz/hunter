// The onboarding step list. Steps depend on answers: women see Life stage; pregnancy skips all tests;
// after a birth the gentle postpartum checks replace the 20-minute circuit.
import type { ReactNode } from 'react';
import type { OnboardingData } from '@/store/actions/profile';
import { routineReady } from '@/engine/gymQuest';
import { surveyPageReady } from '@/engine/survey';
import { checkReady, emptyCheck } from '@/components/postpartum/PpCheckForm';
import { HealthStep, ReadyStep, Registration, SetupStep, WhyStep, type StepProps } from './steps';
import { BaselineModeStep, BaselineStep, QuestSetupStep } from './AssessmentStep';
import { HunterPick } from './HunterPick';
import { ProfileStep } from './ProfileStep';
import { FormStep } from './FormStep';
import { CommitStep } from './CommitStep';
import { GoalStep } from './survey/GoalStep';
import { BodyStep } from './survey/BodyStep';
import { ActivityStep } from './survey/ActivityStep';
import { LifestyleStep } from './survey/LifestyleStep';
import { FoodStep } from './survey/FoodStep';
import { LifeStageStep, ppReady } from './survey/LifeStageStep';
import { WellnessStep } from './survey/WellnessStep';
import { PpCheckStep, ppCapacity } from './survey/PpCheckStep';

export type StepId = 'register' | 'sex' | 'goal' | 'body' | 'activity' | 'lifestyle' | 'food' | 'lifeStage' | 'profile' | 'health' | 'wellness'
  | 'form' | 'why' | 'setup' | 'commit' | 'baseMode' | 'baseline' | 'questSetup' | 'ppCheck' | 'ready';

export const STEPS: Record<StepId, { title: string; sub: string }> = {
  register: { title: 'SYSTEM ALERT', sub: 'You have been chosen' },
  sex: { title: 'CHOOSE YOUR HUNTER', sub: 'Male or female' },
  goal: { title: 'YOUR GOAL', sub: 'Survey · 1 of 5' },
  body: { title: 'YOUR BODY', sub: 'Survey · 2 of 5' },
  activity: { title: 'YOUR ACTIVITY', sub: 'Survey · 3 of 5' },
  lifestyle: { title: 'YOUR DAY', sub: 'Survey · 4 of 5' },
  food: { title: 'YOUR FOOD', sub: 'Survey · 5 of 5' },
  lifeStage: { title: 'LIFE STAGE', sub: 'Pregnancy and after birth' },
  profile: { title: 'PROFILE', sub: 'Your starting numbers' },
  health: { title: 'HEALTH CHECK', sub: 'Private' },
  wellness: { title: 'YOUR WELLNESS PROFILE', sub: 'The System has read your answers' },
  form: { title: 'YOUR FORM', sub: 'The System has found you' },
  why: { title: 'YOUR WHY', sub: 'Why and the Bad Ending' },
  setup: { title: 'SETUP', sub: 'Frame and equipment' },
  commit: { title: 'YOUR QUEST DAYS', sub: 'Commit to your week' },
  baseMode: { title: 'HUNTER ASSESSMENT', sub: 'Home or gym' },
  baseline: { title: 'BASELINE CIRCUIT', sub: '20 minutes, as many rounds as you can' },
  questSetup: { title: 'YOUR DAILY QUEST', sub: 'Home or gym routine' },
  ppCheck: { title: 'RECOVERY CHECK', sub: 'Gentle checks, no circuit' },
  ready: { title: 'QUEST SYSTEM ACTIVATED', sub: 'How it works' },
};

export function stepList(d: OnboardingData): StepId[] {
  const stage = d.sex === 'female' ? d.survey?.lifeStage ?? 'none' : 'none';
  const tests: StepId[] = stage === 'pregnant' ? [] : stage === 'postpartum' ? ['ppCheck'] : ['baseMode', 'baseline', 'questSetup'];
  return ['register', 'sex', 'goal', 'body', 'activity', 'lifestyle', 'food', ...(d.sex === 'female' ? ['lifeStage' as const] : []),
    'profile', 'health', 'wellness', 'form', 'why', 'setup', 'commit', ...tests, 'ready'];
}

const ok = (n: number, lo: number, hi: number) => Number.isFinite(n) && n >= lo && n <= hi;

export function stepValid(id: StepId, d: OnboardingData, today: string, ppMonths: number): boolean {
  const a = d.survey;
  switch (id) {
    case 'goal': case 'body': case 'activity': case 'lifestyle': case 'food': return !!a && surveyPageReady[id](a);
    case 'lifeStage': return !!a && ppReady(a.lifeStage, d.postpartum, ppMonths);
    case 'profile': return ok(d.heightCm, 120, 230) && ok(d.startWeightKg, 30, 300) && ok(d.goalWeightKg, 30, 300) && ok(d.startWaistCm, 40, 250) && ok(d.age, 13, 100);
    case 'commit': return (d.questDays?.length ?? 0) >= 3;
    case 'baseMode': return !!d.baseline;
    case 'questSetup': return d.training?.mode !== 'gym' || routineReady(d.training.routine);
    case 'ppCheck': return checkReady(d.postpartum?.check ?? emptyCheck(), ppCapacity(d, today));
    default: return true;
  }
}

export interface FlowHandlers { onGuest: () => void; onGoogle: () => void; photos: number; onPhoto: (pose: string, f: File) => void }

export function stepBody(id: StepId, p: StepProps, h: FlowHandlers): ReactNode {
  switch (id) {
    case 'register': return <Registration {...p} onGuest={h.onGuest} onGoogle={h.onGoogle} />;
    case 'sex': return <HunterPick {...p} />;
    case 'goal': return <GoalStep {...p} />;
    case 'body': return <BodyStep {...p} />;
    case 'activity': return <ActivityStep {...p} />;
    case 'lifestyle': return <LifestyleStep {...p} />;
    case 'food': return <FoodStep {...p} />;
    case 'lifeStage': return <LifeStageStep {...p} />;
    case 'profile': return <ProfileStep {...p} />;
    case 'health': return <HealthStep {...p} />;
    case 'wellness': return <WellnessStep {...p} />;
    case 'form': return <FormStep {...p} />;
    case 'why': return <WhyStep {...p} />;
    case 'setup': return <SetupStep {...p} />;
    case 'commit': return <CommitStep {...p} />;
    case 'baseMode': return <BaselineModeStep {...p} />;
    case 'baseline': return <BaselineStep {...p} />;
    case 'questSetup': return <QuestSetupStep {...p} />;
    case 'ppCheck': return <PpCheckStep {...p} />;
    default: return <ReadyStep count={h.photos} onPhoto={h.onPhoto} />;
  }
}
