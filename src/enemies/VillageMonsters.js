import Phaser from 'phaser';

export const MONSTER_STATES = {
  PATROL: 'PATROL',
  DETECT: 'DETECT',
  CHASE: 'CHASE',
  ATTACK: 'ATTACK',
  RECOVERY: 'RECOVERY',
  DEFEATED: 'DEFEATED',
};

const MONSTER_CONFIGS = {
  evil_snowman: {
    key: 'mob_evil_snowman',
    name: 'Evil Snowman',
    category: 'snowman',
    hp: 58,
    speed: 138,
    detectRange: 380,
    attackRange: 230,
    attackCooldownMs: 2200,
    recoveryMs: 560,
    accent: 0xff8a2b,
    mapColor: 0xff9e3d,
    mapRadius: 2.8,
    baseZ: 0,
    scale: 0.92,
    radius: 20,
    xp: 35,
  },
  ice_snow_monster: {
    key: 'mob_ice_snow_monster',
    name: 'Ice Snow Monster',
    category: 'elite',
    hp: 195,
    speed: 96,
    detectRange: 350,
    attackRange: 175,
    attackCooldownMs: 2500,
    recoveryMs: 850,
    accent: 0x36e6ff,
    mapColor: 0x36e6ff,
    mapRadius: 4.0,
    baseZ: 0,
    scale: 1.28,
    radius: 28,
    xp: 90,
  },
  snow_monster: {
    key: 'mob_snow_monster',
    name: 'Snow Monster',
    category: 'snowman',
    hp: 90,
    speed: 122,
    detectRange: 340,
    attackRange: 240,
    attackCooldownMs: 2100,
    recoveryMs: 650,
    accent: 0x8be2ff,
    mapColor: 0xff9e3d,
    mapRadius: 3.0,
    baseZ: 0,
    scale: 1.0,
    radius: 22,
    xp: 45,
  },
  ice_monster: {
    key: 'mob_ice_monster',
    name: 'Ice Monster',
    category: 'elite',
    hp: 115,
    speed: 108,
    detectRange: 320,
    attackRange: 170,
    attackCooldownMs: 2400,
    recoveryMs: 750,
    accent: 0x36e6ff,
    mapColor: 0x36e6ff,
    mapRadius: 3.8,
    baseZ: 0,
    scale: 1.05,
    radius: 24,
    xp: 60,
  },
  snow_golem: {
    key: 'mob_snow_golem',
    name: 'Snow Golem',
    category: 'elite',
    hp: 210,
    speed: 78,
    detectRange: 300,
    attackRange: 120,
    attackCooldownMs: 2900,
    recoveryMs: 950,
    accent: 0xaef9ff,
    mapColor: 0x36e6ff,
    mapRadius: 4.0,
    baseZ: 0,
    scale: 1.32,
    radius: 30,
    xp: 95,
  },
  flying_snow_creature: {
    key: 'mob_flying_snow',
    name: 'Flying Snow Creature',
    category: 'flying',
    hp: 85,
    speed: 158,
    detectRange: 390,
    attackRange: 270,
    attackCooldownMs: 1900,
    recoveryMs: 550,
    accent: 0xc299ff,
    mapColor: 0xc299ff,
    mapRadius: 3.2,
    baseZ: 58,
    scale: 0.96,
    radius: 20,
    xp: 50,
  },
};

