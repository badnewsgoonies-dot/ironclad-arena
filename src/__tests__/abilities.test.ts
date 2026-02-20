import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UnitAbility, UnitInstance } from '../shared/types';
import { resolveAbility } from '../logic/AbilityResolver';
import { getUnitDef } from '../logic/UnitDefs';
import { createUnit } from '../logic/UnitFactory';

describe('AbilityResolver', () => {
  let randomSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.5);
  });

  afterEach(() => {
    randomSpy.mockRestore();
  });

  it('applies single-target enemy damage', () => {
    const caster = createUnit(getUnitDef('Warrior'), 'player', 0, 0);
    const target = createUnit(getUnitDef('Assassin'), 'enemy', 1, 0);

    const results = resolveAbility(caster, [target], caster.def.ability);

    expect(results).toHaveLength(1);
    expect(results[0].action.abilityName).toBe('Warrior Bash');
    expect(results[0].action.targetId).toBe(target.id);
    expect(results[0].damage).toBeGreaterThanOrEqual(1);
  });

  it('applies aoe damage to nearby units', () => {
    const caster = createUnit(getUnitDef('Mage'), 'player', 0, 0);
    const center = createUnit(getUnitDef('Mage'), 'enemy', 2, 0);
    const nearby = createUnit(getUnitDef('Ranger'), 'enemy', 3, 0);
    const far = createUnit(getUnitDef('Ranger'), 'enemy', 5, 0);

    const results = resolveAbility(caster, [center, nearby, far], caster.def.ability);

    expect(results).toHaveLength(2);
    expect(results.map((entry) => entry.action.targetId)).toContain(center.id);
    expect(results.map((entry) => entry.action.targetId)).toContain(nearby.id);
  });

  it('can heal ally target', () => {
    const caster = createUnit(getUnitDef('Healer'), 'player', 0, 0);
    const ally: UnitInstance = { ...createUnit(getUnitDef('Warrior'), 'player', 1, 0), stats: { ...createUnit(getUnitDef('Warrior'), 'player', 1, 0).stats, hp: 10 } };
    const woundedAbility: UnitAbility = { ...caster.def.ability, targetType: 'ally', healAmount: 20, damage: 0 };

    const result = resolveAbility(caster, [ally], woundedAbility);
    expect(result).toHaveLength(1);
    expect(result[0].healed).toBeGreaterThan(0);
    expect(result[0].action.targetId).toBe(ally.id);
  });

  it('resolves self-targeting abilities', () => {
    const caster = createUnit(getUnitDef('Shieldbearer'), 'player', 0, 0);
    const casterWounded = {
      ...caster,
      stats: {
        ...caster.stats,
        hp: caster.stats.hp - 10,
      },
    };
    const customAbility: UnitAbility = {
      name: 'Meditation',
      cooldown: 1,
      currentCooldown: 0,
      damage: 0,
      healAmount: 6,
      aoeRadius: 0,
      targetType: 'self',
      description: 'Test self heal.',
    };

    const results = resolveAbility(casterWounded, [], customAbility);

    expect(results).toHaveLength(1);
    expect(results[0].action.targetId).toBe(casterWounded.id);
    expect(results[0].healed).toBe(6);
  });

  it('applies ability status effects', () => {
    const caster = createUnit(getUnitDef('Frost_Mage'), 'player', 0, 0);
    const target = createUnit(getUnitDef('Duelist'), 'enemy', 1, 1);

    const results = resolveAbility(caster, [target], caster.def.ability);

    expect(results).toHaveLength(1);
    expect(results[0].statusApplied).toBe('Freeze');
  });
});
