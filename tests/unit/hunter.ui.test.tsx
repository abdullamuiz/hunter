import { beforeEach, describe, expect, it } from 'vitest';
import { act, render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { useHunter } from '@/store/useHunter';
import { HunterScreen } from '@/screens/Hunter';
import { ShopScreen } from '@/screens/Shop';
import { OverlayHost } from '@/components/Overlay';
import { freshStore, onboarding } from './helpers';

const S = () => useHunter.getState();
const click = async (el: HTMLElement) => { await act(async () => { fireEvent.click(el); }); };

describe('Hunter tab & Shop (RTL)', () => {
  beforeEach(async () => {
    await freshStore('2026-12-05T09:00:00');
    await S().completeOnboarding(onboarding);
  });

  it('allocates stat points into focus and disables + at zero', async () => {
    useHunter.setState({ game: { ...S().game, statPoints: 2 } });
    render(<HunterScreen />);
    await click(screen.getByRole('button', { name: 'Add a point to Vitality' }));
    await waitFor(() => expect(S().game.focus.VIT).toBe(1));
    await click(screen.getByRole('button', { name: 'Add a point to Strength' }));
    await waitFor(() => expect(S().game.statPoints).toBe(0));
    expect(screen.getByRole('button', { name: 'Add a point to Agility' })).toBeDisabled();
    expect(screen.getByLabelText('0 stat points available')).toBeInTheDocument();
  });

  it('shop: buys with gold, enforces the shield cap and never offers stats', async () => {
    useHunter.setState({ game: { ...S().game, gold: 1300, shields: 1 } });
    render(<ShopScreen />);
    expect(screen.queryByText(/stat point/i)).toBeNull();
    await click(screen.getByRole('button', { name: 'Buy Streak Shield for 600 gold' }));
    await waitFor(() => expect(S().game.gold).toBe(700));
    // 1 held + 1 in inventory = cap of 2
    expect(await screen.findByRole('button', { name: 'Buy Streak Shield for 600 gold' })).toBeDisabled();
    expect(screen.getByText(/Shields full \(max 2\)/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Buy Rest Day Pass for 800 gold' })).toBeDisabled(); // not enough gold
  });

  it('shop: custom real reward → buy → claimed in real life', async () => {
    useHunter.setState({ game: { ...S().game, gold: 3000 } });
    render(<ShopScreen />);
    fireEvent.change(screen.getByLabelText('Reward name'), { target: { value: 'Gym shorts' } });
    fireEvent.change(screen.getByLabelText('Gold cost'), { target: { value: '900' } });
    await click(screen.getByRole('button', { name: 'Add' }));
    await click(await screen.findByRole('button', { name: 'Buy Gym shorts for 900 gold' }));
    await click(await screen.findByRole('button', { name: 'Claimed in real life' }));
    await waitFor(() => expect(S().inventory.find((i) => i.name === 'Gym shorts')?.realLifeClaimedAt).toBeDefined());
  });

  it('a body log that meets every D requirement triggers the Re-Assessment overlay', async () => {
    useHunter.setState({ game: { ...S().game, streak: 14, bestStreak: 14, phase: 2 } });
    render(<><HunterScreen /><OverlayHost /></>);
    fireEvent.change(screen.getByLabelText('Weight (kg)'), { target: { value: '81.5' } });
    await click(screen.getByRole('button', { name: 'Log body entry' }));
    // The First Kilo and two streak side bosses fall first; the rank overlay comes after them.
    expect(await screen.findByText('BOSS DEFEATED')).toBeInTheDocument();
    for (let i = 0; i < 6 && !screen.queryByText('RANK D'); i++) await click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByText('RANK D')).toBeInTheDocument();
    expect(S().game.rank).toBe('D');
    const path = screen.getByLabelText('RANK PATH');
    expect(within(path).getByText('YOU')).toBeInTheDocument();
  });
});
