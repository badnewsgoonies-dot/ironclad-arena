import { CombatResult, StatusInstance, StatusName, UnitInstance } from '../shared/types';

interface CombatResultAccumulator {
  unit: UnitInstance;
  actionType: CombatResult['action'];
  results: CombatResult[];
}

interface StatModifiers {
  atk: number;
  def: number;
  spd: number;
  dodgeChance: number;
  critChance: number;
}

const DEFAULT_MODIFIERS: StatModifiers = {
  atk: 0,
  def: 0,
  spd: 0,
  dodgeChance: 0,
  critChance: 0,
};

const cloneUnit = (unit: UnitInstance): UnitInstance => ({
  ...unit,
  stats: { ...unit.stats },
  statuses: unit.statuses.map((status) => ({ ...status })),
  def: {
    ...unit.def,
    ability: { ...unit.def.ability },
  },
});

const hasStatus = (unit: UnitInstance, name: StatusName): boolean =>
  unit.statuses.some((status) => status.name === name);

export const getStatModifiers = (unit: UnitInstance): StatModifiers => {
  const mod = unit.statuses.reduce((aggregate, status) => {
    switch (status.name) {
      case 'Shield':
        return { ...aggregate, def: aggregate.def + status.magnitude };
      case 'Haste':
        return { ...aggregate, spd: aggregate.spd + status.magnitude };
      case 'Taunt':
      case 'Burn':
      case 'Poison':
      case 'Regen':
      case 'Freeze':
      default:
        return aggregate;
    }
  }, { ...DEFAULT_MODIFIERS });

  return {
    atk: unit.stats.atk + mod.atk,
    def: unit.stats.def + mod.def,
    spd: unit.stats.spd + mod.spd,
    dodgeChance: mod.dodgeChance,
    critChance: clamp01(unit.stats.critChance + mod.critChance),
  };
};

const clamp01 = (value: number): number => {
  if (value < 0) {
    return 0;
  }

  if (value > 1) {
    return 1;
  }

  return value;
};

const buildWaitAction = (actorId: string): CombatResult => ({
  action: {
    actorId,
    type: 'wait',
  },
  damage: 0,
  healed: 0,
  isCrit: false,
  isHit: true,
  killed: false,
});

export const applyStatus = (unit: UnitInstance, status: StatusInstance): UnitInstance => {
  const next = cloneUnit(unit);
  const existing = next.statuses.find((entry) => entry.name === status.name);

  if (existing) {
    existing.turnsRemaining = Math.max(existing.turnsRemaining, status.turnsRemaining);
    existing.magnitude = Math.max(existing.magnitude, status.magnitude);
    return next;
  }

  next.statuses.push({ ...status });
  return next;
};

export const isStatusActive = (unit: UnitInstance, name: StatusName): boolean => hasStatus(unit, name);

export const tickStatuses = (unit: UnitInstance): CombatResultAccumulator => {
  const next = cloneUnit(unit);
  const result: CombatResultAccumulator = {
    unit: next,
    actionType: {
      actorId: next.id,
      type: 'wait',
    },
    results: [],
  };

  next.statuses.forEach((status) => {
    const remaining = Math.max(0, status.turnsRemaining - 1);
    status.turnsRemaining = remaining;

    if (status.name === 'Burn' || status.name === 'Poison') {
      const damage = Math.max(1, status.magnitude);
      next.stats.hp = Math.max(0, next.stats.hp - damage);
      next.isAlive = next.stats.hp > 0;

      result.results.push({
        action: {
          actorId: next.id,
          type: 'ability',
          abilityName: `Status:${status.name}`,
          targetId: next.id,
        },
        damage,
        healed: 0,
        isCrit: false,
        isHit: true,
        killed: !next.isAlive,
        statusApplied: status.name,
      });
    }

    if (status.name === 'Regen') {
      const healAmount = Math.max(1, status.magnitude);
      next.stats.hp = Math.min(next.stats.maxHp, next.stats.hp + healAmount);
      next.isAlive = next.stats.hp > 0;

      result.results.push({
        action: {
          actorId: next.id,
          type: 'ability',
          abilityName: `Status:${status.name}`,
          targetId: next.id,
        },
        damage: 0,
        healed: healAmount,
        isCrit: false,
        isHit: true,
        killed: false,
        statusApplied: status.name,
      });
    }

    if (status.name === 'Freeze') {
      result.results.push({
        ...buildWaitAction(next.id),
        action: {
          actorId: next.id,
          type: 'wait',
          abilityName: 'Status:Freeze',
        },
      });
    }
  });

  next.statuses = next.statuses.filter((status) => status.turnsRemaining > 0);
  return result;
};

export const getTauntedTarget = (units: UnitInstance[]): UnitInstance[] =>
  units.filter((unit) => hasStatus(unit, 'Taunt'));
