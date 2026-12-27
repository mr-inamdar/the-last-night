import Phaser from 'phaser';
import { Oggy } from '../characters/Oggy.js';
import { Jack } from '../characters/Jack.js';

/**
 * Manages Oggy and Jack as Santa's AI companions sharing a single 100 HP pool.
 * - Damage to either companion reduces the same shared HP.
 * - At 0 HP both become temporarily unavailable until Santa reaches a checkpoint.
 * - Neither companion collides with Santa so they can never block player movement.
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

    this.oggy = new Oggy(
      scene,
      santa.x - 76,
      santa.y + 24,
      this,
      this.projectiles,
      this.projectileManager
    );
    this.jack = new Jack(
      scene,
      santa.x + 92,
      santa.y + 36,
      this,
      this.projectiles,
      this.projectileManager
    );

    // Companions avoid solid world obstacles (never collide with Santa!)
    if (obstacles) {
      scene.physics.add.collider(this.oggy, obstacles);
      scene.physics.add.collider(this.jack, obstacles);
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

    if (this.available) {
      this.oggy.updateAI(time, deltaMs, this.santa, enemies, this.obstacles);
      this.jack.updateAI(time, deltaMs, this.santa, enemies, this.obstacles);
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

    // Brief hit flash on both companions to reinforce shared health link
    [this.oggy, this.jack].forEach((ally) => {
      ally.setTint(0xff7d88);
      this.scene.time.delayedCall(180, () => {
        if (ally.active) ally.clearTint();
      });
    });

    if (this.sharedHp <= 0) {
      this.setUnavailable();
    }

    this.emitHealth();
    return true;
  }

  setUnavailable() {
    if (!this.available) return;
    this.available = false;
    [this.oggy, this.jack].forEach((ally) => {
      ally.spawnPoof();
      ally.setVisible(false);
      ally.setActive(false);
      ally.body.enable = false;
    });
    if (this.onStatusMessage) {
      this.onStatusMessage('Oggy & Jack are recovering! Reach a checkpoint to call them back.');
    }
  }

  /**
   * Restores both companions with full shared HP at a mission checkpoint
   * (e.g. Santa's Workshop or completing/inspecting a checkpoint shrine).
   */
  restoreAtCheckpoint() {
    this.sharedHp = this.maxSharedHp;
    const wasDown = !this.available;
    this.available = true;
    this.invulnerableMs = 0;

    this.oggy.setPosition(this.santa.x - 76, this.santa.y + 24);
    this.jack.setPosition(this.santa.x + 92, this.santa.y + 36);

    [this.oggy, this.jack].forEach((ally) => {
      ally.setActive(true).setVisible(true).clearTint();
      ally.body.enable = true;
      if (wasDown) ally.spawnPoof();
    });

    this.emitHealth();
    if (wasDown && this.onStatusMessage) {
      this.onStatusMessage('Oggy & Jack have returned to the fight!');
    }
  }

  getActiveCompanions() {
    return this.available ? [this.oggy, this.jack] : [];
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
