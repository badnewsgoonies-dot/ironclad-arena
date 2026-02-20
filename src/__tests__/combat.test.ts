import { describe, expect, it, vi } from 'vitest';
import { UnitInstance } from '../shared/types';
import { calculateDamage } from '../logic/DamageCalc';
import { getUnitDef } from '../logic/UnitDefs';
import { createUnit } from '../logic/UnitFactory';
import { simulateBattle } from '../logic/CombatEngine';

describe('DamageCalc', () => {
  it('uses attack-defense formula with minimum 1 damage', () => {
    const attacker = createUnit(getUnitDef('Warrior'), 'player', 0, 0);
    const defender = createUnit(getUnitDef('Shieldbearer'), 'enemy', 1, 0);
    const modifiedAttacker = {
      ...attacker,
      stats: { ...attacker.stats, atk: 10 },
    };
    const modifiedDefender = {
      ...defender,
      stats: { ...defender.stats, def: 4 },
    };

    vi.spyOn(Math, 'random').mockReturnValueOnce(0.9).mockReturnValueOnce(0.9);

    const result = calculateDamage(modifiedAttacker, modifiedDefender);

    expect(result.damage).toBe(8);
    expect(result.isHit).toBe(true);
    vi.restoreAllMocks();
  });

  it('can critically strike and raise damage', () => {
    const attacker = createUnit(getUnitDef('Assassin'), 'player', 0, 0);
    const defender = createUnit(getUnitDef('Warrior'), 'enemy', 0, 1);
    const modifiedAttacker: UnitInstance = {
      ...attacker,
      stats: { ...attacker.stats, atk: 12, critChance: 1, critMultiplier: 2 },
    };

    vi.spyOn(Math, 'random').mockReturnValueOnce(0.9).mockReturnValueOnce(0.0);

    const result = calculateDamage(modifiedAttacker, defender);

    expect(result.isCrit).toBe(true);
    expect(result.damage).toBeGreaterThan(Math.max(1, 12 - Math.floor(defender.stats.def / 2)));
    vi.restoreAllMocks();
  });

  it('can dodge attacks via base dodge chance', () => {
    const attacker = createUnit(getUnitDef('Archer'), 'player', 0, 0);
    const defender = createUnit(getUnitDef('Ranger'), 'enemy', 0, 1);

    vi.spyOn(Math, 'random').mockReturnValue(0.0);
    const result = calculateDamage(attacker, defender);

    expect(result.isHit).toBe(false);
    expect(result.damage).toBe(0);
    vi.restoreAllMocks();
  });
});

describe('simulateBattle termination', () => {
  it('never exceeds the max-turn limit', () => {
    const slowTeam = [
      createUnit(getUnitDef('Shieldbearer'), 'player', 0, 0),
      createUnit(getUnitDef('Shieldbearer'), 'enemy', 0, 3),
    ];
    const fastTeam = [
      createUnit(getUnitDef('Assassin'), 'player', 1, 0),
      createUnit(getUnitDef('Assassin'), 'enemy', 1, 3),
    ];

    vi.spyOn(Math, 'random').mockReturnValue(0.9);
    const result = simulateBattle(fastTeam, slowTeam as UnitInstance[]);
    expect(result.totalTurns).toBeLessThanOrEqual(100);
    vi.restoreAllMocks();
  });
});
