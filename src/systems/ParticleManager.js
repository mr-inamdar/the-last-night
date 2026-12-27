import Phaser from 'phaser';

/**
 * Centralized atmospheric & gameplay particle controller:
 * - Two-layer ambient snowfall across the world
 * - Alternating snow boot footprints (and icy sheen scuffs on the Frozen Lake)
 * - Subtle frost motes around corrupted star locations
 */
export class ParticleManager {
  constructor(scene, worldWidth, worldHeight) {
    this.scene = scene;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.snowLayers = [];
    this.footprintTimer = 0;
    this.stepSide = 1;
    this.lastX = null;
    this.lastY = null;
  }

  createSnowfall() {
    // Background gentle snow layer
    const farSnow = this.scene.add
      .particles(0, 0, 'snowflake_soft', {
        x: { min: -40, max: this.worldWidth + 40 },
        y: -20,
        lifespan: { min: 7500, max: 12000 },
        speedY: { min: 34, max: 68 },
        speedX: { min: -30, max: 18 },
        scale: { min: 0.12, max: 0.28 },
        alpha: { start: 0.55, end: 0.08 },
        frequency: 90,
        quantity: 2,
      })
      .setDepth(52);

    // Foreground crisper snow crystals
    const nearSnow = this.scene.add
      .particles(0, 0, 'snowflake_star', {
        x: { min: -60, max: this.worldWidth + 60 },
        y: -24,
        lifespan: { min: 5200, max: 8600 },
        speedY: { min: 64, max: 112 },
        speedX: { min: -46, max: 24 },
        scale: { min: 0.2, max: 0.45 },
        alpha: { start: 0.72, end: 0.12 },
        rotate: { min: 0, max: 360 },
        frequency: 220,
        quantity: 1,
      })
      .setDepth(55);

    // Drifting luminous magic frost motes (adds 3D atmospheric depth)
    const magicMotes = this.scene.add
      .particles(0, 0, 'snowflake_soft', {
        x: { min: 0, max: this.worldWidth },
        y: { min: 0, max: this.worldHeight },
        lifespan: { min: 4500, max: 7500 },
        speedY: { min: -16, max: 10 },
        speedX: { min: -18, max: 18 },
        scale: { min: 0.18, max: 0.42 },
        alpha: { start: 0, end: 0.35 },
        tint: [0x99f5ff, 0xffe49e, 0x52b8ff],
        blendMode: 'ADD',
        frequency: 280,
        quantity: 1,
      })
      .setDepth(56);

    this.snowLayers.push(farSnow, nearSnow, magicMotes);
  }

  /**
   * Call from GameScene.update() to leave snowy boot footprints behind Santa.
   */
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
    const perpX = -Math.sin(angle) * 6 * this.stepSide;
    const perpY = Math.cos(angle) * 6 * this.stepSide;

    const fx = actor.x + perpX;
    const fy = actor.y + 30 + perpY * 0.45;

    if (onIce) {
      // Crisp skating sparkle scuff on the Frozen Lake
      const mark = this.scene.add
        .ellipse(fx, fy, 11, 4.5, 0xcdf4ff, 0.52)
        .setRotation(angle)
        .setDepth(4);
      this.scene.tweens.add({
        targets: mark,
        alpha: 0,
        scaleX: 1.4,
        duration: 1500,
        onComplete: () => mark.destroy(),
      });
    } else {
      // Soft recessed boot print pressed into snow
      const print = this.scene.add
        .ellipse(fx, fy, 8, 5, 0x0a1c33, 0.34)
        .setRotation(angle)
        .setDepth(4);
      this.scene.tweens.add({
        targets: print,
        alpha: 0,
        duration: 4200,
        ease: 'Sine.easeIn',
        onComplete: () => print.destroy(),
      });
    }

    this.lastX = actor.x;
    this.lastY = actor.y;
  }

  spawnCorruptionMotes(x, y, tint = 0x36ffaa) {
    return this.scene.add
      .particles(x, y, 'snowflake_soft', {
        x: { min: -28, max: 28 },
        y: { min: -10, max: 10 },
        lifespan: { min: 1400, max: 2400 },
        speedY: { min: -44, max: -16 },
        speedX: { min: -18, max: 18 },
        scale: { start: 0.22, end: 0 },
        alpha: { start: 0.72, end: 0 },
        tint,
        frequency: 210,
      })
      .setDepth(18);
  }

  spawnLightBurst(x, y, color = 0xffe49e, count = 16) {
    const burst = this.scene.add.particles(x, y, 'sparkle_gold', {
      speed: { min: 45, max: 155 },
      angle: { min: 0, max: 360 },
      lifespan: { min: 450, max: 850 },
      scale: { start: 0.68, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [color, 0xffffff],
      emitting: false,
    });
    burst.setDepth(40);
    burst.explode(count);
    this.scene.time.delayedCall(900, () => burst.destroy());
  }

  destroy() {
    this.snowLayers.forEach((layer) => {
      if (layer) layer.destroy();
    });
    this.snowLayers = [];
  }
}
