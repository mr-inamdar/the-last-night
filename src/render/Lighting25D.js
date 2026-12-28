import Phaser from 'phaser';
import { CAMERA_25D, GAME_HEIGHT, GAME_WIDTH } from '../config.js';

/**
 * Half-resolution dynamic 2.5D lighting pass (ZERO per-sprite postFX FBOs!).
 * Draws a single MULTIPLY lightmap RenderTexture tinted with midnight winter darkness
 * (progressively lifted as restorationLevel rises 0 -> 1), stamping soft light pools
 * projected through RearCamera25D for Santa's lantern, cottage windows, lamps, braziers,
 * shrines, Jack's headlights, active boss energy, and the Central Christmas Tree.
 */
export class Lighting25D {
  constructor(scene, rearCamera) {
    this.scene = scene;
    this.rearCamera = rearCamera;
    this.scale = CAMERA_25D.lightmapScale ?? 0.5;
    this.restoration = 0;

    this.rtW = Math.round(GAME_WIDTH * this.scale);
    this.rtH = Math.round(GAME_HEIGHT * this.scale);

    // Lightmap sits above billboards/particles (depth 58) and below HUD (depth 78+).
    this.rt = scene.add
      .renderTexture(GAME_WIDTH / 2, GAME_HEIGHT / 2, this.rtW, this.rtH)
      .setOrigin(0.5)
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
      .setBlendMode(Phaser.BlendModes.MULTIPLY)
      .setDepth(58);

    // Reusable offscreen brush image for stamping light pools inside beginDraw/endDraw
    this.stamp = scene.make.image({ key: 'fx_light_stamp', add: false });
    this._proj = { sx: 0, sy: 0, scale: 1, visible: false, fog: 0 };

    this.onResize = () => this.syncSize();
    scene.scale.on('resize', this.onResize);
    this.syncSize();
  }

  syncSize() {
    const cam = this.scene.cameras.main;
    const vw = Math.max(GAME_WIDTH, Math.ceil(cam?.worldView?.width || GAME_WIDTH)) + 32;
    const vh = Math.max(GAME_HEIGHT, Math.ceil(cam?.worldView?.height || GAME_HEIGHT)) + 32;
    this.rt.setPosition(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    this.rt.setDisplaySize(vw, vh);
    this.viewOriginX = GAME_WIDTH / 2 - vw / 2;
    this.viewOriginY = GAME_HEIGHT / 2 - vh / 2;
    this.scaleX = this.rtW / vw;
    this.scaleY = this.rtH / vh;
  }

  setRestorationLevel(level) {
    this.restoration = Phaser.Math.Clamp(level, 0, 1);
  }

  /**
   * Renders one frame of the dynamic lightmap.
   * `lights`: array of { x, y, z, radius, color, intensity }
   */
  update(lights = []) {
    if (!this.rt || !this.stamp) return;

    // Ambient winter darkness: cool blue twilight when frozen -> bright festive warm white when restored!
    const ambCol = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.ValueToColor(0x6d89b8),
      Phaser.Display.Color.ValueToColor(0xe6dfd0),
      100,
      this.restoration * 100
    );
    const ambientHex = Phaser.Display.Color.GetColor(ambCol.r, ambCol.g, ambCol.b);

    this.rt.fill(ambientHex, 1);

    const p = this._proj;
    const stamp = this.stamp;
    this.rt.beginDraw();
    for (let i = 0; i < lights.length; i += 1) {
      const l = lights[i];
      if (!l || l.intensity <= 0.01) continue;
      this.rearCamera.worldToScreen(l.x, l.y, l.z ?? 12, p);
      if (!p.visible) continue;

      const lx = (p.sx - this.viewOriginX) * this.scaleX;
      const ly = (p.sy - this.viewOriginY) * this.scaleY;
      const rPx = l.radius * p.scale * this.scaleX;
      if (lx + rPx < 0 || lx - rPx > this.rtW || ly + rPx < 0 || ly - rPx > this.rtH) {
        continue;
      }

      stamp.setPosition(lx, ly);
      stamp.setScale((rPx * 2) / 128);
      stamp.setTint(l.color ?? 0xffe49e);
      stamp.setAlpha(Math.min(1, l.intensity * (1 - p.fog * 0.55)));
      stamp.setBlendMode(Phaser.BlendModes.ADD);
      this.rt.batchDraw(stamp);
    }
    this.rt.endDraw();
  }

  destroy() {
    this.scene.scale.off('resize', this.onResize);
    if (this.rt) {
      this.rt.destroy();
      this.rt = null;
    }
    if (this.stamp) {
      this.stamp.destroy();
      this.stamp = null;
    }
  }
}
