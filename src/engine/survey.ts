// Onboarding survey: a short intake that tunes the plan to the hunter. Every answer is private (users/{uid}/private).
// The survey can only make the start gentler: it caps the starting rank and switches on safety rules.
// It never raises a rank. Ranks still come from real results (non-negotiable 2).
import type { Rank } from '@/data';
import { bmi as bmiOf } from './physique';
import { addDays } from './time';
import type { HealthFlags } from './types';

export type MainGoal = 'lose' | 'fit' | 'muscle';
export type BuildAns = 'slim' | 'mid' | 'plus' | 'heavy';
export type DreamBody = 'lean' | 'toned' | 'athletic' | 'strong';
export type WeightPattern = 'gainFast' | 'easy' | 'hardGain';
export type BestShape = 'lt1' | '1to2' | 'gt3' | 'never';
export type ExerciseFreq = 'daily' | 'weekly' | 'monthly' | 'never';
export type WalkFreq = 'daily' | '3to4' | '1to2' | 'rarely';
export type Stairs = 'veryOut' | 'slightlyOut' | 'okOne' | 'fineMany';
export type Flex = 'good' | 'starting' | 'poor' | 'unsure';
export type Sensitive = 'back' | 'knees';
export type WorkSchedule = 'nineFive' | 'flexible' | 'night' | 'notWorking';
export type TypicalDay = 'sitting' | 'breaks' | 'onFeet';
export type Energy = 'low' | 'slump' | 'dragging' | 'steady';
export type Sleep = 'lt5' | '5to6' | '7to8' | 'gt8';
export type Water = 'coffeeOnly' | 'two' | 'twoToSix' | 'sixPlus';
export type Breakfast = '6to8' | '8to10' | '10to12' | 'skip';
export type Lunch = '10to12' | '12to14' | '14to16' | 'skip';
export type Dinner = '16to18' | '18to20' | '20to22' | 'skip';
export type Diet = 'everything' | 'mediterranean' | 'pescatarian' | 'vegetarian' | 'vegan' | 'lowCarb';
export type Avoid = 'lactose' | 'gluten';
export type Habit = 'emotional' | 'overeating' | 'lateNight' | 'skipping';
export type Craving = 'sweet' | 'salty' | 'fastFood' | 'soda';
export type LifeEvent = 'work' | 'family' | 'breakup' | 'aging' | 'money' | 'stress' | 'pregnancy' | 'injury';
export type Motivation = 'look' | 'confident' | 'health' | 'energy' | 'clothes' | 'family';
export type ExtraGoal = 'strength' | 'posture' | 'stress' | 'energy' | 'flexibility' | 'sleep';
export type Zone = 'belly' | 'glutes' | 'legs' | 'chest' | 'arms' | 'back';
export type EventKind = 'none' | 'vacation' | 'wedding' | 'holiday' | 'sport' | 'reunion' | 'birthday' | 'other';
export type Confidence = 'sure' | 'willing' | 'unsure';
export type LifeStage = 'none' | 'pregnant' | 'postpartum';
export type Minutes = 10 | 20 | 30 | 45;

export interface SurveyAnswers {
  mainGoal?: MainGoal; motivations: Motivation[]; extraGoals: ExtraGoal[];
  build?: BuildAns; dream?: DreamBody; zones: Zone[]; pattern?: WeightPattern; bestShape?: BestShape;
  exercise?: ExerciseFreq; walks?: WalkFreq; stairs?: Stairs; flex?: Flex; sensitive: Sensitive[];
  work?: WorkSchedule; day?: TypicalDay; minutes?: Minutes;
  energy?: Energy; sleep?: Sleep; water?: Water;
  breakfast?: Breakfast; lunch?: Lunch; dinner?: Dinner; diet?: Diet; avoid: Avoid[];
  habits: Habit[]; cravings: Craving[]; lifeEvents: LifeEvent[];
  event: EventKind; eventDate?: string; confidence?: Confidence;
  lifeStage: LifeStage;
}

export const emptySurvey = (): SurveyAnswers => ({
  motivations: [], extraGoals: [], zones: [], sensitive: [], avoid: [], habits: [], cravings: [], lifeEvents: [], event: 'none', lifeStage: 'none',
});

