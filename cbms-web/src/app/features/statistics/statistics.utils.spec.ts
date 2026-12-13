import { describe, expect, it } from 'vitest';
import { monthKey } from './statistics.utils';

describe('Vietnamese business months', () => {
  it('uses the next month after midnight in Vietnam', () => {
    expect(monthKey('2026-10-31T16:59:59Z')).toBe('2026-10');
    expect(monthKey('2026-10-31T17:00:00Z')).toBe('2026-11');
    expect(monthKey('2026-12-31T17:00:00Z')).toBe('2027-01');
  });

  it('returns no month for an invalid timestamp', () => {
    expect(monthKey('invalid')).toBe('');
  });
});
