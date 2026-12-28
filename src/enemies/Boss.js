import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager.js';

export const BOSS_STATES = {
  IDLE: 'IDLE',
  PATROL: 'PATROL',
  CHASE: 'CHASE',
  ATTACK: 'ATTACK',
  SPECIAL_ATTACK: 'SPECIAL_ATTACK',
  DAMAGED: 'DAMAGED',
  DEFEATED: 'DEFEATED',
};

/**
 * Renders any CreatureArt draw function into a cached Phaser texture once
 * so bosses run as blazing-fast Arcade Physics sprites.
 */
export function ensureBossTexture(scene, key, drawFn, width = 300, height = 260, scale = 0.44) {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  drawFn(g);
  g.setScale(scale);

  const rt = scene.make.renderTexture({ width, height }, false);
  rt.draw(g, width / 2, height / 2);
  rt.saveTexture(key);

  rt.destroy();
  g.destroy();
}

/**
 * Base class for all three bosses with a full finite state machine:
 * IDLE -> PATROL -> CHASE -> ATTACK -> SPECIAL_ATTACK -> DAMAGED -> DEFEATED
 */
export class Boss extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, config) {
    ensureBossTexture(
      scene,
      config.textureKey,
      config.drawFn,
      config.texW ?? 250,
      config.texH ?? 230,
      config.drawScale ?? 0.48
    );
    super(scene, config.x, config.y, config.textureKey);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.bossId = config.id;
    this.bossName = config.name;
    this.bossTitle = config.title ?? '';
    this.accent = config.accent ?? 0x36ffaa;
    this.arena = config.arena;
    this.manager = config.manager;

    const diff = audioManager.getDifficultyPreset();
    this.difficultyPreset = diff;
    this.telegraphMult = diff.telegraphMult;

    this.maxHp = Math.round(config.maxHp * diff.bossHpMult);
    this.hp = this.maxHp;
    this.moveSpeed = Math.round((config.moveSpeed ?? 110) * diff.bossSpeedMult);
    this.attackCooldownMs = Math.round((config.attackCooldownMs ?? 1900) * diff.bossCooldownMult);
    this.specialCooldownMs = Math.round((config.specialCooldownMs ?? 9000) * diff.bossCooldownMult);

    // FSM state
    this.state = BOSS_STATES.IDLE;
    this.stateTimer = 0;
    this.attackTimer = 1400;
    this.specialTimer = 5000;
    this.patrolTarget = { x: config.x, y: config.y };
    this.damagedFlashTimer = 0;
    this.isInvulnerable = false;
    this.damageMultiplier = 1;
    this.isDead = false;
    this.statusLabel = '';
    this.attackIndex = 0;
    this.busyUntil = 0;
    this.z = config.baseZ ?? 0;
    this.baseZ = config.baseZ ?? 0;
    this.warningShapes = [];

    const bodySize = config.bodyRadius ?? 52;
    this.body.setCircle(
      bodySize,
      (this.width - bodySize * 2) / 2,
      (this.height - bodySize * 2) / 2 + 8
    );
    this.setCollideWorldBounds(true);

    this.billboardRenderer = scene.billboardRenderer ?? null;
    this.groundPlane = scene.groundPlane ?? null;
    this.rearCamera = scene.rearCamera ?? null;
    this.proxy = null;
    this.proxyHalo = null;
    this.billboardEntry = null;
    this.shadow = null;
    this.lightAura = null;

