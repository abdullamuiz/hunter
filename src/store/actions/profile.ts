import { baselineComplete } from '@/engine/profileCheck';
import { repo } from '@/db/repo';
import { db } from '@/db/schema';
import { initialGame, programStartFor } from '@/engine/initial';
import { defaultSkillProgress, startingStep, trackFor, treeSteps } from '@/engine/program';
import { initialHabits } from '@/engine/shadows';
import { gameDayKey } from '@/engine/time';
import type { Equipment, HealthFlags, Profile, Settings } from '@/engine/types';
import { exportAll, importAll, wipeAll, type Backup } from '@/lib/backup';
import { now } from '@/lib/clock';
import { begin } from '../work';
import { estimatePlacement } from '@/engine/placement';
import type { Baseline } from '@/engine/baseline';
import type { Training } from '@/engine/gymQuest';
import { eatWindowFrom, flagsFromSurvey, hydroFrom, rankCap, type SurveyAnswers } from '@/engine/survey';
import type { Postpartum } from '@/engine/postpartum';
import { RANKS } from '@/data';
import { bodyInput, stepsFromBaseline } from './placement';
import type { GetFn, SetFn } from '../useHunter';

export interface OnboardingData {
  hunterName: string; heightCm: number; startWeightKg: number; startWaistCm: number; goalWeightKg: number;
  goalType: Profile['goalType']; activityFactor: number; age: number; sex: Profile['sex'];
  healthFlags: HealthFlags; why: string; badEnding: string; frame: Profile['frame']; equipment: Equipment[];
  baseTests: Record<string, number>;
  /** The 20-minute Baseline circuit (replaces the max-rep tests when done). */
  baseline?: Baseline;
  /** Home or gym Daily Quest, with the gym routine. */
  training?: Training;
  username?: string; avatarPhoto?: string; startNeckCm?: number; startHipCm?: number;
  /** Onboarding survey answers and, after childbirth, the recovery program. */
  survey?: SurveyAnswers;
  postpartum?: Postpartum;
  /** Committed Daily Quest days (0 = Sunday). */
  questDays?: number[];
}

export interface ProfileActions {
  completeOnboarding: (d: OnboardingData) => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  setSupplements: (list: string[]) => Promise<void>;
  addPhoto: (pose: string, blob: Blob) => Promise<void>;
  exportBackup: (includePhotos?: boolean) => Promise<Backup>;
  importBackup: (b: Backup) => Promise<void>;
  resetAll: () => Promise<void>;
  rerunOnboarding: () => Promise<void>;
}

export function profileActions(get: GetFn, set: SetFn): ProfileActions {
  return {
    completeOnboarding: async (d) => {
      // Never finish onboarding without the starting numbers (they drive the figure, BMI and rank targets).
      if (!baselineComplete(d)) throw new Error('Onboarding is missing height, weight, goal, waist or age');
      const s = get();
      const t = now();
      const day = gameDayKey(t);
      const profile: Profile = { ...s.profile, ...d, healthFlags: d.survey ? flagsFromSurvey(d.survey, d.healthFlags) : d.healthFlags, onboardingDone: true };
      delete (profile as Partial<OnboardingData>).baseTests;
      delete (profile as Partial<OnboardingData>).baseline;
      const bl = d.baseline && d.baseline.rounds > 0 ? { ...d.baseline, date: day } : undefined;
      const fromBaseline = bl ? stepsFromBaseline(bl, d.equipment) : {};
      const skills = defaultSkillProgress(d.equipment).map((sp) => {
        if (bl) return fromBaseline[sp.treeId] ? { ...sp, currentStepId: fromBaseline[sp.treeId] } : sp;
        const v = d.baseTests[sp.treeId];
        return v === undefined ? sp : { ...sp, currentStepId: startingStep(sp.treeId, v, d.equipment) || sp.currentStepId };
      });
      await repo.putProfile(profile);
      await repo.putSkills(skills);
      const fresh = s.game.totalXp === 0 && s.game.rankHistory.length <= 1;
      const w = begin({ ...s, profile });
      if (fresh) {
        w.game = { ...initialGame(day), programStartDate: programStartFor(day) };
        w.habits = initialHabits();
      }
      w.kv = { ...s.kv, baseTests: d.baseTests, ...(bl ? { baseline: bl } : {}) };
      // A fit hunter gets a 7-day Placement Trial instead of an instant rank. The survey can only lower the estimate.
      const raw = estimatePlacement(bodyInput(profile, [], null), bl).rank;
      const cap = d.survey ? rankCap(d.survey) : raw;
      const est = RANKS.indexOf(cap) < RANKS.indexOf(raw) ? cap : raw;
      if (fresh && est !== 'E') w.game = { ...w.game, placement: { status: 'trial', startDay: day, estimate: est } };
      set({ profile, skills });
      await get().commit(w);
      if (d.questDays && d.questDays.length >= 3) await get().updateSettings({ questDays: [...d.questDays] });
      // First run: start the schedule from the survey (usual meal times, water habit). Re-runs keep custom settings.
      if (fresh && d.survey) {
        const win = eatWindowFrom(d.survey);
        const water = hydroFrom(d.survey, d.healthFlags.gout);
        await get().updateSettings({
          ...(win ? { eatWindow: win, cutoff: win.end } : {}),
          ...(water ? { hydroTargetTraining: water.training, hydroTargetRest: water.rest } : {}),
        });
      }
    },

    updateProfile: async (patch) => {
      const s = get();
      const profile = { ...s.profile, ...patch };
      await repo.putProfile(profile);
      let skills = s.skills;
      if (patch.equipment) {
        // Gaining or losing a bar switches the pull track; a new track starts at its first step.
        const track = trackFor(patch.equipment);
        skills = s.skills.map((sp) => (sp.treeId === 'pull' && sp.track !== track ? { ...sp, track, currentStepId: treeSteps('pull', patch.equipment!)[0].id, unlockHits: 0 } : sp));
        await repo.putSkills(skills);
      }
      set({ profile, skills });
    },

    updateSettings: async (patch) => {
      const settings = { ...get().settings, ...patch };
      await repo.putSettings(settings);
      set({ settings });
    },

    setSupplements: async (list) => {
      const s = get();
      const w = begin(s);
      w.kv = { ...s.kv, supplements: list };
      await s.commit(w);
    },

    addPhoto: async (pose, blob) => {
      await db.photos.add({ date: get().today.date, pose, blob });
    },

    exportBackup: (includePhotos = false) => exportAll(includePhotos, new Date(now()).toISOString()),

    importBackup: async (b) => {
      await importAll(b);
      await get().reload();
      await get().runRollover();
    },

    resetAll: async () => {
      await wipeAll();
      await get().init();
    },

    rerunOnboarding: async () => {
      const s = get();
      const profile = { ...s.profile, onboardingDone: false };
      await repo.putProfile(profile);
      set({ profile });
    },
  };
}
