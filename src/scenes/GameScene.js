import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config.js';
import { audioManager } from '../audio/AudioManager.js';
import { Santa } from '../characters/Santa.js';
import { ParticleManager } from '../systems/ParticleManager.js';
import { CompanionManager } from '../systems/CompanionManager.js';
import { ProjectileManager } from '../systems/ProjectileManager.js';
import { CombatManager } from '../systems/CombatManager.js';
import { BossManager } from '../systems/BossManager.js';
import { ObjectiveManager } from '../systems/ObjectiveManager.js';
import { RestorationManager } from '../systems/RestorationManager.js';
import { WORLD_HEIGHT, WORLD_WIDTH, World } from '../world/World.js';

/**
 * Main playable scene integrating Santa with the detailed Phase 4
 * tile-based Christmas village, three boss arenas, snowfall, footprints,
 * interactive houses, region banner, and live mini-map.
 */
export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.GAME });
    this.santa = null;
    this.companions = null;
    this.projectiles = null;
    this.combat = null;
    this.bosses = null;
    this.objectives = null;
    this.restoration = null;
    this.world = null;
    this.frozenAtmosphere = null;
    this.objectiveHud = null;
    this.bossHud = null;
    this.minimapTargetRing = null;
    this.particles = null;
    this.practiceTargets = [];
    this.currentInteractable = null;
    this.currentRegion = '';
    this.interactPrompt = null;
    this.toastText = null;
    this.regionText = null;
    this.heartIcons = [];
    this.abilityBarFill = null;
    this.abilityLabel = null;
    this.companionBarFill = null;
    this.companionHpText = null;
    this.minimapSantaDot = null;
    this.minimapConfig = null;
    this.gameOverOverlay = null;
    this.missionStartMs = 0;
    this.elapsedMs = 0;
    this.isCompletingMission = false;
    this.isPaused = false;
    this.pauseOverlay = null;
    this.timerText = null;
    this.giftText = null;
    this.giftsCollected = 0;
    this.totalGifts = 5;
    this.giftPickups = [];
    this.chargedBarFill = null;
    this.chargedLabel = null;
    this.mobileControls = null;
  }

  create() {
    this.missionStartMs = Date.now();
    this.elapsedMs = 0;
    this.isCompletingMission = false;
    this.isPaused = false;
    this.pauseOverlay = null;
    this.giftsCollected = 0;
    this.giftPickups = [];
    this.cameras.main.fadeIn(500, 4, 13, 29);
    this.input.addPointer(2);
    audioManager.unlock(this);
    audioManager.stopMusic(120);
    audioManager.playHeroEntryAndCombat(false);

    // Atmospheric particle system (two-layer snowfall + footprints + bursts)
    this.particles = new ParticleManager(this, WORLD_WIDTH, WORLD_HEIGHT);
    this.particles.createSnowfall();

    // Build tile-based dark & frozen Christmas village world
    this.world = new World(this, this.particles);
    this.world.build();

    // Pooled projectile manager for all characters and bosses (zero friendly fire)
    this.projectiles = new ProjectileManager(this);

    // Create playable Santa in Central Plaza south of the Christmas Tree
    this.santa = new Santa(this, this.world.spawnPos.x, this.world.spawnPos.y, {
      projectileManager: this.projectiles,
      onInteract: () => this.handleInteraction(),
      onHealthChange: (hearts, max) => this.updateHeartsHud(hearts, max),
      onCooldownChange: (state) => this.updateAbilityHud(state),
    });

    // Oggy & Jack AI-controlled companions sharing one 100 HP health pool
    this.companions = new CompanionManager(this, this.santa, this.world.obstacles, {
      projectileManager: this.projectiles,
      onHealthChange: (hp, maxHp, available) => this.updateCompanionHud(hp, maxHp, available),
      onStatusMessage: (msg) => this.showToast(msg),
    });

    // Reusable combat collision & floating damage resolver
    this.combat = new CombatManager(
      this,
      this.projectiles,
      this.santa,
      this.companions,
      this.world.obstacles
    );

    // Solid collisions with all buildings, trees, castle, and central tree trunk
    this.physics.add.collider(this.santa, this.world.obstacles);

    // Respawning Frost Target crystals near the plaza so weapons & AI showcase right away
    this.createPracticeTargets();

    // Boss progression manager (first two randomized, Frozen Sky Dragon always final)
    this.bosses = new BossManager(
      this,
      this.world,
      this.santa,
      this.companions,
      this.projectiles,
      this.combat,
      {
        onBossHealthChange: (info) => this.updateBossHud(info),
        onStatusMessage: (msg) => this.showToast(msg),
        onBossDefeated: (boss) => {
          if (this.objectives && boss.arena) {
            this.objectives.markBossDefeated(boss.arena.id);
            this.updateObjectiveHud();
          }
        },
        onAllDefeated: () => this.updateObjectiveHud(),
      }
    );

    // Session mission objective tracker & hold-E star restoration ritual
    this.objectives = new ObjectiveManager(this.bosses.order);
    this.restoration = new RestorationManager(
      this,
      this.world,
      this.santa,
      this.objectives,
      this.bosses,
      this.particles,
      {
        onObjectiveChange: () => {
          this.updateObjectiveHud();
          if (this.frozenAtmosphere && this.world) {
            this.frozenAtmosphere.setAlpha(Math.max(0.08, 1 - this.world.restorationLevel * 0.92));
          }
        },
        onStatusMessage: (msg) => this.showToast(msg),
        onUniverseRestored: () => this.events.emit('christmas-universe-restored'),
      }
    );

    // Smooth 2.5D angled camera follow clamped cleanly inside world boundaries
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setZoom(1.1);
    this.cameras.main.startFollow(this.santa, true, 0.08, 0.08, 0, 18);
    if (this.renderer?.type === Phaser.WEBGL && this.cameras.main.postFX) {
      this.cameras.main.postFX.addBloom(0xd8f3ff, 1, 1, 0.22, 1.14);
    }

    // Subtle dark frozen atmospheric tint locked to viewport
    this.createFrozenAtmosphere();

    // World-space floating interaction prompt
    this.interactPrompt = this.add
      .text(0, 0, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fff3c4',
        backgroundColor: 'rgba(5, 18, 36, 0.9)',
        padding: { x: 10, y: 5 },
      })
      .setOrigin(0.5)
      .setDepth(65)
      .setVisible(false);

    // Camera-locked HUD + mini-map + Objectives + Boss Health Bar + Mobile Controls
    this.createHud();
    this.createObjectiveHud();
    this.createBossHud();
    this.createMinimap();
    this.createCollectibleGifts();
    this.createMobileControls();

    this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.escKey.on('down', () => {
      if (!this.gameOverOverlay && !this.isCompletingMission) {
        this.togglePause();
      }
    });

    const firstTarget = this.bosses.getCurrentEntry();
    if (firstTarget) {
      this.showToast(`First Target: ${firstTarget.label}`);
    } else {
      this.showToast('Explore the frozen village — press [E] at houses and Star Shrines!');
    }

    this.events.once('santa-defeated', () => this.handleSantaDefeated());
    this.events.once('christmas-universe-restored', () => this.handleMissionComplete());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.restoration) {
        this.restoration.destroy();
        this.restoration = null;
      }
      if (this.bosses) {
        this.bosses.destroy();
        this.bosses = null;
      }
      this.objectives = null;
      if (this.companions) {
        this.companions.destroy();
        this.companions = null;
      }
      if (this.projectiles) {
        this.projectiles.destroy();
        this.projectiles = null;
      }
      if (this.particles) {
        this.particles.destroy();
        this.particles = null;
      }
      this.combat = null;
      this.practiceTargets = [];
      this.giftPickups = [];
      this.santa = null;
      this.world = null;
      this.gameOverOverlay = null;
      this.pauseOverlay = null;
      this.mobileControls = null;
      audioManager.stopVehicleAudio();
      audioManager.resumeAll();
    });
  }

  update(time, delta) {
    if (!this.santa || !this.world || this.isPaused) return;

    if (!this.isCompletingMission && !this.gameOverOverlay) {
      this.elapsedMs += delta;
      this.updateTimerHud();
    }

    this.santa.update(time, delta);
    this.checkGiftPickups();

    // Advance pooled projectile lifetimes, trails, and spinning animations
    if (this.projectiles) {
      this.projectiles.update(delta);
    }

    // Update Oggy & Jack companion AI against active targets/enemies
    if (this.companions) {
      this.companions.update(time, delta, this.combat ? this.combat.getActiveEnemies() : this.practiceTargets);
    }

    // Update active boss encounter FSM (strictly one boss at a time)
    if (this.bosses) {
      this.bosses.update(time, delta);
    }

    // Footprints in snow (or skating sparkles across the Frozen Lake)
    const onIce = this.world.isOnFrozenLake(this.santa.x, this.santa.y + 24);
    this.particles.updateFootprints(this.santa, delta, onIce);

    // Update Christmas Star hold-E restoration system
    const nearStar = this.restoration ? this.restoration.update(time, delta) : null;

    // Update nearby interactable prompt (prioritize Star restoration prompt)
    if (nearStar) {
      this.currentInteractable = null;
      this.interactPrompt
        .setText(this.restoration.getPromptForTarget(nearStar))
        .setPosition(nearStar.x, nearStar.y - 54)
        .setVisible(true);
    } else {
      this.currentInteractable = this.world.findNearestInteractable(this.santa.x, this.santa.y);
      if (this.currentInteractable && this.currentInteractable.kind === 'house') {
        this.interactPrompt
          .setText(this.currentInteractable.prompt)
          .setPosition(this.currentInteractable.x, this.currentInteractable.y)
          .setVisible(true);
      } else {
        this.interactPrompt.setVisible(false);
      }
    }

    // Update region indicator banner when entering a new area
    const region = this.world.getRegionAt(this.santa.x, this.santa.y);
    if (region !== this.currentRegion) {
      this.currentRegion = region;
      this.regionText.setText(region.toUpperCase());
      this.tweens.killTweensOf(this.regionText);
      this.tweens.add({
        targets: this.regionText,
        scale: { from: 1.08, to: 1 },
        duration: 240,
        ease: 'Back.easeOut',
      });
    }

    // Update Santa marker on mini-map
    this.updateMinimap();
  }

  handleInteraction() {
    if (!this.currentInteractable) return;
    audioManager.playClick();
    let message = this.currentInteractable.interact(this.santa);

    if (
      this.santa?.giftDeliveryOnly &&
      this.currentInteractable.kind === 'house' &&
      this.currentInteractable.house &&
      !this.currentInteractable.house.giftDelivered
    ) {
      this.currentInteractable.house.giftDelivered = true;
      this.currentInteractable.house.setWarmth(1);
      this.giftsCollected = Math.min(this.totalGifts, this.giftsCollected + 1);
      if (this.giftText) this.giftText.setText(`GIFTS: ${this.giftsCollected}/${this.totalGifts}`);
      message = `Gift delivered to ${this.currentInteractable.house.name}! Oggy & Jack are holding off the Dragon!`;
    }

    // Mission checkpoint recovery for Oggy & Jack at Workshop/houses/tree
    if (
      this.companions &&
      !this.companions.available &&
      (this.currentInteractable.kind === 'house' || this.currentInteractable.kind === 'tree')
    ) {
      this.companions.restoreAtCheckpoint();
    }

    if (message) {
      this.showToast(message);
    }
  }

  createPracticeTargets() {
    const positions = [
      { x: 1090, y: 1090 },
      { x: 1725, y: 1090 },
    ];
    this.practiceTargets = [];

    positions.forEach((pos) => {
      const target = this.add
        .image(pos.x, pos.y, 'sparkle_gold')
        .setTint(0x4dff9e)
        .setScale(1.45)
        .setDepth(17);
      this.physics.add.existing(target, true);
      target.maxHp = 120;
      target.hp = target.maxHp;
      target.isDead = false;

      this.tweens.add({
        targets: target,
        angle: 360,
        duration: 4200,
        repeat: -1,
      });

      target.takeDamage = (dmg) => {
        if (target.isDead) return;
        target.hp -= dmg;
        target.setTint(0xffffff);
        this.time.delayedCall(90, () => {
          if (!target.isDead) target.setTint(0x4dff9e);
        });
        if (target.hp <= 0) {
          target.isDead = true;
          target.setVisible(false);
          target.body.enable = false;
          this.particles.spawnLightBurst(target.x, target.y, 0x4dff9e, 14);
          this.time.delayedCall(3500, () => {
            target.hp = target.maxHp;
            target.isDead = false;
            target.setVisible(true);
            target.body.enable = true;
          });
        }
      };

      this.combat.registerEnemy(target);
      this.practiceTargets.push(target);
    });
  }

  createFrozenAtmosphere() {
    // Cool midnight-blue frost vignette covering expanded viewports cleanly.
    const vig = this.add.graphics().setScrollFactor(0).setDepth(58);
    vig.fillStyle(0x030c1d, 0.14);
    vig.fillRect(-400, -400, 3200, 3200);

    const vw = Math.max(GAME_WIDTH, this.scale.width || GAME_WIDTH);
    const vh = Math.max(GAME_HEIGHT, this.scale.height || GAME_HEIGHT);
    vig.lineStyle(46, 0x030a18, 0.34);
    vig.strokeRect(0, 0, vw, vh);
    this.frozenAtmosphere = vig;
  }

  createObjectiveHud() {
    const x = GAME_WIDTH - 20;
    const y = 66;
    const w = 286;
    const h = 62;

    const bg = this.add.graphics().setScrollFactor(0).setDepth(79);
    bg.fillStyle(0x061529, 0.86);
    bg.fillRoundedRect(x - w, y, w, h, 10);
    bg.lineStyle(1.5, 0xf5c451, 0.58);
    bg.strokeRoundedRect(x - w, y, w, h, 10);

    const countText = this.add
      .text(x - w + 12, y + 16, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
        letterSpacing: 1.5,
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(80);

    const descText = this.add
      .text(x - w + 12, y + 40, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '12px',
        color: COLORS.iceLight,
        wordWrap: { width: w - 24 },
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(80);

    this.objectiveHud = { countText, descText };
    this.updateObjectiveHud();
  }

  updateObjectiveHud() {
    if (!this.objectiveHud || !this.objectives) return;
    this.objectiveHud.countText.setText(
      `CHRISTMAS STARS: ${this.objectives.getRestoredCount()} / ${this.objectives.getTotalStars()}`
    );
    this.objectiveHud.descText.setText(this.objectives.getActiveObjectiveText());
  }

  createHud() {
    // Hearts (3-heart health)
    this.add
      .text(28, 20, 'SANTA', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
        letterSpacing: 2.5,
      })
      .setScrollFactor(0)
      .setDepth(80);

    this.heartIcons = [];
    for (let i = 0; i < 3; i += 1) {
      const heart = this.add
        .text(28 + i * 36, 38, '♥', {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '30px',
          color: '#ff4b5c',
          stroke: '#1e0810',
          strokeThickness: 4,
        })
        .setScrollFactor(0)
        .setDepth(80);
      this.heartIcons.push(heart);
    }

    // Starlight Nova cooldown bar
    const barX = 160;
    const barY = 46;
    const barW = 168;
    const barH = 12;
    this.abilityBarBounds = { barX, barY, barW, barH };

    this.abilityLabel = this.add
      .text(barX, 22, 'STARLIGHT NOVA [SPACE]: READY', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: COLORS.iceLight,
        letterSpacing: 1.5,
      })
      .setScrollFactor(0)
      .setDepth(80);

    const frame = this.add.graphics().setScrollFactor(0).setDepth(79);
    frame.fillStyle(0x061529, 0.88);
    frame.fillRoundedRect(barX - 3, barY - 3, barW + 6, barH + 6, 7);
    frame.lineStyle(1.5, 0x6cb5f5, 0.7);
    frame.strokeRoundedRect(barX - 3, barY - 3, barW + 6, barH + 6, 7);

    this.abilityBarFill = this.add.graphics().setScrollFactor(0).setDepth(80);

    // Charged Snowball [Q] cooldown bar
    const qX = 344;
    const qY = 46;
    const qW = 148;
    const qH = 12;
    this.chargedBarBounds = { qX, qY, qW, qH };

    this.chargedLabel = this.add
      .text(qX, 22, 'CHARGED [Q]: READY', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: COLORS.iceLight,
        letterSpacing: 1.5,
      })
      .setScrollFactor(0)
      .setDepth(80);

    const qFrame = this.add.graphics().setScrollFactor(0).setDepth(79);
    qFrame.fillStyle(0x061529, 0.88);
    qFrame.fillRoundedRect(qX - 3, qY - 3, qW + 6, qH + 6, 7);
    qFrame.lineStyle(1.5, 0x6cb5f5, 0.7);
    qFrame.strokeRoundedRect(qX - 3, qY - 3, qW + 6, qH + 6, 7);

    this.chargedBarFill = this.add.graphics().setScrollFactor(0).setDepth(80);

    // Shared Companion Health Bar (Oggy & Jack: 100 HP)
    const compX = 28;
    const compY = 92;
    const compW = 212;
    const compH = 12;
    this.companionBarBounds = { compX, compY, compW, compH };

    this.companionHpText = this.add
      .text(compX, 74, 'OGGY & JACK  ·  100 / 100 HP', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#9ee8ff',
        letterSpacing: 1.4,
      })
      .setScrollFactor(0)
      .setDepth(80);

    const compFrame = this.add.graphics().setScrollFactor(0).setDepth(79);
    compFrame.fillStyle(0x061529, 0.88);
    compFrame.fillRoundedRect(compX - 3, compY - 3, compW + 6, compH + 6, 7);
    compFrame.lineStyle(1.5, 0x5be3ff, 0.65);
    compFrame.strokeRoundedRect(compX - 3, compY - 3, compW + 6, compH + 6, 7);

    this.companionBarFill = this.add.graphics().setScrollFactor(0).setDepth(80);
    this.updateCompanionHud(100, 100, true);

    // Top-center region banner
    const bannerBg = this.add.graphics().setScrollFactor(0).setDepth(79);
    bannerBg.fillStyle(0x06162b, 0.82);
    bannerBg.fillRoundedRect(GAME_WIDTH / 2 - 140, 18, 280, 34, 17);
    bannerBg.lineStyle(1.5, 0x6cb5f5, 0.55);
    bannerBg.strokeRoundedRect(GAME_WIDTH / 2 - 140, 18, 280, 34, 17);

    this.regionText = this.add
      .text(GAME_WIDTH / 2, 35, 'CENTRAL PLAZA', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
        letterSpacing: 2.5,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(80);

    // Top-right Timer & Gift Counter badges
    const statsBg = this.add.graphics().setScrollFactor(0).setDepth(79);
    statsBg.fillStyle(0x06162b, 0.86);
    statsBg.fillRoundedRect(GAME_WIDTH - 368, 20, 194, 36, 12);
    statsBg.lineStyle(1.5, 0x6cb5f5, 0.65);
    statsBg.strokeRoundedRect(GAME_WIDTH - 368, 20, 194, 36, 12);

    this.timerText = this.add
      .text(GAME_WIDTH - 354, 38, '00:00', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: COLORS.iceLight,
        letterSpacing: 1.5,
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(80);

    this.giftText = this.add
      .text(GAME_WIDTH - 188, 38, 'GIFTS: 0/5', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
        letterSpacing: 1,
      })
      .setOrigin(1, 0.5)
      .setScrollFactor(0)
      .setDepth(80);

    // Top-right Pause button
    const menuBtn = this.add.container(GAME_WIDTH - 92, 38).setScrollFactor(0).setDepth(80);
    const bg = this.add.graphics();
    const drawMenu = (hovered) => {
      bg.clear();
      bg.fillStyle(hovered ? 0x1e4a75 : 0x0a203b, 0.9);
      bg.fillRoundedRect(-68, -18, 136, 36, 12);
      bg.lineStyle(1.5, hovered ? 0xfff3c4 : 0x76b8f5, 0.85);
      bg.strokeRoundedRect(-68, -18, 136, 36, 12);
    };
    drawMenu(false);
    const txt = this.add
      .text(0, 0, 'PAUSE [ESC]', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#f4f9ff',
        letterSpacing: 1.5,
      })
      .setOrigin(0.5);
    const hit = this.add
      .rectangle(0, 0, 136, 36, 0xffffff, 0)
      .setInteractive({ useHandCursor: true });
    hit.on('pointerover', () => drawMenu(true));
    hit.on('pointerout', () => drawMenu(false));
    hit.on('pointerdown', () => {
      audioManager.playClick();
      this.togglePause();
    });
    menuBtn.add([bg, txt, hit]);

    // Bottom control legend
    this.add
      .text(
        24,
        GAME_HEIGHT - 22,
        'WASD: Move · Mouse: Aim · Click: Snowball · Q: Charged Ball · SPACE: Nova · E: Interact',
        {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '13px',
          color: '#cde7ff',
          backgroundColor: 'rgba(4, 13, 29, 0.72)',
          padding: { x: 12, y: 5 },
        }
      )
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(80);

    // Feedback toast message
    this.toastText = this.add
      .text(GAME_WIDTH / 2, 134, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
        backgroundColor: 'rgba(4, 13, 29, 0.88)',
        padding: { x: 16, y: 7 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(85)
      .setAlpha(0);
  }

  createMinimap() {
    const mw = 176;
    const mh = Math.round(mw * (WORLD_HEIGHT / WORLD_WIDTH));
    const mx = GAME_WIDTH - mw - 20;
    const my = GAME_HEIGHT - mh - 20;
    const sx = mw / WORLD_WIDTH;
    const sy = mh / WORLD_HEIGHT;

    this.minimapConfig = { mx, my, sx, sy };

    const g = this.add.graphics().setScrollFactor(0).setDepth(79);
    g.fillStyle(0x051326, 0.86);
    g.fillRoundedRect(mx - 4, my - 4, mw + 8, mh + 8, 8);
    g.lineStyle(1.5, 0x6cb5f5, 0.7);
    g.strokeRoundedRect(mx - 4, my - 4, mw + 8, mh + 8, 8);

    // Simplified roads on minimap
    g.lineStyle(4, 0x2c527a, 0.85);
    g.lineBetween(mx + WORLD_WIDTH / 2 * sx, my + 240 * sy, mx + WORLD_WIDTH / 2 * sx, my + 1880 * sy);
    g.lineBetween(mx + 340 * sx, my + 1088 * sy, mx + 2480 * sx, my + 1088 * sy);

    // Frozen Lake marker
    g.fillStyle(0x4ea6dc, 0.72);
    g.fillEllipse(
      mx + this.world.lakeRect.x * sx,
      my + this.world.lakeRect.y * sy,
      this.world.lakeRect.width * sx,
      this.world.lakeRect.height * sy
    );

    // Central Tree marker
    g.fillStyle(0x40b878, 0.95);
    g.fillCircle(
      mx + this.world.centralTreePos.x * sx,
      my + this.world.centralTreePos.y * sy,
      4.5
    );

    // Three Corrupted Star Arena markers
    this.world.arenas.forEach((arena) => {
      g.lineStyle(1.5, arena.accent, 0.9);
      g.strokeCircle(mx + arena.x * sx, my + arena.y * sy, arena.radius * sx);
      g.fillStyle(arena.accent, 0.95);
      g.fillCircle(mx + arena.x * sx, my + arena.y * sy, 3);
    });

    // Live pulsing target ring showing which boss arena is next
    this.minimapTargetRing = this.add
      .circle(0, 0, 9, 0xfff3c4, 0)
      .setStrokeStyle(2, 0xfff3c4, 0.95)
      .setScrollFactor(0)
      .setDepth(82)
      .setVisible(false);
    this.tweens.add({
      targets: this.minimapTargetRing,
      scale: { from: 0.85, to: 1.35 },
      alpha: { from: 0.95, to: 0.35 },
      duration: 850,
      yoyo: true,
      repeat: -1,
    });

    // Live Santa indicator dot
    this.minimapSantaDot = this.add
      .circle(mx + this.santa.x * sx, my + this.santa.y * sy, 4, 0xff4b5c, 1)
      .setStrokeStyle(1.5, 0xffffff, 1)
      .setScrollFactor(0)
      .setDepth(81);

    this.add
      .text(mx + mw / 2, my - 14, 'VILLAGE MAP', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#a9d6ff',
        letterSpacing: 1.5,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(80);
  }

  updateMinimap() {
    if (!this.minimapSantaDot || !this.minimapConfig) return;
    const { mx, my, sx, sy } = this.minimapConfig;
    this.minimapSantaDot.setPosition(mx + this.santa.x * sx, my + this.santa.y * sy);

    if (this.minimapTargetRing && this.bosses && this.objectives) {
      if (this.objectives.isCentralStarUnlocked() && !this.objectives.centralStarRestored) {
        this.minimapTargetRing
          .setPosition(
            mx + this.world.centralTreePos.x * sx,
            my + this.world.centralTreePos.y * sy
          )
          .setVisible(true);
      } else {
        const targetArena = this.bosses.getCurrentTargetArena();
        const readyArena = this.world.arenas.find(
          (a) => this.objectives.isBossDefeated(a.id) && !this.objectives.isStarRestored(a.id)
        );
        const markerArena = readyArena ?? targetArena;
        if (markerArena) {
          this.minimapTargetRing
            .setPosition(mx + markerArena.x * sx, my + markerArena.y * sy)
            .setVisible(true);
        } else {
          this.minimapTargetRing.setVisible(false);
        }
      }
    }
  }

  createBossHud() {
    const barW = 540;
    const barH = 18;
    const cx = GAME_WIDTH / 2;
    const topY = 84;

    const root = this.add.container(0, 0).setScrollFactor(0).setDepth(90).setVisible(false);

    const frame = this.add.graphics();
    frame.fillStyle(0x051120, 0.92);
    frame.fillRoundedRect(cx - barW / 2 - 12, topY - 26, barW + 24, barH + 40, 12);
    frame.lineStyle(2, 0x6cb5f5, 0.78);
    frame.strokeRoundedRect(cx - barW / 2 - 12, topY - 26, barW + 24, barH + 40, 12);

    const nameText = this.add
      .text(cx - barW / 2, topY - 12, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
        letterSpacing: 2,
      })
      .setOrigin(0, 0.5);

    const hpText = this.add
      .text(cx + barW / 2, topY - 12, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#dff4ff',
      })
      .setOrigin(1, 0.5);

    const track = this.add.graphics();
    track.fillStyle(0x0b1f38, 1);
    track.fillRoundedRect(cx - barW / 2, topY, barW, barH, 8);

    const fill = this.add.graphics();

    root.add([frame, track, fill, nameText, hpText]);
    this.bossHud = { root, fill, nameText, hpText, cx, topY, barW, barH };
  }

  updateBossHud(info) {
    if (!this.bossHud) return;
    if (!info) {
      this.bossHud.root.setVisible(false);
      return;
    }

    const { root, fill, nameText, hpText, cx, topY, barW, barH } = this.bossHud;
    root.setVisible(true);

    const ratio = Phaser.Math.Clamp(info.hp / info.maxHp, 0, 1);
    fill.clear();
    if (ratio > 0) {
      fill.fillStyle(info.accent, 0.95);
      fill.fillRoundedRect(cx - barW / 2, topY, Math.max(10, barW * ratio), barH, 8);
    }

    const label = info.status ? `${info.name}  [${info.status}]` : info.name;
    nameText.setText(label);
    hpText.setText(`${Math.ceil(info.hp)} / ${info.maxHp}`);
  }

  onAllBossesDefeated() {
    if (this.world) {
      this.world.setRestorationLevel(1);
    }
    this.showToast('All three Frozen Monsters defeated! The village lights return!');
  }

  handleMissionComplete() {
    if (this.isCompletingMission || !this.objectives) return;

    const bossesDefeated = Object.values(this.objectives.stars).filter((s) => s.bossDefeated).length;
    const starsRestored = this.objectives.getRestoredCount();
    if (bossesDefeated < 3 || starsRestored < 3 || !this.objectives.centralStarRestored) {
      return;
    }

    this.isCompletingMission = true;
    const elapsedSec = Math.max(1, Math.round(this.elapsedMs / 1000));
    const healthBonus = (this.santa?.hearts ?? 0) * 300;
    const companionBonus = this.companions?.available ? 500 : 0;
    const giftBonus = this.giftsCollected * 250;
    const timeBonus = Math.max(0, 2500 - elapsedSec * 5);
    const score =
      bossesDefeated * 1500 +
      starsRestored * 800 +
      1500 +
      healthBonus +
      companionBonus +
      giftBonus +
      timeBonus;

    if (this.santa?.body) {
      this.santa.body.setVelocity(0, 0);
    }
    audioManager.stopVehicleAudio();
    audioManager.playHeroVictory();

    this.time.delayedCall(1600, () => {
      if (!this.scene?.isActive()) return;
      this.cameras.main.fadeOut(600, 255, 240, 190);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.start(SCENE_KEYS.FINAL, {
          completed: true,
          bossesDefeated,
          starsRestored,
          centralStarRestored: true,
          giftsCollected: this.giftsCollected,
          totalGifts: this.totalGifts,
          score,
          elapsedSec,
        });
      });
    });
  }

  updateHeartsHud(hearts) {
    this.heartIcons.forEach((icon, i) => {
      const filled = i < hearts;
      icon.setColor(filled ? '#ff4b5c' : '#3a4f66');
      icon.setAlpha(filled ? 1 : 0.48);
      if (filled) {
        this.tweens.add({ targets: icon, scale: { from: 1.25, to: 1 }, duration: 180 });
      }
    });
  }

  updateCompanionHud(hp, maxHp, available) {
    if (!this.companionBarFill || !this.companionHpText) return;
    const { compX, compY, compW, compH } = this.companionBarBounds;
    const ratio = Phaser.Math.Clamp(hp / maxHp, 0, 1);

    this.companionBarFill.clear();
    if (ratio > 0) {
      this.companionBarFill.fillGradientStyle(
        ratio > 0.35 ? 0x36c7ff : 0xff7b54,
        ratio > 0.35 ? 0x7effc6 : 0xff4b5c,
        ratio > 0.35 ? 0x1e83b8 : 0xb82936,
        ratio > 0.35 ? 0x36c7ff : 0xff4b5c,
        1
      );
      this.companionBarFill.fillRoundedRect(compX, compY, Math.max(6, compW * ratio), compH, 5);
    }

    this.companionHpText.setText(
      available
        ? `OGGY & JACK  ·  ${Math.round(hp)} / ${maxHp} HP`
        : 'OGGY & JACK  ·  RECOVERING (CHECKPOINT)'
    );
    this.companionHpText.setColor(available ? '#9ee8ff' : '#ff9ca6');
  }

  updateAbilityHud({ abilityRatio, abilityRemainingSec, chargedRatio, chargedRemainingSec }) {
    const { barX, barY, barW, barH } = this.abilityBarBounds;
    const ratio = Phaser.Math.Clamp(abilityRatio, 0, 1);

    this.abilityBarFill.clear();
    if (ratio > 0) {
      this.abilityBarFill.fillGradientStyle(
        ratio >= 1 ? 0xf5c451 : 0x5ab2ff,
        ratio >= 1 ? 0xfff3c4 : 0x99ecff,
        ratio >= 1 ? 0xd99b26 : 0x2c78b8,
        ratio >= 1 ? 0xf5c451 : 0x5ab2ff,
        1
      );
      this.abilityBarFill.fillRoundedRect(barX, barY, Math.max(6, barW * ratio), barH, 5);
    }

    this.abilityLabel.setText(
      ratio >= 1
        ? 'STARLIGHT NOVA [SPACE]: READY'
        : `STARLIGHT NOVA: ${abilityRemainingSec.toFixed(1)}s`
    );

    if (this.chargedBarFill && this.chargedBarBounds && chargedRatio !== undefined) {
      const { qX, qY, qW, qH } = this.chargedBarBounds;
      const qRatio = Phaser.Math.Clamp(chargedRatio, 0, 1);
      this.chargedBarFill.clear();
      if (qRatio > 0) {
        this.chargedBarFill.fillGradientStyle(
          qRatio >= 1 ? 0x7effc6 : 0x4ca3e0,
          qRatio >= 1 ? 0xfff3c4 : 0x99ecff,
          qRatio >= 1 ? 0x2eb88a : 0x236396,
          qRatio >= 1 ? 0x7effc6 : 0x4ca3e0,
          1
        );
        this.chargedBarFill.fillRoundedRect(qX, qY, Math.max(6, qW * qRatio), qH, 5);
      }
      this.chargedLabel.setText(
        qRatio >= 1 ? 'CHARGED [Q]: READY' : `CHARGED [Q]: ${chargedRemainingSec.toFixed(1)}s`
      );
    }
  }

  updateTimerHud() {
    if (!this.timerText) return;
    const totalSec = Math.floor(this.elapsedMs / 1000);
    const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const secs = String(totalSec % 60).padStart(2, '0');
    this.timerText.setText(`${mins}:${secs}`);
  }

  createCollectibleGifts() {
    const giftSpots = [
      { x: 1120, y: 1180 },
      { x: 1680, y: 1160 },
      { x: 960, y: 1460 },
      { x: 1840, y: 1460 },
      { x: 1400, y: 780 },
    ];
    const colors = [0xff5e6c, 0x36e6ff, 0xf5c451, 0x7dffb0, 0xd88cff];

    giftSpots.forEach((spot, idx) => {
      const container = this.add.container(spot.x, spot.y).setDepth(19);
      const glow = this.add.circle(0, 0, 20, 0xf5c451, 0.24);
      const box = this.add
        .rectangle(0, 0, 22, 20, colors[idx % colors.length])
        .setStrokeStyle(2, 0xfff3c4, 0.95);
      const ribbonV = this.add.rectangle(0, 0, 4, 20, 0xfff3c4, 0.95);
      const ribbonH = this.add.rectangle(0, 0, 22, 4, 0xfff3c4, 0.95);
      container.add([glow, box, ribbonV, ribbonH]);

      this.tweens.add({
        targets: container,
        y: spot.y - 6,
        duration: 1100 + idx * 90,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      this.giftPickups.push({ x: spot.x, y: spot.y, container, collected: false });
    });
  }

  checkGiftPickups() {
    if (!this.santa || this.giftPickups.length === 0) return;
    this.giftPickups.forEach((gift) => {
      if (gift.collected) return;
      if (Phaser.Math.Distance.Between(this.santa.x, this.santa.y, gift.x, gift.y) <= 44) {
        gift.collected = true;
        gift.container.destroy();
        this.giftsCollected += 1;
        if (this.giftText) {
          this.giftText.setText(`GIFTS: ${this.giftsCollected}/${this.totalGifts}`);
        }
        audioManager.playGiftCollectSfx();
        if (this.particles) {
          this.particles.spawnLightBurst(gift.x, gift.y, 0xfff3c4, 18);
        }
        this.showToast(`Christmas Gift Collected! (${this.giftsCollected}/${this.totalGifts})`);
      }
    });
  }

  togglePause() {
    if (this.isPaused) {
      this.closePauseMenu();
    } else {
      this.openPauseMenu();
    }
  }

  openPauseMenu() {
    if (this.isPaused || this.pauseOverlay) return;
    this.isPaused = true;
    this.physics.world.pause();
    this.time.paused = true;
    audioManager.pauseAll();

    const root = this.add.container(0, 0).setScrollFactor(0).setDepth(130);
    root.add(
      this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x020812, 0.72)
    );

    const panelW = 460;
    const panelH = 420;
    const panel = this.add.graphics();
    panel.fillStyle(0x07172e, 0.96);
    panel.fillRoundedRect(
      GAME_WIDTH / 2 - panelW / 2,
      GAME_HEIGHT / 2 - panelH / 2,
      panelW,
      panelH,
      16
    );
    panel.lineStyle(2, 0xf5c451, 0.85);
    panel.strokeRoundedRect(
      GAME_WIDTH / 2 - panelW / 2,
      GAME_HEIGHT / 2 - panelH / 2,
      panelW,
      panelH,
      16
    );
    root.add(panel);

    root.add(
      this.add
        .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 162, 'GAME PAUSED', {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '30px',
          fontStyle: 'bold',
          color: COLORS.goldLight,
          letterSpacing: 3,
        })
        .setOrigin(0.5)
    );

    const addPauseBtn = (y, label, border, onClick) => {
      const btn = this.add.container(GAME_WIDTH / 2, y);
      const bg = this.add.graphics();
      const draw = (hov) => {
        bg.clear();
        bg.fillStyle(hov ? 0x204d7c : 0x0d2647, 0.95);
        bg.fillRoundedRect(-145, -21, 290, 42, 10);
        bg.lineStyle(1.8, hov ? 0xfff3c4 : border, 0.92);
        bg.strokeRoundedRect(-145, -21, 290, 42, 10);
      };
      draw(false);
      const txt = this.add
        .text(0, 0, label, {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#ffffff',
          letterSpacing: 1.5,
        })
        .setOrigin(0.5);
      const hit = this.add
        .rectangle(0, 0, 290, 42, 0xffffff, 0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => draw(true));
      hit.on('pointerout', () => draw(false));
      hit.on('pointerdown', () => {
        audioManager.playClick();
        onClick(txt);
      });
      btn.add([bg, txt, hit]);
      root.add(btn);
      return txt;
    };

    const cy = GAME_HEIGHT / 2;
    addPauseBtn(cy - 92, 'RESUME', 0xf5c451, () => this.closePauseMenu());
    addPauseBtn(
      cy - 36,
      `MUSIC: ${audioManager.settings.musicEnabled ? 'ON' : 'OFF'}`,
      0x76b8f5,
      (txt) => {
        audioManager.setMusicEnabled(!audioManager.settings.musicEnabled, this);
        txt.setText(`MUSIC: ${audioManager.settings.musicEnabled ? 'ON' : 'OFF'}`);
      }
    );
    addPauseBtn(
      cy + 20,
      `SFX: ${audioManager.settings.sfxEnabled ? 'ON' : 'OFF'}`,
      0x76b8f5,
      (txt) => {
        audioManager.setSfxEnabled(!audioManager.settings.sfxEnabled);
        txt.setText(`SFX: ${audioManager.settings.sfxEnabled ? 'ON' : 'OFF'}`);
      }
    );
    addPauseBtn(cy + 76, 'RESTART MISSION', 0x76b8f5, () => {
      this.closePauseMenu();
      this.scene.restart();
    });
    addPauseBtn(cy + 132, 'MAIN MENU', 0xe06b76, () => {
      this.closePauseMenu();
      audioManager.stopMusic(180);
      this.scene.start(SCENE_KEYS.MENU);
    });

    this.pauseOverlay = root;
  }

  closePauseMenu() {
    if (!this.isPaused) return;
    this.isPaused = false;
    this.physics.world.resume();
    this.time.paused = false;
    audioManager.resumeAll();
    if (this.pauseOverlay) {
      this.pauseOverlay.destroy(true);
      this.pauseOverlay = null;
    }
  }

  createMobileControls() {
    const forceTouch =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('touch') === '1';
    const isTouchDevice = Boolean(this.sys.game.device.input.touch) || forceTouch;
    if (!isTouchDevice || !this.santa) return;

    this.santa.touchInput.active = true;
    const root = this.add.container(0, 0).setScrollFactor(0).setDepth(95);

    // Left Virtual Joystick
    const joyBaseX = 124;
    const joyBaseY = GAME_HEIGHT - 124;
    const joyRadius = 56;
    const joyRing = this.add
      .circle(joyBaseX, joyBaseY, joyRadius, 0x061529, 0.55)
      .setStrokeStyle(2.5, 0x76b8f5, 0.8);
    const joyKnob = this.add
      .circle(joyBaseX, joyBaseY, 24, 0xf5c451, 0.82)
      .setStrokeStyle(2, 0xfff3c4, 0.95);
    const joyZone = this.add
      .circle(joyBaseX, joyBaseY, joyRadius + 30, 0xffffff, 0)
      .setInteractive();

    let joyPointerId = null;
    const updateJoystick = (p) => {
      const dx = p.x - joyBaseX;
      const dy = p.y - joyBaseY;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, joyRadius);
      const angle = Math.atan2(dy, dx);
      joyKnob.setPosition(
        joyBaseX + Math.cos(angle) * clamped,
        joyBaseY + Math.sin(angle) * clamped
      );
      if (dist > 6) {
        this.santa.touchInput.moveX = Math.cos(angle) * (clamped / joyRadius);
        this.santa.touchInput.moveY = Math.sin(angle) * (clamped / joyRadius);
      } else {
        this.santa.touchInput.moveX = 0;
        this.santa.touchInput.moveY = 0;
      }
    };

    joyZone.on('pointerdown', (p) => {
      joyPointerId = p.id;
      updateJoystick(p);
    });
    this.input.on('pointermove', (p) => {
      if (joyPointerId !== null && p.id === joyPointerId) {
        updateJoystick(p);
      }
    });
    this.input.on('pointerup', (p) => {
      if (joyPointerId !== null && p.id === joyPointerId) {
        joyPointerId = null;
        joyKnob.setPosition(joyBaseX, joyBaseY);
        this.santa.touchInput.moveX = 0;
        this.santa.touchInput.moveY = 0;
      }
    });

    root.add([joyRing, joyKnob, joyZone]);

    // Right Action Buttons
    const addTouchBtn = (bx, by, r, label, color, onDown, onUp) => {
      const circle = this.add.circle(bx, by, r, 0x061529, 0.72).setStrokeStyle(2.5, color, 0.9);
      const txt = this.add
        .text(bx, by, label, {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#ffffff',
        })
        .setOrigin(0.5);
      const hit = this.add.circle(bx, by, r + 6, 0xffffff, 0).setInteractive();
      hit.on('pointerdown', () => {
        circle.setFillStyle(color, 0.45);
        if (onDown) onDown();
      });
      const release = () => {
        circle.setFillStyle(0x061529, 0.72);
        if (onUp) onUp();
      };
      hit.on('pointerup', release);
      hit.on('pointerout', release);
      root.add([circle, txt, hit]);
    };

    addTouchBtn(
      GAME_WIDTH - 96,
      GAME_HEIGHT - 104,
      38,
      'FIRE',
      0xf5c451,
      () => {
        this.santa.touchInput.attackHeld = true;
        this.santa.tryAttack();
      },
      () => {
        this.santa.touchInput.attackHeld = false;
      }
    );
    addTouchBtn(GAME_WIDTH - 186, GAME_HEIGHT - 84, 28, 'NOVA', 0x5be3ff, () => {
      this.santa.tryMagicalAbility();
    });
    addTouchBtn(GAME_WIDTH - 178, GAME_HEIGHT - 166, 28, 'Q', 0x7effc6, () => {
      this.santa.tryChargedSnowball();
    });
    addTouchBtn(
      GAME_WIDTH - 92,
      GAME_HEIGHT - 192,
      28,
      'USE',
      0xfff3c4,
      () => {
        if (this.restoration) this.restoration.touchHoldActive = true;
        this.handleInteraction();
      },
      () => {
        if (this.restoration) this.restoration.touchHoldActive = false;
      }
    );

    this.mobileControls = root;
  }

  showToast(message) {
    if (!this.toastText) return;
    this.tweens.killTweensOf(this.toastText);
    this.toastText.setText(message).setAlpha(1);
    this.tweens.add({
      targets: this.toastText,
      alpha: 0,
      duration: 520,
      delay: 2400,
    });
  }

  handleSantaDefeated() {
    if (this.isCompletingMission || this.gameOverOverlay) return;
    this.gameOverOverlay = true;
    audioManager.stopVehicleAudio();
    audioManager.playMonsterVictory();

    const activeBoss = this.bosses ? this.bosses.getActiveBoss() : null;
    const currentEntry = this.bosses ? this.bosses.getCurrentEntry() : null;
    const bossId = activeBoss?.bossId ?? currentEntry?.id ?? 'frost_beast';
    const bossName = activeBoss?.bossName ?? currentEntry?.label?.split(' (')[0] ?? 'FROST BEAST';

    const elapsedSec = Math.max(1, Math.floor(this.elapsedMs / 1000));
    const starsRestored = this.objectives ? this.objectives.getRestoredCount() : 0;

    if (this.santa?.body) {
      this.santa.body.setVelocity(0, 0);
    }

    this.time.delayedCall(900, () => {
      if (!this.scene?.isActive()) return;
      this.cameras.main.fadeOut(650, 4, 8, 18);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.start(SCENE_KEYS.MONSTER_VICTORY, {
          bossId,
          bossName,
          elapsedSec,
          starsRestored,
          giftsCollected: this.giftsCollected,
          totalGifts: this.totalGifts,
        });
      });
    });
  }

  showDefeatedOverlay() {
    if (this.gameOverOverlay) return;
    const root = this.add.container(0, 0).setScrollFactor(0).setDepth(120);
    root.add(
      this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x020812, 0.76)
    );
    root.add(
      this.add
        .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 86, 'SANTA HAS FALLEN', {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '42px',
          fontStyle: 'bold',
          color: COLORS.goldLight,
          letterSpacing: 4,
        })
        .setOrigin(0.5)
    );

    const totalSec = Math.floor(this.elapsedMs / 1000);
    const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const secs = String(totalSec % 60).padStart(2, '0');
    const stars = this.objectives ? this.objectives.getRestoredCount() : 0;

    root.add(
      this.add
        .text(
          GAME_WIDTH / 2,
          GAME_HEIGHT / 2 - 22,
          `Time: ${mins}:${secs}  ·  Stars Restored: ${stars} / 3  ·  Gifts: ${this.giftsCollected} / ${this.totalGifts}`,
          {
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: '16px',
            color: COLORS.iceLight,
          }
        )
        .setOrigin(0.5)
    );

    const addEndBtn = (x, label, border, onClick) => {
      const btn = this.add.container(x, GAME_HEIGHT / 2 + 54);
      const bg = this.add.graphics();
      bg.fillStyle(0x1e4a75, 0.96);
      bg.fillRoundedRect(-110, -24, 220, 48, 12);
      bg.lineStyle(2, border, 0.95);
      bg.strokeRoundedRect(-110, -24, 220, 48, 12);
      const txt = this.add
        .text(0, 0, label, {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '17px',
          fontStyle: 'bold',
          color: '#ffffff',
          letterSpacing: 2,
        })
        .setOrigin(0.5);
      const hit = this.add
        .rectangle(0, 0, 220, 48, 0xffffff, 0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => {
        audioManager.playClick();
        onClick();
      });
      btn.add([bg, txt, hit]);
      root.add(btn);
    };

    addEndBtn(GAME_WIDTH / 2 - 125, 'TRY AGAIN', 0xf5c451, () => this.scene.restart());
    addEndBtn(GAME_WIDTH / 2 + 125, 'MAIN MENU', 0x76b8f5, () =>
      this.scene.start(SCENE_KEYS.MENU)
    );

    this.gameOverOverlay = root;
  }
}
