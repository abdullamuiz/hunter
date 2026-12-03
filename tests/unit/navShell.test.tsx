import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { parsePath } from '@/lib/router';
import { BottomNav } from '@/components/BottomNav';

describe('nav shell', () => {
  it('has Meals and Settings in the bottom bar, no Vitals tab', () => {
    render(<BottomNav active="meals" />);
    const names = screen.getAllByRole('button').map((b) => b.textContent);
    expect(names).toEqual(['Quest', 'Gates', 'Meals', 'Hunter', 'Guild', 'Settings']);
    expect(screen.getByRole('button', { name: 'Meals' })).toHaveAttribute('aria-current', 'page');
  });

  it('routes /meals, and old /vitals links land on the Hunter page', () => {
    expect(parsePath('/meals').screen).toBe('meals');
    expect(parsePath('/vitals').screen).toBe('hunter');
    expect(parsePath('/settings').screen).toBe('settings');
  });
});
