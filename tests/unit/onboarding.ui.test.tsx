import { beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { OnboardingScreen } from '@/screens/Onboarding';
import { useCloud } from '@/cloud/state';
import { freshStore } from './helpers';

describe('onboarding survives a reload (Google sign-in return)', () => {
  beforeEach(async () => {
    sessionStorage.clear();
    useCloud.setState({ user: null });
    await freshStore('2026-12-05T09:00:00');
  });

  it('remembers the step after a remount', () => {
    render(<OnboardingScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByText('HUNTER REGISTRATION')).toBeInTheDocument();
    cleanup();
    render(<OnboardingScreen />);
    expect(screen.getByText('HUNTER REGISTRATION')).toBeInTheDocument();
  });

  it('moves past registration once signed in', async () => {
    sessionStorage.setItem('hp-onboarding-step', '1');
    render(<OnboardingScreen />);
    await act(async () => { useCloud.setState({ user: { uid: 'u1', name: 'Muiz' } }); });
    expect(await screen.findByText('PROFILE')).toBeInTheDocument();
  });
});
