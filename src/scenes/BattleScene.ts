import Phaser from 'phaser';
import { BattleResult, CombatResult, UnitInstance } from '../shared/types';
import { CombatBridge } from '../bridge/CombatBridge';
import { GameBridge } from '../bridge/GameBridge';
import { GridRenderer } from '../render/GridRenderer';
import { UnitRenderer } from '../render/UnitRenderer';
import { HUD } from '../ui/HUD';
import { simulateBattle } from '../logic/CombatEngine';
import { ParticleManager } from '../render/ParticleManager';
import { ScreenEffects } from '../render/ScreenEffects';

interface BattleSceneData {
  playerTeam?: UnitInstance[];
  enemyTeam?: UnitInstance[];
  round?: number;
  results?: CombatResult[];
  battleResult?: BattleResult;
  stats?: {
    rounds: number;
    unitsLost: number;
    damageDealt: number;
  };
}

interface BattleSummary {
  rounds: number;
  unitsLost: number;
  damageDealt: number;
}

export class BattleScene extends Phaser.Scene {
  static KEY = 'BattleScene';

  private playerTeam: UnitInstance[] = [];
  private enemyTeam: UnitInstance[] = [];
  private round = 1;
  private readonly gridRenderer: GridRenderer;
  private readonly unitRenderer: UnitRenderer;
  private readonly sceneHud: HUD;
  private nextRoundButton!: Phaser.GameObjects.Rectangle;
  private nextRoundText!: Phaser.GameObjects.Text;
  private summary: BattleSummary = {
    rounds: 1,
    unitsLost: 0,
    damageDealt: 0,
  };

  constructor() {
    super({ key: BattleScene.KEY });
    this.gridRenderer = new GridRenderer(this, { cols: 8, rows: 6, tileSize: 64, originX: 28, originY: 72 });
    this.unitRenderer = new UnitRenderer(this, 64, 28, 72);
    this.sceneHud = new HUD(this, 0, 0, {
      round: this.round,
      gold: 0,
      phase: 'battle'
    });
  }

  create(data: BattleSceneData = {}): void {
    this.cameras.main.setBackgroundColor('#0b0f1f');
    this.playerTeam = data.playerTeam || this.registry.get('playerTeam') || [];
    this.enemyTeam = data.enemyTeam || this.registry.get('enemyTeam') || [];
    this.round = data.round || this.registry.get('roundNumber') || 1;
    this.summary = data.stats || this.summary;

    this.gridRenderer.drawGrid(this);
    this.renderUnits(this.playerTeam);
    this.renderUnits(this.enemyTeam);

    this.sceneHud.setPosition(30, 16);
    this.add.existing(this.sceneHud);
    this.sceneHud.update(this.round, 0, 'BATTLE');

    this.nextRoundButton = this.add.rectangle(700, 680, 220, 44, 0x2447a8)
      .setStrokeStyle(1, 0x8ab3ff)
      .setInteractive({ useHandCursor: true })
      .setVisible(false);
    this.nextRoundText = this.add.text(700, 680, 'Next Round', {
      color: '#d6e9ff',
      fontSize: '22px',
      fontFamily: 'Trebuchet MS'
    }).setOrigin(0.5).setVisible(false);

    this.nextRoundButton.on('pointerdown', () => {
      GameBridge.getInstance().onPhaseComplete('battle');
    });

    const battleResult = data.battleResult || simulateBattle(this.playerTeam, this.enemyTeam);
    const combatResults = data.results ?? battleResult.turns.flatMap((turn) => turn.actions);

    this.time.delayedCall(300, () => {
      void this.playCombat(battleResult, combatResults);
    });
  }

  private async playCombat(battleResult: BattleResult, results: CombatResult[]): Promise<void> {
    const particleManager = new ParticleManager(this);
    const screenEffects = new ScreenEffects(this);
    const combatBridge = new CombatBridge(this.unitRenderer, particleManager, screenEffects);

    await combatBridge.playBattle(this, results);

    const playerAlive = this.playerTeam.some((unit) => unit.stats.hp > 0);
    const enemyAlive = this.enemyTeam.some((unit) => unit.stats.hp > 0);
    const playerRoundLosses = this.playerTeam.filter((unit) => unit.stats.hp <= 0).length;
    this.summary.unitsLost = Math.max(this.summary.unitsLost, playerRoundLosses);
    this.summary.damageDealt = this.summary.damageDealt || battleResult.turns.reduce((total, turn) => {
      return total + turn.actions.reduce((count, action) => count + Math.max(0, action.damage), 0);
    }, 0);

    this.sceneHud.update(this.round, 0, battleResult.winner === 'player' ? 'VICTORY' : 'DEFEAT');

    this.nextRoundText.setText(`Continue (${playerAlive && enemyAlive ? 'next' : battleResult.winner === 'player' ? 'upgrade' : 'result'})`);
    if (battleResult.winner === 'enemy') {
      this.nextRoundText.setText('Defeat');
    }

    this.nextRoundButton.setVisible(true);
    this.nextRoundText.setVisible(true);
    this.nextRoundText.setPosition(700, 680);
  }

  private renderUnits(team: UnitInstance[]): void {
    team.forEach((unit) => {
      if (unit.stats.hp > 0) {
        this.unitRenderer.renderUnit(this, unit);
      }
    });
  }
}
