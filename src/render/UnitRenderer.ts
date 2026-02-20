import Phaser from 'phaser';
import { UnitInstance, StatusName } from '../shared/types';
import { getTextureKey } from './TextureGen';

interface UnitVisual {
  scene: Phaser.Scene;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  border: Phaser.GameObjects.Graphics;
  healthBg: Phaser.GameObjects.Graphics;
  healthFill: Phaser.GameObjects.Graphics;
  hpText: Phaser.GameObjects.Text;
  statusLayer: Phaser.GameObjects.Container;
  data: UnitInstance;
  baseHp: number;
}

export class UnitRenderer {
  private readonly scene: Phaser.Scene;
  private readonly tileSize: number;
  private readonly originX: number;
  private readonly originY: number;
  private readonly views = new Map<string, UnitVisual>();

  constructor(scene: Phaser.Scene, tileSize = 64, originX = 32, originY = 80) {
    this.scene = scene;
    this.tileSize = tileSize;
    this.originX = originX;
    this.originY = originY;
  }

  renderUnit(scene: Phaser.Scene, unit: UnitInstance): void {
    const existing = this.views.get(unit.id);
    if (existing) {
      existing.container.destroy();
      this.views.delete(unit.id);
    }

    const px = this.originX + unit.gridX * this.tileSize + this.tileSize / 2;
    const py = this.originY + unit.gridY * this.tileSize + this.tileSize / 2;

    const container = scene.add.container(px, py);
    const teamTint = unit.team === 'player' ? 0x4ca3dd : 0xd64545;
    const border = scene.add.graphics();

    border.lineStyle(4, teamTint, 1);
    border.strokeRoundedRect(-32, -32, 64, 64, 8);
    border.fillStyle(0x000000, 0.15);
    border.fillRoundedRect(-32, -32, 64, 64, 8);

    const sprite = scene.add.image(0, 0, getTextureKey(unit.def.unitClass, unit.def.tier));
    sprite.setScale(0.8);

    const healthBg = scene.add.graphics();
    healthBg.fillStyle(0x1f2933, 1);
    healthBg.fillRect(-24, -34, 48, 8);

    const healthFill = scene.add.graphics();

    const hpText = scene.add.text(0, -42, `${unit.stats.hp}/${unit.stats.maxHp}`, {
      color: '#ffffff',
      fontSize: '10px',
      fontFamily: 'Georgia'
    }).setOrigin(0.5);

    const statusLayer = scene.add.container(-22, -46);

    const unitVisual: UnitVisual = {
      scene,
      container,
      sprite,
      border,
      healthBg,
      healthFill,
      hpText,
      statusLayer,
      data: { ...unit },
      baseHp: unit.stats.maxHp
    };

    container.add([border, sprite, healthBg, healthFill, hpText, statusLayer]);
    scene.add.existing(container);

    this.views.set(unit.id, unitVisual);
    this.refreshHealthBar(unit.id);
    this.refreshStatuses(unit.id);
  }

  updateHealth(unitId: string, hp: number): void {
    const view = this.views.get(unitId);
    if (!view) {
      return;
    }

    view.data.stats.hp = Math.max(0, Math.min(view.baseHp, hp));
    this.refreshHealthBar(unitId);
  }

  applyHealthDelta(unitId: string, delta: number): void {
    const view = this.views.get(unitId);
    if (!view) {
      return;
    }

    this.updateHealth(unitId, view.data.stats.hp + delta);
  }

  removeUnit(unitId: string): void {
    const view = this.views.get(unitId);
    if (!view) {
      return;
    }

    view.container.destroy();
    this.views.delete(unitId);
  }

  refreshStatuses(unitId: string): void {
    const view = this.views.get(unitId);
    if (!view) {
      return;
    }

    view.statusLayer.removeAll(true);

    view.data.statuses.forEach((status, index) => {
      const icon = view.scene.add.circle(index * 12 - 18, 0, 4, this.statusColor(status.name));
      const text = view.scene.add.text(index * 12 - 20, -9, `${status.turnsRemaining}`, {
        color: '#ffffff',
        fontSize: '8px',
        fontFamily: 'Courier New'
      });
      view.statusLayer.add([icon, text]);
    });
  }

  getUnitVisual(unitId: string): UnitVisual | undefined {
    return this.views.get(unitId);
  }

  getUnitIds(): string[] {
    return Array.from(this.views.keys());
  }

  getUnitById(unitId: string): UnitInstance | undefined {
    const view = this.views.get(unitId);
    return view?.data;
  }

  private refreshHealthBar(unitId: string): void {
    const view = this.views.get(unitId);
    if (!view) {
      return;
    }

    const ratio = view.data.stats.maxHp > 0 ? view.data.stats.hp / view.data.stats.maxHp : 0;
    view.healthFill.clear();
    const barColor = ratio > 0.6 ? 0x4bd37b : ratio > 0.3 ? 0xffbf47 : 0xe14b4b;

    view.healthFill.fillStyle(barColor, 1);
    view.healthFill.fillRect(-24, -34, Math.max(0, 48 * ratio), 8);
    view.hpText.setText(`${Math.max(0, view.data.stats.hp)}/${view.data.stats.maxHp}`);
  }

  private statusColor(statusName: StatusName): number {
    switch (statusName) {
      case 'Burn':
        return 0xff6f00;
      case 'Freeze':
        return 0x3eb8ff;
      case 'Shield':
        return 0x7bdcff;
      case 'Poison':
        return 0x8cff69;
      case 'Haste':
        return 0xb7ff5e;
      case 'Taunt':
        return 0xffad55;
      case 'Regen':
        return 0x88c8ff;
      default:
        return 0xaaaaaa;
    }
  }
}
