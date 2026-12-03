import { beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { OnboardingScreen } from '@/screens/Onboarding';
import { useCloud } from '@/cloud/state';
import { freshStore } from './helpers';
import { useHunter } from '@/store/useHunter';
import { saveDraft } from '@/lib/onboardingDraft';
import { emptySurvey, type SurveyAnswers } from '@/engine/survey';
import type { OnboardingData } from '@/store/actions/profile';

// Answers for every survey page (only "is it answered" matters for moving on).
const ANSWERED = Object.fromEntries(['mainGoal', 'build', 'dream', 'pattern', 'bestShape', 'exercise', 'walks', 'stairs', 'flex', 'day', 'work', 'minutes',
  'energy', 'sleep', 'water', 'breakfast', 'lunch', 'dinner', 'diet'].map((k) => [k, 'x'])) as unknown as Partial<SurveyAnswers>;
const NUMBERS = { heightCm: 165, startWeightKg: 80, goalWeightKg: 65, startWaistCm: 90, age: 30 };

/** Resume onboarding at `step` with the earlier pages answered (as a real hunter who got there would have). */
function resumeAt(step: string, extra: Partial<OnboardingData> = {}) {
  const p = useHunter.getState().profile;
  saveDraft(step, { ...p, heightCm: NaN, startWeightKg: NaN, goalWeightKg: NaN, startWaistCm: NaN, age: NaN,
    baseTests: { push: 0, pull: 0, squat: 0, hinge: 0, core: 0 }, survey: { ...emptySurvey(), ...ANSWERED }, ...extra } as unknown as OnboardingData);
}

describe('onboarding', () => {
  beforeEach(async () => {
    sessionStorage.clear(); localStorage.clear();
    useCloud.setState({ user: null });
    await freshStore('2026-12-05T09:00:00');
  });

  it('remembers the step after a remount (Google sign-in return)', () => {
    render(<OnboardingScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Continue as guest' }));
    expect(screen.getByText('CHOOSE YOUR HUNTER')).toBeInTheDocument();
    cleanup();
    render(<OnboardingScreen />);
    expect(screen.getByText('CHOOSE YOUR HUNTER')).toBeInTheDocument();
  });

  it('keeps answers and the page after the app is closed, and starts each page at the top', () => {
    const scroll = window.scrollTo; const calls: unknown[] = [];
    window.scrollTo = ((...a: unknown[]) => { calls.push(a); }) as typeof window.scrollTo;
    render(<OnboardingScreen />);
    fireEvent.change(screen.getByLabelText('Hunter name'), { target: { value: 'Muiz' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue as guest' }));
    fireEvent.click(screen.getByRole('radio', { name: /Female/ }));
    expect(calls.length).toBe(1);
    cleanup(); sessionStorage.clear(); // a killed app loses the tab session; the draft lives on in localStorage
    render(<OnboardingScreen />);
    expect(screen.getByText('CHOOSE YOUR HUNTER')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Female/ })).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByLabelText('Hunter name')).toHaveValue('Muiz');
    window.scrollTo = scroll;
  });

  it('moves past registration once signed in, and Back still works', async () => {
    render(<OnboardingScreen />);
    await act(async () => { useCloud.setState({ user: { uid: 'u1', name: 'Muiz' } }); });
    expect(await screen.findByText('CHOOSE YOUR HUNTER')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText('SYSTEM ALERT')).toBeInTheDocument();
  });

  it('picks a hunter visually and explains fields on demand', () => {
    sessionStorage.setItem('hp-onboarding-step', 'sex');
    render(<OnboardingScreen />);
    fireEvent.click(screen.getByRole('radio', { name: /Female/ }));
    expect(screen.getByRole('radio', { name: /Female/ })).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByText('YOUR GOAL')).toBeInTheDocument();
    cleanup(); localStorage.clear();
    resumeAt('profile');
    render(<OnboardingScreen />);
    expect(screen.getByLabelText('Height (cm)')).toHaveValue(null); // a new hunter starts with empty fields
    fireEvent.change(screen.getByLabelText('Height (cm)'), { target: { value: '165' } });
    fireEvent.change(screen.getByLabelText('Weight (kg)'), { target: { value: '80' } });
    const info = screen.getByRole('button', { name: 'How to set waist (cm)' });
    expect(info).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(info);
    expect(screen.getByText(/belly button/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /Recomposition/ }));
    expect(screen.getByRole('radio', { name: /Recomposition/ })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: /Fat loss/ })).toHaveTextContent('Suggested for you');
  });

  it('health check shows what each flag changes and asks for clearance', () => {
    resumeAt('health', NUMBERS);
    render(<OnboardingScreen />);
    fireEvent.click(screen.getByRole('switch', { name: /Chest pain on effort/ }));
    expect(screen.getByText(/stop rule shows on every gate/i)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/doctor/);
    fireEvent.click(screen.getByRole('switch', { name: /Diabetes/ }));
    expect(screen.getByText(/Stealth Mode fasting off/)).toBeInTheDocument();
  });

  it('the survey needs a main goal before Continue', () => {
    sessionStorage.setItem('hp-onboarding-step', 'goal');
    render(<OnboardingScreen />);
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
    fireEvent.click(screen.getByRole('radio', { name: /Lose weight/ }));
    expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByText('YOUR BODY')).toBeInTheDocument();
  });

  it('life stage: after a birth she must confirm the safety rules; clearance and months are asked', () => {
    useHunter.setState({ profile: { ...useHunter.getState().profile, sex: 'female' } });
    resumeAt('lifeStage', { sex: 'female', survey: { ...emptySurvey(), ...ANSWERED } });
    render(<OnboardingScreen />);
    expect(screen.getByText('LIFE STAGE')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /I have given birth/ }));
    expect(screen.getByLabelText('Months since you gave birth')).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: /cleared you to exercise/ })).toBeInTheDocument();
    expect(screen.getByText(/under 6 weeks/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
    fireEvent.click(screen.getByRole('switch', { name: /follow my doctor/ }));
    expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled();
  });

  it('a saved step that no longer applies goes to the nearest step, not the start', () => {
    resumeAt('lifeStage', { sex: 'male' }); // a male hunter has no Life stage page
    render(<OnboardingScreen />);
    expect(screen.getByText('PROFILE')).toBeInTheDocument();
  });

  it('never resumes past a page whose answers were lost (an old build lost them on reload)', () => {
    sessionStorage.setItem('hp-onboarding-step', 'ready'); // step remembered, answers gone
    render(<OnboardingScreen />);
    expect(screen.getByText('YOUR GOAL')).toBeInTheDocument();
    cleanup(); localStorage.clear(); sessionStorage.clear();
    resumeAt('ready'); // survey answered, but no height/weight/waist
    render(<OnboardingScreen />);
    expect(screen.getByText('PROFILE')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
  });
});
