import Phaser from 'phaser';
import { BattleResult, CombatResult, RoundState, UnitDef, UnitInstance } from '../shared/types';
import { GameController } from '../logic/GameController';
import { generateUpgradeOptions } from '../logic/UpgradeSystem';
import { BattleScene } from '../scenes/BattleScene';
import { DefeatScene } from '../scenes/DefeatScene';
import { DraftScene } from '../scenes/DraftScene';
import { PlacementScene } from '../scenes/PlacementScene';
import { TitleScene } from '../scenes/TitleScene';
import { UpgradeScene } from '../scenes/UpgradeScene';
import { VictoryScene } from '../scenes/VictoryScene';

interface BattleSummary {
  rounds: number;
  unitsLost: number;
  damageDealt: number;
}

export class GameBridge {
  private static instance: GameBridge | null = null;
  private readonly controller: GameController;
  private game: Phaser.Game | null = null;
  private lastBattleSummary: BattleSummary = {
    rounds: 1,
    unitsLost: 0,
    damageDealt: 0,
  };

  private constructor() {
    this.controller = new GameController(5);
  }

  public static getInstance(): GameBridge {
    if (!GameBridge.instance) {
      GameBridge.instance = new GameBridge();
    }

    return GameBridge.instance;
  }

  public init(game: Phaser.Game): void {
    this.game = game;
  }

  public startNewGame(): void {
    const state = this.controller.startGame();
    this.launchPhase(state.phase);
  }

  public setDraftSelection(playerTeam: UnitInstance[], draftPool: UnitDef[], playerGold: number): void {
    this.controller.setDraftSelection(playerTeam, draftPool, playerGold);
  }

  public setPlacementTeam(playerTeam: UnitInstance[]): void {
    this.controller.setPlacement(playerTeam);
  }

  public setUpgradeTeam(playerTeam: UnitInstance[]): void {
    this.controller.setUpgradeTeam(playerTeam);
  }

  public onPhaseComplete(phase: RoundState['phase']): void {
    const current = this.controller.getCurrentState();
    if (current.phase !== phase) {
      return;
    }

    const next = this.controller.nextPhase();
    this.launchPhase(next.phase);
  }

  private launchPhase(phase: RoundState['phase']): void {
    const state = this.controller.getCurrentState();

    switch (phase) {
      case 'draft':
        this.startScene(DraftScene.KEY, {
          pool: state.draftPool,
          gold: state.playerGold,
          round: state.roundNumber,
        });
        break;

      case 'placement':
        this.startScene(PlacementScene.KEY, {
          playerTeam: state.playerTeam,
          enemyTeam: state.enemyTeam,
          round: state.roundNumber,
        });
        break;

      case 'battle':
        const battle = this.controller.simulateBattle();
        const combatResult = this.flattenBattleResults(battle);
        this.lastBattleSummary = this.getBattleSummary(state, battle);

        this.startScene(BattleScene.KEY, {
          playerTeam: state.playerTeam,
          enemyTeam: state.enemyTeam,
          round: state.roundNumber,
          results: combatResult,
          battleResult: battle,
          stats: this.lastBattleSummary,
        });
        break;

      case 'upgrade': {
        const upgradeOptions = generateUpgradeOptions(state.playerTeam);
        const target = this.controller.getLastBattle();
        this.lastBattleSummary = this.getBattleSummary(state, target || {
          winner: 'player',
          turns: [],
          totalTurns: 0,
          survivingUnits: [],
        });

        this.startScene(UpgradeScene.KEY, {
          playerTeam: state.playerTeam,
          enemyTeam: state.enemyTeam,
          round: state.roundNumber,
          gold: state.playerGold,
          options: upgradeOptions,
          stats: this.lastBattleSummary,
        });
        break;
      }

      case 'victory':
        this.startScene(VictoryScene.KEY, {
          rounds: this.lastBattleSummary.rounds,
          unitsLost: this.lastBattleSummary.unitsLost,
          damageDealt: this.lastBattleSummary.damageDealt,
        });
        break;

      case 'defeat':
        this.startScene(DefeatScene.KEY, {
          rounds: this.lastBattleSummary.rounds,
          unitsLost: this.lastBattleSummary.unitsLost,
          damageDealt: this.lastBattleSummary.damageDealt,
        });
        break;

      default:
        this.startScene(TitleScene.KEY);
        break;
    }
  }

  private getBattleSummary(state: { roundNumber: number; playerTeam: UnitInstance[] }, battle?: BattleResult): BattleSummary {
    if (!battle) {
      return {
        rounds: state.roundNumber,
        unitsLost: 0,
        damageDealt: 0,
      };
    }

    const unitsLost = state.playerTeam.filter((unit) => !battle.survivingUnits.includes(unit.id)).length;

    const damageDealt = battle.turns.reduce((total, turn) => {
      const turnDamage = turn.actions.reduce((subtotal, result) => subtotal + Math.max(0, result.damage), 0);
      return total + turnDamage;
    }, 0);

    return {
      rounds: state.roundNumber,
      unitsLost,
      damageDealt,
    };
  }

  private flattenBattleResults(battle: BattleResult): CombatResult[] {
    return battle.turns.flatMap((turn) => turn.actions);
  }

  private startScene(key: string, data?: Record<string, unknown>): void {
    if (!this.game) {
      throw new Error('GameBridge requires init(game) before starting scenes');
    }

    this.game.scene.start(key, data ?? {});
  }
}
