import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config.js';

/**
 * High-performance 2.5D atmospheric & FX controller:
 * - Viewport-locked 3-layer perspective snowfall (zero wasted off-screen particles!)
 * - Ring-buffer pooled footprints / skating scuffs rendered flat on GroundPlane25D
 * - Pooled expanding/contracting 3D ground shockwave rings
 * - Pooled world-space burst particles projected through RearCamera25D (no emitter churn!)
 */
export class ParticleManager {
  constructor(scene, worldWidth, worldHeight, rearCamera = null, groundPlane = null) {
    this.scene = scene;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.rearCamera = rearCamera;
    this.groundPlane = groundPlane;

    this.snowLayers = [];
    this.footprintTimer = 0;
    this.stepSide = 1;

    // Pooled ring buffers (zero per-frame add/destroy GC churn!)
    this.footprints = [];
    this.maxFootprints = 44;
    this.groundWaves = [];
    this.burstPool = [];
    this.activeBursts = [];
    this._proj = { sx: 0, sy: 0, scale: 1, visible: false, fog: 0 };

    // Pre-allocate lightweight world-space spark/puff pool
    for (let i = 0; i < 90; i += 1) {
      const img = scene.add
        .image(0, 0, 'fx_snow_puff')
        .setVisible(false)
        .setActive(false)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(50);
      this.burstPool.push(img);
    }
  }

  createSnowfall() {
    // Viewport-wide bounds with generous margin for EXPAND aspect ratios
    const xRange = { min: -280, max: GAME_WIDTH + 280 };
    const topY = -30;

    // Far gentle snowfall
    const farSnow = this.scene.add
      .particles(0, 0, 'snowflake_soft', {
        x: xRange,
        y: topY,
        lifespan: { min: 7000, max: 11000 },
        speedY: { min: 36, max: 66 },
        speedX: { min: -26, max: 18 },
        scale: { min: 0.1, max: 0.24 },
        alpha: { start: 0.5, end: 0.06 },
        frequency: 110,
        quantity: 2,
      })
      .setDepth(52);

    // Mid crisp snowflakes
    const nearSnow = this.scene.add
      .particles(0, 0, 'snowflake_star', {
        x: xRange,
        y: topY,
        lifespan: { min: 4800, max: 7600 },
        speedY: { min: 70, max: 118 },
        speedX: { min: -48, max: 24 },
        scale: { min: 0.18, max: 0.42 },
        alpha: { start: 0.72, end: 0.1 },
        rotate: { min: 0, max: 360 },
        frequency: 240,
        quantity: 1,
      })
      .setDepth(56);

    // Drifting ambient luminous frost motes
    const magicMotes = this.scene.add
      .particles(0, 0, 'fx_glow_halo', {
        x: xRange,
        y: { min: 0, max: GAME_HEIGHT },
        lifespan: { min: 3800, max: 6400 },
        speedY: { min: -14, max: 8 },
        speedX: { min: -16, max: 16 },
        scale: { min: 0.08, max: 0.22 },
        alpha: { start: 0.0, end: 0.26 },
        tint: [0x99f5ff, 0xffe49e, 0x52b8ff],
        blendMode: 'ADD',
        frequency: 360,
        quantity: 1,
      })
      .setDepth(55);

    this.snowLayers.push(farSnow, nearSnow, magicMotes);
  }

