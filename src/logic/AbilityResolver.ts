import { UnitAbility, UnitInstance } from '../shared/types';
import { calculateDamage } from './DamageCalc';
import { getDistance } from './GridLogic';

interface ResolvedAbilityResult {
  actionTarget: UnitInstance;
  result: {
    action: {
      actorId: string;
      type: 'ability';
      targetId: string;
      abilityName: string;
    };
    damage: number;
    healed: number;
    isCrit: boolean;
    isHit: boolean;
    killed: boolean;
    statusApplied?: UnitAbility['statusApplied'];
  };
}

const cloneAbility = (ability: UnitAbility): UnitAbility => ({ ...ability });

const inRadius = (origin: UnitInstance, candidate: UnitInstance, radius: number): boolean => {
  return getDistance(origin.gridX, origin.gridY, candidate.gridX, candidate.gridY) <= radius;
};

const pickTargetSet = (caster: UnitInstance, targets: UnitInstance[], ability: UnitAbility): UnitInstance[] => {
  if (ability.targetType === 'self') {
    return [caster];
  }

  if (targets.length === 0) {
    return [];
  }

  if (ability.targetType === 'aoe_enemy' || ability.targetType === 'aoe_ally') {
    if (ability.aoeRadius <= 0) {
      return [targets[0]];
    }

    const center = targets[0];
    return targets.filter((candidate) => inRadius(center, candidate, ability.aoeRadius));
  }

  return [targets[0]];
};

export const resolveAbility = (
  caster: UnitInstance,
  targets: UnitInstance[],
  ability: UnitAbility,
): Array<ResolvedAbilityResult['result']> => {
  const normalizedTargets = pickTargetSet(caster, targets, ability);
  const resultList: Array<ResolvedAbilityResult['result']> = [];

  if (normalizedTargets.length === 0) {
    return resultList;
  }

  normalizedTargets.forEach((target) => {
    let damage = 0;
    let isCrit = false;
    let isHit = true;

    if (ability.damage > 0) {
      const abilityBasedAttacker = {
        ...caster,
        stats: {
          ...caster.stats,
          atk: ability.damage,
        },
      };
      const damageResult = calculateDamage(abilityBasedAttacker, target);
      damage = damageResult.damage;
      isCrit = damageResult.isCrit;
      isHit = damageResult.isHit;
    }

    const healed = ability.healAmount > 0 ? Math.min(ability.healAmount, target.stats.maxHp - target.stats.hp) : 0;

    const result = {
      action: {
        actorId: caster.id,
        type: 'ability' as const,
        targetId: target.id,
        abilityName: ability.name,
      },
      damage,
      healed,
      isCrit,
      isHit,
      killed: false,
      statusApplied: ability.statusApplied,
    };

    resultList.push(result);
  });

  return resultList;
};

