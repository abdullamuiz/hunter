import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { UpdateBanner } from '@/components/UpdateBanner';
import { checkForUpdate, markUpdating, takeJustUpdated, watchForUpdates } from '@/lib/appUpdate';

afterEach(() => { vi.useRealTimers(); sessionStorage.clear(); });

describe('update banner', () => {
  it('offers Update and Later when a new version is ready', () => {
    const onUpdate = vi.fn(), onDismiss = vi.fn();
    render(<UpdateBanner kind="update" onUpdate={onUpdate} onDismiss={onDismiss} />);
    expect(screen.getByRole('alert')).toHaveTextContent('SYSTEM UPDATE');
    fireEvent.click(screen.getByRole('button', { name: 'Update' }));
    fireEvent.click(screen.getByRole('button', { name: 'Later' }));
    expect(onUpdate).toHaveBeenCalledOnce();
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('locks the buttons while updating', () => {
    render(<UpdateBanner kind="update" updating onUpdate={() => {}} onDismiss={() => {}} />);
    expect(screen.getByRole('button', { name: 'Updating…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Later' })).toBeDisabled();
  });

  it('offline-ready is a quiet status with only OK', () => {
    render(<UpdateBanner kind="offline" onUpdate={() => {}} onDismiss={() => {}} />);
    expect(screen.getByRole('status')).toHaveTextContent('OFFLINE READY');
    expect(screen.queryByRole('button', { name: 'Update' })).toBeNull();
    expect(screen.getByRole('button', { name: 'OK' })).toBeEnabled();
  });
});

describe('update checks', () => {
  it('asks the service worker only when online', async () => {
    const reg = { update: vi.fn().mockResolvedValue(undefined) };
    expect(await checkForUpdate(reg, false)).toBe(false);
    expect(await checkForUpdate(reg, true)).toBe(true);
    expect(await checkForUpdate(undefined, true)).toBe(false);
    expect(reg.update).toHaveBeenCalledOnce();
  });

  it('checks hourly and when the app returns to the foreground, until stopped', () => {
    vi.useFakeTimers();
    const reg = { update: vi.fn().mockResolvedValue(undefined) };
    const stop = watchForUpdates(reg, 1000);
    vi.advanceTimersByTime(3000);
    document.dispatchEvent(new Event('visibilitychange'));
    const n = reg.update.mock.calls.length;
    expect(n).toBeGreaterThanOrEqual(3);
    stop();
    vi.advanceTimersByTime(5000);
    expect(reg.update.mock.calls.length).toBe(n);
  });

  it('says "updated" exactly once after an update reload', () => {
    expect(takeJustUpdated()).toBe(false);
    markUpdating();
    expect(takeJustUpdated()).toBe(true);
    expect(takeJustUpdated()).toBe(false);
  });
});
