import { describe, expect, it } from 'vitest';
import { createUnit } from '../logic/UnitFactory';
import { getUnitDef } from '../logic/UnitDefs';
import { applyUpgrade } from '../logic/UpgradeSystem';

describe('UpgradeSystem', () => {
  it('applies stat boosts to a unit', () => {
    const base = createUnit(getUnitDef('Warrior'), 'player', 0, 0);
    const { unit } = applyUpgrade(
      base,
      {
        id: 'test',
        name: 'test boost',
        type: 'stat_boost',
        cost: 2,
        statBoosts: { atk: 2, hp: 4 },
        description: 'test',
      },
      10,
    )!;

    expect(unit.stats.atk).toBe(base.stats.atk + 2);
    expect(unit.stats.maxHp).toBe(base.stats.maxHp + 4);
  });

  it('rejects upgrade when gold is insufficient', () => {
    const base = createUnit(getUnitDef('Mage'), 'player', 0, 0);
    const result = applyUpgrade(
      base,
      {
        id: 'expensive',
        name: 'expensive boost',
        type: 'stat_boost',
        cost: 99,
        statBoosts: { atk: 10 },
        description: 'cannot afford',
      },
      10,
    );
    expect(result).toBeNull();
  });
});

