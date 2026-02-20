import Phaser from 'phaser';
import { UnitClass } from '../shared/types';

type Tier = 1 | 2 | 3;

export const UNIT_CLASSES: UnitClass[] = [
  'Warrior',
  'Archer',
  'Mage',
  'Healer',
  'Assassin',
  'Paladin',
  'Berserker',
  'Summoner',
  'Frost_Mage',
  'Duelist',
  'Shieldbearer',
  'Ranger'
];

export const UNIT_TIERS: Tier[] = [1, 2, 3];
export const UNIT_TEXTURE_SIZE = 64;

export function getTextureKey(unitClass: UnitClass, tier: Tier): string {
  return `unit-${unitClass.toLowerCase()}-t${tier}`;
}

interface UnitVisualProfile {
  base: number;
  accent: number;
  symbol: number;
}

const UNIT_VISUALS: Record<UnitClass, UnitVisualProfile> = {
  Warrior: { base: 0x8b4a2f, accent: 0xe8c07a, symbol: 0xffcc88 },
  Archer: { base: 0x6f9e4f, accent: 0xf4e542, symbol: 0xa9dfbf },
  Mage: { base: 0x5d4f83, accent: 0xbe90ff, symbol: 0xfff3bd },
  Healer: { base: 0x4aa3a3, accent: 0xb8e0d2, symbol: 0xe7f9f5 },
  Assassin: { base: 0x3d2f73, accent: 0xff6b81, symbol: 0xffd6a5 },
  Paladin: { base: 0x6b4f3d, accent: 0xfff1bd, symbol: 0xf4d35e },
  Berserker: { base: 0x9c2a2a, accent: 0xffd166, symbol: 0xfff5a1 },
  Summoner: { base: 0x2b5b74, accent: 0x95b8d1, symbol: 0xc2d9ff },
  Frost_Mage: { base: 0x3f6a8a, accent: 0x9fd3ff, symbol: 0xedf7ff },
  Duelist: { base: 0x5f3f24, accent: 0xffaf75, symbol: 0xffddb5 },
  Shieldbearer: { base: 0x5f5f5f, accent: 0xa0a0a0, symbol: 0xd0d0d0 },
  Ranger: { base: 0x4f7a5a, accent: 0xa7ffaf, symbol: 0xe4ffda }
};

function drawBody(graphics: Phaser.GameObjects.Graphics, profile: UnitVisualProfile, tier: Tier, scale: number): void {
  const bodyWidth = 20 + tier * 3 * scale;
  const bodyHeight = 22 + tier * 4 * scale;
  const x = UNIT_TEXTURE_SIZE / 2;
  const y = 34 + tier * 1.2 * scale;

  graphics.fillStyle(profile.base, 1);
  graphics.fillRect(x - bodyWidth / 2, y - bodyHeight / 2, bodyWidth, bodyHeight);
  graphics.fillStyle(profile.accent, 1);
  graphics.fillRect(x - bodyWidth / 2, y - bodyHeight / 2, bodyWidth, Math.max(4 * scale, 1));
}

function drawHead(graphics: Phaser.GameObjects.Graphics, profile: UnitVisualProfile, tier: Tier, scale: number): void {
  const headRadius = 10 + tier * 1.5 * scale;
  const x = UNIT_TEXTURE_SIZE / 2;
  const y = 24 + tier * 0.5 * scale;

  graphics.fillStyle(profile.accent, 1);
  graphics.fillCircle(x, y, headRadius);
  graphics.fillStyle(profile.symbol, 0.95);
  graphics.fillCircle(x, y - 1 * scale, Math.max(1.5 * scale, 1));
}

