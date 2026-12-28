/**
 * Oggy Power Evolution & XP Progression System (Levels 1..6).
 * Every defeated enemy awards enemy-specific XP and increases Oggy's power level.
 * Each level unlocks a genuinely functional magical ice ability:
 *   LEVEL 1 – Snow Blast         (basic magical snow attack)
 *   LEVEL 2 – Ice Shield         (temporary defensive protection absorbing 50% damage)
 *   LEVEL 3 – Frost Wave         (wider magical ice wave)
 *   LEVEL 4 – Ice Storm          (multiple magical ice projectiles)
 *   LEVEL 5 – Frozen Explosion   (powerful area-effect explosion)
 *   LEVEL 6 – Ultimate Ice Power (strongest radial frost volley & aura)
 */
export const LEVEL_TABLE = [
  { level: 1, xpReq: 0, label: 'Snow Blast', short: 'Snow Blast' },
  { level: 2, xpReq: 80, label: 'Ice Shield', short: 'Ice Shield' },
  { level: 3, xpReq: 190, label: 'Frost Wave', short: 'Frost Wave' },
  { level: 4, xpReq: 330, label: 'Ice Storm', short: 'Ice Storm' },
  { level: 5, xpReq: 520, label: 'Frozen Explosion', short: 'Frozen Boom' },
  { level: 6, xpReq: 760, label: 'Ultimate Ice Power', short: 'Ultimate Ice' },
];

export const ENEMY_XP_REWARDS = {
  evil_snowman: 35,
  snow_monster: 45,
  flying_snow_creature: 50,
  ice_monster: 60,
  ice_snow_monster: 90,
  snow_golem: 95,
  frost_beast: 140,
  ice_spinosaurus: 180,
  frozen_sky_dragon: 300,
};

export class ProgressionManager {
  constructor(options = {}) {
    this.monstersDefeated = 0;
    this.xp = 0;
    this.powerScore = 0;
    this.level = 1;
    this.onChange = options.onChange ?? null;
    this.onKill = options.onKill ?? null;
    this.onLevelUp = options.onLevelUp ?? null;
  }

  getNextThreshold() {
    const next = LEVEL_TABLE.find((l) => l.level === this.level + 1);
    return next ? next.xpReq : LEVEL_TABLE[LEVEL_TABLE.length - 1].xpReq;
  }

  getCurrentFloor() {
    const cur = LEVEL_TABLE.find((l) => l.level === this.level);
    return cur ? cur.xpReq : 0;
  }

  getProgressRatio() {
    if (this.level >= 6) return 1;
    const floor = this.getCurrentFloor();
    const next = this.getNextThreshold();
    return Math.min(1, Math.max(0, (this.xp - floor) / Math.max(1, next - floor)));
  }

  getAbilityLabel() {
    return LEVEL_TABLE.find((l) => l.level === this.level)?.label ?? 'Snow Blast';
  }

  getRewardForType(enemyType) {
    return ENEMY_XP_REWARDS[enemyType] ?? 40;
  }

  awardMonsterDefeat(xpAmount, oggy = null, enemyType = '') {
    const reward = xpAmount ?? this.getRewardForType(enemyType);
    this.monstersDefeated += 1;
    this.xp += reward;
    this.powerScore += Math.max(5, Math.round(reward * 0.4));

    // Apply incremental power boost on every single kill
    if (oggy) {
      oggy.powerLevel = this.level;
      oggy.bonusDamage = (oggy.bonusDamage ?? 0) + (reward >= 90 ? 4 : 2);
      oggy.attackCooldownMs = Math.max(360, oggy.attackCooldownMs - 8);
    }

    if (this.onKill) {
      this.onKill(reward, this.powerScore, enemyType);
    }

    while (this.level < 6 && this.xp >= this.getNextThreshold()) {
      this.level += 1;
      if (oggy) {
        this.applyUpgrade(oggy);
      }
      if (this.onLevelUp) {
        this.onLevelUp(this.level, this.getAbilityLabel());
      }
    }

    if (this.onChange) {
      this.onChange(this.getSnapshot());
    }
  }

  applyUpgrade(oggy) {
    oggy.powerLevel = this.level;
    if (this.level === 2) {
      // Level 2 – Ice Shield: activates protective frost shield reducing incoming damage by 50%
      oggy.iceShieldEnabled = true;
      oggy.iceShieldMs = 6000;
      oggy.attackCooldownMs = Math.max(520, Math.round(oggy.attackCooldownMs * 0.9));
    } else if (this.level === 3) {
      // Level 3 – Frost Wave: wider area snowstorm ring
      oggy.frostWaveRadius = 175;
      oggy.stormCooldownMs = Math.max(4200, Math.round(oggy.stormCooldownMs * 0.85));
      oggy.detectRange = Math.min(520, oggy.detectRange + 55);
    } else if (this.level === 4) {
      // Level 4 – Ice Storm: fires extra projectiles in volleys
      oggy.extraBolts = 2;
      oggy.maxSpeed = Math.min(340, oggy.maxSpeed + 26);
      oggy.attackCooldownMs = Math.max(420, Math.round(oggy.attackCooldownMs * 0.86));
    } else if (this.level === 5) {
      // Level 5 – Frozen Explosion: triggers high-damage AoE blast on storm cast
      oggy.frozenExplosionEnabled = true;
      oggy.stormCooldownMs = Math.max(3300, Math.round(oggy.stormCooldownMs * 0.84));
    } else if (this.level === 6) {
      // Level 6 – Ultimate Ice Power: 12-way storm + max speed + rapid casting
      oggy.ultimateUnlocked = true;
      oggy.extraBolts = 4;
      oggy.stormCooldownMs = 2800;
      oggy.attackCooldownMs = 340;
      oggy.maxSpeed = Math.min(365, oggy.maxSpeed + 22);
      oggy.iceShieldMs = 8000;
    }
  }

  getSnapshot() {
    return {
      monstersDefeated: this.monstersDefeated,
      xp: this.xp,
      powerScore: this.powerScore,
      nextXp: this.getNextThreshold(),
      level: this.level,
      ratio: this.getProgressRatio(),
      abilityLabel: this.getAbilityLabel(),
    };
  }
}
