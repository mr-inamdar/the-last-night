import Phaser from 'phaser';
import { CAMERA_25D, GAME_HEIGHT, GAME_WIDTH } from '../config.js';
import { RearCamera25D } from './RearCamera25D.js';

/**
 * Depth-sorted 2.5D billboard & extruded-prop renderer.
 * Projects every world object from (wx, wy, wz) onto screen space using RearCamera25D,
 * culls behind-camera / off-screen items, applies horizon fog blending, scales perspective
 * ground shadows, and draws strict back-to-front painter's order inside depths 6..50.
 */
export class BillboardRenderer {
  constructor(scene, rearCamera) {
    this.scene = scene;
    this.rearCamera = rearCamera;
    this.entries = [];
    this.fogColor = CAMERA_25D.fogColorFrozen;
    this._proj = { sx: 0, sy: 0, scale: 1, depth: 0, fog: 0, visible: false };
    this._shadowProj = { sx: 0, sy: 0, scale: 1, depth: 0, fog: 0, visible: false };
  }

  setFogColor(hex) {
    this.fogColor = hex;
  }

  /**
   * Registers a sprite/image/container as a depth-sorted 2.5D billboard.
   *
   * @param {object} item
   *   - sprite: Phaser GameObject (Image / Sprite / Container)
   *   - getPos: () => ({ x, y, z?, sortY? })  OR fixed x, y, z
   *   - baseScale: base scale at scale=1.0 (default 1)
   *   - shadow: optional shadow sprite (`fx_shadow_oval`)
   *   - shadowScaleX / shadowScaleY: shadow size multipliers
   *   - halo: optional additive glow sprite (`fx_glow_halo`)
   *   - haloScale: glow scale multiplier
   *   - fogFactor: 0..1 multiplier for atmospheric fog tint (default 0.68)
   *   - tintBase: optional base tint hex (default 0xffffff)
   *   - active: optional () => boolean
   *   - depthBias: small offset for ties (e.g. +0.01 for lamps/bulbs attached to buildings)
   */
  register(item) {
    const entry = {
      sprite: item.sprite,
      shadow: item.shadow ?? null,
      halo: item.halo ?? null,
      x: item.x ?? 0,
      y: item.y ?? 0,
      z: item.z ?? 0,
      sortY: item.sortY ?? item.y ?? 0,
      getPos: item.getPos ?? null,
      baseScale: item.baseScale ?? 1,
      baseScaleX: item.baseScaleX ?? item.baseScale ?? 1,
      baseScaleY: item.baseScaleY ?? item.baseScale ?? 1,
      shadowScaleX: item.shadowScaleX ?? 1,
      shadowScaleY: item.shadowScaleY ?? 0.65,
      shadowAlpha: item.shadowAlpha ?? 0.5,
      haloScale: item.haloScale ?? 1,
      haloAlpha: item.haloAlpha ?? 0.35,
      haloOffsetY: item.haloOffsetY ?? 0,
      fogFactor: item.fogFactor ?? 0.62,
      applyFogTint: item.applyFogTint !== false,
      baseTint: item.baseTint ?? 0xffffff,
      depthBias: item.depthBias ?? 0,
      isActive: item.isActive ?? null,
      onProject: item.onProject ?? null,
      screenMargin: item.screenMargin ?? 280,
      baseAlpha: item.baseAlpha ?? 1,
    };
    this.entries.push(entry);
    return entry;
  }

  unregister(entryOrSprite) {
    const idx = this.entries.findIndex(
      (e) => e === entryOrSprite || e.sprite === entryOrSprite
    );
    if (idx >= 0) {
      const removed = this.entries.splice(idx, 1)[0];
      if (removed.shadow && removed.shadow.active) removed.shadow.destroy();
      if (removed.halo && removed.halo.active) removed.halo.destroy();
      return removed;
    }
    return null;
  }

