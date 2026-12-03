import { describe, expect, it } from 'vitest';
import {
  addDays, cutoffInstant, diffDays, formatHms, gameDayKey, gameDayStart, hhmmToMin, inWindow, isAfterCutoff, localMinutes,
  msToReset, nextResetMs, weekKey, weekKeyOfDay, weekdayOfKey, zonedToUtc,
} from './time';

// Maldives is UTC+5: 04:00 local = 23:00 UTC the previous day.
const mv = (iso: string) => Date.parse(iso + '+05:00');

describe('time', () => {
  it('23:59 belongs to the day, 00:00 starts the next one', () => {
    expect(gameDayKey(mv('2026-12-02T23:59:59'))).toBe('2026-12-02');
    expect(gameDayKey(mv('2026-12-03T00:00:00'))).toBe('2026-12-03');
    expect(gameDayKey(mv('2026-12-03T03:59:59'))).toBe('2026-12-03');
  });
  it('late evening stays on the same game day', () => {
    expect(gameDayKey(mv('2026-12-02T23:30:00'))).toBe('2026-12-02');
  });
  it('zonedToUtc round-trips the local clock', () => {
    expect(zonedToUtc('2026-12-02', 4)).toBe(mv('2026-12-02T04:00:00'));
    expect(gameDayStart('2026-12-02')).toBe(mv('2026-12-02T00:00:00'));
  });
  it('next reset and countdown', () => {
    const now = mv('2026-12-02T22:00:00');
    expect(nextResetMs(now)).toBe(mv('2026-12-03T00:00:00'));
    expect(msToReset(now)).toBe(2 * 3600_000);
  });
  it('addDays / diffDays cross month boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(diffDays('2027-01-02', '2026-12-30')).toBe(3);
  });
  it('weeks start on Saturday', () => {
    expect(weekdayOfKey('2026-12-05')).toBe(6);
    expect(weekKeyOfDay('2026-12-05')).toBe('2026-12-05');
    expect(weekKeyOfDay('2026-12-11')).toBe('2026-12-05'); // Friday
    expect(weekKeyOfDay('2026-12-12')).toBe('2026-12-12');
  });
  it('Friday 23:59 is still last week; Saturday 00:00 starts the new one', () => {
    expect(weekKey(mv('2026-12-11T23:59:00'))).toBe('2026-12-05');
    expect(weekKey(mv('2026-12-12T00:00:00'))).toBe('2026-12-12');
  });
  it('cut-off and eating window helpers', () => {
    expect(hhmmToMin('20:00')).toBe(1200);
    expect(localMinutes(mv('2026-12-02T13:15:00'))).toBe(795);
    expect(isAfterCutoff(mv('2026-12-02T20:01:00'))).toBe(true);
    expect(isAfterCutoff(mv('2026-12-03T02:00:00'))).toBe(true);
    expect(isAfterCutoff(mv('2026-12-02T19:59:00'))).toBe(false);
    expect(inWindow(mv('2026-12-02T13:00:00'), { start: '12:30', end: '14:00' })).toBe(true);
    expect(inWindow(mv('2026-12-02T14:30:00'), ['12:30', '14:00'])).toBe(false);
  });
  it('cut-off instant belongs to the game day', () => {
    expect(cutoffInstant(mv('2026-12-03T01:00:00'))).toBe(mv('2026-12-02T20:00:00'));
  });
  it('formats countdowns', () => {
    expect(formatHms(3_723_000)).toBe('01:02:03');
  });
});
