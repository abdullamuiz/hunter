import { describe, expect, it } from 'vitest';
import { zonedToUtc } from '@/engine/time';
import { dueAlert } from './questAlerts';

const at = (hh: number, mm = 0) => zonedToUtc('2026-12-02', hh, mm);
const open = { claimed: false, excused: false, penaltyActive: false, penaltyDone: false, marks: 0 };

describe('dueAlert', () => {
  it('nothing before 08:00', () => expect(dueAlert(at(7, 59), open, [])).toBeNull());
  it('morning alert at 08:00', () => expect(dueAlert(at(8), open, [])?.id).toBe('dq-open'));
  it('latest due alert wins, shown ones are skipped', () => {
    expect(dueAlert(at(22, 50), open, [])?.id).toBe('dq-final');
    expect(dueAlert(at(22, 10), open, ['dq-hour'])?.id).toBe('dq-evening');
  });
  it('the day ends at 23:59: after midnight the old alerts are gone', () => {
    expect(dueAlert(at(23, 59), open, [])?.id).toBe('dq-final');
    expect(dueAlert(at(23, 59) + 2 * 3600_000, open, [])).toBeNull();
  });
  it('silent once claimed', () => expect(dueAlert(at(22), { ...open, claimed: true }, [])).toBeNull());
  it('penalty zone alerts replace the morning quest alert', () => {
    expect(dueAlert(at(8, 5), { ...open, penaltyActive: true }, [])?.id).toBe('pz-open');
    expect(dueAlert(at(8, 5), { ...open, penaltyActive: true }, ['pz-open'])).toBeNull();
  });
  it('mark reminder at noon', () => expect(dueAlert(at(12), { ...open, claimed: true, marks: 1 }, [])?.id).toBe('mk-noon'));
});
