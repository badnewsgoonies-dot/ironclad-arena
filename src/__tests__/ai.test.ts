import { describe, expect, it } from 'vitest';
import { ALL_UNIT_DEFS } from '../logic/UnitDefs';
import { aiDraft, aiPlacement } from '../logic/AIOpponent';
import { isValidPlacement } from '../logic/GridLogic';
import { createUnit } from '../logic/UnitFactory';

describe('AIOpponent', () => {
  it('always tries to draft at least one healer when possible', () => {
    const picks = aiDraft([...ALL_UNIT_DEFS], 50, 4);
    const hasHealer = picks.some((entry) => entry.unitClass === 'Healer');

    expect(hasHealer).toBe(true);
    expect(picks.length).toBeLessThanOrEqual(4);
  });

  it('places ranged units to the back row', () => {
    const pool = [
      createUnit(ALL_UNIT_DEFS[0], 'player', 0, 0),
      createUnit(ALL_UNIT_DEFS[1], 'player', 1, 0),
      createUnit(ALL_UNIT_DEFS[2], 'player', 2, 0),
      createUnit(ALL_UNIT_DEFS[4], 'player', 3, 0),
      createUnit(ALL_UNIT_DEFS[8], 'player', 4, 0),
    ];

    const placements = aiPlacement(pool, 'player');
    const rangedDecisions = placements.filter((placement) => {
      const unit = pool.find((entry) => entry.id === placement.unitId);
      return unit ? unit.def.baseStats.range > 2 : false;
    });

    expect(rangedDecisions.length).toBeGreaterThan(0);
    rangedDecisions.forEach((placement) => {
      expect(placement.gridY).toBe(2);
      expect(isValidPlacement(pool[0], placement.gridX, placement.gridY, 'player')).toBe(true);
    });
  });
});

