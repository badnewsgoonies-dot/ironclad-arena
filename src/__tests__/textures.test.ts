import { describe, expect, test } from 'vitest';
import { getTextureKey, UNIT_CLASSES, UNIT_TIERS } from '../render/TextureGen';

describe('TextureGen', () => {
  test('getTextureKey returns stable keys for all classes and tiers', () => {
    UNIT_CLASSES.forEach((unitClass) => {
      UNIT_TIERS.forEach((tier) => {
        const key = getTextureKey(unitClass, tier);
        expect(key).toBe(`unit-${unitClass.toLowerCase()}-t${tier}`);
        expect(key.length).toBeGreaterThan(5);
      });
    });
  });
});