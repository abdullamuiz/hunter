import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ProfileRepair } from '@/components/ProfileRepair';
import { useHunter } from '@/store/useHunter';
import { freshStore } from './helpers';
import type { OnboardingData } from '@/store/actions/profile';

describe('missing starting numbers', () => {
  beforeEach(async () => { await freshStore('2026-12-05T09:00:00'); });

  it('asks a finished hunter with no numbers to fill them in, then goes away', async () => {
    useHunter.setState({ profile: { ...useHunter.getState().profile, onboardingDone: true, heightCm: NaN, startWeightKg: NaN, goalWeightKg: NaN, startWaistCm: NaN, age: NaN } });
    render(<ProfileRepair />);
    expect(screen.getByText('FINISH YOUR PROFILE')).toBeInTheDocument();
    const save = screen.getByRole('button', { name: 'Save my numbers' });
    expect(save).toBeDisabled();
    for (const [l, v] of [['Height (cm)', '158'], ['Age', '29'], ['Weight (kg)', '70'], ['Waist (cm)', '84'], ['Goal weight (kg)', '58']]) {
      fireEvent.change(screen.getByLabelText(l), { target: { value: v } });
    }
    expect(save).toBeEnabled();
    fireEvent.click(save);
    await waitFor(() => expect(screen.queryByText('FINISH YOUR PROFILE')).toBeNull());
    expect(useHunter.getState().profile).toMatchObject({ heightCm: 158, startWeightKg: 70, startWaistCm: 84, goalWeightKg: 58, age: 29 });
  });

  it('stays hidden for a complete profile and during onboarding', () => {
    useHunter.setState({ profile: { ...useHunter.getState().profile, onboardingDone: false } });
    const { container } = render(<ProfileRepair />);
    expect(container).toBeEmptyDOMElement();
  });

  it('the store refuses to finish onboarding without the numbers', async () => {
    const d = { ...useHunter.getState().profile, heightCm: NaN, baseTests: {} } as unknown as OnboardingData;
    await expect(useHunter.getState().completeOnboarding(d)).rejects.toThrow(/missing/);
    expect(useHunter.getState().profile.onboardingDone).toBeFalsy();
  });
});