/** Which survey pages are complete enough to continue. Multi-selects are optional. */
export const surveyPageReady = {
  goal: (a: SurveyAnswers) => !!a.mainGoal,
  body: (a: SurveyAnswers) => !!a.build && !!a.dream && !!a.pattern && !!a.bestShape,
  activity: (a: SurveyAnswers) => !!a.exercise && !!a.walks && !!a.stairs && !!a.flex && !!a.day && !!a.work && !!a.minutes,
  lifestyle: (a: SurveyAnswers) => !!a.energy && !!a.sleep && !!a.water,
  food: (a: SurveyAnswers) => !!a.breakfast && !!a.lunch && !!a.dinner && !!a.diet,
};

export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced';
export type Lifestyle = 'sedentary' | 'light' | 'active' | 'veryActive';
export type BodyTendency = 'endomorph' | 'mesomorph' | 'ectomorph';
export type Program = 'fatLoss' | 'recomp' | 'strength' | 'postpartum' | 'pregnancy';

const EX: Record<ExerciseFreq, number> = { daily: 3, weekly: 2, monthly: 1, never: 0 };
const ST: Record<Stairs, number> = { fineMany: 3, okOne: 2, slightlyOut: 1, veryOut: 0 };
const BS: Record<BestShape, number> = { lt1: 2, '1to2': 1, gt3: 0, never: 0 };
const WK: Record<WalkFreq, number> = { daily: 2, '3to4': 1.5, '1to2': 0.5, rarely: 0 };

/** 0–10 from how often they train, walk, how stairs feel and how recently they were fit. */
export function fitnessScore(a: SurveyAnswers): number {
  return (a.exercise ? EX[a.exercise] : 0) + (a.stairs ? ST[a.stairs] : 0) + (a.bestShape ? BS[a.bestShape] : 0) + (a.walks ? WK[a.walks] : 0);
}

export function fitnessLevel(a: SurveyAnswers): FitnessLevel {
  const s = fitnessScore(a);
  return s < 4 ? 'beginner' : s < 7.5 ? 'intermediate' : 'advanced';
}

export function lifestyle(a: SurveyAnswers): Lifestyle {
  const moving = a.day === 'onFeet';
  const trains = a.exercise === 'daily' || a.exercise === 'weekly';
  const walks = a.walks === 'daily' || a.walks === '3to4';
  if (moving && a.exercise === 'daily') return 'veryActive';
  if (moving || (trains && walks)) return 'active';
  if (a.day === 'breaks' || walks || trains) return 'light';
  return 'sedentary';
}

export const ACTIVITY_FACTOR: Record<Lifestyle, number> = { sedentary: 1.2, light: 1.375, active: 1.55, veryActive: 1.725 };

/** A plain-language tendency from how weight usually changes. Not a diagnosis: somatotypes are a rough guide. */
export function bodyTendency(a: SurveyAnswers): BodyTendency {
  return a.pattern === 'gainFast' ? 'endomorph' : a.pattern === 'hardGain' ? 'ectomorph' : 'mesomorph';
}

export const TENDENCY_TEXT: Record<BodyTendency, { name: string; metabolism: string; plan: string }> = {
  endomorph: { name: 'Endomorph tendency', metabolism: 'Gains easily, loses slowly', plan: 'Steady fat loss, high protein and volume foods, daily walking. Patience wins.' },
  mesomorph: { name: 'Mesomorph tendency', metabolism: 'Gains and loses fairly easily', plan: 'Responds well to strength work. Progressive training plus a modest deficit.' },
  ectomorph: { name: 'Ectomorph tendency', metabolism: 'Struggles to gain weight or muscle', plan: 'Eat at maintenance or a little above, lift progressively, protein at every meal.' },
};

export interface WellnessInput { sex: 'male' | 'female'; heightCm: number; weightKg: number; goalKg: number; age: number }

export function program(a: SurveyAnswers, bmi: number): Program {
  if (a.lifeStage === 'pregnant') return 'pregnancy';
  if (a.lifeStage === 'postpartum') return 'postpartum';
  if (a.mainGoal === 'muscle') return 'strength';
  if (a.mainGoal === 'lose' && bmi >= 25) return 'fatLoss';
  return 'recomp';
}

export const PROGRAM_TEXT: Record<Program, { name: string; text: string }> = {
  fatLoss: { name: 'Fat loss', text: 'A steady calorie deficit, protein first, daily steps and strength work so the weight you lose is fat.' },
  recomp: { name: 'Recomposition', text: 'Eat around maintenance, train progressively. Waist, strength and photos show the change more than the scale.' },
  strength: { name: 'Strength and muscle', text: 'Progressive strength first, maintenance calories with high protein, and a walk to stay fit.' },
  postpartum: { name: 'Postpartum recovery', text: 'A gentle 28-day rebuild: breathing, pelvic floor, posture and strength, sessions of 30 minutes or less.' },
  pregnancy: { name: 'Pregnancy care', text: 'Walking, water and logging only, with your midwife or doctor in charge of exercise. No fasting, no tests.' },
};

