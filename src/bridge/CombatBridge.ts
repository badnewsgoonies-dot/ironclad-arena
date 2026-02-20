import Phaser from 'phaser';
import { CombatResult } from '../shared/types';
import { showDamagePopup } from '../render/DamagePopup';
import { CombatAnimator } from '../render/CombatAnimator';
import { ParticleManager } from '../render/ParticleManager';
import { ScreenEffects } from '../render/ScreenEffects';
import { UnitRenderer } from '../render/UnitRenderer';

type CombatBridgeListener = () => void;

function wait(scene: Phaser.Scene, ms: number): Promise<void> {
  return new Promise((resolve) => {
    scene.time.delayedCall(ms, () => {
      resolve();
    });
  });
}

export class CombatBridge {
  private readonly combatAnimator: CombatAnimator;
  private readonly listeners = new Map<string, CombatBridgeListener[]>();

  constructor(
    private readonly unitRenderer: UnitRenderer,
    private readonly particleManager: ParticleManager,
    private readonly screenEffects: ScreenEffects
  ) {
    this.combatAnimator = new CombatAnimator(unitRenderer, particleManager, screenEffects);
  }

  public on(event: 'combat-complete', handler: CombatBridgeListener): void {
    const existing = this.listeners.get(event) ?? [];
    existing.push(handler);
    this.listeners.set(event, existing);
  }

  private emit(event: 'combat-complete'): void {
    const handlers = this.listeners.get(event) ?? [];
    handlers.forEach((handler) => handler());
  }

  async playBattle(scene: Phaser.Scene, results: CombatResult[]): Promise<void> {
    for (const result of results) {
      await this.combatAnimator.playResult(scene, result);

      const actor = this.unitRenderer.getUnitVisual(result.action.actorId);
      const target = result.action.targetId ? this.unitRenderer.getUnitVisual(result.action.targetId) : null;

      if (result.healed > 0 && target) {
        this.particleManager.playHeal(target.container.x, target.container.y);
        await showDamagePopup(scene, target.container.x, target.container.y - 18, `+${result.healed}`, 0x6eff8a);
      }

      if (result.damage > 0 && target) {
        this.particleManager.playHit(target.container.x, target.container.y);
      }

      if (result.isHit === false && target) {
        await showDamagePopup(scene, target.container.x, target.container.y - 28, 'MISS', 0x9ea0a4);
      }

      if (actor && result.killed) {
        await this.screenEffects.fadeOut(actor.container, 120);
      }

      await wait(scene, 130);
    }

    this.emit('combat-complete');
  }
}
