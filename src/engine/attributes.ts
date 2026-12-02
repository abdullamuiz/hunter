import { SYSTEM, type AttrId } from '@/data';
import type { Counters } from './types';

export const ATTRS: AttrId[] = ['STR', 'AGI', 'VIT', 'INT', 'SEN'];

/** Base from real logs (never from points). */
export function baseAttr(id: AttrId, c: Counters): number {
  switch (id) {
    case 'STR': return 2 * c.gates + 5 * c.pushPullEvolutions;
    case 'AGI': return Math.floor(c.km / 3);
    case 'VIT': return 2 * c.hydroDays + c.lightsOutNights;
    case 'INT': return 2 * c.journals;
    case 'SEN': return 2 * c.cleanFasts + c.nutritionDays;
  }
}

/** value = 10 + base(real) + focus(points) */
export function attrValue(id: AttrId, c: Counters, focus: Record<AttrId, number>): number {
  return 10 + baseAttr(id, c) + (focus[id] ?? 0);
}

export function allocate(statPoints: number, focus: Record<AttrId, number>, id: AttrId): { statPoints: number; focus: Record<AttrId, number> } | null {
  if (statPoints <= 0) return null;
  return { statPoints: statPoints - 1, focus: { ...focus, [id]: (focus[id] ?? 0) + 1 } };
}

/** What the allocated points currently do (applied next program week). */
export function focusEffect(id: AttrId, pts: number): string {
  const n = Math.floor(pts / 3);
  switch (id) {
    case 'STR': return n ? `+${Math.min(2, n)} set${n > 1 ? 's' : ''} on push/pull missions` : 'every 3 pts → +1 set on push/pull';
    case 'AGI': return n ? `+${5 * n} min walk finisher` : 'every 3 pts → +5 min walk finisher';
    case 'VIT': return n ? `+${n} cup${n > 1 ? 's' : ''} daily water target` : 'every 3 pts → +1 cup daily target';
    case 'INT': return n ? 'weekly report auto-generated' : '3 pts → weekly report auto-generated';
    case 'SEN': return n ? `+${n} nutrition side quest${n > 1 ? 's' : ''}` : 'every 3 pts → +1 nutrition side quest';
  }
}

export const attrDef = (id: AttrId) => SYSTEM.attributes.find((a) => a.id === id)!;
