// Nightly report text, exactly in the shape of docs/AI_NIGHTLY_CHECK.md.
import type { Rank } from '@/data';

export interface ReportDay {
  date: string; dayN: number; week: number; phase: number; deload: boolean;
  rank: Rank; level: number; xp: number; xpToNext: number; streak: number; best: number; shields: number;
  weightToday: number | null; avg7: number | null; deltaWeek: number | null; waist: number | null; waistDate?: string; goal: number;
  dq: { pct: number; status: 'CLAIMED' | 'not claimed' | 'rest pass'; items: { label: string; value: number; target: number; unit: string; substituted?: boolean }[] };
  penalty: 'none' | 'active' | 'survived';
  gold: number; statPoints: number; focus: string;
  cups: number; cupTarget: number; hydrated: boolean;
  fast: { hours: number; cups: number; stages: number[]; endedBy?: string } | null;
  habits: string[]; shadows: string[]; mealTags: string[];
  training: string;
  journal: { energy?: number; mood?: number; hunger?: number; knee?: number; tingling?: number; lightsOut?: string; did?: string; win?: string; tomorrow?: string } | null;
  mainBoss: string; sideBoss: string;
  guardrails: string[];
}

const v = (x: number | null | undefined, d = 1) => (x === null || x === undefined ? '—' : x.toFixed(d));
const signed = (x: number | null) => (x === null ? '—' : `${x > 0 ? '+' : ''}${x.toFixed(1)}`);
const dash = (x: unknown) => (x === undefined || x === null || x === '' ? '—' : String(x));

export function nightlyReport(r: ReportDay): string {
  const L: string[] = [];
  L.push(`# HUNTER REPORT — ${r.date} (Day ${r.dayN} · Week ${r.week} · Phase ${r.phase}${r.deload ? ' · DELOAD' : ''})`);
  L.push(`Rank ${r.rank} · Lv ${r.level} (${r.xp}/${r.xpToNext} XP) · Streak ${r.streak} (best ${r.best}, shields ${r.shields})`);
  L.push('');
  L.push('## Body');
  L.push(`Weight today: ${v(r.weightToday)} kg · 7-day avg: ${v(r.avg7)} kg (Δ vs prev week ${signed(r.deltaWeek)} kg) · Waist: ${v(r.waist)} cm (last ${dash(r.waistDate)})`);
  L.push(`Goal: ${r.goal} kg · Rate band 0.5–0.9 kg/wk`);
  L.push('');
  L.push(`## Daily Quest (${Math.round(r.dq.pct * 100)}% · ${r.dq.status})`);
  for (const it of r.dq.items) L.push(`- ${it.label}: ${it.value}/${it.target} ${it.unit}${it.substituted ? ' (substituted)' : ''}`);
  L.push(`Penalty Zone: ${r.penalty}`);
  L.push(`Gold ${r.gold} · Shields ${r.shields} · Stat points ${r.statPoints} (focus: ${r.focus})`);
  L.push('');
  L.push('## Vitals');
  const fast = r.fast
    ? `Stealth fast ${r.fast.hours.toFixed(1)} h (water during fast ${r.fast.cups}/4, stages ${r.fast.stages.length ? r.fast.stages.join('/') : 'none'}${r.fast.endedBy ? `, ended by ${r.fast.endedBy}` : ''})`
    : 'Stealth fast —';
  L.push(`Water ${r.cups}/${r.cupTarget} cups${r.hydrated ? ' HYDRATED' : ''} · ${fast}`);
  L.push(`Habit side quests: ${r.habits.length ? r.habits.join(', ') : 'none'} · Shadows risen: ${r.shadows.length ? r.shadows.join(', ') : 'none'}`);
  L.push(`Meal tags: ${r.mealTags.length ? r.mealTags.join(', ') : '—'}`);
  L.push('');
  L.push('## Training');
  L.push(r.training);
  L.push('');
  L.push('## Journal');
  const j = r.journal ?? {};
  L.push(`Energy ${dash(j.energy)}/5 · Mood ${dash(j.mood)}/5 · Hunger ${dash(j.hunger)}/5 · Knee ${dash(j.knee)}/10 · Thigh tingling ${dash(j.tingling)}/10 · Lights out ${dash(j.lightsOut)}`);
  L.push(`Did: ${dash(j.did)}`);
  L.push(`1% win: ${dash(j.win)}`);
  L.push(`Tomorrow: ${dash(j.tomorrow)}`);
  L.push('');
  L.push('## Bosses');
  L.push(`Main: ${r.mainBoss} · Side: ${r.sideBoss}`);
  L.push('');
  L.push('## Guardrails active');
  L.push(r.guardrails.length ? r.guardrails.join('\n') : 'none');
  return L.join('\n');
}

export interface WeekSummary { avgWeight: number | null; adherencePct: number; sessions: number; waterAvg: number }

export function weeklyReport(days: ReportDay[], s: WeekSummary): string {
  const head = [
    `# WEEKLY HUNTER REPORT — ${days[0]?.date ?? ''} → ${days[days.length - 1]?.date ?? ''}`,
    `Avg weight ${v(s.avgWeight)} kg · Daily Quest adherence ${Math.round(s.adherencePct)}% · Sessions ${s.sessions} · Water avg ${s.waterAvg.toFixed(1)} cups`,
    '',
  ];
  return head.concat(days.map(nightlyReport).join('\n\n---\n\n')).join('\n');
}
