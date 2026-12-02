import systemJson from './system.json';
import dailyQuestJson from './daily_quest.json';
import gatesJson from './gates.json';
import programJson from './program.json';
import exercisesJson from './exercises.json';
import questsJson from './quests.json';
import bossesJson from './bosses.json';
import shopJson from './shop.json';
import profileSeedJson from './profile.seed.json';
import foodsJson from './foods.json';
import type {
  BossesData, DailyQuestData, FoodsData, ExercisesData, GatesData, ProfileSeed, ProgramData, QuestsData, ShopData, SystemData,
  ExerciseStep, SkillTree, DayTemplate,
} from './types';

export * from './types';

export const SYSTEM = systemJson as unknown as SystemData;
export const DAILY_QUEST = dailyQuestJson as unknown as DailyQuestData;
export const GATES = gatesJson as unknown as GatesData;
const rawProgram = programJson as unknown as ProgramData;
// The deload template has no own slots ("same exercises, 2 sets"): normalise to an empty list; program.ts fills it.
export const PROGRAM: ProgramData = {
  ...rawProgram,
  deloadTemplate: { ...rawProgram.deloadTemplate, slots: rawProgram.deloadTemplate.slots ?? [] },
};
export const EXERCISES = exercisesJson as unknown as ExercisesData;
export const QUESTS = questsJson as unknown as QuestsData;
export const BOSSES = bossesJson as unknown as BossesData;
export const SHOP = shopJson as unknown as ShopData;
export const PROFILE_SEED = profileSeedJson as unknown as ProfileSeed;
export const FOODS = foodsJson as unknown as FoodsData;

export function findTree(id: string): SkillTree | undefined {
  return EXERCISES.trees.find((t) => t.id === id);
}

export function findStep(stepId: string): (ExerciseStep & { treeId: string }) | undefined {
  for (const t of EXERCISES.trees) {
    const s = t.steps.find((x) => x.id === stepId);
    if (s) return { ...s, treeId: t.id };
  }
  return undefined;
}

export function allTemplates(): DayTemplate[] {
  return [
    ...PROGRAM.phases.flatMap((p) => p.dayTemplates),
    PROGRAM.deloadTemplate,
    ...PROGRAM.specialTemplates,
  ];
}

export function findTemplate(id: string): DayTemplate | undefined {
  return allTemplates().find((t) => t.id === id);
}