/** Weekly loss rate (kg) the projection uses: a steady pace, slower when lean, breastfeeding or recovering. */
export function weeklyRate(prog: Program, bmi: number, kg: number, breastfeeding = false): number {
  if (prog === 'pregnancy') return 0;
  if (prog === 'postpartum') return breastfeeding ? 0.25 : 0.4;
  if (prog !== 'fatLoss') return 0.25;
  return Math.min(kg * (bmi >= 30 ? 0.009 : 0.007), 1);
}

export interface Projection { weeks: number; date: string; rate: number; points: number[] }

/** Honest estimate to the goal weight, with an easing curve (faster at first, slower near the goal). */
export function projection(fromKg: number, goalKg: number, rate: number, today: string): Projection | null {
  if (!(goalKg < fromKg) || rate <= 0) return null;
  const weeks = Math.max(1, Math.ceil((fromKg - goalKg) / rate));
  const points = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    return Math.round((fromKg - (fromKg - goalKg) * (1 - (1 - t) ** 1.6)) * 10) / 10;
  });
  return { weeks, date: addDays(today, weeks * 7), rate: Math.round(rate * 100) / 100, points };
}

export interface Wellness {
  bmi: number; level: FitnessLevel; lifestyle: Lifestyle; tendency: BodyTendency; program: Program;
  goalType: 'lose' | 'recomp'; activityFactor: number; rankCap: Rank; tips: string[];
}

/** The wellness profile shown at the end of the survey, and the settings it suggests. */
export function wellness(a: SurveyAnswers, w: WellnessInput): Wellness {
  const b = w.heightCm > 0 && w.weightKg > 0 ? bmiOf(w.weightKg, w.heightCm) : 0;
  const prog = program(a, b);
  const level = fitnessLevel(a);
  const life = lifestyle(a);
  return {
    bmi: b, level, lifestyle: life, tendency: bodyTendency(a), program: prog,
    goalType: prog === 'fatLoss' || (prog === 'postpartum' && b >= 25) ? 'lose' : 'recomp',
    activityFactor: ACTIVITY_FACTOR[life],
    rankCap: rankCap(a),
    tips: tips(a, b),
  };
}

/** Self-reported fitness can only lower the start: a beginner starts at E, an intermediate can place up to D. */
export function rankCap(a: SurveyAnswers): Rank {
  if (a.lifeStage !== 'none') return 'E';
  const l = fitnessLevel(a);
  return l === 'beginner' ? 'E' : l === 'intermediate' ? 'D' : 'C';
}

/** Short, kind coaching lines from the answers. Never shaming, never food as punishment. */
export function tips(a: SurveyAnswers, bmi: number): string[] {
  const t: string[] = [];
  if (bmi > 0 && bmi < 18.5) t.push('Your BMI is under the healthy range, so the plan builds strength at maintenance calories instead of cutting.');
  if (a.sleep === 'lt5' || a.sleep === '5to6') t.push('Short sleep makes hunger louder. The phone-off time and a steady bedtime are part of your quest.');
  if (a.water === 'coffeeOnly' || a.water === 'two') t.push('Water starts at 8 cups a day and climbs as it becomes a habit.');
  if (a.energy === 'slump' || a.energy === 'dragging') t.push('Energy dips: protein and vegetables first at each meal steady the afternoon.');
  if (a.energy === 'low') t.push('Low energy all day: start with walks and sleep. Training load grows as energy does.');
  if (a.habits.includes('lateNight')) t.push('Late-night snacking: the kitchen closes at your cut-off and Stealth Mode starts, where safe for you.');
  if (a.habits.includes('emotional')) t.push('Stress eating: a 10-minute walk or the journal is offered when cravings hit. No food is ever a penalty.');
  if (a.habits.includes('skipping')) t.push('Skipped meals turn into big ones. Plan your meals the night before.');
  if (a.cravings.includes('soda')) t.push('Swap one soda a day for sparkling water with lime.');
  if (a.cravings.includes('sweet')) t.push('Sweet tooth: fruit counts as a volume food, and two flexible meals a week are part of the plan.');
  if (a.sensitive.includes('knees')) t.push('Sensitive knees: legs stay low-impact and running stays locked until your knees are calm.');
  if (a.sensitive.includes('back')) t.push('Sensitive back: deep hip-flexion core moves wait until later, and spine-neutral moves come first.');
  if (a.work === 'night') t.push('Night shifts: your game day still resets at midnight. Set your eating window around your shift in Settings.');
  if (a.confidence === 'unsure') t.push('Unsure? That is normal. Start with the Daily Quest only. One claimed day at a time.');
  return t;
}

