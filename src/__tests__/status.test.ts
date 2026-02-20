import { describe, expect, it } from 'vitest';
import { createUnit } from '../logic/UnitFactory';
import { getUnitDef } from '../logic/UnitDefs';
import { applyStatus, getStatModifiers, tickStatuses } from '../logic/StatusSystem';

describe('StatusSystem', () => {
  it('applies burn damage and removes status on expiry', () => {
    const burned = applyStatus(createUnit(getUnitDef('Warrior'), 'player', 0, 0), {
      name: 'Burn',
      turnsRemaining: 1,
      magnitude: 4,
    });
    const first = tickStatuses(burned);

    expect(first.unit.stats.hp).toBe(createUnit(getUnitDef('Warrior'), 'player', 0, 0).stats.hp - 4);
    expect(first.unit.statuses).toHaveLength(0);
  });

  it('heals on regen status tick', () => {
    const wounded = { ...createUnit(getUnitDef('Healer'), 'player', 0, 0), stats: { ...createUnit(getUnitDef('Healer'), 'player', 0, 0).stats, hp: 10 } };
    const withStatus = applyStatus(wounded, { name: 'Regen', turnsRemaining: 2, magnitude: 4 });
    const ticked = tickStatuses(withStatus);

    expect(ticked.unit.stats.hp).toBe(14);
  });

  it('applies shield and haste modifiers', () => {
    const shielded = applyStatus(createUnit(getUnitDef('Shieldbearer'), 'player', 0, 0), {
      name: 'Shield',
      turnsRemaining: 2,
      magnitude: 5,
    });
    const sped = applyStatus(createUnit(getUnitDef('Assassin'), 'player', 0, 0), {
      name: 'Haste',
      turnsRemaining: 2,
      magnitude: 2,
    });

    expect(getStatModifiers(shielded).def).toBeGreaterThan(createUnit(getUnitDef('Shieldbearer'), 'player', 0, 0).stats.def);
    expect(getStatModifiers(sped).spd).toBeGreaterThan(createUnit(getUnitDef('Assassin'), 'player', 0, 0).stats.spd);
  });

  it('removes status when duration ends', () => {
    const target = applyStatus(createUnit(getUnitDef('Ranger'), 'enemy', 0, 4), {
      name: 'Poison',
      turnsRemaining: 1,
      magnitude: 2,
    });
    const ticked = tickStatuses(target);

    expect(ticked.unit.statuses).toEqual([]);
  });
});

