import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ExerciseFrames, frameSlug } from '@/components/ExerciseFrames';
import { CreditsScreen } from '@/screens/Credits';
import { EXERCISES } from '@/data';

const dir = join(process.cwd(), 'public/exercises');

function size(p: string): number {
  return statSync(p).isDirectory() ? readdirSync(p).reduce((a, f) => a + size(join(p, f)), 0) : statSync(p).size;
}

describe('exercise media', () => {
  it('every mapped slug has three committed frames', () => {
    for (const slug of new Set(Object.values(EXERCISES.media.map)))
      for (const n of [1, 2, 3]) expect(existsSync(join(dir, slug, `frame-${n}.png`)), `${slug}/${n}`).toBe(true);
  });
  it('copied frames stay under 6 MB and only used slugs are included', () => {
    expect(size(dir)).toBeLessThan(6 * 1024 * 1024);
    const used = new Set(Object.values(EXERCISES.media.map));
    const dirs = readdirSync(dir).filter((f) => statSync(join(dir, f)).isDirectory());
    expect(dirs.every((d) => used.has(d))).toBe(true);
  });
  it('noFrames steps show the fallback icon', () => {
    expect(frameSlug('frog_stand')).toBeNull();
    render(<ExerciseFrames stepId="frog_stand" name="Frog stand" />);
    expect(screen.getByRole('img', { name: /no pose frames/ })).toBeInTheDocument();
  });
  it('reduced motion shows frame 2, static', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), addEventListener() {}, removeEventListener() {} }));
    render(<ExerciseFrames stepId="pushup" name="Push-up" />);
    expect(screen.getByRole('img')).toHaveAttribute('src', '/exercises/push-up/frame-2.png');
    vi.unstubAllGlobals();
  });
  it('credits show the CC BY-SA attribution', () => {
    render(<CreditsScreen />);
    expect(screen.getByText('Bryl Lim')).toHaveAttribute('href', 'https://bryllim.com');
    expect(screen.getAllByText('CC BY-SA 4.0').length).toBeGreaterThan(0);
    expect(screen.getByText('Everkinetic')).toBeInTheDocument();
  });
});
