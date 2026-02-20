import Phaser from 'phaser';
import { TitleScene } from './TitleScene';

interface ResultSummary {
  rounds: number;
  unitsLost: number;
  damageDealt: number;
}

export class DefeatScene extends Phaser.Scene {
  static KEY = 'DefeatScene';

  constructor() {
    super({ key: DefeatScene.KEY });
  }

  create(data: ResultSummary = { rounds: 0, unitsLost: 0, damageDealt: 0 }): void {
    this.cameras.main.setBackgroundColor('#2c1111');
    const { width } = this.cameras.main;

    this.add.text(width / 2, 140, 'DEFEAT', {
      color: '#ffb8b8',
      fontFamily: 'Trebuchet MS',
      fontSize: '72px',
      fontStyle: 'bold',
      stroke: '#330808',
      strokeThickness: 8
    }).setOrigin(0.5);

    this.add.text(width / 2, 236, `Rounds: ${data.rounds}`, {
      color: '#ffe3e3',
      fontSize: '24px',
      fontFamily: 'Trebuchet MS'
    }).setOrigin(0.5);
    this.add.text(width / 2, 274, `Units lost: ${data.unitsLost}`, {
      color: '#ffe3e3',
      fontSize: '24px',
      fontFamily: 'Trebuchet MS'
    }).setOrigin(0.5);
    this.add.text(width / 2, 312, `Damage dealt: ${data.damageDealt}`, {
      color: '#ffe3e3',
      fontSize: '24px',
      fontFamily: 'Trebuchet MS'
    }).setOrigin(0.5);

    const retry = this.add.rectangle(width / 2, 460, 180, 52, 0x5f1d1d)
      .setInteractive({ useHandCursor: true })
      .setStrokeStyle(2, 0xff8c8c);
    const buttonText = this.add.text(width / 2, 460, 'Retry', {
      color: '#fff1f1',
      fontSize: '22px',
      fontFamily: 'Trebuchet MS'
    }).setOrigin(0.5);

    retry.on('pointerdown', () => this.scene.start(TitleScene.KEY));
    retry.on('pointerover', () => retry.setFillStyle(0x8a2828));
    retry.on('pointerout', () => retry.setFillStyle(0x5f1d1d));
    buttonText.setDepth(10);
  }
}