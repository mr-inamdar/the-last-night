import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager.js';

const SANTA_TEXTURE_KEY = 'santa_sheet';
const SNOWBALL_TEXTURE_KEY = 'magic_snowball';
const FRAME_W = 64;
const FRAME_H = 76;

/**
 * Generates attractive procedural placeholder textures for Santa
 * (2 idle frames + 4 walk frames + 1 hit frame) and the magical snowball projectile
 * if no external spritesheet has been loaded.
 */
export function ensureSantaTextures(scene) {
  if (!scene.textures.exists(SANTA_TEXTURE_KEY)) {
    const frames = 7;
    const canvasTex = scene.textures.createCanvas(
      SANTA_TEXTURE_KEY,
      FRAME_W * frames,
      FRAME_H
    );
    const ctx = canvasTex.context;

    const drawSantaFrame = (idx) => {
      const ox = idx * FRAME_W;
      const cx = ox + FRAME_W / 2;

      const isHit = idx === 6;
      const isWalk = idx >= 2 && idx <= 5;
      const walkPhase = isWalk ? (idx - 2) * (Math.PI / 2) : 0;
      const bobY = isWalk ? -Math.abs(Math.sin(walkPhase)) * 3.5 : idx === 1 ? -1.5 : 0;
      const legSwing = isWalk ? Math.sin(walkPhase) * 6.5 : 0;
      const armSwing = isWalk ? -Math.sin(walkPhase) * 4.5 : 0;
      const pomSway = isWalk ? Math.cos(walkPhase) * 3.5 : idx === 1 ? 1.5 : 0;

      ctx.save();
      ctx.translate(cx, 0);

      // Ground contact shadow (layered soft 3D occlusion)
      const shadowGrad = ctx.createRadialGradient(0, 68, 2, 0, 68, 19);
      shadowGrad.addColorStop(0, 'rgba(2, 10, 22, 0.55)');
      shadowGrad.addColorStop(0.65, 'rgba(2, 10, 22, 0.28)');
      shadowGrad.addColorStop(1, 'rgba(2, 10, 22, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.ellipse(0, 68, 19, 7.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Boots (animated walk swing with 3D sheen)
      const drawBoot = (bx, by) => {
        const bootGrad = ctx.createLinearGradient(bx - 6, by, bx + 6, by + 10);
        bootGrad.addColorStop(0, isHit ? '#ffffff' : '#353a48');
        bootGrad.addColorStop(1, isHit ? '#ffe0e0' : '#11141a');
        ctx.fillStyle = bootGrad;
        ctx.beginPath();
        ctx.roundRect(bx - 6.5, by, 13, 10, 4);
        ctx.fill();
        ctx.fillStyle = isHit ? '#ffe0e0' : 'rgba(200, 225, 255, 0.28)';
        ctx.fillRect(bx - 4.5, by + 1.5, 9, 2);
      };
      drawBoot(-7, 56 + legSwing * 0.55);
      drawBoot(7, 56 - legSwing * 0.55);

      ctx.translate(0, bobY);

      // Back cape / trim glow with deep fold shading
      const capeGrad = ctx.createLinearGradient(-16, 30, 16, 56);
      capeGrad.addColorStop(0, isHit ? '#ff6b72' : '#961728');
      capeGrad.addColorStop(1, isHit ? '#d43a44' : '#4f0913');
      ctx.fillStyle = capeGrad;
      ctx.beginPath();
      ctx.moveTo(-14, 30);
      ctx.quadraticCurveTo(-22, 50, -16, 56);
      ctx.lineTo(16, 56);
      ctx.quadraticCurveTo(22, 50, 14, 30);
      ctx.closePath();
      ctx.fill();

      // Main crimson coat with 3D cylindrical gradient + rim highlight
      const coatGrad = ctx.createLinearGradient(-16, 26, 16, 56);
      if (isHit) {
        coatGrad.addColorStop(0, '#ffd4d8');
        coatGrad.addColorStop(1, '#ff7a84');
      } else {
        coatGrad.addColorStop(0, '#eb394d');
        coatGrad.addColorStop(0.5, '#c92638');
        coatGrad.addColorStop(1, '#7a111e');
      }
      ctx.fillStyle = coatGrad;
      ctx.beginPath();
      ctx.roundRect(-16, 26, 32, 31, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 220, 210, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // White fur coat trim (vertical center + bottom hem with soft ice shadow)
      const furGrad = ctx.createLinearGradient(0, 50, 0, 58);
      furGrad.addColorStop(0, '#ffffff');
      furGrad.addColorStop(1, '#c8dff5');
      ctx.fillStyle = furGrad;
      ctx.beginPath();
      ctx.roundRect(-18, 50, 36, 8, 4);
      ctx.fill();
      ctx.fillStyle = '#f6fbff';
      ctx.fillRect(-3.5, 28, 7, 25);

      // Leather belt & metallic golden buckle
      ctx.fillStyle = isHit ? '#ffffff' : '#1b1414';
      ctx.fillRect(-16, 40, 32, 6);
      const buckleGrad = ctx.createLinearGradient(-5, 39, 5, 47);
      buckleGrad.addColorStop(0, '#fff3a8');
      buckleGrad.addColorStop(0.5, '#f5c451');
      buckleGrad.addColorStop(1, '#b87d14');
      ctx.fillStyle = buckleGrad;
      ctx.fillRect(-5.5, 39, 11, 8);
      ctx.fillStyle = '#241b1a';
      ctx.fillRect(-2.5, 41.5, 5, 3);

      // Arms & warm mittens with 3D shading
      const drawArm = (ax, ay) => {
        const armGrad = ctx.createLinearGradient(ax - 5, ay, ax + 5, ay + 15);
        armGrad.addColorStop(0, isHit ? '#ffc2c7' : '#d62b3e');
        armGrad.addColorStop(1, isHit ? '#ff858e' : '#8a1422');
        ctx.fillStyle = armGrad;
        ctx.beginPath();
        ctx.roundRect(ax - 5, ay, 10, 15, 5);
        ctx.fill();
        ctx.fillStyle = '#eef7ff';
        ctx.beginPath();
        ctx.roundRect(ax - 5.5, ay + 12, 11, 4.5, 2);
        ctx.fill();
        const mittenGrad = ctx.createRadialGradient(ax - 1.5, ay + 16.5, 1, ax, ay + 18, 5);
        mittenGrad.addColorStop(0, '#fff5ba');
        mittenGrad.addColorStop(1, isHit ? '#ffd6d6' : '#d49522');
        ctx.fillStyle = mittenGrad;
        ctx.beginPath();
        ctx.arc(ax, ay + 18, 4.5, 0, Math.PI * 2);
        ctx.fill();
      };
      drawArm(-18, 29 + armSwing * 0.5);
      drawArm(18, 29 - armSwing * 0.5);

      // Head / rosy face with spherical radial gradient
      const faceGrad = ctx.createRadialGradient(-3, 18, 2, 0, 21, 13);
      if (isHit) {
        faceGrad.addColorStop(0, '#ffffff');
        faceGrad.addColorStop(1, '#ffb8be');
      } else {
        faceGrad.addColorStop(0, '#ffe4cf');
        faceGrad.addColorStop(0.7, '#f9d2b8');
        faceGrad.addColorStop(1, '#d89b79');
      }
      ctx.fillStyle = faceGrad;
      ctx.beginPath();
      ctx.arc(0, 21, 12.5, 0, Math.PI * 2);
      ctx.fill();

      // Rosy cheeks
      if (!isHit) {
        ctx.fillStyle = 'rgba(235, 115, 120, 0.45)';
        ctx.beginPath();
        ctx.arc(-6.5, 22, 3, 0, Math.PI * 2);
        ctx.arc(6.5, 22, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lush snowy beard with soft underside depth
      const beardGrad = ctx.createLinearGradient(0, 22, 0, 38);
      beardGrad.addColorStop(0, '#ffffff');
      beardGrad.addColorStop(1, '#cbe0f5');
      ctx.fillStyle = beardGrad;
      ctx.beginPath();
      ctx.moveTo(-12, 22);
      ctx.quadraticCurveTo(-13, 35, 0, 38);
      ctx.quadraticCurveTo(13, 35, 12, 22);
      ctx.closePath();
      ctx.fill();

      // Mustache
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-4.5, 24.5, 5, 2.6, -0.18, 0, Math.PI * 2);
      ctx.ellipse(4.5, 24.5, 5, 2.6, 0.18, 0, Math.PI * 2);
      ctx.fill();

      // Eyes with glossy catchlights
      ctx.fillStyle = isHit ? '#5c1218' : '#182436';
      ctx.beginPath();
      ctx.arc(-4.6, 18.5, 2, 0, Math.PI * 2);
      ctx.arc(4.6, 18.5, 2, 0, Math.PI * 2);
      ctx.fill();
      if (!isHit) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-5.1, 17.8, 0.75, 0, Math.PI * 2);
        ctx.arc(4.1, 17.8, 0.75, 0, Math.PI * 2);
        ctx.fill();
      }

      // Iconic crimson Santa hat with 3D fold gradient
      const hatGrad = ctx.createLinearGradient(-12, 2, 16, 15);
      hatGrad.addColorStop(0, isHit ? '#ffd0d4' : '#ef3c50');
      hatGrad.addColorStop(1, isHit ? '#ff858e' : '#8e1322');
      ctx.fillStyle = hatGrad;
      ctx.beginPath();
      ctx.moveTo(-14, 14);
      ctx.quadraticCurveTo(-4, -2, 16 + pomSway, 7);
      ctx.quadraticCurveTo(14, 13, 12, 15);
      ctx.closePath();
      ctx.fill();

      // Hat fur brim & swaying 3D pom-pom
      const brimGrad = ctx.createLinearGradient(0, 10, 0, 17);
      brimGrad.addColorStop(0, '#ffffff');
      brimGrad.addColorStop(1, '#c9dff5');
      ctx.fillStyle = brimGrad;
      ctx.beginPath();
      ctx.roundRect(-14.5, 10.5, 29, 6.5, 3.5);
      ctx.fill();

      const pomGrad = ctx.createRadialGradient(15.5 + pomSway, 6.5, 1, 17 + pomSway, 8, 5);
      pomGrad.addColorStop(0, '#ffffff');
      pomGrad.addColorStop(1, '#c2daf2');
      ctx.fillStyle = pomGrad;
      ctx.beginPath();
      ctx.arc(17 + pomSway, 8, 4.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    for (let i = 0; i < frames; i += 1) {
      drawSantaFrame(i);
    }

    canvasTex.refresh();

    // Register individual spritesheet frames
    for (let i = 0; i < frames; i += 1) {
      canvasTex.add(i, 0, i * FRAME_W, 0, FRAME_W, FRAME_H);
    }
  }

  // Magical glowing snowball projectile texture
  if (!scene.textures.exists(SNOWBALL_TEXTURE_KEY)) {
    const size = 28;
    const tex = scene.textures.createCanvas(SNOWBALL_TEXTURE_KEY, size, size);
    const ctx = tex.context;
    const c = size / 2;

    const aura = ctx.createRadialGradient(c, c, 2, c, c, c);
    aura.addColorStop(0, 'rgba(255, 255, 255, 1)');
    aura.addColorStop(0.38, 'rgba(182, 236, 255, 0.98)');
    aura.addColorStop(0.68, 'rgba(104, 196, 255, 0.55)');
    aura.addColorStop(1, 'rgba(245, 196, 81, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(c, c, 6.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 243, 196, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(c, c, 8.2, 0, Math.PI * 2);
    ctx.stroke();

    tex.refresh();
  }

  // Register Phaser animations once
  if (!scene.anims.exists('santa_idle')) {
    scene.anims.create({
      key: 'santa_idle',
      frames: scene.anims.generateFrameNumbers(SANTA_TEXTURE_KEY, { start: 0, end: 1 }),
      frameRate: 2.6,
      repeat: -1,
    });
  }
  if (!scene.anims.exists('santa_walk')) {
    scene.anims.create({
      key: 'santa_walk',
      frames: scene.anims.generateFrameNumbers(SANTA_TEXTURE_KEY, { start: 2, end: 5 }),
      frameRate: 9.5,
      repeat: -1,
    });
  }
  if (!scene.anims.exists('santa_hit')) {
    scene.anims.create({
      key: 'santa_hit',
      frames: [{ key: SANTA_TEXTURE_KEY, frame: 6 }],
      frameRate: 1,
      repeat: 0,
    });
  }
}

/**
 * Playable Santa character with Arcade Physics, delta-time movement smoothing,
 * 3-heart health + invulnerability, mouse-aimed magical snowballs, SPACE ability,
 * and E interaction support.
 */
export class Santa extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, options = {}) {
    ensureSantaTextures(scene);
    super(scene, x, y, SANTA_TEXTURE_KEY, 0);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Physics footprint aligned cleanly at Santa's boots so trees/buildings feel natural.
    this.setCollideWorldBounds(true);
    this.setVisible(false); // Rendered via depth-sorted 2.5D proxy in BillboardRenderer
    this.body.setSize(28, 18);
    this.body.setOffset((FRAME_W - 28) / 2, FRAME_H - 22);

    // Optional 2.5D projection hooks (set via options from GameScene)
    this.rearCamera = options.rearCamera ?? null;
    this.billboardRenderer = options.billboardRenderer ?? null;
    this.groundPlane = options.groundPlane ?? null;
    this.particleManager = options.particleManager ?? null;
    this.castAnimTimer = 0;
    this.z = 0;

    // Movement tuning
    this.maxSpeed = options.speed ?? 265;
    this.acceleration = 1800;
    this.drag = 1650;
    this.currentVx = 0;
    this.currentVy = 0;
    this.facingAngle = 0;
    this.footstepTimer = 0;

    // Health & hit state
    this.maxHearts = 3;
    this.hearts = this.maxHearts;
    this.isInvulnerable = false;
    this.invulnerableMs = 1200;
    this.hitAnimTimer = 0;
    this.isDefeated = false;

    // Attack & magical ability cooldowns
    this.attackCooldownMs = 260;
    this.attackTimer = 0;
    this.abilityCooldownMs = 4000;
    this.abilityTimer = 0;

    // Projectile physics group (or centralized ProjectileManager)
    this.projectileManager = options.projectileManager ?? null;
    this.snowballs = this.projectileManager
      ? this.projectileManager.allyProjectiles
      : options.projectileGroup ??
        scene.physics.add.group({
          maxSize: 40,
          allowGravity: false,
        });

    // Charged snowball cooldown
    this.chargedCooldownMs = 2600;
    this.chargedTimer = 0;
    this.giftDeliveryOnly = false;

    // Subtle aiming indicator orbiting Santa toward the mouse cursor (legacy fallback only).
    this.aimIndicator = scene.add.graphics().setDepth(21);
    this.aimWorldPoint = { x, y };
    this._aimHitScratch = { wx: x, wy: y };

    // 2.5D multi-angle proxy sprite + contact shadow + warm lantern halo (registered in BillboardRenderer)
    this.proxy = null;
    this.proxyHalo = null;
    this.billboardEntry = null;
    this.lightAura = null;
    this.castShadow = null;
    if (this.billboardRenderer && scene.textures.exists('santa_25d_sheet')) {
      this.proxy = scene.add.sprite(0, 0, 'santa_25d_sheet', 0).setOrigin(0.5, 0.92);
      const shadow = scene.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);
      this.proxyHalo = scene.add
        .image(0, 0, 'fx_glow_halo')
        .setTint(0xffdca0)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.billboardEntry = this.billboardRenderer.register({
        sprite: this.proxy,
        shadow,
        halo: this.proxyHalo,
        getPos: () => ({ x: this.x, y: this.y, z: this.z, sortY: this.y }),
        baseScale: 1.0,
        shadowScaleX: 0.72,
        shadowScaleY: 0.56,
        shadowAlpha: 0.52,
        haloScale: 1.35,
        haloAlpha: 0.28,
        haloOffsetY: -36,
        fogFactor: 0.35,
        isActive: () => this.active,
      });
      this.proxy.play('santa_25d_idle_rear');
    } else {
      this.lightAura = scene.add
        .circle(x, y + 8, 46, 0xffe49e, 0.14)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(9);
      this.castShadow = scene.add
        .ellipse(x + 12, y + 32, 36, 13, 0x020812, 0.34)
        .setDepth(8.5);
      this.setVisible(true);
    }

    // Input bindings
    this.cursors = scene.input.keyboard.createCursorKeys();
    this.keys = scene.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      charge: Phaser.Input.Keyboard.KeyCodes.Q,
      interact: Phaser.Input.Keyboard.KeyCodes.E,
    });

    this.onInteractCallback = options.onInteract ?? null;
    this.onHealthChange = options.onHealthChange ?? null;
    this.onCooldownChange = options.onCooldownChange ?? null;

    this.touchInput = {
      active: false,
      moveX: 0,
      moveY: 0,
      attackHeld: false,
    };

    this.play('santa_idle');

    // Fire on mouse down (ignoring clicks on interactive UI buttons or paused state).
    this.pointerDownHandler = (pointer, currentlyOver = []) => {
      if (currentlyOver.length > 0 || this.touchInput.active || this.scene.isPaused) return;
      if (pointer.leftButtonDown() && !this.isDefeated) {
        this.tryAttack();
      }
    };
    scene.input.on('pointerdown', this.pointerDownHandler);
  }

  update(time, deltaMs) {
    if (!this.active || this.isDefeated) {
      if (this.aimIndicator) this.aimIndicator.clear();
      return;
    }

    const dt = Math.min(deltaMs / 1000, 0.05);
    if (this.lightAura) {
      this.lightAura.setPosition(this.x, this.y + 8);
      this.lightAura.setScale(1 + Math.sin(time * 0.004) * 0.06);
    }
    if (this.castShadow) {
      this.castShadow.setPosition(this.x + 12, this.y + 32);
      this.castShadow.setDepth(this.depth - 0.6);
    }

    // Decrement timers
    if (this.attackTimer > 0) this.attackTimer = Math.max(0, this.attackTimer - deltaMs);
    if (this.abilityTimer > 0) this.abilityTimer = Math.max(0, this.abilityTimer - deltaMs);
    if (this.chargedTimer > 0) this.chargedTimer = Math.max(0, this.chargedTimer - deltaMs);
    if (this.hitAnimTimer > 0) this.hitAnimTimer = Math.max(0, this.hitAnimTimer - deltaMs);
    if (this.castAnimTimer > 0) this.castAnimTimer = Math.max(0, this.castAnimTimer - deltaMs);

    // 1. Update aim angle (touch joystick direction on touch, else exact 2.5D ground-plane raycast!)
    const pointer = this.scene.input.activePointer;
    if (this.touchInput.active) {
      if (Math.hypot(this.touchInput.moveX, this.touchInput.moveY) > 0.15) {
        this.facingAngle = Math.atan2(this.touchInput.moveY, this.touchInput.moveX);
      }
      this.aimWorldPoint.x = this.x + Math.cos(this.facingAngle) * 140;
      this.aimWorldPoint.y = this.y + Math.sin(this.facingAngle) * 140;
    } else if (this.rearCamera) {
      const screenPt = this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const hit = this.rearCamera.screenToWorld(screenPt.x, screenPt.y, 0, this._aimHitScratch);
      this.aimWorldPoint.x = hit.wx;
      this.aimWorldPoint.y = hit.wy;
      this.facingAngle = Phaser.Math.Angle.Between(this.x, this.y, hit.wx, hit.wy);
    } else {
      const worldPoint = this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.aimWorldPoint.x = worldPoint.x;
      this.aimWorldPoint.y = worldPoint.y;
      this.facingAngle = Phaser.Math.Angle.Between(this.x, this.y, worldPoint.x, worldPoint.y);
    }
    this.drawAimIndicator();

    // 2. Read four-directional input mapped relative to RearCamera25D yaw!
    // Pressing W / ArrowUp always moves forward into the screen along the camera look direction.
    let rawX = this.touchInput.moveX || 0;
    let rawY = this.touchInput.moveY || 0;
    if (this.cursors.left.isDown || this.keys.left.isDown) rawX -= 1;
    if (this.cursors.right.isDown || this.keys.right.isDown) rawX += 1;
    if (this.cursors.up.isDown || this.keys.up.isDown) rawY -= 1;
    if (this.cursors.down.isDown || this.keys.down.isDown) rawY += 1;

    const rawLen = Math.hypot(rawX, rawY);
    if (rawLen > 0) {
      rawX /= rawLen;
      rawY /= rawLen;
    }

    let inputX = rawX;
    let inputY = rawY;
    if (this.rearCamera && rawLen > 0) {
      const worldDir = this.rearCamera.inputToWorld(rawX, rawY);
      inputX = worldDir.x;
      inputY = worldDir.y;
    }
    const inputLen = rawLen;

    // 3. Smooth velocity update using delta time
    if (this.hitAnimTimer <= 120) {
      const targetVx = inputX * this.maxSpeed;
      const targetVy = inputY * this.maxSpeed;
      const rate = inputLen > 0 ? this.acceleration : this.drag;
      this.currentVx = this.approach(this.currentVx, targetVx, rate * dt);
      this.currentVy = this.approach(this.currentVy, targetVy, rate * dt);
      this.setVelocity(this.currentVx, this.currentVy);
    }

    // Flip sprite based on horizontal movement (or aim when standing still)
    if (Math.abs(inputX) > 0.1) {
      this.setFlipX(inputX < 0);
    } else {
      this.setFlipX(Math.cos(this.facingAngle) < -0.15);
    }

    // 4. Play appropriate multi-angle 2.5D animation (hit -> cast -> walk/idle by direction)
    const speed = Math.hypot(this.body.velocity.x, this.body.velocity.y);
    const moving = speed > 20;

    if (this.proxy) {
      // Determine view angle relative to current camera yaw (consistent at all 360°!)
      const refAngle =
        moving && this.castAnimTimer <= 0 ? Math.atan2(this.body.velocity.y, this.body.velocity.x) : this.facingAngle;
      const relAngle = this.rearCamera ? this.rearCamera.getRelativeAngle(refAngle) : refAngle + Math.PI / 2;
      const absRel = Math.abs(relAngle);

      if (this.hitAnimTimer > 0) {
        this.proxy.play('santa_25d_hit', true);
      } else if (this.castAnimTimer > 0 && absRel < 1.35) {
        this.proxy.play('santa_25d_cast_rear', true);
        this.proxy.setFlipX(false);
      } else if (absRel < 0.85 || !moving) {
        this.proxy.play(moving ? 'santa_25d_walk_rear' : 'santa_25d_idle_rear', true);
        this.proxy.setFlipX(false);
      } else if (absRel > 2.28) {
        this.proxy.play('santa_25d_walk_front', true);
        this.proxy.setFlipX(false);
      } else {
        this.proxy.play('santa_25d_walk_side', true);
        this.proxy.setFlipX(relAngle < 0);
      }

      if (this.billboardEntry) {
        this.proxy.setRotation(Phaser.Math.Linear(this.proxy.rotation, Phaser.Math.Clamp(rawX * 0.06, -0.06, 0.06), 0.16));
        this.billboardEntry.baseAlpha = this.alpha;
        this.billboardEntry.haloScale = 1.35 + Math.sin(time * 0.004) * 0.09;
      }

      if (moving) {
        this.footstepTimer -= deltaMs;
        if (this.footstepTimer <= 0) {
          this.footstepTimer = 240;
          this.spawnFootstepPuff();
        }
      }
    } else if (this.hitAnimTimer > 0) {
      if (this.anims.currentAnim?.key !== 'santa_hit') this.play('santa_hit', true);
    } else if (moving) {
      if (this.anims.currentAnim?.key !== 'santa_walk') this.play('santa_walk', true);
      this.footstepTimer -= deltaMs;
      if (this.footstepTimer <= 0) {
        this.footstepTimer = 240;
        this.spawnFootstepPuff();
      }
    } else if (this.anims.currentAnim?.key !== 'santa_idle') {
      this.play('santa_idle', true);
    }

    // 5. Continuous left-click or touch attack while held
    if ((!this.touchInput.active && pointer.leftButtonDown()) || this.touchInput.attackHeld) {
      this.tryAttack();
    }

    // 6. Magical abilities (SPACE = Starlight Nova, Q = Charged Snowball)
    if (Phaser.Input.Keyboard.JustDown(this.keys.space)) {
      this.tryMagicalAbility();
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.charge)) {
      this.tryChargedSnowball();
    }

    // 7. Interaction (E)
    if (Phaser.Input.Keyboard.JustDown(this.keys.interact) && this.onInteractCallback) {
      this.onInteractCallback(this);
    }

    // 8. Clean up legacy projectiles if ProjectileManager isn't driving them
    if (!this.projectileManager) {
      this.updateProjectiles(deltaMs);
    }

    if (this.onCooldownChange) {
      this.onCooldownChange({
        attackRatio: 1 - this.attackTimer / this.attackCooldownMs,
        abilityRatio: 1 - this.abilityTimer / this.abilityCooldownMs,
        abilityRemainingSec: this.abilityTimer / 1000,
        chargedRatio: 1 - this.chargedTimer / this.chargedCooldownMs,
        chargedRemainingSec: this.chargedTimer / 1000,
      });
    }
  }

  approach(current, target, maxDelta) {
    if (Math.abs(target - current) <= maxDelta) return target;
    return current + Math.sign(target - current) * maxDelta;
  }

  drawAimIndicator() {
    if (!this.aimIndicator) return;
    this.aimIndicator.clear();
    if (this.giftDeliveryOnly || this.isDefeated) return;

    // 2.5D mode: draw perspective-accurate aim vector + targeting ring flat on the snow plane
    if (this.groundPlane && this.rearCamera) {
      const dist = 54;
      const sx = this.x + Math.cos(this.facingAngle) * 26;
      const sy = this.y + Math.sin(this.facingAngle) * 26;
      const tx = this.x + Math.cos(this.facingAngle) * dist;
      const ty = this.y + Math.sin(this.facingAngle) * dist;
      this.groundPlane.drawGroundBeam(this.rearCamera, sx, sy, tx, ty, 4.5, 0xfff3c4, 0.72, 0);
      this.groundPlane.drawGroundRing(
        this.rearCamera,
        this.aimWorldPoint.x,
        this.aimWorldPoint.y,
        14,
        2.5,
        0x9ee8ff,
        0.78,
        0.1,
        16
      );
      return;
    }

    const dist = 36;
    const ax = this.x + Math.cos(this.facingAngle) * dist;
    const ay = this.y + 4 + Math.sin(this.facingAngle) * dist;
    const tipX = this.x + Math.cos(this.facingAngle) * (dist + 12);
    const tipY = this.y + 4 + Math.sin(this.facingAngle) * (dist + 12);
    this.aimIndicator.lineStyle(2.5, 0xfff3c4, 0.85);
    this.aimIndicator.lineBetween(ax, ay, tipX, tipY);
    this.aimIndicator.fillStyle(0x9ee8ff, 0.9);
    this.aimIndicator.fillCircle(tipX, tipY, 3.2);
  }

  tryAttack() {
    if (this.giftDeliveryOnly || this.attackTimer > 0 || this.isDefeated) return false;
    this.attackTimer = this.attackCooldownMs;
    this.castAnimTimer = 170;

    this.fireSnowball(this.facingAngle, 560, 1);
    this.playCastSfx();

    // Subtle casting recoil pulse
    if (this.billboardEntry) {
      this.scene.tweens.add({
        targets: this.billboardEntry,
        baseScaleX: { from: 1.09, to: 1 },
        baseScaleY: { from: 0.93, to: 1 },
        duration: 85,
        ease: 'Quad.easeOut',
      });
    } else {
      this.scene.tweens.add({
        targets: this,
        scaleX: 1.07,
        scaleY: 0.94,
        duration: 70,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
    }

    return true;
  }

  tryMagicalAbility() {
    if (this.giftDeliveryOnly || this.abilityTimer > 0 || this.isDefeated) return false;
    this.abilityTimer = this.abilityCooldownMs;
    this.castAnimTimer = 320;

    // Starlight Nova: radial volley of 8 enchanted snowballs + expanding golden ground shockwave
    const count = 8;
    for (let i = 0; i < count; i += 1) {
      const angle = this.facingAngle + (Math.PI * 2 * i) / count;
      this.fireSnowball(angle, 480, 1.35);
    }

    if (this.particleManager) {
      this.particleManager.spawnGroundWave(this.x, this.y, 165, 0xfff3c4, 420);
      this.particleManager.spawnLightBurst(this.x, this.y, 0xffe49e, 18, 34);
    }

    if (this.rearCamera) {
      this.rearCamera.addShake(0.006, 0.2);
      this.rearCamera.pulseZoom(0.09, 0.14);
    } else {
      this.scene.cameras.main.shake(150, 0.005);
    }
    this.playAbilitySfx();
    return true;
  }

  tryChargedSnowball() {
    if (this.giftDeliveryOnly || this.chargedTimer > 0 || this.isDefeated) return false;
    this.chargedTimer = this.chargedCooldownMs;
    this.castAnimTimer = 340;

    if (this.particleManager) {
      this.particleManager.spawnGroundWave(this.x, this.y, 68, 0xffe49e, 260, true);
    }

    this.scene.time.delayedCall(260, () => {
      if (!this.active || this.isDefeated) return;
      const sx = this.x + Math.cos(this.facingAngle) * 28;
      const sy = this.y + 4 + Math.sin(this.facingAngle) * 28;
      if (this.projectileManager) {
        this.projectileManager.spawn('santa_charged_snowball', sx, sy, this.facingAngle);
      } else {
        this.fireSnowball(this.facingAngle, 470, 1.5);
      }
      if (this.rearCamera) {
        this.rearCamera.addShake(0.005, 0.16);
        this.rearCamera.pulsePitch(-0.02, 0.15);
      } else {
        this.scene.cameras.main.shake(120, 0.004);
      }
    });
    return true;
  }

  fireSnowball(angle, speed = 560, scale = 1) {
    const spawnDist = 26;
    const sx = this.x + Math.cos(angle) * spawnDist;
    const sy = this.y + 4 + Math.sin(angle) * spawnDist;

    if (this.projectileManager) {
      return this.projectileManager.spawn('santa_snowball', sx, sy, angle, {
        speed,
        scale,
        silent: scale > 1.1,
      });
    }

    const snowball = this.snowballs.create(sx, sy, SNOWBALL_TEXTURE_KEY);
    if (!snowball) return null;

    snowball.setActive(true).setVisible(true);
    snowball.setScale(scale);
    snowball.setDepth(22);
    snowball.body.setCircle(7, 7, 7);
    snowball.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    snowball.lifeMs = 1500;
    snowball.trailTimer = 0;

    return snowball;
  }

  updateProjectiles(deltaMs) {
    const bounds = this.scene.physics.world.bounds;
    this.snowballs.children.iterate((proj) => {
      if (!proj || !proj.active) return;
      proj.lifeMs -= deltaMs;
      proj.angle += deltaMs * 0.45;
      proj.trailTimer -= deltaMs;

      if (proj.trailTimer <= 0) {
        proj.trailTimer = 45;
        const puff = this.scene.add
          .circle(proj.x, proj.y, Phaser.Math.FloatBetween(2, 3.8), 0xdcf5ff, 0.72)
          .setDepth(19);
        this.scene.tweens.add({
          targets: puff,
          alpha: 0,
          scale: 0.2,
          duration: 240,
          onComplete: () => puff.destroy(),
        });
      }

      if (
        proj.lifeMs <= 0 ||
        proj.x < bounds.x - 32 ||
        proj.x > bounds.right + 32 ||
        proj.y < bounds.y - 32 ||
        proj.y > bounds.bottom + 32
      ) {
        this.destroySnowball(proj, false);
      }
    });
  }

  destroySnowball(proj, withBurst = true) {
    if (!proj || !proj.active) return;
    if (withBurst) {
      const burst = this.scene.add.particles(proj.x, proj.y, 'snowflake_soft', {
        speed: { min: 45, max: 165 },
        angle: { min: 0, max: 360 },
        lifespan: { min: 220, max: 420 },
        scale: { start: 0.45, end: 0 },
        alpha: { start: 0.95, end: 0 },
        tint: [0xffffff, 0x99ecff, 0xfff3c4],
        emitting: false,
      });
      burst.setDepth(26);
      burst.explode(9);
      this.scene.time.delayedCall(460, () => burst.destroy());
    }
    proj.destroy();
  }

  takeDamage(amount = 1, sourceX = null, sourceY = null) {
    if (this.isInvulnerable || this.isDefeated) return false;

    this.hearts = Math.max(0, this.hearts - amount);
    this.isInvulnerable = true;
    this.hitAnimTimer = 280;
    this.play('santa_hit', true);
    this.setTint(0xff7780);

    // Knockback away from damage source
    if (sourceX !== null && sourceY !== null) {
      const kbAngle = Phaser.Math.Angle.Between(sourceX, sourceY, this.x, this.y);
      this.currentVx = Math.cos(kbAngle) * 320;
      this.currentVy = Math.sin(kbAngle) * 320;
      this.setVelocity(this.currentVx, this.currentVy);
    }

    if (this.rearCamera) {
      this.rearCamera.addShake(0.01, 0.25);
    } else {
      this.scene.cameras.main.shake(220, 0.008);
    }
    this.playHitSfx();

    if (this.onHealthChange) {
      this.onHealthChange(this.hearts, this.maxHearts);
    }

    // Clear red flash shortly after impact
    this.scene.time.delayedCall(180, () => {
      if (!this.active) return;
      this.clearTint();
      if (this.billboardEntry) this.billboardEntry.baseTint = 0xffffff;
    });
    if (this.billboardEntry) this.billboardEntry.baseTint = 0xff7780;

    // Invulnerability flicker window
    const flicker = this.scene.tweens.add({
      targets: this,
      alpha: { from: 0.35, to: 1 },
      duration: 110,
      repeat: Math.floor(this.invulnerableMs / 220),
      yoyo: true,
      onComplete: () => {
        if (this.active) {
          this.setAlpha(1);
          if (this.billboardEntry) this.billboardEntry.baseAlpha = 1;
          this.isInvulnerable = false;
        }
      },
    });
    this.hitFlicker = flicker;

    if (this.hearts <= 0) {
      this.isDefeated = true;
      this.setVelocity(0, 0);
      this.scene.events.emit('santa-defeated');
    }

    return true;
  }

  heal(amount = 1) {
    if (this.hearts >= this.maxHearts) return false;
    this.hearts = Math.min(this.maxHearts, this.hearts + amount);
    if (this.onHealthChange) {
      this.onHealthChange(this.hearts, this.maxHearts);
    }
    if (this.particleManager) {
      this.particleManager.spawnGroundWave(this.x, this.y, 76, 0xffe49e, 400);
      this.particleManager.spawnLightBurst(this.x, this.y, 0xffe49e, 10, 32);
    }
    return true;
  }

  resetHealth() {
    this.hearts = this.maxHearts;
    this.isDefeated = false;
    this.isInvulnerable = false;
    this.setAlpha(1);
    this.clearTint();
    if (this.billboardEntry) {
      this.billboardEntry.baseAlpha = 1;
      this.billboardEntry.baseTint = 0xffffff;
    }
    if (this.onHealthChange) {
      this.onHealthChange(this.hearts, this.maxHearts);
    }
  }

  spawnFootstepPuff() {
    if (this.particleManager) {
      this.particleManager.spawnSnowPuff(this.x + Phaser.Math.Between(-8, 8), this.y + 4, 4);
    }
  }

  playCastSfx() {
    if (!audioManager.settings.sfxEnabled) return;
    const ctx = audioManager.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.16, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(audioManager.sfxGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playAbilitySfx() {
    if (!audioManager.settings.sfxEnabled) return;
    const ctx = audioManager.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const start = now + idx * 0.035;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.2, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(audioManager.sfxGain);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  playHitSfx() {
    if (!audioManager.settings.sfxEnabled) return;
    const ctx = audioManager.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.22);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.24, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(audioManager.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  destroy(fromScene) {
    if (this.pointerDownHandler && this.scene?.input) {
      this.scene.input.off('pointerdown', this.pointerDownHandler);
      this.pointerDownHandler = null;
    }
    if (this.aimIndicator) {
      this.aimIndicator.destroy();
      this.aimIndicator = null;
    }
    if (this.lightAura) {
      this.lightAura.destroy();
      this.lightAura = null;
    }
    if (this.castShadow) {
      this.castShadow.destroy();
      this.castShadow = null;
    }
    if (this.billboardRenderer && this.billboardEntry) {
      this.billboardRenderer.unregister(this.billboardEntry);
      this.billboardEntry = null;
    }
    if (this.proxy) {
      this.proxy.destroy();
      this.proxy = null;
    }
    super.destroy(fromScene);
  }
}
