import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager.js';

/**
 * Centralized, configurable weapon & projectile definitions.
 * Change damage, speed, cooldown, or lifetime here rather than hardcoding
 * values throughout character or boss classes.
 */
export const WEAPON_CONFIGS = {
  // === ALLY WEAPONS ===
  santa_snowball: {
    owner: 'santa',
    team: 'ally',
    texture: 'proj_santa_ball',
    speed: 560,
    damage: 14,
    lifetime: 1450,
    radius: 7,
    scale: 1,
    tintImpact: [0xffffff, 0x99ecff, 0xfff3c4],
    sfx: 'snowball',
  },
  santa_charged_snowball: {
    owner: 'santa',
    team: 'ally',
    texture: 'proj_santa_charged',
    speed: 470,
    damage: 38,
    lifetime: 1850,
    radius: 13,
    scale: 1.25,
    pierce: 2,
    splashRadius: 72,
    tintImpact: [0xfff3c4, 0xf5c451, 0x99ecff],
    sfx: 'charged',
  },
  oggy_flyer_shot: {
    owner: 'oggy',
    team: 'ally',
    texture: 'proj_oggy_flyer',
    speed: 520,
    damage: 8,
    lifetime: 1200,
    radius: 6,
    scale: 1,
    tintImpact: [0x76e1ff, 0xffffff],
    sfx: 'rapid',
  },
  oggy_snowstorm: {
    owner: 'oggy',
    team: 'ally',
    texture: 'proj_oggy_flyer',
    speed: 380,
    damage: 12,
    lifetime: 1150,
    radius: 7,
    scale: 1.25,
    tintImpact: [0x76e1ff, 0xd8f8ff],
    sfx: 'storm',
  },
  jack_cannon: {
    owner: 'jack',
    team: 'ally',
    texture: 'proj_jack_shell',
    speed: 510,
    damage: 16,
    lifetime: 1400,
    radius: 8,
    scale: 1.08,
    tintImpact: [0xffe49e, 0x76e8ff],
    sfx: 'cannon',
  },
  jack_snow_burst: {
    owner: 'jack',
    team: 'ally',
    texture: 'proj_jack_shell',
    speed: 450,
    damage: 11,
    lifetime: 1050,
    radius: 7,
    scale: 0.92,
    tintImpact: [0xffe49e, 0x9ee8ff],
    sfx: 'cannon',
  },

  // === BOSS WEAPONS ===
  beast_rolling_snowball: {
    owner: 'frost_beast',
    team: 'enemy',
    texture: 'proj_beast_boulder',
    speed: 260,
    damage: 1, // 1 heart against Santa
    companionDamage: 18,
    lifetime: 2800,
    radius: 16,
    scale: 1.15,
    spin: 0.38,
    tintImpact: [0x9ff7ff, 0x36ffaa, 0xffffff],
    sfx: 'heavy',
  },
  beast_ice_nail: {
    owner: 'frost_beast',
    team: 'enemy',
    texture: 'proj_ice_nail',
    speed: 460,
    damage: 1,
    companionDamage: 12,
    lifetime: 1700,
    radius: 7,
    scale: 1.05,
    alignToVelocity: true,
    tintImpact: [0x7dffcf, 0xd8fcff],
    sfx: 'nail',
  },
  spino_water_shot: {
    owner: 'ice_spinosaurus',
    team: 'enemy',
    texture: 'proj_water_orb',
    speed: 370,
    damage: 1,
    companionDamage: 14,
    lifetime: 1900,
    radius: 9,
    scale: 1.08,
    tintImpact: [0x36d8ff, 0xb8f4ff],
    sfx: 'water',
  },
  spino_ice_wave: {
    owner: 'ice_spinosaurus',
    team: 'enemy',
    texture: 'proj_ice_wave',
    speed: 320,
    damage: 1,
    companionDamage: 16,
    lifetime: 1650,
    radius: 11,
    scale: 1.15,
    alignToVelocity: true,
    tintImpact: [0x56f0ff, 0x4dff9e],
    sfx: 'ice_shard',
  },
  dragon_ice_breath: {
    owner: 'frozen_sky_dragon',
    team: 'enemy',
    texture: 'proj_ice_breath',
    speed: 410,
    damage: 1,
    companionDamage: 10,
    lifetime: 1250,
    radius: 11,
    scale: 1.12,
    tintImpact: [0xa6f7ff, 0x52b8ff, 0xffffff],
    sfx: 'breath',
  },
  dragon_falling_ice: {
    owner: 'frozen_sky_dragon',
    team: 'enemy',
    texture: 'proj_falling_ice',
    speed: 0,
    damage: 1,
    companionDamage: 20,
    lifetime: 1200,
    radius: 18,
    scale: 1.1,
    isHazardImpact: true,
    tintImpact: [0xa6f7ff, 0x52b8ff, 0xffffff],
    sfx: 'heavy',
  },
};

