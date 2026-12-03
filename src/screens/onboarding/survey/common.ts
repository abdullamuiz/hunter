import type { SurveyAnswers } from '@/engine/survey';
import { emptySurvey } from '@/engine/survey';
import type { StepProps } from '../steps';

/** Survey answers from onboarding data (blank on a first run), and a setter that merges a patch. */
export function useSurvey({ d, up }: StepProps): [SurveyAnswers, (p: Partial<SurveyAnswers>) => void] {
  const a = d.survey ?? emptySurvey();
  return [a, (p) => up({ survey: { ...a, ...p } })];
}
