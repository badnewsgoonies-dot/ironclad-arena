import Phaser from 'phaser';
import { UnitInstance } from '../shared/types';
import { getTextureKey } from '../render/TextureGen';

export function calculateTeamLosses(team: UnitInstance[]): number {
  return team.filter((unit) => unit.stats.hp <= 0).length;
}

export class TeamPanel extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene, x: number, y: number, team: UnitInstance[] = []) {
    super(scene, x, y);
    const backdrop = scene.add.rectangle(0, 0, 220, 260, 0x0f152a, 0.9).setOrigin(0, 0);
    this.add(backdrop);
    this.add(scene.add.text(10, 10, 'Team', { color: '#d8e7ff', fontSize: '18px', fontFamily: 'Georgia' }));
    this.updateTeam(team);
  }

  updateTeam(team: UnitInstance[]): void {
    this.list.forEach((child) => {
      if (child instanceof Phaser.GameObjects.Container || child instanceof Phaser.GameObjects.Text || child instanceof Phaser.GameObjects.Graphics) {
        return;
      }
      child.destroy();
    });

    team.forEach((unit, index) => {
      const y = 40 + index * 52;
      const portrait = this.scene.add.image(18, y + 18, getTextureKey(unit.def.unitClass, unit.def.tier));
      portrait.setDisplaySize(28, 28);

      const barBack = this.scene.add.graphics();
      barBack.fillStyle(0x283244, 1);
      barBack.fillRect(46, y + 12, 150, 8);

      const ratio = unit.stats.maxHp > 0 ? unit.stats.hp / unit.stats.maxHp : 0;
      const barFill = this.scene.add.graphics();
      barFill.fillStyle(0x56d18b, 1);
      barFill.fillRect(46, y + 12, 150 * ratio, 8);

      const name = this.scene.add.text(46, y, `${unit.def.name}` , {
        fontSize: '12px',
        color: '#dbe8ff',
        fontFamily: 'Georgia'
      });
      const hp = this.scene.add.text(46, y + 30, `${unit.stats.hp}/${unit.stats.maxHp}`, {
        fontSize: '10px',
        color: '#9db3dd',
        fontFamily: 'Georgia'
      });

      this.add([portrait, barBack, barFill, name, hp]);
    });
  }
}