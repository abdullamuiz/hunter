// When the corner settings handle should be out or tucked away: it comes out when the page scrolls up or reaches
// the top or bottom, tucks into the screen edge while scrolling down, and tucks itself after a few idle seconds
// so it never sits on top of content. The tucked edge tab stays tappable.
export const IDLE_TUCK_MS = 3500;

export type HandleState = 'out' | 'tucked';

export function nextHandleState(prevY: number, y: number, maxY: number, cur: HandleState): HandleState {
  if (y <= 8 || y >= maxY - 8) return 'out';
  if (y - prevY > 4) return 'tucked';
  if (prevY - y > 4) return 'out';
  return cur;
}

/** A drag counts as a pull when it moves at least `min` px up or towards the screen centre (left). */
export const isPull = (dx: number, dy: number, min = 24) => -dx >= min || -dy >= min;
