import Phaser from 'phaser';
import { TitleScene } from './TitleScene';

interface ResultSummary {
  rounds: number;
  unitsLost: number;
  damageDealt: number;
}

export class VictoryScene extends Phaser.Scene {
  static KEY = 'VictoryScene';

  constructor() {
    super({ key: VictoryScene.KEY });
  }

  create(data: ResultSummary = { rounds: 0, unitsLost: 0, damageDealt: 0 }): void {
    this.cameras.main.setBackgroundColor('#0a1f10');
    const { width } = this.cameras.main;

    this.add.text(width / 2, 140, 'VICTORY', {
      color: '#aaf7aa',
      fontFamily: 'Trebuchet MS',
      fontSize: '72px',
      fontStyle: 'bold',
      stroke: '#0b2c0b',
      strokeThickness: 8
    }).setOrigin(0.5);

    this.add.text(width / 2, 236, `Rounds: ${data.rounds}`, {
      color: '#d7f4d7',
      fontSize: '24px',
      fontFamily: 'Trebuchet MS'
    }).setOrigin(0.5);
    this.add.text(width / 2, 274, `Units lost: ${data.unitsLost}`, {
      color: '#d7f4d7',
      fontSize: '24px',
      fontFamily: 'Trebuchet MS'
    }).setOrigin(0.5);
    this.add.text(width / 2, 312, `Damage dealt: ${data.damageDealt}`, {
      color: '#d7f4d7',
      fontSize: '24px',
      fontFamily: 'Trebuchet MS'
    }).setOrigin(0.5);

    const playAgain = this.add.rectangle(width / 2, 460, 220, 52, 0x1d5f33)
      .setInteractive({ useHandCursor: true })
      .setStrokeStyle(2, 0x8bdd88);
    const buttonText = this.add.text(width / 2, 460, 'Play Again', {
      color: '#f3fff4',
      fontSize: '22px',
      fontFamily: 'Trebuchet MS'
    }).setOrigin(0.5);

    playAgain.on('pointerdown', () => this.scene.start(TitleScene.KEY));
    playAgain.on('pointerover', () => playAgain.setFillStyle(0x227f43));
    playAgain.on('pointerout', () => playAgain.setFillStyle(0x1d5f33));
    buttonText.setDepth(10);
  }
}