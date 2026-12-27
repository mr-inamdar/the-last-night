import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config.js';
import { audioManager } from '../audio/AudioManager.js';
import { ensureSantaTextures } from '../characters/Santa.js';
import { ensureOggyTextures } from '../characters/Oggy.js';
import { ensureJackTextures } from '../characters/Jack.js';
import { ensureBossTexture } from '../enemies/Boss.js';
import {
  drawFrostBeast,
  drawFrozenSkyDragon,
  drawIceSpinosaurus,
} from '../graphics/CreatureArt.js';

/**
 * Part 7 — Monster Victory Cinematic
 * Plays when Santa's health reaches zero:
 * - Santa falls into the snow, Oggy & Jack retreat
 * - The victorious monster approaches under red/blue storm lighting
 * - Christmas Star goes dark, village lights turn off, blizzard intensifies
 * - Plays the uploaded 11s Monster Victory soundtrack
 * - Displays "MONSTERS WIN!" / "THE CHRISTMAS LIGHT HAS FALLEN!" + Retry & Main Menu
 */
export class MonsterVictoryScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.MONSTER_VICTORY });
    this.defeatData = null;
  }

  init(data) {
    this.defeatData = data ?? {};
  }

  create() {
    ensureSantaTextures(this);
    ensureOggyTextures(this);
    ensureJackTextures(this);

    audioManager.unlock(this);
    audioManager.playMonsterVictory();

    this.cameras.main.fadeIn(650, 4, 8, 18);

    // Dark stormy sky
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x02060f, 0x02060f, 0x0b162a, 0x070d1c, 1);
    sky.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Red & blue menacing atmospheric lighting pulses
    const redGlow = this.add.circle(260, 260, 280, 0x99182c, 0.14);
    const blueGlow = this.add.circle(GAME_WIDTH - 240, 280, 300, 0x185a99, 0.16);
    this.tweens.add({
      targets: [redGlow, blueGlow],
      alpha: { from: 0.08, to: 0.24 },
      duration: 1400,
      yoyo: true,
      repeat: -1,
    });

    // Darkened snow ground
    const ground = this.add.graphics();
    ground.fillStyle(0x132238, 0.96);
    ground.fillEllipse(GAME_WIDTH / 2, 675, 1620, 260);

    // Village cottages whose lights flicker and turn off
    const windows = [];
    [180, 340, 940, 1100].forEach((hx) => {
      const hg = this.add.graphics();
      hg.fillStyle(0x141d2b, 1);
      hg.fillRect(hx - 36, 486, 72, 48);
      hg.fillStyle(0x1c2c42, 1);
      hg.fillTriangle(hx - 46, 488, hx, 444, hx + 46, 488);
      const win = this.add.rectangle(hx, 510, 18, 16, 0xffd27d, 0.75);
      windows.push(win);
    });
    this.tweens.add({
      targets: windows,
      alpha: 0.06,
      duration: 1800,
      delay: 400,
      ease: 'Sine.easeOut',
    });

    // Darkened / extinguished Christmas Star
    const darkStarHalo = this.add.circle(GAME_WIDTH / 2, 128, 72, 0x1b2d47, 0.25);
    const darkStar = this.add
      .image(GAME_WIDTH / 2, 128, 'sparkle_gold')
      .setScale(2.6)
      .setTint(0x3a4d66)
      .setAlpha(0.75);
    this.tweens.add({
      targets: [darkStar, darkStarHalo],
      alpha: 0.18,
      duration: 1600,
      ease: 'Sine.easeOut',
    });

    // Intensifying blizzard snowstorm + ice shard particles
    this.add
      .particles(0, -20, 'snowflake_soft', {
        x: { min: -80, max: GAME_WIDTH + 120 },
        y: -20,
        lifespan: { min: 2200, max: 3800 },
        speedY: { min: 210, max: 360 },
        speedX: { min: -160, max: -60 },
        scale: { min: 0.18, max: 0.48 },
        alpha: { start: 0.85, end: 0.15 },
        tint: [0xcbe9ff, 0x76b8f5],
        frequency: 28,
      })
      .setDepth(35);

    // Fallen Santa in the snow
    const fallenSanta = this.add
      .sprite(GAME_WIDTH / 2 - 120, 526, 'santa_sheet', 6)
      .setScale(1.85)
      .setAngle(-76)
      .setTint(0x9fb8d4);

    // Oggy & Jack retreating in defeat
    const oggy = this.add
      .sprite(GAME_WIDTH / 2 - 220, 514, 'oggy_companion_sheet', 0)
      .setScale(1.6)
      .setFlipX(true)
      .setTint(0x8aa8c7);
    const jack = this.add
      .sprite(GAME_WIDTH / 2 - 310, 520, 'jack_vehicle_sheet', 0)
      .setScale(1.5)
      .setFlipX(true)
      .setTint(0x8aa8c7);

    this.tweens.add({
      targets: [oggy, jack],
      x: '-=260',
      alpha: 0,
      duration: 2100,
      delay: 300,
      ease: 'Sine.easeIn',
    });

    // Victorious Monster approaching fallen Santa
    const bossSprite = this.createVictoriousBossSprite(GAME_WIDTH + 140, 448);
    this.tweens.add({
      targets: bossSprite,
      x: GAME_WIDTH / 2 + 125,
      duration: 1900,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        // Menacing monster victory animation (looming pulse + ice burst)
        this.tweens.add({
          targets: bossSprite,
          scaleX: bossSprite.scaleX * 1.07,
          scaleY: bossSprite.scaleY * 1.07,
          y: bossSprite.y - 10,
          duration: 650,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      },
    });

    // Headlines
    const title = this.add
      .text(GAME_WIDTH / 2, 204, 'MONSTERS WIN!', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '56px',
        fontStyle: 'bold',
        color: '#ff6b78',
        letterSpacing: 5,
        stroke: '#040812',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setAlpha(0)
      .setDepth(45);

    const subtitle = this.add
      .text(GAME_WIDTH / 2, 266, 'THE CHRISTMAS LIGHT HAS FALLEN!', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#a8d4ff',
        letterSpacing: 4,
      })
      .setOrigin(0.5)
      .setAlpha(0)
      .setDepth(45);

    this.tweens.add({
      targets: [title, subtitle],
      alpha: 1,
      duration: 850,
      delay: 700,
    });

    // Summary stats
    const elapsedSec = this.defeatData.elapsedSec ?? 0;
    const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
    const secs = String(elapsedSec % 60).padStart(2, '0');
    const stars = this.defeatData.starsRestored ?? 0;
    const gifts = this.defeatData.giftsCollected ?? 0;
    const bossName = this.defeatData.bossName ?? 'FROZEN MONSTER';

    this.add
      .text(
        GAME_WIDTH / 2,
        322,
        `Defeated by ${bossName}  ·  Stars: ${stars}/3  ·  Gifts: ${gifts}/5  ·  Time: ${mins}:${secs}`,
        {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '16px',
          color: COLORS.iceLight,
        }
      )
      .setOrigin(0.5)
      .setDepth(45);

    // Retry & Main Menu buttons
    this.createButton(GAME_WIDTH / 2 - 140, 610, 'RETRY MISSION', 0xf5c451, () => {
      audioManager.stopMusic(150);
      this.scene.start(SCENE_KEYS.GAME);
    });

    this.createButton(GAME_WIDTH / 2 + 140, 610, 'MAIN MENU', 0x76b8f5, () => {
      audioManager.stopMusic(150);
      if (audioManager.settings.musicEnabled) {
        audioManager.startMenuMusic(this);
      }
      this.scene.start(SCENE_KEYS.MENU);
    });

    this.add.existing(fallenSanta);
  }

  createVictoriousBossSprite(x, y) {
    const id = this.defeatData.bossId;
    let key = 'boss_frost_beast';
    let drawFn = drawFrostBeast;
    let texW = 230;
    let texH = 220;

    if (id === 'ice_spinosaurus') {
      key = 'boss_ice_spinosaurus';
      drawFn = drawIceSpinosaurus;
      texW = 290;
      texH = 200;
    } else if (id === 'frozen_sky_dragon') {
      key = 'boss_frozen_sky_dragon';
      drawFn = drawFrozenSkyDragon;
      texW = 320;
      texH = 230;
    }

    ensureBossTexture(this, key, drawFn, texW, texH, 0.44);
    return this.add.image(x, y, key).setScale(1.35).setFlipX(true).setDepth(30);
  }

  createButton(x, y, label, border, onClick) {
    const w = 230;
    const h = 50;
    const c = this.add.container(x, y).setDepth(50);
    const bg = this.add.graphics();
    const draw = (hovered) => {
      bg.clear();
      bg.fillStyle(hovered ? 0x2a1b2e : 0x0d1b30, 0.95);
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
