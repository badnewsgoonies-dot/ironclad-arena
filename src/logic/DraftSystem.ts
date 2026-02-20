import { UnitDef } from '../shared/types';
import { ALL_UNIT_DEFS } from './UnitDefs';

const tierCosts = {
  1: 3,
  2: 5,
  3: 8,
} as const;

export const getTierCost = (tier: UnitDef['tier']): number => tierCosts[tier];

export interface DraftPickResult {
  unit: UnitDef;
  remainingPool: UnitDef[];
  cost: number;
  remainingGold: number;
}

const shufflePool = <T>(pool: T[]): T[] => {
  const result = [...pool];

  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    const swap = result[index];
    result[index] = result[randomIndex];
    result[randomIndex] = swap;
  }

  return result;
};

export const generateDraftPool = (size: number): UnitDef[] => {
  const pool = shufflePool(ALL_UNIT_DEFS);
  return pool.slice(0, Math.min(size, pool.length));
};

export function pickUnit(
  pool: UnitDef[],
  index: number,
  gold: number,
  teamSize = 0,
  maxTeamSize = 5,
): DraftPickResult | null {
  if (teamSize >= maxTeamSize) {
    return null;
  }

  if (index < 0 || index >= pool.length) {
    return null;
  }

  const unit = pool[index];
  const cost = getTierCost(unit.tier);

  if (gold < cost) {
    return null;
  }

  const remainingPool = [...pool.slice(0, index), ...pool.slice(index + 1)];

  return {
    unit,
    remainingPool,
    cost,
    remainingGold: gold - cost,
  };
}

