import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { useHunter } from '@/store/useHunter';
import { MarksWindow } from '@/components/MarksWindow';
import { useZoneTheme } from '@/components/QuestAlerts';
import { freshStore, onboarding } from './helpers';

const S = () => useHunter.getState();
const mark = (count: number, sealed = 0) =>
  act(() => useHunter.setState((st) => ({ game: { ...st.game, marks: { count, redemption: 1, sealed: sealed ? [{ gold: sealed, day: st.today.date }] : [] } } })));

function Themed() { useZoneTheme(); return null; }

describe('Penalty Marks UI', () => {
  beforeEach(async () => {
    await freshStore('2026-12-05T09:00:00');
    await S().completeOnboarding(onboarding);
  });

  it('hidden with no marks; shows marks, sealed gold and redemption when marked', async () => {
    const { container } = render(<MarksWindow />);
    expect(container.textContent).toBe('');
    mark(2, 140);
    expect(screen.getByRole('img', { name: '2 of 3 penalty marks' })).toBeTruthy();
    expect(screen.getByText(/140 gold/)).toBeTruthy();
    expect(screen.getByText(/1 \/ 3/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    await screen.findByRole('button', { name: /Moving/ });
  });

  it('turns the app crimson in the Penalty Zone and marks it while marked', () => {
    render(<Themed />);
    expect(document.documentElement.dataset.zone).toBeUndefined();
    mark(1);
    expect(document.documentElement.dataset.zone).toBe('marked');
    act(() => useHunter.setState((st) => ({ today: { ...st.today, penalty: { ...st.today.penalty, active: true, done: false } } })));
    expect(document.documentElement.dataset.zone).toBe('penalty');
  });
});
