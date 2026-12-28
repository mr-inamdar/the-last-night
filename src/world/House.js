import Phaser from 'phaser';
import { ensureHouse25DTexture } from '../render/TextureAtlas.js';

/**
 * Reusable interactive 2.5D Christmas building class.
 * Keeps exact bottom-aligned Arcade Physics collider footprints and interaction contracts,
 * while rendering rich extruded 2.5D facades/roofs through BillboardRenderer and emitting
 * dynamic window warmth into Lighting25D.
 */
export class House {
  constructor(scene, staticGroup, config, billboardRenderer = null) {
    this.scene = scene;
    this.billboardRenderer = billboardRenderer;
    this.id = config.id;
    this.name = config.name;
    this.type = config.type ?? 'cottage'; // 'cottage' | 'workshop' | 'castle'
    this.x = config.x;
    this.y = config.y;
    this.width = config.width ?? (this.type === 'workshop' ? 236 : this.type === 'castle' ? 360 : 164);
    this.height = config.height ?? (this.type === 'workshop' ? 148 : this.type === 'castle' ? 210 : 114);
    this.roofColor = config.roofColor ?? (this.type === 'castle' ? 0x1d3f66 : 0x7d2030);
    this.dialogue =
      config.dialogue ??
      'Quiet footsteps echo inside... "Bring back the Christmas Star, Santa!"';
    this.heals = Boolean(config.heals);
    this.isWarm = false;
    this.warmLevel = 0;
    this.giftDelivered = false;
    this.interactRadius = config.interactRadius ?? Math.max(this.width * 0.56, 108);

    this.sprite = null;
    this.glowSprite = null;
    this.labelText = null;
    this.windowSprites = [];
    this.doorPos = { x: this.x, y: this.y + this.height / 2 + 24 };

    this.render();
    this.createCollider(staticGroup);
  }

  render() {
    const baseY = this.y + this.height / 2;

    if (this.type === 'castle') {
      this.doorPos = { x: this.x, y: baseY + 28 };
      this.sprite = this.scene.add.image(0, 0, 'prop_castle_25d').setOrigin(0.5, 0.95);
      const shadow = this.scene.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);
      const gateHalo = this.scene.add
        .image(0, 0, 'fx_glow_halo')
        .setTint(0x52d6ff)
        .setBlendMode(Phaser.BlendModes.ADD);

      this.glowSprite = gateHalo;

      if (this.billboardRenderer) {
        this.billboardRenderer.register({
          sprite: this.sprite,
          shadow,
          halo: gateHalo,
          x: this.x,
          y: baseY - 12,
          z: 0,
          sortY: baseY - 14,
          baseScale: 1.15,
          shadowScaleX: 5.2,
          shadowScaleY: 2.1,
          shadowAlpha: 0.52,
          haloScale: 2.6,
          haloAlpha: 0.34,
          haloOffsetY: -64,
          fogFactor: 0.55,
          screenMargin: 420,
        });
      }

      this.labelText = this.scene.add
        .text(0, 0, 'NORTH POLE CASTLE', {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#ccebff',
          backgroundColor: 'rgba(5, 16, 34, 0.86)',
          padding: { x: 8, y: 3 },
          letterSpacing: 2,
        })
        .setOrigin(0.5);

      if (this.billboardRenderer) {
        this.billboardRenderer.register({
          sprite: this.labelText,
          x: this.x,
          y: baseY - 12,
          z: 300,
          sortY: baseY - 13,
          baseScale: 1,
          applyFogTint: false,
          depthBias: 0.25,
          screenMargin: 320,
        });
      }
      return;
    }

    const isWorkshop = this.type === 'workshop';
    const texKey = `house_25d_${this.id}`;
    ensureHouse25DTexture(this.scene, texKey, this.width, this.height, this.roofColor, isWorkshop);

