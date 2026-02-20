import { describe, expect, it } from 'vitest';
import { getDistance, isInRange, isValidPlacement } from '../logic/GridLogic';
import { createUnit } from '../logic/UnitFactory';
import { getUnitDef } from '../logic/UnitDefs';

describe('GridLogic', () => {
  it('calculates manhattan distance', () => {
    expect(getDistance(0, 0, 3, 4)).toBe(7);
  });

  it('checks attack range', () => {
    const attacker = createUnit(getUnitDef('Ranger'), 'player', 0, 0);
    const target = createUnit(getUnitDef('Duelist'), 'enemy', 3, 0);

    const inRange = { ...target, gridX: 3, gridY: 1 };
    expect(isInRange(attacker, inRange)).toBe(true);
    expect(isInRange(attacker, { ...inRange, gridY: 5 })).toBe(false);
  });

  it('validates placement by team', () => {
    const playerUnit = createUnit(getUnitDef('Warrior'), 'player', 0, 0);
    const enemyUnit = createUnit(getUnitDef('Warrior'), 'enemy', 0, 3);
    expect(isValidPlacement(playerUnit, 0, 0, 'player')).toBe(true);
    expect(isValidPlacement(playerUnit, 0, 3, 'player')).toBe(false);
    expect(isValidPlacement(enemyUnit, 0, 3, 'enemy')).toBe(true);
  });
});
