import Phaser from 'phaser';
import { Boss, BOSS_STATES } from './Boss.js';
import { drawIceSpinosaurus } from '../graphics/CreatureArt.js';

/**
 * Boss 2 — ICE SPINOSAURUS (800 HP)
 * Arena: Frozen Forest (East)
 * Attacks: Water Blast, Claw Strike, Tail Sweep, Charging Attack
 * Special: Frozen Ground (creates hazardous icy zones across the arena)
 */
export class IceSpinosaurus extends Boss {
  constructor(scene, arena, manager) {
    super(scene, {
      id: 'ice_spinosaurus',
      name: 'ICE SPINOSAURUS',
      title: 'Tyrant of the Glacial River',
      textureKey: 'boss_ice_spinosaurus',
      drawFn: drawIceSpinosaurus,
      texW: 290,
      texH: 200,
      drawScale: 0.44,
      x: arena.x,
      y: arena.y,
      arena,
      manager,
      maxHp: 800,
      moveSpeed: 122,
      attackCooldownMs: 1700,
      specialCooldownMs: 10500,
      accent: 0x36e6ff,
      bodyRadius: 52,
    });

    this.hazardPools = [];
    this.poolDamageTimer = 0;
  }

  onCustomTick(time, deltaMs, santa) {
    if (this.hazardPools.length === 0) return;

    this.poolDamageTimer -= deltaMs;
    const canPulse = this.poolDamageTimer <= 0;
    if (canPulse) this.poolDamageTimer = 650;

    for (let i = this.hazardPools.length - 1; i >= 0; i -= 1) {
      const pool = this.hazardPools[i];
      pool.lifeMs -= deltaMs;
      if (this.groundPlane && this.rearCamera) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 0.008 + i);
        this.groundPlane.drawGroundRing(
          this.rearCamera,
          pool.x,
          pool.y,
          pool.radius,
          3,
          0x52e8ff,
          0.72 + pulse * 0.22,
          0.2 + pulse * 0.08
        );
      }
      if (canPulse && santa && santa.active) {
        this.manager.combat.resolveAreaImpact(pool.x, pool.y, 1, 10, pool.radius);
      }
      if (pool.lifeMs <= 0) {
        if (pool.gfx) pool.gfx.destroy();
        this.hazardPools.splice(i, 1);
      }
    }
  }

  performNextAttack(time, santa) {
    const pattern = this.attackIndex % 4;
    this.attackIndex += 1;
    this.attackTimer = this.attackCooldownMs;

    if (pattern === 0) {
      this.doWaterBlast(time, santa);
    } else if (pattern === 1) {
      this.doClawStrike(time, santa);
    } else if (pattern === 2) {
      this.doTailSweep(time);
    } else {
      this.doChargingAttack(time, santa);
    }
  }

  doWaterBlast(time, santa) {
    const angle = Phaser.Math.Angle.Between(this.x, this.y, santa.x, santa.y);
    this.busyUntil = time + 600;
    this.setVelocity(0, 0);
    this.scene.time.delayedCall(260, () => {
      if (this.isDead || !this.active) return;
      this.manager.projectiles.fireSpread('spino_water_shot', this.x, this.y, angle, 5, 0.72);
    });
    this.setState(BOSS_STATES.ATTACK, 620);
  }

  doClawStrike(time, santa) {
    const angle = Phaser.Math.Angle.Between(this.x, this.y, santa.x, santa.y);
    this.showWarningRing(this.x + Math.cos(angle) * 68, this.y + Math.sin(angle) * 68, 66, 380, 0x36e6ff);
    this.busyUntil = time + 640;
    this.setVelocity(0, 0);

    this.scene.time.delayedCall(380, () => {
      if (this.isDead || !this.active) return;
      this.setVelocity(Math.cos(angle) * 290, Math.sin(angle) * 290);
      this.manager.combat.resolveAreaImpact(this.x + Math.cos(angle) * 56, this.y + Math.sin(angle) * 56, 1, 18, 72);
      this.scene.time.delayedCall(190, () => {
        if (!this.isDead && this.active) this.setVelocity(0, 0);
      });
    });
    this.setState(BOSS_STATES.ATTACK, 650);
  }

  doTailSweep(time) {
    this.busyUntil = time + 720;
    this.setVelocity(0, 0);
    this.showWarningRing(this.x, this.y, 118, 440, 0x56f0ff);

    this.scene.time.delayedCall(440, () => {
      if (this.isDead || !this.active) return;
      this.scene.tweens.add({ targets: this, angle: 360, duration: 300, onComplete: () => this.setAngle(0) });
      this.manager.projectiles.fireRadial('spino_ice_wave', this.x, this.y, 8, 0);
      this.manager.combat.resolveAreaImpact(this.x, this.y, 1, 16, 108);
    });
    this.setState(BOSS_STATES.ATTACK, 740);
  }

  doChargingAttack(time, santa) {
    const angle = Phaser.Math.Angle.Between(this.x, this.y, santa.x, santa.y);
    const endX = this.x + Math.cos(angle) * 320;
    const endY = this.y + Math.sin(angle) * 320;
    this.showWarningLine(this.x, this.y, endX, endY, 48, 560, 0xff5a68);
    this.busyUntil = time + 1120;
    this.setVelocity(0, 0);

    this.scene.time.delayedCall(560, () => {
      if (this.isDead || !this.active) return;
      this.setVelocity(Math.cos(angle) * 440, Math.sin(angle) * 440);
      this.scene.cameras.main.shake(220, 0.008);
      this.scene.time.delayedCall(460, () => {
        if (!this.isDead && this.active) {
          this.setVelocity(0, 0);
          this.manager.combat.resolveAreaImpact(this.x, this.y, 1, 22, 82);
        }
      });
    });
    this.setState(BOSS_STATES.ATTACK, 1140);
  }

  performSpecialAttack(time, santa) {
    this.specialTimer = this.specialCooldownMs;
    this.busyUntil = time + 650;
    this.setVelocity(0, 0);

    // Spawn 3 glowing Frozen Ground hazard patches around the arena
    for (let i = 0; i < 3; i += 1) {
      const a = (Math.PI * 2 * i) / 3 + Phaser.Math.FloatBetween(-0.4, 0.4);
      const px = santa && i === 0 ? santa.x : this.arena.x + Math.cos(a) * 115;
      const py = santa && i === 0 ? santa.y : this.arena.y + Math.sin(a) * 115;
      const r = 64;

      const gfx = this.groundPlane
        ? null
        : this.scene.add.circle(px, py, r, 0x36e6ff, 0.2).setDepth(5).setStrokeStyle(3, 0x99faff, 0.85);
      this.hazardPools.push({ x: px, y: py, radius: r, lifeMs: 6000, gfx });
    }

    if (this.manager) {
      this.manager.showToast('Ice Spinosaurus froze the ground!');
    }
    this.setState(BOSS_STATES.SPECIAL_ATTACK, 660);
  }

  defeat() {
    this.hazardPools.forEach((pool) => pool.gfx && pool.gfx.destroy());
    this.hazardPools = [];
    super.defeat();
  }
}