/** Health rules the survey switches on (the hunter can still change them on the health check). */
export function flagsFromSurvey(a: SurveyAnswers, f: HealthFlags): HealthFlags {
  return {
    ...f,
    knee: f.knee || a.sensitive.includes('knees'),
    back: !!f.back || a.sensitive.includes('back'),
    pregnancy: !!f.pregnancy || a.lifeStage !== 'none',
  };
}

const B_START: Record<Breakfast, number | null> = { '6to8': 6, '8to10': 8, '10to12': 10, skip: null };
const L_START: Record<Lunch, number | null> = { '10to12': 10, '12to14': 12, '14to16': 14, skip: null };
const D_END: Record<Dinner, number | null> = { '16to18': 18, '18to20': 20, '20to22': 21, skip: null };
const L_END: Record<Lunch, number | null> = { '10to12': 12, '12to14': 14, '14to16': 16, skip: null };
const hh = (h: number) => `${String(h).padStart(2, '0')}:00`;

/** Eating window from usual meal times: first meal start to the last meal's end (no later than 21:00). */
export function eatWindowFrom(a: SurveyAnswers): { start: string; end: string } | null {
  if (!a.breakfast || !a.lunch || !a.dinner) return null;
  const start = B_START[a.breakfast] ?? L_START[a.lunch] ?? (a.dinner !== 'skip' ? 16 : null);
  const end = D_END[a.dinner] ?? L_END[a.lunch] ?? (a.breakfast !== 'skip' ? 10 : null);
  if (start === null || end === null || end <= start) return null;
  return { start: hh(start), end: hh(Math.min(end, 21)) };
}

/** Water cups to start with: low drinkers begin at 8 and build up; gout keeps the higher target. */
export function hydroFrom(a: SurveyAnswers, gout: boolean): { training: number; rest: number } | null {
  if (gout || !a.water) return null;
  return a.water === 'coffeeOnly' || a.water === 'two' ? { training: 9, rest: 8 } : null;
}

/** Foods each diet leaves out of the dish builder (by food id). */
const MEAT = ['chicken_breast', 'tandoori_chicken', 'lean_beef'];
const FISH = ['reef_fish', 'tuna', 'shrimp', 'fish_curry'];
const EGG = ['egg_whites', 'whole_eggs_2'];
const DAIRY = ['greek_yogurt', 'cottage_cheese', 'paneer', 'cheese_30g'];
const GLUTEN = ['roti_1', 'roshi_1', 'soy_sauce'];
const STARCH = ['basmati_150g', 'brown_rice_150g', 'roti_1', 'roshi_1', 'potato', 'sweet_potato'];

export function excludedFoods(diet: Diet | undefined, avoid: Avoid[] = []): Set<string> {
  const out = new Set<string>();
  const add = (ids: string[]) => ids.forEach((i) => out.add(i));
  if (diet === 'pescatarian') add(MEAT);
  if (diet === 'vegetarian') { add(MEAT); add(FISH); add(['bone_broth']); }
  if (diet === 'vegan') { add(MEAT); add(FISH); add(EGG); add(DAIRY); add(['bone_broth', 'protein_powder']); }
  if (diet === 'lowCarb') add(STARCH);
  if (avoid.includes('lactose')) add(DAIRY);
  if (avoid.includes('gluten')) add(GLUTEN);
  return out;
}

/** A draft "Why" from the motivations, used only if the hunter has not written one. */
export function whyDraft(a: SurveyAnswers): string {
  const m: Record<Motivation, string> = {
    look: 'look the way I feel', confident: 'feel confident in my body', health: 'protect my health', energy: 'have energy for my day',
    clothes: 'fit my clothes again', family: 'keep up with the people I love',
  };
  const parts = a.motivations.map((x) => m[x]);
  if (!parts.length) return '';
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
  return `To ${list}.`;
}
