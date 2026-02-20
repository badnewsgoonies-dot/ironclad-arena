import Phaser from 'phaser';
import { DraftScene } from './DraftScene';
import { GameBridge } from '../bridge/GameBridge';

export class TitleScene extends Phaser.Scene {
  static KEY = 'TitleScene';

  constructor() {
    super({ key: TitleScene.KEY });
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#090b16');

    const { width, height } = this.cameras.main;
    const panel = this.add.rectangle(width / 2, height / 2, Math.min(width, 640), 280, 0x11162b, 0.85)
      .setStrokeStyle(2, 0x4c5f8f);

    this.add.text(width / 2, height / 2 - 70, 'IRONCLAD ARENA', {
      color: '#f6f6f6',
      fontFamily: 'Trebuchet MS',
      fontSize: '52px',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 - 18, 'Auto-Battler', {
      color: '#9ca6c5',
      fontFamily: 'Trebuchet MS',
      fontSize: '24px'
    }).setOrigin(0.5);

    const button = this.add.rectangle(width / 2, height / 2 + 70, 220, 56, 0x1e355f)
      .setStrokeStyle(2, 0x6d89ff)
      .setInteractive({ useHandCursor: true });
    const buttonText = this.add.text(width / 2, height / 2 + 70, 'Start Battle', {
      color: '#edf3ff',
      fontFamily: 'Trebuchet MS',
      fontSize: '20px',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    button.on('pointerover', () => {
      button.setFillStyle(0x284b87);
    });
    button.on('pointerout', () => {
      button.setFillStyle(0x1e355f);
    });
    button.on('pointerdown', () => {
      GameBridge.getInstance().startNewGame();
    });

    panel.setDepth(0);
    buttonText.setDepth(1);
  }
}
