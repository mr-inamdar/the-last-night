import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config.js';
import { audioManager } from '../audio/AudioManager.js';

/**
 * Target scene reached after IntroScene finishes or is skipped.
 * Sets up the bridge into Phase 3 (Santa character and movement).
 */
export class StoryScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.STORY });
    this.buttons = [];
    this.selectedIndex = 0;
    this.isTransitioning = false;
    this.onKeyDown = null;
  }

  create() {
    this.buttons = [];
    this.selectedIndex = 0;
    this.isTransitioning = false;
    this.cameras.main.fadeIn(550, 4, 13, 29);

    const bg = this.add.graphics();
    bg.fillGradientStyle(0x040d1d, 0x040d1d, 0x0e2a4d, 0x091f3b, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Gentle snow drift
    this.add.particles(0, -16, 'snowflake_soft', {
      x: { min: -40, max: GAME_WIDTH + 40 },
      y: -16,
      lifespan: { min: 8000, max: 13000 },
      speedY: { min: 34, max: 72 },
      speedX: { min: -24, max: 20 },
      scale: { min: 0.14, max: 0.34 },
      alpha: { start: 0.55, end: 0.08 },
      frequency: 140,
    });

    // Fading ember of the Christmas Star
    const halo = this.add.circle(GAME_WIDTH / 2, 168, 72, 0xf5c451, 0.16);
    const star = this.add.image(GAME_WIDTH / 2, 168, 'sparkle_gold').setScale(2.1);
    this.tweens.add({
      targets: star,
      angle: 360,
      duration: 14000,
      repeat: -1,
    });
    this.tweens.add({
      targets: [halo, star],
      alpha: { from: 0.55, to: 1 },
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .text(GAME_WIDTH / 2, 266, 'CHAPTER I · A WORLD IN FROST', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '36px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
        letterSpacing: 4,
        stroke: '#041020',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    this.add
      .text(
        GAME_WIDTH / 2,
        376,
        'The Frost Beast, Ice Spinosaurus, and Frozen Sky Dragon have dimmed\nthe Christmas Star and frozen the North Pole.\n\nOnly Santa—joined soon by Oggy and Jack—can gather the lost shards\nand restore the Last Light.',
        {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '20px',
          color: COLORS.iceLight,
          align: 'center',
          lineSpacing: 10,
        }
      )
      .setOrigin(0.5);

    this.createActionButton(
      GAME_WIDTH / 2,
      512,
      'BEGIN ADVENTURE',
      () => {
        this.transitionTo(SCENE_KEYS.GAME);
      },
      0xf5c451
    );
    this.createActionButton(GAME_WIDTH / 2 - 140, 582, 'REPLAY CINEMATIC', () => {
      this.transitionTo(SCENE_KEYS.INTRO);
    });
    this.createActionButton(GAME_WIDTH / 2 + 140, 582, 'MAIN MENU', () => {
      this.transitionTo(SCENE_KEYS.MENU);
    });

    this.setSelectedButton(0);
    this.setupKeyboardNavigation();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.onKeyDown && this.input?.keyboard) {
        this.input.keyboard.off('keydown', this.onKeyDown);
      }
      this.onKeyDown = null;
    });
  }

  setupKeyboardNavigation() {
    this.onKeyDown = (event) => {
      if (this.isTransitioning || this.buttons.length === 0) return;

      if (
        event.code === 'ArrowUp' ||
        event.code === 'KeyW' ||
        event.code === 'ArrowLeft' ||
        event.code === 'KeyA'
      ) {
        event.preventDefault();
        audioManager.unlock(this);
        this.setSelectedButton(this.selectedIndex - 1, true);
      } else if (
        event.code === 'ArrowDown' ||
        event.code === 'KeyS' ||
        event.code === 'ArrowRight' ||
        event.code === 'KeyD'
      ) {
        event.preventDefault();
        audioManager.unlock(this);
        this.setSelectedButton(this.selectedIndex + 1, true);
      } else if (event.code === 'Enter' || event.code === 'Space') {
        event.preventDefault();
        audioManager.unlock(this);
        audioManager.playClick();
        const active = this.buttons[this.selectedIndex];
        if (active) active.onClick();
      }
    };
    this.input.keyboard.on('keydown', this.onKeyDown);
  }

  setSelectedButton(index, playSfx = false) {
    if (this.buttons.length === 0) return;
    const wrapped = (index + this.buttons.length) % this.buttons.length;
    if (playSfx && wrapped !== this.selectedIndex) {
      audioManager.playHover();
    }
    this.selectedIndex = wrapped;
    this.buttons.forEach((btn, i) => {
      const active = i === this.selectedIndex;
      btn.draw(active);
      this.tweens.killTweensOf(btn.container);
      this.tweens.add({ targets: btn.container, scale: active ? 1.05 : 1, duration: 120 });
    });
  }

  createActionButton(x, y, label, onClick, borderColor = 0x76b8f5) {
    const width = 236;
    const height = 48;
    const container = this.add.container(x, y);
    const bg = this.add.graphics();
    const draw = (hovered) => {
      bg.clear();
      bg.fillStyle(hovered ? 0x204a78 : 0x0d2647, 0.94);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, 12);
      bg.lineStyle(2, hovered ? 0xfff3c4 : borderColor, 0.9);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, 12);
    };
    draw(false);

    const text = this.add
      .text(0, 0, label, {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#f4f9ff',
        letterSpacing: 2,
      })
      .setOrigin(0.5);

    const btnIndex = this.buttons.length;
    this.buttons.push({ container, draw, onClick });

    const hit = this.add
      .rectangle(0, 0, width, height, 0xffffff, 0)
      .setInteractive({ useHandCursor: true });
    hit.on('pointerover', () => {
      this.setSelectedButton(btnIndex, true);
    });
    hit.on('pointerout', () => {
      if (this.selectedIndex !== btnIndex) {
        draw(false);
        this.tweens.add({ targets: container, scale: 1, duration: 120 });
      }
    });
    hit.on('pointerdown', () => {
      if (this.isTransitioning) return;
      audioManager.unlock(this);
      audioManager.playClick();
      onClick();
    });

    container.add([bg, text, hit]);
  }

  transitionTo(sceneKey) {
    if (this.isTransitioning) return;
    this.isTransitioning = true;
    this.cameras.main.fadeOut(380, 4, 13, 29);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(sceneKey);
    });
  }
}
