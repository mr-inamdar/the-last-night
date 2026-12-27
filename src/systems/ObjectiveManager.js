const SESSION_KEY = 'the_last_light_mission_v1';

/**
 * Tracks session mission progression across the 3 Corrupted Christmas Stars
 * and the final Central Christmas Star objective.
 */
export class ObjectiveManager {
  constructor(bossOrder = []) {
    this.stars = {};
    this.bossOrder = bossOrder;
    this.centralStarRestored = false;

    bossOrder.forEach((entry) => {
      this.stars[entry.arenaId] = {
        arenaId: entry.arenaId,
        bossId: entry.id,
        bossLabel: entry.label,
        bossDefeated: false,
        restored: false,
      };
    });

    this.saveSession();
  }

  markBossDefeated(arenaId) {
    const star = this.stars[arenaId];
    if (!star) return;
    star.bossDefeated = true;
    this.saveSession();
  }

  isBossDefeated(arenaId) {
    return Boolean(this.stars[arenaId]?.bossDefeated);
  }

  isStarRestored(arenaId) {
    return Boolean(this.stars[arenaId]?.restored);
  }

  markStarRestored(arenaId) {
    const star = this.stars[arenaId];
    if (!star || star.restored) return false;
    star.restored = true;
    this.saveSession();
    return true;
  }

  markCentralStarRestored() {
    if (this.centralStarRestored) return false;
    this.centralStarRestored = true;
    this.saveSession();
    return true;
  }

  getRestoredCount() {
    return Object.values(this.stars).filter((s) => s.restored).length;
  }

  getTotalStars() {
    return Object.keys(this.stars).length || 3;
  }

  isCentralStarUnlocked() {
    return this.getRestoredCount() >= this.getTotalStars();
  }

  getActiveObjectiveText() {
    if (this.centralStarRestored) {
      return 'The Christmas Universe is Restored!';
    }
    if (this.isCentralStarUnlocked()) {
      return 'Hold [E] at the Central Christmas Tree!';
    }

    // Check if any defeated boss star is waiting to be restored right now
    const readyStar = Object.values(this.stars).find((s) => s.bossDefeated && !s.restored);
    if (readyStar) {
      return `Hold [E] to restore star in ${readyStar.bossLabel.split('(')[1]?.replace(')', '') ?? readyStar.arenaId}`;
    }

    // Otherwise point to the next active boss encounter
    const nextBoss = this.bossOrder.find((entry) => !this.stars[entry.arenaId]?.bossDefeated);
    if (nextBoss) {
      return `Defeat ${nextBoss.label}`;
    }

    return 'Restore the remaining Christmas Stars';
  }

  saveSession() {
    try {
      window.sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          stars: this.stars,
          centralStarRestored: this.centralStarRestored,
        })
      );
    } catch {
      // Ignore storage limits in private browsing.
    }
  }
}
