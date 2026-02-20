import Phaser from 'phaser';

function colorToHex(color: number): string {
  return `#${color.toString(16).padStart(6, '0').toUpperCase()}`;
}

export function showDamagePopup(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  color: number
): Promise<void> {
  const popup = scene.add.text(x, y, text, {
    color: colorToHex(color),
    fontSize: '18px',
    fontFamily: 'Georgia',
    fontStyle: 'bold',
    stroke: '#000000',
    strokeThickness: 2
  }).setOrigin(0.5);

  return new Promise((resolve) => {
    scene.tweens.add({
      targets: popup,
      y: y - 28,
      alpha: 0,
      scale: 1.15,
      duration: 700,
      ease: Phaser.Math.Easing.Cubic.Out,
      onComplete: () => {
        popup.destroy();
        resolve();
      }
    });
  });
}
