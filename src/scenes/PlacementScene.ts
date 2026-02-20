import Phaser from 'phaser';
import { UnitInstance } from '../shared/types';
import { isValidPlacement } from '../logic/GridLogic';
import { GridRenderer } from '../render/GridRenderer';
import { UnitRenderer } from '../render/UnitRenderer';
import { GameBridge } from '../bridge/GameBridge';
import { BattleScene } from './BattleScene';

interface PlacementSceneData {
  playerTeam?: UnitInstance[];
  enemyTeam?: UnitInstance[];
  round?: number;
}

export class PlacementScene extends Phaser.Scene {
  static KEY = 'PlacementScene';

  private readonly grid: GridRenderer;
  private readonly unitRenderer: UnitRenderer;
  private readonly gridCols = 8;
  private readonly gridRows = 6;
  private readonly tileSize = 64;
  private readonly unitOriginX = 28;
  private readonly unitOriginY = 76;

  private playerTeam: UnitInstance[] = [];
  private enemyTeam: UnitInstance[] = [];
  private round = 1;
  private sidebarEntries: Phaser.GameObjects.Text[] = [];

  constructor() {
    super({ key: PlacementScene.KEY });
    this.grid = new GridRenderer(this, {
      cols: this.gridCols,
      rows: this.gridRows,
      tileSize: this.tileSize,
      originX: this.unitOriginX,
      originY: this.unitOriginY
    });
    this.unitRenderer = new UnitRenderer(this, this.tileSize, this.unitOriginX, this.unitOriginY);
  }

  create(data: PlacementSceneData = {}): void {
    this.cameras.main.setBackgroundColor('#0d1220');
    this.playerTeam = data.playerTeam || this.registry.get('playerTeam') || [];
    this.enemyTeam = data.enemyTeam || this.registry.get('enemyTeam') || [];
    this.round = data.round || this.registry.get('roundNumber') || 1;

    this.sidebarEntries = [];
    this.grid.drawGrid(this);

    this.add.text(28, 30, `Placement - Round ${this.round}`, {
      color: '#dfe9ff',
      fontSize: '30px',
      fontFamily: 'Trebuchet MS',
      fontStyle: 'bold'
    });

    const sideX = this.unitOriginX + this.gridCols * this.tileSize + 56;
    this.add.rectangle(sideX + 100, 320, 230, 540, 0x121b31, 0.9).setOrigin(0.5);
    this.add.text(sideX + 20, 70, 'Drag your units', {
      color: '#d4e4ff',
      fontSize: '22px',
      fontFamily: 'Trebuchet MS'
    });

    const confirm = this.add.rectangle(sideX + 100, 680, 190, 44, 0x2f64b5)
      .setStrokeStyle(1, 0x93b4ff)
      .setInteractive({ useHandCursor: true });
    this.add.text(sideX + 100, 680, 'Confirm', {
      color: '#fff',
      fontSize: '22px',
      fontFamily: 'Trebuchet MS'
    }).setOrigin(0.5);

    confirm.on('pointerdown', () => {
      GameBridge.getInstance().setPlacementTeam(this.playerTeam);
      GameBridge.getInstance().onPhaseComplete('placement');
    });

    this.renderSidebarUnits(sideX + 100);
    this.renderPlacedUnits();
    this.setupDrag(sideX + 100);
  }

  private setupDrag(sideX: number): void {
    const droppableGroup = this.add.group();
    const dragIconSpacing = 66;

    this.playerTeam.forEach((unit, index) => {
      const startX = sideX;
      const startY = 130 + index * dragIconSpacing;
      const icon = this.add.image(startX, startY, `unit-${unit.def.unitClass.toLowerCase()}-t${unit.def.tier}`)
        .setDisplaySize(44, 44)
        .setInteractive({ draggable: true });

      icon.setData('unitId', unit.id);
      icon.setData('originalX', startX);
      icon.setData('originalY', startY);
      droppableGroup.add(icon);

      this.add.text(startX + 46, startY - 8, unit.def.name, {
        color: '#d8e7ff',
        fontSize: '12px',
        fontFamily: 'Trebuchet MS'
      });
    });

    this.input.setDraggable(droppableGroup.getChildren());

    this.input.on('drag', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.GameObject) => {
      const game = gameObject as Phaser.GameObjects.Image;
      this.grid.clearHighlights();
      const dragPos = this.grid.getCellAt(this.input.activePointer);
      if (dragPos) {
        const unitId = game.getData('unitId') as string;
        const unit = this.playerTeam.find((candidate) => candidate.id === unitId);
        if (unit && isValidPlacement(unit, dragPos.x, dragPos.y, unit.team)) {
          this.grid.highlightCell(dragPos.x, dragPos.y, 0x1e90ff);
        }
      }
    });

