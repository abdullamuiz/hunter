import { hhmmToMin } from '@/engine/time';

/** A hydration reminder is due when inside the window, at least `everyMin` since the last one, and behind pace. */
export function reminderDue(nowMin: number, lastShownMin: number | null, s: { start: string; end: string; everyMin: number }, cups: number, target: number): boolean {
  const a = hhmmToMin(s.start), b = hhmmToMin(s.end);
  if (nowMin < a || nowMin > b) return false;
  if (lastShownMin !== null && nowMin - lastShownMin < s.everyMin) return false;
  const expected = Math.ceil(((nowMin - a) / (b - a)) * target);
  return cups < Math.max(1, expected);
}

export async function requestNotifications(): Promise<boolean> {
  if (typeof Notification === 'undefined') return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  return (await Notification.requestPermission()) === 'granted';
}

export function notify(title: string, body: string) {
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') new Notification(title, { body, icon: '/icon-192.png', tag: 'hydration' });
  } catch {
    /* some browsers only allow notifications from a service worker */
  }
}
