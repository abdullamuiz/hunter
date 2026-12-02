import { beforeEach, describe, expect, it } from 'vitest';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useHunter } from '@/store/useHunter';
import { QuestScreen } from '@/screens/Quest';
import { OverlayHost } from '@/components/Overlay';
import { StealthCard } from '@/components/StealthCard';
import { advance, fillDailyQuest, freshStore, onboarding, setTime } from './helpers';

const S = () => useHunter.getState();
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function renderQuest() {
  return render(<><QuestScreen /><OverlayHost /></>);
}

describe('Quest tab (RTL)', () => {
  beforeEach(async () => {
    await freshStore('2026-12-05T09:00:00');
    await S().completeOnboarding(onboarding);
  });

  it('claim flow: counters → claim → Quest Complete overlay with loot', async () => {
    renderQuest();
    const claim = screen.getByRole('button', { name: /Complete all to claim/ });
    expect(claim).toBeDisabled();
    fireEvent.click(screen.getAllByRole('button', { name: /Add 5 reps to Incline push-ups/ })[0]);
    await waitFor(() => expect(S().today.dailyQuest.push).toBe(5));
    await act(async () => { await fillDailyQuest(); });
    const ready = await screen.findByRole('button', { name: /Claim rewards/ });
    await act(async () => { fireEvent.click(ready); });
    await screen.findByText('CLEARED');
    expect(screen.getAllByText('[LOOT]').length).toBeGreaterThan(0);
    expect(screen.getByText(/\+3 stat points/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByRole('button', { name: /Claimed ✓/ })).toBeDisabled();
  });

  it('penalty locks the claim, then unlocks after surviving 15 minutes', async () => {
    setTime('2026-12-06T09:00:00');
    await act(async () => { await S().tick(); });
    renderQuest();
    expect(screen.getByText('PENALTY QUEST')).toBeInTheDocument();
    await act(async () => { await fillDailyQuest(); });
    expect(await screen.findByRole('button', { name: /Locked — survive the Penalty Zone/ })).toBeDisabled();
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Enter the Penalty Zone' })); });
    expect(await screen.findByRole('button', { name: /Keep moving/ })).toBeDisabled();
    advance(15 * 60_000);
    await act(async () => { await wait(1100); });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /I survived/ })); });
    await screen.findByText('SURVIVED');
    expect(await screen.findByRole('button', { name: /Claim rewards/ })).toBeEnabled();
  });

  it('fasting water gate: stage XP waits for 4 cups during the fast', async () => {
    setTime('2026-12-05T20:30:00');
    await act(async () => { await S().tick(); });
    setTime('2026-12-06T09:00:00');
    await act(async () => { await S().tick(); });
    const { rerender } = render(<StealthCard />);
    expect(screen.getByLabelText('Stealth I: waiting for water')).toBeInTheDocument();
    await act(async () => { for (let i = 0; i < 4; i++) await S().addCup(); });
    rerender(<StealthCard />);
    expect(screen.getByLabelText('Stealth I: earned')).toBeInTheDocument();
    expect(screen.getByLabelText('Water during fast')).toHaveTextContent('4 / 4');
  });

  it('journal grants +25 XP only once per day', async () => {
    renderQuest();
    fireEvent.click(screen.getByRole('button', { name: 'Open journal' }));
    const xp0 = S().game.totalXp;
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Save · \+25 XP/ })); });
    await waitFor(() => expect(S().game.totalXp).toBe(xp0 + 25));
    await act(async () => { fireEvent.click(await screen.findByRole('button', { name: 'Update' })); });
    await wait(50);
    expect(S().game.totalXp).toBe(xp0 + 25);
    expect(S().game.counters.journals).toBe(1);
  });
});
