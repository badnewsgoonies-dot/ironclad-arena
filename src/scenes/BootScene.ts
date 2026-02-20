import Phaser from 'phaser';
import * as TextureGen from '../render/TextureGen';
import { TitleScene } from './TitleScene';

export class BootScene extends Phaser.Scene {
  static KEY = 'BootScene';

  constructor() {
    super({ key: BootScene.KEY });
  }

  create(): void {
    TextureGen.generateAllTextures(this);
    this.scene.start(TitleScene.KEY);
  }
}
