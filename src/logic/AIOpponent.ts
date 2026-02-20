import { AIPlacementDecision, AIDraftDecision, Team, UnitDef, UnitInstance, UpgradeChoice } from '../shared/types';
import { getTierCost, pickUnit } from './DraftSystem';
import { isValidPlacement } from './GridLogic';
import { getUnitDef } from './UnitDefs';
import { isStatusActive } from './StatusSystem';

const isRanged = (unit: UnitDef): boolean => unit.baseStats.range >= 3;
const isHealer = (unit: UnitDef): boolean => unit.unitClass === 'Healer';

export const aiDraft = (pool: UnitDef[], gold: number, maxTeamSize = 5): UnitDef[] => {
  const available = [...pool];
  const picks: UnitDef[] = [];
  let remainingGold = gold;

  const pickOne = (candidate: UnitDef): void => {
    const index = available.findIndex((entry) => entry.unitClass === candidate.unitClass);
    if (index < 0) {
      return;
    }

    const result = pickUnit(available, index, remainingGold, picks.length, maxTeamSize);
    if (!result) {
      return;
    }

    picks.push(result.unit);
    available.splice(index, 1);
    remainingGold = result.remainingGold;
  };

  const healer = available.find(isHealer);
  if (healer && picks.length < maxTeamSize && remainingGold >= getTierCost(healer.tier)) {
    pickOne(healer);
  }

  const ranked = available
    .map((unit, index) => {
      const baseScore = isRanged(unit) ? 3 : 2;
      const diversityBonus = isHealer(unit) ? 4 : 0;
      const tierPenalty = unit.tier - 1;
      return { unit, score: baseScore + tierPenalty + diversityBonus, index };
    })
    .sort((a, b) => b.score - a.score || b.index - a.index)
    .map((entry) => entry.unit);

  let cursor = 0;
  while (picks.length < maxTeamSize && cursor < ranked.length) {
    const candidate = ranked[cursor];
    const result = pickUnit(available, available.findIndex((entry) => entry.unitClass === candidate.unitClass), remainingGold, picks.length, maxTeamSize);

    if (result) {
      picks.push(result.unit);
      const target = available.findIndex((entry) => entry.unitClass === result.unit.unitClass);
      if (target >= 0) {
        available.splice(target, 1);
      }
      remainingGold = result.remainingGold;
    }

    cursor += 1;
  }

  return picks;
};

const createDecision = (unitId: string, gridX: number, gridY: number, reason: string): AIPlacementDecision => ({
  unitId,
  gridX,
  gridY,
  reason,
});

export const aiPlacement = (team: UnitInstance[], teamSide: Team): AIPlacementDecision[] => {
  const frontLine = teamSide === 'player' ? 0 : 5;
  const backLine = teamSide === 'player' ? 2 : 3;

  const melee = team
    .filter((unit) => unit.def.baseStats.range < 3)
    .sort((a, b) => b.stats.def - a.stats.def);
  const ranged = team
    .filter((unit) => unit.def.baseStats.range >= 3)
    .sort((a, b) => b.stats.atk - a.stats.atk);

  const placements: AIPlacementDecision[] = [];
  let frontSlot = 0;
  let backSlot = 0;

  melee.forEach((unit) => {
    const x = frontSlot % 8;
    if (isValidPlacement(unit, x, frontLine, teamSide)) {
      placements.push(createDecision(unit.id, x, frontLine, 'Melee held in front.'));
      frontSlot += 1;
    }
  });

  ranged.forEach((unit) => {
    const x = backSlot % 8;
    if (isValidPlacement(unit, x, backLine, teamSide)) {
      placements.push(createDecision(unit.id, x, backLine, 'Ranged held in back.'));
      backSlot += 1;
    }
  });

  return placements;
};

export const aiUpgrade = (team: UnitInstance[], options: UpgradeChoice[], gold: number): UpgradeChoice | null => {
  if (gold <= 0 || options.length === 0) {
    return null;
  }

  const healerUnits = team.filter((unit) => unit.def.unitClass === 'Healer');
  const healOptions = options.filter((option) => option.upgrade.type === 'heal_full');
  const affordable = options.filter((option) => option.upgrade.cost <= gold);

  if (affordable.length === 0) {
    return null;
  }

  const prioritizedHealer = healerUnits.find((unit) =>
    affordable.some((option) => option.targetUnitId === unit.id && option.upgrade.type === 'heal_full'),
  );

  if (prioritizedHealer) {
    const healerChoice = affordable.find((option) => option.targetUnitId === prioritizedHealer.id && option.upgrade.type === 'heal_full');
    if (healerChoice) {
      return healerChoice;
    }
  }

  return affordable.sort((a, b) => b.upgrade.cost - a.upgrade.cost)[0];
};

export const getHealerDraftNote = (): AIDraftDecision => ({
  unitClass: getUnitDef('Healer').unitClass,
  reason: 'Healer adds early support and stabilizes team life.',
});

