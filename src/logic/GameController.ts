import {
  BattleResult,
  RoundState,
  UnitDef,
  UnitInstance,
} from '../shared/types';
import { aiDraft, aiPlacement, aiUpgrade } from './AIOpponent';
import { advanceRound, createRoundState, generateEnemyTeam } from './RoundManager';
import { generateDraftPool, pickUnit } from './DraftSystem';
import { createUnit } from './UnitFactory';
import { simulateBattle as runBattleSimulation } from './CombatEngine';
import { generateUpgradeOptions, applyUpgrade } from './UpgradeSystem';
import { isValidPlacement } from './GridLogic';

export class GameController {
  private state: RoundState;
  private lastBattle?: BattleResult;
  private readonly maxTeamSize: number;
  private pendingDraft:
    | {
        playerTeam: UnitInstance[];
        draftPool: UnitDef[];
        playerGold: number;
      }
    | null = null;
  private pendingPlacement: UnitInstance[] | null = null;
  private pendingUpgradeTeam: UnitInstance[] | null = null;

  constructor(maxTeamSize = 5) {
    this.maxTeamSize = maxTeamSize;
    this.state = createRoundState();
  }

  public startGame(): RoundState {
    this.state = {
      ...createRoundState(),
      playerTeam: [],
      enemyTeam: generateEnemyTeam(1),
    };
    this.lastBattle = undefined;
    this.pendingDraft = null;
    this.pendingPlacement = null;
    this.pendingUpgradeTeam = null;
    return this.getCurrentState();
  }

  public getCurrentState(): RoundState {
    return {
      ...this.state,
      playerTeam: this.state.playerTeam.map((unit) => ({ ...unit })),
      enemyTeam: this.state.enemyTeam.map((unit) => ({ ...unit })),
      draftPool: [...this.state.draftPool],
    };
  }

  private cloneUnit(unit: UnitInstance): UnitInstance {
    return {
      ...unit,
      stats: { ...unit.stats },
      statuses: unit.statuses.map((status) => ({ ...status })),
      def: {
        ...unit.def,
        ability: { ...unit.def.ability },
      },
    };
  }

  private cloneTeam(team: UnitInstance[]): UnitInstance[] {
    return team.map((entry) => this.cloneUnit(entry));
  }

  private cloneBattle(result: BattleResult): BattleResult {
    return {
      ...result,
      turns: result.turns.map((turn) => ({
        ...turn,
        actions: turn.actions.map((action) => ({ ...action })),
        unitsKilled: [...turn.unitsKilled],
      })),
      survivingUnits: [...result.survivingUnits],
    };
  }

  public getLastBattle(): BattleResult | undefined {
    return this.lastBattle ? this.cloneBattle(this.lastBattle) : undefined;
  }

  public simulateBattle(): BattleResult {
    const result = runBattleSimulation(this.state.playerTeam, this.state.enemyTeam);
    this.lastBattle = this.cloneBattle(result);
    return this.getLastBattle() || result;
  }

  public setDraftSelection(
    playerTeam: UnitInstance[],
    draftPool: UnitDef[],
    playerGold: number
  ): void {
    this.pendingDraft = {
      playerTeam: this.cloneTeam(playerTeam),
      draftPool: [...draftPool],
      playerGold,
    };
  }

  public setPlacement(playerTeam: UnitInstance[]): void {
    this.pendingPlacement = this.cloneTeam(playerTeam);
  }

  public setUpgradeTeam(playerTeam: UnitInstance[]): void {
    this.pendingUpgradeTeam = this.cloneTeam(playerTeam);
  }

  private setUnitPositions(
    units: UnitInstance[],
    placements: ReturnType<typeof aiPlacement>,
  ): UnitInstance[] {
    const mapped = new Map(units.map((entry) => [entry.id, entry]));
    const next = [...units];

    placements.forEach((placement) => {
      const target = mapped.get(placement.unitId);
      if (!target) {
        return;
      }

      if (isValidPlacement(target, placement.gridX, placement.gridY, target.team)) {
        mapped.set(placement.unitId, { ...target, gridX: placement.gridX, gridY: placement.gridY });
      }
    });

    mapped.forEach((unit) => {
      const index = next.findIndex((entry) => entry.id === unit.id);
      if (index >= 0) {
        next[index] = unit;
      }
    });

    return next;
  }

