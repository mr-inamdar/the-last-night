import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager.js';
import { SnowMonster } from '../enemies/SnowMonster.js';
import { IceSpinosaurus } from '../enemies/IceSpinosaurus.js';
import { IceDragon } from '../enemies/IceDragon.js';

/**
 * Orchestrates the 3 boss encounters with strict single-boss-at-a-time progression:
 * - First two bosses (Frost Beast & Ice Spinosaurus) appear in randomized order.
 * - Frozen Sky Dragon ALWAYS appears as the final (3rd) boss.
 * - Once defeated, a boss NEVER respawns.
 */
export class BossManager {
  constructor(scene, world, santa, companions, projectileManager, combatManager, options = {}) {
    this.scene = scene;
    this.world = world;
    this.santa = santa;
    this.companions = companions;
    this.projectiles = projectileManager;
    this.combat = combatManager;

    this.onBossHealthChange = options.onBossHealthChange ?? null;
    this.onStatusMessage = options.onStatusMessage ?? null;
    this.onBossDefeatedCallback = options.onBossDefeated ?? null;
    this.onAllDefeated = options.onAllDefeated ?? null;

    // Randomized order for the first two bosses; Dragon is ALWAYS final!
    const firstTwo = [
      { id: 'frost_beast', arenaId: 'frozen_village', BossClass: SnowMonster, label: 'Frost Beast (Frozen Village)' },
      { id: 'ice_spinosaurus', arenaId: 'frozen_forest', BossClass: IceSpinosaurus, label: 'Ice Spinosaurus (Frozen Forest)' },
    ];
    if (Math.random() < 0.5) {
      firstTwo.reverse();
    }

    this.order = [
      ...firstTwo,
      { id: 'frozen_sky_dragon', arenaId: 'north_pole_castle', BossClass: IceDragon, label: 'Frozen Sky Dragon (North Pole Castle)' },
    ];

    this.defeatedIds = new Set();
    this.currentIndex = 0;
    this.activeBoss = null;
  }

  getCurrentTargetArena() {
    if (this.currentIndex >= this.order.length) return null;
    const entry = this.order[this.currentIndex];
    return this.world.arenas.find((a) => a.id === entry.arenaId) ?? null;
  }

  getCurrentEntry() {
    return this.order[this.currentIndex] ?? null;
  }

  update(time, deltaMs) {
    // Update the single active boss if one is engaged
    if (this.activeBoss && !this.activeBoss.isDead) {
      this.activeBoss.updateBoss(time, deltaMs, this.santa, this.companions);
      return;
    }

    // Never spawn multiple bosses; only trigger the next un-defeated boss in order
    if (this.activeBoss || this.currentIndex >= this.order.length) return;

    const entry = this.order[this.currentIndex];
    if (this.defeatedIds.has(entry.id)) {
      this.currentIndex += 1;
      return;
    }

    const arena = this.world.arenas.find((a) => a.id === entry.arenaId);
    if (!arena || !this.santa) return;

    // Spawn the boss when Santa steps near its arena
    if (Phaser.Math.Distance.Between(this.santa.x, this.santa.y, arena.x, arena.y) <= arena.radius + 35) {
      this.spawnBoss(entry, arena);
    }
  }

  spawnBoss(entry, arena) {
    const boss = new entry.BossClass(this.scene, arena, this);
    this.activeBoss = boss;
    this.combat.registerEnemy(boss);

    // Subtle entrance burst & camera shake/zoom focus
    this.projectiles.spawnImpact(boss.x, boss.y, [boss.accent, 0xffffff], 22);
    if (this.scene.rearCamera) {
      this.scene.rearCamera.addShake(0.011, 0.34);
      this.scene.rearCamera.pulseZoom(0.11, 0.42);
    } else {
      this.scene.cameras.main.shake(300, 0.01);
    }

    this.notifyBossHealth(boss);
    if (boss.bossId === 'frozen_sky_dragon') {
      if (this.companions) this.companions.restoreAtCheckpoint();
      if (this.santa) this.santa.giftDeliveryOnly = true;
      this.showToast('FINAL BOSS: Frozen Sky Dragon awakened! Defeat it to save Christmas!');
    } else {
      this.showToast(`${boss.bossName} has awakened!`);
    }
    audioManager.playHeroEntryAndCombat(true);
  }

  onBossDefeated(boss) {
    this.defeatedIds.add(boss.bossId);
    this.combat.unregisterEnemy(boss);
    this.activeBoss = null;
    audioManager.stopBossCombatMusic();
    if (this.santa) this.santa.giftDeliveryOnly = false;

    // Reward checkpoint: restore HP + award boss XP & upgrades to Oggy!
    if (this.santa) this.santa.heal(1);
    if (this.companions) {
      this.companions.restoreAtCheckpoint();
    }
    if (this.scene.progression) {
      const xp = this.scene.progression.getRewardForType(boss.bossId);
      this.scene.progression.awardMonsterDefeat(xp, this.companions?.oggy ?? null, boss.bossId);
    }

    if (this.onBossHealthChange) {
      this.onBossHealthChange(null);
    }

    // Unlock the arena's star for Santa's hold-E restoration ritual
    if (this.onBossDefeatedCallback) {
      this.onBossDefeatedCallback(boss);
    }

    this.currentIndex += 1;
    if (this.currentIndex >= this.order.length) {
      this.showToast(`${boss.bossName} defeated! Hold [E] at the Star Shrine to restore it!`);
      // Slow-motion dramatic final boss defeat effect (cancellable on scene shutdown)
      if (this.scene?.physics?.world && this.scene?.tweens) {
        this.scene.physics.world.timeScale = 2.0;
        this.scene.tweens.timeScale = 0.45;
        this.scene.cameras.main.flash(420, 255, 240, 195, false);
        this._slowMoTimer = this.scene.time.delayedCall(1050, () => {
          this._slowMoTimer = null;
          if (this.scene?.physics?.world) this.scene.physics.world.timeScale = 1;
          if (this.scene?.tweens) this.scene.tweens.timeScale = 1;
        });
      }
      if (this.onAllDefeated) {
        this.onAllDefeated();
      }
    } else {
      this.showToast(`${boss.bossName} defeated! Hold [E] at the Star Shrine, then continue!`);
    }
  }

  notifyBossHealth(boss) {
    if (this.onBossHealthChange) {
      this.onBossHealthChange(
        boss && !boss.isDead
          ? {
              name: boss.bossName,
              title: boss.bossTitle,
              hp: boss.hp,
              maxHp: boss.maxHp,
              accent: boss.accent,
              status: boss.statusLabel,
            }
          : null
      );
    }
  }

  showToast(message) {
    if (this.onStatusMessage) {
      this.onStatusMessage(message);
    }
  }

  getActiveBoss() {
    return this.activeBoss && !this.activeBoss.isDead ? this.activeBoss : null;
  }

  destroy() {
    if (this._slowMoTimer) {
      this._slowMoTimer.remove(false);
      this._slowMoTimer = null;
    }
    if (this.scene?.physics?.world) this.scene.physics.world.timeScale = 1;
    if (this.scene?.tweens) this.scene.tweens.timeScale = 1;
    if (this.activeBoss) {
      this.activeBoss.destroy();
      this.activeBoss = null;
    }
  }
}
