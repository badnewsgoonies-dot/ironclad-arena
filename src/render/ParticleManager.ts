import Phaser from 'phaser';

function burst(scene: Phaser.Scene, x: number, y: number, color: number, count: number, speed: number): void {
  const group = scene.add.group();
  for (let i = 0; i < count; i += 1) {
    const p = scene.add.circle(x, y, Phaser.Math.Between(1, 4), color, 0.9);
    const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
    const distance = Phaser.Math.Between(16, 36);
    const toX = x + Math.cos(angle) * distance;
    const toY = y + Math.sin(angle) * distance;

    scene.tweens.add({
      targets: p,
      x: toX,
      y: toY,
      alpha: 0,
      scale: 0.2,
      duration: speed,
      ease: Phaser.Math.Easing.Sine.Out,
      onComplete: () => {
        p.destroy();
      }
    });

    group.add(p);
  }

  scene.time.delayedCall(speed + 80, () => {
    group.destroy(true, false);
  });
}

export class ParticleManager {
  playHit(x: number, y: number): void {
    const scene = this.scene;
    burst(scene, x, y, 0xff4f4f, 12, 280);
  }

  playHeal(x: number, y: number): void {
    const scene = this.scene;
    burst(scene, x, y, 0x71e89c, 14, 320);
  }

  playBurn(x: number, y: number): void {
    const scene = this.scene;
    burst(scene, x, y, 0xff8b33, 18, 300);
  }

  playFreeze(x: number, y: number): void {
    const scene = this.scene;
    burst(scene, x, y, 0x77c4ff, 16, 320);
  }

  playDeath(x: number, y: number): void {
    const scene = this.scene;
    burst(scene, x, y, 0xffde7b, 30, 420);
  }

  constructor(private readonly scene: Phaser.Scene) {}
}