export function ensureVillageMonsterTextures(scene) {
  const make = (key, w, h, paint) => {
    if (scene.textures.exists(key)) return;
    const tex = scene.textures.createCanvas(key, w, h);
    paint(tex.context, w, h);
    tex.refresh();
  };

  make('mob_evil_snowman', 68, 86, (ctx, w, h) => {
    const cx = w / 2;
    // Dark cursed snow tiers
    const drawTier = (y, r) => {
      const g = ctx.createRadialGradient(cx - r * 0.25, y - r * 0.25, 2, cx, y, r);
      g.addColorStop(0, '#c8d6e8');
      g.addColorStop(0.65, '#4b5d78');
      g.addColorStop(1, '#1b2230');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    drawTier(h - 19, 19);
    drawTier(h - 43, 14);
    drawTier(h - 62, 11);

    // Dark tattered scarf
    ctx.fillStyle = '#3d1522';
    ctx.beginPath();
    ctx.roundRect(cx - 13, h - 54, 26, 6, 3);
    ctx.fill();

    // Jagged dark top hat
    ctx.fillStyle = '#12151f';
    ctx.fillRect(cx - 14, h - 71, 28, 4);
    ctx.fillRect(cx - 9, h - 84, 18, 13);
    ctx.fillStyle = '#ff6b1a';
    ctx.fillRect(cx - 9, h - 74, 18, 2.5);

    // Glowing fiery orange evil eyes + dark menacing frown
    ctx.fillStyle = '#ff8a1f';
    ctx.beginPath();
    ctx.ellipse(cx - 4.2, h - 63, 2.8, 2.0, 0.35, 0, Math.PI * 2);
    ctx.ellipse(cx + 4.2, h - 63, 2.8, 2.0, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff0b3';
    ctx.beginPath();
    ctx.arc(cx - 4.2, h - 63, 1.1, 0, Math.PI * 2);
    ctx.arc(cx + 4.2, h - 63, 1.1, 0, Math.PI * 2);
    ctx.fill();
    // Evil jagged grin
    ctx.strokeStyle = '#ff6b1a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 6, h - 56);
    ctx.lineTo(cx - 2, h - 58);
    ctx.lineTo(cx + 2, h - 56);
    ctx.lineTo(cx + 6, h - 58);
    ctx.stroke();

    // Twig claw arms
    ctx.strokeStyle = '#2d1c16';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 13, h - 42);
    ctx.lineTo(cx - 27, h - 50);
    ctx.moveTo(cx + 13, h - 42);
    ctx.lineTo(cx + 27, h - 50);
    ctx.stroke();
  });

  make('mob_ice_snow_monster', 96, 106, (ctx, w, h) => {
    const cx = w / 2;
    // Giant jagged cyan ice shoulder spikes
    ctx.fillStyle = '#6cf4ff';
    ctx.beginPath();
    ctx.moveTo(cx - 24, 34);
    ctx.lineTo(cx - 44, 6);
    ctx.lineTo(cx - 12, 24);
    ctx.moveTo(cx + 24, 34);
    ctx.lineTo(cx + 44, 6);
    ctx.lineTo(cx + 12, 24);
    ctx.fill();

    // Muscular blue-armored torso
    const torso = ctx.createLinearGradient(cx - 32, 26, cx + 32, h - 10);
    torso.addColorStop(0, '#4ea8e8');
    torso.addColorStop(0.55, '#1d5b94');
    torso.addColorStop(1, '#0c2647');
    ctx.fillStyle = torso;
    ctx.beginPath();
    ctx.roundRect(cx - 30, 26, 60, 58, 16);
    ctx.fill();
    ctx.strokeStyle = '#9cf8ff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Silver-blue armored arms
    ctx.fillStyle = '#2c6da8';
    ctx.beginPath();
    ctx.roundRect(cx - 42, 34, 16, 42, 7);
    ctx.roundRect(cx + 26, 34, 16, 42, 7);
    ctx.fill();

    // Glowing ice chest core & fierce eyes
    ctx.fillStyle = '#7effe8';
    ctx.beginPath();
    ctx.moveTo(cx, 44);
    ctx.lineTo(cx + 10, 56);
    ctx.lineTo(cx, 68);
    ctx.lineTo(cx - 10, 56);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a8f9ff';
    ctx.fillRect(cx - 12, 32, 8, 4);
    ctx.fillRect(cx + 4, 32, 8, 4);
  });

  make('mob_snow_monster', 68, 76, (ctx, w, h) => {
    const cx = w / 2;
    const g = ctx.createRadialGradient(cx - 5, 36, 4, cx, 42, 26);
    g.addColorStop(0, '#f4fbff');
    g.addColorStop(0.65, '#9ed0f5');
    g.addColorStop(1, '#3b6ea0');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, 44, 22, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cute jagged brow & glowing cyan eyes
    ctx.fillStyle = '#36e6ff';
    ctx.beginPath();
    ctx.arc(cx - 7, 36, 3.6, 0, Math.PI * 2);
    ctx.arc(cx + 7, 36, 3.6, 0, Math.PI * 2);
    ctx.fill();
    // Frost tuft horns
    ctx.fillStyle = '#d9f4ff';
    ctx.beginPath();
    ctx.moveTo(cx - 14, 22);
    ctx.lineTo(cx - 20, 8);
    ctx.lineTo(cx - 6, 19);
    ctx.moveTo(cx + 14, 22);
    ctx.lineTo(cx + 20, 8);
    ctx.lineTo(cx + 6, 19);
    ctx.fill();
  });

  make('mob_ice_monster', 72, 80, (ctx, w, h) => {
    const cx = w / 2;
    const g = ctx.createLinearGradient(cx, 10, cx, h - 8);
    g.addColorStop(0, '#c8f8ff');
    g.addColorStop(0.55, '#38b6f5');
    g.addColorStop(1, '#144478');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx, 8);
    ctx.lineTo(cx + 22, 34);
    ctx.lineTo(cx + 16, h - 10);
    ctx.lineTo(cx - 16, h - 10);
    ctx.lineTo(cx - 22, 34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ff6b9d';
    ctx.beginPath();
    ctx.arc(cx - 7, 38, 3.2, 0, Math.PI * 2);
    ctx.arc(cx + 7, 38, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });

  make('mob_snow_golem', 88, 96, (ctx, w, h) => {
    const cx = w / 2;
    const body = ctx.createRadialGradient(cx - 8, 44, 6, cx, 56, 36);
    body.addColorStop(0, '#e8f5ff');
    body.addColorStop(0.65, '#8ab4d8');
    body.addColorStop(1, '#2f4e73');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.roundRect(cx - 30, 30, 60, 52, 16);
    ctx.fill();
    // Heavy shoulder boulders
    ctx.beginPath();
    ctx.arc(cx - 28, 44, 14, 0, Math.PI * 2);
    ctx.arc(cx + 28, 44, 14, 0, Math.PI * 2);
    ctx.fill();
    // Glowing core & eyes
    ctx.fillStyle = '#36ffaa';
    ctx.beginPath();
    ctx.arc(cx, 56, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(cx - 12, 36, 8, 4);
    ctx.fillRect(cx + 4, 36, 8, 4);
  });

  make('mob_flying_snow', 84, 68, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    // Translucent crystal wings
    ctx.fillStyle = 'rgba(180, 224, 255, 0.85)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - 36, cy - 22);
    ctx.lineTo(cx - 28, cy + 12);
    ctx.closePath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 36, cy - 22);
    ctx.lineTo(cx + 28, cy + 12);
    ctx.closePath();
    ctx.fill();
    // Glowing orb body
    const g = ctx.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, 18);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#b894ff');
    g.addColorStop(1, '#3b2478');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(cx - 5, cy - 2, 2.6, 0, Math.PI * 2);
    ctx.arc(cx + 5, cy - 2, 2.6, 0, Math.PI * 2);
    ctx.fill();
  });
}

