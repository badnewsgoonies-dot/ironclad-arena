import Phaser from 'phaser';

export class ScreenEffects {
  private readonly overlay: Phaser.GameObjects.Rectangle;

  constructor(private readonly scene: Phaser.Scene) {
    this.overlay = this.scene.add.rectangle(0, 0, this.scene.scale.width, this.scene.scale.height, 0x000000, 0)
      .setOrigin(0, 0)
      .setDepth(999)
      .setScrollFactor(0);
    this.overlay.setVisible(false);
  }

  shake(scene: Phaser.Scene, intensity: number, duration: number): void {
    scene.cameras.main.shake(duration, intensity);
  }

  fadeOut(target: Phaser.GameObjects.GameObject, duration: number): Promise<void> {
    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: target,
        alpha: 0,
        scale: 0.75,
        duration,
        onComplete: () => resolve()
      });
    });
  }

  async fadeTransitionBetweenPhases(duration = 300): Promise<void> {
    this.overlay.setVisible(true);
    await new Promise<void>((resolve) => {
      this.scene.tweens.add({
        targets: this.overlay,
        alpha: 0.8,
        duration: duration / 2,
        onComplete: () => {
          this.scene.tweens.add({
            targets: this.overlay,
            alpha: 0,
            duration: duration / 2,
            onComplete: () => {
              this.overlay.setVisible(false);
              resolve();
            }
          });
        }
      });
    });
  }

  showRoundBanner(roundNumber: number): Promise<void> {
    const banner = this.scene.add.text(
      this.scene.scale.width / 2,
      this.scene.scale.height / 2 - 90,
      `Round ${roundNumber}`,
      {
        fontFamily: 'Georgia',
        fontSize: '56px',
        fontStyle: 'bold',
        color: '#f4f4f4',
        stroke: '#000000',
        strokeThickness: 5
      }
    ).setOrigin(0.5).setDepth(1000);

    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: banner,
        alpha: 1,
        duration: 220,
        y: banner.y + 20,
        yoyo: true,
        hold: 300,
        onComplete: () => {
          banner.destroy();
          resolve();
        }
      });
    });
  }
}