  update() {
    const cam = this.rearCamera;
    const view = this.scene.cameras.main.worldView;
    const minX = (view?.x ?? 0) - 80;
    const maxX = (view ? view.x + view.width : GAME_WIDTH) + 80;
    const minY = (view?.y ?? 0) - 160;
    const maxY = (view ? view.y + view.height : GAME_HEIGHT) + 220;
    const p = this._proj;
    const sp = this._shadowProj;

    for (let i = 0; i < this.entries.length; i += 1) {
      const e = this.entries[i];
      if (!e.sprite || !e.sprite.active) {
        if (e.shadow?.active) e.shadow.setVisible(false);
        if (e.halo?.active) e.halo.setVisible(false);
        continue;
      }

      if (e.isActive && !e.isActive()) {
        e.sprite.setVisible(false);
        if (e.shadow) e.shadow.setVisible(false);
        if (e.halo) e.halo.setVisible(false);
        continue;
      }

      let wx = e.x;
      let wy = e.y;
      let wz = e.z;
      let sortY = e.sortY;

      if (e.getPos) {
        const pos = e.getPos();
        wx = pos.x;
        wy = pos.y;
        wz = pos.z ?? 0;
        sortY = pos.sortY ?? wy;
      }

      cam.worldToScreen(wx, wy, wz, p);

      const m = e.screenMargin * Math.max(0.6, p.scale);
      const inView =
        p.visible &&
        p.sx >= minX - m &&
        p.sx <= maxX + m &&
        p.sy >= minY - m &&
        p.sy <= maxY + m;

      if (!inView) {
        e.sprite.setVisible(false);
        if (e.shadow) e.shadow.setVisible(false);
        if (e.halo) e.halo.setVisible(false);
        continue;
      }

      // Compute camera-space painter's sort depth inside range [6 .. 48].
      // Smaller p.depth (zc) = closer to camera = drawn in front (higher depth), accurate at ALL 360° yaw angles!
      const normDist = Phaser.Math.Clamp(p.depth / cam.farClip, 0, 1);
      const depthVal = 6 + (1 - normDist) * 40 + e.depthBias;

      // Ground-plane contact shadow (stays at wz = 0 directly under airborne entities!)
      if (e.shadow) {
        cam.worldToScreen(wx, wy, 0, sp);
        if (sp.visible) {
          const heightFade = Math.max(0.28, 1 - wz / 280);
          const heightShrink = Math.max(0.45, 1 - wz / 340);
          e.shadow.setVisible(true);
          e.shadow.setPosition(sp.sx + 6 * sp.scale, sp.sy + 2 * sp.scale);
          e.shadow.setScale(
            e.shadowScaleX * sp.scale * heightShrink,
            e.shadowScaleY * sp.scale * heightShrink
          );
          e.shadow.setAlpha(e.shadowAlpha * heightFade * (1 - sp.fog * 0.72));
          e.shadow.setDepth(5.2 + (1 - Phaser.Math.Clamp(sp.depth / cam.farClip, 0, 1)) * 0.6);
        } else {
          e.shadow.setVisible(false);
        }
      }

      // Additive energy halo sprite (replaces expensive per-sprite WebGL postFX.addGlow!)
      if (e.halo) {
        e.halo.setVisible(true);
        e.halo.setPosition(p.sx, p.sy + e.haloOffsetY * p.scale);
        e.halo.setScale(e.haloScale * p.scale);
        e.halo.setAlpha(e.haloAlpha * (1 - p.fog * 0.65));
        e.halo.setDepth(depthVal - 0.04);
      }

      // Position & perspective-scale the main billboard
      e.sprite.setVisible(true);
      e.sprite.setPosition(p.sx, p.sy);
      e.sprite.setScale(e.baseScaleX * p.scale, e.baseScaleY * p.scale);
      e.sprite.setDepth(depthVal);

      // Subtle atmospheric distance fade & fog tint
      const fogAmt = p.fog * e.fogFactor;
      const farAlpha = p.fog > 0.88 ? 1 - (p.fog - 0.88) / 0.12 : 1;
      e.sprite.setAlpha(e.baseAlpha * Phaser.Math.Clamp(farAlpha, 0.25, 1));

      if (e.applyFogTint && typeof e.sprite.setTint === 'function') {
        if (fogAmt > 0.04 && e.baseTint === 0xffffff) {
          e.sprite.setTint(RearCamera25D.lerpColor(0xffffff, this.fogColor, fogAmt * 0.58));
        } else if (fogAmt > 0.04) {
          e.sprite.setTint(RearCamera25D.lerpColor(e.baseTint, this.fogColor, fogAmt * 0.52));
        } else if (e.baseTint !== 0xffffff) {
          e.sprite.setTint(e.baseTint);
        } else if (typeof e.sprite.clearTint === 'function') {
          e.sprite.clearTint();
        }
      }

      if (e.onProject) {
        e.onProject(p, depthVal);
      }
    }
  }

  destroy() {
    this.entries.forEach((e) => {
      if (e.shadow?.active) e.shadow.destroy();
      if (e.halo?.active) e.halo.destroy();
    });
    this.entries = [];
  }
}
