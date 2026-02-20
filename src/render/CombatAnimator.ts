import Phaser from 'phaser';
import { CombatResult, StatusName } from '../shared/types';
import { showDamagePopup } from './DamagePopup';
import { ParticleManager } from './ParticleManager';
import { ScreenEffects } from './ScreenEffects';
import { UnitRenderer } from './UnitRenderer';

function tweenTo(
  scene: Phaser.Scene,
  target: object,
  props: { [key: string]: number | string },
  duration: number
): Promise<void> {
  return new Promise((resolve) => {
    scene.tweens.add({
      ...(props as any),
      targets: target,
      duration,
      ease: Phaser.Math.Easing.Cubic.Out,
      onComplete: () => resolve()
    });
  });
}

export class CombatAnimator {
  constructor(
    private readonly unitRenderer: UnitRenderer,
    private readonly particleManager: ParticleManager,
    private readonly screenEffects: ScreenEffects
  ) {}

  async playResult(scene: Phaser.Scene, result: CombatResult): Promise<void> {
    const actor = this.unitRenderer.getUnitVisual(result.action.actorId);
    if (!actor) {
      return;
    }

    const targetId = result.action.targetId;
    if (!targetId) {
      if (result.healed > 0) {
        this.unitRenderer.applyHealthDelta(result.action.actorId, result.healed);
        const source = actor.container;
        this.particleManager.playHeal(source.x, source.y);
        await showDamagePopup(scene, source.x, source.y - 28, `+${result.healed}`, 0x6eff8a);
      }
      return;
    }

    const target = this.unitRenderer.getUnitVisual(targetId);

    if (!target) {
      if (result.healed > 0) {
        this.unitRenderer.applyHealthDelta(result.action.actorId, result.healed);
        const source = actor.container;
        this.particleManager.playHeal(source.x, source.y);
        await showDamagePopup(scene, source.x, source.y - 28, `+${result.healed}`, 0x6eff8a);
      }
      return;
    }

    const actorRange = Math.abs(actor.data.gridX - target.data.gridX) + Math.abs(actor.data.gridY - target.data.gridY);
    const isRanged = actorRange > 1;

    if (isRanged) {
      await this.playRangedAttack(scene, actor, target, result);
    } else {
      await this.playMeleeAttack(scene, actor, target, result);
    }

    if (!result.isHit) {
      await showDamagePopup(scene, target.container.x, target.container.y - 32, 'MISS', 0x9ea0a4);
      return;
    }

    const isCrit = result.isCrit;
    const labelColor = isCrit ? 0xffe066 : result.damage > 0 ? 0xff4c4c : 0x7bff79;
    const text = result.damage > 0 ? `-${result.damage}` : `+${result.healed}`;

    if (result.healed > 0) {
      this.unitRenderer.applyHealthDelta(targetId, result.healed);
      this.particleManager.playHeal(target.container.x, target.container.y);
    }
    if (result.damage > 0) {
      this.unitRenderer.applyHealthDelta(targetId, -result.damage);
      this.particleManager.playHit(target.container.x, target.container.y);
      this.pulseHit(scene, target);
    }

    await showDamagePopup(scene, target.container.x, target.container.y - 24, text, labelColor);

    if (result.isCrit || result.damage >= 8) {
      this.screenEffects.shake(scene, 0.016, 250);
    }

    if (result.statusApplied) {
      const current = target.data;
      current.statuses.push({
        name: result.statusApplied as StatusName,
        turnsRemaining: 1,
        magnitude: 1
      });
      this.unitRenderer.refreshStatuses(targetId);
      if (result.statusApplied === 'Burn') {
        this.particleManager.playBurn(target.container.x, target.container.y);
      }
      if (result.statusApplied === 'Freeze') {
        this.particleManager.playFreeze(target.container.x, target.container.y);
      }
    }

    if (result.killed) {
      await this.screenEffects.fadeOut(target.container, 350);
      this.particleManager.playDeath(target.container.x, target.container.y);
      this.unitRenderer.removeUnit(targetId);
    }
  }

  async playResults(scene: Phaser.Scene, results: CombatResult[]): Promise<void> {
    for (const result of results) {
      await this.playResult(scene, result);
    }
  }

  private async playMeleeAttack(
    scene: Phaser.Scene,
    actor: ReturnType<UnitRenderer['getUnitVisual']>,
    target: ReturnType<UnitRenderer['getUnitVisual']>,
    result: CombatResult
  ): Promise<void> {
    if (!actor || !target) {
      return;
    }

    const offset = actor.container.x < target.container.x ? -12 : 12;

    const targetX = target.container.x + offset;
    actor.container.setDepth(10);

    await tweenTo(scene, actor.container, { x: targetX }, 120);
    if (result.isHit) {
      this.pulseHit(scene, target);
    }
    await tweenTo(scene, actor.container, { x: actor.container.x - (targetX - actor.container.x) }, 100);
  }

  private async playRangedAttack(
    scene: Phaser.Scene,
    actor: ReturnType<UnitRenderer['getUnitVisual']>,
    target: ReturnType<UnitRenderer['getUnitVisual']>,
    result: CombatResult
  ): Promise<void> {
    if (!actor || !target) {
      return;
    }

    const radius = result.action.type === 'ability' ? 7 : 5;
    const projectile = scene.add.circle(actor.container.x, actor.container.y, radius, result.action.type === 'ability' ? 0x94f0ff : 0xfff36a);
    const travel = Phaser.Math.Distance.BetweenPoints(actor.container, target.container) * 8;

    await new Promise<void>((resolve) => {
      scene.tweens.add({
        targets: projectile,
        x: target.container.x,
        y: target.container.y,
        duration: Math.max(180, travel),
        ease: 'Linear',
        onComplete: () => {
          projectile.destroy();
          resolve();
        }
      });
    });
  }

  private async pulseHit(scene: Phaser.Scene, target: ReturnType<UnitRenderer['getUnitVisual']>): Promise<void> {
    if (!target) {
      return;
    }

    const sprite = target.sprite;
    sprite.setTint(0xff4f4f);
    await new Promise<void>((resolve) => {
      scene.time.delayedCall(120, () => {
        sprite.clearTint();
        resolve();
      });
    });
  }
}
