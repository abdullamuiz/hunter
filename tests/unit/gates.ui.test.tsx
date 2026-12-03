import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';
import { useHunter } from '@/store/useHunter';
import { GatesScreen } from '@/screens/Gates';
import { OverlayHost } from '@/components/Overlay';
import { advance, freshStore, onboarding, until } from './helpers';

const S = () => useHunter.getState();
const click = async (el: HTMLElement) => { await act(async () => { fireEvent.click(el); }); };

function ui() {
  return render(<><GatesScreen /><OverlayHost /></>);
}

describe('Gates & session (RTL, fake timers)', () => {
  beforeEach(async () => {
    await freshStore('2026-12-05T09:00:00'); // Saturday = training day
    await S().completeOnboarding(onboarding);
    useHunter.setState({ game: { ...S().game, gatesUnlocked: true } }); // earned (14 kept days + 1,500 XP)
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  });
  afterEach(() => vi.useRealTimers());

  it('a new hunter sees the Gates sealed with progress toward the unlock', () => {
    useHunter.setState({ game: { ...S().game, gatesUnlocked: false, totalXp: 300, cleanRun: { count: 5 } } });
    ui();
    expect(screen.getByText('GATES SEALED')).toBeInTheDocument();
    expect(screen.getByText(/Days kept in a row · 5 \/ 14/)).toBeInTheDocument();
    expect(screen.getByText(/XP · 300 \/ 1,500/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Enter Artificial Beach Gate' })).toBeNull();
  });

  it('lists gates with sealed states', () => {
    ui();
    expect(screen.getByLabelText('Artificial Beach Gate: open')).toBeInTheDocument();
    expect(screen.getByLabelText('Villimalé Gate: SEALED')).toBeInTheDocument();
    expect(screen.getByLabelText('Fuvahmulah Red Gate: SEALED')).toBeInTheDocument();
  });

  it('completes a full E-gate session: warm-up, every set with rest countdowns, finisher, clear', async () => {
    ui();
    await click(screen.getByRole('button', { name: 'Enter Artificial Beach Gate' }));
    expect(await screen.findByText('GATE · E-RANK')).toBeInTheDocument();
    for (const box of screen.getAllByRole('checkbox').filter((b) => b.closest('[aria-label="warmup"]'))) await click(box);
    await until(() => !!S().activeRun?.warmupDone);
    const run = S().activeRun!;
    expect(run.missions).toHaveLength(5);
    let first = true;
    for (let guard = 0; guard < 30 && S().activeRun && S().activeRun!.logs.some((l, i) => l.length < S().activeRun!.missions[i].sets); guard++) {
      await click(screen.getByRole('button', { name: 'Log set' }));
      const r = S().activeRun!;
      if (r.restUntil !== undefined) {
        expect(screen.getByRole('button', { name: 'Log set' })).toBeDisabled();
        if (first) {
          // Let the rest countdown run out on the (fake) clock.
          first = false;
          expect(screen.getByRole('timer', { name: 'Rest countdown' })).toHaveTextContent(/01:30|01:29/);
          advance(90_000);
          await act(async () => { vi.advanceTimersByTime(600); });
          expect(screen.getByRole('timer', { name: 'Work' })).toHaveTextContent('GO');
        } else {
          await click(screen.getByRole('button', { name: 'Skip rest' }));
        }
      }
    }
    await click(screen.getByRole('checkbox', { name: /Finisher/ }));
    await click(screen.getByRole('button', { name: 'Clear the gate' }));
    expect(await screen.findByText('GATE CLEARED')).toBeInTheDocument();
    await until(() => !S().activeRun && S().game.counters.gates === 1);
    expect(S().today.gatesRewarded).toContain('g_e_artificial_beach');
    expect(S().today.dailyQuest.walk).toBe(1.5); // 15 min finisher ≈ 1.5 km toward the Daily Quest
  });

  it('Red Gate disables skip rest and leave, but keeps the emergency exit', async () => {
    useHunter.setState({ game: { ...S().game, rank: 'B' } });
    ui();
    await click(screen.getByRole('button', { name: 'Enter Fuvahmulah Red Gate' }));
    expect(await screen.findByText('RED GATE · B-RANK')).toBeInTheDocument();
    await click(screen.getByRole('button', { name: 'Log set' }));
    expect(screen.getByRole('button', { name: 'Skip rest' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /Leave gate/ })).toBeNull();
    await click(screen.getByRole('button', { name: /Emergency exit/ }));
    await click(screen.getByRole('button', { name: /Confirm exit/ }));
    await until(() => !S().activeRun && S().sessions.length > 0);
    expect(S().sessions[0]).toMatchObject({ emergencyExit: true, rewarded: false });
    expect(S().game.counters.gates).toBe(0);
  });

  it('leaving a normal gate keeps progress and offers Resume', async () => {
    ui();
    await click(screen.getByRole('button', { name: 'Enter Artificial Beach Gate' }));
    await click(await screen.findByRole('button', { name: 'Log set' }));
    await click(screen.getByRole('button', { name: /Leave gate/ }));
    await click(await screen.findByRole('button', { name: 'Enter Artificial Beach Gate' }));
    expect(S().activeRun!.logs[0]).toHaveLength(1);
  });
});
