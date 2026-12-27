import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config.js';
import { audioManager } from '../audio/AudioManager.js';
import { ensureSantaTextures } from '../characters/Santa.js';
import { ensureOggyTextures } from '../characters/Oggy.js';
import { ensureJackTextures } from '../characters/Jack.js';

export function verifyCompletionData(data) {
  if (
    data &&
    data.completed === true &&
    Number(data.bossesDefeated) >= 3 &&
    Number(data.starsRestored) >= 3 &&
    data.centralStarRestored !== false
  ) {
    return true;
  }
  try {
    const raw = window.sessionStorage.getItem('the_last_light_mission_v1');
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    const restoredCount = Object.values(parsed.stars || {}).filter((s) => s.restored).length;
    const defeatedCount = Object.values(parsed.stars || {}).filter((s) => s.bossDefeated).length;
    return Boolean(parsed.centralStarRestored && restoredCount >= 3 && defeatedCount >= 3);
  } catch {
    return false;
  }
}

/**
 * Phase 9 — Final Cinematic & Gift Distribution
 * Guard-protected: cannot be entered unless all 3 boss missions & star restorations are complete.
 */
export class FinalScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.FINAL });
    this.stage = null;
    this.timers = [];
    this.musicTimer = null;
    this.endingData = null;
    this.isSkipping = false;
    this.skipHandler = null;
  }

  init(data) {
    this.endingData = data ?? null;
  }

  create() {
    // Do NOT allow entering the ending before completing all 3 boss missions.
    if (!verifyCompletionData(this.endingData)) {
      this.scene.start(SCENE_KEYS.MENU);
      return;
    }

    this.isSkipping = false;
    this.timers = [];
    ensureSantaTextures(this);
    ensureOggyTextures(this);
    ensureJackTextures(this);

    audioManager.unlock(this);
    audioManager.playHeroVictory();

    this.stage = this.add.container(0, 0).setDepth(5);
    this.flashOverlay = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0xfff3c4, 0)
      .setDepth(50);

    // Soft celebratory snowfall
    this.add
      .particles(0, -16, 'snowflake_soft', {
        x: { min: -40, max: GAME_WIDTH + 40 },
        y: -16,
        lifespan: { min: 7000, max: 11000 },
        speedY: { min: 34, max: 72 },
        speedX: { min: -22, max: 22 },
        scale: { min: 0.14, max: 0.36 },
        alpha: { start: 0.72, end: 0.12 },
        frequency: 110,
      })
      .setDepth(35);

    this.createCinemaHud();
    this.skipHandler = (event) => {
      if (event.code === 'Space') {
        event.preventDefault();
        this.goToEnding();
      }
    };
    this.input.keyboard.on('keydown', this.skipHandler);

    this.cameras.main.fadeIn(500, 255, 240, 190);
    this.runBeat1GoldenWave();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
  }

  createCinemaHud() {
    const barH = 72;
    this.add.rectangle(GAME_WIDTH / 2, barH / 2, GAME_WIDTH, barH, 0x051120, 0.92).setDepth(60);
    this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT - barH / 2, GAME_WIDTH, barH, 0x051120, 0.92)
      .setDepth(60);

    const trim = this.add.graphics().setDepth(61);
    trim.lineStyle(1.5, 0xf5c451, 0.52);
    trim.lineBetween(0, barH, GAME_WIDTH, barH);
    trim.lineBetween(0, GAME_HEIGHT - barH, GAME_WIDTH, GAME_HEIGHT - barH);

    this.chapterText = this.add
      .text(34, barH / 2, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
        letterSpacing: 3,
      })
      .setOrigin(0, 0.5)
      .setDepth(62);

    this.subtitleText = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - barH / 2, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '20px',
        color: '#f5fbff',
        align: 'center',
        wordWrap: { width: 1080 },
      })
      .setOrigin(0.5)
      .setDepth(62);

    const skip = this.add.container(GAME_WIDTH - 118, barH / 2).setDepth(65);
    const bg = this.add.graphics();
    bg.fillStyle(0x143359, 0.92);
    bg.fillRoundedRect(-86, -18, 172, 36, 18);
    bg.lineStyle(1.5, 0xf5c451, 0.85);
    bg.strokeRoundedRect(-86, -18, 172, 36, 18);
    const txt = this.add
      .text(0, 0, '[SPACE] SKIP', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
        letterSpacing: 2,
      })
      .setOrigin(0.5);
    const hit = this.add
      .rectangle(0, 0, 172, 36, 0xffffff, 0)
      .setInteractive({ useHandCursor: true });
    hit.on('pointerdown', () => this.goToEnding());
    skip.add([bg, txt, hit]);
  }

  schedule(ms, fn) {
    const t = this.time.delayedCall(ms, () => {
      if (!this.isSkipping) fn();
    });
    this.timers.push(t);
  }

  setNarration(chapter, text) {
    this.chapterText.setText(chapter);
    this.subtitleText.setText(text).setAlpha(0);
    this.tweens.add({ targets: this.subtitleText, alpha: 1, duration: 380 });
  }

  transition(nextFn) {
    if (this.isSkipping) return;
    this.cameras.main.fadeOut(420, 8, 22, 42);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (this.isSkipping) return;
      this.stage.removeAll(true);
      nextFn();
      this.cameras.main.fadeIn(420, 8, 22, 42);
    });
  }

  spawnFirework(x, y, color = 0xf5c451) {
    const burst = this.add.particles(x, y, 'sparkle_gold', {
      speed: { min: 70, max: 230 },
      angle: { min: 0, max: 360 },
      lifespan: { min: 650, max: 1150 },
      scale: { start: 0.72, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [color, 0xffffff, 0xfff3c4],
      emitting: false,
    });
    burst.setDepth(32);
    this.stage.add(burst);
    burst.explode(26);
  }

  /**
   * Beat 1: Golden light wave neutralizes the chemical corruption across the universe.
   */
  runBeat1GoldenWave() {
    this.setNarration(
      'FINALE I · THE GOLDEN WAVE',
      'Santa awakens the Central Christmas Star — a wave of golden light sweeps across the cosmos!'
    );

    const sky = this.add.graphics();
    sky.fillGradientStyle(0x04122b, 0x04122b, 0x114068, 0x0d2d4e, 1);
    sky.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.stage.add(sky);

    // Lingering green chemical haze that fades away when the wave hits
    const corruption = this.add.rectangle(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      GAME_WIDTH,
      GAME_HEIGHT,
      0x2dff80,
      0.24
    );
    this.stage.add(corruption);

    // Central blazing Christmas Star & Santa activating it
    const starHalo = this.add.circle(GAME_WIDTH / 2, 290, 96, 0xf5c451, 0.36);
    const star = this.add.image(GAME_WIDTH / 2, 290, 'sparkle_gold').setScale(3.9);
    const santa = this.add.sprite(GAME_WIDTH / 2, 470, 'santa_sheet', 0).setScale(2.0);
    this.stage.add([starHalo, star, santa]);
    this.tweens.add({ targets: star, angle: 360, duration: 9000, repeat: -1 });
    this.tweens.add({
      targets: santa,
      y: 458,
      duration: 550,
      yoyo: true,
      repeat: 1,
      ease: 'Sine.easeOut',
    });

    const wave = this.add.circle(GAME_WIDTH / 2, 290, 28, 0xfff3c4, 0.25);
    wave.setStrokeStyle(10, 0xf5c451, 0.95);
    this.stage.add(wave);

    this.tweens.add({
      targets: wave,
      radius: 900,
      alpha: 0,
      duration: 2400,
      ease: 'Cubic.easeOut',
    });

    this.tweens.add({
      targets: corruption,
      alpha: 0,
      duration: 2100,
      ease: 'Sine.easeOut',
    });

    this.schedule(2100, () => {
      this.setNarration(
        'FINALE I · CORRUPTION NEUTRALIZED',
        'Every trace of the forbidden chemical dissolves into harmless, sparkling winter snow.'
      );
      this.spawnFirework(360, 220, 0xff6b72);
      this.spawnFirework(920, 210, 0x76e8ff);
    });

    this.schedule(4600, () => this.transition(() => this.runBeat2VillageAwakens()));
  }

  /**
   * Beat 2: Houses regain color, Christmas tree lights up, fireworks celebrate.
   */
  runBeat2VillageAwakens() {
    this.setNarration(
      'FINALE II · CHRISTMAS RETURNS',
      'Color floods back into the cottages, garlands blaze warm and gold, and the great tree shines!'
    );

    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0a2548, 0x0a2548, 0x1b4b7a, 0x143a62, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    // Bright snowy ground
    bg.fillStyle(0xe2f2ff, 0.9);
    bg.fillEllipse(GAME_WIDTH / 2, 680, 1600, 260);
    this.stage.add(bg);

    // Frozen houses that regain their warm festive colours + twinkling Christmas lights
    const houseColors = [0xa82838, 0x266b52, 0x9c5528, 0x2c5c8a];
    const bulbPalette = [0xff5e6c, 0xf5c451, 0x5be3ff, 0x7dffb0];
    [230, 410, 870, 1050].forEach((hx, i) => {
      const frozenHouse = this.add.graphics();
      frozenHouse.fillStyle(0x2a4058, 1);
      frozenHouse.fillRect(hx - 42, 470, 84, 58);
      frozenHouse.fillStyle(0x3a5875, 1);
      frozenHouse.fillTriangle(hx - 54, 474, hx, 424, hx + 54, 474);

      const warmHouse = this.add.graphics().setAlpha(0);
      warmHouse.fillStyle(0x4c2d23, 1);
      warmHouse.fillRect(hx - 42, 470, 84, 58);
      warmHouse.fillStyle(houseColors[i], 1);
      warmHouse.fillTriangle(hx - 54, 474, hx, 424, hx + 54, 474);
      warmHouse.lineStyle(4, 0xffffff, 0.9);
      warmHouse.lineBetween(hx - 50, 472, hx, 426);
      warmHouse.lineBetween(hx, 426, hx + 50, 472);

      const win = this.add.rectangle(hx, 498, 22, 20, 0xffd778, 1).setAlpha(0);
      this.stage.add([frozenHouse, warmHouse, win]);

      this.tweens.add({
        targets: [warmHouse, win],
        alpha: 1,
        duration: 1100,
        delay: 250 + i * 180,
        ease: 'Sine.easeOut',
      });

      // Roofline Christmas lights
      for (let b = -2; b <= 2; b += 1) {
        const lx = hx + b * 18;
        const ly = 472 - (2 - Math.abs(b)) * 8;
        const light = this.add
          .circle(lx, ly, 4, bulbPalette[(i + b + 4) % bulbPalette.length], 0)
          .setDepth(18);
        this.stage.add(light);
        this.tweens.add({
          targets: light,
          alpha: { from: 0.45, to: 1 },
          duration: 380 + Math.abs(b) * 70,
          delay: 600 + i * 150,
          yoyo: true,
          repeat: -1,
        });
      }
    });

    // Radiant decorated Central Christmas Tree
    const tree = this.add.graphics();
    const tx = GAME_WIDTH / 2;
    tree.fillStyle(0x4c2d20, 1);
    tree.fillRect(tx - 16, 496, 32, 40);
    [
      [340, 118, 505],
      [285, 92, 435],
      [230, 68, 370],
    ].forEach(([topY, halfW, botY]) => {
      tree.fillStyle(0x166b4e, 1);
      tree.fillTriangle(tx, topY, tx - halfW, botY, tx + halfW, botY);
    });
    this.stage.add(tree);

    const bulbColors = [0xff5e6c, 0xf5c451, 0x5be3ff, 0x7dffb0];
    for (let i = 0; i < 16; i += 1) {
      const by = Phaser.Math.Between(270, 485);
      const spread = (by - 230) * 0.36;
      const bx = tx + Phaser.Math.Between(-spread, spread);
      const b = this.add.circle(bx, by, 6, bulbColors[i % bulbColors.length], 0.96);
      this.stage.add(b);
      this.tweens.add({
        targets: b,
        alpha: { from: 0.55, to: 1 },
        scale: { from: 0.85, to: 1.25 },
        duration: 420 + i * 40,
        yoyo: true,
        repeat: -1,
      });
    }

    const starTop = this.add.image(tx, 222, 'sparkle_gold').setScale(2.1);
    this.stage.add(starTop);
    this.tweens.add({ targets: starTop, angle: 360, duration: 8000, repeat: -1 });

    // Fireworks across the sky
    [
      [280, 180, 0xf5c451, 300],
      [1000, 170, 0xff6b72, 950],
      [480, 150, 0x76e8ff, 1600],
      [820, 165, 0x7dffb0, 2200],
    ].forEach(([fx, fy, color, delay]) => {
      this.schedule(delay, () => this.spawnFirework(fx, fy, color));
    });

    this.schedule(4600, () => this.transition(() => this.runBeat3CelebrationAndFarewell()));
  }

  /**
   * Beat 3: Santa, Oggy, and Jack celebrate together, then Oggy & Jack return home.
   */
  runBeat3CelebrationAndFarewell() {
    this.setNarration(
      'FINALE III · HEROES OF WINTER',
      'Santa celebrates with Oggy and Jack beneath the glowing lights—their courage saved Christmas!'
    );

    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0b2548, 0x0b2548, 0x194774, 0x0e2a4a, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    bg.fillStyle(0xe5f4ff, 0.9);
    bg.fillEllipse(GAME_WIDTH / 2, 665, 1600, 240);
    this.stage.add(bg);

    const santa = this.add.sprite(GAME_WIDTH / 2, 482, 'santa_sheet', 0).setScale(2.1);
    const oggy = this.add.sprite(GAME_WIDTH / 2 - 155, 496, 'oggy_companion_sheet', 0).setScale(2.1);
    const jackVehicle = this.add
      .sprite(GAME_WIDTH / 2 + 235, 504, 'jack_vehicle_sheet', 0)
      .setScale(1.85);
    const jack = this.add
      .sprite(GAME_WIDTH / 2 + 125, 494, 'jack_vehicle_sheet', 0)
      .setScale(1.25)
      .setTint(0xa8f5ff);
    this.stage.add([santa, oggy, jackVehicle, jack]);

    // Camera zoom-out to reveal the entire celebrating team
    this.cameras.main.zoomTo(0.9, 1400, 'Sine.easeInOut');

    // Joyful celebration bounce (Santa celebrates, Oggy jumps, Jack hops out beside vehicle)
    [santa, oggy, jack].forEach((char, i) => {
      this.tweens.add({
        targets: char,
        y: char.y - (i === 1 ? 26 : 18),
        duration: 340,
        delay: i * 100,
        yoyo: true,
        repeat: 4,
        ease: 'Quad.easeOut',
      });
    });

    // Golden particles & celebratory confetti
    const confettiColors = [0xf5c451, 0xff5e6c, 0x5be3ff, 0x7dffb0, 0xd88cff];
    for (let c = 0; c < 38; c += 1) {
      const conf = this.add
        .rectangle(
          Phaser.Math.Between(180, GAME_WIDTH - 180),
          Phaser.Math.Between(80, 200),
          8,
          5,
          confettiColors[c % confettiColors.length]
        )
        .setDepth(33);
      this.stage.add(conf);
      this.tweens.add({
        targets: conf,
        y: Phaser.Math.Between(460, 620),
        x: conf.x + Phaser.Math.Between(-90, 90),
        angle: Phaser.Math.Between(180, 720),
        alpha: { from: 1, to: 0.15 },
        duration: Phaser.Math.Between(1800, 3200),
        ease: 'Sine.easeIn',
      });
    }

    this.spawnFirework(GAME_WIDTH / 2 - 220, 200, 0xf5c451);
    this.spawnFirework(GAME_WIDTH / 2 + 220, 195, 0x76e8ff);

    this.schedule(2400, () => {
      this.setNarration(
        'FINALE III · A FOND FAREWELL',
        'With smiles and waves, Oggy and Jack head home—leaving Santa ready for his favorite duty.'
      );
      this.cameras.main.zoomTo(1, 900, 'Sine.easeOut');
      this.tweens.add({ targets: oggy, x: -120, duration: 2000, ease: 'Sine.easeIn' });
      this.tweens.add({ targets: [jack, jackVehicle], x: GAME_WIDTH + 180, duration: 2000, ease: 'Sine.easeIn' });
    });

    this.schedule(4800, () => this.transition(() => this.runBeat4SleighAndGifts()));
  }

  /**
   * Beat 4: Santa prepares his sleigh, collects presents, and distributes gifts to village homes!
   */
  runBeat4SleighAndGifts() {
    this.setNarration(
      'FINALE IV · GIFTS FOR EVERY HOME',
      'Santa fills his sleigh with bright presents and soars across the moonlit Christmas village!'
    );

    const bg = this.add.graphics();
    bg.fillGradientStyle(0x061936, 0x061936, 0x153e6c, 0x0c284a, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Big bright full moon
    bg.fillStyle(0xfff7dc, 0.94);
    bg.fillCircle(240, 195, 58);

    // Sleeping joyful village silhouette with glowing amber windows
    bg.fillStyle(0x091d36, 1);
    bg.fillEllipse(GAME_WIDTH / 2, 680, 1600, 250);
    const roofs = [220, 440, 640, 860, 1060];
    roofs.forEach((rx) => {
      bg.fillStyle(0x16314f, 1);
      bg.fillRect(rx - 38, 496, 76, 48);
      bg.fillStyle(0x8f2232, 1);
      bg.fillTriangle(rx - 48, 498, rx, 456, rx + 48, 498);
      bg.fillStyle(0xffd778, 0.96);
      bg.fillRect(rx - 12, 512, 24, 20);
    });
    this.stage.add(bg);

    // Santa's sleigh preparing on the snowbank & collecting presents before takeoff
    const giftColors = [0xff5e6c, 0x36e6ff, 0xf5c451, 0x7dffb0, 0xd88cff];
    const sleigh = this.add.container(140, 488);
    const sg = this.add.graphics();
    // Golden runners
    sg.lineStyle(4, 0xf5c451, 1);
    sg.lineBetween(-52, 24, 52, 24);
    // Crimson sleigh body
    sg.fillStyle(0xb92234, 1);
    sg.fillRoundedRect(-44, -10, 86, 30, 10);
    // Pile of colorful presents inside
    sg.fillStyle(0x36c7ff, 1);
    sg.fillRect(-34, -28, 22, 20);
    sg.fillStyle(0x4dff9e, 1);
    sg.fillRect(-10, -34, 20, 26);
    sg.fillStyle(0xf5c451, 1);
    sg.fillRect(10, -24, 18, 16);
    const rider = this.add.sprite(24, -14, 'santa_sheet', 0).setScale(0.95);
    sleigh.add([sg, rider]);
    this.stage.add(sleigh);

    // Presents gathered into the sleigh before it launches into the sky
    [0, 1, 2].forEach((idx) => {
      const box = this.add
        .rectangle(64 + idx * 18, 504, 18, 16, giftColors[idx])
        .setStrokeStyle(2, 0xfff3c4, 1);
      this.stage.add(box);
      this.tweens.add({
        targets: box,
        x: 128 + idx * 8,
        y: 468,
        alpha: 0,
        duration: 650,
        delay: 150 + idx * 130,
        ease: 'Back.easeIn',
      });
    });

    // Sleigh launches into the night sky and glides smoothly over the village
    this.tweens.add({
      targets: sleigh,
      x: GAME_WIDTH + 160,
      y: 215,
      delay: 900,
      duration: 4600,
      ease: 'Sine.easeInOut',
    });

    // Drop glowing gift boxes down onto every cottage along the flight path!
    roofs.forEach((rx, i) => {
      this.schedule(1450 + i * 680, () => {
        const gift = this.add
          .rectangle(rx, 240, 20, 18, giftColors[i % giftColors.length])
          .setStrokeStyle(2, 0xfff3c4, 1)
          .setDepth(24);
        this.stage.add(gift);

        this.tweens.add({
          targets: gift,
          y: 472,
          angle: 360,
          duration: 620,
          ease: 'Quad.easeIn',
          onComplete: () => {
            this.spawnFirework(rx, 466, giftColors[i % giftColors.length]);
            // Cheerful child silhouette waving at the glowing house
            const child = this.add.circle(rx + 26, 530, 6, 0xffe4b5, 1).setDepth(25);
            const cheer = this.add
              .text(rx, 444, '★', { fontSize: '18px', color: '#fff3c4' })
              .setOrigin(0.5)
              .setDepth(26);
            this.stage.add([child, cheer]);
            this.tweens.add({
              targets: [child, cheer],
              y: '-=12',
              duration: 360,
              yoyo: true,
              repeat: 2,
            });
          },
        });
      });
    });

    this.schedule(6100, () => this.goToEnding());
  }

  goToEnding() {
    if (this.isSkipping) return;
    this.isSkipping = true;
    this.cancelTimers();
    this.cameras.main.fadeOut(480, 255, 240, 195);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(SCENE_KEYS.ENDING, this.endingData);
    });
  }

  cancelTimers() {
    this.timers.forEach((t) => t && t.remove(false));
    this.timers = [];
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  cleanup() {
    this.cancelTimers();
    if (this.skipHandler && this.input?.keyboard) {
      this.input.keyboard.off('keydown', this.skipHandler);
      this.skipHandler = null;
    }
  }
}
