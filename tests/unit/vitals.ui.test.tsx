import { beforeEach, describe, expect, it } from 'vitest';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useHunter } from '@/store/useHunter';
import { VitalsPanel as VitalsScreen } from '@/components/vitals/VitalsPanel';
import { Header } from '@/components/Header';
import { freshStore, onboarding } from './helpers';

const S = () => useHunter.getState();

describe('Vitals tab (RTL)', () => {
  beforeEach(async () => {
    await freshStore('2026-12-05T10:00:00');
    await S().completeOnboarding(onboarding);
  });

  it('logs cups and shows HYDRATED on the header after the target before 17:00', async () => {
    render(<><Header /><VitalsScreen /></>);
    const add = screen.getByRole('button', { name: /\+ Cup \(250 ml\)/ });
    for (let i = 0; i < 12; i++) await act(async () => { fireEvent.click(add); await waitFor(() => expect(S().today.cups).toBe(i + 1)); });
    expect(await screen.findByText(/TARGET HIT · BUFF HYDRATED/)).toBeInTheDocument();
    expect(screen.getByText(/Shadow Hunter · Rank E · HYDRATED/)).toBeInTheDocument();
  });

  it('training / rest toggle changes the target', async () => {
    render(<VitalsScreen />);
    expect(screen.getByText(/\/ 12 cups/)).toBeInTheDocument();
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Rest day · 10/ })); });
    expect(await screen.findByText(/\/ 10 cups/)).toBeInTheDocument();
  });
});
