import Phaser from 'phaser';
import { Boss, BOSS_STATES } from './Boss.js';
import { drawFrostBeast } from '../graphics/CreatureArt.js';

/**
 * Boss 1 — FROST BEAST (500 HP)
 * Arena: Frozen Village (West)
 * Attacks: Punch, Ice Nail Projectile, Rolling Snowball, Ground Smash
 * Special: Temporary Ice Shield (absorbs 65% damage)
 */
export class SnowMonster extends Boss {
  constructor(scene, arena, manager) {
    super(scene, {
      id: 'frost_beast',
      name: 'FROST BEAST',
      title: 'Breaker of the Frozen Woods',
      textureKey: 'boss_frost_beast',
      drawFn: drawFrostBeast,
      texW: 230,
      texH: 220,
      drawScale: 0.44,
      x: arena.x,
      y: arena.y,
      arena,
      manager,
      maxHp: 500,
      moveSpeed: 108,
      attackCooldownMs: 1850,
      specialCooldownMs: 11000,
      accent: 0x36ffaa,
      bodyRadius: 48,
    });

    this.shieldSprite = null;
    this.shieldActiveMs = 0;
  }

  onCustomTick(time, deltaMs) {
    if (this.shieldActiveMs > 0) {
      this.shieldActiveMs -= deltaMs;
      if (this.groundPlane && this.rearCamera) {
        this.groundPlane.drawGroundRing(this.rearCamera, this.x, this.y, 92, 4, 0x36ffaa, 0.78, 0.14);
      }
      if (this.shieldSprite) {
        if (this.proxy && this.proxy.visible) {
          this.shieldSprite.setVisible(true);
          this.shieldSprite.setPosition(this.proxy.x, this.proxy.y - 54 * this.proxy.scaleY);
          this.shieldSprite.setScale(this.proxy.scaleX * (1 + Math.sin(time * 0.009) * 0.05));
          this.shieldSprite.setDepth(this.proxy.depth + 0.1);
        } else {
          this.shieldSprite.setPosition(this.x, this.y);
        }
      }
      if (this.shieldActiveMs <= 0) {
        this.deactivateShield();
      }
    }
  }

  performNextAttack(time, santa) {
    const pattern = this.attackIndex % 4;
    this.attackIndex += 1;
    this.attackTimer = this.attackCooldownMs;

    if (pattern === 0) {
      this.doIceNailVolley(time, santa);
    } else if (pattern === 1) {
      this.doRollingSnowball(time, santa);
    } else if (pattern === 2) {
      this.doPunchLunge(time, santa);
    } else {
      this.doGroundSmash(time);
    }
  }

  doPunchLunge(time, santa) {
    const angle = Phaser.Math.Angle.Between(this.x, this.y, santa.x, santa.y);
    const tx = this.x + Math.cos(angle) * 110;
    const ty = this.y + Math.sin(angle) * 110;
    this.showWarningRing(tx, ty, 58, 420, 0xff6b72);
    this.setVelocity(0, 0);
    this.busyUntil = time + 780;

    this.scene.time.delayedCall(420, () => {
      if (this.isDead || !this.active) return;
      this.setVelocity(Math.cos(angle) * 340, Math.sin(angle) * 340);
      this.scene.time.delayedCall(220, () => {
        if (this.isDead || !this.active) return;
        this.setVelocity(0, 0);
        this.manager.combat.resolveAreaImpact(this.x + Math.cos(angle) * 44, this.y + Math.sin(angle) * 44, 1, 18, 66);
        this.manager.projectiles.spawnImpact(this.x + Math.cos(angle) * 44, this.y + Math.sin(angle) * 44, [0x9ff7ff, 0x36ffaa], 12);
      });
    });
    this.setState(BOSS_STATES.ATTACK, 800);
  }

  doIceNailVolley(time, santa) {
    const angle = Phaser.Math.Angle.Between(this.x, this.y, santa.x, santa.y);
    this.busyUntil = time + 520;
    this.setVelocity(0, 0);

    this.scene.tweens.add({ targets: this, scale: 1.08, duration: 180, yoyo: true });
    this.scene.time.delayedCall(240, () => {
      if (this.isDead || !this.active) return;
      this.manager.projectiles.fireSpread('beast_ice_nail', this.x, this.y, angle, 3, 0.42);
    });
    this.setState(BOSS_STATES.ATTACK, 540);
  }

  doRollingSnowball(time, santa) {
    const angle = Phaser.Math.Angle.Between(this.x, this.y, santa.x, santa.y);
    this.busyUntil = time + 650;
    this.setVelocity(0, 0);
    this.showWarningLine(this.x, this.y, this.x + Math.cos(angle) * 280, this.y + Math.sin(angle) * 280, 32, 420, 0x36ffaa);

    this.scene.time.delayedCall(400, () => {
      if (this.isDead || !this.active) return;
      this.manager.projectiles.spawn('beast_rolling_snowball', this.x + Math.cos(angle) * 34, this.y + Math.sin(angle) * 34, angle);
    });
    this.setState(BOSS_STATES.ATTACK, 660);
  }

  doGroundSmash(time) {
    const radius = 128;
    this.busyUntil = time + 900;
    this.setVelocity(0, 0);
    this.showWarningRing(this.x, this.y, radius, 620, 0x36ffaa);

    this.scene.time.delayedCall(620, () => {
      if (this.isDead || !this.active) return;
      if (this.rearCamera) {
        this.rearCamera.addShake(0.011, 0.26);
        this.rearCamera.pulsePitch(0.02, 0.18);
      } else {
        this.scene.cameras.main.shake(260, 0.01);
      }
      if (this.scene.particles) {
        this.scene.particles.spawnGroundWave(this.x, this.y, radius, 0x36ffaa, 420);
      }
      this.manager.combat.resolveAreaImpact(this.x, this.y, 1, 20, radius);
      this.manager.projectiles.fireRadial('beast_ice_nail', this.x, this.y, 6, 0, { silent: true });
    });
    this.setState(BOSS_STATES.ATTACK, 920);
  }

  performSpecialAttack(time) {
    this.specialTimer = this.specialCooldownMs;
    this.busyUntil = time + 500;
    this.setVelocity(0, 0);

    // Temporary Ice Shield!
    this.shieldActiveMs = 4600;
    this.damageMultiplier = 0.35;
    this.statusLabel = 'ICE SHIELD';

    if (this.shieldSprite) this.shieldSprite.destroy();
    this.shieldSprite = this.scene.add.circle(0, 0, 74, 0x76e8ff, 0.18).setDepth(26).setVisible(false);
    this.shieldSprite.setStrokeStyle(4, 0x36ffaa, 0.92);

    if (this.manager) {
      this.manager.notifyBossHealth(this);
      this.manager.showToast('Frost Beast raised a temporary Ice Shield!');
    }
    this.setState(BOSS_STATES.SPECIAL_ATTACK, 520);
  }

  deactivateShield() {
    this.damageMultiplier = 1;
    this.statusLabel = '';
    if (this.shieldSprite) {
      this.shieldSprite.destroy();
      this.shieldSprite = null;
    }
    if (this.manager) {
      this.manager.notifyBossHealth(this);
    }
  }

  defeat() {
    this.deactivateShield();
    super.defeat();
  }
}
