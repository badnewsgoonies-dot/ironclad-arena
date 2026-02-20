import { describe, expect, it } from 'vitest';
import { ALL_UNIT_DEFS } from '../logic/UnitDefs';
import { generateDraftPool, pickUnit } from '../logic/DraftSystem';

describe('DraftSystem', () => {
  it('generates a random pool from unit defs', () => {
    const pool = generateDraftPool(5);

    expect(pool).toHaveLength(5);
    expect(pool.every((def) => ALL_UNIT_DEFS.includes(def))).toBe(true);
  });

  it('enforces tier-based gold costs', () => {
    const pool = [ALL_UNIT_DEFS.find((entry) => entry.tier === 3)!];
    const pick = pickUnit(pool, 0, 3);
    expect(pick).toBeNull();

    const expensiveCanPick = pickUnit(pool, 0, 8);
    expect(expensiveCanPick).not.toBeNull();
    expect(expensiveCanPick?.cost).toBe(8);
  });

  it('supports team-size limits on draft picks', () => {
    const pool = [...ALL_UNIT_DEFS];
    const pick = pickUnit(pool, 0, 50, 5, 5);
    expect(pick).toBeNull();
  });
});

