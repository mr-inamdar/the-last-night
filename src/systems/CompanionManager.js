import Phaser from 'phaser';
import { Oggy } from '../characters/Oggy.js';

/**
 * Manages Oggy as the sole hero (Jack removed) with a 100 HP pool.
 * Maintains the existing health/checkpoint API for CombatManager and GameScene.
 */
export class CompanionManager {
  constructor(scene, santa, obstacles, options = {}) {
    this.scene = scene;
    this.santa = santa;
    this.obstacles = obstacles;
    this.onHealthChange = options.onHealthChange ?? null;
    this.onStatusMessage = options.onStatusMessage ?? null;

    this.maxSharedHp = 100;
    this.sharedHp = this.maxSharedHp;
    this.available = true;
    this.invulnerableMs = 0;

    // Combined projectile group or centralized ProjectileManager
    this.projectileManager = options.projectileManager ?? null;
    this.projectiles = this.projectileManager
      ? this.projectileManager.allyProjectiles
      : scene.physics.add.group({
        maxSize: 50,
        allowGravity: false,
      });

    const renderOpts = {
      billboardRenderer: options.billboardRenderer ?? null,
      particleManager: options.particleManager ?? null,
      groundPlane: options.groundPlane ?? null,
      rearCamera: options.rearCamera ?? null,
    };

    this.oggy = new Oggy(
      scene,
      santa.x,
      santa.y,
      this,
      this.projectiles,
      this.projectileManager,
      renderOpts
    );
    this.jack = null;

    // Oggy avoids solid world obstacles
    if (obstacles) {
      scene.physics.add.collider(this.oggy, obstacles);
      if (!this.projectileManager) {
        scene.physics.add.collider(this.projectiles, obstacles, (proj) => {
          this.destroyProjectile(proj, true);
        });
      }
    }

    this.emitHealth();
  }

  update(time, deltaMs, enemies = []) {
    if (this.invulnerableMs > 0) {
      this.invulnerableMs = Math.max(0, this.invulnerableMs - deltaMs);
    }

    if (this.available && this.oggy) {
      this.oggy.updateAI(time, deltaMs, this.santa, enemies, this.obstacles);
    }

    // Clean up expired projectiles only when not managed by ProjectileManager
    if (!this.projectileManager) {
      const bounds = this.scene.physics.world.bounds;
      this.projectiles.children.iterate((proj) => {
        if (!proj || !proj.active) return;
        proj.lifeMs -= deltaMs;
        proj.angle += deltaMs * 0.4;
        if (
          proj.lifeMs <= 0 ||
          proj.x < bounds.x - 32 ||
          proj.x > bounds.right + 32 ||
          proj.y < bounds.y - 32 ||
          proj.y > bounds.bottom + 32
        ) {
          this.destroyProjectile(proj, false);
        }
      });
    }
  }

  destroyProjectile(proj, withBurst = true) {
    if (!proj || !proj.active) return;
    if (withBurst) {
      const burst = this.scene.add.particles(proj.x, proj.y, 'snowflake_soft', {
        speed: { min: 40, max: 130 },
        lifespan: { min: 200, max: 380 },
        scale: { start: 0.4, end: 0 },
        alpha: { start: 0.9, end: 0 },
        tint: proj.owner === 'jack' ? [0xffe49e, 0x76e8ff] : [0x76e8ff, 0xffffff],
        emitting: false,
      });
      burst.setDepth(26);
      burst.explode(7);
      this.scene.time.delayedCall(420, () => burst.destroy());
    }
    proj.destroy();
  }

  damage(amount = 10) {
    if (!this.available || this.invulnerableMs > 0) return false;

    this.sharedHp = Math.max(0, this.sharedHp - amount);
    this.invulnerableMs = 450;

    // Brief hit flash on Oggy
    if (this.oggy) {
      this.oggy.setTint(0xff7d88);
      this.scene.time.delayedCall(180, () => {
        if (this.oggy?.active) this.oggy.clearTint();
      });
    }

    if (this.sharedHp <= 0) {
      this.setUnavailable();
    }

    this.emitHealth();
    return true;
  }

  setUnavailable() {
    if (!this.available) return;
    this.available = false;
    if (this.oggy) {
      this.oggy.spawnPoof();
      this.oggy.setVisible(false);
      this.oggy.setActive(false);
      this.oggy.body.enable = false;
    }
    if (this.onStatusMessage) {
      this.onStatusMessage('Oggy is recovering! Reach a checkpoint to restore.');
    }
  }

  /**
   * Restores Oggy with full 100 HP at a mission checkpoint.
   */
  restoreAtCheckpoint() {
    this.sharedHp = this.maxSharedHp;
    const wasDown = !this.available;
    this.available = true;
    this.invulnerableMs = 0;

    if (this.oggy) {
      this.oggy.setPosition(this.santa.x, this.santa.y);
      this.oggy.setActive(true).setVisible(true).clearTint();
      this.oggy.body.enable = true;
      if (wasDown) this.oggy.spawnPoof();
    }

    this.emitHealth();
    if (wasDown && this.onStatusMessage) {
      this.onStatusMessage('Oggy has returned to the fight!');
    }
  }

  getActiveCompanions() {
    return this.available && this.oggy ? [this.oggy] : [];
  }

  getProjectiles() {
    return this.projectiles;
  }

  emitHealth() {
    if (this.onHealthChange) {
      this.onHealthChange(this.sharedHp, this.maxSharedHp, this.available);
    }
  }

  destroy() {
    if (this.oggy) this.oggy.destroy();
    if (this.jack) this.jack.destroy();
    if (!this.projectileManager && this.projectiles) this.projectiles.destroy(true);
  }
}