    this.input.on('drag', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.GameObject, dragX: number, dragY: number) => {
      const game = gameObject as Phaser.GameObjects.Image;
      game.x = dragX;
      game.y = dragY;
    });

    this.input.on('dragend', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.GameObject) => {
      const game = gameObject as Phaser.GameObjects.Image;
      const unitId = game.getData('unitId') as string;
      const pos = this.grid.getCellAt(this.input.activePointer);
      const unit = this.playerTeam.find((candidate) => candidate.id === unitId);
      const current = this.findPlacedIndex(unitId);

      if (unit && pos && isValidPlacement(unit, pos.x, pos.y, unit.team)) {
        unit.gridX = pos.x;
        unit.gridY = pos.y;
        this.unitRenderer.renderUnit(this, unit);

        if (current === -1) {
          const iconText = this.sidebarEntries.find((entry) => entry.name === unitId);
          if (iconText) {
            iconText.setColor('#75e0a4');
          }
        }
      } else {
        game.x = game.getData('originalX');
        game.y = game.getData('originalY');
      }

      this.grid.clearHighlights();
    });
  }

  private renderSidebarUnits(sideX: number): void {
    this.playerTeam.forEach((unit, index) => {
      const text = this.add.text(sideX - 90, 128 + index * 66, `${unit.def.name}`, {
        color: '#dbe9ff',
        fontSize: '12px',
        fontFamily: 'Trebuchet MS'
      });
      text.setName(unit.id);
      this.sidebarEntries.push(text);
    });
  }

  private renderPlacedUnits(): void {
    this.playerTeam.forEach((unit) => {
      if (unit.gridY >= 0 && unit.gridY < this.gridRows) {
        this.unitRenderer.renderUnit(this, unit);
      }
    });
  }

  private findPlacedIndex(unitId: string): number {
    return this.playerTeam.findIndex((unit) => unit.id === unitId);
  }

  private createEnemyTeam(): UnitInstance[] {
    const enemyPool = this.enemyTeam.length > 0 ? this.enemyTeam : [];
    if (enemyPool.length > 0) {
      return enemyPool;
    }

    const enemyTeam: UnitInstance[] = [];
    for (let i = 0; i < 5; i += 1) {
      enemyTeam.push({
        id: `enemy-${i}`,
        def: {
          unitClass: 'Ranger',
          name: `Enemy Ranger ${i + 1}`,
          baseStats: {
            hp: 28 + i * 2,
            maxHp: 28 + i * 2,
            atk: 4,
            def: 2,
            spd: 2,
            range: 2,
            critChance: 10,
            critMultiplier: 1.4
          },
          tier: (i % 3 + 1) as 1 | 2 | 3,
          color: 0xe74d4d,
          description: 'Hostile AI unit',
          ability: {
            name: 'Enemy Attack',
            cooldown: 1,
            currentCooldown: 0,
            damage: 4,
            healAmount: 0,
            aoeRadius: 0,
            targetType: 'enemy',
            description: 'Attack nearest enemy.'
          }
        },
        stats: {
          hp: 28 + i * 2,
          maxHp: 28 + i * 2,
          atk: 4,
          def: 2,
          spd: 2,
          range: 2,
          critChance: 10,
          critMultiplier: 1.4
        },
        gridX: i,
        gridY: 1,
        team: 'enemy',
        isAlive: true,
        statuses: [],
        level: 1,
        xp: 0
      });
    }

    return enemyTeam;
  }
}
