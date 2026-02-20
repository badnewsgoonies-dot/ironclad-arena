import { Team, UnitInstance } from '../shared/types';

export const GRID_COLUMNS = 8;
export const GRID_ROWS = 6;

export const getDistance = (startX: number, startY: number, endX: number, endY: number): number => {
  return Math.abs(startX - endX) + Math.abs(startY - endY);
};

export const isInRange = (attacker: UnitInstance, target: UnitInstance): boolean => {
  return getDistance(attacker.gridX, attacker.gridY, target.gridX, target.gridY) <= attacker.stats.range;
};

export const isValidPlacement = (unit: UnitInstance, gridX: number, gridY: number, team: Team): boolean => {
  if (gridX < 0 || gridX >= GRID_COLUMNS || gridY < 0 || gridY >= GRID_ROWS) {
    return false;
  }

  if (team === 'player') {
    return unit.team === team && gridY >= 0 && gridY <= 2;
  }

  return unit.team === team && gridY >= 3 && gridY <= 5;
};

