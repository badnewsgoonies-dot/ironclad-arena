import Phaser from 'phaser';

export interface HudData {
  round: number;
  gold: number;
  phase: string;
}

export function formatHudValues(round: number, gold: number, phase: string): {
  roundText: string;
  goldText: string;
  phaseText: string;
} {
  return {
    roundText: `Round: ${round}`,
    goldText: `Gold: ${gold}`,
    phaseText: `Phase: ${phase.toUpperCase()}`
  };
}

export class HUD extends Phaser.GameObjects.Container {
  private readonly roundText: Phaser.GameObjects.Text;
  private readonly goldText: Phaser.GameObjects.Text;
  private readonly phaseText: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number, data: HudData) {
    super(scene, x, y);

    const bg = scene.add.rectangle(0, 0, 420, 46, 0x121a2f, 0.92).setOrigin(0, 0);
    const outline = scene.add.rectangle(0, 0, 420, 46, 0x2c487b, 0.65).setOrigin(0, 0).setStrokeStyle(1, 0x7696d0);

    const values = formatHudValues(data.round, data.gold, data.phase);
    this.roundText = scene.add.text(18, 8, values.roundText, {
      color: '#e5eefe',
      fontFamily: 'Georgia',
      fontSize: '18px'
    });
    this.goldText = scene.add.text(170, 8, values.goldText, {
      color: '#cde5a7',
      fontFamily: 'Georgia',
      fontSize: '18px'
    });
    this.phaseText = scene.add.text(280, 8, values.phaseText, {
      color: '#a9c8ff',
      fontFamily: 'Georgia',
      fontSize: '18px'
    });

    this.add([bg, outline, this.roundText, this.goldText, this.phaseText]);
  }

  update(round: number, gold: number, phase: string): void {
    const values = formatHudValues(round, gold, phase);
    this.roundText.setText(values.roundText);
    this.goldText.setText(values.goldText);
    this.phaseText.setText(values.phaseText);
  }
}