    this.sprite = this.scene.add.image(0, 0, texKey).setOrigin(0.5, 0.94);
    const shadow = this.scene.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);
    const halo = this.scene.add
      .image(0, 0, 'fx_glow_halo')
      .setTint(0x6ba7d8)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.glowSprite = halo;

    if (this.billboardRenderer) {
      this.billboardRenderer.register({
        sprite: this.sprite,
        shadow,
        halo,
        x: this.x,
        y: baseY - 8,
        z: 0,
        sortY: baseY - 8,
        baseScale: 1.05,
        shadowScaleX: isWorkshop ? 3.5 : 2.5,
        shadowScaleY: isWorkshop ? 1.5 : 1.2,
        shadowAlpha: 0.52,
        haloScale: isWorkshop ? 3.2 : 2.2,
        haloAlpha: 0.14,
        haloOffsetY: -62,
        fogFactor: 0.52,
        screenMargin: 340,
      });
    }

    // Warm window glow overlay sprites (dim cold blue initially, blaze warm gold as restored)
    const winRelXs = isWorkshop
      ? [-this.width / 2 + 40, -this.width / 2 + 82, this.width / 2 - 82, this.width / 2 - 40]
      : [-this.width / 2 + 38, this.width / 2 - 38];

    winRelXs.forEach((rx) => {
      const win = this.scene.add
        .rectangle(0, 0, 26, 26, 0xffd782, 0.08)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.windowSprites.push(win);
      if (this.billboardRenderer) {
        this.billboardRenderer.register({
          sprite: win,
          x: this.x + rx * 1.05,
          y: baseY - 6,
          z: 66,
          sortY: baseY - 7.8,
          baseScale: 1.05,
          applyFogTint: false,
          depthBias: 0.08,
          baseAlpha: 0.25,
        });
      }
    });

    this.labelText = this.scene.add
      .text(0, 0, this.name, {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: isWorkshop ? '12px' : '11px',
        fontStyle: 'bold',
        color: '#e6f3ff',
        backgroundColor: 'rgba(6, 18, 34, 0.84)',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5);

    if (this.billboardRenderer) {
      this.billboardRenderer.register({
        sprite: this.labelText,
        x: this.x,
        y: baseY - 8,
        z: isWorkshop ? 215 : 182,
        sortY: baseY - 7,
        baseScale: 0.96,
        applyFogTint: false,
        depthBias: 0.22,
      });
    }

    this.doorPos = { x: this.x, y: baseY + 24 };
  }

  createCollider(staticGroup) {
    // Bottom-aligned footprint preserves smooth movement past roofs and doorways.
    const bodyW = this.width - 14;
    const bodyH = Math.max(54, this.height - 46);
    const bodyY = this.y + (this.height - bodyH) / 2 - 4;
    const rect = this.scene.add.rectangle(this.x, bodyY, bodyW, bodyH, 0xffffff, 0);
    this.scene.physics.add.existing(rect, true);
    staticGroup.add(rect);
    this.collider = rect;
  }

  setWarmth(warmLevel) {
    const clamped = Phaser.Math.Clamp(warmLevel, 0, 1);
    this.warmLevel = clamped;
    this.isWarm = clamped > 0.5;

    if (this.glowSprite) {
      this.glowSprite.setTint(clamped > 0.25 ? 0xffcb6b : this.type === 'castle' ? 0x52d6ff : 0x6ba7d8);
      if (this.billboardRenderer) {
        const entry = this.billboardRenderer.entries.find((e) => e.sprite === this.glowSprite);
        if (entry) {
          entry.haloAlpha = Phaser.Math.Linear(this.type === 'castle' ? 0.34 : 0.14, 0.55, clamped);
        }
      }
    }

    this.windowSprites.forEach((win) => {
      win.setFillStyle(clamped > 0.2 ? 0xffd778 : 0x7cb8e8);
      if (this.billboardRenderer) {
        const entry = this.billboardRenderer.entries.find((e) => e.sprite === win);
        if (entry) {
          entry.baseAlpha = Phaser.Math.Linear(0.18, 0.9, clamped);
        }
      }
    });
  }

  collectLights(out) {
    const baseY = this.y + this.height / 2;
    if (this.type === 'castle') {
      out.push({
        x: this.x,
        y: baseY - 10,
        z: 58,
        radius: 260,
        color: this.warmLevel > 0.5 ? 0xffe49e : 0x6ad6ff,
        intensity: 0.65,
      });
      return;
    }

    out.push({
      x: this.x,
      y: baseY + 12,
      z: 54,
      radius: this.type === 'workshop' ? 235 : 175,
      color: this.warmLevel > 0.22 ? 0xffd27d : 0x7cb8f0,
      intensity: Phaser.Math.Linear(0.32, 0.92, this.warmLevel),
    });
  }

  getPromptText() {
    if (this.type === 'workshop') return `[E] Enter ${this.name} (+1♥)`;
    if (this.type === 'castle') return `[E] Inspect Castle Gate`;
    return `[E] Knock on ${this.name}`;
  }

  interact(santa, particleManager) {
    this.setWarmth(1);
    if (particleManager) {
      particleManager.spawnLightBurst(this.doorPos.x, this.doorPos.y - 34, 0xffe49e, 10, 48);
    }
    if (this.heals && santa) {
      const healed = santa.heal(1);
      return healed
        ? `${this.name}: Warm cocoa restores +1 heart!`
        : `${this.name}: ${this.dialogue}`;
    }
    return `${this.name}: ${this.dialogue}`;
  }
}
