import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config.js';
import { audioManager } from '../audio/AudioManager.js';
import { Menu } from '../ui/Menu.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.MENU });
    this.menu = null;
    this.windowGlows = [];
  }

  create() {
    this.cameras.main.fadeIn(550, 4, 13, 29);

    this.drawNightSky();
    this.createAurora();
    this.createStarsAndMoon();
    this.createMountainAndVillageBackdrop();
    this.createSnowParticles();
    this.createAnimatedTitle();
    this.createFooter();

    // Unlock audio smoothly on first user interaction to respect browser autoplay rules.
    this.unlockHandler = () => {
      audioManager.unlock(this);
    };
    this.input.once('pointerdown', this.unlockHandler);
    this.input.keyboard.once('keydown', this.unlockHandler);

    // Attempt to play immediately if already unlocked.
    audioManager.startMenuMusic(this);

    // Modular Menu UI (Play -> IntroScene cinematic, plus How to Play, Settings, Exit).
    this.menu = new Menu(this, {
      onPlay: () => this.startIntroCinematic(),
    });
    this.menu.create();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanup();
    });
  }

  startIntroCinematic() {
    if (this.menu) {
      this.menu.isLocked = true;
    }
    this.cameras.main.fadeOut(480, 2, 6, 14);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(SCENE_KEYS.INTRO);
    });
  }

  drawNightSky() {
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x030a18, 0x030a18, 0x10305a, 0x0c2749, 1);
    sky.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Soft horizon glow behind the distant village peaks.
    const horizon = this.add.graphics();
    for (let i = 0; i < 6; i += 1) {
      horizon.fillStyle(0x2864a8, 0.055);
      horizon.fillEllipse(GAME_WIDTH / 2, 560, 1280 - i * 120, 260 - i * 28);
    }
  }

  createAurora() {
    const ribbonConfigs = [
      { y: 120, color: 0x38d6b8, alpha: 0.075, width: 920, height: 110, drift: 48, duration: 7500 },
      { y: 165, color: 0x5ab2ff, alpha: 0.08, width: 1080, height: 130, drift: -58, duration: 9200 },
      { y: 96, color: 0x8be9fd, alpha: 0.05, width: 760, height: 85, drift: 34, duration: 6400 },
    ];

    ribbonConfigs.forEach((cfg) => {
      const band = this.add.graphics();
      band.fillStyle(cfg.color, cfg.alpha);
      band.fillEllipse(0, 0, cfg.width, cfg.height);
      band.fillStyle(cfg.color, cfg.alpha * 0.5);
      band.fillEllipse(0, 16, cfg.width * 0.78, cfg.height * 0.65);
      band.setPosition(GAME_WIDTH / 2, cfg.y);
      band.setAngle(-4);

      this.tweens.add({
        targets: band,
        x: GAME_WIDTH / 2 + cfg.drift,
        y: cfg.y + 14,
        alpha: { from: 0.6, to: 1 },
        scaleX: { from: 0.94, to: 1.07 },
        duration: cfg.duration,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });
  }

  createStarsAndMoon() {
    // Twinkling starfield across the upper sky.
    for (let i = 0; i < 95; i += 1) {
      const x = Phaser.Math.Between(18, GAME_WIDTH - 18);
      const y = Phaser.Math.Between(14, 420);
      const radius = Phaser.Math.FloatBetween(0.9, 2.3);
      const star = this.add.circle(x, y, radius, i % 6 === 0 ? 0xfff3c4 : 0xdcf0ff, 0.85);

      this.tweens.add({
        targets: star,
        alpha: Phaser.Math.FloatBetween(0.18, 0.98),
        scale: Phaser.Math.FloatBetween(0.75, 1.35),
        duration: Phaser.Math.Between(1300, 3600),
        delay: Phaser.Math.Between(0, 1800),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Soft glowing crescent moon on the left sky.
    const moonX = 162;
    const moonY = 128;
    const halo = this.add.graphics();
    for (let r = 92; r >= 38; r -= 14) {
      halo.fillStyle(0xb6ddff, 0.035);
      halo.fillCircle(moonX, moonY, r);
    }

    const moon = this.add.graphics();
    moon.fillStyle(0xf2f7ff, 0.95);
    moon.fillCircle(moonX, moonY, 34);
    moon.fillStyle(0x06152c, 1);
    moon.fillCircle(moonX + 12, moonY - 7, 29);
  }

  createMountainAndVillageBackdrop() {
    // Distant jagged icy mountains.
    const farPeaks = this.add.graphics();
    farPeaks.fillStyle(0x0a2140, 0.92);
    farPeaks.beginPath();
    farPeaks.moveTo(0, 720);
    farPeaks.lineTo(0, 500);
    farPeaks.lineTo(130, 388);
    farPeaks.lineTo(270, 472);
    farPeaks.lineTo(410, 355);
    farPeaks.lineTo(540, 455);
    farPeaks.lineTo(640, 398);
    farPeaks.lineTo(790, 465);
    farPeaks.lineTo(955, 348);
    farPeaks.lineTo(1110, 442);
    farPeaks.lineTo(1280, 390);
    farPeaks.lineTo(1280, 720);
    farPeaks.closePath();
    farPeaks.fillPath();

    // Moonlit snow ridges along the tall peaks.
    farPeaks.fillStyle(0x6da8e0, 0.22);
    const ridges = [
      [130, 388, 92, 434, 154, 428],
      [410, 355, 360, 412, 436, 408],
      [955, 348, 902, 404, 984, 404],
    ];
    ridges.forEach(([x1, y1, x2, y2, x3, y3]) => {
      farPeaks.beginPath();
      farPeaks.moveTo(x1, y1);
      farPeaks.lineTo(x2, y2);
      farPeaks.lineTo(x3, y3);
      farPeaks.closePath();
      farPeaks.fillPath();
    });

    // Mid-ground rolling snowy hills.
    const hillBack = this.add.graphics();
    hillBack.fillStyle(0x0c2442, 1);
    hillBack.fillEllipse(260, 668, 760, 250);
    hillBack.fillEllipse(1020, 672, 820, 260);

    // Subtle frosty snow crest lines.
    hillBack.lineStyle(3, 0x8bc5f5, 0.26);
    hillBack.beginPath();
    hillBack.arc(260, 668, 378, Math.PI * 1.12, Math.PI * 1.88);
    hillBack.strokePath();

    // Foreground snowy ground.
    const ground = this.add.graphics();
    ground.fillGradientStyle(0x102c4d, 0x102c4d, 0x071526, 0x071526, 1);
    ground.fillEllipse(GAME_WIDTH / 2, 745, 1620, 260);

    // Pine tree silhouettes framing the left and right edges so the center menu stays uncluttered.
    const trees = [
      [52, 646, 44, 118],
      [112, 664, 52, 138],
      [182, 650, 38, 102],
      [252, 676, 30, 82],
      [1018, 674, 34, 92],
      [1086, 652, 42, 116],
      [1160, 664, 54, 146],
      [1232, 646, 46, 122],
    ];
    trees.forEach(([x, baseY, w, h]) => this.drawPineTree(x, baseY, w, h));

    // Cozy village cottages with warm glowing windows on both flanks.
    this.drawCottage(222, 636, 68, 44);
    this.drawCottage(316, 654, 52, 34);
    this.drawCottage(958, 644, 62, 40);
    this.drawCottage(1046, 636, 70, 44);
  }

  drawPineTree(x, baseY, width, height) {
    const g = this.add.graphics();
    g.fillStyle(0x041022, 1);
    const tiers = 3;
    for (let i = 0; i < tiers; i += 1) {
      const topY = baseY - height + i * (height * 0.24);
      const bottomY = baseY - (tiers - 1 - i) * (height * 0.22);
      const halfW = (width * (0.58 + i * 0.22)) / 2;
      g.beginPath();
      g.moveTo(x, topY);
      g.lineTo(x - halfW, bottomY);
      g.lineTo(x + halfW, bottomY);
      g.closePath();
      g.fillPath();

      // Delicate moonlit snow cap along upper tree edges.
      g.lineStyle(2, 0x9bd0ff, 0.25);
      g.lineBetween(x, topY + 1, x - halfW * 0.72, topY + (bottomY - topY) * 0.65);
    }
  }

  drawCottage(x, baseY, width, height) {
    const g = this.add.graphics();
    const xLeft = x - width / 2;
    const topY = baseY - height;

    // House body.
    g.fillStyle(0x081a32, 1);
    g.fillRect(xLeft, topY, width, height);

    // Snow-dusted roof.
    g.fillStyle(0x041021, 1);
    g.beginPath();
    g.moveTo(xLeft - 10, topY + 2);
    g.lineTo(x, topY - 24);
    g.lineTo(xLeft + width + 10, topY + 2);
    g.closePath();
    g.fillPath();

    g.lineStyle(3, 0xbfe2ff, 0.55);
    g.lineBetween(xLeft - 8, topY + 1, x, topY - 23);
    g.lineBetween(x, topY - 23, xLeft + width + 8, topY + 1);

    // Warm golden cabin window glow.
    const winW = 10;
    const winH = 12;
    const wx = x - winW / 2;
    const wy = topY + 12;

    const glow = this.add.circle(x, wy + winH / 2, 18, 0xffc766, 0.22);
    const windowRect = this.add.rectangle(x, wy + winH / 2, winW, winH, 0xffd782, 0.95);
    windowRect.setStrokeStyle(1, 0x2a1808, 0.6);

    this.tweens.add({
      targets: glow,
      alpha: { from: 0.14, to: 0.3 },
      scale: { from: 0.92, to: 1.12 },
      duration: Phaser.Math.Between(1400, 2400),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.windowGlows.push(glow, windowRect);
  }

  createSnowParticles() {
    // Distant gentle snowfall layer.
    this.add
      .particles(0, -16, 'snowflake_soft', {
        x: { min: -40, max: GAME_WIDTH + 40 },
        y: -16,
        lifespan: { min: 9000, max: 14000 },
        speedY: { min: 32, max: 66 },
        speedX: { min: -24, max: 28 },
        scale: { min: 0.14, max: 0.34 },
        alpha: { start: 0.55, end: 0.08 },
        frequency: 110,
        quantity: 2,
      })
      .setDepth(5);

    // Closer crisp snowfall with soft rotation and subtle sparkle.
    this.add
      .particles(0, -24, 'snowflake_star', {
        x: { min: -60, max: GAME_WIDTH + 60 },
        y: -24,
        lifespan: { min: 6500, max: 10500 },
        speedY: { min: 58, max: 108 },
        speedX: { min: -42, max: 42 },
        scale: { min: 0.28, max: 0.62 },
        alpha: { start: 0.85, end: 0.15 },
        rotate: { min: 0, max: 360 },
        frequency: 260,
        quantity: 1,
      })
      .setDepth(40);
  }

  createAnimatedTitle() {
    const titleGroup = this.add.container(GAME_WIDTH / 2, 185);
    titleGroup.setDepth(15);

    // Radiant Christmas Star halo behind the title.
    const starGlow = this.add.graphics();
    for (let r = 130; r >= 26; r -= 26) {
      starGlow.fillStyle(0xf5c451, 0.032);
      starGlow.fillCircle(0, -96, r);
    }

    const starEmblem = this.add
      .image(0, -96, 'sparkle_gold')
      .setScale(2.85)
      .setAlpha(0.95);
    this.tweens.add({
      targets: starEmblem,
      angle: 360,
      duration: 18000,
      repeat: -1,
    });
    this.tweens.add({
      targets: starEmblem,
      scale: { from: 2.55, to: 3.15 },
      alpha: { from: 0.78, to: 1 },
      duration: 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Main title glow shadow layer for breathing luminescence.
    const titleGlow = this.add
      .text(0, -14, 'THE LAST LIGHT', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '72px',
        fontStyle: 'bold',
        color: '#f5c451',
        letterSpacing: 7,
      })
      .setOrigin(0.5)
      .setAlpha(0.28)
      .setScale(1.02);

    this.tweens.add({
      targets: titleGlow,
      alpha: { from: 0.16, to: 0.44 },
      scale: { from: 1.01, to: 1.045 },
      duration: 2100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Crisp foreground title.
    const mainTitle = this.add
      .text(0, -14, 'THE LAST LIGHT', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '72px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
        letterSpacing: 7,
        stroke: '#071b36',
        strokeThickness: 7,
        shadow: {
          offsetX: 0,
          offsetY: 8,
          color: '#020812',
          blur: 18,
          fill: true,
        },
      })
      .setOrigin(0.5);

    // Ornamental divider line beneath title.
    const rule = this.add.graphics();
    rule.lineStyle(2, 0x9ed3ff, 0.72);
    rule.lineBetween(-250, 38, -22, 38);
    rule.lineBetween(22, 38, 250, 38);
    const centerDiamond = this.add.image(0, 38, 'sparkle_gold').setScale(0.75);

    // Subtitle.
    const subtitle = this.add
      .text(0, 68, 'RISE OF THE FROZEN MONSTERS', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color: COLORS.iceLight,
        letterSpacing: 6,
        stroke: '#05152b',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    titleGroup.add([starGlow, starEmblem, titleGlow, mainTitle, rule, centerDiamond, subtitle]);

    // Gentle floating motion on the title block.
    this.tweens.add({
      targets: titleGroup,
      y: 194,
      duration: 2900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Smooth opening entrance.
    titleGroup.setAlpha(0);
    this.tweens.add({
      targets: titleGroup,
      alpha: 1,
      duration: 750,
      ease: 'Cubic.easeOut',
    });
  }

  createFooter() {
    this.add
      .text(28, GAME_HEIGHT - 24, 'v1.0 · Final Release', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '13px',
        color: '#8db9e8',
      })
      .setOrigin(0, 0.5)
      .setAlpha(0.72)
      .setDepth(25);

    this.add
      .text(GAME_WIDTH - 28, GAME_HEIGHT - 24, 'Use Mouse or ↑ ↓ + Enter', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '13px',
        color: '#8db9e8',
      })
      .setOrigin(1, 0.5)
      .setAlpha(0.72)
      .setDepth(25);
  }

  cleanup() {
    if (this.unlockHandler) {
      this.input.off('pointerdown', this.unlockHandler);
      this.input.keyboard.off('keydown', this.unlockHandler);
      this.unlockHandler = null;
    }
    if (this.menu) {
      this.menu.destroy();
      this.menu = null;
    }
    this.windowGlows = [];
  }
}
