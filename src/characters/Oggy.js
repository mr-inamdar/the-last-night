import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager.js';

const OGGY_KEY = 'oggy_companion_sheet';
const OGGY_PROJ_KEY = 'oggy_snow_bolt';
const FW = 52;
const FH = 56;

export function ensureOggyTextures(scene) {
  if (!scene.textures.exists(OGGY_KEY)) {
    const frames = 5; // 0: idle, 1-2: walk, 3: attack, 4: hit
    const tex = scene.textures.createCanvas(OGGY_KEY, FW * frames, FH);
    const ctx = tex.context;

    const drawFrame = (idx) => {
      const cx = idx * FW + FW / 2;
      const isWalk = idx === 1 || idx === 2;
      const isAttack = idx === 3;
      const isHit = idx === 4;
      const bob = isWalk ? (idx === 1 ? -3 : 1) : isAttack ? -2 : 0;
      const leg = isWalk ? (idx === 1 ? 5 : -5) : 0;

      ctx.save();
      ctx.translate(cx, 0);

      // Soft contact shadow (layered 3D occlusion)
      const shadowGrad = ctx.createRadialGradient(0, 50, 2, 0, 50, 16);
      shadowGrad.addColorStop(0, 'rgba(2, 10, 22, 0.52)');
      shadowGrad.addColorStop(0.7, 'rgba(2, 10, 22, 0.22)');
      shadowGrad.addColorStop(1, 'rgba(2, 10, 22, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.ellipse(0, 50, 16, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Feet
      ctx.fillStyle = isHit ? '#ffffff' : '#dceeff';
      ctx.beginPath();
      ctx.roundRect(-9, 41 + leg * 0.5, 7, 8, 3);
      ctx.roundRect(2, 41 - leg * 0.5, 7, 8, 3);
      ctx.fill();

      ctx.translate(0, bob);

      // Fluffy curled tail
      ctx.strokeStyle = isHit ? '#ffb0b5' : '#4fa3e8';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9, 34);
      ctx.quadraticCurveTo(-20, 26, -16, 17);
      ctx.stroke();

      // Body (3D spherical-shaded sky-blue winter companion)
      const bodyGrad = ctx.createRadialGradient(-3, 27, 2, 0, 32, 14);
      if (isHit) {
        bodyGrad.addColorStop(0, '#ffd4d8');
        bodyGrad.addColorStop(1, '#ff7d88');
      } else {
        bodyGrad.addColorStop(0, '#84ccff');
        bodyGrad.addColorStop(0.6, '#4b9ee3');
        bodyGrad.addColorStop(1, '#26619c');
      }
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 32, 12.5, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // Soft white belly
      ctx.fillStyle = '#eff8ff';
      ctx.beginPath();
      ctx.ellipse(1, 33, 7, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cozy red festive scarf with shaded fold
      const scarfGrad = ctx.createLinearGradient(-11, 22, 11, 28);
      scarfGrad.addColorStop(0, '#ee3c50');
      scarfGrad.addColorStop(1, '#9c1726');
      ctx.fillStyle = scarfGrad;
      ctx.beginPath();
      ctx.roundRect(-11, 22, 22, 6, 3);
      ctx.fill();
      ctx.fillRect(6, 25, 5, 10);

      // Head with 3D spherical radial gradient
      const headGrad = ctx.createRadialGradient(-3, 11, 2, 0, 16, 13);
      if (isHit) {
        headGrad.addColorStop(0, '#ffd8dc');
        headGrad.addColorStop(1, '#ff858e');
      } else {
        headGrad.addColorStop(0, '#96d5ff');
        headGrad.addColorStop(0.65, '#57abef');
        headGrad.addColorStop(1, '#2d6ca8');
      }
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.ellipse(0, 16, 12.5, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pointed ears
      ctx.fillStyle = isHit ? '#ff9ea6' : '#408fd1';
      ctx.beginPath();
      ctx.moveTo(-10, 10);
      ctx.lineTo(-14, 1);
      ctx.lineTo(-4, 7);
      ctx.closePath();
      ctx.moveTo(10, 10);
      ctx.lineTo(14, 1);
      ctx.lineTo(4, 7);
      ctx.closePath();
      ctx.fill();

      // Expressive glowing eyes with glossy catchlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-4.5, 14.5, 3.6, 4.2, 0, 0, Math.PI * 2);
      ctx.ellipse(4.5, 14.5, 3.6, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isAttack ? '#22e2ff' : '#102138';
      ctx.beginPath();
      ctx.arc(-4.2, 14.8, 1.8, 0, Math.PI * 2);
      ctx.arc(4.8, 14.8, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-4.9, 13.8, 0.75, 0, Math.PI * 2);
      ctx.arc(4.1, 13.8, 0.75, 0, Math.PI * 2);
      ctx.fill();

      // Little crimson nose
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.arc(0.5, 18.8, 3, 0, Math.PI * 2);
      ctx.fill();

      // Attacking sparkle aura
      if (isAttack) {
        ctx.strokeStyle = 'rgba(130, 240, 255, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(14, 24, 7, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    };

    for (let i = 0; i < frames; i += 1) {
      drawFrame(i);
    }
    tex.refresh();
    for (let i = 0; i < frames; i += 1) {
      tex.add(i, 0, i * FW, 0, FW, FH);
    }
  }

  if (!scene.textures.exists(OGGY_PROJ_KEY)) {
    const tex = scene.textures.createCanvas(OGGY_PROJ_KEY, 20, 20);
    const ctx = tex.context;
    const grad = ctx.createRadialGradient(10, 10, 1, 10, 10, 10);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.5, 'rgba(116,225,255,0.95)');
    grad.addColorStop(1, 'rgba(56,162,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 20, 20);
    tex.refresh();
  }

  if (!scene.anims.exists('oggy_idle')) {
    scene.anims.create({
      key: 'oggy_idle',
      frames: [{ key: OGGY_KEY, frame: 0 }],
      frameRate: 1,
      repeat: -1,
    });
  }
  if (!scene.anims.exists('oggy_walk')) {
    scene.anims.create({
      key: 'oggy_walk',
      frames: scene.anims.generateFrameNumbers(OGGY_KEY, { start: 1, end: 2 }),
      frameRate: 7.5,
      repeat: -1,
    });
  }
  if (!scene.anims.exists('oggy_attack')) {
    scene.anims.create({
      key: 'oggy_attack',
      frames: [{ key: OGGY_KEY, frame: 3 }],
      frameRate: 1,
      repeat: 0,
    });
  }
}

/**
 * Oggy — agile AI-controlled companion who follows Santa cleanly,
 * avoids obstacles, auto-aims at nearby enemies, fires magical snow bolts,
 * and unleashes a periodic Snowstorm Ability.
 */
export class Oggy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, manager, projectileGroup, projectileManager = null) {
    ensureOggyTextures(scene);
    super(scene, x, y, OGGY_KEY, 0);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.manager = manager;
    this.projectiles = projectileGroup;
    this.projectileManager = projectileManager;
    this.setDepth(19);
    this.setCollideWorldBounds(true);
    this.castShadow = scene.add
      .ellipse(x + 10, y + 24, 28, 10, 0x020812, 0.32)
      .setDepth(18);
    this.body.setSize(24, 16);
    this.body.setOffset((FW - 24) / 2, FH - 20);

    // Follow & AI tuning (tuned to avoid jitter and never block Santa)
    this.followOffsetX = -76;
    this.followOffsetY = 24;
    this.maxSpeed = 238;
    this.stopDistance = 24;
    this.maxCatchupDistance = 430;
    this.detectRange = 390;
    this.attackCooldownMs = 920;
    this.attackTimer = 400;
    this.attackAnimTimer = 0;
    this.stormCooldownMs = 7000;
    this.stormTimer = 2600;
    this.stuckTimer = 0;
    this.lastPos = { x, y };

    this.play('oggy_idle');
  }

  updateAI(time, deltaMs, santa, enemies = [], obstacles = null) {
    if (!this.active || !santa || !this.manager.available) {
      this.setVelocity(0, 0);
      return;
    }

    const dt = Math.min(deltaMs / 1000, 0.05);
    this.setDepth(10 + (this.y / 2200) * 28);
    if (this.castShadow) {
      this.castShadow.setPosition(this.x + 10, this.y + 24);
      this.castShadow.setDepth(this.depth - 0.6);
    }
    this.attackTimer = Math.max(0, this.attackTimer - deltaMs);
    this.stormTimer = Math.max(0, this.stormTimer - deltaMs);
    this.attackAnimTimer = Math.max(0, this.attackAnimTimer - deltaMs);

    // 1. In final Dragon phase, Oggy locks onto the Dragon while Santa delivers gifts
    const finalDragon = santa.giftDeliveryOnly
      ? enemies.find((e) => e && e.active && !e.isDead && e.bossId === 'frozen_sky_dragon')
      : null;

    const anchor = finalDragon || santa;
    const goalX = finalDragon ? finalDragon.x - 120 : santa.x + this.followOffsetX;
    const goalY = finalDragon ? finalDragon.y + 42 : santa.y + this.followOffsetY;
    const distToAnchor = Phaser.Math.Distance.Between(this.x, this.y, anchor.x, anchor.y);

    // Catch-up blink only when following Santa (never pull Oggy away from final Dragon)
    if (!finalDragon && distToAnchor > this.maxCatchupDistance) {
      this.setPosition(goalX, goalY);
      this.setVelocity(0, 0);
      this.spawnPoof();
    }

    const dx = goalX - this.x;
    const dy = goalY - this.y;
    const distGoal = Math.hypot(dx, dy);

    let desiredVx = 0;
    let desiredVy = 0;

    if (distGoal > this.stopDistance) {
      const speedFactor = Phaser.Math.Clamp(distGoal / 85, 0.45, 1.12);
      desiredVx = (dx / distGoal) * this.maxSpeed * speedFactor;
      desiredVy = (dy / distGoal) * this.maxSpeed * speedFactor;

      // Soft repulsion so Oggy never crowds directly on top of anchor
      if (distToAnchor < 56 && distToAnchor > 0.1) {
        const push = ((56 - distToAnchor) / 56) * 140;
        desiredVx += ((this.x - anchor.x) / distToAnchor) * push;
        desiredVy += ((this.y - anchor.y) / distToAnchor) * push;
      }
    }

    // Smooth steering avoidance around solid obstacle edges
    if (obstacles && distGoal > this.stopDistance) {
      const steer = this.computeObstacleAvoidance(obstacles);
      desiredVx += steer.x;
      desiredVy += steer.y;
    }

    // Unstuck safety nudge if trying to move but blocked for >1s
    const moved = Phaser.Math.Distance.Between(this.x, this.y, this.lastPos.x, this.lastPos.y);
    if (distGoal > 90 && moved < 2.2) {
      this.stuckTimer += deltaMs;
      if (this.stuckTimer > 1100) {
        this.stuckTimer = 0;
        this.setPosition(goalX, goalY);
        this.spawnPoof();
      }
    } else {
      this.stuckTimer = 0;
    }
    this.lastPos.x = this.x;
    this.lastPos.y = this.y;

    // Velocity smoothing (zero jitter)
    const smooth = Math.min(1, dt * 8);
    this.setVelocity(
      Phaser.Math.Linear(this.body.velocity.x, desiredVx, smooth),
      Phaser.Math.Linear(this.body.velocity.y, desiredVy, smooth)
    );

    // 2. Detect nearest active enemy & auto-attack
    const target = this.findNearestEnemy(enemies);
    if (target) {
      this.setFlipX(target.x < this.x);
      const distEnemy = Phaser.Math.Distance.Between(this.x, this.y, target.x, target.y);

      if (this.stormTimer <= 0 && distEnemy <= 280) {
        this.castSnowstorm();
      } else if (this.attackTimer <= 0 && distEnemy <= this.detectRange) {
        this.fireSnowBolt(target);
      }
    } else if (Math.abs(this.body.velocity.x) > 12) {
      this.setFlipX(this.body.velocity.x < 0);
    }

    // 3. Animation state & subtle 3D lean into movement
    const speed = Math.hypot(this.body.velocity.x, this.body.velocity.y);
    const leanTarget = Phaser.Math.Clamp((this.body.velocity.x / 260) * 0.08, -0.08, 0.08);
    this.setRotation(Phaser.Math.Linear(this.rotation, leanTarget, 0.16));
    if (this.attackAnimTimer > 0) {
      if (this.anims.currentAnim?.key !== 'oggy_attack') {
        this.play('oggy_attack', true);
      }
    } else if (speed > 20) {
      if (this.anims.currentAnim?.key !== 'oggy_walk') {
        this.play('oggy_walk', true);
      }
    } else if (this.anims.currentAnim?.key !== 'oggy_idle') {
      this.play('oggy_idle', true);
    }
  }

  computeObstacleAvoidance(obstacles) {
    let ax = 0;
    let ay = 0;
    const feelRadius = 62;
    obstacles.children.iterate((obj) => {
      if (!obj || !obj.body) return;
      const ox = obj.body.center.x;
      const oy = obj.body.center.y;
      const d = Phaser.Math.Distance.Between(this.x, this.y, ox, oy);
      if (d > 0 && d < feelRadius) {
        const strength = ((feelRadius - d) / feelRadius) * 185;
        ax += ((this.x - ox) / d) * strength;
        ay += ((this.y - oy) / d) * strength;
      }
    });
    return { x: ax, y: ay };
  }

  findNearestEnemy(enemies) {
    let best = null;
    let bestDist = this.detectRange;
    for (const enemy of enemies) {
      if (!enemy || !enemy.active || enemy.isDead) continue;
      const d = Phaser.Math.Distance.Between(this.x, this.y, enemy.x, enemy.y);
      if (d < bestDist) {
        bestDist = d;
        best = enemy;
      }
    }
    return best;
  }

  fireSnowBolt(target) {
    this.attackTimer = this.attackCooldownMs;
    this.attackAnimTimer = 280;

    const angle = Phaser.Math.Angle.Between(this.x, this.y, target.x, target.y);

    // Magical Snow Flyer Gun: rapid 3-shot magical snow burst
    if (this.projectileManager) {
      for (let i = 0; i < 3; i += 1) {
        this.scene.time.delayedCall(i * 95, () => {
          if (!this.active || !this.manager.available) return;
          const aim = target.active && !target.isDead
            ? Phaser.Math.Angle.Between(this.x, this.y, target.x, target.y)
            : angle;
          this.projectileManager.spawn(
            'oggy_flyer_shot',
            this.x + Math.cos(aim) * 20,
            this.y + Math.sin(aim) * 20,
            aim
          );
        });
      }
    } else {
      const bolt = this.projectiles.create(
        this.x + Math.cos(angle) * 20,
        this.y + Math.sin(angle) * 20,
        OGGY_PROJ_KEY
      );
      if (bolt) {
        bolt.setDepth(22);
        bolt.setScale(1.05);
        bolt.body.setCircle(7, 3, 3);
        bolt.setVelocity(Math.cos(angle) * 440, Math.sin(angle) * 440);
        bolt.lifeMs = 1300;
        bolt.damage = 1;
        bolt.owner = 'oggy';
      }
    }

    this.scene.tweens.add({
      targets: this,
      scaleX: 1.12,
      scaleY: 0.9,
      duration: 85,
      yoyo: true,
    });
  }

  castSnowstorm() {
    this.stormTimer = this.stormCooldownMs;
    this.attackAnimTimer = 360;

    // Swirling snowstorm ring + 6 radial icy bolts
    const ring = this.scene.add.circle(this.x, this.y, 18, 0x76e1ff, 0.14).setDepth(18);
    ring.setStrokeStyle(3.5, 0xd8f8ff, 0.9);
    this.scene.tweens.add({
      targets: ring,
      radius: 118,
      alpha: 0,
      duration: 520,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });

    if (this.projectileManager) {
      this.projectileManager.fireRadial('oggy_snowstorm', this.x, this.y, 8, 0);
      return;
    }

    for (let i = 0; i < 6; i += 1) {
      const angle = (Math.PI * 2 * i) / 6;
      const bolt = this.projectiles.create(
        this.x + Math.cos(angle) * 22,
        this.y + Math.sin(angle) * 22,
        OGGY_PROJ_KEY
      );
      if (!bolt) continue;
      bolt.setDepth(22);
      bolt.setScale(1.22);
      bolt.body.setCircle(7, 3, 3);
      bolt.setVelocity(Math.cos(angle) * 380, Math.sin(angle) * 380);
      bolt.lifeMs = 1150;
      bolt.damage = 1;
      bolt.owner = 'oggy_storm';
    }

    if (audioManager.settings.sfxEnabled) {
      const ctx = audioManager.ensureContext();
      if (ctx && ctx.state === 'running') {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(740, now);
        osc.frequency.exponentialRampToValueAtTime(1480, now + 0.18);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.12, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(gain);
        gain.connect(audioManager.sfxGain);
        osc.start(now);
        osc.stop(now + 0.26);
      }
    }
  }

  takeSharedDamage(amount, sourceX, sourceY) {
    return this.manager.damage(amount, sourceX, sourceY);
  }

  spawnPoof() {
    const p = this.scene.add.particles(this.x, this.y, 'snowflake_soft', {
      speed: { min: 30, max: 110 },
      lifespan: 380,
      scale: { start: 0.55, end: 0 },
      alpha: { start: 0.9, end: 0 },
      tint: [0x99e9ff, 0xffffff],
      emitting: false,
    });
    p.setDepth(25);
    p.explode(10);
    this.scene.time.delayedCall(420, () => p.destroy());
  }
}
