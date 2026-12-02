import { describe, expect, it } from 'vitest';
import { buildHydrationIcs, escapeText, foldLine, reminderTimes } from './ics';
import { reminderDue } from './reminders';

const ics = buildHydrationIcs({ startDate: '2026-12-05', start: '09:00', end: '20:00', everyMin: 90, nowMs: Date.UTC(2026, 11, 5, 4, 0, 0), cupsTarget: 12 });
const lines = ics.split('\r\n');

describe('ICS export (RFC 5545)', () => {
  it('reminder times every 90 min from 09:00 to 20:00', () => {
    expect(reminderTimes('09:00', '20:00', 90)).toEqual(['09:00', '10:30', '12:00', '13:30', '15:00', '16:30', '18:00', '19:30']);
  });
  it('uses CRLF line endings and ends with CRLF', () => {
    expect(ics.endsWith('\r\n')).toBe(true);
    expect(ics.replace(/\r\n/g, '').includes('\n')).toBe(false);
  });
  it('has a single VCALENDAR with VERSION, PRODID and a VTIMEZONE', () => {
    expect(lines[0]).toBe('BEGIN:VCALENDAR');
    expect(lines.filter((l) => l === 'END:VCALENDAR')).toHaveLength(1);
    expect(lines).toContain('VERSION:2.0');
    expect(lines.some((l) => l.startsWith('PRODID:'))).toBe(true);
    expect(lines).toContain('TZID:Indian/Maldives');
  });
  it('one balanced VEVENT per reminder with required properties', () => {
    const begins = lines.filter((l) => l === 'BEGIN:VEVENT').length;
    expect(begins).toBe(8);
    expect(lines.filter((l) => l === 'END:VEVENT').length).toBe(8);
    expect(lines.filter((l) => l.startsWith('UID:')).length).toBe(8);
    expect(new Set(lines.filter((l) => l.startsWith('UID:'))).size).toBe(8);
    expect(lines.filter((l) => /^DTSTAMP:\d{8}T\d{6}Z$/.test(l)).length).toBe(8);
    expect(lines).toContain('DTSTART;TZID=Indian/Maldives:20261205T090000');
    expect(lines.filter((l) => l === 'RRULE:FREQ=DAILY').length).toBe(8);
    expect(lines.filter((l) => l === 'BEGIN:VALARM').length).toBe(8);
  });
  it('no line exceeds 75 octets; long lines fold with a leading space', () => {
    for (const l of lines) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    const long = 'DESCRIPTION:' + 'x'.repeat(200);
    const folded = foldLine(long).split('\r\n');
    expect(folded.length).toBeGreaterThan(2);
    expect(folded.slice(1).every((f) => f.startsWith(' '))).toBe(true);
    expect(folded.map((f, i) => (i ? f.slice(1) : f)).join('')).toBe(long);
  });
  it('escapes text per RFC 5545 and unfolds back to the original', () => {
    expect(escapeText('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne');
    const unfolded = ics.replace(/\r\n /g, '');
    expect(unfolded).toContain("Today's target: 12 cups. Uric acid clears with water.");
  });
});

describe('in-app reminders', () => {
  const s = { start: '09:00', end: '20:00', everyMin: 90 };
  it('due inside the window when behind pace', () => {
    expect(reminderDue(12 * 60, null, s, 1, 12)).toBe(true);
    expect(reminderDue(12 * 60, null, s, 6, 12)).toBe(false);
  });
  it('not outside the window or within 90 min of the last one', () => {
    expect(reminderDue(8 * 60, null, s, 0, 12)).toBe(false);
    expect(reminderDue(21 * 60, null, s, 0, 12)).toBe(false);
    expect(reminderDue(12 * 60, 11 * 60, s, 0, 12)).toBe(false);
  });
});

describe('buildQuestIcs', () => {
  it('one daily event with an alarm per alert', async () => {
    const { buildQuestIcs } = await import('./ics');
    const { QUEST_ALERTS } = await import('./questAlerts');
    const ics = buildQuestIcs({ startDate: '2026-12-02', nowMs: 0, alerts: QUEST_ALERTS });
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(QUEST_ALERTS.length);
    expect(ics).toContain('DTSTART;TZID=Indian/Maldives:20261202T224500');
    expect(ics).toContain('RRULE:FREQ=DAILY');
  });
});
