import { afterEach, describe, expect, it } from 'vitest';
import { clearDraft, DRAFT_KEY, loadDraft, saveDraft } from '@/lib/onboardingDraft';
import { isPull, nextHandleState } from '@/lib/edgeHandle';
import type { OnboardingData } from '@/store/actions/profile';

afterEach(() => { localStorage.clear(); sessionStorage.clear(); });

describe('onboarding draft', () => {
  it('round-trips the step and answers, keeping empty numbers empty', () => {
    const d = { hunterName: 'Muiz', heightCm: NaN, startWeightKg: 86 } as unknown as OnboardingData;
    saveDraft('profile', d);
    const x = loadDraft<string>();
    expect(x?.step).toBe('profile');
    expect(x?.d.hunterName).toBe('Muiz');
    expect(Number.isNaN(x?.d.heightCm)).toBe(true);
    expect(x?.d.startWeightKg).toBe(86);
  });

  it('ignores junk and clears on finish', () => {
    localStorage.setItem(DRAFT_KEY, '{oops');
    expect(loadDraft()).toBeNull();
    saveDraft('goal', { hunterName: '' } as unknown as OnboardingData);
    clearDraft();
    expect(loadDraft()).toBeNull();
  });

  it('falls back to the older step-only key', () => {
    sessionStorage.setItem('hp-onboarding-step', 'health');
    expect(loadDraft()?.step).toBe('health');
  });
});

describe('quick settings handle', () => {
  it('tucks while scrolling down, comes out when scrolling up or at the ends', () => {
    expect(nextHandleState(100, 200, 2000, 'out')).toBe('tucked');
    expect(nextHandleState(300, 200, 2000, 'tucked')).toBe('out');
    expect(nextHandleState(100, 0, 2000, 'tucked')).toBe('out');
    expect(nextHandleState(1900, 1996, 2000, 'tucked')).toBe('out');
    expect(nextHandleState(500, 502, 2000, 'tucked')).toBe('tucked');
  });
  it('a pull is a drag up or inwards', () => {
    expect(isPull(-30, 0)).toBe(true);
    expect(isPull(0, -30)).toBe(true);
    expect(isPull(10, 10)).toBe(false);
  });
});
