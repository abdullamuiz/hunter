// Rest-end feedback: vibration, plus a short beep once the user has interacted (autoplay rules).
let ctx: AudioContext | null = null;

export function unlockAudio() {
  try {
    if (!ctx && typeof AudioContext !== 'undefined') ctx = new AudioContext();
    void ctx?.resume();
  } catch {
    ctx = null;
  }
}

export function vibrate(pattern: number | number[] = [200, 100, 200]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* unsupported */
  }
}

export function beep(freq = 880, ms = 180) {
  if (!ctx) return;
  try {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = freq;
    g.gain.value = 0.08;
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + ms / 1000);
  } catch {
    /* ignore */
  }
}

export function restEnded() {
  vibrate();
  beep();
}
