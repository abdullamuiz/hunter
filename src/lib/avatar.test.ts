import { describe, expect, it } from 'vitest';
import { cleanUsername, validUsername } from './avatar';

describe('username', () => {
  it('cleans and validates', () => {
    expect(cleanUsername('Shadow Muiz!')).toBe('shadowmuiz');
    expect(validUsername('ab')).toBe(false);
    expect(validUsername('muiz_86')).toBe(true);
    expect(validUsername('Muiz')).toBe(false);
  });
});
