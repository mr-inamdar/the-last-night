import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager.js';

const JACK_KEY = 'jack_vehicle_sheet';
const JACK_PROJ_KEY = 'jack_snow_shell';
const FW = 78;
const FH = 60;

export function ensureJackTextures(scene) {
  if (!scene.textures.exists(JACK_KEY)) {
    const frames = 4; // 0-1: driving bounce, 2: firing recoil, 3: turbo boost
    const tex = scene.textures.createCanvas(JACK_KEY, FW * frames, FH);
    const ctx = tex.context;

    const drawVehicle = (idx) => {
      const cx = idx * FW + FW / 2;
      const isDrive2 = idx === 1;
      const isFire = idx === 2;
      const isBoost = idx === 3;
      const bob = isDrive2 ? -1.8 : 0;

      ctx.save();
      ctx.translate(cx, 0);

      // Ground shadow (soft layered 3D occlusion)
      const shadowGrad = ctx.createRadialGradient(0, 50, 4, 0, 50, 32);
      shadowGrad.addColorStop(0, 'rgba(2, 10, 22, 0.58)');
      shadowGrad.addColorStop(0.7, 'rgba(2, 10, 22, 0.25)');
      shadowGrad.addColorStop(1, 'rgba(2, 10, 22, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.ellipse(0, 50, 32, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(0, bob);

      // Boost exhaust flame behind vehicle
      if (isBoost) {
        ctx.fillStyle = 'rgba(72, 225, 255, 0.9)';
        ctx.beginPath();
        ctx.moveTo(-26, 26);
        ctx.lineTo(-42, 33);
        ctx.lineTo(-26, 40);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 240, 160, 0.95)';
        ctx.beginPath();
        ctx.moveTo(-26, 29);
        ctx.lineTo(-35, 33);
        ctx.lineTo(-26, 37);
        ctx.closePath();
        ctx.fill();
      }

      // Armored snow treads / wheels with metallic rim highlights
      const treadGrad = ctx.createLinearGradient(0, 38, 0, 50);
      treadGrad.addColorStop(0, '#2c374b');
      treadGrad.addColorStop(1, '#10151e');
      ctx.fillStyle = treadGrad;
      ctx.beginPath();
      ctx.roundRect(-24, 38, 48, 12, 6);
      ctx.fill();
      [-16, 0, 16].forEach((wx) => {
        const wGrad = ctx.createRadialGradient(wx - 1, 43, 0.5, wx, 44, 4);
        wGrad.addColorStop(0, '#b9d4ee');
        wGrad.addColorStop(1, '#4b6078');
        ctx.fillStyle = wGrad;
        ctx.beginPath();
        ctx.arc(wx, 44, isDrive2 ? 3.2 : 3.8, 0, Math.PI * 2);
        ctx.fill();
      });

      // Christmas Snow-Cruiser chassis (beveled 3D forest green & festive gold trim)
      const hullGrad = ctx.createLinearGradient(0, 20, 0, 42);
      hullGrad.addColorStop(0, '#2fa37b');
      hullGrad.addColorStop(0.45, '#1d6b52');
      hullGrad.addColorStop(1, '#0e3c2d');
      ctx.fillStyle = hullGrad;
      ctx.beginPath();
      ctx.roundRect(-25, 20, 50, 22, 8);
      ctx.fill();
      ctx.strokeStyle = '#f5c451';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Top chassis specular highlight strip
      ctx.fillStyle = 'rgba(205, 255, 235, 0.25)';
      ctx.fillRect(-20, 22, 34, 3);

      // Crimson front bumper with 3D gradient
      const bumperGrad = ctx.createLinearGradient(14, 22, 27, 40);
      bumperGrad.addColorStop(0, '#eb3b4e');
      bumperGrad.addColorStop(1, '#821320');
      ctx.fillStyle = bumperGrad;
      ctx.beginPath();
      ctx.roundRect(14, 22, 13, 18, 5);
      ctx.fill();

      // Warm golden headlight cone + bulb glow
      const beamGrad = ctx.createLinearGradient(25, 30, 39, 30);
      beamGrad.addColorStop(0, 'rgba(255, 240, 168, 0.55)');
      beamGrad.addColorStop(1, 'rgba(255, 240, 168, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(26, 27);
      ctx.lineTo(39, 21);
      ctx.lineTo(39, 39);
      ctx.lineTo(26, 33);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fff5bd';
      ctx.beginPath();
      ctx.arc(26, 30, 3.8, 0, Math.PI * 2);
      ctx.fill();

      // Jack (green-vest daring pilot in cockpit with glossy elf goggles)
      const pilotGrad = ctx.createRadialGradient(-6, 12, 1.5, -4, 15, 10);
      pilotGrad.addColorStop(0, '#4ad48e');
      pilotGrad.addColorStop(1, '#1c6d45');
      ctx.fillStyle = pilotGrad;
      ctx.beginPath();
      ctx.arc(-4, 15, 9.5, 0, Math.PI * 2);
      ctx.fill();
      // Pilot cap & glossy goggles
      ctx.fillStyle = '#d6283b';
      ctx.beginPath();
      ctx.roundRect(-13, 6, 18, 6, 3);
      ctx.fill();
      const visorGrad = ctx.createLinearGradient(-6, 11, 4, 15.5);
      visorGrad.addColorStop(0, '#d8fbff');
      visorGrad.addColorStop(1, '#32b8e8');
      ctx.fillStyle = visorGrad;
      ctx.beginPath();
      ctx.roundRect(-6, 11, 10, 4.5, 2);
      ctx.fill();

      // Vehicle-mounted brushed-steel & brass snow-cannon turret
      const recoil = isFire ? -4 : 0;
      const cannonGrad = ctx.createLinearGradient(0, 12, 0, 21);
      cannonGrad.addColorStop(0, '#7c9ab8');
      cannonGrad.addColorStop(0.5, '#405870');
      cannonGrad.addColorStop(1, '#233344');
      ctx.fillStyle = cannonGrad;
      ctx.beginPath();
      ctx.roundRect(2 + recoil, 12, 22, 9, 4);
      ctx.fill();
      const muzzleGrad = ctx.createLinearGradient(0, 11, 0, 22);
      muzzleGrad.addColorStop(0, '#fff2aa');
      muzzleGrad.addColorStop(0.5, '#f5c451');
      muzzleGrad.addColorStop(1, '#9c6c15');
      ctx.fillStyle = muzzleGrad;
      ctx.fillRect(20 + recoil, 11, 5, 11);

      if (isFire) {
        ctx.fillStyle = 'rgba(200, 248, 255, 0.95)';
        ctx.beginPath();
        ctx.arc(28, 16.5, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    for (let i = 0; i < frames; i += 1) {
      drawVehicle(i);
    }
    tex.refresh();
    for (let i = 0; i < frames; i += 1) {
      tex.add(i, 0, i * FW, 0, FW, FH);
    }
  }

  if (!scene.textures.exists(JACK_PROJ_KEY)) {
    const tex = scene.textures.createCanvas(JACK_PROJ_KEY, 22, 22);
    const ctx = tex.context;
    const grad = ctx.createRadialGradient(11, 11, 1, 11, 11, 11);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,232,145,0.95)');
    grad.addColorStop(0.75, 'rgba(116,225,255,0.75)');
    grad.addColorStop(1, 'rgba(116,225,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 22, 22);
    tex.refresh();
  }

  if (!scene.anims.exists('jack_drive')) {
    scene.anims.create({
      key: 'jack_drive',
      frames: scene.anims.generateFrameNumbers(JACK_KEY, { start: 0, end: 1 }),
      frameRate: 8,
      repeat: -1,
    });
  }
  if (!scene.anims.exists('jack_fire')) {
    scene.anims.create({
      key: 'jack_fire',
      frames: [{ key: JACK_KEY, frame: 2 }],
      frameRate: 1,
      repeat: 0,
    });
  }
  if (!scene.anims.exists('jack_boost')) {
    scene.anims.create({
      key: 'jack_boost',
      frames: [{ key: JACK_KEY, frame: 3 }],
      frameRate: 1,
      repeat: 0,
    });
  }
}

/**
 * Jack — AI-controlled companion driving a Christmas Snow-Cruiser.
 * Circles arenas during combat, avoids obstacles, fires vehicle-mounted
 * magical snow shells, and uses a periodic turbo speed boost.
 */
export class Jack extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, manager, projectileGroup, projectileManager = null, renderOpts = {}) {
    ensureJackTextures(scene);
    super(scene, x, y, JACK_KEY, 0);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.manager = manager;
    this.projectiles = projectileGroup;
    this.projectileManager = projectileManager;
    this.billboardRenderer = renderOpts.billboardRenderer ?? null;
    this.particleManager = renderOpts.particleManager ?? null;
    this.groundPlane = renderOpts.groundPlane ?? null;
    this.rearCamera = renderOpts.rearCamera ?? null;
    this.shotCounter = 0;
    this.z = 0;
    this.headingAngle = -Math.PI / 2;
    this.setCollideWorldBounds(true);
    this.body.setSize(42, 22);
    this.body.setOffset((FW - 42) / 2, FH - 26);

    this.proxy = null;
    this.billboardEntry = null;
    this.castShadow = null;
    if (this.billboardRenderer && scene.textures.exists('jack_25d_sheet')) {
      this.setVisible(false);
      this.proxy = scene.add.sprite(0, 0, 'jack_25d_sheet', 0).setOrigin(0.5, 0.9);
      const shadow = scene.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);
      const halo = scene.add
        .image(0, 0, 'fx_glow_halo')
        .setTint(0xffe8a6)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.billboardEntry = this.billboardRenderer.register({
        sprite: this.proxy,
        shadow,
        halo,
        getPos: () => ({ x: this.x, y: this.y, z: this.z, sortY: this.y }),
        baseScale: 1.02,
        shadowScaleX: 0.98,
        shadowScaleY: 0.65,
        shadowAlpha: 0.54,
        haloScale: 1.28,
        haloAlpha: 0.24,
        haloOffsetY: -22,
        fogFactor: 0.42,
        isActive: () => this.active && this.visible,
      });
      this.proxy.play('jack_25d_rear');
    } else {
      this.setDepth(19);
      this.castShadow = scene.add
        .ellipse(x + 14, y + 24, 54, 15, 0x020812, 0.34)
        .setDepth(18);
    }

    // Driving & AI tuning
    this.orbitAngle = 0.8;
    this.baseSpeed = 248;
    this.boostSpeed = 385;
    this.stopDistance = 28;
    this.maxCatchupDistance = 470;
    this.detectRange = 440;
    this.attackCooldownMs = 780;
    this.attackTimer = 600;
    this.fireAnimTimer = 0;
    this.boostCooldownMs = 5500;
    this.boostTimer = 2400;
    this.boostActiveMs = 0;
    this.trailTimer = 0;
    this.stuckTimer = 0;
    this.lastPos = { x, y };

    this.play('jack_drive');
  }

  updateAI(time, deltaMs, santa, enemies = [], obstacles = null) {
    if (!this.active || !santa || !this.manager.available) {
      this.setVelocity(0, 0);
      return;
    }

    const dt = Math.min(deltaMs / 1000, 0.05);
    this.attackTimer = Math.max(0, this.attackTimer - deltaMs);
    this.fireAnimTimer = Math.max(0, this.fireAnimTimer - deltaMs);
    this.boostTimer = Math.max(0, this.boostTimer - deltaMs);
    this.boostActiveMs = Math.max(0, this.boostActiveMs - deltaMs);

    const finalDragon = santa.giftDeliveryOnly
      ? enemies.find((e) => e && e.active && !e.isDead && e.bossId === 'frozen_sky_dragon')
      : null;
    const distToSanta = Phaser.Math.Distance.Between(this.x, this.y, santa.x, santa.y);
    const target = finalDragon || this.findNearestEnemy(enemies);

    // Catch-up blink only when escorting Santa (stay in arena during final Dragon fight)
    if (!finalDragon && distToSanta > this.maxCatchupDistance) {
      this.setPosition(santa.x + 92, santa.y + 36);
      this.setVelocity(0, 0);
      this.spawnPoof();
    }

    // Trigger speed boost when chasing Santa or flanking a target
    if (this.boostTimer <= 0 && (distToSanta > 170 || target)) {
      this.boostTimer = this.boostCooldownMs;
      this.boostActiveMs = 1100;
    }

    // Drive orbit around Dragon in final phase, or around Santa/enemy otherwise
    let goalX;
    let goalY;
    if (finalDragon) {
      this.orbitAngle += dt * (this.boostActiveMs > 0 ? 1.9 : 1.35);
      goalX = finalDragon.x + Math.cos(this.orbitAngle) * 155;
      goalY = finalDragon.y + Math.sin(this.orbitAngle) * 125;
    } else if (target) {
      this.orbitAngle += dt * (this.boostActiveMs > 0 ? 1.8 : 1.15);
      goalX = santa.x + Math.cos(this.orbitAngle) * 145;
      goalY = santa.y + Math.sin(this.orbitAngle) * 120;
    } else {
      goalX = santa.x + 92;
      goalY = santa.y + 36;
    }

    const dx = goalX - this.x;
    const dy = goalY - this.y;
    const distGoal = Math.hypot(dx, dy);
    const speedLimit = this.boostActiveMs > 0 ? this.boostSpeed : this.baseSpeed;

    let desiredVx = 0;
    let desiredVy = 0;

    if (distGoal > this.stopDistance) {
      const factor = Phaser.Math.Clamp(distGoal / 95, 0.5, 1.0);
      desiredVx = (dx / distGoal) * speedLimit * factor;
      desiredVy = (dy / distGoal) * speedLimit * factor;

      // Never crowd or block Santa
      if (distToSanta < 72 && distToSanta > 0.1) {
        const push = ((72 - distToSanta) / 72) * 170;
        desiredVx += ((this.x - santa.x) / distToSanta) * push;
        desiredVy += ((this.y - santa.y) / distToSanta) * push;
      }
    }

    // Smooth obstacle steering avoidance
    if (obstacles && distGoal > this.stopDistance) {
      const steer = this.computeObstacleAvoidance(obstacles);
      desiredVx += steer.x;
      desiredVy += steer.y;
    }

    // Unstuck safeguard
    const moved = Phaser.Math.Distance.Between(this.x, this.y, this.lastPos.x, this.lastPos.y);
    if (distGoal > 105 && moved < 2.2) {
      this.stuckTimer += deltaMs;
      if (this.stuckTimer > 1200) {
        this.stuckTimer = 0;
        this.setPosition(goalX, goalY);
        this.spawnPoof();
      }
    } else {
      this.stuckTimer = 0;
    }
    this.lastPos.x = this.x;
    this.lastPos.y = this.y;

    const smooth = Math.min(1, dt * 6.5);
    this.setVelocity(
      Phaser.Math.Linear(this.body.velocity.x, desiredVx, smooth),
      Phaser.Math.Linear(this.body.velocity.y, desiredVy, smooth)
    );

    if (Math.abs(this.body.velocity.x) > 10) {
      this.setFlipX(this.body.velocity.x < 0);
    } else if (target) {
      this.setFlipX(target.x < this.x);
    }

    // Mounted cannon fire
    if (target && this.attackTimer <= 0) {
      this.fireCannon(target);
    }

    // Snow exhaust trail, subtle 3D tilt, projected headlight cone & vehicle riding audio
    const speed = Math.hypot(this.body.velocity.x, this.body.velocity.y);
    if (speed > 18) {
      this.headingAngle = Math.atan2(this.body.velocity.y, this.body.velocity.x);
    }
    const tiltTarget = Phaser.Math.Clamp((this.body.velocity.y / 380) * 0.08 * (this.flipX ? -1 : 1), -0.09, 0.09);
    if (this.proxy) {
      const relAngle = this.rearCamera ? this.rearCamera.getRelativeAngle(this.headingAngle) : 0;
      const absRel = Math.abs(relAngle);
      if (this.fireAnimTimer > 0) {
        this.proxy.play('jack_25d_fire', true);
        this.proxy.setFlipX(relAngle < 0);
      } else if (this.boostActiveMs > 0) {
        this.proxy.play('jack_25d_boost', true);
        this.proxy.setFlipX(false);
      } else if (absRel < 0.85 || speed < 20) {
        this.proxy.play('jack_25d_rear', true);
        this.proxy.setFlipX(false);
      } else if (absRel > 2.28) {
        this.proxy.play('jack_25d_front', true);
        this.proxy.setFlipX(false);
      } else {
        this.proxy.play('jack_25d_side', true);
        this.proxy.setFlipX(relAngle < 0);
      }
      this.proxy.setRotation(Phaser.Math.Linear(this.proxy.rotation, tiltTarget, 0.15));
      if (this.billboardEntry) {
        this.billboardEntry.baseTint = this.isTinted ? this.tintTopLeft : 0xffffff;
      }
    } else {
      this.setDepth(10 + (this.y / 2200) * 28);
      if (this.castShadow) {
        this.castShadow.setPosition(this.x + 14, this.y + 24);
        this.castShadow.setDepth(this.depth - 0.6);
      }
      this.setRotation(Phaser.Math.Linear(this.rotation, tiltTarget, 0.18));
    }

    // Ground-projected golden headlight cone
    if (this.groundPlane && this.rearCamera) {
      this.groundPlane.drawGroundCone(
        this.rearCamera,
        this.x + Math.cos(this.headingAngle) * 24,
        this.y + Math.sin(this.headingAngle) * 24,
        this.headingAngle,
        150,
        0.34,
        0xfff2a8,
        this.boostActiveMs > 0 ? 0.28 : 0.16
      );
    }

    audioManager.updateVehicleAudio(speed > 25);
    this.trailTimer -= deltaMs;
    if (speed > 45 && this.trailTimer <= 0) {
      this.trailTimer = this.boostActiveMs > 0 ? 75 : 160;
      if (this.particleManager) {
        this.particleManager.spawnSnowPuff(
          this.x - Math.cos(this.headingAngle) * 24,
          this.y - Math.sin(this.headingAngle) * 24,
          6,
          this.boostActiveMs > 0 ? 0x6de8ff : 0xdcf4ff
        );
      }
    }

    if (!this.proxy) {
      if (this.fireAnimTimer > 0) {
        if (this.anims.currentAnim?.key !== 'jack_fire') this.play('jack_fire', true);
      } else if (this.boostActiveMs > 0) {
        if (this.anims.currentAnim?.key !== 'jack_boost') this.play('jack_boost', true);
      } else if (this.anims.currentAnim?.key !== 'jack_drive') {
        this.play('jack_drive', true);
      }
    }
  }

  computeObstacleAvoidance(obstacles) {
    let ax = 0;
    let ay = 0;
    const feelRadius = 78;
    obstacles.children.iterate((obj) => {
      if (!obj || !obj.body) return;
      const ox = obj.body.center.x;
      const oy = obj.body.center.y;
      const d = Phaser.Math.Distance.Between(this.x, this.y, ox, oy);
      if (d > 0 && d < feelRadius) {
        const strength = ((feelRadius - d) / feelRadius) * 215;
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

  fireCannon(target) {
    this.attackTimer = this.attackCooldownMs;
    this.fireAnimTimer = 190;
    this.shotCounter += 1;

    const angle = Phaser.Math.Angle.Between(this.x, this.y, target.x, target.y);
    const sx = this.x + Math.cos(angle) * 28;
    const sy = this.y - 4 + Math.sin(angle) * 28;

    if (this.projectileManager) {
      // Every 3rd shot triggers Jack's 3-way Vehicle Snow Burst!
      if (this.shotCounter % 3 === 0) {
        this.projectileManager.fireSpread('jack_snow_burst', sx, sy, angle, 3, 0.42);
      } else {
        this.projectileManager.spawn('jack_cannon', sx, sy, angle);
      }
      return;
    }

    const shell = this.projectiles.create(sx, sy, JACK_PROJ_KEY);
    if (!shell) return;

    shell.setDepth(22);
    shell.setScale(1.12);
    shell.body.setCircle(7, 4, 4);
    shell.setVelocity(Math.cos(angle) * 510, Math.sin(angle) * 510);
    shell.lifeMs = 1350;
    shell.damage = 1;
    shell.owner = 'jack';
  }

  takeSharedDamage(amount, sourceX, sourceY) {
    return this.manager.damage(amount, sourceX, sourceY);
  }

  spawnPoof() {
    if (this.particleManager) {
      this.particleManager.spawnLightBurst(this.x, this.y, 0xffe49e, 12, 22);
    }
  }

  destroy(fromScene) {
    if (this.castShadow) {
      this.castShadow.destroy();
      this.castShadow = null;
    }
    if (this.billboardRenderer && this.billboardEntry) {
      this.billboardRenderer.unregister(this.billboardEntry);
      this.billboardEntry = null;
    }
    if (this.proxy) {
      this.proxy.destroy();
      this.proxy = null;
    }
    super.destroy(fromScene);
  }
}
