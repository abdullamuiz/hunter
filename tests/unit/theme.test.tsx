import { afterEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { applyTheme, getThemePref, resolveTheme, setThemePref, THEME_KEY } from '@/lib/theme';
import { ThemePicker } from '@/components/ThemeSwitch';

afterEach(() => { localStorage.clear(); delete document.documentElement.dataset.theme; });

describe('theme', () => {
  it('defaults to dark and resolves auto from the phone setting', () => {
    expect(getThemePref()).toBe('dark');
    expect(resolveTheme('auto', true)).toBe('light');
    expect(resolveTheme('auto', false)).toBe('dark');
    expect(resolveTheme('light', false)).toBe('light');
  });

  it('ignores junk in storage', () => {
    localStorage.setItem(THEME_KEY, 'neon');
    expect(getThemePref()).toBe('dark');
  });

  it('saves the choice and puts it on <html>', () => {
    setThemePref('light');
    expect(localStorage.getItem(THEME_KEY)).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(applyTheme('dark')).toBe('dark');
  });

  it('the picker switches the theme and shows the choice', () => {
    render(<ThemePicker />);
    fireEvent.click(screen.getByRole('button', { name: 'Light' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(screen.getByRole('button', { name: 'Light' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Dark' }));
    expect(getThemePref()).toBe('dark');
    fireEvent.click(screen.getByRole('button', { name: 'Auto' }));
    expect(getThemePref()).toBe('auto');
  });
});
