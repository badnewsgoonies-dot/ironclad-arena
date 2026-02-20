import { describe, expect, it } from 'vitest';
import { BattleResult, UnitInstance } from '../shared/types';
import { advanceRound, createRoundState, generateEnemyTeam } from '../logic/RoundManager';

describe('RoundManager', () => {
  it('starts rounds with expected defaults', () => {
    const state = createRoundState();

    expect(state.roundNumber).toBe(1);
    expect(state.phase).toBe('draft');
    expect(state.maxRounds).toBe(10);
    expect(state.playerGold).toBe(5);
    expect(state.playerTeam).toHaveLength(0);
  });

  it('grants increasing gold income and advances rounds after wins', () => {
    const initial = createRoundState();
    const victory: BattleResult = {
      winner: 'player',
      turns: [],
      totalTurns: 1,
      survivingUnits: [],
    };

    const afterRound = advanceRound(initial, victory);
    expect(afterRound.roundNumber).toBe(2);
    expect(afterRound.playerGold).toBe(11);
    expect(afterRound.phase).toBe('draft');
  });

  it('declares defeat on player loss', () => {
    const initial = createRoundState();
    const defeat: BattleResult = {
      winner: 'enemy',
      turns: [],
      totalTurns: 1,
      survivingUnits: [],
    };

    const afterRound = advanceRound(initial, defeat);
    expect(afterRound.phase).toBe('defeat');
  });

  it('scales enemies by round number', () => {
    const roundOne = generateEnemyTeam(1);
    const roundSix = generateEnemyTeam(6);

    expect(roundSix[0].level).toBeGreaterThanOrEqual(roundOne[0].level);
  });

  it('ends with victory after configured max rounds', () => {
    const initial = createRoundState(1, 3);
    const playerWin: BattleResult = {
      winner: 'player',
      turns: [],
      totalTurns: 1,
      survivingUnits: [],
    };

    const after = advanceRound(advanceRound(advanceRound(initial, playerWin), playerWin), playerWin);
    expect(after.phase).toBe('victory');
  });
});
