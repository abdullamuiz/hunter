import { beforeEach, describe, expect, it } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';
import { useHunter } from '@/store/useHunter';
import { GuildScreen } from '@/screens/Guild';
import { parsePath } from '@/lib/router';
import { raidBossFor } from '@/engine/guild';
import { fillDailyQuest, freshStore, onboarding } from './helpers';

const S = () => useHunter.getState();

describe('Guild tab without cloud (demo guild)', () => {
  beforeEach(async () => {
    await freshStore('2026-12-05T21:00:00');
    await S().completeOnboarding(onboarding);
  });

  it('renders the clearly labelled demo guild with my real numbers', async () => {
    await act(async () => { await fillDailyQuest(); await S().claimDailyQuest(); });
    render(<GuildScreen />);
    expect(screen.getByText('DEMO')).toBeInTheDocument();
    expect(screen.getByText(/Sample friends below/)).toBeInTheDocument();
    expect(screen.getByText('Reef Raiders')).toBeInTheDocument();
    expect(screen.getByText(raidBossFor('2026-12-05').name)).toBeInTheDocument();
    expect(raidBossFor('2026-12-05').id).toBe('kandu_leviathan');
    expect(screen.getByText('Your damage 10')).toBeInTheDocument(); // Daily Quest claimed = 10
    expect(screen.getByText(/No weight boards — ever/)).toBeInTheDocument();
    expect(screen.getByText('YOU')).toBeInTheDocument();
  });

  it('leaderboard tabs and one reaction per post', async () => {
    render(<GuildScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Streak' }));
    expect(screen.getByRole('button', { name: 'Streak' })).toHaveAttribute('aria-pressed', 'true');
    const fire = screen.getAllByRole('button', { name: 'React 🔥' })[0];
    fireEvent.click(fire);
    expect(fire).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getAllByRole('button', { name: 'React ⚔️' })[0]);
    expect(fire).toHaveAttribute('aria-pressed', 'false');
  });

  it('nudges unclaimed members once (after 20:00)', () => {
    render(<GuildScreen />);
    const n = screen.getByRole('button', { name: 'Nudge Ali' });
    fireEvent.click(n);
    expect(n).toBeDisabled();
  });

  it('/join/:code deep link routes to the Guild tab with the code', () => {
    expect(parsePath('/join/reef7q')).toEqual({ screen: 'guild', joinCode: 'REEF7Q' });
    expect(parsePath('/join/abc')).toEqual({ screen: 'quest' });
    render(<GuildScreen joinCode="REEF7Q" />);
    expect(screen.getByText('Invite code REEF7Q received.')).toBeInTheDocument();
  });
});
