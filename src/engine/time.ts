// Time helpers for the Indian/Maldives game clock. The game day is the calendar day (00:00–23:59); weeks start Saturday.
export const TZ = 'Indian/Maldives';
export const RESET_HOUR = 0;
/** The kitchen-closed period runs from the food cut-off until this hour the next morning. */
export const KITCHEN_OPEN_HOUR = 4;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const fmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  hourCycle: 'h23',
});

export interface ZonedParts { y: number; m: number; d: number; h: number; min: number; s: number }

export function zonedParts(ms: number): ZonedParts {
  const p: Record<string, string> = {};
  for (const part of fmt.formatToParts(new Date(ms))) p[part.type] = part.value;
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, min: +p.minute, s: +p.second };
}

const pad = (n: number) => String(n).padStart(2, '0');
const keyOf = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

/** Offset (ms) of the zone at an instant: local wall time − UTC. */
export function tzOffsetMs(ms: number): number {
  const p = zonedParts(ms);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - Math.floor(ms / 1000) * 1000;
}

/** Instant for a wall-clock time in the game zone. */
export function zonedToUtc(dateKey: string, hh: number, mm = 0): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  return guess - tzOffsetMs(guess);
}

/** Calendar date (local) of an instant. */
export function localDateKey(ms: number): string {
  const p = zonedParts(ms);
  return keyOf(p.y, p.m, p.d);
}

/** Game day key: the local calendar date (the day resets at midnight). */
export function gameDayKey(ms: number): string {
  return localDateKey(ms - RESET_HOUR * HOUR);
}

export function parseKey(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(key: string, n: number): string {
  const t = new Date(parseKey(key) + n * DAY);
  return keyOf(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

export function diffDays(a: string, b: string): number {
  return Math.round((parseKey(a) - parseKey(b)) / DAY);
}

/** 0 = Sunday … 6 = Saturday */
export function weekdayOfKey(key: string): number {
  return new Date(parseKey(key)).getUTCDay();
}

/** Week key = game-day key of the Saturday that starts the week. */
export function weekKey(ms: number): string {
  return weekKeyOfDay(gameDayKey(ms));
}

export function weekKeyOfDay(dayKey: string): string {
  const back = (weekdayOfKey(dayKey) + 1) % 7; // Sat → 0, Sun → 1 … Fri → 6
  return addDays(dayKey, -back);
}

/** Start instant of a game day (00:00 local). */
export function gameDayStart(dayKey: string): number {
  return zonedToUtc(dayKey, RESET_HOUR);
}

export function nextResetMs(ms: number): number {
  return gameDayStart(addDays(gameDayKey(ms), 1));
}

export function msToReset(ms: number): number {
  return nextResetMs(ms) - ms;
}

export function hhmmToMin(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
}

/** Minutes since local midnight. */
export function localMinutes(ms: number): number {
  const p = zonedParts(ms);
  return p.h * 60 + p.min;
}

/** True between the cut-off and 04:00 the next morning (the "kitchen closed" period). */
export function isAfterCutoff(ms: number, cutoff = '20:00'): boolean {
  const m = localMinutes(ms);
  return m >= hhmmToMin(cutoff) || m < KITCHEN_OPEN_HOUR * 60;
}

export function inWindow(ms: number, window: { start: string; end: string } | [string, string]): boolean {
  const [s, e] = Array.isArray(window) ? window : [window.start, window.end];
  const m = localMinutes(ms);
  return m >= hhmmToMin(s) && m <= hhmmToMin(e);
}

/** The cut-off instant that belongs to the game day of `ms`. */
/** The most recent food cut-off: tonight's, or (before 04:00) last night's, so an overnight fast keeps its start. */
export function cutoffInstant(ms: number, cutoff = '20:00'): number {
  const [h, m] = cutoff.split(':').map(Number);
  const day = localMinutes(ms) < KITCHEN_OPEN_HOUR * 60 ? addDays(localDateKey(ms), -1) : localDateKey(ms);
  return zonedToUtc(day, h, m);
}

export function formatHms(ms: number): string {
  const t = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(t / 3600))}:${pad(Math.floor((t % 3600) / 60))}:${pad(t % 60)}`;
}

export function formatMs(ms: number): string {
  const t = Math.max(0, Math.ceil(ms / 1000));
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
}

export function localHHMM(ms: number): string {
  const p = zonedParts(ms);
  return `${pad(p.h)}:${pad(p.min)}`;
}

export const HOUR_MS = HOUR;
export const DAY_MS = DAY;
