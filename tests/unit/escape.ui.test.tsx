import { beforeEach, describe, expect, it } from 'vitest';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useHunter } from '@/store/useHunter';
import { PenaltyWindow } from '@/components/PenaltyWindow';
import { freshStore, onboarding } from './helpers';

const S = () => useHunter.getState();

describe('Penalty Zone escape shield (RTL)', () => {
  beforeEach(async () => {
    await freshStore('2026-12-05T10:00:00');
    await S().completeOnboarding(onboarding);
  });

  const openZone = () => useHunter.setState({
    today: { ...S().today, penalty: { active: true, done: false, mode: 'walk', reason: 'quest' } },
    game: { ...S().game, streak: 0, lastMiss: { day: '2026-12-04', reason: 'quest', streakBefore: 7, shieldUsed: false, runBefore: 9 }, cleanRun: { count: 0 } },
  });

  it('6 quest days: spend a shield, the Zone closes and the streak comes back', async () => {
    await S().updateSettings({ questDays: [0, 1, 2, 3, 4, 6] });
    openZone();
    render(<PenaltyWindow />);
    const btn = screen.getByRole('button', { name: /Escape · 2\/2 shields/ });
    await act(async () => { fireEvent.click(btn); });
    await waitFor(() => expect(S().today.penalty.escaped).toBe(true));
    expect(S().today.penalty).toMatchObject({ active: false, done: true, escaped: true });
    expect(S().game.streak).toBe(7);
    expect(S().game.cleanRun?.count).toBe(9);
    expect(S().game.escapes?.used).toBe(1);
    expect(S().game.counters.penaltiesSurvived).toBe(0); // no rewards for an escape
  });

  it('3 quest days: no escape shields, only the walk', async () => {
    await S().updateSettings({ questDays: [1, 3, 6] });
    openZone();
    render(<PenaltyWindow />);
    expect(screen.queryByRole('button', { name: /Escape ·/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Enter the Penalty Zone' })).toBeInTheDocument();
  });

  it('off-plan logs never cost XP; they undo only the on-plan claim', async () => {
    const xp = S().game.totalXp;
    await S().setOffPlan(true);
    expect(S().today.offPlan).toBe(true);
    expect(S().game.totalXp).toBe(xp);
    await S().setOffPlan(false);
    expect(S().today.offPlan).toBeUndefined();
  });
});
