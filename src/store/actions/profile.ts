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
import { placeHunter } from '@/engine/placement';
import { bodyInput } from './placement';
import type { GetFn, SetFn } from '../useHunter';

export interface OnboardingData {
  hunterName: string; heightCm: number; startWeightKg: number; startWaistCm: number; goalWeightKg: number;
  goalType: Profile['goalType']; activityFactor: number; age: number; sex: Profile['sex'];
  healthFlags: HealthFlags; why: string; badEnding: string; frame: Profile['frame']; equipment: Equipment[];
  baseTests: Record<string, number>;
  username?: string; avatarPhoto?: string; startNeckCm?: number; startHipCm?: number;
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
      const s = get();
      const t = now();
      const day = gameDayKey(t);
      const profile: Profile = { ...s.profile, ...d, onboardingDone: true };
      delete (profile as Partial<OnboardingData>).baseTests;
      const skills = defaultSkillProgress(d.equipment).map((sp) => {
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
      w.kv = { ...s.kv, baseTests: d.baseTests };
      // A fit hunter gets a 7-day Placement Trial instead of an instant rank.
      const est = placeHunter(bodyInput(profile, [], null), d.baseTests, trackFor(d.equipment) === 'bar').rank;
      if (fresh && est !== 'E') w.game = { ...w.game, placement: { status: 'trial', startDay: day, estimate: est } };
      set({ profile, skills });
      await get().commit(w);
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
