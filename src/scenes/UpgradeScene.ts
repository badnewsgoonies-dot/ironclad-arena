import Phaser from 'phaser';
import { UnitDef, UpgradeChoice, UpgradeDef, UnitInstance, UnitStats } from '../shared/types';
import { applyUpgrade, generateUpgradeOptions } from '../logic/UpgradeSystem';
import { BattleScene } from './BattleScene';
import { GameBridge } from '../bridge/GameBridge';
import { UnitCard } from '../ui/UnitCard';

interface UpgradeSceneData {
  playerTeam?: UnitInstance[];
  enemyTeam?: UnitInstance[];
  round?: number;
  gold?: number;
  options?: UpgradeChoice[];
  stats?: {
    rounds: number;
    unitsLost: number;
    damageDealt: number;
  };
}

export class UpgradeScene extends Phaser.Scene {
  static KEY = 'UpgradeScene';

  private playerTeam: UnitInstance[] = [];
  private enemyTeam: UnitInstance[] = [];
  private round = 1;
  private gold = 8;
  private selectedUnitId = '';
  private summary: { rounds: number; unitsLost: number; damageDealt: number } = {
    rounds: 1,
    unitsLost: 0,
    damageDealt: 0
  };
  private upgradeOptions: UpgradeChoice[] = [];

  constructor() {
    super({ key: UpgradeScene.KEY });
  }

  create(data: UpgradeSceneData = {}): void {
    this.cameras.main.setBackgroundColor('#10162c');
    this.playerTeam = data.playerTeam || this.registry.get('playerTeam') || [];
    this.enemyTeam = data.enemyTeam || this.registry.get('enemyTeam') || [];
    this.round = data.round || this.registry.get('roundNumber') || 1;
    this.summary = data.stats || this.summary;
    this.gold = data.gold || this.registry.get('playerGold') || this.gold;
    this.upgradeOptions = data.options && data.options.length > 0
      ? data.options
      : generateUpgradeOptions(this.playerTeam);
    this.selectedUnitId = this.playerTeam[0]?.id || '';

    this.add.text(24, 20, `UPGRADE PHASE - Round ${this.round}`, {
      color: '#deebff',
      fontSize: '32px',
      fontFamily: 'Trebuchet MS'
    });

    this.add.text(24, 62, `Gold: ${this.gold}`, {
      color: '#ffd86a',
      fontSize: '20px',
      fontFamily: 'Trebuchet MS'
    });

    this.add.text(24, 92, `Last battle stats: ${this.summary.damageDealt} dmg, ${this.summary.unitsLost} lost`, {
      color: '#a2bbde',
      fontSize: '16px',
      fontFamily: 'Trebuchet MS'
    });

    this.playerTeam.forEach((unit, index) => {
      const preview = new UnitCard(
        this,
        560,
        100 + index * 95,
        {
          unitClass: unit.def.unitClass,
          name: unit.def.name,
          baseStats: { ...unit.def.baseStats },
          tier: unit.def.tier,
          color: unit.def.color,
          description: unit.def.description,
          ability: unit.def.ability
        },
        {
          mode: 'team',
          onAction: () => {
            this.selectedUnitId = unit.id;
            this.renderSelectedMarker();
          }
        }
      );

      const marker = this.add.circle(540, 130 + index * 95, 7, unit.id === this.selectedUnitId ? 0x82ffb3 : 0x5f6f96);
      this.add.existing(preview);
      this.add.existing(marker);
      preview.setData('marker', marker);
      marker.setName(unit.id);
    });

    if (this.upgradeOptions.length === 0) {
      this.add.text(240, 500, 'No upgrades available', {
        color: '#b6ccff',
        fontSize: '20px',
        fontFamily: 'Trebuchet MS'
      });
    }

    this.upgradeOptions.forEach((choice, index) => {
      const upgrade = choice.upgrade;
      const x = 40 + (index % 3) * 260;
      const y = 470 + Math.floor(index / 3) * 130;
      const target = this.playerTeam.find((unit) => unit.id === choice.targetUnitId);
      const name = target ? target.def.name : 'Unknown';

      const card = this.add.rectangle(x + 90, y + 50, 230, 130, 0x27385a).setStrokeStyle(1, 0x84a7da);
      this.add.text(x + 90, y + 16, `${upgrade.name} -> ${name}`, {
        color: '#f7fbff',
        fontSize: '15px',
        fontFamily: 'Trebuchet MS',
        fontStyle: 'bold'
      }).setOrigin(0.5);
      this.add.text(x + 90, y + 44, `Cost: ${upgrade.cost}`, {
        color: '#ffd16d',
        fontSize: '14px',
        fontFamily: 'Trebuchet MS'
      }).setOrigin(0.5);
      this.add.text(x + 90, y + 66, upgrade.description, {
        color: '#d8e6ff',
        fontSize: '12px',
        fontFamily: 'Trebuchet MS',
        align: 'center',
        wordWrap: { width: 210 }
      }).setOrigin(0.5);

      if (index === 0 && target) {
        this.selectedUnitId = target.id;
        this.renderSelectedMarker();
      }

      card.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        const targetUnit = this.playerTeam.find((unit) => unit.id === choice.targetUnitId);
        if (!targetUnit) {
          return;
        }

        const upgraded = applyUpgrade(targetUnit, upgrade, this.gold);
        if (!upgraded) {
          return;
        }

        this.playerTeam = this.playerTeam.map((unit) =>
          unit.id === targetUnit.id ? upgraded.unit : unit
        );
        this.gold = upgraded.remainingGold;

        this.registry.set('playerGold', this.gold);
        GameBridge.getInstance().setUpgradeTeam(this.playerTeam);
        GameBridge.getInstance().onPhaseComplete('upgrade');
      });
    });

    const skipButton = this.add.rectangle(720, 690, 140, 42, 0x2f6f4b).setInteractive({ useHandCursor: true });
    this.add.text(720, 690, 'Skip', {
      color: '#e7f6ed',
      fontSize: '22px',
      fontFamily: 'Trebuchet MS'
    }).setOrigin(0.5);
    skipButton.on('pointerdown', () => {
      GameBridge.getInstance().setUpgradeTeam(this.playerTeam);
      GameBridge.getInstance().onPhaseComplete('upgrade');
    });

    this.renderSelectedMarker();
  }

  private renderSelectedMarker(): void {
    this.children.list.forEach((child) => {
      if (child instanceof Phaser.GameObjects.Ellipse && child.name) {
        child.setFillStyle(child.name === this.selectedUnitId ? 0x82ffb3 : 0x5f6f96);
      }
    });
  }
}
