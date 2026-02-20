import { UpgradeChoice, UpgradeDef, UnitInstance } from '../shared/types';

const UPGRADE_POOL: Omit<UpgradeDef, 'id'>[] = [
  {
    name: 'Reinforced Armor',
    type: 'stat_boost',
    cost: 5,
    statBoosts: { def: 2, hp: 6 },
    description: 'Increase defense and maximum health.',
  },
  {
    name: 'Sharpened Blades',
    type: 'stat_boost',
    cost: 4,
    statBoosts: { atk: 2, critChance: 0.03 },
    description: 'Increase attack and critical chance.',
  },
  {
    name: 'Battle Pace',
    type: 'stat_boost',
    cost: 4,
    statBoosts: { spd: 1 },
    description: 'Increase action speed by 1.',
  },
  {
    name: 'Arcane Discipline',
    type: 'ability_enhance',
    cost: 8,
    description: 'Increase ability damage and lower cooldown.',
  },
  {
    name: 'Swift Recovery',
    type: 'heal_full',
    cost: 3,
    description: 'Restore this unit to full health.',
  },
];

const cloneUnit = (unit: UnitInstance): UnitInstance => ({
  ...unit,
  stats: { ...unit.stats },
  statuses: unit.statuses.map((status) => ({ ...status })),
  def: {
    ...unit.def,
    ability: { ...unit.def.ability },
  },
});

const chooseRandom = <T>(items: T[]): T[] => {
  const pool = [...items];
  for (let index = pool.length - 1; index > 0; index -= 1) {
    const pick = Math.floor(Math.random() * (index + 1));
    const swap = pool[index];
    pool[index] = pool[pick];
    pool[pick] = swap;
  }
  return pool;
};

export const generateUpgradeOptions = (team: UnitInstance[]): UpgradeChoice[] => {
  const availableUpgrades: UpgradeDef[] = chooseRandom(UPGRADE_POOL)
    .map((upgrade, index) => ({ id: `upgrade-${Math.random().toString(36).slice(2)}-${index}`, ...upgrade }))
    .slice(0, 3)
    .map((upgrade) => upgrade);

  const options: UpgradeChoice[] = [];

  if (team.length === 0) {
    return [];
  }

  availableUpgrades.forEach((upgrade) => {
    options.push({
      upgrade,
      targetUnitId: team[Math.floor(Math.random() * team.length)].id,
    });
  });

  return options;
};

const clampCritChance = (value: number): number => {
  if (value < 0) {
    return 0;
  }

  if (value > 1) {
    return 1;
  }

  return value;
};

export const applyUpgrade = (
  unit: UnitInstance,
  upgrade: UpgradeDef,
  gold = 0,
): { unit: UnitInstance; remainingGold: number } | null => {
  if (gold < upgrade.cost) {
    return null;
  }

  let next = cloneUnit(unit);

  if (upgrade.type === 'stat_boost' && upgrade.statBoosts) {
    const boosts = upgrade.statBoosts;
    if (typeof boosts.atk === 'number') {
      next.stats.atk = Math.max(0, next.stats.atk + boosts.atk);
    }

    if (typeof boosts.def === 'number') {
      next.stats.def = Math.max(0, next.stats.def + boosts.def);
    }

    if (typeof boosts.spd === 'number') {
      next.stats.spd = Math.max(1, next.stats.spd + boosts.spd);
    }

    if (typeof boosts.hp === 'number') {
      next.stats.maxHp = Math.max(1, next.stats.maxHp + boosts.hp);
      next.stats.hp = Math.min(next.stats.maxHp, next.stats.hp + boosts.hp);
    }

    if (typeof boosts.critChance === 'number') {
      next.stats.critChance = clampCritChance(next.stats.critChance + boosts.critChance);
    }
  }

  if (upgrade.type === 'ability_enhance') {
    next.def.ability.damage += 2;
    next.def.ability.cooldown = Math.max(1, next.def.ability.cooldown - 1);
    next.def.ability.currentCooldown = 0;
  }

  if (upgrade.type === 'heal_full') {
    next.stats.hp = next.stats.maxHp;
    next.isAlive = next.stats.hp > 0;
  }

  return {
    unit: next,
    remainingGold: gold - upgrade.cost,
  };
};

