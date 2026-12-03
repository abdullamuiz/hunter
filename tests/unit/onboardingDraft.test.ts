import { afterEach, describe, expect, it } from 'vitest';
import { clearDraft, DRAFT_KEY, loadDraft, saveDraft } from '@/lib/onboardingDraft';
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
