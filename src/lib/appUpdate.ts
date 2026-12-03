// App updates: how often to look for a new version, and a note carried across the reload so the
// freshly loaded app can say "Updated".
export const CHECK_EVERY_MS = 60 * 60 * 1000; // hourly while the app stays open
export const UPDATED_KEY = 'hp-just-updated';

/** Ask the service worker to look for a new version now (no-op offline or without a registration). */
export async function checkForUpdate(reg: Pick<ServiceWorkerRegistration, 'update'> | undefined, online = navigator.onLine) {
  if (!reg || !online) return false;
  try { await reg.update(); return true; } catch { return false; }
}

/** Look for updates hourly and whenever the app comes back to the foreground. Returns a stop function. */
export function watchForUpdates(reg: Pick<ServiceWorkerRegistration, 'update'> | undefined, every = CHECK_EVERY_MS) {
  if (!reg) return () => {};
  const t = setInterval(() => void checkForUpdate(reg), every);
  const onVis = () => { if (document.visibilityState === 'visible') void checkForUpdate(reg); };
  document.addEventListener('visibilitychange', onVis);
  return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVis); };
}

export function markUpdating() { try { sessionStorage.setItem(UPDATED_KEY, '1'); } catch { /* ignore */ } }

/** True once, on the first load after the user tapped Update. */
export function takeJustUpdated(): boolean {
  try {
    const v = sessionStorage.getItem(UPDATED_KEY) === '1';
    sessionStorage.removeItem(UPDATED_KEY);
    return v;
  } catch { return false; }
}
