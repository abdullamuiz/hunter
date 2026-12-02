import { defaultRng, type Rng } from '@/engine/loot';

let nowFn: () => number = () => Date.now();
let rngFn: Rng = defaultRng;

/** Injectable clock and RNG so stores are testable with fake time and seeded loot. */
export const now = () => nowFn();
export const rng: Rng = () => rngFn();
export function setClock(fn: () => number) { nowFn = fn; }
export function setRng(fn: Rng) { rngFn = fn; }
export function resetClock() { nowFn = () => Date.now(); rngFn = defaultRng; }