/**
 * Roaming fantasy snow monster with full 6-state AI:
 * PATROL -> DETECT -> CHASE -> ATTACK -> RECOVERY -> DEFEATED
 */
export class VillageMonster extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, type, x, y, options = {}) {
    ensureVillageMonsterTextures(scene);
    const cfg = MONSTER_CONFIGS[type] ?? MONSTER_CONFIGS.snow_monster;
    super(scene, x, y, cfg.key);

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setVisible(false);

    this.monsterType = type;
    this.monsterName = cfg.name;
    this.cfg = cfg;
    this.maxHp = cfg.hp;
    this.hp = cfg.hp;
    this.accent = cfg.accent;
    this.mapColor = cfg.mapColor ?? 0xff4b5c;
    this.mapRadius = cfg.mapRadius ?? 3.2;
    this.flankOffset = options.flankAngle ?? (Math.random() * Math.PI * 2);
    this.sizeMult = options.sizeMult ?? 1.0;
    this.isDead = false;
    this.z = cfg.baseZ;
    this.homeX = x;
    this.homeY = y;
    this.patrolTarget = { x, y };
    this.state = MONSTER_STATES.PATROL;
    this.stateTimer = 1200;
    this.attackTimer = 800;
    this.hoverPhase = Math.random() * Math.PI * 2;

    this.billboardRenderer = options.billboardRenderer ?? null;
    this.projectileManager = options.projectileManager ?? null;
    this.groundPlane = options.groundPlane ?? null;
    this.rearCamera = options.rearCamera ?? null;
    this.particles = options.particles ?? null;
    this.combat = options.combat ?? null;

    this.body.setCircle(cfg.radius, this.width / 2 - cfg.radius, this.height / 2 - cfg.radius);
    this.setCollideWorldBounds(true);

