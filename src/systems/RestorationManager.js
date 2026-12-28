import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager.js';

/**
 * Handles the press-and-hold [E] Christmas Star restoration ritual:
 * - Blocked/interrupted if the guardian boss is active nearby
 * - Cancels cleanly if Santa releases E or walks out of range
 * - Draws a crisp circular radial progress indicator around the star
 * - Gradually restores lighting across the village and unlocks the final Central Star
 */
export class RestorationManager {
  constructor(scene, world, santa, objectives, bosses, particles, options = {}) {
    this.scene = scene;
    this.world = world;
    this.santa = santa;
    this.objectives = objectives;
    this.bosses = bosses;
    this.particles = particles;

    this.onObjectiveChange = options.onObjectiveChange ?? null;
    this.onStatusMessage = options.onStatusMessage ?? null;
    this.onUniverseRestored = options.onUniverseRestored ?? null;

    this.holdKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.touchHoldActive = false;
    this.progressGfx = scene.add.graphics().setDepth(64);

    this.activeTarget = null;
    this.progress = 0; // 0..1
    this.arenaDurationMs = 2200;
    this.centralDurationMs = 2800;
    this.sparkTimer = 0;
    this._ringDirty = false;
  }

  findNearbyStar() {
    if (!this.santa || !this.world) return null;

    // 1. Check the 3 arena star shrines
    for (const arena of this.world.arenas) {
      if (this.objectives.isStarRestored(arena.id)) continue;
      const dist = Phaser.Math.Distance.Between(
        this.santa.x,
        this.santa.y,
        arena.shrinePos.x,
        arena.shrinePos.y + 18
      );
      if (dist <= 110) {
        return {
          kind: 'arena',
          id: arena.id,
          x: arena.shrinePos.x,
          y: arena.shrinePos.y - 6,
          arena,
          unlocked: this.objectives.isBossDefeated(arena.id),
          durationMs: this.arenaDurationMs,
        };
      }
    }

    // 2. Check the final Central Christmas Star
    if (!this.objectives.centralStarRestored) {
      const distTree = Phaser.Math.Distance.Between(
        this.santa.x,
        this.santa.y,
        this.world.centralTreePos.x,
        this.world.centralTreePos.y + 42
      );
      if (distTree <= 135) {
        return {
          kind: 'central',
          id: 'central',
          x: this.world.centralTreePos.x,
          y: this.world.centralTreePos.y - 120,
          unlocked: this.objectives.isCentralStarUnlocked(),
          durationMs: this.centralDurationMs,
        };
      }
    }

    return null;
  }

  getPromptForTarget(target) {
    if (!target) return '';
    if (target.kind === 'central') {
      return target.unlocked
        ? '[Hold E] Restore the Central Christmas Star!'
        : `Central Star Locked (${this.objectives.getRestoredCount()} / ${this.objectives.getTotalStars()} Stars Restored)`;
    }
    if (!target.unlocked) {
      return `Protected by ${target.arena.bossName} — Defeat Boss First`;
    }
    return '[Hold E] Restore Christmas Star';
  }

  update(time, deltaMs) {
    if (this._ringDirty) {
      this.progressGfx.clear();
      this._ringDirty = false;
    }
    const nearby = this.findNearbyStar();

    if (!nearby) {
      this.cancelRestoration();
      return null;
    }

    // Prevent restoration while a boss is active inside/near the arena!
    const activeBoss = this.bosses ? this.bosses.getActiveBoss() : null;
    const bossBlocking =
      !nearby.unlocked ||
      (activeBoss &&
        Phaser.Math.Distance.Between(activeBoss.x, activeBoss.y, nearby.x, nearby.y) < 360);

    if (this.holdKey.isDown || this.touchHoldActive) {
      if (bossBlocking) {
        if (this.progress > 0) {
          this.showToast('Restoration interrupted by a nearby monster!');
          this.cancelRestoration();
        }
        return nearby;
      }

      this.activeTarget = nearby;
      this.progress = Math.min(1, this.progress + deltaMs / nearby.durationMs);
      this.drawProgressRing(nearby.x, nearby.y, this.progress, nearby.kind === 'central');

      // Subtle golden motes rising while holding E
      this.sparkTimer -= deltaMs;
      if (this.sparkTimer <= 0 && this.particles) {
        this.sparkTimer = 150;
        this.particles.spawnLightBurst(nearby.x, nearby.y, 0xfff3c4, 4, nearby.kind === 'central' ? 190 : 88);
      }

      if (this.progress >= 1) {
        this.completeRestoration(nearby);
      }
    } else if (this.progress > 0) {
      // Released E before completion — cleanly cancel restoration
      this.cancelRestoration();
    }

    return nearby;
  }

