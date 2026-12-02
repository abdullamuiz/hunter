// Screen wake lock while inside a gate. Rejection is tolerated (unsupported, low battery, background).
type Sentinel = { release: () => Promise<void> };
let sentinel: Sentinel | null = null;

export async function acquireWakeLock(): Promise<boolean> {
  try {
    const wl = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<Sentinel> } }).wakeLock;
    if (!wl) return false;
    sentinel = await wl.request('screen');
    return true;
  } catch {
    return false;
  }
}

export async function releaseWakeLock(): Promise<void> {
  try {
    await sentinel?.release();
  } catch {
    /* ignore */
  }
  sentinel = null;
}
