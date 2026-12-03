// Daily Quest and Penalty Zone reminders: which alert is due right now (pure, testable).
import { hhmmToMin, localMinutes } from '@/engine/time';

export interface QuestAlert { id: string; at: string; title: string; body: string; tone: 'blue' | 'red' }

interface AlertState { claimed: boolean; excused: boolean; penaltyActive: boolean; penaltyDone: boolean; marks: number }

/** Minutes since 04:00 reset, so 01:00 sorts after 23:00. */
export const gameMinutes = (ms: number) => (localMinutes(ms) - 240 + 1440) % 1440;
const gm = (hhmm: string) => (hhmmToMin(hhmm) - 240 + 1440) % 1440;

export const QUEST_ALERTS: QuestAlert[] = [
  { id: 'dq-open', at: '08:00', title: '[SYSTEM] Daily Quest open', body: 'Push-ups, core, squats and the walk are waiting. Clear it before work.', tone: 'blue' },
  { id: 'dq-evening', at: '20:00', title: '[SYSTEM] Daily Quest not cleared', body: 'Three hours to phone-off. Finish the counters tonight.', tone: 'blue' },
  { id: 'dq-hour', at: '22:00', title: '[WARNING] One hour left', body: 'Claim the Daily Quest before 23:00, or the Penalty Zone opens at 04:00.', tone: 'red' },
  { id: 'dq-final', at: '22:45', title: '[WARNING] Penalty Zone approaching', body: 'Last call. Even a short set counts. Claim now.', tone: 'red' },
];

export const PENALTY_ALERTS: QuestAlert[] = [
  { id: 'pz-open', at: '08:00', title: '[PENALTY ZONE] Survive it today', body: 'A 15-minute walk clears it. Rewards stay locked until you return.', tone: 'red' },
  { id: 'pz-evening', at: '20:00', title: '[PENALTY ZONE] Still open', body: 'Walk 15 min before 04:00 or it becomes a Penalty Mark (XP halved).', tone: 'red' },
];

export const MARK_ALERT: QuestAlert = { id: 'mk-noon', at: '12:00', title: '[PENALTY MARK] Clear a mark', body: 'Survive the Penalty Quest, claim 3 days in a row, or give 150% today.', tone: 'red' };

/** The latest alert whose time has passed today and has not been shown yet. */
export function dueAlert(ms: number, st: AlertState, shown: string[]): QuestAlert | null {
  const now = gameMinutes(ms);
  const list: QuestAlert[] = [];
  if (st.penaltyActive && !st.penaltyDone) list.push(...PENALTY_ALERTS);
  if (!st.claimed && !st.excused) list.push(...QUEST_ALERTS.filter((a) => !st.penaltyActive || a.id !== 'dq-open'));
  if (st.marks > 0) list.push(MARK_ALERT);
  const due = list.filter((a) => gm(a.at) <= now && !shown.includes(a.id)).sort((a, b) => gm(b.at) - gm(a.at));
  return due[0] ?? null;
}
