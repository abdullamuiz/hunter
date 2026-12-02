// RFC 5545 calendar export: daily recurring hydration reminders in the Indian/Maldives zone.
import { hhmmToMin } from '@/engine/time';

const pad = (n: number) => String(n).padStart(2, '0');

export function reminderTimes(start: string, end: string, everyMin: number): string[] {
  const out: string[] = [];
  for (let m = hhmmToMin(start); m <= hhmmToMin(end); m += everyMin) out.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
  return out;
}

/** Fold lines longer than 75 octets (RFC 5545 §3.1). */
export function foldLine(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const parts: string[] = [];
  let cur = '';
  let curLen = 0;
  for (const ch of line) {
    const l = new TextEncoder().encode(ch).length;
    const limit = parts.length === 0 ? 75 : 74;
    if (curLen + l > limit) {
      parts.push(cur);
      cur = '';
      curLen = 0;
    }
    cur += ch;
    curLen += l;
  }
  parts.push(cur);
  return parts.join('\r\n ');
}

export const escapeText = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

function utcStamp(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

export interface IcsOpts { startDate: string; start: string; end: string; everyMin: number; nowMs: number; cupsTarget: number }

export function buildHydrationIcs(o: IcsOpts): string {
  const date = o.startDate.replace(/-/g, '');
  const L = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hunter Protocol//Hydration Reminders//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE', 'TZID:Indian/Maldives', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0500', 'TZOFFSETTO:+0500', 'TZNAME:MVT', 'END:STANDARD', 'END:VTIMEZONE',
  ];
  for (const t of reminderTimes(o.start, o.end, o.everyMin)) {
    const hm = t.replace(':', '');
    L.push(
      'BEGIN:VEVENT',
      `UID:hydration-${hm}@hunter-protocol`,
      `DTSTAMP:${utcStamp(o.nowMs)}`,
      `DTSTART;TZID=Indian/Maldives:${date}T${hm}00`,
      'DURATION:PT5M',
      'RRULE:FREQ=DAILY',
      `SUMMARY:${escapeText('[SYSTEM] Drink a cup of water')}`,
      `DESCRIPTION:${escapeText(`Hunter Protocol hydration check. Today's target: ${o.cupsTarget} cups. Uric acid clears with water.`)}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText('Drink a cup of water')}`, 'TRIGGER:PT0M', 'END:VALARM',
      'END:VEVENT',
    );
  }
  L.push('END:VCALENDAR');
  return L.map(foldLine).join('\r\n') + '\r\n';
}

/** Daily Quest countdown alarms (fixed times; the calendar cannot know if the quest is already claimed). */
export function buildQuestIcs(o: { startDate: string; nowMs: number; alerts: { id: string; at: string; title: string; body: string }[] }): string {
  const date = o.startDate.replace(/-/g, '');
  const L = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hunter Protocol//Daily Quest Alarms//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE', 'TZID:Indian/Maldives', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0500', 'TZOFFSETTO:+0500', 'TZNAME:MVT', 'END:STANDARD', 'END:VTIMEZONE',
  ];
  for (const a of o.alerts) {
    L.push(
      'BEGIN:VEVENT', `UID:quest-${a.id}@hunter-protocol`, `DTSTAMP:${utcStamp(o.nowMs)}`,
      `DTSTART;TZID=Indian/Maldives:${date}T${a.at.replace(':', '')}00`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY',
      `SUMMARY:${escapeText(a.title)}`, `DESCRIPTION:${escapeText(`${a.body} Skip it if the quest is already claimed.`)}`, 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(a.title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT',
    );
  }
  L.push('END:VCALENDAR');
  return L.map(foldLine).join('\r\n') + '\r\n';
}

export function downloadText(filename: string, text: string, mime = 'text/calendar') {
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