function drawSilhouette(graphics: Phaser.GameObjects.Graphics, unitClass: UnitClass, profile: UnitVisualProfile, tier: Tier, scale: number): void {
  const cx = UNIT_TEXTURE_SIZE / 2;
  const cy = UNIT_TEXTURE_SIZE / 2;
  const detail = tier + 1;

  switch (unitClass) {
    case 'Warrior':
      graphics.fillStyle(profile.symbol, 0.9);
      graphics.fillRect(cx - 16, 22, 5 * detail, 12 + detail);
      graphics.fillRect(cx + 11, 22, 5, 12 + detail);
      break;
    case 'Archer':
      graphics.lineStyle(3, profile.symbol, 1);
      graphics.beginPath();
      graphics.moveTo(cx - 10, 36);
      graphics.lineTo(cx + 13 + detail, 22 - detail);
      graphics.closePath();
      graphics.strokePath();
      break;
    case 'Mage':
      graphics.fillStyle(profile.symbol, 0.9);
      graphics.fillCircle(cx + 8, 20 - detail, 4 + 0.5 * detail);
      graphics.fillTriangle(cx - 2, 30, cx + 8, 20 - detail, cx + 16, 30);
      break;
    case 'Healer':
      graphics.fillStyle(profile.symbol, 0.95);
      graphics.fillRect(cx - 1, 16, 2, 16);
      graphics.fillRect(cx - 8, 22, 16, 2);
      break;
    case 'Assassin':
      graphics.fillStyle(profile.symbol, 0.95);
      graphics.fillTriangle(cx - 8, 36, cx, 22 + detail, cx + 8, 36);
      graphics.fillCircle(cx, 24, 3);
      break;
    case 'Paladin':
      graphics.fillStyle(profile.symbol, 0.95);
      graphics.fillTriangle(cx - 10, 32, cx, 22 + detail, cx + 10, 32);
      graphics.fillRect(cx - 4, 26, 8, 10);
      break;
    case 'Berserker':
      graphics.fillStyle(profile.symbol, 0.95);
      graphics.fillCircle(cx - 10, 24, 3 + 0.6 * detail);
      graphics.fillCircle(cx + 10, 24, 3 + 0.6 * detail);
      break;
    case 'Summoner':
      graphics.fillStyle(profile.symbol, 0.95);
      graphics.fillEllipse(cx + 8, 34, 10 + detail, 4 + detail);
      graphics.fillCircle(cx - 4, 20, 3);
      break;
    case 'Frost_Mage':
      graphics.fillStyle(profile.symbol, 0.95);
      graphics.fillTriangle(cx, 20, cx - 10, 34, cx + 10, 34);
      graphics.fillTriangle(cx - 6, 28, cx, 18, cx + 6, 28);
      break;
    case 'Duelist':
      graphics.fillStyle(profile.symbol, 0.95);
      graphics.fillRect(cx - 12, 22, 24, 2);
      graphics.fillRect(cx - 9, 34, 18, 3 + detail);
      break;
    case 'Shieldbearer':
      graphics.fillStyle(profile.symbol, 0.95);
      graphics.beginPath();
      graphics.moveTo(cx - 14, 34);
      graphics.lineTo(cx + 14, 34);
      graphics.lineTo(cx + 9, 24);
      graphics.lineTo(cx - 9, 24);
      graphics.closePath();
      graphics.fillPath();
      break;
    case 'Ranger':
      graphics.fillStyle(profile.symbol, 0.95);
      graphics.fillCircle(cx - 8, 34, 2 + detail);
      graphics.fillRect(cx, 30, 12, 2);
      graphics.fillTriangle(cx + 12, 24, cx + 18, 32, cx + 18, 28);
      break;
    default:
      graphics.fillStyle(profile.symbol, 0.9);
      graphics.fillRect(cx - 3, 28, 6, 8);
      break;
  }
}

export function generateAllTextures(scene: Phaser.Scene): void {
  UNIT_CLASSES.forEach((unitClass) => {
    UNIT_TIERS.forEach((tier) => {
      const key = getTextureKey(unitClass, tier);
      const profile = UNIT_VISUALS[unitClass];
      const scale = 1 + (tier - 1) * 0.18;
      const graphics = scene.make.graphics({ x: 0, y: 0, add: false } as Phaser.Types.GameObjects.Graphics.Options);

      graphics.fillStyle(0x112233, 1);
      graphics.fillRect(0, 0, UNIT_TEXTURE_SIZE, UNIT_TEXTURE_SIZE);

      drawBody(graphics, profile, tier, scale);
      drawHead(graphics, profile, tier, scale);
      drawSilhouette(graphics, unitClass, profile, tier, scale);

      if (scene.textures.exists(key)) {
        scene.textures.remove(key);
      }

      const padding = Math.max(2, 4 - tier);
      graphics.generateTexture(key, UNIT_TEXTURE_SIZE + padding * 2, UNIT_TEXTURE_SIZE + padding * 2);
      graphics.destroy();
    });
  });
}
