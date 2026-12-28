import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config.js';

const TILE_SPAN = 1920; // Repeating seamless horizontal panorama period

/**
 * Seamless 360° layered parallax horizon backdrop:
 * - Sky gradient warming as Star Restoration rises (0 -> 1)
 * - Wrapping twinkling starfield & crescent moon
 * - Animated Aurora Borealis ribbons
 * - Three seamlessly repeating mountain/forest ridge layers scrolling at different
 *   parallax rates as RearCamera25D rotates yaw and moves across the village
 */
export class HorizonBackdrop {
  constructor(scene, worldWidth) {
    this.scene = scene;
    this.worldWidth = worldWidth;
    this.restoration = 0;

    this.root = scene.add.container(0, 0).setDepth(0);
    this.skyGfx = scene.add.graphics();
    this.starContainerA = scene.add.container(0, 0);
    this.starContainerB = scene.add.container(0, 0);
    this.auroraGfx = scene.add.graphics();

    // Paired graphics copies for seamless horizontal wraparound scrolling
    this.farMtnA = scene.add.graphics();
    this.farMtnB = scene.add.graphics();
    this.midMtnA = scene.add.graphics();
    this.midMtnB = scene.add.graphics();
    this.ridgeA = scene.add.graphics();
    this.ridgeB = scene.add.graphics();

    this.stars = [];
    this.lastHorizonY = -999;
    this.lastRestoration = -1;

    this.root.add([
      this.skyGfx,
      this.starContainerA,
      this.starContainerB,
      this.auroraGfx,
      this.farMtnA,
      this.farMtnB,
      this.midMtnA,
      this.midMtnB,
      this.ridgeA,
      this.ridgeB,
    ]);

    this.buildStars();
    this.buildMoonAndNorthStar();
    this.buildSeamlessMountainLayers();
    this.updateViewSize();
  }

