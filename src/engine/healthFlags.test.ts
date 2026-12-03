import { describe, expect, it } from 'vitest';
import { activeFlags, fastCapHours, fastingOff, flagReminders, needsClearance, HEALTH_FLAGS } from './healthFlags';

const base = { gout: false, knee: false, nerve: false, other: '' };

describe('health flags', () => {
  it('older profiles without the new keys are valid and calm', () => {
    expect(needsClearance(base)).toBe(false);
    expect(fastingOff(base)).toBe(false);
    expect(fastCapHours(base)).toBeNull();
    expect(flagReminders(base)).toEqual([]);
  });
  it('PAR-Q yes answers ask for clearance', () => {
    expect(needsClearance({ ...base, chestPain: true })).toBe(true);
    expect(flagReminders({ ...base, heart: true })[0]).toMatch(/doctor/);
  });
  it('diabetes, eating history and pregnancy switch fasting off; dizziness caps it', () => {
    expect(fastCapHours({ ...base, diabetes: true })).toBe(0);
    expect(fastingOff({ ...base, eatingHistory: true })).toBe(true);
    expect(fastCapHours({ ...base, dizziness: true })).toBe(14);
  });
  it('every flag has a stated effect', () => {
    expect(HEALTH_FLAGS.every((d) => d.effect.length > 10)).toBe(true);
    expect(activeFlags({ ...base, gout: true, back: true }).map((d) => d.id)).toEqual(['gout', 'back']);
  });
});
