import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config.js';
import { audioManager } from '../audio/AudioManager.js';
import { verifyCompletionData } from './FinalScene.js';

/**
 * Phase 9 — Grand Ending Screen
 * Celebratory fireworks, "CHRISTMAS IS SAVED!", "MERRY CHRISTMAS!",
 * final score breakdown, and Replay / Main Menu buttons.
 */
export class EndingScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.ENDING });
    this.endingData = null;
    this.fireworkTimer = null;
  }

  init(data) {
    this.endingData = data ?? null;
  }

  create() {
    // Guard: prevent direct entry before all 3 boss missions are complete.
    if (!verifyCompletionData(this.endingData)) {
      this.scene.start(SCENE_KEYS.MENU);
      return;
    }

    audioManager.unlock(this);
    if (audioManager.settings.musicEnabled) {
      audioManager.playHeroVictory();
    }

    this.cameras.main.fadeIn(650, 255, 240, 190);

    const sky = this.add.graphics();
    sky.fillGradientStyle(0x061a38, 0x061a38, 0x164473, 0x0d2b4e, 1);
    sky.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Radiant golden Christmas Star behind title
    const halo = this.add.circle(GAME_WIDTH / 2, 134, 128, 0xf5c451, 0.22);
    const star = this.add.image(GAME_WIDTH / 2, 134, 'sparkle_gold').setScale(3.2);
    this.tweens.add({ targets: star, angle: 360, duration: 14000, repeat: -1 });
    this.tweens.add({
      targets: halo,
      scale: { from: 0.9, to: 1.16 },
      duration: 1600,
      yoyo: true,
      repeat: -1,
    });

    // Gentle snow falling across the joyful night
    this.add.particles(0, -16, 'snowflake_soft', {
      x: { min: -40, max: GAME_WIDTH + 40 },
      y: -16,
      lifespan: { min: 7500, max: 12000 },
      speedY: { min: 32, max: 66 },
      speedX: { min: -20, max: 20 },
      scale: { min: 0.14, max: 0.34 },
      alpha: { start: 0.72, end: 0.1 },
      frequency: 110,
    });

    // Periodic celebratory fireworks
    this.fireworkTimer = this.time.addEvent({
      delay: 1100,
      loop: true,
      callback: () => {
        const fx = Phaser.Math.Between(140, GAME_WIDTH - 140);
        const fy = Phaser.Math.Between(90, 290);
        const colors = [0xf5c451, 0xff6b72, 0x76e8ff, 0x7dffb0];
        const color = Phaser.Utils.Array.GetRandom(colors);
        const burst = this.add.particles(fx, fy, 'sparkle_gold', {
          speed: { min: 75, max: 225 },
          angle: { min: 0, max: 360 },
          lifespan: { min: 650, max: 1100 },
          scale: { start: 0.68, end: 0 },
          alpha: { start: 1, end: 0 },
          tint: [color, 0xffffff],
          emitting: false,
        });
        burst.explode(22);
        this.time.delayedCall(1200, () => burst.destroy());
      },
    });

    // Final celebration messages
    this.add
      .text(GAME_WIDTH / 2, 192, 'HEROES WIN!', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '52px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
        letterSpacing: 5,
        stroke: '#061a34',
        strokeThickness: 7,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 248, 'THE LAST LIGHT HAS BEEN RESTORED!', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#9ee8ff',
        letterSpacing: 4,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 286, 'MERRY CHRISTMAS!', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#ffd778',
        letterSpacing: 5,
      })
      .setOrigin(0.5);

    // Final Score Card
    const cardW = 540;
    const cardH = 196;
    const cx = GAME_WIDTH / 2;
    const cy = 434;
    const card = this.add.graphics();
    card.fillStyle(0x06162b, 0.88);
    card.fillRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 16);
    card.lineStyle(2, 0xf5c451, 0.8);
    card.strokeRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 16);

    const score = this.endingData?.score ?? 0;
    const elapsedSec = this.endingData?.elapsedSec ?? 0;
    const bossesDefeated = this.endingData?.bossesDefeated ?? 3;
    const starsRestored = this.endingData?.starsRestored ?? 3;
    const giftsCollected = this.endingData?.giftsCollected ?? 0;
    const totalGifts = this.endingData?.totalGifts ?? 5;
    const mins = Math.floor(elapsedSec / 60);
    const secs = String(elapsedSec % 60).padStart(2, '0');

    this.add
      .text(cx, cy - 58, `FINAL SCORE:  ${score.toLocaleString()}`, {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
        letterSpacing: 2,
      })
      .setOrigin(0.5);

    this.add
      .text(
        cx,
        cy + 16,
        [
          `Frozen Monsters Defeated:  ${bossesDefeated} / 3`,
          `Christmas Stars Restored:  ${starsRestored} / 3  (+ Central Star)`,
          `Village Gifts Collected:  ${giftsCollected} / ${totalGifts}  (5 / 5 Homes Delivered)`,
          `Completion Time:  ${mins}:${secs}`,
        ].join('\n'),
        {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '17px',
          color: COLORS.iceLight,
          align: 'center',
          lineSpacing: 8,
        }
      )
      .setOrigin(0.5);

    // Decorative glowing mini Christmas trees flanking the score card
    [cx - 350, cx + 350].forEach((tx, idx) => {
      const tree = this.add.graphics();
      tree.fillStyle(0x4c2d20, 1);
      tree.fillRect(tx - 10, cy + 56, 20, 24);
      tree.fillStyle(0x166b4e, 1);
      tree.fillTriangle(tx, cy - 42, tx - 52, cy + 58, tx + 52, cy + 58);
      tree.fillTriangle(tx, cy - 72, tx - 38, cy + 12, tx + 38, cy + 12);
      this.add.image(tx, cy - 78, 'sparkle_gold').setScale(1.1);
      const bulbColors = [0xff5e6c, 0xf5c451, 0x5be3ff, 0x7dffb0];
      for (let b = 0; b < 5; b += 1) {
        const bulb = this.add.circle(
          tx + (b - 2) * 14,
          cy + 28 - (b % 2) * 26,
          4.5,
          bulbColors[(b + idx) % bulbColors.length]
        );
        this.tweens.add({
          targets: bulb,
          alpha: { from: 0.45, to: 1 },
          duration: 420 + b * 65,
          yoyo: true,
          repeat: -1,
        });
      }
    });

    // Replay & Main Menu buttons
    this.createButton(cx - 140, 600, 'REPLAY GAME', 0xf5c451, () => {
      try {
        window.sessionStorage.removeItem('the_last_light_mission_v1');
      } catch {
        // Ignore storage errors.
      }
      audioManager.stopMusic(150);
      this.scene.start(SCENE_KEYS.GAME);
    });

    this.createButton(cx + 140, 600, 'MAIN MENU', 0x76b8f5, () => {
      audioManager.stopMusic(150);
      if (audioManager.settings.musicEnabled) {
        audioManager.startMenuMusic(this);
      }
      this.scene.start(SCENE_KEYS.MENU);
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.fireworkTimer) {
        this.fireworkTimer.remove(false);
        this.fireworkTimer = null;
      }
    });
  }

  createButton(x, y, label, border, onClick) {
    const w = 230;
    const h = 50;
    const c = this.add.container(x, y);
    const bg = this.add.graphics();
    const draw = (hovered) => {
      bg.clear();
      bg.fillStyle(hovered ? 0x204d7c : 0x0d2647, 0.95);
      bg.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
      bg.lineStyle(2, hovered ? 0xfff3c4 : border, 0.95);
      bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
    };
    draw(false);

    const txt = this.add
      .text(0, 0, label, {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffffff',
        letterSpacing: 2,
      })
      .setOrigin(0.5);

    const hit = this.add
      .rectangle(0, 0, w, h, 0xffffff, 0)
      .setInteractive({ useHandCursor: true });
    hit.on('pointerover', () => {
      draw(true);
      audioManager.playHover();
      this.tweens.add({ targets: c, scale: 1.05, duration: 120 });
    });
    hit.on('pointerout', () => {
      draw(false);
      this.tweens.add({ targets: c, scale: 1, duration: 120 });
    });
    hit.on('pointerdown', () => {
      audioManager.playClick();
      onClick();
    });

    c.add([bg, txt, hit]);
  }
}
