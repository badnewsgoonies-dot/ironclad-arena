import Phaser from 'phaser';
import { UnitDef, UnitInstance } from '../shared/types';
import { generateDraftPool, pickUnit } from '../logic/DraftSystem';
import { createUnit } from '../logic/UnitFactory';
import { UnitCard } from '../ui/UnitCard';
import { GameBridge } from '../bridge/GameBridge';

interface DraftSceneData {
  pool?: UnitDef[];
  gold?: number;
  round?: number;
}

export class DraftScene extends Phaser.Scene {
  static KEY = 'DraftScene';

  private selectedUnits: UnitDef[] = [];
  private draftPool: UnitDef[] = [];
  private selectedText!: Phaser.GameObjects.Text;
  private teamListText!: Phaser.GameObjects.Text;
  private goldText!: Phaser.GameObjects.Text;
  private gold = 10;
  private readonly maxTeamSize = 5;

  constructor() {
    super({ key: DraftScene.KEY });
  }

  create(data: DraftSceneData = {}): void {
    this.cameras.main.setBackgroundColor('#0b1430');
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const poolFromData = data.pool;
    const initialPool = poolFromData && poolFromData.length > 0 ? [...poolFromData] : generateDraftPool(8);
    this.draftPool = [...initialPool];

    this.selectedUnits = [];
    this.gold = data.gold ?? this.registry.get('playerGold') ?? 10;
    this.gold = Math.max(0, this.gold);

    this.add.rectangle(width / 2, height / 2, width, height, 0x070d1c).setAlpha(0.9);

    this.add.text(24, 18, 'DRAFT PHASE', {
      fontFamily: 'Georgia',
      color: '#eff8ff',
      fontSize: '36px'
    });

    this.goldText = this.add.text(width - 220, 24, `Gold: ${this.gold}`, {
      fontFamily: 'Georgia',
      color: '#ffe59b',
      fontSize: '24px'
    }).setName('gold');

    const poolY = 80;
    const cardStartX = 24;
    const visiblePool = this.draftPool.slice(0, 5);
    visiblePool.forEach((unitDef, index) => {
      const x = cardStartX + index * 228;
      const card = new UnitCard(
        this,
        x,
        poolY,
        unitDef,
        {
          mode: 'draft',
          onAction: () => this.pickCard(unitDef)
        }
      );

      this.add.existing(card);

      const button = this.add.rectangle(x + 70, poolY + 255, 120, 34, 0x1f4878)
        .setStrokeStyle(1, 0x9cc4ff)
        .setInteractive({ useHandCursor: true });
      this.add.text(x + 70, poolY + 255, 'Pick', {
        fontFamily: 'Georgia',
        color: '#f5fbff',
        fontSize: '18px'
      }).setOrigin(0.5);

      button.on('pointerdown', () => this.pickCard(unitDef));
    });

    this.selectedText = this.add.text(
      width - 220,
      height - 70,
      `Drafted: ${this.selectedUnits.length} / ${this.maxTeamSize}`,
      {
        fontFamily: 'Georgia',
        color: '#b4d8ff',
        fontSize: '18px'
      }
    );

    const sidebarX = width - 210;
    this.add.rectangle(sidebarX, 80, 190, 220, 0x0d1832, 0.95).setOrigin(0, 0);
    this.add.text(sidebarX + 12, 92, 'Team Preview', {
      fontFamily: 'Georgia',
      color: '#d8e7ff',
      fontSize: '18px'
    });

    this.teamListText = this.add.text(sidebarX + 12, 124, 'No units', {
      fontFamily: 'Georgia',
      color: '#d4e9ff',
      fontSize: '14px',
      wordWrap: {
        width: 165
      }
    });

    const passButton = this.add.rectangle(width / 2 - 130, height - 30, 140, 40, 0x23476f)
      .setStrokeStyle(1, 0x79a5e9)
      .setInteractive({ useHandCursor: true });
    this.add.text(width / 2 - 130, height - 30, 'Pass', {
      fontFamily: 'Georgia',
      color: '#e8f4ff',
      fontSize: '20px'
    }).setOrigin(0.5);
    passButton.on('pointerdown', () => this.confirmDraft());

    const confirmButton = this.add.rectangle(width / 2 + 130, height - 30, 170, 40, 0x1e5fbe)
      .setStrokeStyle(1, 0x8dc0ff)
      .setInteractive({ useHandCursor: true });
    this.add.text(width / 2 + 130, height - 30, 'Confirm', {
      fontFamily: 'Georgia',
      color: '#f8fcff',
      fontSize: '20px'
    }).setOrigin(0.5);
    confirmButton.on('pointerdown', () => this.confirmDraft());
  }

  private pickCard(unitDef: UnitDef): void {
    if (this.selectedUnits.length >= this.maxTeamSize) {
      return;
    }

    const index = this.draftPool.findIndex((candidate) => candidate === unitDef);
    if (index < 0) {
      return;
    }

    const result = pickUnit(this.draftPool, index, this.gold, this.selectedUnits.length, this.maxTeamSize);
    if (!result) {
      return;
    }

    this.draftPool = result.remainingPool;
    this.gold = result.remainingGold;
    this.selectedUnits.push(result.unit);

    this.selectedText.setText(`Drafted: ${this.selectedUnits.length} / ${this.maxTeamSize}`);
    this.goldText.setText(`Gold: ${this.gold}`);
    this.refreshTeamSidebar();
  }

  private confirmDraft(): void {
    const units: UnitInstance[] = this.selectedUnits.map((def, index) =>
      createUnit(def, 'player', index % 5, 0)
    );

    GameBridge.getInstance().setDraftSelection(units, this.draftPool, this.gold);
    GameBridge.getInstance().onPhaseComplete('draft');
  }

  private refreshTeamSidebar(): void {
    const names = this.selectedUnits.map((unit) => unit.name).join('\n');
    this.teamListText.setText(names || 'No units');
  }
}
