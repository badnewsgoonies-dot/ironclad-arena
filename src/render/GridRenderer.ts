import Phaser from 'phaser';

export interface GridConfig {
  cols?: number;
  rows?: number;
  tileSize?: number;
  originX?: number;
  originY?: number;
}

export class GridRenderer {
  private readonly scene: Phaser.Scene;
  private readonly cols: number;
  private readonly rows: number;
  private readonly tileSize: number;
  private readonly originX: number;
  private readonly originY: number;
  private readonly gridLayer: Phaser.GameObjects.Graphics;
  private readonly highlightLayer: Phaser.GameObjects.Graphics;
  private readonly zoneLayer: Phaser.GameObjects.Container;
  private highlights: Phaser.GameObjects.Rectangle[] = [];

  constructor(scene: Phaser.Scene, config: GridConfig = {}) {
    this.scene = scene;
    this.cols = config.cols ?? 8;
    this.rows = config.rows ?? 6;
    this.tileSize = config.tileSize ?? 64;
    this.originX = config.originX ?? 32;
    this.originY = config.originY ?? 80;

    this.gridLayer = scene.add.graphics();
    this.highlightLayer = scene.add.graphics();
    this.zoneLayer = scene.add.container(this.originX, this.originY);
  }

  drawGrid(scene: Phaser.Scene = this.scene): void {
    scene.add.existing(this.gridLayer);
    scene.add.existing(this.highlightLayer);
    this.drawTerrain();
    this.drawZones();
  }

  private drawTerrain(): void {
    this.gridLayer.clear();

    for (let y = 0; y < this.rows; y += 1) {
      for (let x = 0; x < this.cols; x += 1) {
        const px = this.originX + x * this.tileSize;
        const py = this.originY + y * this.tileSize;
        const isEven = (x + y) % 2 === 0;
        const playerZone = y >= this.rows / 2;

        const base = playerZone ? 0x1e3a59 : 0x4b1d28;
        const stripe = playerZone ? 0x2c5679 : 0x69303f;
        const alt = isEven ? 0 : 1;
        this.gridLayer.fillStyle(alt ? stripe : base, 1);
        this.gridLayer.fillRect(px, py, this.tileSize, this.tileSize);

        this.gridLayer.lineStyle(2, 0x000000, 0.35);
        this.gridLayer.strokeRect(px, py, this.tileSize, this.tileSize);
      }
    }
  }

  private drawZones(): void {
    const playerZone = this.scene.add.graphics();
    const enemyZone = this.scene.add.graphics();

    const splitRow = Math.floor(this.rows / 2);

    playerZone.fillStyle(0x1f7bd7, 0.20);
    playerZone.fillRect(
      this.originX,
      this.originY + splitRow * this.tileSize,
      this.cols * this.tileSize,
      this.rows / 2 * this.tileSize
    );

    enemyZone.fillStyle(0xd11a2a, 0.20);
    enemyZone.fillRect(
      this.originX,
      this.originY,
      this.cols * this.tileSize,
      splitRow * this.tileSize
    );

    this.zoneLayer.add([playerZone, enemyZone]);
  }

  highlightCell(x: number, y: number, color: number): void {
    const rect = this.scene.add.rectangle(
      this.originX + x * this.tileSize + this.tileSize / 2,
      this.originY + y * this.tileSize + this.tileSize / 2,
      this.tileSize,
      this.tileSize,
      color,
      0.35
    );
    rect.setStrokeStyle(3, 0xffffff, 0.9);
    this.highlightLayer.fillStyle(color, 0.18);
    this.highlightLayer.fillRect(
      this.originX + x * this.tileSize,
      this.originY + y * this.tileSize,
      this.tileSize,
      this.tileSize
    );
    this.highlights.push(rect);
  }

  clearHighlights(): void {
    this.highlightLayer.clear();
    this.highlights.forEach((rect) => rect.destroy());
    this.highlights = [];
  }

  getCellAt(pointer: Phaser.Input.Pointer): { x: number; y: number } | null {
    const gx = Math.floor((pointer.x - this.originX) / this.tileSize);
    const gy = Math.floor((pointer.y - this.originY) / this.tileSize);

    if (gx < 0 || gy < 0 || gx >= this.cols || gy >= this.rows) {
      return null;
    }

    return { x: gx, y: gy };
  }

  destroy(): void {
    this.gridLayer.destroy();
    this.highlightLayer.destroy();
    this.zoneLayer.destroy(true);
    this.clearHighlights();
  }
}
