import { describe, expect, it } from 'vitest';
import {
  BOSSES, DAILY_QUEST, EXERCISES, GATES, PROGRAM, SHOP, SYSTEM, QUESTS, allTemplates, findStep, findTemplate, findTree,
} from './index';

describe('data sanity: every cross-reference resolves', () => {
  it('gate templates reference program templates', () => {
    for (const g of [...GATES.gates, ...GATES.special, ...GATES.instances]) {
      if (g.template === null) continue;
      expect(findTemplate(g.template), `gate ${g.id} → ${g.template}`).toBeDefined();
    }
  });

  it('template slots reference skill trees and steps', () => {
    for (const t of allTemplates()) {
      for (const s of [...t.slots, ...(t.finisher ? [t.finisher] : [])]) {
        if (s.fixed) continue;
        expect(findTree(s.tree!), `${t.id} tree ${s.tree}`).toBeDefined();
        if (s.step) expect(findStep(s.step), `${t.id} step ${s.step}`).toBeDefined();
      }
    }
  });

  it('strength side bosses reference exercise steps', () => {
    for (const b of BOSSES.side.filter((x) => x.type === 'strength')) {
      expect(findStep(b.exercise!), `side boss ${b.id}`).toBeDefined();
    }
  });

  it('media map and noFrames reference steps', () => {
    for (const id of Object.keys(EXERCISES.media.map)) expect(findStep(id), `media ${id}`).toBeDefined();
    for (const id of EXERCISES.media.noFrames) expect(findStep(id), `noFrames ${id}`).toBeDefined();
  });

  it('every step has media or is listed in noFrames', () => {
    for (const t of EXERCISES.trees)
      for (const s of t.steps)
        expect(s.id in EXERCISES.media.map || EXERCISES.media.noFrames.includes(s.id), s.id).toBe(true);
  });

  it('pull variants reference steps of the pull tree', () => {
    const pull = findTree('pull')!;
    for (const ids of Object.values(pull.variants!)) for (const id of ids) expect(pull.steps.some((s) => s.id === id)).toBe(true);
  });

  it('rank step requirements reference steps', () => {
    for (const r of SYSTEM.ranks) {
      if (r.req.pushStepAtLeast) expect(findStep(r.req.pushStepAtLeast)).toBeDefined();
      if (r.req.squatStepAtLeast) expect(findStep(r.req.squatStepAtLeast)).toBeDefined();
    }
  });

  it('loot item ids exist in shop items or loot-only items', () => {
    const ids = new Set([...SHOP.items.map((i) => i.id), ...SHOP.lootOnly.map((i) => i.id)]);
    for (const l of SYSTEM.lootTable) if (l.type === 'item') expect(ids.has(l.id), l.id).toBe(true);
  });

  it('daily quest has the four keys for every rank E–S', () => {
    for (const r of ['E', 'D', 'C', 'B', 'A', 'S'] as const)
      expect(DAILY_QUEST.ranks[r].map((i) => i.key)).toEqual(['push', 'core', 'legs', 'walk']);
  });

  it('weight bosses form a continuous chain', () => {
    for (let i = 1; i < BOSSES.main.length; i++) expect(BOSSES.main[i].fromKg).toBe(BOSSES.main[i - 1].toKg);
  });

  it('quests and program load', () => {
    expect(QUESTS.vitals.length).toBeGreaterThan(0);
    expect(PROGRAM.phases.length).toBe(4);
  });
});
