import { UnitInstance } from '../shared/types';
import { getStatModifiers } from './StatusSystem';

export interface DamageCalculation {
  damage: number;
  isCrit: boolean;
  isHit: boolean;
}

const clamp01 = (value: number): number => {
  if (value < 0) {
    return 0;
  }

  if (value > 1) {
    return 1;
  }

  return value;
};

export const calculateDamage = (attacker: UnitInstance, defender: UnitInstance): DamageCalculation => {
  const attackerMod = getStatModifiers(attacker);
  const defenderMod = getStatModifiers(defender);

  const baseAttack = attackerMod.atk;
  const baseDefense = Math.max(0, defenderMod.def);
  const baseDamage = Math.max(1, Math.floor(baseAttack - baseDefense / 2));

  const dodgeChance = clamp01(0.05 + defenderMod.dodgeChance);
  const hitRoll = Math.random();

  if (hitRoll < dodgeChance) {
    return {
      damage: 0,
      isCrit: false,
      isHit: false,
    };
  }

  const critChance = clamp01(attackerMod.critChance);
  const critRoll = Math.random();
  const isCrit = critRoll < critChance;
  const critDamage = isCrit ? attacker.stats.critMultiplier : 1;
  const finalDamage = Math.max(1, Math.floor(baseDamage * critDamage));

  return {
    damage: finalDamage,
    isCrit,
    isHit: true,
  };
};
