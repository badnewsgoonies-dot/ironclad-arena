import { BattleResult, RoundState, Team, UnitInstance } from '../shared/types';
import { createUnit, levelUp } from './UnitFactory';
import { ALL_UNIT_DEFS } from './UnitDefs';
import { generateDraftPool } from './DraftSystem';

export const createRoundState = (maxRounds = 10, playerGold = 5): RoundState => ({
  roundNumber: 1,
  phase: 'draft',
  playerGold,
  playerTeam: [],
  enemyTeam: [],
  draftPool: generateDraftPool(8),
  maxRounds,
});

const scaleLevelByRound = (round: number): number => Math.max(1, Math.ceil(round / 2));

export const generateEnemyTeam = (round: number): UnitInstance[] => {
  const teamSize = Math.min(5, 2 + Math.floor(round / 2));
  const enemyTeam: UnitInstance[] = [];

  const baseOffset = round - 1;
  const level = scaleLevelByRound(round);

  for (let index = 0; index < teamSize; index += 1) {
    const def = ALL_UNIT_DEFS[(baseOffset + index * 3) % ALL_UNIT_DEFS.length];
    const startX = index % 5;
    const startY = 3 + Math.floor(index / 5);
    let unit = createUnit(def, 'enemy', startX, startY, 1);

    for (let growth = 1; growth < level; growth += 1) {
      unit = levelUp(unit);
    }

    enemyTeam.push(unit);
  }

  return enemyTeam;
};

export const advanceRound = (state: RoundState, result: BattleResult): RoundState => {
  if (result.winner === 'enemy') {
    return {
      ...state,
      phase: 'defeat',
    };
  }

  const nextRound = state.roundNumber + 1;
  if (nextRound > state.maxRounds) {
    return {
      ...state,
      phase: 'victory',
      roundNumber: nextRound,
    };
  }

  return {
    ...state,
    roundNumber: nextRound,
    phase: 'draft',
    playerGold: state.playerGold + (5 + state.roundNumber),
    draftPool: generateDraftPool(8),
    enemyTeam: generateEnemyTeam(nextRound),
  };
};
