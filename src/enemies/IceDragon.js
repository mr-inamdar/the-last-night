import Phaser from 'phaser';
import { Boss, BOSS_STATES } from './Boss.js';
import { drawFrozenSkyDragon } from '../graphics/CreatureArt.js';

/**
 * Boss 3 — FROZEN SKY DRAGON (1200 HP, ALWAYS FINAL BOSS)
 * Arena: North Pole Castle Arena (North)
 * Attacks: Ice Breath, Flying Dive, Frozen Rain, Wing Blast
 * Special: Flying Movement & Aerial Invulnerability
 */
export class IceDragon extends Boss {
  constructor(scene, arena, manager) {
    super(scene, {
      id: 'frozen_sky_dragon',
      name: 'FROZEN SKY DRAGON',
      title: 'Sovereign of the Endless Blizzard',
      textureKey: 'boss_frozen_sky_dragon',
      drawFn: drawFrozenSkyDragon,
      texW: 320,
      texH: 230,
      drawScale: 0.44,
      x: arena.x,
      y: arena.y,
      arena,
      manager,
      maxHp: 1200,
      moveSpeed: 145,
      attackCooldownMs: 1650,
      specialCooldownMs: 11500,
      accent: 0x52b8ff,
      bodyRadius: 56,
    });

    this.hoverPhase = 0;
    this.airborneMs = 0;
    this.rainTimer = 0;
  }

  onChase(time, deltaMs, santa) {
    // Graceful swooping figure-8 aerial drift above the arena
    this.hoverPhase += (deltaMs / 1000) * 1.45;
    const goalX = this.arena.x + Math.sin(this.hoverPhase) * 135;
    const goalY = this.arena.y + Math.sin(this.hoverPhase * 2) * 58;
    const angle = Phaser.Math.Angle.Between(this.x, this.y, goalX, goalY);
    this.setVelocity(Math.cos(angle) * this.moveSpeed, Math.sin(angle) * this.moveSpeed);
    if (santa) this.setFlipX(santa.x < this.x);
  }

  onCustomTick(time, deltaMs, santa) {
    if (this.airborneMs > 0) {
      this.airborneMs -= deltaMs;
      this.rainTimer -= deltaMs;
      if (this.rainTimer <= 0) {
        this.rainTimer = 700;
        const tx = santa && Math.random() < 0.65
          ? santa.x + Phaser.Math.Between(-60, 60)
          : this.arena.x + Phaser.Math.Between(-180, 180);
        const ty = santa && Math.random() < 0.65
          ? santa.y + Phaser.Math.Between(-60, 60)
          : this.arena.y + Phaser.Math.Between(-140, 140);
        this.manager.projectiles.fireFallingIce(tx, ty, (ix, iy, sd, cd, r) => {
          this.manager.combat.resolveAreaImpact(ix, iy, sd, cd, r);
        });
      }

      if (this.airborneMs <= 0) {
        this.land();
      }
    }
  }

  performNextAttack(time, santa) {
    const pattern = this.attackIndex % 4;
    this.attackIndex += 1;
    this.attackTimer = this.attackCooldownMs;

    if (pattern === 0) {
      this.doIceBreath(time, santa);
    } else if (pattern === 1) {
      this.doFrozenRain(time, santa);
    } else if (pattern === 2) {
      this.doWingBlast(time);
    } else {
      this.doFlyingDive(time, santa);
    }
  }

  doIceBreath(time, santa) {
    const baseAngle = Phaser.Math.Angle.Between(this.x, this.y, santa.x, santa.y);
    this.busyUntil = time + 820;
    this.setVelocity(0, 0);

    for (let i = 0; i < 5; i += 1) {
      this.scene.time.delayedCall(i * 120, () => {
        if (this.isDead || !this.active) return;
        const sweep = (i - 2) * 0.16;
        this.manager.projectiles.spawn('dragon_ice_breath', this.x, this.y + 12, baseAngle + sweep);
      });
    }
    this.setState(BOSS_STATES.ATTACK, 840);
  }