  drawProgressRing(x, y, ratio, isCentral = false) {
    let sx = x;
    let sy = y;
    let r = isCentral ? 64 : 48;
    if (this.scene.rearCamera) {
      const z = isCentral ? 235 : 96;
      const p = this.scene.rearCamera.worldToScreen(x, y, z);
      if (!p.visible) return;
      sx = p.sx;
      sy = p.sy;
      r = Math.max(28, r * p.scale);
    }

    this._ringDirty = true;
    // Soft dark backing ring
    this.progressGfx.lineStyle(9, 0x051428, 0.72);
    this.progressGfx.strokeCircle(sx, sy, r);

    // Filling golden radial progress arc
    this.progressGfx.lineStyle(6, isCentral ? 0xfff3c4 : 0xf5c451, 0.98);
    this.progressGfx.beginPath();
    this.progressGfx.arc(sx, sy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio, false);
    this.progressGfx.strokePath();
  }

  completeRestoration(target) {
    this.progress = 0;
    this.activeTarget = null;
    this.progressGfx.clear();
    this._ringDirty = false;

    if (target.kind === 'arena') {
      if (!this.objectives.markStarRestored(target.id)) return;
      target.arena.purify();

      // Gradually brighten the surrounding village (reserve full 1.0 for Central Star!)
      const ratio = this.objectives.getRestoredCount() / this.objectives.getTotalStars();
      this.world.setRestorationLevel(ratio * 0.78);

      if (this.particles) {
        this.particles.spawnGroundWave(target.x, target.y + 18, 360, 0xfff3c4, 900, false, 8);
        this.particles.spawnLightBurst(target.x, target.y, 0xfff3c4, 18, 86);
      }
      if (this.scene.rearCamera) {
        this.scene.rearCamera.pulseZoom(0.12, 0.4);
      }
      this.scene.cameras.main.flash(360, 255, 232, 165, false);
      this.playRestoreChime(false);

      if (this.objectives.isCentralStarUnlocked()) {
        this.world.highlightCentralStar(true);
        this.showToast('All 3 Stars restored! Return to the Central Christmas Tree!');
      } else {
        this.showToast(
          `${target.arena.name} Star restored! (${this.objectives.getRestoredCount()}/${this.objectives.getTotalStars()})`
        );
      }
    } else if (target.kind === 'central') {
      if (!this.objectives.markCentralStarRestored()) return;
      this.world.highlightCentralStar(false);
      this.world.setRestorationLevel(1);

      if (this.particles) {
        this.particles.spawnGroundWave(target.x, target.y + 162, 680, 0xfff3c4, 1400, false, 12);
        this.particles.spawnLightBurst(target.x, target.y, 0xfff3c4, 24, 180);
      }
      if (this.scene.rearCamera) {
        this.scene.rearCamera.addShake(0.008, 0.35);
        this.scene.rearCamera.pulseZoom(-0.1, 0.7);
      }
      this.scene.cameras.main.flash(650, 255, 240, 190, false);
      this.playRestoreChime(true);

      this.showToast('THE CHRISTMAS STAR SHINES AGAIN! The entire universe is restored!');
      if (this.onUniverseRestored) {
        this.onUniverseRestored();
      }
    }

    if (this.onObjectiveChange) {
      this.onObjectiveChange();
    }
  }

  cancelRestoration() {
    this.progress = 0;
    this.activeTarget = null;
    if (this._ringDirty) {
      this.progressGfx.clear();
      this._ringDirty = false;
    }
  }

  playRestoreChime(grand = false) {
    if (!audioManager.settings.sfxEnabled) return;
    const ctx = audioManager.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const notes = grand
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, i) => {
      const start = now + i * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(grand ? 0.24 : 0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + (grand ? 1.1 : 0.65));
      osc.connect(gain);
      gain.connect(audioManager.sfxGain);
      osc.start(start);
      osc.stop(start + (grand ? 1.15 : 0.7));
    });
  }

  showToast(message) {
    if (this.onStatusMessage) this.onStatusMessage(message);
  }

  destroy() {
    if (this.progressGfx) this.progressGfx.destroy();
  }
}
