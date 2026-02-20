import { describe, expect, test, vi } from 'vitest';

vi.mock('phaser', () => {
  class Scene {
    constructor() {}
  }

  return {
    default: {
      Scene,
      GameObjects: { Container: class { constructor() {} }, Text: class { constructor() {} } },
      ADD: 1,
      AUTO: 0,
      Scale: { FIT: 0, CENTER_BOTH: 0 },
      Math: { Between: () => 0 }
    }
  };
});

import { UnitDef } from '../shared/types';
import { formatHudValues, HUD } from '../ui/HUD';
import { calculateUnitCost, formatUnitCardText } from '../ui/UnitCard';

describe('UI data formatting', () => {
  const sample: UnitDef = {
    unitClass: 'Warrior',
    name: 'Steel Fist',
    baseStats: {
      hp: 40,
      maxHp: 45,
      atk: 6,
      def: 4,
      spd: 2,
      range: 1,
      critChance: 10,
      critMultiplier: 1.5
    },
    tier: 2,
    color: 0x123456,
    description: 'A hard-hitting melee hero.',
    ability: {
      name: 'Crush',
      cooldown: 1,
      currentCooldown: 0,
      damage: 6,
      healAmount: 0,
      aoeRadius: 0,
      targetType: 'enemy',
      description: 'A brutal strike.'
    }
  };

  test('UnitCard formatting includes base values', () => {
    const text = formatUnitCardText(sample);
    expect(text).toContain('Steel Fist');
    expect(text).toContain('HP 40');
    expect(text).toContain('ATK 6');
    expect(text).toContain('R 1');
    expect(calculateUnitCost(sample)).toBe(4);
  });

  test('HUD formatting returns expected strings', () => {
    const values = formatHudValues(3, 17, 'battle');
    expect(values.roundText).toBe('Round: 3');
    expect(values.goldText).toBe('Gold: 17');
    expect(values.phaseText).toBe('Phase: BATTLE');
  });
});