  doFrozenRain(time, santa) {
    this.busyUntil = time + 720;
    this.setVelocity(0, 0);

    const count = 4;
    for (let i = 0; i < count; i += 1) {
      this.scene.time.delayedCall(i * 160, () => {
        if (this.isDead || !this.active) return;
        const tx = i === 0 && santa
          ? santa.x
          : this.arena.x + Phaser.Math.Between(-180, 180);
        const ty = i === 0 && santa
          ? santa.y
          : this.arena.y + Phaser.Math.Between(-150, 150);
        this.manager.projectiles.fireFallingIce(tx, ty, (ix, iy, sd, cd, r) => {
          this.manager.combat.resolveAreaImpact(ix, iy, sd, cd, r);
        });
      });
    }
    this.setState(BOSS_STATES.ATTACK, 760);
  }

  doWingBlast(time) {
    this.busyUntil = time + 760;
    this.setVelocity(0, 0);
    this.showWarningRing(this.x, this.y, 150, 480, 0x52b8ff);

    this.scene.time.delayedCall(480, () => {
      if (this.isDead || !this.active) return;
      this.scene.cameras.main.shake(220, 0.009);
      this.manager.projectiles.fireRadial('spino_ice_wave', this.x, this.y, 10, 0, {
        owner: 'frozen_sky_dragon',
      });
      this.manager.combat.resolveAreaImpact(this.x, this.y, 1, 18, 128);
    });
    this.setState(BOSS_STATES.ATTACK, 780);
  }

  doFlyingDive(time, santa) {
    const angle = Phaser.Math.Angle.Between(this.x, this.y, santa.x, santa.y);
    const endX = this.x + Math.cos(angle) * 340;
    const endY = this.y + Math.sin(angle) * 340;
    this.showWarningLine(this.x, this.y, endX, endY, 54, 540, 0xff5a68);
    this.busyUntil = time + 1140;
    this.setVelocity(0, 0);

    this.scene.time.delayedCall(540, () => {
      if (this.isDead || !this.active) return;
      this.setVelocity(Math.cos(angle) * 460, Math.sin(angle) * 460);
      this.scene.time.delayedCall(480, () => {
        if (!this.isDead && this.active) {
          this.setVelocity(0, 0);
          this.scene.cameras.main.shake(260, 0.01);
          this.manager.combat.resolveAreaImpact(this.x, this.y, 1, 22, 86);
        }
      });
    });
    this.setState(BOSS_STATES.ATTACK, 1160);
  }

  /**
   * Special: Ascends into high flight with aerial invulnerability while raining ice!
   */
  performSpecialAttack(time) {
    this.specialTimer = this.specialCooldownMs;
    this.isInvulnerable = true;
    this.airborneMs = 3600;
    this.rainTimer = 300;
    this.statusLabel = 'AIRBORNE · INVULNERABLE';
    this.busyUntil = time + 400;

    this.scene.tweens.add({
      targets: this,
      scale: 1.24,
      alpha: 0.62,
      y: this.y - 48,
      duration: 450,
      ease: 'Sine.easeOut',
    });

    if (this.shadow) {
      this.scene.tweens.add({
        targets: this.shadow,
        scale: 1.45,
        alpha: 0.25,
        duration: 450,
      });
    }

    if (this.manager) {
      this.manager.notifyBossHealth(this);
      this.manager.showToast('Frozen Sky Dragon took flight — dodge the Frozen Rain!');
    }
    this.setState(BOSS_STATES.SPECIAL_ATTACK, 3600);
  }

  land() {
    this.isInvulnerable = false;
    this.statusLabel = '';
    this.scene.tweens.add({
      targets: this,
      scale: 1,
      alpha: 1,
      duration: 420,
      ease: 'Sine.easeIn',
    });
    if (this.shadow) {
      this.scene.tweens.add({
        targets: this.shadow,
        scale: 1,
        alpha: 0.45,
        duration: 420,
      });
    }
    if (this.manager) {
      this.manager.notifyBossHealth(this);
    }
  }
}
