import Phaser from 'phaser';
import {
  ASSET_MANIFEST,
  COLORS,
  GAME_HEIGHT,
  GAME_WIDTH,
  SCENE_KEYS,
} from '../config.js';
import { buildAll25DTextures } from '../render/TextureAtlas.js';

export class LoadingScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.LOADING });
  }

  preload() {
    this.createLoadingBackdrop();
    this.createProgressBar();

    // Load any optional real assets configured in ASSET_MANIFEST.
    Object.entries(ASSET_MANIFEST.backgrounds).forEach(([key, path]) => {
      this.load.image(key, path);
    });
    Object.entries(ASSET_MANIFEST.characters).forEach(([key, path]) => {
      this.load.image(key, path);
    });
    Object.entries(ASSET_MANIFEST.audio).forEach(([key, path]) => {
      this.load.audio(key, path);
    });

    this.load.on('progress', (value) => {
      this.updateBar(value);
    });
  }

  create() {
    this.generatePlaceholderTextures();

    // Give the preloader a crisp, brief reveal even when all textures are procedural.
    const progressProxy = { value: this.currentProgress || 0 };
    this.tweens.add({
      targets: progressProxy,
      value: 1,
      duration: 950,
      ease: 'Cubic.easeOut',
      onUpdate: () => this.updateBar(progressProxy.value),
      onComplete: () => {
        this.statusText.setText('Ready');
        this.cameras.main.fadeOut(420, 4, 13, 29);
        this.cameras.main.once(
          Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
          () => {
            this.scene.start(SCENE_KEYS.MENU);
          }
        );
      },
    });
  }

  createLoadingBackdrop() {
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x040d1d, 0x040d1d, 0x0e2a4d, 0x0e2a4d, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Subtle radial halo behind the loading crest.
    const halo = this.add.graphics();
    for (let r = 220; r >= 40; r -= 30) {
      halo.fillStyle(0x4b93e6, 0.025);
      halo.fillCircle(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 60, r);
    }

    // Eight-point Christmas star crest.
    this.crest = this.add.graphics();
    this.crest.setPosition(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 70);
    this.drawChristmasStar(this.crest, 0, 0, 42, 13, 0xfff3c4);
    this.tweens.add({
      targets: this.crest,
      scale: { from: 0.9, to: 1.1 },
      alpha: { from: 0.78, to: 1 },
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 2, 'THE LAST LIGHT', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '34px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
        letterSpacing: 6,
        stroke: '#061529',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    this.statusText = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 124, 'Preparing the North Pole...', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '15px',
        color: COLORS.iceLight,
      })
      .setOrigin(0.5);
  }

  createProgressBar() {
    this.barWidth = 420;
    this.barHeight = 14;
    this.barX = (GAME_WIDTH - this.barWidth) / 2;
    this.barY = GAME_HEIGHT / 2 + 64;
    this.currentProgress = 0;

    const frame = this.add.graphics();
    frame.fillStyle(0x061428, 0.9);
    frame.fillRoundedRect(
      this.barX - 4,
      this.barY - 4,
      this.barWidth + 8,
      this.barHeight + 8,
      9
    );
    frame.lineStyle(2, 0x6cb5f5, 0.65);
    frame.strokeRoundedRect(
      this.barX - 4,
      this.barY - 4,
      this.barWidth + 8,
      this.barHeight + 8,
      9
    );

    this.progressFill = this.add.graphics();
    this.percentText = this.add
      .text(GAME_WIDTH / 2, this.barY + 34, '0%', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '14px',
        color: COLORS.gold,
      })
      .setOrigin(0.5);
  }

  updateBar(value) {
    const clamped = Phaser.Math.Clamp(value, 0, 1);
    this.currentProgress = clamped;

    this.progressFill.clear();
    const fillW = Math.max(8, this.barWidth * clamped);
    this.progressFill.fillGradientStyle(0x63b3ed, 0xf5c451, 0x4299e1, 0xffe49e, 1);
    this.progressFill.fillRoundedRect(this.barX, this.barY, fillW, this.barHeight, 7);

    if (this.percentText) {
      this.percentText.setText(`${Math.round(clamped * 100)}%`);
    }
  }

  drawChristmasStar(graphics, cx, cy, outerR, innerR, color) {
    graphics.fillStyle(color, 1);
    graphics.beginPath();
    const spikes = 8;
    for (let i = 0; i < spikes * 2; i += 1) {
      const r = i % 2 === 0 ? (i % 4 === 0 ? outerR : outerR * 0.64) : innerR;
      const angle = (Math.PI / spikes) * i - Math.PI / 2;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      if (i === 0) graphics.moveTo(x, y);
      else graphics.lineTo(x, y);
    }
    graphics.closePath();
    graphics.fillPath();
  }

  generatePlaceholderTextures() {
    // Soft circular snowflake texture.
    if (!this.textures.exists('snowflake_soft')) {
      const size = 24;
      const canvas = this.textures.createCanvas('snowflake_soft', size, size);
      const ctx = canvas.context;
      const grad = ctx.createRadialGradient(
        size / 2,
        size / 2,
        0,
        size / 2,
        size / 2,
        size / 2
      );
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.45, 'rgba(220, 240, 255, 0.85)');
      grad.addColorStop(1, 'rgba(180, 220, 255, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      canvas.refresh();
    }

    // Crisp 6-point sparkling snow crystal texture.
    if (!this.textures.exists('snowflake_star')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.lineStyle(2, 0xffffff, 0.95);
      for (let i = 0; i < 6; i += 1) {
        const angle = (Math.PI / 3) * i;
        g.lineBetween(12, 12, 12 + Math.cos(angle) * 9, 12 + Math.sin(angle) * 9);
      }
      g.fillStyle(0xffffff, 1);
      g.fillCircle(12, 12, 2.5);
      g.generateTexture('snowflake_star', 24, 24);
      g.destroy();
    }

    // Tiny golden sparkle for title & button hover effects.
    if (!this.textures.exists('sparkle_gold')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      this.drawChristmasStar(g, 12, 12, 11, 3, 0xfff3c4);
      g.generateTexture('sparkle_gold', 24, 24);
      g.destroy();
    }

    // Pre-bake shared 2.5D character sheets, props, shadows, glow halos & light stamps.
    buildAll25DTextures(this);
  }
}
