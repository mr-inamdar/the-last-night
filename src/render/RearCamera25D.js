import Phaser from 'phaser';
import { CAMERA_25D, GAME_HEIGHT, GAME_WIDTH } from '../config.js';

/**
 * Wraps any angle delta cleanly into [-PI, PI].
 */
function wrapAngleRad(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Reusable, configurable 2.5D third-person rear-follow camera (pure 2D math).
 *
 * - Positioned BEHIND the follow target (e.g. Oggy), looking forward in the
 *   direction the target is moving.
 * - Keeps the target framed cleanly in the lower-middle area of the screen.
 * - Uses smooth exponential interpolation, capped pan speed, smoothed velocity
 *   heading, and capped yaw turn rate so there are NO sudden jumps or jitter.
 * - Subtle movement-based effects: gentle speed pull-back, lateral turn sway,
 *   and silky vertical stride breathing.
 * - Screen shake is disabled by default (`enableShake: false`).
 *
 * World coordinate convention (matches existing Phaser Arcade Physics):
 *   +wx = East, +wy = South, -wy = North, wz >= 0 = height above snow plane.
 *   yaw = 0 looks North (0, -1); yaw = +PI/2 looks East (1, 0).
 */
export class RearCamera25D {
  constructor(worldWidth, worldHeight, config = {}) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.cfg = { ...CAMERA_25D, ...config };

    this.centerX = GAME_WIDTH / 2;
    this.centerY = GAME_HEIGHT / 2;

    // Follow target reference (any object with { x, y, body? } or passed to update)
    this.followTargetObj = null;

    // Ground focus anchor (where the camera looks)
    this.anchorX = worldWidth / 2;
    this.anchorY = worldHeight / 2;

    // Camera heading yaw (radians clockwise from North)
    this.yaw = 0;
    this.yawVel = 0;
    this.fwdX = 0;
    this.fwdY = -1;
    this.rightX = 1;
    this.rightY = 0;

    // Smoothed target velocity for jitter-free heading tracking
    this.smoothVx = 0;
    this.smoothVy = 0;
    this.moveSpeedNorm = 0;
    this.bobPhase = 0;

    // Dynamic gentle movement-based camera offsets
    this.focal = this.cfg.focalLength;
    this.pitch = this.cfg.pitch;
    this.pitchCos = Math.cos(this.pitch);
    this.pitchSin = Math.sin(this.pitch);
    this.followDistCur = this.cfg.followDist;
    this.camHeightCur = this.cfg.camHeight;
    this.swayOffset = 0;
    this.bobOffset = 0;

    // Optional soft zoom/pitch pulse (never harsh!)
    this.zoomPulse = 0;
    this.zoomPulseTarget = 0;
    this.zoomHold = 0;
    this.pitchPulse = 0;
    this.pitchPulseTarget = 0;
    this.pitchHold = 0;

    // Computed 3D eye coordinates (used by shader, ground overlay & billboards)
    this.camX = this.anchorX;
    this.camY = this.anchorY + this.cfg.followDist;
    this.camZ = this.cfg.camHeight;

    // Near/far/fog shortcuts
    this.nearClip = this.cfg.nearClip;
    this.farClip = this.cfg.farClip;
    this.fogStart = this.cfg.fogStart;
    this.fogEnd = this.cfg.fogEnd;

    // Reusable scratch object for zero-GC projections
    this._scratch = { sx: 0, sy: 0, scale: 1, depth: 0, fog: 0, visible: false };
    this._updateBasis();
  }

  /**
   * Reconfigure camera parameters dynamically at runtime.
   */
  configure(partial = {}) {
    Object.assign(this.cfg, partial);
    this.nearClip = this.cfg.nearClip;
    this.farClip = this.cfg.farClip;
    this.fogStart = this.cfg.fogStart;
    this.fogEnd = this.cfg.fogEnd;
  }

  setTarget(targetObj) {
    this.followTargetObj = targetObj ?? null;
  }

  _updateBasis() {
    this.fwdX = Math.sin(this.yaw);
    this.fwdY = -Math.cos(this.yaw);
    this.rightX = Math.cos(this.yaw);
    this.rightY = Math.sin(this.yaw);
    this.pitchCos = Math.cos(this.pitch);
    this.pitchSin = Math.sin(this.pitch);
  }

  snapTo(wx, wy, yaw = 0) {
    this.anchorX = wx;
    this.anchorY = wy;
    this.yaw = yaw;
    this.yawVel = 0;
    this.smoothVx = 0;
    this.smoothVy = 0;
    this.swayOffset = 0;
    this.bobOffset = 0;
    this.followDistCur = this.cfg.followDist;
    this.camHeightCur = this.cfg.camHeight;
    this.focal = this.cfg.focalLength;
    this.pitch = this.cfg.pitch;
    this._updateBasis();
    this.camX = this.anchorX - this.fwdX * this.followDistCur;
    this.camY = this.anchorY - this.fwdY * this.followDistCur;
    this.camZ = this.camHeightCur;
  }

  /**
   * Intentionally a no-op when `enableShake` is false (default) to satisfy
   * stable, shake-free camera behavior. Callers may still invoke safely.
   */
  addShake() {
    // Shake intentionally suppressed when cfg.enableShake === false.
  }

  pulseZoom(amount = 0.04, holdSec = 0.25) {
    this.zoomPulseTarget = Phaser.Math.Clamp(amount * 0.45, -0.08, 0.08);
    this.zoomHold = holdSec;
  }

  pulsePitch(amountRad = -0.012, holdSec = 0.25) {
    this.pitchPulseTarget = Phaser.Math.Clamp(amountRad * 0.5, -0.03, 0.03);
    this.pitchHold = holdSec;
  }

  /**
   * Smoothly converts camera-relative input (inputX = strafe right/left,
   * inputY = down/up where -1 is forward into the screen) into world-plane direction.
   */
  inputToWorld(inputX, inputY, out = { x: 0, y: 0 }) {
    const forwardAmt = -inputY; // W / ArrowUp => +1 forward along camera view
    out.x = this.fwdX * forwardAmt + this.rightX * inputX;
    out.y = this.fwdY * forwardAmt + this.rightY * inputX;
    return out;
  }

  /**
   * Returns entity heading angle relative to current camera yaw in [-PI, PI].
   *   0     => facing straight away from camera (REAR view)
   *   ±PI   => facing toward camera (FRONT view)
   *   +PI/2 => facing right relative to camera
   *   -PI/2 => facing left relative to camera
   */
  getRelativeAngle(worldAngleRad) {
    // Convert standard math angle (0=East, -PI/2=North) to clockwise-from-North heading
    const heading = wrapAngleRad(worldAngleRad + Math.PI / 2);
    return wrapAngleRad(heading - this.yaw);
  }

  /**
   * Updates rear-follow camera smoothly each frame.
   */
  update(dtSec, targetX, targetY, vx = 0, vy = 0, headingOverride = null, boss = null) {
    const dt = Math.min(Math.max(dtSec, 0), 0.05);
    if (dt <= 0) return;

    // 1. Smooth target velocity so tiny physics collisions/steering nudges never jerk yaw
    const velAlpha = 1 - Math.exp(-this.cfg.velSmoothLerp * dt);
    this.smoothVx = Phaser.Math.Linear(this.smoothVx, vx, velAlpha);
    this.smoothVy = Phaser.Math.Linear(this.smoothVy, vy, velAlpha);
    const speed = Math.hypot(this.smoothVx, this.smoothVy);
    this.moveSpeedNorm = Phaser.Math.Clamp(speed / 250, 0, 1);

    // 2. Smoothly rotate yaw behind the direction the target is moving (with deadzone & speed cap)
    let yawTurnDelta = 0;
    if (this.cfg.yawFollowEnabled) {
      let desiredYaw = this.yaw;
      if (speed >= this.cfg.yawDeadzoneSpeed) {
        // World vector (smoothVx, smoothVy) -> yaw clockwise from North (0, -1)
        desiredYaw = Math.atan2(this.smoothVx, -this.smoothVy);
      } else if (headingOverride !== null) {
        desiredYaw = wrapAngleRad(headingOverride + Math.PI / 2);
      }

      const diff = wrapAngleRad(desiredYaw - this.yaw);
      const yawStepUnclamped = diff * (1 - Math.exp(-this.cfg.yawLerp * dt));
      const maxStep = this.cfg.maxYawRate * dt;
      yawTurnDelta = Phaser.Math.Clamp(yawStepUnclamped, -maxStep, maxStep);
      this.yaw = wrapAngleRad(this.yaw + yawTurnDelta);
      this.yawVel = yawTurnDelta / dt;
    }

    // 3. Smoothly interpolate ground anchor with slight forward look-ahead & hard pan speed cap
    const lookAhead = this.cfg.targetScreenLead * this.moveSpeedNorm;
    let goalX = targetX + this.fwdX * lookAhead;
    let goalY = targetY + this.fwdY * lookAhead;

    // Gently pull look-ahead distance slightly when a boss is nearby (never jumps!)
    let bossExtraDist = 0;
    if (boss && boss.active && !boss.isDead) {
      const distB = Math.hypot(boss.x - targetX, boss.y - targetY);
      bossExtraDist = Phaser.Math.Clamp(distB * 0.14, 0, 75);
    }

    goalX = Phaser.Math.Clamp(goalX, 120, this.worldWidth - 120);
    goalY = Phaser.Math.Clamp(goalY, 120, this.worldHeight - 120);

    const panAlpha = 1 - Math.exp(-this.cfg.followLerp * dt);
    let dx = (goalX - this.anchorX) * panAlpha;
    let dy = (goalY - this.anchorY) * panAlpha;
    const stepLen = Math.hypot(dx, dy);
    const maxPan = this.cfg.maxPanSpeed * dt;
    if (stepLen > maxPan && stepLen > 0) {
      const s = maxPan / stepLen;
      dx *= s;
      dy *= s;
    }
    this.anchorX += dx;
    this.anchorY += dy;

    // 4. Gentle movement-based camera effects (zero shake!)
    if (this.zoomHold > 0) this.zoomHold -= dt;
    else this.zoomPulseTarget = 0;
    this.zoomPulse = Phaser.Math.Linear(this.zoomPulse, this.zoomPulseTarget, 1 - Math.exp(-4 * dt));

    if (this.pitchHold > 0) this.pitchHold -= dt;
    else this.pitchPulseTarget = 0;
    this.pitchPulse = Phaser.Math.Linear(this.pitchPulse, this.pitchPulseTarget, 1 - Math.exp(-4 * dt));

    // Gentle speed-based pull-back + lateral turn banking sway + tiny stride breathing
    const targetFollowDist =
      this.cfg.followDist +
      bossExtraDist +
      this.moveSpeedNorm * 42 -
      this.zoomPulse * 95;
    this.followDistCur = Phaser.Math.Linear(
      this.followDistCur,
      targetFollowDist,
      1 - Math.exp(-4.2 * dt)
    );

    const targetSway = Phaser.Math.Clamp(-this.yawVel * this.cfg.turnBankSway, -24, 24);
    this.swayOffset = Phaser.Math.Linear(this.swayOffset, targetSway, 1 - Math.exp(-5 * dt));

    if (this.moveSpeedNorm > 0.12) {
      this.bobPhase += dt * (5.2 + this.moveSpeedNorm * 3.0);
    }
    const targetBob = this.moveSpeedNorm > 0.12 ? Math.sin(this.bobPhase) * this.cfg.moveBobAmp * this.moveSpeedNorm : 0;
    this.bobOffset = Phaser.Math.Linear(this.bobOffset, targetBob, 1 - Math.exp(-6 * dt));

    this.camHeightCur = this.cfg.camHeight + bossExtraDist * 0.25 + this.bobOffset;
    this.focal = this.cfg.focalLength * (1 - this.moveSpeedNorm * this.cfg.moveZoomOut + this.zoomPulse * 0.35);
    this.pitch = this.cfg.pitch + this.pitchPulse - this.moveSpeedNorm * 0.012;

    this._updateBasis();

    // Place camera eye cleanly BEHIND the anchor along (-fwdX, -fwdY)
    this.camX = this.anchorX - this.fwdX * this.followDistCur + this.rightX * this.swayOffset;
    this.camY = this.anchorY - this.fwdY * this.followDistCur + this.rightY * this.swayOffset;
    this.camZ = this.camHeightCur;
  }

  /**
   * Projects world point (wx, wy, wz) into logical screen space (sx, sy) with
   * perspective scaling, camera-space depth, and atmospheric distance fog factor.
   */
  worldToScreen(wx, wy, wz = 0, out = this._scratch) {
    const vx = wx - this.camX;
    const vy = wy - this.camY;
    const up = wz - this.camZ;

    const right = vx * this.rightX + vy * this.rightY;
    const forward = vx * this.fwdX + vy * this.fwdY;

    const zc = forward * this.pitchCos - up * this.pitchSin;
    if (zc <= this.nearClip || zc > this.farClip) {
      out.visible = false;
      out.depth = zc;
      out.scale = 0;
      out.fog = 1;
      return out;
    }

    const yc = forward * this.pitchSin + up * this.pitchCos;
    const scale = this.focal / zc;

    out.sx = this.centerX + right * scale;
    out.sy = this.centerY - yc * scale;
    out.scale = scale;
    out.depth = zc;
    out.fog = Phaser.Math.Clamp((zc - this.fogStart) / (this.fogEnd - this.fogStart), 0, 1);
    out.visible = true;
    return out;
  }

  /**
   * Exact inverse ray intersection from logical screen (sx, sy) onto plane z = planeZ.
   */
  screenToWorld(sx, sy, planeZ = 0, out = { wx: 0, wy: 0 }) {
    const nx = (sx - this.centerX) / this.focal;
    const ny = (this.centerY - sy) / this.focal;
    const up = planeZ - this.camZ;
    const denom = this.pitchSin - ny * this.pitchCos;

    let forward;
    if (denom <= 0.04) {
      forward = 1900;
    } else {
      forward = Phaser.Math.Clamp((-up * (this.pitchCos + ny * this.pitchSin)) / denom, 80, 2100);
    }

    const zc = forward * this.pitchCos - up * this.pitchSin;
    const right = nx * zc;

    out.wx = this.camX + this.fwdX * forward + this.rightX * right;
    out.wy = this.camY + this.fwdY * forward + this.rightY * right;
    return out;
  }

  getHorizonY() {
    return this.centerY - this.focal * (this.pitchSin / this.pitchCos);
  }

  static lerpColor(baseHex, fogHex, amount) {
    if (amount <= 0.01) return baseHex;
    const t = Math.min(0.82, amount);
    const br = (baseHex >> 16) & 255;
    const bg = (baseHex >> 8) & 255;
    const bb = baseHex & 255;
    const fr = (fogHex >> 16) & 255;
    const fg = (fogHex >> 8) & 255;
    const fb = fogHex & 255;
    const r = (br + (fr - br) * t) | 0;
    const g = (bg + (fg - bg) * t) | 0;
    const b = (bb + (fb - bb) * t) | 0;
    return (r << 16) | (g << 8) | b;
  }
}
