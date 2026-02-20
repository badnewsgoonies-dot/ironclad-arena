import Phaser from 'phaser';
import { UnitDef } from '../shared/types';
import { getTextureKey } from '../render/TextureGen';

export interface UnitCardOptions {
  mode: 'draft' | 'team' | 'upgrade';
  onAction?: () => void;
}

export function calculateUnitCost(unit: UnitDef): number {
  return 2 + unit.tier;
}

export function formatUnitCardText(unit: UnitDef): string {
  const { hp, atk, def, spd, range } = unit.baseStats;
  return `${unit.name} | T${unit.tier} | HP ${hp} ATK ${atk} DEF ${def} SPD ${spd} R ${range}`;
}

export class UnitCard extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    unit: UnitDef,
    options: UnitCardOptions
  ) {
    super(scene, x, y);

    const card = scene.add.graphics();
    card.fillStyle(0x1a2a47, 0.95);
    card.fillRoundedRect(0, 0, 190, 250, 8);
    card.lineStyle(2, 0x7ea9e2, 1);
    card.strokeRoundedRect(0, 0, 190, 250, 8);

    const portrait = scene.add.image(95, 55, getTextureKey(unit.unitClass, unit.tier));
    portrait.setDisplaySize(72, 72);
    portrait.setOrigin(0.5);

    const name = scene.add.text(95, 104, unit.name, {
      color: '#e7edff',
      fontSize: '14px',
      fontFamily: 'Trebuchet MS',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    const stats = scene.add.text(95, 126, formatUnitCardText(unit), {
      color: '#b8ccf3',
      fontSize: '10px',
      fontFamily: 'Trebuchet MS',
      align: 'center',
      wordWrap: { width: 172 }
    }).setOrigin(0.5);

    const ability = scene.add.text(95, 160, unit.ability.description, {
      color: '#dce3f4',
      fontSize: '10px',
      fontFamily: 'Trebuchet MS',
      wordWrap: { width: 172 },
      align: 'left'
    }).setOrigin(0.5, 0);

    const stars = scene.add.text(16, 232, `Tier ${'★'.repeat(unit.tier)} `, {
      color: '#ffd86a',
      fontSize: '12px',
      fontFamily: 'Trebuchet MS'
    });

    const cost = scene.add.text(150, 232, `Cost: ${calculateUnitCost(unit)}`, {
      color: '#7ff7a5',
      fontSize: '11px',
      fontFamily: 'Trebuchet MS'
    });

    this.setSize(190, 250);
    this.add([card, portrait, name, stats, ability, stars, cost]);
    this.setInteractive({ draggable: false, useHandCursor: options.mode !== 'team' });

    if (options.mode === 'draft') {
      const actionHint = scene.add.text(95, 210, 'Click Pick', {
        color: '#9cb8e8',
        fontSize: '12px',
        fontFamily: 'Trebuchet MS'
      }).setOrigin(0.5);
      this.add(actionHint);
    }

    if (options.onAction) {
      this.on('pointerdown', options.onAction);
    }

    scene.add.existing(this);
  }
}