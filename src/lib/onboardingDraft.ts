// Onboarding draft: the current step and every answer so far, kept on this device (localStorage) so a hunter
// who leaves the app half-way (closes the tab, the phone kills the installed app, Google sign-in redirect)
// comes back to the same page with their answers still filled in. Cleared when onboarding completes.
import type { OnboardingData } from '@/store/actions/profile';

export const DRAFT_KEY = 'hp-onboarding-draft';
const LEGACY_STEP_KEY = 'hp-onboarding-step';
const V = 1;
const NAN = '__nan__';

export interface Draft<S extends string = string> { v: number; step: S; d: OnboardingData; at: number }

// Empty number fields are NaN, which JSON would turn into null; keep them as NaN.
const replacer = (_k: string, x: unknown) => (typeof x === 'number' && !Number.isFinite(x) ? NAN : x);
const reviver = (_k: string, x: unknown) => (x === NAN ? NaN : x);

export function saveDraft<S extends string>(step: S, d: OnboardingData) {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ v: V, step, d, at: Date.now() }, replacer)); } catch { /* storage full or private mode */ }
}

export function loadDraft<S extends string>(): Draft<S> | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) {
      const x = JSON.parse(raw, reviver) as Draft<S>;
      if (x && x.v === V && typeof x.step === 'string' && x.d && typeof x.d === 'object') return x;
    }
    // Older builds kept only the step, for this tab.
    const step = sessionStorage.getItem(LEGACY_STEP_KEY);
    return step ? ({ v: V, step: step as S, d: null as unknown as OnboardingData, at: 0 }) : null;
  } catch { return null; }
}

export function clearDraft() {
  try { localStorage.removeItem(DRAFT_KEY); sessionStorage.removeItem(LEGACY_STEP_KEY); } catch { /* ignore */ }
}
