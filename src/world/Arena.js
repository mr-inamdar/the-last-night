import Phaser from 'phaser';

/**
 * Defines one of the three major boss arenas in 2.5D:
 * - Frozen Village (West)
 * - Frozen Forest (East)
 * - North Pole Castle (North)
 * Floor runic circles are baked into `world_ground_map` and pulsed dynamically on
 * GroundPlane25D, while braziers, pedestal, floating Star crystal, and title plaque
 * render as depth-sorted 2.5D billboards.
 */
export class Arena {
  constructor(scene, config, particleManager, billboardRenderer = null) {
    this.scene = scene;
    this.id = config.id;
    this.name = config.name;
    this.bossName = config.bossName;
    this.x = config.x;
    this.y = config.y;
    this.radius = config.radius ?? 255;
    this.accent = config.accent ?? 0x36ffaa;
    this.corrupted = true;
    this.particleManager = particleManager;
    this.billboardRenderer = billboardRenderer;

    this.shrinePos = { x: this.x, y: this.y - 44 };
    this.shrineCrystal = null;
    this.shrineHalo = null;
    this.crystalEntry = null;
    this.brazierFlames = [];
    this.braziers = [];
    this.moteTimer = 0;

    this.render();
  }

  render() {
    // 4 Corner frosted braziers positioned around the arena perimeter
    for (let i = 0; i < 4; i += 1) {
      const angle = Math.PI / 4 + (Math.PI / 2) * i;
      const bx = this.x + Math.cos(angle) * (this.radius + 24);
      const by = this.y + Math.sin(angle) * (this.radius + 24);
      this.braziers.push({ x: bx, y: by });

      const brazier = this.scene.add.image(0, 0, 'prop_brazier_25d').setOrigin(0.5, 0.92);
      const shadow = this.scene.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);
      const flameHalo = this.scene.add
        .image(0, 0, 'fx_glow_halo')
        .setTint(this.accent)
        .setBlendMode(Phaser.BlendModes.ADD);
      const flame = this.scene.add
        .image(0, 0, 'sparkle_gold')
        .setTint(this.accent)
        .setBlendMode(Phaser.BlendModes.ADD);

      this.brazierFlames.push({ flame, flameHalo, phase: i * 1.4 });

      if (this.billboardRenderer) {
        this.billboardRenderer.register({
          sprite: brazier,
          shadow,
          halo: flameHalo,
          x: bx,
          y: by,
          z: 0,
          sortY: by,
          baseScale: 1.0,
          shadowScaleX: 0.72,
          shadowScaleY: 0.55,
          haloScale: 1.15,
          haloAlpha: 0.45,
          haloOffsetY: -44,
          fogFactor: 0.58,
        });
        this.billboardRenderer.register({
          sprite: flame,
          x: bx,
          y: by,
          z: 44,
          sortY: by + 0.5,
          baseScale: 0.95,
          applyFogTint: false,
          depthBias: 0.1,
        });
      }
    }

