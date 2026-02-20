import Phaser from 'phaser';

export class TooltipManager extends Phaser.GameObjects.Container {
  private readonly background: Phaser.GameObjects.Rectangle;
  private readonly content: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x = 0, y = 0) {
    super(scene, x, y);
    this.background = scene.add.rectangle(0, 0, 220, 72, 0x111a2f, 0.95)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0x7ea8ef, 1);
    this.content = scene.add.text(8, 8, '', {
      color: '#e8f3ff',
      fontSize: '11px',
      fontFamily: 'Georgia',
      wordWrap: { width: 200 }
    });
    this.add([this.background, this.content]);
    this.setVisible(false);
  }

  show(message: string, x: number, y: number): void {
    this.content.setText(message);
    this.setPosition(x + 12, y - 72);
    this.setVisible(true);
  }

  hide(): void {
    this.setVisible(false);
  }
}