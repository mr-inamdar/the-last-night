import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config.js';
import { audioManager } from '../audio/AudioManager.js';
import {
  drawAbandonedLabExterior,
  drawLabInterior,
  drawOrdinarySnowCreature,
  drawFrostBeast,
  drawOrdinarySpinosaurus,
  drawIceSpinosaurus,
  drawOrdinaryDragon,
  drawFrozenSkyDragon,
} from '../graphics/CreatureArt.js';

/**
 * Phase 2 — Opening Cinematic: Chemical Evolution
 * A 7-scene dramatic sequence explaining how three ordinary creatures
 * transform into the Frost Beast, Ice Spinosaurus, and Frozen Sky Dragon.
 * Press SPACE at any time to skip directly to StoryScene.
 */
export class IntroScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.INTRO });
    this.stage = null;
    this.activeTimers = [];
    this.isSkipping = false;
    this.isFinished = false;
    this.currentSubtitleTween = null;
    this.skipKeyHandler = null;
  }

  create() {
    this.isSkipping = false;
    this.isFinished = false;
    this.activeTimers = [];

    // Ensure background audio context is unlocked cleanly.
    audioManager.unlock(this);

    // Master stage container cleared between cinematic beats.
    this.stage = this.add.container(0, 0).setDepth(5);

    // Global overlay layers for flashes, lightning, snow, letterbox bars & subtitles.
    this.lightningLayer = this.add.graphics().setDepth(45);
    this.flashOverlay = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0xffffff, 0)
      .setDepth(50);

    this.createCinemaHud();
    this.bindSkipControls();

    // Subtle snow emitter running throughout the cinematic.
    this.snowEmitter = this.add
      .particles(0, -16, 'snowflake_soft', {
        x: { min: -40, max: GAME_WIDTH + 40 },
        y: -16,
        lifespan: { min: 7000, max: 11000 },
        speedY: { min: 48, max: 96 },
        speedX: { min: -48, max: 18 },
        scale: { min: 0.14, max: 0.36 },
        alpha: { start: 0.6, end: 0.1 },
        frequency: 130,
        quantity: 1,
      })
      .setDepth(35);

    this.cameras.main.fadeIn(500, 0, 0, 0);

    // Kick off Scene 1 of the 7-scene cinematic.
    this.runScene1LabExterior();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanup();
    });
  }

  createCinemaHud() {
    const barH = 74;
    // Top & bottom cinema letterbox bars.
    this.add
      .rectangle(GAME_WIDTH / 2, barH / 2, GAME_WIDTH, barH, 0x02060e, 0.96)
      .setDepth(60);
    this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT - barH / 2, GAME_WIDTH, barH, 0x02060e, 0.96)
      .setDepth(60);

    // Thin frosty accent trim lines.
    const trim = this.add.graphics().setDepth(61);
    trim.lineStyle(1, 0x4fd1ff, 0.32);
    trim.lineBetween(0, barH, GAME_WIDTH, barH);
    trim.lineBetween(0, GAME_HEIGHT - barH, GAME_WIDTH, GAME_HEIGHT - barH);

    // Top-left scene chapter label.
    this.chapterText = this.add
      .text(34, barH / 2, 'SCENE I · THE ABANDONED LAB', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#6fffa7',
        letterSpacing: 3,
      })
      .setOrigin(0, 0.5)
      .setDepth(62);

    // Bottom subtitle narration bar.
    this.subtitleText = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - barH / 2, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '20px',
        color: '#f0f7ff',
        align: 'center',
        wordWrap: { width: 1080 },
      })
      .setOrigin(0.5)
      .setDepth(62);

    // Top-right skip button (clickable or press SPACE).
    const skipContainer = this.add.container(GAME_WIDTH - 118, barH / 2).setDepth(65);
    const skipBg = this.add.graphics();
    const drawSkip = (hovered) => {
      skipBg.clear();
      skipBg.fillStyle(hovered ? 0x1e4a75 : 0x0b2038, 0.92);
      skipBg.fillRoundedRect(-86, -18, 172, 36, 18);
      skipBg.lineStyle(1.5, hovered ? 0xfff3c4 : 0x6cb5f5, 0.85);
      skipBg.strokeRoundedRect(-86, -18, 172, 36, 18);
    };
    drawSkip(false);

    const skipLabel = this.add
      .text(0, 0, '[SPACE] SKIP', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: COLORS.iceLight,
        letterSpacing: 2,
      })
      .setOrigin(0.5);

    const skipHit = this.add
      .rectangle(0, 0, 172, 36, 0xffffff, 0)
      .setInteractive({ useHandCursor: true });

    skipHit.on('pointerover', () => drawSkip(true));
    skipHit.on('pointerout', () => drawSkip(false));
    skipHit.on('pointerdown', () => this.skipToStory());

    skipContainer.add([skipBg, skipLabel, skipHit]);
  }

  bindSkipControls() {
    this.skipKeyHandler = (event) => {
      if (event.code === 'Space' || event.code === 'Enter' || event.code === 'Escape') {
        event.preventDefault();
        this.skipToStory();
      }
    };
    this.input.keyboard.on('keydown', this.skipKeyHandler);
  }

  schedule(delayMs, callback) {
    const event = this.time.delayedCall(delayMs, () => {
      if (!this.isSkipping && !this.isFinished) {
        callback();
      }
    });
    this.activeTimers.push(event);
    return event;
  }

  clearStage() {
    this.stage.removeAll(true);
    this.lightningLayer.clear();
  }

  transitionToBeat(nextBeatFn, fadeMs = 380) {
    if (this.isSkipping || this.isFinished) return;
    this.cameras.main.fadeOut(fadeMs, 2, 6, 14);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (this.isSkipping || this.isFinished) return;
      this.clearStage();
      nextBeatFn();
      this.cameras.main.fadeIn(fadeMs, 2, 6, 14);
    });
  }

  setNarration(chapter, text) {
    this.chapterText.setText(chapter);
    if (this.currentSubtitleTween) {
      this.currentSubtitleTween.stop();
    }
    this.subtitleText.setText(text);
    this.subtitleText.setAlpha(0);
    this.currentSubtitleTween = this.tweens.add({
      targets: this.subtitleText,
      alpha: 1,
      duration: 420,
      ease: 'Sine.easeOut',
    });
  }

  triggerFlash(color = 0xffffff, alpha = 0.78, duration = 260) {
    this.flashOverlay.setFillStyle(color, alpha);
    this.flashOverlay.setAlpha(1);
    this.tweens.add({
      targets: this.flashOverlay,
      alpha: 0,
      duration,
      ease: 'Cubic.easeOut',
    });
  }

  drawLightningBolt(startX, startY, endX, endY, color = 0x8effbf, width = 4) {
    this.lightningLayer.clear();
    const drawBranch = (x1, y1, x2, y2, thickness, depth) => {
      const segments = depth === 0 ? 9 : 4;
      this.lightningLayer.lineStyle(thickness, color, 0.96);
      this.lightningLayer.beginPath();
      this.lightningLayer.moveTo(x1, y1);
      for (let i = 1; i < segments; i += 1) {
        const t = i / segments;
        const jitter = (depth === 0 ? 46 : 22) * (1 - t * 0.35);
        const px = Phaser.Math.Linear(x1, x2, t) + Phaser.Math.Between(-jitter, jitter);
        const py = Phaser.Math.Linear(y1, y2, t) + Phaser.Math.Between(-12, 12);
        this.lightningLayer.lineTo(px, py);
        if (depth === 0 && i % 3 === 0) {
          drawBranch(
            px,
            py,
            px + Phaser.Math.Between(-110, 110),
            py + Phaser.Math.Between(60, 120),
            thickness * 0.5,
            1
          );
        }
      }
      this.lightningLayer.lineTo(x2, y2);
      this.lightningLayer.strokePath();
    };

    // Soft bright core + outer colored arc
    drawBranch(startX, startY, endX, endY, width + 3, 0);
    this.playSynthCinematic('thunder');

    this.schedule(130, () => {
      this.lightningLayer.clear();
    });
  }

  spawnChemicalSmoke(x, y, tint = 0x2dff80, count = 18) {
    const emitter = this.add.particles(x, y, 'snowflake_soft', {
      x: { min: -70, max: 70 },
      y: { min: -16, max: 16 },
      lifespan: { min: 1400, max: 2600 },
      speedY: { min: -90, max: -28 },
      speedX: { min: -48, max: 48 },
      scale: { start: 0.7, end: 2.3 },
      alpha: { start: 0.42, end: 0 },
      tint,
      emitting: false,
    });
    emitter.setDepth(28);
    this.stage.add(emitter);
    emitter.explode(count);
  }

  spawnMutationBurst(x, y, color = 0x3eff8d) {
    const burst = this.add.particles(x, y, 'sparkle_gold', {
      speed: { min: 110, max: 360 },
      angle: { min: 0, max: 360 },
      lifespan: { min: 650, max: 1200 },
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [color, 0x82f5ff, 0xffffff],
      emitting: false,
    });
    burst.setDepth(32);
    this.stage.add(burst);
    burst.explode(36);
  }

  playSynthCinematic(kind) {
    if (!audioManager.settings.sfxEnabled) return;
    const ctx = audioManager.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    if (kind === 'thunder' || kind === 'rumble') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(kind === 'thunder' ? 115 : 68, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.55);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(220, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.24, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(audioManager.sfxGain);
      osc.start(now);
      osc.stop(now + 0.62);
    } else if (kind === 'evolve') {
      [220, 329.63, 440, 659.25].forEach((freq, idx) => {
        const start = now + idx * 0.05;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.35, start + 0.42);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.18, start + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.48);
        osc.connect(gain);
        gain.connect(audioManager.sfxGain);
        osc.start(start);
        osc.stop(start + 0.5);
      });
    } else if (kind === 'freeze') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(196, now + 0.9);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.22, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      osc.connect(gain);
      gain.connect(audioManager.sfxGain);
      osc.start(now);
      osc.stop(now + 1.0);
    }
  }

  /**
   * SCENE 1: Abandoned laboratory at night near the North Pole.
   */
  runScene1LabExterior() {
    this.setNarration(
      'SCENE I · THE ABANDONED LABORATORY',
      'Far beyond the Christmas village, an abandoned laboratory hides inside the frozen peaks...'
    );

    const lab = this.add.graphics();
    drawAbandonedLabExterior(lab, GAME_WIDTH, GAME_HEIGHT);
    this.stage.add(lab);

    // Blinking rooftop beacon
    const beacon = this.add.circle(GAME_WIDTH / 2 + 196, 170, 8, 0x3dff88, 0.95);
    const beaconGlow = this.add.circle(GAME_WIDTH / 2 + 196, 170, 28, 0x3dff88, 0.25);
    this.stage.add([beaconGlow, beacon]);
    this.tweens.add({
      targets: [beacon, beaconGlow],
      alpha: 0.15,
      duration: 650,
      yoyo: true,
      repeat: -1,
    });

    // Subtle slow push-in toward the glowing lab
    this.stage.setScale(1);
    this.stage.setPosition(0, 0);
    this.tweens.add({
      targets: this.stage,
      scale: 1.07,
      x: -GAME_WIDTH * 0.035,
      y: -GAME_HEIGHT * 0.035,
      duration: 4600,
      ease: 'Sine.easeInOut',
    });

    this.schedule(2100, () => {
      this.drawLightningBolt(660, 0, 620, 270, 0x76ffaa, 4);
      this.triggerFlash(0xa8ffc9, 0.42, 220);
      this.cameras.main.shake(180, 0.004);
      this.spawnChemicalSmoke(GAME_WIDTH / 2, 275, 0x2dff80, 14);
    });

    this.schedule(4800, () => {
      this.stage.setScale(1).setPosition(0, 0);
      this.transitionToBeat(() => this.runScene2ChemicalVats());
    });
  }

  /**
   * SCENE 2: Chemical containers & mysterious green glowing liquid.
   */
  runScene2ChemicalVats() {
    this.setNarration(
      'SCENE II · THE FORBIDDEN FORMULA',
      'Inside, three sealed vats hummed with a volatile green chemical never meant to wake.'
    );

    const interior = this.add.graphics();
    drawLabInterior(interior, GAME_WIDTH, GAME_HEIGHT);
    this.stage.add(interior);

    // Rising glowing bubbles in each of the three vats
    [310, 640, 970].forEach((vx) => {
      const bubbles = this.add.particles(vx, 480, 'snowflake_soft', {
        x: { min: -58, max: 58 },
        y: 0,
        lifespan: { min: 1400, max: 2200 },
        speedY: { min: -120, max: -65 },
        scale: { min: 0.22, max: 0.48 },
        alpha: { start: 0.85, end: 0.1 },
        tint: [0x6fffa7, 0xb8ffd6],
        frequency: 190,
      });
      this.stage.add(bubbles);
    });

    // Flickering warning pulse across the chamber
    const greenOverlay = this.add.rectangle(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      GAME_WIDTH,
      GAME_HEIGHT,
      0x20ff74,
      0.08
    );
    this.stage.add(greenOverlay);
    this.tweens.add({
      targets: greenOverlay,
      alpha: { from: 0.04, to: 0.18 },
      duration: 520,
      yoyo: true,
      repeat: -1,
    });

    this.schedule(2100, () => {
      this.setNarration(
        'SCENE II · CONTAINMENT BREACH',
        'One surge of lightning shattered the valves—and the mutation began.'
      );
      this.drawLightningBolt(640, 74, 640, 320, 0x9effc8, 5);
      this.triggerFlash(0x6aff9e, 0.55, 280);
      this.cameras.main.shake(260, 0.008);
      this.spawnChemicalSmoke(310, 260, 0x38ff86, 14);
      this.spawnChemicalSmoke(640, 260, 0x38ff86, 18);
      this.spawnChemicalSmoke(970, 260, 0x38ff86, 14);
    });

    this.schedule(5000, () => {
      this.transitionToBeat(() =>
        this.runEvolutionSequence({
          chapter: 'SCENE III · EVOLUTION I',
          beforeText: 'An ordinary snow creature wandered too close to the leaking mist...',
          afterText: 'The chemical warped its gentle body into the relentless FROST BEAST.',
          monsterName: 'FROST BEAST',
          accent: 0x36ffaa,
          drawBefore: drawOrdinarySnowCreature,
          drawAfter: drawFrostBeast,
          next: () =>
            this.runEvolutionSequence({
              chapter: 'SCENE IV · EVOLUTION II',
              beforeText: 'Beneath the ice, a dormant Spinosaurus absorbed the glowing runoff...',
              afterText: 'Its spine erupted in jagged ice—the ICE SPINOSAURUS had awakened.',
              monsterName: 'ICE SPINOSAURUS',
              accent: 0x36e6ff,
              drawBefore: drawOrdinarySpinosaurus,
              drawAfter: drawIceSpinosaurus,
              next: () =>
                this.runEvolutionSequence({
                  chapter: 'SCENE V · EVOLUTION III',
                  beforeText: 'A lone flying dragon swept past the shattered skylight...',
                  afterText: 'Emerald lightning struck its wings, forging the FROZEN SKY DRAGON.',
                  monsterName: 'FROZEN SKY DRAGON',
                  accent: 0x52b8ff,
                  drawBefore: drawOrdinaryDragon,
                  drawAfter: drawFrozenSkyDragon,
                  next: () => this.runScene6HeroShowcase(),
                }),
            }),
        })
      );
    });
  }

  /**
   * Reusable evolution sequence for Scenes 3, 4, and 5.
   */
  runEvolutionSequence({
    chapter,
    beforeText,
    afterText,
    monsterName,
    accent,
    drawBefore,
    drawAfter,
    next,
  }) {
    this.setNarration(chapter, beforeText);

    // Dramatic dark spotlight chamber
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x040b18, 0x040b18, 0x0a2538, 0x051120, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    // Floor pedestal glow
    bg.fillStyle(0x28ff78, 0.14);
    bg.fillEllipse(GAME_WIDTH / 2, 505, 420, 56);
    bg.lineStyle(2, accent, 0.45);
    bg.strokeEllipse(GAME_WIDTH / 2, 505, 420, 56);
    this.stage.add(bg);

    const cx = GAME_WIDTH / 2;
    const cy = 365;

    const halo = this.add.circle(cx, cy, 170, 0x2dff80, 0.08);
    this.stage.add(halo);

    // Ordinary creature
    const beforeG = this.add.graphics();
    drawBefore(beforeG);
    beforeG.setPosition(cx, cy);
    this.stage.add(beforeG);

    this.tweens.add({
      targets: beforeG,
      y: cy - 8,
      duration: 950,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Evolved monster (hidden until mutation strike)
    const afterG = this.add.graphics();
    drawAfter(afterG);
    afterG.setPosition(cx, cy - 10).setScale(0.6).setAlpha(0);
    this.stage.add(afterG);

    // Rising green vapor intensifies before transformation
    this.schedule(1500, () => {
      this.spawnChemicalSmoke(cx, cy + 80, 0x35ff82, 22);
      this.tweens.add({
        targets: halo,
        scale: 1.55,
        alpha: 0.28,
        duration: 950,
        ease: 'Cubic.easeIn',
      });
      this.playSynthCinematic('rumble');
      this.cameras.main.shake(650, 0.005);
    });

    // Lightning strike & mutation burst!
    this.schedule(2500, () => {
      this.drawLightningBolt(cx + Phaser.Math.Between(-80, 80), 74, cx, cy - 20, 0x8dffbf, 5);
      this.triggerFlash(0xffffff, 0.9, 360);
      this.cameras.main.shake(420, 0.015);
      this.spawnMutationBurst(cx, cy, accent);
      this.spawnChemicalSmoke(cx, cy + 40, accent, 20);
      this.playSynthCinematic('evolve');

      this.tweens.add({
        targets: beforeG,
        alpha: 0,
        scale: 1.45,
        duration: 240,
      });

      this.tweens.add({
        targets: afterG,
        alpha: 1,
        scale: 1.08,
        duration: 420,
        ease: 'Back.easeOut',
      });

      // Monster name banner
      const badge = this.add
        .text(cx, 128, monsterName, {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '36px',
          fontStyle: 'bold',
          color: COLORS.goldLight,
          letterSpacing: 6,
          stroke: '#04111f',
          strokeThickness: 6,
        })
        .setOrigin(0.5)
        .setAlpha(0)
        .setScale(0.88);
      this.stage.add(badge);
      this.tweens.add({
        targets: badge,
        alpha: 1,
        scale: 1,
        duration: 380,
        ease: 'Cubic.easeOut',
      });

      this.setNarration(chapter, afterText);
    });

    this.schedule(5600, () => {
      this.transitionToBeat(next);
    });
  }

  /**
   * SCENE 6: All three monsters in dramatic individual introduction shots.
   */
  runScene6HeroShowcase() {
    const cards = [
      {
        chapter: 'SCENE VI · MONSTER I OF III',
        name: 'FROST BEAST',
        tagline: 'Breaker of the Frozen Woods',
        subtitle: 'I. The Frost Beast — born of brute force and toxic ice.',
        tint: 0x36ffaa,
        draw: drawFrostBeast,
      },
      {
        chapter: 'SCENE VI · MONSTER II OF III',
        name: 'ICE SPINOSAURUS',
        tagline: 'Tyrant of the Glacial River',
        subtitle: 'II. The Ice Spinosaurus — armored in razor-sharp permafrost.',
        tint: 0x36e6ff,
        draw: drawIceSpinosaurus,
      },
      {
        chapter: 'SCENE VI · MONSTER III OF III',
        name: 'FROZEN SKY DRAGON',
        tagline: 'Harbinger of the Endless Blizzard',
        subtitle: 'III. The Frozen Sky Dragon — sovereign of the darkened skies.',
        tint: 0x52b8ff,
        draw: drawFrozenSkyDragon,
      },
    ];

    const showCard = (index) => {
      if (index >= cards.length) {
        this.transitionToBeat(() => this.runScene7ChristmasFreezing());
        return;
      }

      const card = cards[index];
      this.clearStage();
      this.setNarration(card.chapter, card.subtitle);

      // Dramatic diagonal spotlight backdrop
      const bg = this.add.graphics();
      bg.fillGradientStyle(0x030a18, 0x05152b, 0x0a2944, 0x041022, 1);
      bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
      bg.fillStyle(card.tint, 0.14);
      bg.fillTriangle(GAME_WIDTH * 0.5, 0, 120, GAME_HEIGHT, GAME_WIDTH - 120, GAME_HEIGHT);
      this.stage.add(bg);

      const monster = this.add.graphics();
      card.draw(monster);
      monster.setPosition(GAME_WIDTH / 2 - 220, 368).setScale(1.18);
      this.stage.add(monster);

      this.tweens.add({
        targets: monster,
        scale: 1.28,
        x: GAME_WIDTH / 2 - 205,
        duration: 2100,
        ease: 'Sine.easeOut',
      });

      const title = this.add
        .text(GAME_WIDTH / 2 + 230, 308, card.name, {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '44px',
          fontStyle: 'bold',
          color: '#ffffff',
          letterSpacing: 4,
          stroke: '#041224',
          strokeThickness: 6,
          align: 'center',
          wordWrap: { width: 460 },
        })
        .setOrigin(0.5);

      const role = this.add
        .text(GAME_WIDTH / 2 + 230, 392, card.tagline.toUpperCase(), {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: COLORS.goldLight,
          letterSpacing: 3,
        })
        .setOrigin(0.5);

      this.stage.add([title, role]);

      this.triggerFlash(card.tint, 0.48, 260);
      this.cameras.main.shake(180, 0.008);
      this.playSynthCinematic('thunder');

      this.schedule(2250, () => showCard(index + 1));
    };

    showCard(0);
  }

  /**
   * SCENE 7: Christmas universe freezes & the Christmas Star loses its light.
   */
  runScene7ChristmasFreezing() {
    this.setNarration(
      'SCENE VII · THE LAST LIGHT FADES',
      'Their fury swept over the Christmas sky, freezing the world below...'
    );

    const sky = this.add.graphics();
    sky.fillGradientStyle(0x040f24, 0x040f24, 0x123a68, 0x0d2b4f, 1);
    sky.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Distant village silhouette
    sky.fillStyle(0x081a30, 1);
    sky.fillEllipse(GAME_WIDTH / 2, 650, 1520, 220);
    const cottages = [260, 420, 640, 860, 1020];
    const windowRects = [];
    cottages.forEach((cx) => {
      sky.fillStyle(0x061426, 1);
      sky.fillRect(cx - 28, 505, 56, 40);
      sky.fillTriangle(cx - 38, 507, cx, 476, cx + 38, 507);
      const win = this.add.rectangle(cx, 524, 14, 14, 0xffd782, 0.95);
      windowRects.push(win);
    });
    this.stage.add(sky);
    windowRects.forEach((w) => this.stage.add(w));

    // Radiant Christmas Star high above
    const starHalo = this.add.circle(GAME_WIDTH / 2, 232, 130, 0xf5c451, 0.24);
    const star = this.add.image(GAME_WIDTH / 2, 232, 'sparkle_gold').setScale(4.4);
    this.stage.add([starHalo, star]);

    this.tweens.add({
      targets: star,
      angle: 360,
      duration: 12000,
      repeat: -1,
    });

    // Freezing overlay sweeps over the scene
    const iceCurtain = this.add.rectangle(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      GAME_WIDTH,
      GAME_HEIGHT,
      0x4fa6e8,
      0
    );
    this.stage.add(iceCurtain);

    this.schedule(1400, () => {
      this.playSynthCinematic('freeze');
      this.drawLightningBolt(260, 560, GAME_WIDTH / 2, 232, 0x4dff9e, 4);
      this.drawLightningBolt(1020, 560, GAME_WIDTH / 2, 232, 0x52b8ff, 4);
      this.triggerFlash(0x9be4ff, 0.62, 420);
      this.cameras.main.shake(460, 0.01);

      // Extinguish village lights one by one with smooth warm-to-frost tinting
      const warmColor = Phaser.Display.Color.ValueToColor(0xffd782);
      const frozenColor = Phaser.Display.Color.ValueToColor(0x3b6990);
      windowRects.forEach((win, i) => {
        this.tweens.addCounter({
          from: 0,
          to: 100,
          duration: 420,
          delay: i * 180,
          onUpdate: (tween) => {
            const val = tween.getValue();
            const rgb = Phaser.Display.Color.Interpolate.ColorWithColor(
              warmColor,
              frozenColor,
              100,
              val
            );
            win.setFillStyle(Phaser.Display.Color.GetColor(rgb.r, rgb.g, rgb.b));
            win.setAlpha(Phaser.Math.Linear(0.95, 0.14, val / 100));
          },
        });
      });

      // Frost sweeps over the sky
      this.tweens.add({
        targets: iceCurtain,
        alpha: 0.34,
        duration: 2100,
        ease: 'Sine.easeIn',
      });

      // Star drains from bright gold to a faint, dying ember
      this.tweens.add({
        targets: starHalo,
        scale: 0.28,
        alpha: 0.08,
        duration: 2300,
        ease: 'Cubic.easeIn',
      });
      this.tweens.add({
        targets: star,
        scale: 1.5,
        alpha: 0.42,
        duration: 2300,
        ease: 'Cubic.easeIn',
      });

      this.spawnMutationBurst(GAME_WIDTH / 2, 232, 0x8be2ff);
      this.setNarration(
        'SCENE VII · THE LAST LIGHT',
        'And with one final howl, the Christmas Star dimmed... leaving only a single ember behind.'
      );
    });

    this.schedule(5100, () => {
      this.finishAndGoToStory();
    });
  }

  skipToStory() {
    if (this.isSkipping || this.isFinished) return;
    this.isSkipping = true;
    audioManager.playClick();
    this.cancelTimers();
    this.cameras.main.fadeOut(320, 4, 13, 29);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(SCENE_KEYS.STORY);
    });
  }

  finishAndGoToStory() {
    if (this.isSkipping || this.isFinished) return;
    this.isFinished = true;
    this.cancelTimers();
    this.cameras.main.fadeOut(700, 2, 6, 14);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(SCENE_KEYS.STORY);
    });
  }

  cancelTimers() {
    this.activeTimers.forEach((timer) => {
      if (timer) timer.remove(false);
    });
    this.activeTimers = [];
  }

  cleanup() {
    this.cancelTimers();
    if (this.skipKeyHandler && this.input?.keyboard) {
      this.input.keyboard.off('keydown', this.skipKeyHandler);
      this.skipKeyHandler = null;
    }
  }
}