  update(deltaMs) {
    // 1. Update footprints on the 3D ground plane
    if (this.footprints.length > 0) {
      for (let i = this.footprints.length - 1; i >= 0; i -= 1) {
        const fp = this.footprints[i];
        fp.lifeMs -= deltaMs;
        if (fp.lifeMs <= 0) {
          this.footprints.splice(i, 1);
          continue;
        }
        if (this.groundPlane && this.rearCamera) {
          const alpha = (fp.lifeMs / fp.maxLifeMs) * (fp.onIce ? 0.46 : 0.34);
          this.groundPlane.drawGroundRing(
            this.rearCamera,
            fp.x,
            fp.y,
            fp.onIce ? 10 : 6.5,
            0,
            fp.onIce ? 0xcdf4ff : 0x091c34,
            0,
            alpha,
            8
          );
        }
      }
    }

    // 2. Update expanding / contracting ground shockwaves
    if (this.groundWaves.length > 0) {
      for (let i = this.groundWaves.length - 1; i >= 0; i -= 1) {
        const w = this.groundWaves[i];
        w.elapsed += deltaMs;
        if (w.elapsed >= w.durationMs) {
          this.groundWaves.splice(i, 1);
          continue;
        }
        const t = w.elapsed / w.durationMs;
        const ease = w.contract ? t * t : 1 - (1 - t) * (1 - t);
        const radius = w.contract
          ? Phaser.Math.Linear(w.maxRadius, 12, ease)
          : Phaser.Math.Linear(14, w.maxRadius, ease);
        const alpha = w.contract ? 0.35 + t * 0.6 : 0.92 * (1 - t);
        if (this.groundPlane && this.rearCamera) {
          this.groundPlane.drawGroundRing(
            this.rearCamera,
            w.x,
            w.y,
            radius,
            w.lineWidth ?? 5,
            w.color,
            alpha,
            w.contract ? 0.12 : 0.14 * (1 - t),
            28
          );
        }
      }
    }

    // 3. Update pooled 3D world-space spark/puff sprites
    const dt = Math.min(deltaMs / 1000, 0.05);
    for (let i = this.activeBursts.length - 1; i >= 0; i -= 1) {
      const b = this.activeBursts[i];
      b.life -= dt;
      if (b.life <= 0) {
        b.sprite.setVisible(false).setActive(false);
        this.burstPool.push(b.sprite);
        this.activeBursts.splice(i, 1);
        continue;
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z = Math.max(0, b.z + b.vz * dt);
      b.vz -= b.gravity * dt;

      const ratio = b.life / b.maxLife;
      if (this.rearCamera) {
        this.rearCamera.worldToScreen(b.x, b.y, b.z, this._proj);
        if (!this._proj.visible) {
          b.sprite.setVisible(false);
          continue;
        }
        b.sprite.setVisible(true);
        b.sprite.setPosition(this._proj.sx, this._proj.sy);
        b.sprite.setScale(b.scale * this._proj.scale * (0.35 + ratio * 0.65));
        b.sprite.setAlpha(b.alpha * ratio);
        b.sprite.setDepth(48.5);
      } else {
        b.sprite.setVisible(true);
        b.sprite.setPosition(b.x, b.y);
        b.sprite.setScale(b.scale * (0.35 + ratio * 0.65));
        b.sprite.setAlpha(b.alpha * ratio);
      }
    }
  }

  updateFootprints(actor, deltaMs, onIce = false) {
    if (!actor || !actor.active) return;
    const vx = actor.body?.velocity?.x ?? 0;
    const vy = actor.body?.velocity?.y ?? 0;
    const speed = Math.hypot(vx, vy);

    if (speed < 28) {
      this.footprintTimer = Math.min(this.footprintTimer, 60);
      return;
    }

    this.footprintTimer -= deltaMs;
    if (this.footprintTimer > 0) return;

    this.footprintTimer = 175;
    this.stepSide *= -1;
    const angle = Math.atan2(vy, vx);
    const perpX = -Math.sin(angle) * 7 * this.stepSide;
    const perpY = Math.cos(angle) * 7 * this.stepSide;

    if (this.footprints.length >= this.maxFootprints) {
      this.footprints.shift();
    }
    const maxLifeMs = onIce ? 1600 : 3800;
    this.footprints.push({
      x: actor.x + perpX,
      y: actor.y + perpY,
      lifeMs: maxLifeMs,
      maxLifeMs,
      onIce,
    });
  }

  spawnGroundWave(x, y, maxRadius, color = 0xfff3c4, durationMs = 420, contract = false, lineWidth = 5) {
    this.groundWaves.push({
      x,
      y,
      maxRadius,
      color,
      durationMs,
      elapsed: 0,
      contract,
      lineWidth,
    });
  }

  _borrowParticle(textureKey = 'fx_snow_puff', blendAdd = true) {
    if (this.burstPool.length === 0) return null;
    const spr = this.burstPool.pop();
    spr.setTexture(textureKey);
    spr.setBlendMode(blendAdd ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);
    spr.setActive(true);
    return spr;
  }

  spawnSnowPuff(x, y, z = 12, color = 0xdcf5ff) {
    const spr = this._borrowParticle('fx_snow_puff', false);
    if (!spr) return;
    spr.setTint(color);
    this.activeBursts.push({
      sprite: spr,
      x,
      y,
      z,
      vx: Phaser.Math.FloatBetween(-22, 22),
      vy: Phaser.Math.FloatBetween(-18, 18),
      vz: Phaser.Math.FloatBetween(18, 42),
      gravity: 40,
      scale: Phaser.Math.FloatBetween(0.32, 0.56),
      alpha: 0.62,
      life: 0.28,
      maxLife: 0.28,
    });
  }

  spawnCorruptionMote(x, y, z = 54, tint = 0x36ffaa) {
    const spr = this._borrowParticle('fx_glow_halo', true);
    if (!spr) return;
    spr.setTint(tint);
    this.activeBursts.push({
      sprite: spr,
      x,
      y,
      z,
      vx: Phaser.Math.FloatBetween(-14, 14),
      vy: Phaser.Math.FloatBetween(-10, 10),
      vz: Phaser.Math.FloatBetween(28, 52),
      gravity: -8,
      scale: 0.22,
      alpha: 0.72,
      life: 1.4,
      maxLife: 1.4,
    });
  }

  spawnLightBurst(x, y, color = 0xffe49e, count = 14, z = 28) {
    const colors = Array.isArray(color) ? color : [color, 0xffffff];
    const capped = Math.min(count, 18);
    for (let i = 0; i < capped; i += 1) {
      const spr = this._borrowParticle(i % 2 === 0 ? 'sparkle_gold' : 'fx_glow_halo', true);
      if (!spr) break;
      const a = Math.random() * Math.PI * 2;
      const spd = Phaser.Math.FloatBetween(55, 195);
      spr.setTint(colors[i % colors.length]);
      this.activeBursts.push({
        sprite: spr,
        x,
        y,
        z,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: Phaser.Math.FloatBetween(35, 145),
        gravity: 220,
        scale: Phaser.Math.FloatBetween(0.45, 0.85),
        alpha: 0.96,
        life: Phaser.Math.FloatBetween(0.32, 0.62),
        maxLife: 0.62,
      });
    }
  }

  destroy() {
    this.snowLayers.forEach((layer) => layer && layer.destroy());
    this.snowLayers = [];
    this.burstPool.forEach((s) => s && s.destroy());
    this.burstPool = [];
    this.activeBursts.forEach((b) => b.sprite && b.sprite.destroy());
    this.activeBursts = [];
    this.footprints = [];
    this.groundWaves = [];
  }
}
