import { GATES, type GateDef } from '@/data';
import { fillTemplate, jobChangeDue, templateFor, type Mission } from '@/engine/program';
import { gateStatus, type GateCtx, type GateStatus } from '@/engine/gates';
import type { HunterState } from '@/store/useHunter';
import { jointActive, kneePainNow, programInfo, isRunningUnlocked, weekKeyNow } from '@/store/selectors';

export function gateCtx(s: HunterState): GateCtx {
  const snap = s.snapshot();
  return {
    rank: s.game.rank, todayKey: s.today.date, trainingDays: s.settings.trainingDays, deload: programInfo(snap).deload, weekKey: weekKeyNow(snap),
    rewardedToday: s.today.gatesRewarded, redGateWeek: s.game.redGateWeek, hasInstanceKey: s.inventory.some((i) => i.itemId === 'instant_key' && !i.usedAt),
  };
}

export interface GateItem { gate: GateDef; status: GateStatus }

export function gateSections(s: HunterState) {
  const c = gateCtx(s);
  const map = (g: GateDef): GateItem => ({ gate: g, status: gateStatus(g, c) });
  return {
    normal: GATES.gates.filter((g) => g.type === 'normal').map(map),
    red: GATES.gates.filter((g) => g.type === 'red').map(map),
    special: GATES.special.map(map),
    instances: GATES.instances.map(map).filter((x) => x.status !== 'hidden'),
    deload: c.deload,
  };
}

export function missionsFor(s: HunterState, g: GateDef): { missions: Mission[]; finisher?: Mission; notes: string[] } {
  const snap = s.snapshot();
  const prog = programInfo(snap);
  const deload = g.type === 'safeZone';
  const tpl = templateFor(g.template, prog.phase);
  if (!tpl) return { missions: [], notes: [] };
  return fillTemplate(tpl, {
    skills: s.skills, equipment: s.profile.equipment, strFocus: s.game.focus.STR, agiFocus: s.game.focus.AGI, deload,
    guard: { kneePain: kneePainNow(snap), jointHotSwollen: jointActive(snap), phase: prog.phase, nerveFlag: s.profile.healthFlags.nerve || !!s.profile.healthFlags.back, runningLocked: !isRunningUnlocked(snap) },
  });
}

export function jobChangeState(s: HunterState): 'due' | 'retry' | 'none' {
  const prog = programInfo(s.snapshot());
  if (!jobChangeDue(prog.week, s.game.phase)) return 'none';
  if (s.game.jobChangeRetryAfter && s.today.date < s.game.jobChangeRetryAfter) return 'retry';
  return 'due';
}