    if (this.billboardRenderer) {
      // Simulation sprite stays invisible; BillboardRenderer draws the depth-sorted 2.5D boss
      // with soft additive energy halo instead of expensive per-sprite WebGL postFX.addGlow()!
      this.setVisible(false);
      this.proxy = scene.add.image(0, 0, config.textureKey).setOrigin(0.5, 0.88);
      const shadow = scene.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);
      this.proxyHalo = scene.add
        .image(0, 0, 'fx_glow_halo')
        .setTint(this.accent)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.billboardEntry = this.billboardRenderer.register({
        sprite: this.proxy,
        shadow,
        halo: this.proxyHalo,
        getPos: () => ({ x: this.x, y: this.y, z: this.z, sortY: this.y }),
        baseScale: config.worldScale ?? 1.18,
        shadowScaleX: (bodySize / 26) * 0.96,
        shadowScaleY: (bodySize / 26) * 0.56,
        shadowAlpha: 0.58,
        haloScale: (bodySize / 26) * 1.45,
        haloAlpha: 0.36,
        haloOffsetY: -64,
        fogFactor: 0.38,
        screenMargin: 380,
        isActive: () => this.active,
      });
    } else {
      this.setDepth(23);
      this.shadow = scene.add
        .ellipse(config.x + 18, config.y + 62, bodySize * 2.35, bodySize * 0.68, 0x020812, 0.48)
        .setDepth(18);
      this.lightAura = scene.add
        .ellipse(config.x, config.y + 46, bodySize * 2.6, bodySize * 1.15, this.accent, 0.14)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(17.5);
    }
  }

  setState(nextState, durationMs = 0) {
    if (this.isDead && nextState !== BOSS_STATES.DEFEATED) return;
    this.state = nextState;
    this.stateTimer = durationMs;
  }

  updateBoss(time, deltaMs, santa, companions) {
    if (this.isDead || !this.active) return;

    this.attackTimer = Math.max(0, this.attackTimer - deltaMs);
    this.specialTimer = Math.max(0, this.specialTimer - deltaMs);
    this.stateTimer = Math.max(0, this.stateTimer - deltaMs);
    this.damagedFlashTimer = Math.max(0, this.damagedFlashTimer - deltaMs);

    // Subtle breathing squash-and-stretch + 2.5D shadow/halo sync
    const pulse = 1 + Math.sin(time * 0.0045) * 0.03;
    if (this.proxy && this.billboardEntry) {
      const ws = this.billboardEntry._worldScale ?? this.billboardEntry.baseScale;
      if (!this.billboardEntry._worldScale) this.billboardEntry._worldScale = ws;
      this.billboardEntry.baseScaleX = ws * pulse;
      this.billboardEntry.baseScaleY = ws * (2 - pulse);
      this.billboardEntry.haloAlpha = this.isInvulnerable ? 0.62 : 0.34 + Math.sin(time * 0.006) * 0.08;
      this.proxy.setFlipX(Boolean(santa && santa.active && santa.x < this.x));
    } else {
      this.setScale(pulse, 2 - pulse);
      this.setDepth(10 + (this.y / 2200) * 28);
      if (this.shadow) {
        this.shadow.setPosition(this.x + 18, this.y + 62);
        this.shadow.setDepth(this.depth - 0.5);
      }
      if (this.lightAura) {
        this.lightAura.setPosition(this.x, this.y + 46);
        this.lightAura.setScale(1 + Math.sin(time * 0.005) * 0.08);
        this.lightAura.setDepth(this.depth - 0.7);
      }
    }

    // Update active ground-plane telegraphed warnings
    if (this.warningShapes.length > 0 && this.groundPlane && this.rearCamera) {
      for (let i = this.warningShapes.length - 1; i >= 0; i -= 1) {
        const ws = this.warningShapes[i];
        ws.elapsed += deltaMs;
        if (ws.elapsed >= ws.durationMs) {
          this.warningShapes.splice(i, 1);
          continue;
        }
        const prog = ws.elapsed / ws.durationMs;
        if (ws.kind === 'ring') {
          this.groundPlane.drawGroundRing(
            this.rearCamera,
            ws.x,
            ws.y,
            Phaser.Math.Linear(ws.radius * 0.3, ws.radius, prog),
            3.5,
            ws.color,
            0.9,
            0.14 + prog * 0.24
          );
        } else if (ws.kind === 'line') {
          this.groundPlane.drawGroundBeam(
            this.rearCamera,
            ws.x1,
            ws.y1,
            ws.x2,
            ws.y2,
            ws.width,
            ws.color,
            0.22 + prog * 0.2,
            0.9
          );
        }
      }
    }

    // Clamp softly inside arena radius so boss never drifts out into village houses
    if (this.arena) {
      const distArena = Phaser.Math.Distance.Between(this.x, this.y, this.arena.x, this.arena.y);
      const maxR = this.arena.radius - 38;
      if (distArena > maxR && this.state !== BOSS_STATES.ATTACK) {
        const pull = Phaser.Math.Angle.Between(this.x, this.y, this.arena.x, this.arena.y);
        this.x += Math.cos(pull) * 3;
        this.y += Math.sin(pull) * 3;
      }
    }

    if (santa && santa.active) {
      this.setFlipX(santa.x < this.x);
    }

    if (this.state === BOSS_STATES.DEFEATED) {
      this.setVelocity(0, 0);
      return;
    }

    if (time < this.busyUntil) {
      this.onBusyTick(time, deltaMs, santa, companions);
      return;
    }

    const distToSanta = santa ? Phaser.Math.Distance.Between(this.x, this.y, santa.x, santa.y) : 9999;

    switch (this.state) {
      case BOSS_STATES.IDLE:
        this.setVelocity(0, 0);
        if (distToSanta < (this.arena?.radius ?? 260) + 120) {
          this.setState(BOSS_STATES.CHASE);
        } else if (this.stateTimer <= 0) {
          this.pickPatrolPoint();
          this.setState(BOSS_STATES.PATROL, 2400);
        }
        break;

      case BOSS_STATES.PATROL:
        this.moveToward(this.patrolTarget.x, this.patrolTarget.y, this.moveSpeed * 0.65);
        if (distToSanta < (this.arena?.radius ?? 260) + 100) {
          this.setState(BOSS_STATES.CHASE);
        } else if (
          this.stateTimer <= 0 ||
          Phaser.Math.Distance.Between(this.x, this.y, this.patrolTarget.x, this.patrolTarget.y) < 28
        ) {
          this.setState(BOSS_STATES.IDLE, 900);
        }
        break;

      case BOSS_STATES.DAMAGED:
        if (this.stateTimer <= 0) {
          this.setState(BOSS_STATES.CHASE);
        }
        break;

      case BOSS_STATES.CHASE:
        if (!santa || !santa.active) {
          this.setState(BOSS_STATES.IDLE, 800);
          break;
        }
        this.onChase(time, deltaMs, santa, distToSanta);

        if (this.specialTimer <= 0) {
          this.setState(BOSS_STATES.SPECIAL_ATTACK);
          audioManager.playEnemyAttackSfx('special');
          this.performSpecialAttack(time, santa, companions);
        } else if (this.attackTimer <= 0) {
          this.setState(BOSS_STATES.ATTACK);
          audioManager.playEnemyAttackSfx('standard');
          this.performNextAttack(time, santa, companions);
        }
        break;

      case BOSS_STATES.ATTACK:
      case BOSS_STATES.SPECIAL_ATTACK:
        if (this.stateTimer <= 0) {
          this.setState(BOSS_STATES.CHASE);
        }
        break;

      default:
        this.setState(BOSS_STATES.CHASE);
    }

    this.onCustomTick(time, deltaMs, santa, companions);
  }

  onChase(time, deltaMs, santa, distToSanta) {
    if (distToSanta > 110) {
      this.moveToward(santa.x, santa.y, this.moveSpeed);
    } else {
      this.setVelocity(0, 0);
    }
  }

  onBusyTick() {}
  onCustomTick() {}
  performNextAttack() {}
  performSpecialAttack() {}

  moveToward(tx, ty, speed) {
    const angle = Phaser.Math.Angle.Between(this.x, this.y, tx, ty);
    this.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
  }

  pickPatrolPoint() {
    const r = (this.arena?.radius ?? 220) * 0.55;
    const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
    this.patrolTarget = {
      x: this.arena.x + Math.cos(angle) * r,
      y: this.arena.y + Math.sin(angle) * r,
    };
  }

  showWarningRing(x, y, radius, durationMs = 520, color = 0xff5a68) {
    const scaledMs = Math.round(durationMs * (this.telegraphMult ?? 1));
    if (this.groundPlane && this.rearCamera) {
      this.warningShapes.push({ kind: 'ring', x, y, radius, durationMs: scaledMs, elapsed: 0, color });
      return null;
    }
    const ring = this.scene.add.circle(x, y, Math.max(14, radius * 0.3), color, 0.14).setDepth(7);
    ring.setStrokeStyle(3, color, 0.92);
    this.scene.tweens.add({
      targets: ring,
      radius,
      alpha: 0.45,
      duration: scaledMs,
      ease: 'Sine.easeIn',
      onComplete: () => ring.destroy(),
    });
    return ring;
  }

  showWarningLine(x1, y1, x2, y2, width = 34, durationMs = 550, color = 0xff5a68) {
    const scaledMs = Math.round(durationMs * (this.telegraphMult ?? 1));
    if (this.groundPlane && this.rearCamera) {
      this.warningShapes.push({ kind: 'line', x1, y1, x2, y2, width, durationMs: scaledMs, elapsed: 0, color });
      return null;
    }
    const g = this.scene.add.graphics().setDepth(7);
    g.lineStyle(width, color, 0.28);
    g.lineBetween(x1, y1, x2, y2);
    g.lineStyle(3, color, 0.9);
    g.lineBetween(x1, y1, x2, y2);
    this.scene.time.delayedCall(scaledMs, () => g.destroy());
    return g;
  }

  takeDamage(amount) {
    if (this.isDead || this.isInvulnerable) {
      if (this.isInvulnerable && this.manager?.combat) {
        this.manager.combat.spawnDamageNumber(this.x, this.y - 54, 'IMMUNE', '#a8f0ff');
      }
      return false;
    }

    const finalDmg = Math.max(1, Math.round(amount * this.damageMultiplier));
    this.hp = Math.max(0, this.hp - finalDmg);

    // Crisp hit flash
    this.setTint(0xffffff);
    if (this.billboardEntry) this.billboardEntry.baseTint = 0xfff3d0;
    this.damagedFlashTimer = 110;
    this.scene.time.delayedCall(100, () => {
      if (this.active && !this.isDead) {
        this.clearTint();
        if (this.billboardEntry) this.billboardEntry.baseTint = 0xffffff;
      }
    });

    // Brief damaged stagger only when not mid-special
    if (this.state === BOSS_STATES.CHASE || this.state === BOSS_STATES.PATROL) {
      this.setState(BOSS_STATES.DAMAGED, 140);
    }

    if (this.manager) {
      this.manager.notifyBossHealth(this);
    }

    if (this.hp <= 0) {
      this.defeat();
    }
    return true;
  }

  defeat() {
    if (this.isDead) return;
    this.isDead = true;
    this.setState(BOSS_STATES.DEFEATED);
    this.setVelocity(0, 0);
    this.body.enable = false;
    this.statusLabel = 'DEFEATED';

    // Dramatic defeat burst + shake + defeat sound + fade out
    audioManager.playBossDefeatSfx();
    this.warningShapes = [];
    if (this.rearCamera) {
      this.rearCamera.addShake(0.014, 0.48);
      this.rearCamera.pulseZoom(0.14, 0.35);
    } else {
      this.scene.cameras.main.shake(480, 0.012);
    }
    for (let i = 0; i < 4; i += 1) {
      this.scene.time.delayedCall(i * 190, () => {
        if (!this.scene) return;
        const ox = this.x + Phaser.Math.Between(-50, 50);
        const oy = this.y + Phaser.Math.Between(-45, 45);
        this.manager.projectiles.spawnImpact(ox, oy, [this.accent, 0xfff3c4, 0xffffff], 18);
      });
    }

    const fadeTargets = this.billboardEntry
      ? [this.billboardEntry]
      : [this, this.shadow, this.lightAura].filter(Boolean);
    this.scene.tweens.add({
      targets: fadeTargets,
      ...(this.billboardEntry ? { baseAlpha: 0, baseScaleX: 0.3, baseScaleY: 0.3 } : { alpha: 0, scale: 0.45 }),
      duration: 920,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        if (this.manager) {
          this.manager.onBossDefeated(this);
        }
        this.cleanupVisuals();
        this.destroy();
      },
    });
  }

  cleanupVisuals() {
    if (this.billboardRenderer && this.billboardEntry) {
      this.billboardRenderer.unregister(this.billboardEntry);
      this.billboardEntry = null;
    }
    if (this.proxy) {
      this.proxy.destroy();
      this.proxy = null;
    }
    if (this.shadow) {
      this.shadow.destroy();
      this.shadow = null;
    }
    if (this.lightAura) {
      this.lightAura.destroy();
      this.lightAura = null;
    }
  }

  destroy(fromScene) {
    this.cleanupVisuals();
    super.destroy(fromScene);
  }
}