  buildStars() {
    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < 64; i += 1) {
      const x = rand() * TILE_SPAN;
      const y = -160 + rand() * 320;
      const r = 0.75 + rand() * 1.35;
      const tint = i % 7 === 0 ? 0xfff3c4 : i % 5 === 0 ? 0x99ecff : 0xeaf4ff;
      const baseAlpha = 0.35 + rand() * 0.6;
      const phase = rand() * Math.PI * 2;
      const speed = 1.3 + rand() * 2.1;

      const sA = this.scene.add.circle(x, y, r, tint, baseAlpha);
      const sB = this.scene.add.circle(x, y, r, tint, baseAlpha);
      this.starContainerA.add(sA);
      this.starContainerB.add(sB);
      this.stars.push({ sA, sB, baseAlpha, phase, speed });
    }
  }

  buildMoonAndNorthStar() {
    const moonX = 240;
    const moonY = -98;
    const halo = this.scene.add.graphics();
    for (let r = 82; r >= 26; r -= 16) {
      halo.fillStyle(0xb6ddff, 0.042);
      halo.fillCircle(moonX, moonY, r);
    }
    const disc = this.scene.add.graphics();
    disc.fillStyle(0xf5f9ff, 0.94);
    disc.fillCircle(moonX, moonY, 24);
    disc.fillStyle(0x06152c, 1);
    disc.fillCircle(moonX + 9, moonY - 5, 20);
    this.moonGroup = this.scene.add.container(0, 0, [halo, disc]);
    this.root.addAt(this.moonGroup, 3);

    this.northStarHalo = this.scene.add
      .image(0, 0, 'fx_glow_halo')
      .setTint(0x7ca7cc)
      .setScale(1.8)
      .setAlpha(0.35)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.northStar = this.scene.add
      .image(0, 0, 'sparkle_gold')
      .setTint(0xa8d4ff)
      .setScale(1.35)
      .setAlpha(0.8);
    this.root.addAt(this.northStarHalo, 4);
    this.root.addAt(this.northStar, 5);
  }

  buildSeamlessMountainLayers() {
    // Helper so left & right edge heights match identically (zero wrap seam!)
    const drawFar = (g) => {
      g.clear();
      const pts = [
        [0, -34], [120, -76], [240, -28], [380, -88], [520, -22], [640, -68],
        [780, -32], [960, -96], [1120, -26], [1280, -78], [1420, -34], [1560, -86],
        [1700, -28], [1820, -62], [TILE_SPAN, -34],
      ];
      g.fillStyle(0x0b2240, 1);
      g.beginPath();
      g.moveTo(0, 110);
      pts.forEach(([px, py]) => g.lineTo(px, py));
      g.lineTo(TILE_SPAN, 110);
      g.closePath();
      g.fillPath();

      g.fillStyle(0x7cb9ed, 0.22);
      pts.forEach(([px, py], i) => {
        if (i % 2 === 1 && i < pts.length - 1) {
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px - 42, py + 44);
          g.lineTo(px + 18, py + 36);
          g.closePath();
          g.fillPath();
        }
      });
    };
    drawFar(this.farMtnA);
    drawFar(this.farMtnB);

    const drawMid = (g) => {
      g.clear();
      const samples = 32;
      const step = TILE_SPAN / samples;
      const heightAt = (i) => {
        const a = (Math.PI * 2 * i) / samples;
        return -20 - Math.abs(Math.sin(a * 2.0)) * 32 - Math.cos(a * 5.0) * 11;
      };
      g.fillStyle(0x0d2847, 1);
      g.beginPath();
      g.moveTo(0, 110);
      for (let i = 0; i <= samples; i += 1) g.lineTo(i * step, heightAt(i));
      g.lineTo(TILE_SPAN, 110);
      g.closePath();
      g.fillPath();

      g.lineStyle(2, 0x99d0ff, 0.22);
      g.beginPath();
      for (let i = 0; i <= samples; i += 1) {
        if (i === 0) g.moveTo(i * step, heightAt(i));
        else g.lineTo(i * step, heightAt(i));
      }
      g.strokePath();
    };
    drawMid(this.midMtnA);
    drawMid(this.midMtnB);

    const drawRidge = (g) => {
      g.clear();
      g.fillStyle(0x081a30, 1);
      g.fillRect(0, -2, TILE_SPAN, 66);
      const count = 80;
      const step = TILE_SPAN / count;
      for (let i = 0; i < count; i += 1) {
        const x = i * step;
        const treeH = 12 + ((i * 37) % 20);
        const halfW = 7 + ((i * 13) % 6);
        g.beginPath();
        g.moveTo(x, -treeH);
        g.lineTo(x - halfW, 2);
        g.lineTo(x + halfW, 2);
        g.closePath();
        g.fillPath();
      }
    };
    drawRidge(this.ridgeA);
    drawRidge(this.ridgeB);
  }

  _placeWrappedPair(objA, objB, scrollX, y) {
    const wrapped = (((-scrollX) % TILE_SPAN) + TILE_SPAN) % TILE_SPAN;
    const base = wrapped - TILE_SPAN;
    objA.setPosition(base, y);
    objB.setPosition(base + TILE_SPAN, y);
  }

  redrawSky(horizonY) {
    const cam = this.scene.cameras.main;
    const vw = Math.max(GAME_WIDTH, cam?.worldView?.width || GAME_WIDTH) + 260;
    const vh = Math.max(GAME_HEIGHT, cam?.worldView?.height || GAME_HEIGHT) + 260;
    const left = GAME_WIDTH / 2 - vw / 2;
    const top = GAME_HEIGHT / 2 - vh / 2;
    const skyH = Math.max(240, horizonY - top + 72);

    const topCol = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.ValueToColor(0x020815),
      Phaser.Display.Color.ValueToColor(0x0a1c3d),
      100,
      this.restoration * 100
    );
    const botCol = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.ValueToColor(0x10305a),
      Phaser.Display.Color.ValueToColor(0x284e78),
      100,
      this.restoration * 100
    );
    const cTop = Phaser.Display.Color.GetColor(topCol.r, topCol.g, topCol.b);
    const cBot = Phaser.Display.Color.GetColor(botCol.r, botCol.g, botCol.b);

    this.skyGfx.clear();
    this.skyGfx.fillGradientStyle(cTop, cTop, cBot, cBot, 1);
    this.skyGfx.fillRect(left, top, vw, skyH);

    const glowColor = this.restoration > 0.35 ? 0xf5b961 : 0x2c72b8;
    const glowAlpha = Phaser.Math.Linear(0.06, 0.14, this.restoration);
    for (let i = 0; i < 4; i += 1) {
      this.skyGfx.fillStyle(glowColor, glowAlpha * (1 - i * 0.2));
      this.skyGfx.fillEllipse(GAME_WIDTH / 2, horizonY - 4, vw * (0.95 - i * 0.18), 120 - i * 20);
    }

    this.lastHorizonY = horizonY;
    this.lastRestoration = this.restoration;
  }

  drawAurora(horizonY, yaw, timeSec) {
    const g = this.auroraGfx;
    g.clear();
    const pan = yaw * 320;
    const bands = [
      { y: horizonY - 102, amp: 14, freq: 0.0042, speed: 0.65, h: 48, colFrozen: 0x35e6b8, colWarm: 0x7effb2, alpha: 0.095 },
      { y: horizonY - 76, amp: 18, freq: 0.0033, speed: -0.5, h: 58, colFrozen: 0x4ca8ff, colWarm: 0xffd27d, alpha: 0.085 },
      { y: horizonY - 130, amp: 11, freq: 0.0056, speed: 0.9, h: 36, colFrozen: 0x7ef2ff, colWarm: 0x99f5ff, alpha: 0.06 },
    ];

    bands.forEach((b) => {
      const col = this.restoration > 0.45 ? b.colWarm : b.colFrozen;
      const startX = -260;
      const endX = GAME_WIDTH + 260;
      const step = 64;

      g.fillStyle(col, b.alpha + this.restoration * 0.035);
      g.beginPath();
      for (let sx = startX; sx <= endX; sx += step) {
        const wave = Math.sin((sx + pan) * b.freq + timeSec * b.speed) * b.amp;
        if (sx === startX) g.moveTo(sx, b.y + wave);
        else g.lineTo(sx, b.y + wave);
      }
      for (let sx = endX; sx >= startX; sx -= step) {
        const wave = Math.sin((sx + pan) * b.freq + timeSec * b.speed) * b.amp;
        g.lineTo(sx, b.y + wave + b.h * (0.65 + 0.35 * Math.cos((sx + pan) * 0.005 + timeSec)));
      }
      g.closePath();
      g.fillPath();
    });
  }

  setRestorationLevel(level) {
    this.restoration = Phaser.Math.Clamp(level, 0, 1);
  }

  updateViewSize() {
    this.lastHorizonY = -999;
  }

  update(timeMs, rearCamera) {
    const timeSec = timeMs * 0.001;
    const horizonY = rearCamera.getHorizonY();
    const yaw = rearCamera.yaw || 0;

    if (
      Math.abs(horizonY - this.lastHorizonY) > 1.5 ||
      Math.abs(this.restoration - this.lastRestoration) > 0.01
    ) {
      this.redrawSky(horizonY);
    }

    // Continuous multi-layer parallax scrolling driven by yaw + gentle world pan
    const baseTurnPx = (yaw / (Math.PI * 2)) * TILE_SPAN;
    const worldPan = (rearCamera.camX / this.worldWidth) * 180;

    this._placeWrappedPair(this.starContainerA, this.starContainerB, baseTurnPx * 0.55 + worldPan * 0.1, horizonY - 22);
    this._placeWrappedPair(this.farMtnA, this.farMtnB, baseTurnPx * 1.0 + worldPan * 0.25, horizonY + 8);
    this._placeWrappedPair(this.midMtnA, this.midMtnB, baseTurnPx * 1.55 + worldPan * 0.45, horizonY + 12);
    this._placeWrappedPair(this.ridgeA, this.ridgeB, baseTurnPx * 2.15 + worldPan * 0.65, horizonY + 6);

    // Moon wraps smoothly across the northern sky
    const moonScroll = (((-baseTurnPx * 0.72) % TILE_SPAN) + TILE_SPAN) % TILE_SPAN;
    this.moonGroup.setPosition(moonScroll - 320, horizonY - 2);

    // North Star projects toward the actual compass bearing of the Central Christmas Tree!
    const treeDx = this.worldWidth / 2 - rearCamera.camX;
    const treeDy = 1020 - rearCamera.camY;
    const treeYaw = Math.atan2(treeDx, -treeDy);
    let deltaYaw = treeYaw - yaw;
    while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
    while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
    const starX = GAME_WIDTH / 2 + Math.sin(deltaYaw) * 620;
    const starVis = Math.cos(deltaYaw) > -0.25;

    this.northStar.setVisible(starVis).setPosition(starX, horizonY - 98);
    this.northStar.angle = (timeSec * 12) % 360;
    this.northStar.setTint(this.restoration > 0.45 ? 0xfff3c4 : 0x9cd0ff);
    this.northStar.setScale(Phaser.Math.Linear(1.25, 2.2, this.restoration) + Math.sin(timeSec * 2.2) * 0.08);
    this.northStarHalo.setVisible(starVis).setPosition(starX, horizonY - 98);
    this.northStarHalo.setTint(this.restoration > 0.45 ? 0xffd27d : 0x6ca6d8);
    this.northStarHalo.setScale(Phaser.Math.Linear(1.6, 3.2, this.restoration));
    this.northStarHalo.setAlpha(Phaser.Math.Linear(0.28, 0.72, this.restoration));

    // Aurora curtains shift smoothly with yaw
    this.drawAurora(horizonY, yaw, timeSec);

    // Twinkle stars
    for (let i = 0; i < this.stars.length; i += 1) {
      const s = this.stars[i];
      const a = s.baseAlpha * (0.58 + 0.42 * Math.sin(timeSec * s.speed + s.phase));
      s.sA.alpha = a;
      s.sB.alpha = a;
    }
  }

  destroy() {
    this.root.destroy(true);
  }
}
