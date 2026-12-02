import { RANKS, SYSTEM, type Rank } from '@/data';
import type { Counters } from './types';

export interface WebInputs {
  risen: number; streak: number; km: number; cardioStepIndex: number; rank: Rank; runningUnlocked: boolean;
  runUnlocks: number; counters: Counters; displaySkills: number;
}

export interface WebNode { id: string; name: string; pos: string; level: number; locked: boolean; meaning: string; next: string }

const clamp = (v: number) => Math.max(0, Math.min(5, Math.floor(v)));
const atLeast = (r: Rank, m: Rank) => RANKS.indexOf(r) >= RANKS.indexOf(m);

const MEANING: Record<string, string> = {
  shadow_extraction: 'Habits kept for 30 days that now run on autopilot.',
  persistence: 'Your streak, in weeks. Showing up is the skill.',
  dash: 'Distance walked and your cardio tree step.',
  quicksilver: 'Running ability. Unlocks at B-Rank once the running guardrail (G6) clears.',
  stealth: 'Clean fasts (≥ 16 h with water).',
  iron_body: 'Gates cleared plus strength evolutions.',
  rulers_authority: 'Display skills: frog stand, L-sit, hollow hold. Unlocks at A-Rank.',
};

export function skillWebNodes(i: WebInputs): WebNode[] {
  return SYSTEM.skillWeb.map((n) => {
    let level = 0;
    let locked = false;
    let next = '';
    switch (n.id) {
      case 'shadow_extraction': level = clamp(i.risen); next = `${level + 1} shadow(s) risen`; break;
      case 'persistence': level = clamp(i.streak / 7); next = `${(level + 1) * 7}-day streak`; break;
      case 'dash': level = clamp(Math.max(i.km / 15, i.cardioStepIndex)); next = `${(level + 1) * 15} km walked`; break;
      case 'quicksilver':
        locked = !atLeast(i.rank, 'B') || !i.runningUnlocked;
        level = locked ? 0 : clamp(i.runUnlocks);
        next = locked ? 'Reach B-Rank and clear the running guardrail' : `${level + 1} run unlock(s)`;
        break;
      case 'stealth': level = clamp(i.counters.cleanFasts / 6); next = `${(level + 1) * 6} clean fasts`; break;
      case 'iron_body': level = clamp(i.counters.gates / 6 + i.counters.strengthEvolutions); next = `${(level + 1) * 6} gates (or evolutions)`; break;
      case 'rulers_authority':
        locked = !atLeast(i.rank, 'A');
        level = locked ? 0 : clamp(i.displaySkills);
        next = locked ? 'Reach A-Rank' : 'Unlock another display skill';
        break;
    }
    if (level >= 5) next = 'Mastered';
    return { id: n.id, name: n.name, pos: n.pos, level, locked, meaning: MEANING[n.id] ?? '', next };
  });
}

export const stealthLevel = (cleanFasts: number) => clamp(cleanFasts / 6);
