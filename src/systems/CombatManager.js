import Phaser from 'phaser';

/**
 * Reusable combat resolver handling:
 * - Ally projectiles vs enemies/bosses (zero friendly fire)
 * - Enemy projectiles vs Santa and Oggy/Jack (shared 100 HP)
 * - Projectile vs world obstacles
 * - Floating damage popups
 */
export class CombatManager {
  constructor(scene, projectileManager, santa, companions, obstacles) {
    this.scene = scene;
    this.projectiles = projectileManager;
    this.santa = santa;
    this.companions = companions;
    this.obstacles = obstacles;
    this.enemies = [];

    this.bindCoreCollisions();
  }

  bindCoreCollisions() {
    // Solid obstacles shatter projectiles from both teams
    if (this.obstacles) {
      this.scene.physics.add.collider(
        this.projectiles.allyProjectiles,
        this.obstacles,
        (proj) => this.projectiles.recycle(proj, true)
      );
      this.scene.physics.add.collider(
        this.projectiles.enemyProjectiles,
        this.obstacles,
        (proj) => this.projectiles.recycle(proj, true)
      );
    }

    // Enemy projectiles damage Santa (friendly-fire proof: only enemyProjectiles!)
    if (this.santa) {
      this.scene.physics.add.overlap(
        this.projectiles.enemyProjectiles,
        this.santa,
        (santaObj, proj) => {
          if (!proj.active || !santaObj.active) return;
          const took = santaObj.takeDamage(proj.damage, proj.x, proj.y);
          if (took) {
            this.spawnDamageNumber(santaObj.x, santaObj.y - 34, `-${proj.damage}♥`, '#ff6b72');
          }
          this.projectiles.recycle(proj, true);
        }
      );
    }

    // Enemy projectiles damage Oggy & Jack's shared 100 HP pool
    if (this.companions) {
      const bindAlly = (ally) => {
        if (!ally) return;
        this.scene.physics.add.overlap(
          this.projectiles.enemyProjectiles,
          ally,
          (allyObj, proj) => {
            if (!proj.active || !allyObj.active || !this.companions.available) return;
            const amount = proj.companionDamage ?? 12;
            const took = this.companions.damage(amount);
            if (took) {
              this.spawnDamageNumber(allyObj.x, allyObj.y - 26, `-${amount}`, '#ff9ca6');
            }
            this.projectiles.recycle(proj, true);
          }
        );
      };
      bindAlly(this.companions.oggy);
      bindAlly(this.companions.jack);
    }
  }

  registerEnemy(enemy) {
    if (!enemy || this.enemies.includes(enemy)) return;
    this.enemies.push(enemy);

    this.scene.physics.add.overlap(this.projectiles.allyProjectiles, enemy, (enemyObj, proj) => {
      if (!proj.active || !enemyObj.active || enemyObj.isDead) return;
      if (proj.hitIds && proj.hitIds.has(enemyObj)) return;

      if (proj.hitIds) proj.hitIds.add(enemyObj);

      const dmg = proj.damage ?? 10;
      if (typeof enemyObj.takeDamage === 'function') {
        enemyObj.takeDamage(dmg, proj.x, proj.y, proj.owner);
      }

      const color = proj.owner === 'santa' ? '#fff3c4' : '#9ee8ff';
      this.spawnDamageNumber(enemyObj.x, enemyObj.y - 30, `-${dmg}`, color, dmg >= 25);

      // Handle splash damage on charged snowballs
      if (proj.splashRadius > 0) {
        this.applySplashDamage(proj, enemyObj);
      }

      if (proj.pierce > 0) {
        proj.pierce -= 1;
      } else {
        this.projectiles.recycle(proj, true);
      }
    });
  }

  unregisterEnemy(enemy) {
    this.enemies = this.enemies.filter((e) => e !== enemy);
  }

  applySplashDamage(proj, primaryTarget) {
    const splashDmg = Math.round((proj.damage ?? 20) * 0.5);
    this.enemies.forEach((other) => {
      if (!other || !other.active || other.isDead || other === primaryTarget) return;
      const d = Phaser.Math.Distance.Between(proj.x, proj.y, other.x, other.y);
      if (d <= proj.splashRadius && typeof other.takeDamage === 'function') {
        other.takeDamage(splashDmg, proj.x, proj.y, proj.owner);
        this.spawnDamageNumber(other.x, other.y - 30, `-${splashDmg}`, '#ffe49e');
      }
    });
  }

  resolveAreaImpact(x, y, santaDmg, companionDmg, radius) {
    if (this.santa && this.santa.active) {
      if (Phaser.Math.Distance.Between(x, y, this.santa.x, this.santa.y) <= radius) {
        if (this.santa.takeDamage(santaDmg, x, y)) {
          this.spawnDamageNumber(this.santa.x, this.santa.y - 34, `-${santaDmg}♥`, '#ff6b72');
        }
      }
    }
    if (this.companions && this.companions.available) {
      for (const ally of this.companions.getActiveCompanions()) {
        if (Phaser.Math.Distance.Between(x, y, ally.x, ally.y) <= radius) {
          if (this.companions.damage(companionDmg)) {
            this.spawnDamageNumber(ally.x, ally.y - 26, `-${companionDmg}`, '#ff9ca6');
          }
          break;
        }
      }
    }
  }

  getActiveEnemies() {
    const list = this.enemies.filter((e) => e && e.active && !e.isDead);
    // Prioritize real bosses over respawning plaza practice crystals so companions never waste fire.
    const realBosses = list.filter((e) => Boolean(e.bossId));
    return realBosses.length > 0 ? realBosses : list;
  }

  spawnDamageNumber(x, y, label, color = '#ffffff', isCrit = false, z = 68) {
    let sx = x + Phaser.Math.Between(-10, 10);
    let sy = y;
    if (this.scene.rearCamera) {
      const p = this.scene.rearCamera.worldToScreen(x + Phaser.Math.Between(-10, 10), y, z);
      if (!p.visible) return;
      sx = p.sx;
      sy = p.sy;
    }
    const txt = this.scene.add
      .text(sx, sy, label, {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: isCrit ? '21px' : '16px',
        fontStyle: 'bold',
        color,
        stroke: '#040e1d',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(75);

    this.scene.tweens.add({
      targets: txt,
      y: sy - (isCrit ? 48 : 34),
      alpha: 0,
      scale: isCrit ? 1.25 : 1.0,
      duration: 620,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }
}