    this.proxy = scene.add.image(0, 0, cfg.key).setOrigin(0.5, 0.9);
    const shadow = scene.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);
    const halo = scene.add
      .image(0, 0, 'fx_glow_halo')
      .setTint(cfg.accent)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.billboardEntry = this.billboardRenderer
      ? this.billboardRenderer.register({
          sprite: this.proxy,
          shadow,
          halo,
          getPos: () => ({ x: this.x, y: this.y, z: this.z, sortY: this.y }),
          baseScale: cfg.scale,
          shadowScaleX: 0.72 * cfg.scale,
          shadowScaleY: 0.48 * cfg.scale,
          shadowAlpha: 0.46,
          haloScale: 1.05 * cfg.scale,
          haloAlpha: 0.28,
          haloOffsetY: -26,
          fogFactor: 0.45,
          isActive: () => this.active && !this.isDead,
        })
      : null;
  }

  updateAI(timeMs, deltaMs, target, obstacles = null) {
    if (this.isDead || !this.active) return;

    this.stateTimer -= deltaMs;
    this.attackTimer -= deltaMs;

    if (this.monsterType === 'flying_snow_creature') {
      this.hoverPhase += deltaMs * 0.004;
      this.z = this.cfg.baseZ + Math.sin(this.hoverPhase) * 14;
    }

    const dist = target ? Phaser.Math.Distance.Between(this.x, this.y, target.x, target.y) : 9999;
    let vx = 0;
    let vy = 0;

    switch (this.state) {
      case MONSTER_STATES.PATROL:
        if (dist < this.cfg.detectRange) {
          this.state = MONSTER_STATES.DETECT;
          this.stateTimer = 320;
          break;
        }
        if (this.stateTimer <= 0 || Phaser.Math.Distance.Between(this.x, this.y, this.patrolTarget.x, this.patrolTarget.y) < 20) {
          const a = Math.random() * Math.PI * 2;
          const r = Phaser.Math.Between(60, 170);
          this.patrolTarget = { x: this.homeX + Math.cos(a) * r, y: this.homeY + Math.sin(a) * r };
          this.stateTimer = 2600;
        }
        const pa = Phaser.Math.Angle.Between(this.x, this.y, this.patrolTarget.x, this.patrolTarget.y);
        vx = Math.cos(pa) * this.cfg.speed * 0.45;
        vy = Math.sin(pa) * this.cfg.speed * 0.45;
        break;

      case MONSTER_STATES.DETECT:
        if (this.stateTimer <= 0) {
          this.state = MONSTER_STATES.CHASE;
        }
        break;

      case MONSTER_STATES.CHASE:
        if (!target || dist > this.cfg.detectRange * 1.45) {
          this.state = MONSTER_STATES.PATROL;
          break;
        }
        if (dist <= this.cfg.attackRange && this.attackTimer <= 0) {
          this.state = MONSTER_STATES.ATTACK;
          this.performAttack(target);
          break;
        }
        // Evil snowmen surround Oggy in flanking arcs; others pursue directly
        if (this.monsterType === 'evil_snowman' && dist > 110) {
          const fx = target.x + Math.cos(this.flankOffset) * 95;
          const fy = target.y + Math.sin(this.flankOffset) * 95;
          const fa = Phaser.Math.Angle.Between(this.x, this.y, fx, fy);
          vx = Math.cos(fa) * this.cfg.speed;
          vy = Math.sin(fa) * this.cfg.speed;
        } else {
          const ca = Phaser.Math.Angle.Between(this.x, this.y, target.x, target.y);
          vx = Math.cos(ca) * this.cfg.speed;
          vy = Math.sin(ca) * this.cfg.speed;
        }
        break;

      case MONSTER_STATES.ATTACK:
      case MONSTER_STATES.RECOVERY:
        if (this.stateTimer <= 0) {
          this.state = MONSTER_STATES.CHASE;
        }
        break;
      default:
        break;
    }

    // Obstacle avoidance (plain array loop, zero closure allocation; skipped for distant idle mobs)
    if (obstacles && dist < 1350 && (Math.abs(vx) > 2 || Math.abs(vy) > 2)) {
      const list = obstacles.getChildren();
      for (let i = 0; i < list.length; i += 1) {
        const obj = list[i];
        if (!obj || !obj.body) continue;
        const cx = obj.body.center.x;
        const cy = obj.body.center.y;
        const d = Phaser.Math.Distance.Between(this.x, this.y, cx, cy);
        if (d > 0 && d < 66) {
          const push = ((66 - d) / 66) * 140;
          vx += ((this.x - cx) / d) * push;
          vy += ((this.y - cy) / d) * push;
        }
      }
    }

    this.setVelocity(vx, vy);
    if (this.proxy) {
      this.proxy.setFlipX(vx < -8);
      const bob = 1 + Math.sin(timeMs * 0.007 + this.hoverPhase) * 0.04;
      this.billboardEntry.baseScaleX = this.cfg.scale * bob;
      this.billboardEntry.baseScaleY = this.cfg.scale * (2 - bob);
    }
  }

  performAttack(target) {
    this.attackTimer = this.cfg.attackCooldownMs;
    this.state = MONSTER_STATES.RECOVERY;
    this.stateTimer = this.cfg.recoveryMs;

    const angle = Phaser.Math.Angle.Between(this.x, this.y, target.x, target.y);
    if (this.monsterType === 'snow_golem' || this.monsterType === 'ice_snow_monster') {
      if (this.particles) this.particles.spawnGroundWave(this.x, this.y, 118, this.accent, 380);
      if (this.combat) this.combat.resolveAreaImpact(this.x, this.y, 1, 14, 108);
      if (this.monsterType === 'ice_snow_monster' && this.projectileManager) {
        this.projectileManager.fireSpread('beast_ice_nail', this.x, this.y, angle, 3, 0.42, { silent: true });
      }
    } else if (this.monsterType === 'ice_monster') {
      if (this.particles) this.particles.spawnGroundWave(this.x, this.y, 88, 0x36e6ff, 420);
      if (this.projectileManager) {
        this.projectileManager.fireSpread('beast_ice_nail', this.x, this.y, angle, 3, 0.48, { silent: true });
      }
    } else if (this.monsterType === 'flying_snow_creature') {
      if (this.projectileManager) {
        this.projectileManager.fireSpread('spino_water_shot', this.x, this.y, angle, 2, 0.28, { silent: true, z: this.z });
      }
    } else if (this.projectileManager) {
      this.projectileManager.spawn('beast_ice_nail', this.x, this.y, angle, { silent: true });
    }
  }

  takeDamage(amount) {
    if (this.isDead) return;
    this.hp = Math.max(0, this.hp - amount);
    if (this.billboardEntry) {
      this.billboardEntry.baseTint = 0xffffff;
      this.scene.time.delayedCall(90, () => {
        if (!this.isDead && this.billboardEntry) this.billboardEntry.baseTint = 0xffffff;
      });
    }
    if (this.hp <= 0) {
      this.isDead = true;
      this.state = MONSTER_STATES.DEFEATED;
      this.body.enable = false;
      this.setVelocity(0, 0);
      if (this.scene.progression) {
        this.scene.progression.awardMonsterDefeat(
          this.cfg.xp ?? 40,
          this.scene.companions?.oggy ?? null,
          this.monsterType
        );
      }
      if (this.particles) this.particles.spawnLightBurst(this.x, this.y, this.accent, 14, 28);
      if (this.billboardRenderer && this.billboardEntry) {
        this.billboardRenderer.unregister(this.billboardEntry);
      }
      if (this.proxy) this.proxy.destroy();
      this.destroy();
    }
  }
}

export function spawnVillageMonsters(scene, world, deps) {
  // Diverse village encounters: pack of Evil Snowmen, Elite Ice Snow Monsters & Flying Snow Creatures
  const specs = [
    ['evil_snowman', 1050, 1000, 0.0, 0.9],
    ['evil_snowman', 1120, 1110, 1.5, 1.08],
    ['evil_snowman', 1680, 1010, 3.1, 0.95],
    ['evil_snowman', 1760, 1120, 4.6, 1.12],
    ['ice_snow_monster', 820, 1340, 0.8, 1.0],
    ['ice_snow_monster', 1840, 1360, 2.4, 1.04],
    ['flying_snow_creature', 1400, 740, 0, 1.0],
    ['flying_snow_creature', 1980, 1180, 0, 1.0],
  ];
  return specs.map(([type, x, y, flankAngle, sizeMult]) => {
    const mob = new VillageMonster(scene, type, x, y, { ...deps, flankAngle, sizeMult });
    if (deps.combat) deps.combat.registerEnemy(mob);
    if (world?.obstacles) scene.physics.add.collider(mob, world.obstacles);
    return mob;
  });
}
