import { describe, expect, test, vi } from 'vitest';

vi.mock('phaser', () => {
  class Scene {
    constructor() {}
  }

  return {
    default: {
      Scene,
      GameObjects: {
        Container: class {}
      },
      Game: class {},
      AUTO: 0,
      Scale: { FIT: 0, CENTER_BOTH: 0 },
      Types: {
        Core: { GameConfig: {} }
      }
    }
  };
});

import { BootScene } from '../scenes/BootScene';
import { TitleScene } from '../scenes/TitleScene';
import { DraftScene } from '../scenes/DraftScene';
import { PlacementScene } from '../scenes/PlacementScene';
import { BattleScene } from '../scenes/BattleScene';
import { UpgradeScene } from '../scenes/UpgradeScene';
import { VictoryScene } from '../scenes/VictoryScene';
import { DefeatScene } from '../scenes/DefeatScene';

describe('Scenes', () => {
  test('all expected scene keys exist', () => {
    const scenes = [
      BootScene,
      TitleScene,
      DraftScene,
      PlacementScene,
      BattleScene,
      UpgradeScene,
      VictoryScene,
      DefeatScene
    ];

    scenes.forEach((scene) => {
      const key = (scene as { KEY: unknown }).KEY;
      expect(typeof key).toBe('string');
      expect((key as string).length).toBeGreaterThan(3);
    });
  });
});
