import Phaser from 'phaser';
import { CAMERA_25D, COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config.js';
import { audioManager } from '../audio/AudioManager.js';
import { Santa } from '../characters/Santa.js';
import { ParticleManager } from '../systems/ParticleManager.js';
import { CompanionManager } from '../systems/CompanionManager.js';
import { ProjectileManager } from '../systems/ProjectileManager.js';
import { CombatManager } from '../systems/CombatManager.js';
import { BossManager } from '../systems/BossManager.js';
import { ObjectiveManager } from '../systems/ObjectiveManager.js';
import { RestorationManager } from '../systems/RestorationManager.js';
import { WEATHER_MODES, WeatherManager } from '../systems/WeatherManager.js';
import { ProgressionManager } from '../systems/ProgressionManager.js';
import { spawnVillageMonsters } from '../enemies/VillageMonsters.js';
import { WORLD_HEIGHT, WORLD_WIDTH, World } from '../world/World.js';
import { RearCamera25D } from '../render/RearCamera25D.js';
import { HorizonBackdrop } from '../render/HorizonBackdrop.js';
import { GroundPlane25D } from '../render/GroundPlane25D.js';
import { BillboardRenderer } from '../render/BillboardRenderer.js';
import { Lighting25D } from '../render/Lighting25D.js';
import { buildAll25DTextures } from '../render/TextureAtlas.js';

/**
 * Main playable 2.5D scene featuring:
 * - Third-person rear-follow perspective camera (RearCamera25D)
 * - Northern aurora parallax sky & glacial mountains (HorizonBackdrop)
 * - Perspective-mapped WebGL snow ground plane + ice shimmer + fog (GroundPlane25D)
 * - Strict depth-sorted 2.5D billboards with multi-angle Santa/Oggy/Jack (BillboardRenderer)
 * - Half-resolution dynamic multiply lightmap (Lighting25D) — zero per-sprite postFX FBOs!
 * - All original gameplay, physics, bosses, companions, star restoration, gifts & mobile controls
 */
export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.GAME });
    this.rearCamera = null;
    this.horizon = null;
    this.groundPlane = null;
    this.billboardRenderer = null;
    this.lighting = null;

    this.santa = null;
    this.companions = null;
    this.projectiles = null;
    this.combat = null;
    this.bosses = null;
    this.objectives = null;
    this.restoration = null;
    this.world = null;
    this.particles = null;
    this.weather = null;
    this.progression = null;
    this.xpText = null;
    this.xpBarFill = null;

    this.practiceTargets = [];
    this.villageMonsters = [];
    this.minimapVisible = true;
    this.minimapGroup = null;
    this.minimapMobDots = [];
    this.minimapDirIndicator = null;
    this.currentInteractable = null;
    this.currentRegion = '';
    this.interactPrompt = null;
    this.toastText = null;
    this.regionText = null;
    this.heartIcons = [];
    this.abilityBarFill = null;
    this.abilityLabel = null;
    this.chargedBarFill = null;
    this.chargedLabel = null;
    this.companionBarFill = null;
    this.companionHpText = null;
    this.objectiveHud = null;
    this.bossHud = null;
    this.minimapSantaDot = null;
    this.minimapTargetRing = null;
    this.minimapConfig = null;
    this.frozenAtmosphere = null;

    this.elapsedMs = 0;
    this.isCompletingMission = false;
    this.isDefeatTransitioning = false;
    this.isPaused = false;
    this.pauseOverlay = null;
    this.timerText = null;
    this.giftText = null;
    this.giftsCollected = 0;
    this.totalGifts = 5;
    this.giftPickups = [];
    this.mobileControls = null;

    // Reusable buffers to avoid per-frame allocations
    this._lights = [];
    this._lastAbilityKey = '';
    this._lastChargedKey = '';
    this._lastTimerSec = -1;
    this._projScratch = { sx: 0, sy: 0, scale: 1, visible: false };
  }

  create() {
    this.elapsedMs = 0;
    this.isCompletingMission = false;
    this.isDefeatTransitioning = false;
    this.isPaused = false;
    this.pauseOverlay = null;
    this.giftsCollected = 0;
    this.giftPickups = [];
    this._lastAbilityKey = '';
    this._lastChargedKey = '';
    this._lastTimerSec = -1;

    // Reset HUD references before createHud() so callbacks during create() never touch destroyed objects
    this.heartIcons = [];
    this.abilityBarFill = null;
    this.abilityLabel = null;
    this.chargedBarFill = null;
    this.chargedLabel = null;
    this.companionBarFill = null;
    this.companionHpText = null;
    this.xpBarFill = null;
    this.xpText = null;
    this.objectiveHud = null;
    this.bossHud = null;
    this.toastText = null;
    this.regionText = null;
    this.timerText = null;
    this.giftText = null;
    this.minimapSantaDot = null;
    this.minimapEnemyDot = null;
    this.minimapTargetRing = null;
    this.minimapDirIndicator = null;
    this.minimapMobDots = [];
    this.minimapGroup = null;
    this.minimapConfig = null;

    // Ensure procedural 2.5D textures exist even if jumping straight to GameScene
    buildAll25DTextures(this);

    // Keep Phaser's main 2D camera locked on logical stage center (RearCamera25D owns projection!)
    this.cameras.main.stopFollow();
    this.cameras.main.setZoom(1);
    this.cameras.main.centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    this.cameras.main.fadeIn(500, 4, 13, 29);

    this.input.addPointer(2);
    audioManager.unlock(this);
    audioManager.stopMusic(120);
    audioManager.playHeroEntryAndCombat(false);

    // 1. Initialize 2.5D rear-follow camera, northern horizon sky, billboard sorter & lightmap
    this.rearCamera = new RearCamera25D(WORLD_WIDTH, WORLD_HEIGHT);
    this.horizon = new HorizonBackdrop(this, WORLD_WIDTH);
    this.billboardRenderer = new BillboardRenderer(this, this.rearCamera);
    this.lighting = new Lighting25D(this, this.rearCamera);

    // 2. Ground plane & world layout (creates arenas + baked compact ground map texture)
    const initialLake = new Phaser.Geom.Ellipse(1930, 1620, 560, 290);
    const initialTreePos = { x: WORLD_WIDTH / 2, y: 1020 };

    this.particles = new ParticleManager(this, WORLD_WIDTH, WORLD_HEIGHT, this.rearCamera, null);
    this.world = new World(this, this.particles, this.billboardRenderer);
    this.world.build();

    // Now that `world_ground_map` exists, spin up the perspective-mapped GroundPlane25D shader
    this.groundPlane = new GroundPlane25D(
      this,
      WORLD_WIDTH,
      WORLD_HEIGHT,
      this.world.lakeRect || initialLake,
      this.world.centralTreePos || initialTreePos
    );
    this.particles.groundPlane = this.groundPlane;
    this.particles.createSnowfall();

    // Monster-defeat XP & 6-level Oggy Power Evolution system
    this.progression = new ProgressionManager({
      onChange: (snap) => this.updateXpHud(snap),
      onKill: (reward, powerScore) => {
        const oggy = this.companions?.oggy;
        if (oggy && this.particles) {
          this.particles.spawnGroundWave(oggy.x, oggy.y, 72, 0x76e8ff, 340);
          this.particles.spawnLightBurst(oggy.x, oggy.y, 0xffe49e, 10, 32);
        }
        this.showToast(`POWER INCREASED! (+${reward} XP · PWR ${powerScore})`);
        audioManager.playPowerUpSfx();
      },
      onLevelUp: (level, abilityLabel) => {
        const oggy = this.companions?.oggy;
        if (oggy && this.particles) {
          this.particles.spawnGroundWave(oggy.x, oggy.y, 135, 0xfff3c4, 600);
          this.particles.spawnLightBurst(oggy.x, oggy.y, 0x52b8ff, 22, 42);
        }
        this.showToast(`LEVEL ${level} UNLOCKED: ${abilityLabel.toUpperCase()}!`);
        audioManager.playPowerUpSfx();
      },
    });

    // Dynamic weather manager (default: snowy Christmas village; press V to cycle snow / blizzard / sleet)
    this.weather = new WeatherManager(this, {
      world: this.world,
      rearCamera: this.rearCamera,
      groundPlane: this.groundPlane,
      particles: this.particles,
      mode: WEATHER_MODES.SNOW,
    });
    this.weatherKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.V);
    this.weatherKey.on('down', () => {
      if (this.isPaused || !this.weather) return;
      const mode = this.weather.cycleMode();
      this.showToast(`Weather: ${mode.replace('_', ' ').toUpperCase()}`);
    });

    // Snap camera behind Santa's spawn looking north toward the Central Christmas Tree & Castle!
    this.rearCamera.snapTo(this.world.spawnPos.x, this.world.spawnPos.y);

    // 3. Pooled 2.5D projectile manager (zero per-sprite postFX FBOs, zero friendly fire)
    this.projectiles = new ProjectileManager(this, {
      billboardRenderer: this.billboardRenderer,
      rearCamera: this.rearCamera,
      groundPlane: this.groundPlane,
      particleManager: this.particles,
    });

    // 4. Playable Santa with multi-angle rear/front/side sprite & ground-plane raycast aiming
    this.santa = new Santa(this, this.world.spawnPos.x, this.world.spawnPos.y, {
      projectileManager: this.projectiles,
      rearCamera: this.rearCamera,
      billboardRenderer: this.billboardRenderer,
      groundPlane: this.groundPlane,
      particleManager: this.particles,
      onInteract: () => this.handleInteraction(),
      onHealthChange: (hearts, max) => this.updateHeartsHud(hearts, max),
      onCooldownChange: (state) => this.updateAbilityHud(state),
    });

    // Oggy & Jack AI companions sharing one 100 HP pool
    this.companions = new CompanionManager(this, this.santa, this.world.obstacles, {
      projectileManager: this.projectiles,
      billboardRenderer: this.billboardRenderer,
      particleManager: this.particles,
      groundPlane: this.groundPlane,
      rearCamera: this.rearCamera,
      onHealthChange: (hp, maxHp, available) => this.updateCompanionHud(hp, maxHp, available),
      onStatusMessage: (msg) => this.showToast(msg),
    });

    // Position the reusable rear-follow camera directly BEHIND Oggy looking forward!
    this.cameraFollowMode = CAMERA_25D.followTarget || 'oggy';
    const initialAnchor =
      this.cameraFollowMode === 'oggy' && this.companions?.oggy
        ? this.companions.oggy
        : this.santa;
    this.rearCamera.setTarget(initialAnchor);
    this.rearCamera.snapTo(initialAnchor.x, initialAnchor.y, 0);

    // Toggle camera follow target cleanly with C key (default: Oggy)
    this.camToggleKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.C);
    this.camToggleKey.on('down', () => {
      if (this.isPaused || this.isCompletingMission || this.isDefeatTransitioning) return;
      this.cameraFollowMode = this.cameraFollowMode === 'oggy' ? 'santa' : 'oggy';
      this.showToast(
        this.cameraFollowMode === 'oggy'
          ? 'Camera: Following behind Oggy'
          : 'Camera: Following behind Santa'
      );
    });

    // 6. Combat collision & projected floating damage resolver
    this.combat = new CombatManager(
      this,
      this.projectiles,
      this.santa,
      this.companions,
      this.world.obstacles
    );

    this.physics.add.collider(this.santa, this.world.obstacles);

    // Respawning 2.5D Frost Crystal practice targets near Central Plaza
    this.createPracticeTargets();

    // Roaming fantasy village snow monsters (4 unique types with 6-state AI)
    this.villageMonsters = spawnVillageMonsters(this, this.world, {
      billboardRenderer: this.billboardRenderer,
      projectileManager: this.projectiles,
      groundPlane: this.groundPlane,
      rearCamera: this.rearCamera,
      particles: this.particles,
      combat: this.combat,
    });

    // 7. Boss progression manager (strictly one boss at a time; Dragon always 3rd)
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

    // 8. Objective tracker & hold-E star purification ritual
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
          const level = this.world ? this.world.restorationLevel : 0;
          this.horizon.setRestorationLevel(level);
          this.groundPlane.setRestorationLevel(level);
          this.lighting.setRestorationLevel(level);
          this.billboardRenderer.setFogColor(
            level > 0.45 ? CAMERA_25D.fogColorRestored : CAMERA_25D.fogColorFrozen
          );
          if (this.frozenAtmosphere) {
            this.frozenAtmosphere.setAlpha(Math.max(0.08, 1 - level * 0.85));
          }
          this.updateObjectiveHud();
        },
        onStatusMessage: (msg) => this.showToast(msg),
        onUniverseRestored: () => this.events.emit('christmas-universe-restored'),
      }
    );

    // 9. Lightweight screen-sized edge vignette (replaces 3200x3200 overdraw!)
    this.createFrozenAtmosphere();

    // Screen-space projected interaction prompt
    this.interactPrompt = this.add
      .text(0, 0, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fff3c4',
        backgroundColor: 'rgba(5, 18, 36, 0.92)',
        padding: { x: 10, y: 5 },
      })
      .setOrigin(0.5)
      .setDepth(68)
      .setVisible(false);

    // 10. Non-overlapping HUD + Objective Panel + Boss Bar + Minimap + Gifts + Mobile Controls
    this.createHud();
    this.createObjectiveHud();
    this.createBossHud();
    this.createMinimap();
    this.createCollectibleGifts();
    this.createMobileControls();

    // Initial projection sync so frame 1 is instantly composed
    this.groundPlane.update(0, this.rearCamera);
    this.horizon.update(0, this.rearCamera);
    this.billboardRenderer.update();

    this.onResizeHandler = () => {
      this.drawFrozenVignette();
      if (this.horizon) this.horizon.updateViewSize();
    };
    this.scale.on('resize', this.onResizeHandler);

    this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.escKey.on('down', () => {
      if (!this.isDefeatTransitioning && !this.isCompletingMission) {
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
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
  }

  update(time, delta) {
    if (!this.santa || !this.world || this.isPaused) return;
    const dtSec = Math.min(delta / 1000, 0.05);

    if (!this.isCompletingMission && !this.isDefeatTransitioning) {
      this.elapsedMs += delta;
      this.updateTimerHud();
    }

    // Clear dynamic ground-plane overlay once per frame before drawing rings/telegraphs/aim
    this.groundPlane.overlay.clear();

    // 1. Update simulation entities in ground-plane world coords (wx, wy)
    this.santa.update(time, delta);
    this.checkGiftPickups(time);

    if (this.projectiles) {
      this.projectiles.update(delta);
    }

    const activeEnemies = this.combat ? this.combat.getActiveEnemies() : [];
    if (this.companions) {
      this.companions.update(time, delta, activeEnemies);
    }

    if (this.bosses) {
      this.bosses.update(time, delta);
    }

    if (this.villageMonsters && this.villageMonsters.length > 0) {
      const targetForMobs = this.companions?.oggy?.active ? this.companions.oggy : this.santa;
      for (let i = this.villageMonsters.length - 1; i >= 0; i -= 1) {
        const mob = this.villageMonsters[i];
        if (!mob || mob.isDead || !mob.active) {
          this.villageMonsters.splice(i, 1);
          continue;
        }
        mob.updateAI(time, delta, targetForMobs, this.world.obstacles);
      }
    }

    // Footprints in snow (or skating sparkles across Frozen Ponds) trailing behind Oggy
    const footActor = this.companions?.oggy?.active ? this.companions.oggy : this.santa;
    const onIce = this.world.isOnFrozenLake(footActor.x, footActor.y + 12);
    this.particles.updateFootprints(footActor, delta, onIce);
    this.particles.update(delta);
    if (this.weather) {
      this.weather.update(time, delta);
    }

    // 2. Smooth rotatable third-person rear-follow camera behind Oggy (or configured target)
    // Falls back gently to Santa only if Oggy is temporarily recovering (zero sudden jump!)
    const activeBoss = this.bosses ? this.bosses.getActiveBoss() : null;
    const oggyReady = Boolean(this.companions?.available && this.companions?.oggy?.active);
    const followActor =
      this.cameraFollowMode === 'oggy' && oggyReady ? this.companions.oggy : this.santa;
    this.rearCamera.setTarget(followActor);
    const targetVx = followActor.body?.velocity?.x ?? 0;
    const targetVy = followActor.body?.velocity?.y ?? 0;
    const targetHeading =
      followActor === this.companions?.oggy ? followActor.headingAngle : null;

    this.rearCamera.update(
      dtSec,
      followActor.x,
      followActor.y,
      targetVx,
      targetVy,
      targetHeading,
      activeBoss
    );

    // 3. Render 2.5D perspective environment layers
    this.horizon.update(time, this.rearCamera);
    this.groundPlane.update(time, this.rearCamera);
    this.world.update(time, delta, this.groundPlane, this.rearCamera);
    this.billboardRenderer.update();

    // 4. Update dynamic half-resolution lighting pass
    this._lights.length = 0;
    this.world.collectLights(this._lights);
    // Santa's warm lantern
    this._lights.push({
      x: this.santa.x,
      y: this.santa.y,
      z: 36,
      radius: 210,
      color: 0xffdca0,
      intensity: 0.92,
    });
    // Oggy frost aura & Jack cruiser headlights
    if (this.companions?.available) {
      if (this.companions.oggy?.active) {
        this._lights.push({
          x: this.companions.oggy.x,
          y: this.companions.oggy.y,
          z: 28,
          radius: 130,
          color: 0x76e1ff,
          intensity: 0.56,
        });
      }
      if (this.companions.jack?.active) {
        const j = this.companions.jack;
        this._lights.push({
          x: j.x + Math.cos(j.headingAngle) * 72,
          y: j.y + Math.sin(j.headingAngle) * 72,
          z: 22,
          radius: 175,
          color: 0xffe8a6,
          intensity: 0.68,
        });
      }
    }
    // Active boss elemental aura
    if (activeBoss) {
      this._lights.push({
        x: activeBoss.x,
        y: activeBoss.y,
        z: (activeBoss.z ?? 0) + 46,
        radius: 260,
        color: activeBoss.accent,
        intensity: 0.78,
      });
    }
    this.lighting.update(this._lights);

    // 5. Star restoration hold-E system & projected world prompts
    const nearStar = this.restoration ? this.restoration.update(time, delta) : null;

    if (nearStar) {
      this.currentInteractable = null;
      const p = this.rearCamera.worldToScreen(
        nearStar.x,
        nearStar.y + 18,
        nearStar.kind === 'central' ? 280 : 148,
        this._projScratch
      );
      if (p.visible) {
        this.interactPrompt
          .setText(this.restoration.getPromptForTarget(nearStar))
          .setPosition(
            Phaser.Math.Clamp(p.sx, 160, p.sy < 155 ? GAME_WIDTH - 340 : GAME_WIDTH - 160),
            Phaser.Math.Clamp(p.sy, 136, GAME_HEIGHT - 90)
          )
          .setVisible(true);
      } else {
        this.interactPrompt.setVisible(false);
      }
    } else {
      this.currentInteractable = this.world.findNearestInteractable(this.santa.x, this.santa.y);
      if (this.currentInteractable && this.currentInteractable.kind === 'house') {
        const p = this.rearCamera.worldToScreen(
          this.currentInteractable.x,
          this.currentInteractable.y,
          this.currentInteractable.z ?? 100,
          this._projScratch
        );
        if (p.visible) {
          this.interactPrompt
            .setText(this.currentInteractable.prompt)
            .setPosition(
              Phaser.Math.Clamp(p.sx, 160, p.sy < 155 ? GAME_WIDTH - 340 : GAME_WIDTH - 160),
              Phaser.Math.Clamp(p.sy, 136, GAME_HEIGHT - 90)
            )
            .setVisible(true);
        } else {
          this.interactPrompt.setVisible(false);
        }
      } else {
        this.interactPrompt.setVisible(false);
      }
    }

    // 6. Update region indicator banner when crossing zone borders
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
    this.villageMonsters = [];
    this.minimapVisible = true;
    this.minimapGroup = null;
    this.minimapMobDots = [];
    this.minimapDirIndicator = null;

    positions.forEach((pos, idx) => {
      const target = this.add.image(pos.x, pos.y, 'sparkle_gold').setVisible(false);
      this.physics.add.existing(target, true);
      target.maxHp = 120;
      target.hp = target.maxHp;
      target.isDead = false;

      const proxy = this.add.image(0, 0, 'prop_target_crystal').setOrigin(0.5, 0.88);
      const shadow = this.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);
      const halo = this.add
        .image(0, 0, 'fx_glow_halo')
        .setTint(0x36ffaa)
        .setBlendMode(Phaser.BlendModes.ADD);

      const entry = this.billboardRenderer.register({
        sprite: proxy,
        shadow,
        halo,
        getPos: () => ({
          x: target.x,
          y: target.y,
          z: 18 + Math.sin(this.time.now * 0.0035 + idx * 2) * 8,
          sortY: target.y,
        }),
        baseScale: 1.0,
        shadowScaleX: 0.62,
        shadowScaleY: 0.45,
        haloScale: 1.15,
        haloAlpha: 0.44,
        haloOffsetY: -28,
        isActive: () => !target.isDead,
      });

      target.takeDamage = (dmg) => {
        if (target.isDead) return;
        target.hp -= dmg;
        entry.baseTint = 0xffe49e;
        this.time.delayedCall(90, () => {
          if (!target.isDead) entry.baseTint = 0xffffff;
        });
        if (target.hp <= 0) {
          target.isDead = true;
          target.body.enable = false;
          this.particles.spawnLightBurst(target.x, target.y, 0x4dff9e, 14, 34);
          this.time.delayedCall(3500, () => {
            target.hp = target.maxHp;
            target.isDead = false;
            target.body.enable = true;
          });
        }
      };

      this.combat.registerEnemy(target);
      this.practiceTargets.push(target);
    });
  }

  createFrozenAtmosphere() {
    this.frozenAtmosphere = this.add.graphics().setDepth(60);
    this.drawFrozenVignette();
  }

  drawFrozenVignette() {
    if (!this.frozenAtmosphere) return;
    const cam = this.cameras.main;
    const vw = Math.max(GAME_WIDTH, Math.ceil(cam?.worldView?.width || GAME_WIDTH));
    const vh = Math.max(GAME_HEIGHT, Math.ceil(cam?.worldView?.height || GAME_HEIGHT));
    const left = GAME_WIDTH / 2 - vw / 2;
    const top = GAME_HEIGHT / 2 - vh / 2;

    this.frozenAtmosphere.clear();
    this.frozenAtmosphere.lineStyle(44, 0x030a18, 0.36);
    this.frozenAtmosphere.strokeRect(left, top, vw, vh);
  }

  createObjectiveHud() {
    const x = GAME_WIDTH - 20;
    const y = 66;
    const w = 286;
    const h = 62;

    const bg = this.add.graphics().setDepth(79);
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
      .setDepth(80);

    const descText = this.add
      .text(x - w + 12, y + 40, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '12px',
        color: COLORS.iceLight,
        wordWrap: { width: w - 24 },
      })
      .setOrigin(0, 0.5)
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
    // Top-left: Santa Hearts
    this.add
      .text(24, 18, 'SANTA', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
        letterSpacing: 2.5,
      })
      .setDepth(80);

    this.heartIcons = [];
    for (let i = 0; i < 3; i += 1) {
      const heart = this.add
        .text(24 + i * 34, 34, '♥', {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '28px',
          color: '#ff4b5c',
          stroke: '#1e0810',
          strokeThickness: 4,
        })
        .setDepth(80);
      this.heartIcons.push(heart);
    }

    // Shared Companion Health Bar (Oggy & Jack: 100 HP) directly under hearts
    const compX = 24;
    const compY = 88;
    const compW = 212;
    const compH = 12;
    this.companionBarBounds = { compX, compY, compW, compH };

    this.companionHpText = this.add
      .text(compX, 70, 'OGGY & JACK  ·  100 / 100 HP', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#9ee8ff',
        letterSpacing: 1.4,
      })
      .setDepth(80);

    const compFrame = this.add.graphics().setDepth(79);
    compFrame.fillStyle(0x061529, 0.88);
    compFrame.fillRoundedRect(compX - 3, compY - 3, compW + 6, compH + 6, 7);
    compFrame.lineStyle(1.5, 0x5be3ff, 0.65);
    compFrame.strokeRoundedRect(compX - 3, compY - 3, compW + 6, compH + 6, 7);

    this.companionBarFill = this.add.graphics().setDepth(80);
    this.updateCompanionHud(100, 100, true);

    // XP Bar, Level indicator & Monster-defeat counter directly beneath Oggy HP
    const xpX = 24;
    const xpY = 124;
    const xpW = 212;
    const xpH = 8;
    this.xpBarBounds = { xpX, xpY, xpW, xpH };

    this.xpText = this.add
      .text(xpX, 108, 'LV.1 SNOW BLAST · 0/80 XP · KILLS: 0', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ffe49e',
        letterSpacing: 1.1,
      })
      .setDepth(80);

    const xpFrame = this.add.graphics().setDepth(79);
    xpFrame.fillStyle(0x061529, 0.88);
    xpFrame.fillRoundedRect(xpX - 2, xpY - 2, xpW + 4, xpH + 4, 5);
    xpFrame.lineStyle(1, 0xf5c451, 0.6);
    xpFrame.strokeRoundedRect(xpX - 2, xpY - 2, xpW + 4, xpH + 4, 5);

    this.xpBarFill = this.add.graphics().setDepth(80);

    // Bottom-left combat ability bars (spaced cleanly with zero text overlap)
    const barX = 24;
    const barY = GAME_HEIGHT - 64;
    const barW = 166;
    const barH = 12;
    this.abilityBarBounds = { barX, barY, barW, barH };

    const abilityBg = this.add.graphics().setDepth(79);
    abilityBg.fillStyle(0x051326, 0.82);
    abilityBg.fillRoundedRect(barX - 10, barY - 28, 372, 48, 10);
    abilityBg.lineStyle(1.4, 0x6cb5f5, 0.55);
    abilityBg.strokeRoundedRect(barX - 10, barY - 28, 372, 48, 10);

    this.abilityLabel = this.add
      .text(barX, barY - 18, 'NOVA [SPACE]: READY', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: COLORS.iceLight,
        letterSpacing: 1.1,
      })
      .setDepth(80);

    const frame = this.add.graphics().setDepth(79);
    frame.fillStyle(0x061529, 0.88);
    frame.fillRoundedRect(barX - 2, barY - 2, barW + 4, barH + 4, 6);
    frame.lineStyle(1.2, 0x6cb5f5, 0.65);
    frame.strokeRoundedRect(barX - 2, barY - 2, barW + 4, barH + 4, 6);

    this.abilityBarFill = this.add.graphics().setDepth(80);

    const qX = barX + barW + 28;
    const qY = barY;
    const qW = 158;
    const qH = 12;
    this.chargedBarBounds = { qX, qY, qW, qH };

    this.chargedLabel = this.add
      .text(qX, qY - 18, 'CHARGED [Q]: READY', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: COLORS.iceLight,
        letterSpacing: 1.2,
      })
      .setDepth(80);

    const qFrame = this.add.graphics().setDepth(79);
    qFrame.fillStyle(0x061529, 0.88);
    qFrame.fillRoundedRect(qX - 2, qY - 2, qW + 4, qH + 4, 6);
    qFrame.lineStyle(1.2, 0x6cb5f5, 0.65);
    qFrame.strokeRoundedRect(qX - 2, qY - 2, qW + 4, qH + 4, 6);

    this.chargedBarFill = this.add.graphics().setDepth(80);

    // Top-center region banner (clean open sky above boss bar!)
    const bannerBg = this.add.graphics().setDepth(79);
    bannerBg.fillStyle(0x06162b, 0.84);
    bannerBg.fillRoundedRect(GAME_WIDTH / 2 - 144, 14, 288, 34, 17);
    bannerBg.lineStyle(1.5, 0x6cb5f5, 0.58);
    bannerBg.strokeRoundedRect(GAME_WIDTH / 2 - 144, 14, 288, 34, 17);

    this.regionText = this.add
      .text(GAME_WIDTH / 2, 31, 'CENTRAL PLAZA', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
        letterSpacing: 2.5,
      })
      .setOrigin(0.5)
      .setDepth(80);

    // Top-right Timer & Gift Counter badges
    const statsBg = this.add.graphics().setDepth(79);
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
      .setDepth(80);

    // Top-right Pause button
    const menuBtn = this.add.container(GAME_WIDTH - 92, 38).setDepth(80);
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
        GAME_HEIGHT - 20,
        'WASD: Move · Mouse: Aim · Click: Snowball · Q: Charged · SPACE: Nova · E: Interact · C: Cam',
        {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '12px',
          color: '#cde7ff',
          backgroundColor: 'rgba(4, 13, 29, 0.72)',
          padding: { x: 10, y: 4 },
        }
      )
      .setOrigin(0, 0.5)
      .setDepth(80);

    // Feedback toast message below boss bar
    this.toastText = this.add
      .text(GAME_WIDTH / 2, 146, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
        backgroundColor: 'rgba(4, 13, 29, 0.88)',
        padding: { x: 16, y: 7 },
      })
      .setOrigin(0.5)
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

    // Toggleable minimap container (press M to show/hide)
    this.minimapGroup = this.add.container(0, 0).setDepth(79);
    const mapToggle = this.add
      .text(mx + mw, my - 14, '[M] HIDE', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ffe49e',
        backgroundColor: 'rgba(5, 19, 38, 0.85)',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(1, 0.5)
      .setDepth(84)
      .setInteractive({ useHandCursor: true });
    const toggleMinimap = () => {
      this.minimapVisible = !this.minimapVisible;
      const vis = this.minimapVisible;
      this.minimapGroup.setVisible(vis);
      this.minimapSantaDot.setVisible(vis);
      if (this.minimapDirIndicator) this.minimapDirIndicator.setVisible(vis);
      if (!vis && this.minimapEnemyDot) this.minimapEnemyDot.setVisible(false);
      if (!vis) this.minimapMobDots.forEach((d) => d.setVisible(false));
      mapToggle.setText(vis ? '[M] HIDE' : '[M] MAP');
    };
    mapToggle.on('pointerdown', toggleMinimap);
    this.minimapKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.M);
    this.minimapKey.on('down', toggleMinimap);

    const g = this.add.graphics().setDepth(79);
    g.fillStyle(0x051326, 0.86);
    g.fillRoundedRect(mx - 4, my - 4, mw + 8, mh + 8, 8);
    g.lineStyle(1.5, 0x6cb5f5, 0.7);
    g.strokeRoundedRect(mx - 4, my - 4, mw + 8, mh + 8, 8);
    this.minimapGroup.add(g);

    g.lineStyle(4, 0x2c527a, 0.85);
    g.lineBetween(mx + (WORLD_WIDTH / 2) * sx, my + 240 * sy, mx + (WORLD_WIDTH / 2) * sx, my + 1880 * sy);
    g.lineBetween(mx + 340 * sx, my + 1088 * sy, mx + 2480 * sx, my + 1088 * sy);

    g.fillStyle(0x4ea6dc, 0.72);
    g.fillEllipse(
      mx + this.world.lakeRect.x * sx,
      my + this.world.lakeRect.y * sy,
      this.world.lakeRect.width * sx,
      this.world.lakeRect.height * sy
    );

    g.fillStyle(0x40b878, 0.95);
    g.fillCircle(
      mx + this.world.centralTreePos.x * sx,
      my + this.world.centralTreePos.y * sy,
      4.5
    );

    this.world.arenas.forEach((arena) => {
      g.lineStyle(1.5, arena.accent, 0.9);
      g.strokeCircle(mx + arena.x * sx, my + arena.y * sy, arena.radius * sx);
      g.fillStyle(arena.accent, 0.95);
      g.fillCircle(mx + arena.x * sx, my + arena.y * sy, 3);
    });

    this.minimapTargetRing = this.add
      .circle(0, 0, 9, 0xfff3c4, 0)
      .setStrokeStyle(2, 0xfff3c4, 0.95)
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

    // Blue marker for Oggy + direction indicator arrow synchronized with rear-follow camera yaw
    this.minimapSantaDot = this.add
      .circle(mx + this.santa.x * sx, my + this.santa.y * sy, 4.5, 0x36b5ff, 1)
      .setStrokeStyle(1.5, 0xffffff, 1)
      .setDepth(82);

    this.minimapDirIndicator = this.add.graphics().setDepth(81);

    // Live real-time enemy/boss tracking dot on minimap (red)
    this.minimapEnemyDot = this.add
      .circle(0, 0, 5, 0xff4b5c, 1)
      .setStrokeStyle(1.5, 0xffffff, 1)
      .setDepth(83)
      .setVisible(false);

    this.minimapMobDots = [];
    for (let i = 0; i < 8; i += 1) {
      this.minimapMobDots.push(
        this.add.circle(0, 0, 3, 0xff4b5c, 0.92).setDepth(82).setVisible(false)
      );
    }

    this.add
      .text(mx, my - 14, 'VILLAGE MAP', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#a9d6ff',
        letterSpacing: 1.2,
      })
      .setOrigin(0, 0.5)
      .setDepth(80);
  }

  updateMinimap() {
    if (!this.minimapSantaDot || !this.minimapConfig || !this.minimapVisible) return;
    const { mx, my, sx, sy } = this.minimapConfig;
    const playerRef = this.companions?.oggy?.active ? this.companions.oggy : this.santa;
    const px = mx + playerRef.x * sx;
    const py = my + playerRef.y * sy;
    this.minimapSantaDot.setPosition(px, py);

    // Player direction indicator synchronized with RearCamera25D forward vector
    if (this.minimapDirIndicator && this.rearCamera) {
      this.minimapDirIndicator.clear();
      this.minimapDirIndicator.lineStyle(2, 0x7ce8ff, 0.95);
      this.minimapDirIndicator.lineBetween(
        px,
        py,
        px + this.rearCamera.fwdX * 11,
        py + this.rearCamera.fwdY * 11
      );
    }

    // Real-time roaming village monster markers (distinct color/size per enemy category!)
    for (let i = 0; i < this.minimapMobDots.length; i += 1) {
      const dot = this.minimapMobDots[i];
      const mob = this.villageMonsters?.[i];
      if (mob && mob.active && !mob.isDead) {
        dot
          .setPosition(mx + mob.x * sx, my + mob.y * sy)
          .setFillStyle(mob.mapColor ?? 0xff4b5c, 1)
          .setRadius(mob.mapRadius ?? 3)
          .setVisible(true);
      } else {
        dot.setVisible(false);
      }
    }

    // Real-time boss tracker dot (distinct color per boss category)
    if (this.minimapEnemyDot && this.bosses) {
      const boss = this.bosses.getActiveBoss();
      if (boss && boss.active && !boss.isDead) {
        const bossCol =
          boss.bossId === 'frozen_sky_dragon'
            ? 0xff3b6b
            : boss.bossId === 'ice_spinosaurus'
              ? 0x8be2ff
              : 0x36ffaa;
        this.minimapEnemyDot
          .setPosition(mx + boss.x * sx, my + boss.y * sy)
          .setFillStyle(bossCol, 1)
          .setRadius(boss.bossId === 'frozen_sky_dragon' ? 6.2 : 5.2)
          .setVisible(true);
      } else {
        this.minimapEnemyDot.setVisible(false);
      }
    }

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
    const barW = 480;
    const barH = 16;
    const cx = GAME_WIDTH / 2;
    const topY = 88; // Cleanly below top-center region banner (y=14..48) with zero overlap!

    const root = this.add.container(0, 0).setDepth(90).setVisible(false);

    const frame = this.add.graphics();
    frame.fillStyle(0x051120, 0.92);
    frame.fillRoundedRect(cx - barW / 2 - 12, topY - 26, barW + 24, barH + 38, 12);
    frame.lineStyle(2, 0x6cb5f5, 0.78);
    frame.strokeRoundedRect(cx - barW / 2 - 12, topY - 26, barW + 24, barH + 38, 12);

    const nameText = this.add
      .text(cx - barW / 2, topY - 12, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
        letterSpacing: 2,
      })
      .setOrigin(0, 0.5);

    const hpText = this.add
      .text(cx + barW / 2, topY - 12, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '12px',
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

  updateXpHud(snap) {
    if (!this.xpText || !this.xpBarFill || !this.xpBarBounds || !snap) return;
    const { xpX, xpY, xpW, xpH } = this.xpBarBounds;
    this.xpBarFill.clear();
    if (snap.ratio > 0) {
      this.xpBarFill.fillStyle(0xf5c451, 0.95);
      this.xpBarFill.fillRoundedRect(xpX, xpY, Math.max(4, xpW * snap.ratio), xpH, 4);
    }
    this.xpText.setText(
      `LV.${snap.level} ${snap.abilityLabel.toUpperCase()} · ${snap.xp}/${snap.nextXp} XP · KILLS: ${snap.monstersDefeated}`
    );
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
        ? `OGGY  ·  ${Math.round(hp)} / ${maxHp} HP`
        : 'OGGY  ·  RECOVERING (CHECKPOINT)'
    );
    this.companionHpText.setColor(available ? '#9ee8ff' : '#ff9ca6');
  }

  updateAbilityHud({ abilityRatio, abilityRemainingSec, chargedRatio, chargedRemainingSec }) {
    // Dirty-check HUD fills to eliminate per-frame Graphics clear/fill overhead!
    const aKey = `${Math.round(abilityRatio * 100)}_${abilityRemainingSec.toFixed(1)}`;
    if (aKey !== this._lastAbilityKey) {
      this._lastAbilityKey = aKey;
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
          ? 'NOVA [SPACE]: READY'
          : `NOVA [SPACE]: ${abilityRemainingSec.toFixed(1)}s`
      );
    }

    if (this.chargedBarFill && this.chargedBarBounds && chargedRatio !== undefined) {
      const qKey = `${Math.round(chargedRatio * 100)}_${chargedRemainingSec.toFixed(1)}`;
      if (qKey !== this._lastChargedKey) {
        this._lastChargedKey = qKey;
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
  }

  updateTimerHud() {
    if (!this.timerText) return;
    const totalSec = Math.floor(this.elapsedMs / 1000);
    if (totalSec === this._lastTimerSec) return;
    this._lastTimerSec = totalSec;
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

    giftSpots.forEach((spot, idx) => {
      const sprite = this.add.image(0, 0, `prop_gift_${idx % 5}`).setOrigin(0.5, 0.9);
      const shadow = this.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);
      const halo = this.add
        .image(0, 0, 'fx_glow_halo')
        .setTint(0xf5c451)
        .setBlendMode(Phaser.BlendModes.ADD);

      const giftObj = {
        x: spot.x,
        y: spot.y,
        sprite,
        collected: false,
        entry: null,
        phase: idx * 1.1,
      };

      giftObj.entry = this.billboardRenderer.register({
        sprite,
        shadow,
        halo,
        getPos: () => ({
          x: giftObj.x,
          y: giftObj.y,
          z: 8 + Math.abs(Math.sin(this.time.now * 0.0028 + giftObj.phase)) * 12,
          sortY: giftObj.y,
        }),
        baseScale: 0.95,
        shadowScaleX: 0.52,
        shadowScaleY: 0.42,
        haloScale: 1.0,
        haloAlpha: 0.46,
        haloOffsetY: -18,
        applyFogTint: false,
        isActive: () => !giftObj.collected,
      });

      this.giftPickups.push(giftObj);
    });
  }

  checkGiftPickups(timeMs) {
    if (!this.santa || this.giftPickups.length === 0) return;
    this.giftPickups.forEach((gift) => {
      if (gift.collected) return;
      // Subtle golden ground beacon beneath each hidden gift
      const pulse = 0.5 + 0.5 * Math.sin(timeMs * 0.004 + gift.phase);
      this.groundPlane.drawGroundRing(
        this.rearCamera,
        gift.x,
        gift.y,
        24 + pulse * 8,
        2,
        0xf5c451,
        0.45 + pulse * 0.25,
        0.06,
        16
      );

      if (Phaser.Math.Distance.Between(this.santa.x, this.santa.y, gift.x, gift.y) <= 46) {
        gift.collected = true;
        this.billboardRenderer.unregister(gift.entry);
        gift.sprite.destroy();
        this.giftsCollected += 1;
        if (this.giftText) {
          this.giftText.setText(`GIFTS: ${this.giftsCollected}/${this.totalGifts}`);
        }
        audioManager.playGiftCollectSfx();
        this.particles.spawnGroundWave(gift.x, gift.y, 76, 0xfff3c4, 380);
        this.particles.spawnLightBurst(gift.x, gift.y, 0xfff3c4, 16, 30);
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
    this.tweens.pauseAll();
    audioManager.pauseAll();

    const root = this.add.container(0, 0).setDepth(130);
    root.add(
      this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH + 600, GAME_HEIGHT + 600, 0x020812, 0.72)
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
    this.tweens.resumeAll();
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
    const root = this.add.container(0, 0).setDepth(95);

    const joyBaseX = 124;
    const joyBaseY = GAME_HEIGHT - 144;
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
      const pt = this.cameras.main.getWorldPoint(p.x, p.y);
      const dx = pt.x - joyBaseX;
      const dy = pt.y - joyBaseY;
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
      GAME_HEIGHT - 168,
      36,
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
    addTouchBtn(GAME_WIDTH - 184, GAME_HEIGHT - 156, 26, 'NOVA', 0x5be3ff, () => {
      this.santa.tryMagicalAbility();
    });
    addTouchBtn(GAME_WIDTH - 178, GAME_HEIGHT - 230, 26, 'Q', 0x7effc6, () => {
      this.santa.tryChargedSnowball();
    });
    addTouchBtn(
      GAME_WIDTH - 92,
      GAME_HEIGHT - 246,
      26,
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
    if (this.isCompletingMission || this.isDefeatTransitioning) return;
    this.isDefeatTransitioning = true;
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
    this.rearCamera.addShake(0.012, 0.4);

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

  cleanup() {
    if (this.onResizeHandler) {
      this.scale.off('resize', this.onResizeHandler);
      this.onResizeHandler = null;
    }
    if (this.escKey) {
      this.escKey.removeAllListeners();
      this.escKey = null;
    }
    if (this.camToggleKey) {
      this.camToggleKey.removeAllListeners();
      this.camToggleKey = null;
    }
    if (this.weatherKey) {
      this.weatherKey.removeAllListeners();
      this.weatherKey = null;
    }
    if (this.minimapKey) {
      this.minimapKey.removeAllListeners();
      this.minimapKey = null;
    }
    this.villageMonsters = [];
    if (this.weather) {
      this.weather.destroy();
      this.weather = null;
    }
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
    if (this.lighting) {
      this.lighting.destroy();
      this.lighting = null;
    }
    if (this.billboardRenderer) {
      this.billboardRenderer.destroy();
      this.billboardRenderer = null;
    }
    if (this.groundPlane) {
      this.groundPlane.destroy();
      this.groundPlane = null;
    }
    if (this.horizon) {
      this.horizon.destroy();
      this.horizon = null;
    }
    if (this.interactPrompt) {
      this.interactPrompt.destroy();
      this.interactPrompt = null;
    }
    if (this.frozenAtmosphere) {
      this.frozenAtmosphere.destroy();
      this.frozenAtmosphere = null;
    }
    this.combat = null;
    this.practiceTargets = [];
    this.villageMonsters = [];
    this.minimapVisible = true;
    this.minimapGroup = null;
    this.minimapMobDots = [];
    this.minimapDirIndicator = null;
    this.giftPickups = [];
    this.santa = null;
    this.world = null;
    this.rearCamera = null;
    this.pauseOverlay = null;
    this.mobileControls = null;
    this.heartIcons = [];
    this.abilityBarFill = null;
    this.abilityLabel = null;
    this.chargedBarFill = null;
    this.chargedLabel = null;
    this.companionBarFill = null;
    this.companionHpText = null;
    this.xpBarFill = null;
    this.xpText = null;
    this.objectiveHud = null;
    this.bossHud = null;
    this.toastText = null;
    this.regionText = null;
    this.timerText = null;
    this.giftText = null;
    this.minimapSantaDot = null;
    this.minimapEnemyDot = null;
    this.minimapTargetRing = null;
    this.minimapDirIndicator = null;
    this.minimapMobDots = [];
    this.minimapGroup = null;
    this.minimapConfig = null;
    this.isPaused = false;
    this.tweens.resumeAll();
    audioManager.stopVehicleAudio();
    audioManager.resumeAll();
  }
}