    // Corrupted Christmas Star pedestal slightly north of arena center
    const pedestal = this.scene.add.image(0, 0, 'prop_shrine_25d').setOrigin(0.5, 0.88);
    const pedShadow = this.scene.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);

    this.shrineHalo = this.scene.add
      .image(0, 0, 'fx_glow_halo')
      .setTint(this.accent)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.shrineCrystal = this.scene.add
      .image(0, 0, 'sparkle_gold')
      .setTint(this.accent)
      .setOrigin(0.5);

    if (this.billboardRenderer) {
      this.billboardRenderer.register({
        sprite: pedestal,
        shadow: pedShadow,
        x: this.shrinePos.x,
        y: this.shrinePos.y + 18,
        z: 0,
        sortY: this.shrinePos.y + 18,
        baseScale: 1.0,
        shadowScaleX: 1.25,
        shadowScaleY: 0.78,
        fogFactor: 0.55,
      });

      this.crystalEntry = this.billboardRenderer.register({
        sprite: this.shrineCrystal,
        halo: this.shrineHalo,
        getPos: () => ({
          x: this.shrinePos.x,
          y: this.shrinePos.y + 18,
          z: 88 + Math.sin(this.scene.time.now * 0.0028) * 10,
          sortY: this.shrinePos.y + 19,
        }),
        baseScale: 1.9,
        haloScale: 1.75,
        haloAlpha: 0.56,
        applyFogTint: false,
        depthBias: 0.15,
        onProject: () => {
          this.shrineCrystal.angle = (this.scene.time.now * 0.05) % 360;
        },
      });
    }

    // Subtle elevated plaque at southern entry
    const plaque = this.scene.add
      .text(0, 0, this.name.toUpperCase(), {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#cceeff',
        backgroundColor: 'rgba(5, 16, 32, 0.8)',
        padding: { x: 9, y: 4 },
        letterSpacing: 2,
      })
      .setOrigin(0.5);

    if (this.billboardRenderer) {
      this.billboardRenderer.register({
        sprite: plaque,
        x: this.x,
        y: this.y + this.radius - 18,
        z: 6,
        sortY: this.y + this.radius - 18,
        baseScale: 0.92,
        applyFogTint: false,
        fogFactor: 0.35,
      });
    }
  }

  update(timeMs, deltaMs) {
    const t = timeMs * 0.004;
    for (let i = 0; i < this.brazierFlames.length; i += 1) {
      const bf = this.brazierFlames[i];
      bf.flame.angle = (timeMs * 0.06 + i * 40) % 360;
      const pulse = 0.85 + Math.sin(t * 1.6 + bf.phase) * 0.22;
      bf.flame.setScale(bf.flame.scaleX * (pulse / (bf._lastPulse || 1)));
      bf._lastPulse = pulse;
    }

    // Periodic gentle rising corruption/restoration sparks above the pedestal
    if (this.particleManager && this.corrupted) {
      this.moteTimer -= deltaMs;
      if (this.moteTimer <= 0) {
        this.moteTimer = 420;
        this.particleManager.spawnCorruptionMote(
          this.shrinePos.x + Phaser.Math.Between(-24, 24),
          this.shrinePos.y + 18,
          64,
          this.accent
        );
      }
    }
  }

  drawGroundEffects(groundPlane, rearCamera, timeMs) {
    if (!groundPlane) return;
    const pulse = 0.5 + 0.5 * Math.sin(timeMs * 0.003);
    const ringCol = this.corrupted ? this.accent : 0xf5c451;
    groundPlane.drawGroundRing(
      rearCamera,
      this.x,
      this.y,
      this.radius,
      4,
      ringCol,
      0.34 + pulse * 0.22,
      0,
      36
    );
    groundPlane.drawGroundRing(
      rearCamera,
      this.x,
      this.y,
      72 + pulse * 10,
      2.5,
      ringCol,
      0.35 + pulse * 0.18,
      0.04,
      24
    );
  }

  collectLights(out) {
    const col = this.corrupted ? this.accent : 0xffd778;
    out.push({
      x: this.shrinePos.x,
      y: this.shrinePos.y + 18,
      z: 66,
      radius: this.corrupted ? 220 : 280,
      color: col,
      intensity: this.corrupted ? 0.62 : 0.9,
    });
    for (let i = 0; i < this.braziers.length; i += 1) {
      const b = this.braziers[i];
      out.push({
        x: b.x,
        y: b.y,
        z: 38,
        radius: 120,
        color: col,
        intensity: 0.44,
      });
    }
  }

  contains(px, py) {
    return Phaser.Math.Distance.Between(px, py, this.x, this.y) <= this.radius;
  }

  getPromptText() {
    return this.corrupted
      ? `[E] Inspect Corrupted Star (${this.bossName})`
      : `[E] Restored Star Shard`;
  }

  interact() {
    if (this.corrupted) {
      return `Corrupted Star Shard! Defeat ${this.bossName} here to purify it.`;
    }
    return `The star shard in ${this.name} shines brightly once more!`;
  }

  purify() {
    this.corrupted = false;
    if (this.shrineCrystal) this.shrineCrystal.setTint(0xfff3c4);
    if (this.shrineHalo) this.shrineHalo.setTint(0xf5c451);
    if (this.crystalEntry) {
      this.crystalEntry.baseTint = 0xfff3c4;
      this.crystalEntry.haloAlpha = 0.85;
      this.crystalEntry.haloScale = 2.4;
    }
    this.brazierFlames.forEach(({ flame, flameHalo }) => {
      flame.setTint(0xfff3c4);
      flameHalo.setTint(0xf5c451);
    });
  }
}
