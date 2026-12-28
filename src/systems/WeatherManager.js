import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, VISUAL_FX } from '../config.js';

export const WEATHER_MODES = {
  SNOW: 'snow',
  BLIZZARD: 'blizzard',
  SLEET_RAIN: 'sleet_rain',
};

/**
 * Reusable, configurable WeatherManager for The Last Light.
 * Primary atmosphere stays a snowy Christmas village; rain/sleet is an optional
 * weather variation that adds rain streaks, ground splashes, puddle ripples,
 * and boosts wet-road reflections without replacing the snowy aesthetic.
 */
export class WeatherManager {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.world = options.world ?? null;
    this.rearCamera = options.rearCamera ?? null;
    this.groundPlane = options.groundPlane ?? null;
    this.particles = options.particles ?? null;

    this.mode = options.mode ?? WEATHER_MODES.SNOW;
    this.windX = -28;
    this.rainIntensity = 0; // 0..1
    this.qualityScale = 1.0; // auto-adjusted 0.5..1.0 based on FPS
    this._avgDelta = 16.6;
    this._smokeTimer = 0;
    this._gustTimer = 0;
    this._splashTimer = 0;
    this._decorTimer = 0;
    this.rainEmitter = null;
    this.snowBlowEmitter = null;

    this._ensureRainTexture();
    this._createEmitters();
    this.setMode(this.mode);
  }

  _ensureRainTexture() {
    if (this.scene.textures.exists('fx_rain_streak')) return;
    const tex = this.scene.textures.createCanvas('fx_rain_streak', 4, 24);
    const ctx = tex.context;
    const g = ctx.createLinearGradient(0, 0, 0, 24);
    g.addColorStop(0, 'rgba(180, 224, 255, 0)');
    g.addColorStop(0.5, 'rgba(200, 236, 255, 0.65)');
    g.addColorStop(1, 'rgba(235, 250, 255, 0.9)');
    ctx.fillStyle = g;
    ctx.fillRect(1, 0, 2, 24);
    tex.refresh();
  }

  _createEmitters() {
    const xRange = { min: -260, max: GAME_WIDTH + 260 };

    // Optional light winter rain streak emitter (off by default in SNOW mode)
    this.rainEmitter = this.scene.add
      .particles(0, 0, 'fx_rain_streak', {
        x: xRange,
        y: -24,
        lifespan: { min: 650, max: 980 },
        speedY: { min: 520, max: 720 },
        speedX: { min: -90, max: -40 },
        scaleY: { min: 0.85, max: 1.35 },
        alpha: { start: 0.65, end: 0.15 },
        frequency: 28,
        quantity: 2,
        emitting: false,
      })
      .setDepth(57);

    // Low-altitude wind-blown snow sweeping across roads
    this.snowBlowEmitter = this.scene.add
      .particles(0, 0, 'snowflake_soft', {
        x: GAME_WIDTH + 120,
        y: { min: GAME_HEIGHT * 0.42, max: GAME_HEIGHT },
        lifespan: { min: 2200, max: 3600 },
        speedX: { min: -340, max: -190 },
        speedY: { min: -16, max: 24 },
        scale: { min: 0.12, max: 0.28 },
        alpha: { start: 0.0, end: 0.34 },
        frequency: 120,
        quantity: 1,
        emitting: true,
      })
      .setDepth(54);
  }

  setMode(mode) {
    if (!Object.values(WEATHER_MODES).includes(mode)) return;
    this.mode = mode;

    if (mode === WEATHER_MODES.SNOW) {
      this.windX = -28;
      this.rainIntensity = 0;
      this.rainEmitter.stop();
      this.snowBlowEmitter.start();
    } else if (mode === WEATHER_MODES.BLIZZARD) {
      this.windX = -115;
      this.rainIntensity = 0;
      this.rainEmitter.stop();
      this.snowBlowEmitter.start();
    } else if (mode === WEATHER_MODES.SLEET_RAIN) {
      this.windX = -62;
      this.rainIntensity = 0.72;
      this.rainEmitter.start();
      this.snowBlowEmitter.stop();
    }

    // Synchronize wet-road reflections & volumetric fog with weather mode
    if (this.groundPlane?.shader) {
      const wet =
        mode === WEATHER_MODES.SLEET_RAIN
          ? Math.min(0.85, VISUAL_FX.wetRoadSheen + 0.42)
          : VISUAL_FX.planarReflections
            ? VISUAL_FX.wetRoadSheen
            : 0;
      const fog =
        mode === WEATHER_MODES.BLIZZARD
          ? Math.min(1.0, VISUAL_FX.fogDensity + 0.12)
          : VISUAL_FX.volumetricFog
            ? VISUAL_FX.fogDensity
            : 0;
      this.groundPlane.shader.setUniform('uWetSheen.value', wet);
      this.groundPlane.shader.setUniform('uFogDensity.value', fog);
    }
  }

  cycleMode() {
    const order = [WEATHER_MODES.SNOW, WEATHER_MODES.BLIZZARD, WEATHER_MODES.SLEET_RAIN];
    const next = order[(order.indexOf(this.mode) + 1) % order.length];
    this.setMode(next);
    return next;
  }

  update(timeMs, deltaMs) {
    // Adaptive performance scaling (smoothly reduces secondary particles if FPS drops)
    this._avgDelta = Phaser.Math.Linear(this._avgDelta, Math.min(deltaMs, 80), 0.05);
    this.qualityScale = this._avgDelta > 28 ? 0.5 : this._avgDelta > 22 ? 0.75 : 1.0;

    // 1. Subtle wind shift over time
    const gust = Math.sin(timeMs * 0.0007) * 18;
    const effectiveWind = this.windX + gust;
    this.snowBlowEmitter.setParticleSpeed({ min: effectiveWind * 6 - 120, max: effectiveWind * 4 - 70 }, undefined);

    // 2. Chimney smoke puffs drifting up from village houses
    this._smokeTimer -= deltaMs;
    if (this._smokeTimer <= 0 && this.world && this.particles) {
      this._smokeTimer = Math.round(380 / this.qualityScale);
      const houses = this.world.houses;
      if (houses.length > 0) {
        const h = houses[Math.floor(Math.random() * houses.length)];
        if (h.type !== 'castle') {
          this.particles.spawnSnowPuff(h.x + h.width * 0.25, h.y - 12, 175, 0xd0e0f0);
        }
      }
    }

    // 3. Soft shimmering light motes around the Central Tree & mini Christmas trees
    this._decorTimer -= deltaMs;
    if (this._decorTimer <= 0 && this.world && this.particles) {
      this._decorTimer = Math.round(520 / this.qualityScale);
      const tp = this.world.centralTreePos;
      this.particles.spawnCorruptionMote(
        tp.x + Phaser.Math.Between(-56, 56),
        tp.y + 40 + Phaser.Math.Between(-24, 24),
        Phaser.Math.Between(90, 240),
        Math.random() < 0.5 ? 0xffe49e : 0x99f5ff
      );
    }

    // 4. Optional rain ground splashes & puddle ripples on roads
    if (this.rainIntensity > 0 && this.groundPlane && this.rearCamera && this.particles) {
      this._splashTimer -= deltaMs;
      if (this._splashTimer <= 0) {
        this._splashTimer = Math.round(140 / this.qualityScale);
        const rx = this.rearCamera.anchorX + Phaser.Math.Between(-280, 280);
        const ry = this.rearCamera.anchorY + Phaser.Math.Between(-280, 220);
        this.particles.spawnGroundWave(rx, ry, 24, 0xcceeff, 360, false, 1.5);
      }
    }
  }

  destroy() {
    if (this.rainEmitter) {
      this.rainEmitter.destroy();
      this.rainEmitter = null;
    }
    if (this.snowBlowEmitter) {
      this.snowBlowEmitter.destroy();
      this.snowBlowEmitter = null;
    }
  }
}
