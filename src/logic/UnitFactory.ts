import { UnitDef, UnitInstance, UnitStats } from '../shared/types';

const STAT_GROWTH = {
  hp: 0.14,
  maxHp: 0.14,
  atk: 0.09,
  def: 0.07,
  spd: 0.05,
  critChance: 0.01,
  critMultiplier: 0.01,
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

const scaleStat = (value: number, level: number, key: keyof typeof STAT_GROWTH): number => {
  const growth = STAT_GROWTH[key];
  return Math.max(1, Math.round(value * (1 + (level - 1) * growth)));
};

export const buildScaledStats = (baseStats: UnitStats, level: number): UnitStats => ({
  hp: Math.max(1, scaleStat(baseStats.hp, level, 'hp')),
  maxHp: Math.max(1, scaleStat(baseStats.maxHp, level, 'maxHp')),
  atk: Math.max(1, scaleStat(baseStats.atk, level, 'atk')),
  def: Math.max(0, scaleStat(baseStats.def, level, 'def')),
  spd: Math.max(1, scaleStat(baseStats.spd, level, 'spd')),
  range: baseStats.range,
  critChance: clamp01(baseStats.critChance + (level - 1) * STAT_GROWTH.critChance),
  critMultiplier: Math.max(1.1, baseStats.critMultiplier + (level - 1) * STAT_GROWTH.critMultiplier),
});

const makeAbility = (ability: UnitInstance['def']['ability']) => ({
  ...ability,
  currentCooldown: 0,
});

export const createUnit = (
  def: UnitDef,
  team: 'player' | 'enemy',
  gridX: number,
  gridY: number,
  level = 1,
): UnitInstance => {
  const scaled = buildScaledStats(def.baseStats, level);

  return {
    id: `${team}-${def.unitClass}-${gridX}-${gridY}-lvl${level}`,
    def,
    stats: scaled,
    gridX,
    gridY,
    team,
    isAlive: true,
    statuses: [],
    level,
    xp: 0,
  };
};

export const levelUp = (unit: UnitInstance): UnitInstance => {
  const nextLevel = unit.level + 1;
  const scaled = buildScaledStats(unit.def.baseStats, nextLevel);
  const hpPercent = unit.stats.maxHp > 0 ? unit.stats.hp / unit.stats.maxHp : 1;

  return {
    ...unit,
    level: nextLevel,
    stats: {
      ...scaled,
      hp: Math.max(1, Math.round(scaled.maxHp * hpPercent)),
    },
    def: {
      ...unit.def,
      ability: makeAbility(unit.def.ability!),
    },
  };
};