export function ensureProjectileTextures(scene) {
  const createTex = (key, size, painter) => {
    if (scene.textures.exists(key)) return;
    const tex = scene.textures.createCanvas(key, size, size);
    painter(tex.context, size);
    tex.refresh();
  };

  createTex('proj_santa_ball', 28, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 2, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(182,236,255,0.95)');
    g.addColorStop(0.75, 'rgba(104,196,255,0.45)');
    g.addColorStop(1, 'rgba(245,196,81,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(c, c, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  createTex('proj_santa_charged', 44, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 3, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,243,184,0.98)');
    g.addColorStop(0.65, 'rgba(120,218,255,0.72)');
    g.addColorStop(1, 'rgba(245,196,81,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(c, c, 12.5, 0, Math.PI * 2);
    ctx.stroke();
  });

  createTex('proj_oggy_flyer', 20, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 1, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(102,226,255,0.95)');
    g.addColorStop(1, 'rgba(40,140,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });

  createTex('proj_jack_shell', 24, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 2, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,228,130,0.95)');
    g.addColorStop(0.75, 'rgba(116,225,255,0.6)');
    g.addColorStop(1, 'rgba(116,225,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });

  createTex('proj_beast_boulder', 44, (ctx, s) => {
    const c = s / 2;
    ctx.fillStyle = '#cbeeff';
    ctx.beginPath();
    ctx.arc(c, c, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#36ffaa';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#7bbad8';
    ctx.beginPath();
    ctx.arc(c - 4, c + 4, 5, 0, Math.PI * 2);
    ctx.arc(c + 5, c - 4, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  createTex('proj_ice_nail', 28, (ctx, s) => {
    ctx.translate(s / 2, s / 2);
    ctx.fillStyle = '#a8f9ff';
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(-10, -5);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#36ffaa';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  createTex('proj_water_orb', 28, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c - 2, c - 2, 1, c, c, c - 2);
    g.addColorStop(0, 'rgba(225,252,255,1)');
    g.addColorStop(0.55, 'rgba(42,190,255,0.92)');
    g.addColorStop(1, 'rgba(12,92,184,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });

  createTex('proj_ice_wave', 34, (ctx, s) => {
    ctx.translate(s / 2, s / 2);
    ctx.fillStyle = '#6af4ff';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.quadraticCurveTo(0, -13, -12, -11);
    ctx.quadraticCurveTo(-2, 0, -12, 11);
    ctx.quadraticCurveTo(0, 13, 14, 0);
    ctx.closePath();
    ctx.fill();
  });

  createTex('proj_ice_breath', 34, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 2, c, c, c);
    g.addColorStop(0, 'rgba(235,252,255,0.96)');
    g.addColorStop(0.45, 'rgba(104,205,255,0.78)');
    g.addColorStop(1, 'rgba(40,120,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });

  createTex('proj_falling_ice', 40, (ctx, s) => {
    ctx.translate(s / 2, s / 2);
    ctx.fillStyle = '#b8f8ff';
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(10, 6);
    ctx.lineTo(0, 17);
    ctx.lineTo(-10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#52b8ff';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

/**
 * Reusable pooled projectile manager supporting all characters and bosses.
 * Ally and enemy projectiles live in separate physics groups to prevent friendly fire.
 */
export class ProjectileManager {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.billboardRenderer = options.billboardRenderer ?? null;
    this.rearCamera = options.rearCamera ?? null;
    this.groundPlane = options.groundPlane ?? null;
    this.particleManager = options.particleManager ?? null;
    ensureProjectileTextures(scene);

    this.allyProjectiles = scene.physics.add.group({
      maxSize: 90,
      allowGravity: false,
    });
    this.enemyProjectiles = scene.physics.add.group({
      maxSize: 90,
      allowGravity: false,
    });
    this.sfxCooldowns = {};
    this.fallingMeteors = [];
  }

  getConfig(weaponType) {
    return WEAPON_CONFIGS[weaponType] ?? WEAPON_CONFIGS.santa_snowball;
  }

  spawn(weaponType, x, y, angle, overrides = {}) {
    const cfg = this.getConfig(weaponType);
    const team = overrides.team ?? cfg.team;
    const group = team === 'enemy' ? this.enemyProjectiles : this.allyProjectiles;

    // Reuse an inactive sprite from the pool if available, otherwise allocate.
    // Replaces expensive per-projectile WebGL postFX.addGlow() with a pooled additive halo sprite!
    let proj = group.getFirstDead(false);
    if (!proj) {
      proj = group.create(x, y, cfg.texture);
      if (!proj) return null;
      if (this.billboardRenderer) {
        proj.setVisible(false);
        const proxy = this.scene.add.image(0, 0, cfg.texture).setOrigin(0.5);
        const shadow = this.scene.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);
        const halo = this.scene.add
          .image(0, 0, 'fx_glow_halo')
          .setTint(team === 'enemy' ? 0x36e6ff : 0xffe8a3)
          .setBlendMode(Phaser.BlendModes.ADD);
        proj._proxy = proxy;
        proj._halo = halo;
        proj._billboardEntry = this.billboardRenderer.register({
          sprite: proxy,
          shadow,
          halo,
          getPos: () => ({ x: proj.x, y: proj.y, z: proj.z ?? 26, sortY: proj.y }),
          baseScale: 1,
          shadowScaleX: 0.34,
          shadowScaleY: 0.32,
          shadowAlpha: 0.38,
          haloScale: 0.72,
          haloAlpha: 0.56,
          applyFogTint: false,
          isActive: () => proj.active,
          onProject: () => {
            proxy.setAngle(proj.angle);
          },
        });
      }
    } else {
      proj.setTexture(cfg.texture);
      proj.setPosition(x, y);
      proj.setActive(true).setVisible(!this.billboardRenderer);
      proj.body.enable = true;
      if (proj._proxy) {
        proj._proxy.setTexture(cfg.texture);
      }
      if (proj._halo) {
        proj._halo.setTint(team === 'enemy' ? 0x36e6ff : 0xffe8a3);
      }
    }

    const speed = overrides.speed ?? cfg.speed;
    const scale = overrides.scale ?? cfg.scale ?? 1;
    const radius = cfg.radius ?? 7;

    proj.setScale(scale);
    proj.setDepth(24);
    proj.setAlpha(1);
    proj.setAngle(cfg.alignToVelocity ? Phaser.Math.RadToDeg(angle) : 0);
    proj.z = overrides.z ?? (weaponType === 'dragon_ice_breath' ? 42 : 24);
    if (proj._billboardEntry) {
      proj._billboardEntry.baseScaleX = scale;
      proj._billboardEntry.baseScaleY = scale;
      proj._billboardEntry.haloScale = weaponType === 'santa_charged_snowball' ? 1.25 : 0.72 * scale;
      proj._billboardEntry.shadowScaleX = weaponType === 'beast_rolling_snowball' ? 0.6 : 0.32 * scale;
    }

    const texFrameW = proj.width || 24;
    const texFrameH = proj.height || 24;
    proj.body.setCircle(radius, texFrameW / 2 - radius, texFrameH / 2 - radius);
    proj.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);

    // Standardized projectile metadata
    proj.weaponType = weaponType;
    proj.owner = overrides.owner ?? cfg.owner;
    proj.ownerTeam = team;
    proj.damage = overrides.damage ?? cfg.damage;
    proj.companionDamage = overrides.companionDamage ?? cfg.companionDamage ?? 12;
    proj.direction = angle;
    proj.speed = speed;
    proj.lifetime = overrides.lifetime ?? cfg.lifetime;
    proj.remainingMs = proj.lifetime;
    proj.pierce = overrides.pierce ?? cfg.pierce ?? 0;
    proj.splashRadius = overrides.splashRadius ?? cfg.splashRadius ?? 0;
    proj.spin = cfg.spin ?? 0;
    proj.tintImpact = cfg.tintImpact ?? [0xffffff, 0x99ecff];
    proj.trailTimer = 0;
    proj.hitIds = new Set();

    if (!overrides.silent) {
      this.playSfx(cfg.sfx);
    }

    return proj;
  }

  fireSpread(weaponType, x, y, centerAngle, count = 3, spreadRad = 0.34, overrides = {}) {
    const startAngle = centerAngle - spreadRad / 2;
    const step = count > 1 ? spreadRad / (count - 1) : 0;
    const list = [];
    for (let i = 0; i < count; i += 1) {
      const p = this.spawn(weaponType, x, y, startAngle + step * i, {
        ...overrides,
        silent: i > 0 || overrides.silent,
      });
      if (p) list.push(p);
    }
    return list;
  }

  fireRadial(weaponType, x, y, count = 8, startAngle = 0, overrides = {}) {
    const list = [];
    for (let i = 0; i < count; i += 1) {
      const angle = startAngle + (Math.PI * 2 * i) / count;
      const p = this.spawn(weaponType, x, y, angle, {
        ...overrides,
        silent: i > 0 || overrides.silent,
      });
      if (p) list.push(p);
    }
    return list;
  }

  /**
   * Frozen Sky Dragon's telegraphed falling ice meteor strike in true 3D height!
   */
  fireFallingIce(targetX, targetY, onImpact) {
    const cfg = this.getConfig('dragon_falling_ice');
    if (this.billboardRenderer && this.groundPlane && this.rearCamera) {
      const shard = this.scene.add.image(0, 0, cfg.texture).setOrigin(0.5);
      const shadow = this.scene.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);
      const halo = this.scene.add
        .image(0, 0, 'fx_glow_halo')
        .setTint(0x52b8ff)
        .setBlendMode(Phaser.BlendModes.ADD);
      const meteor = {
        x: targetX,
        y: targetY,
        z: 360,
        elapsed: 0,
        durationMs: 680,
        shard,
        halo,
        onImpact,
        cfg,
        entry: null,
      };
      meteor.entry = this.billboardRenderer.register({
        sprite: shard,
        shadow,
        halo,
        getPos: () => ({ x: meteor.x, y: meteor.y, z: meteor.z, sortY: meteor.y }),
        baseScale: 1.4,
        shadowScaleX: 0.9,
        shadowScaleY: 0.55,
        shadowAlpha: 0.5,
        haloScale: 1.2,
        haloAlpha: 0.55,
        applyFogTint: false,
      });
      this.fallingMeteors.push(meteor);
      return;
    }

    const shadow = this.scene.add.circle(targetX, targetY, 10, 0x36aaff, 0.25).setDepth(6);
    shadow.setStrokeStyle(2, 0xa8f9ff, 0.85);
    this.scene.tweens.add({ targets: shadow, radius: 38, alpha: 0.55, duration: 680, ease: 'Sine.easeIn' });
    const shard = this.scene.add.image(targetX, targetY - 340, cfg.texture).setScale(1.35).setDepth(42);
    this.scene.tweens.add({
      targets: shard,
      y: targetY,
      duration: 680,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.spawnImpact(targetX, targetY, cfg.tintImpact, 16);
        this.playSfx('heavy');
        this.scene.cameras.main.shake(140, 0.006);
        shadow.destroy();
        shard.destroy();
        if (onImpact) onImpact(targetX, targetY, cfg.damage, cfg.companionDamage, 42);
      },
    });
  }

  update(deltaMs) {
    // Advance falling 3D ice meteors
    for (let i = this.fallingMeteors.length - 1; i >= 0; i -= 1) {
      const m = this.fallingMeteors[i];
      m.elapsed += deltaMs;
      const t = Math.min(1, m.elapsed / m.durationMs);
      m.z = 360 * (1 - t * t);
      if (this.groundPlane && this.rearCamera) {
        this.groundPlane.drawGroundRing(
          this.rearCamera,
          m.x,
          m.y,
          Phaser.Math.Linear(14, 44, t),
          3,
          0x76e8ff,
          0.35 + t * 0.6,
          0.1 + t * 0.22
        );
      }
      if (t >= 1) {
        this.spawnImpact(m.x, m.y, m.cfg.tintImpact, 14);
        this.playSfx('heavy');
        if (this.rearCamera) {
          this.rearCamera.addShake(0.007, 0.16);
        }
        if (this.billboardRenderer && m.entry) {
          this.billboardRenderer.unregister(m.entry);
        }
        m.shard.destroy();
        if (m.onImpact) m.onImpact(m.x, m.y, m.cfg.damage, m.cfg.companionDamage, 42);
        this.fallingMeteors.splice(i, 1);
      }
    }

    const bounds = this.scene.physics.world.bounds;
    const stepGroup = (group) => {
      group.children.iterate((proj) => {
        if (!proj || !proj.active) return;

        proj.remainingMs -= deltaMs;
        if (proj.spin) {
          proj.angle += proj.spin * deltaMs;
        }

        proj.trailTimer -= deltaMs;
        if (proj.trailTimer <= 0) {
          proj.trailTimer = proj.weaponType === 'santa_charged_snowball' ? 40 : 85;
          if (this.particleManager) {
            const color = proj.ownerTeam === 'enemy' ? 0x76e8ff : 0xdcf5ff;
            this.particleManager.spawnSnowPuff(proj.x, proj.y, proj.z ?? 24, color);
          }
        }

        if (
          proj.remainingMs <= 0 ||
          proj.x < bounds.x - 40 ||
          proj.x > bounds.right + 40 ||
          proj.y < bounds.y - 40 ||
          proj.y > bounds.bottom + 40
        ) {
          this.recycle(proj, false);
        }
      });
    };

    stepGroup(this.allyProjectiles);
    stepGroup(this.enemyProjectiles);
  }

  recycle(proj, withImpact = true) {
    if (!proj || !proj.active) return;
    if (withImpact) {
      this.spawnImpact(proj.x, proj.y, proj.tintImpact, proj.splashRadius > 0 ? 16 : 8);
      if (proj.splashRadius > 0 && this.particleManager) {
        this.particleManager.spawnGroundWave(proj.x, proj.y, proj.splashRadius, 0xf5c451, 320);
      }
    }

    // Return sprite to pool cleanly (no GC churn!)
    proj.body.stop();
    proj.body.enable = false;
    proj.setActive(false).setVisible(false);
    proj.hitIds = null;
  }

  spawnImpact(x, y, tintColors, count = 8) {
    if (this.particleManager) {
      this.particleManager.spawnLightBurst(x, y, tintColors, count, 28);
    }
  }

  playSfx(kind) {
    if (!audioManager.settings.sfxEnabled) return;
    const nowMs = performance.now();
    if (this.sfxCooldowns[kind] && nowMs - this.sfxCooldowns[kind] < 65) return;
    this.sfxCooldowns[kind] = nowMs;

    const ctx = audioManager.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    const tone = (type, f1, f2, dur, vol) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f1, now);
      osc.frequency.exponentialRampToValueAtTime(f2, now + dur);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.02);
      osc.connect(gain);
      gain.connect(audioManager.sfxGain);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    };

    if (kind === 'snowball') tone('sine', 640, 1180, 0.08, 0.14);
    else if (kind === 'charged') tone('triangle', 320, 920, 0.28, 0.22);
    else if (kind === 'rapid') tone('sine', 880, 1320, 0.055, 0.09);
    else if (kind === 'storm') tone('triangle', 740, 1480, 0.2, 0.14);
    else if (kind === 'cannon') tone('sawtooth', 260, 110, 0.12, 0.14);
    else if (kind === 'heavy') tone('sawtooth', 140, 48, 0.26, 0.22);
    else if (kind === 'nail') tone('triangle', 1200, 420, 0.09, 0.12);
    else if (kind === 'water') tone('sine', 520, 260, 0.13, 0.12);
    else if (kind === 'ice_shard') tone('triangle', 980, 340, 0.14, 0.12);
    else if (kind === 'breath') tone('sawtooth', 380, 190, 0.16, 0.11);
  }

  destroy() {
    this.fallingMeteors.forEach((m) => {
      if (this.billboardRenderer && m.entry) this.billboardRenderer.unregister(m.entry);
      if (m.shard?.active) m.shard.destroy();
    });
    this.fallingMeteors = [];
    this.allyProjectiles.destroy(true);
    this.enemyProjectiles.destroy(true);
  }
}