  public nextPhase(): RoundState {
    if (this.state.phase === 'victory' || this.state.phase === 'defeat') {
      return this.state;
    }

    switch (this.state.phase) {
      case 'draft': {
        if (this.pendingDraft) {
          const { playerTeam, draftPool, playerGold } = this.pendingDraft;
          this.pendingDraft = null;

          this.state = {
            ...this.state,
            playerTeam: this.cloneTeam(playerTeam),
            draftPool: [...draftPool],
            playerGold,
            phase: 'placement',
          };
          return this.state;
        }

        const picks: UnitInstance[] = [];
        let gold = this.state.playerGold;
        let pool = [...this.state.draftPool];

        const desired = Math.min(this.maxTeamSize, 5);
        const draft = aiDraft(pool, gold, desired);

        draft.forEach((definition) => {
          if (picks.length >= desired) {
            return;
          }

          const idx = pool.findIndex((entry) => entry.unitClass === definition.unitClass);
          if (idx < 0) {
            return;
          }

          const result = pickUnit(pool, idx, gold, picks.length, desired);
          if (!result) {
            return;
          }

          pool = result.remainingPool;
          gold = result.remainingGold;
          picks.push(createUnit(definition, 'player', 0, 0));
        });

        while (picks.length < desired) {
          if (pool.length === 0) {
            break;
          }

          const pick = pool[0];
          const result = pickUnit(pool, 0, gold, picks.length, desired);
          if (!result) {
            break;
          }

          pool = result.remainingPool;
          gold = result.remainingGold;
          picks.push(createUnit(pick, 'player', 0, 0));
        }

        const finalPicks = picks.slice(0, desired).map((unit, index) => createUnit(unit.def, 'player', index % 5, 0));

        this.state = {
          ...this.state,
          playerGold: gold,
          draftPool: pool,
          playerTeam: finalPicks,
          enemyTeam: generateEnemyTeam(this.state.roundNumber),
          phase: 'placement',
        };
        return this.state;
      }

      case 'placement': {
        const playerPlacement = aiPlacement(this.state.playerTeam, 'player');
        const enemyPlacement = aiPlacement(this.state.enemyTeam, 'enemy');

        const playerTeam = this.pendingPlacement
          ? this.pendingPlacement
          : this.setUnitPositions(this.state.playerTeam, playerPlacement);

        this.pendingPlacement = null;

        this.state = {
          ...this.state,
          playerTeam: this.cloneTeam(playerTeam),
          enemyTeam: this.setUnitPositions(this.state.enemyTeam, enemyPlacement),
          phase: 'battle',
        };
        return this.state;
      }

      case 'battle': {
        const result = this.lastBattle || this.simulateBattle();
        this.lastBattle = this.cloneBattle(result);

        if (result.winner === 'player') {
          this.state = {
            ...this.state,
            phase: 'upgrade',
          };
          return this.state;
        }

        this.state = {
          ...this.state,
          phase: 'defeat',
        };
        return this.state;
      }

      case 'upgrade': {
        const fallbackBattle: BattleResult = this.lastBattle || {
          winner: 'enemy',
          turns: [],
          totalTurns: 0,
          survivingUnits: [],
        };

        if (this.pendingUpgradeTeam) {
          this.state = {
            ...this.state,
            playerTeam: this.cloneTeam(this.pendingUpgradeTeam),
          };
          this.pendingUpgradeTeam = null;
        } else {
          const options = generateUpgradeOptions(this.state.playerTeam);
          const choice = aiUpgrade(this.state.playerTeam, options, this.state.playerGold);

          if (choice) {
            const target = this.state.playerTeam.find((entry) => entry.id === choice.targetUnitId);
            if (target) {
              const upgraded = applyUpgrade(target, choice.upgrade, this.state.playerGold);
              if (upgraded) {
                this.state = {
                  ...this.state,
                  playerGold: upgraded.remainingGold,
                  playerTeam: this.state.playerTeam.map((entry) =>
                    entry.id === target.id ? upgraded.unit : entry,
                  ),
                };
              }
            }
          }
        }

        if (this.pendingDraft) {
          this.pendingDraft = null;
        }

        const next = advanceRound(this.state, this.lastBattle || fallbackBattle);
        this.state = {
          ...next,
          playerTeam: this.state.playerTeam,
          enemyTeam: next.enemyTeam,
          draftPool: next.draftPool.length > 0 ? next.draftPool : generateDraftPool(8),
        };
        return this.state;
      }

      default:
        return this.state;
    }
  }

  public simulate(): RoundState {
    let safety = 0;
    while (this.state.phase !== 'victory' && this.state.phase !== 'defeat' && safety < 64) {
      this.nextPhase();
      safety += 1;
    }
    return this.getCurrentState();
  }
}
