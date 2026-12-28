import Phaser from 'phaser';
import { CAMERA_25D, GAME_HEIGHT, GAME_WIDTH, VISUAL_FX } from '../config.js';

const GROUND_VERTEX_SRC = `
precision mediump float;
uniform mat4 uProjectionMatrix;
uniform mat4 uViewMatrix;
attribute vec2 inPosition;
varying vec2 vLocalPos;
void main() {
  vLocalPos = inPosition;
  gl_Position = uProjectionMatrix * uViewMatrix * vec4(inPosition, 1.0, 1.0);
}
`;

const GROUND_FRAGMENT_SRC = `
precision highp float;

uniform sampler2D iChannel0;
uniform float time;
uniform vec2 uViewSize;
uniform vec2 uViewOrigin;
uniform vec2 uCenter;
uniform vec3 uCamPos;
uniform vec2 uPitchCS; // x = cos(pitch), y = sin(pitch)
uniform vec2 uFwd;     // camera ground forward unit vector (sin(yaw), -cos(yaw))
uniform vec2 uRight;   // camera ground right unit vector   (cos(yaw),  sin(yaw))
uniform float uFocal;
uniform vec2 uWorldSize;
uniform float uRestoration;
uniform float uFogStart;
uniform float uFogEnd;
uniform vec4 uLakeRect; // cx, cy, rx, ry
uniform vec4 uPondRect; // cx, cy, rx, ry (northwest frozen pond)
uniform vec2 uTreePos;
uniform float uWetSheen;
uniform float uIceReflect;
uniform float uFogDensity;
uniform float uExposure;
uniform float uContrast;
uniform float uSaturation;
uniform float uCoolShadow;
uniform float uWarmHighlight;

varying vec2 vLocalPos;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 screenPos = uViewOrigin + vLocalPos;

  float nx = (screenPos.x - uCenter.x) / uFocal;
  float ny = (uCenter.y - screenPos.y) / uFocal;

  float c = uPitchCS.x;
  float s = uPitchCS.y;
  float denom = s - ny * c;

  // Above horizon -> leave transparent so HorizonBackdrop shines through cleanly!
  if (denom <= 0.008) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float forward = (uCamPos.z * (c + ny * s)) / denom;
  if (forward <= 16.0) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float zc = forward * c + uCamPos.z * s;
  float rightDist = nx * zc;
  vec2 worldPt = uCamPos.xy + uFwd * forward + uRight * rightDist;
  float wx = worldPt.x;
  float wy = worldPt.y;

  // World texture inside village bounds, seamless infinite polar snow drifts outside.
  vec2 uv = vec2(wx / uWorldSize.x, wy / uWorldSize.y);
  bool inside = uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0;

  vec3 baseCol;
  if (inside) {
    baseCol = texture2D(iChannel0, clamp(uv, 0.001, 0.999)).rgb;
  } else {
    float drift = sin(wx * 0.011 + sin(wy * 0.008) * 1.4) * 0.5 + 0.5;
    float wave = sin(wy * 0.017 - wx * 0.006) * 0.5 + 0.5;
    vec3 snowDark = vec3(0.045, 0.115, 0.215);
    vec3 snowLight = vec3(0.085, 0.185, 0.320);
    baseCol = mix(snowDark, snowLight, drift * 0.6 + wave * 0.4);

    float dxOut = max(0.0, max(-wx, wx - uWorldSize.x));
    float dyOut = max(0.0, max(-wy, wy - uWorldSize.y));
    float borderDist = length(vec2(dxOut, dyOut));
    baseCol *= mix(0.76, 1.0, smoothstep(0.0, 95.0, borderDist));
  }

  // PBR-inspired specular/Fresnel reflections on Frozen Lake & northwest Frozen Pond
  float viewFresnel = pow(1.0 - clamp(ny * 0.5 + 0.5, 0.0, 1.0), 2.4);
  vec2 luv = (vec2(wx, wy) - uLakeRect.xy) / uLakeRect.zw;
  vec2 puv = (vec2(wx, wy) - uPondRect.xy) / uPondRect.zw;
  float ldist = dot(luv, luv);
  float pdist = dot(puv, puv);
  if (ldist < 1.0 || pdist < 1.0) {
    float ripple = sin(wx * 0.045 + time * 1.6) * cos(wy * 0.052 - time * 1.1);
    float sheen = smoothstep(0.18, 0.96, sin((wx + wy) * 0.018 + time * 0.55) * 0.5 + 0.5);
    float rim = ldist < 1.0 ? smoothstep(0.72, 1.0, ldist) : smoothstep(0.72, 1.0, pdist);
    vec3 skyReflect = mix(vec3(0.08, 0.24, 0.44), vec3(0.32, 0.52, 0.72), viewFresnel);
    vec3 warmReflect = vec3(0.45, 0.34, 0.16) * (0.12 + uRestoration * 0.38);
    baseCol = mix(baseCol, skyReflect + warmReflect, (0.22 + 0.26 * viewFresnel) * uIceReflect * (1.0 - rim));
    baseCol += vec3(0.10, 0.28, 0.42) * (0.24 + 0.22 * ripple);
    baseCol += vec3(0.36, 0.62, 0.78) * sheen * 0.18 * (1.0 - rim);
  }

  // Wet/glossy icy road specular reflection band (matches cobble avenue & cross roads)
  bool onRoad = (inside && ((wx > 1280.0 && wx < 1536.0 && wy > 384.0 && wy < 1920.0) ||
                            (wy > 960.0 && wy < 1216.0 && wx > 320.0 && wx < 2496.0) ||
                            (wy > 1600.0 && wy < 1728.0 && wx > 576.0 && wx < 1920.0)));
  if (onRoad && uWetSheen > 0.01) {
    float wetPatch = smoothstep(0.35, 0.85, sin(wx * 0.016) * cos(wy * 0.019) * 0.5 + 0.5);
    float spec = pow(max(0.0, sin((wx * 0.012 + wy * 0.014) + time * 0.4)), 4.0);
    vec3 roadReflect = mix(vec3(0.16, 0.30, 0.48), vec3(0.42, 0.34, 0.20), uRestoration * 0.6);
    baseCol += roadReflect * (0.16 * wetPatch + 0.22 * spec * viewFresnel) * uWetSheen;
  }

  // Subtle crystalline snow sparkles in foreground/midground
  vec2 cell = floor(vec2(wx, wy) * 0.055);
  float rnd = hash21(cell);
  if (rnd > 0.986 && zc < 1150.0) {
    float twinkle = 0.5 + 0.5 * sin(time * 4.2 + rnd * 90.0);
    float glint = pow(twinkle, 6.0) * (1.0 - zc / 1150.0);
    baseCol += mix(vec3(0.55, 0.85, 1.0), vec3(1.0, 0.92, 0.68), uRestoration) * glint * 0.5;
  }

  // Progressive Star Restoration warmth + golden glow radiating from Central Tree
  float treeDist = length(vec2(wx, wy) - uTreePos);
  float treeWarmth = exp(-treeDist * 0.0022) * (0.18 + 0.82 * uRestoration);
  vec3 warmTint = baseCol * vec3(1.24, 1.14, 0.98) + vec3(0.05, 0.035, 0.01);
  baseCol = mix(baseCol, warmTint, uRestoration * 0.68);
  baseCol += vec3(0.34, 0.24, 0.08) * treeWarmth * 0.42;

  // Volumetric-style layered atmospheric depth fog with subtle drifting mist bands
  float fog = clamp((zc - uFogStart) / (uFogEnd - uFogStart), 0.0, 1.0);
  float mistBand = sin(wx * 0.0032 + time * 0.18) * cos(wy * 0.0028 - time * 0.14) * 0.06;
  fog = smoothstep(0.0, 1.0, clamp(fog + mistBand * fog, 0.0, 1.0)) * uFogDensity;
  vec3 fogFrozen = vec3(0.055, 0.155, 0.305);
  vec3 fogWarm = vec3(0.145, 0.265, 0.435);
  vec3 fogCol = mix(fogFrozen, fogWarm, uRestoration);

  vec3 finalCol = mix(baseCol, fogCol, fog * 0.97);

  // Cinematic winter-night color grading (cool blue shadows, warm golden highlights, contrast & saturation)
  finalCol *= uExposure;
  float luma = dot(finalCol, vec3(0.299, 0.587, 0.114));
  vec3 coolShift = vec3(-0.04, 0.01, 0.09) * uCoolShadow * (1.0 - smoothstep(0.15, 0.72, luma));
  vec3 warmShift = vec3(0.08, 0.04, -0.03) * uWarmHighlight * smoothstep(0.35, 0.95, luma);
  finalCol += coolShift + warmShift;
  finalCol = mix(vec3(luma), finalCol, uSaturation);
  finalCol = clamp((finalCol - 0.5) * uContrast + 0.5, 0.0, 1.0);

  float horizonFade = smoothstep(0.008, 0.042, denom);
  gl_FragColor = vec4(finalCol, horizonFade);
}
`;

/**
 * Rotatable 360° perspective-mapped 2.5D ground plane using a WebGL GLSL shader
 * sampling `world_ground_map` (1024×744), plus Canvas 2D fallback and dynamic
 * GroundOverlay Graphics layer for rings, telegraphs, footprints, hazard pools & headlights.
 */
export class GroundPlane25D {
  constructor(scene, worldWidth, worldHeight, lakeRect, treePos) {
    this.scene = scene;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.lakeRect = lakeRect;
    this.treePos = treePos;
    this.restoration = 0;

    this.isWebGL = scene.renderer?.type === Phaser.WEBGL;
    this.shader = null;
    this.fallbackGfx = null;

    this.overlay = scene.add.graphics().setDepth(4);
    this._p0 = { sx: 0, sy: 0, visible: false, scale: 1 };
    this._p1 = { sx: 0, sy: 0, visible: false, scale: 1 };
    this._p2 = { sx: 0, sy: 0, visible: false, scale: 1 };
    this._p3 = { sx: 0, sy: 0, visible: false, scale: 1 };
    this._pc = { sx: 0, sy: 0, visible: false, scale: 1 };

    if (this.isWebGL) {
      this.createWebGLShader();
    } else {
      this.fallbackGfx = scene.add.graphics().setDepth(2);
    }

    this.onResize = () => this.syncViewportSize();
    scene.scale.on('resize', this.onResize);
    this.syncViewportSize();
  }

  createWebGLShader() {
    const uniforms = {
      uViewSize: { type: '2f', value: { x: GAME_WIDTH, y: GAME_HEIGHT } },
      uViewOrigin: { type: '2f', value: { x: 0, y: 0 } },
      uCenter: { type: '2f', value: { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 } },
      uCamPos: { type: '3f', value: { x: this.worldWidth / 2, y: this.worldHeight / 2, z: CAMERA_25D.camHeight } },
      uPitchCS: { type: '2f', value: { x: Math.cos(CAMERA_25D.pitch), y: Math.sin(CAMERA_25D.pitch) } },
      uFwd: { type: '2f', value: { x: 0, y: -1 } },
      uRight: { type: '2f', value: { x: 1, y: 0 } },
      uFocal: { type: '1f', value: CAMERA_25D.focalLength },
      uWorldSize: { type: '2f', value: { x: this.worldWidth, y: this.worldHeight } },
      uRestoration: { type: '1f', value: 0 },
      uFogStart: { type: '1f', value: CAMERA_25D.fogStart },
      uFogEnd: { type: '1f', value: CAMERA_25D.fogEnd },
      uLakeRect: {
        type: '4f',
        value: {
          x: this.lakeRect.x,
          y: this.lakeRect.y,
          z: this.lakeRect.width * 0.5,
          w: this.lakeRect.height * 0.5,
        },
      },
      uPondRect: {
        type: '4f',
        value: { x: 580, y: 560, z: 165, w: 92 },
      },
      uTreePos: { type: '2f', value: { x: this.treePos.x, y: this.treePos.y } },
      uWetSheen: { type: '1f', value: VISUAL_FX.planarReflections ? VISUAL_FX.wetRoadSheen : 0 },
      uIceReflect: { type: '1f', value: VISUAL_FX.planarReflections ? VISUAL_FX.iceReflectivity : 0 },
      uFogDensity: { type: '1f', value: VISUAL_FX.volumetricFog ? VISUAL_FX.fogDensity : 0 },
      uExposure: { type: '1f', value: VISUAL_FX.colorGrading ? VISUAL_FX.exposure : 1 },
      uContrast: { type: '1f', value: VISUAL_FX.colorGrading ? VISUAL_FX.contrast : 1 },
      uSaturation: { type: '1f', value: VISUAL_FX.colorGrading ? VISUAL_FX.saturation : 1 },
      uCoolShadow: { type: '1f', value: VISUAL_FX.colorGrading ? VISUAL_FX.coolShadowStrength : 0 },
      uWarmHighlight: { type: '1f', value: VISUAL_FX.colorGrading ? VISUAL_FX.warmHighlightStrength : 0 },
    };

    const baseShader = new Phaser.Display.BaseShader(
      'ground_plane_25d',
      GROUND_FRAGMENT_SRC,
      GROUND_VERTEX_SRC,
      uniforms
    );

    this.shader = this.scene.add
      .shader(baseShader, GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, ['world_ground_map'])
      .setDepth(2);
  }

  syncViewportSize() {
    const cam = this.scene.cameras.main;
    const vw = Math.max(GAME_WIDTH, Math.ceil(cam?.worldView?.width || GAME_WIDTH)) + 64;
    const vh = Math.max(GAME_HEIGHT, Math.ceil(cam?.worldView?.height || GAME_HEIGHT)) + 64;
    const originX = GAME_WIDTH / 2 - vw / 2;
    const originY = GAME_HEIGHT / 2 - vh / 2;

    if (this.shader) {
      this.shader.setPosition(GAME_WIDTH / 2, GAME_HEIGHT / 2);
      this.shader.setSize(vw, vh);
      this.shader.setUniform('uViewSize.value.x', vw);
      this.shader.setUniform('uViewSize.value.y', vh);
      this.shader.setUniform('uViewOrigin.value.x', originX);
      this.shader.setUniform('uViewOrigin.value.y', originY);
    }
  }

  setRestorationLevel(level) {
    this.restoration = Phaser.Math.Clamp(level, 0, 1);
  }

  update(timeMs, rearCamera) {
    if (this.shader) {
      this.shader.setUniform('uCamPos.value.x', rearCamera.camX);
      this.shader.setUniform('uCamPos.value.y', rearCamera.camY);
      this.shader.setUniform('uCamPos.value.z', rearCamera.camZ);
      this.shader.setUniform('uPitchCS.value.x', rearCamera.pitchCos);
      this.shader.setUniform('uPitchCS.value.y', rearCamera.pitchSin);
      this.shader.setUniform('uFwd.value.x', rearCamera.fwdX);
      this.shader.setUniform('uFwd.value.y', rearCamera.fwdY);
      this.shader.setUniform('uRight.value.x', rearCamera.rightX);
      this.shader.setUniform('uRight.value.y', rearCamera.rightY);
      this.shader.setUniform('uFocal.value', rearCamera.focal);
      this.shader.setUniform('uCenter.value.x', rearCamera.centerX);
      this.shader.setUniform('uCenter.value.y', rearCamera.centerY);
      this.shader.setUniform('uRestoration.value', this.restoration);
      this.shader.setUniform('time.value', timeMs * 0.001);
    } else if (this.fallbackGfx) {
      this.drawCanvasFallback(rearCamera);
    }
  }

  drawCanvasFallback(rearCamera) {
    const g = this.fallbackGfx;
    g.clear();
    const horizonY = rearCamera.getHorizonY();
    const vw = Math.max(GAME_WIDTH, this.scene.scale.width || GAME_WIDTH) + 120;
    const vh = Math.max(GAME_HEIGHT, this.scene.scale.height || GAME_HEIGHT) + 120;
    const left = GAME_WIDTH / 2 - vw / 2;
    const bot = GAME_HEIGHT / 2 + vh / 2;

    const bgTop = this.restoration > 0.4 ? 0x1a385c : 0x0f2540;
    const bgBot = this.restoration > 0.4 ? 0x22496e : 0x132e4f;
    g.fillGradientStyle(bgTop, bgTop, bgBot, bgBot, 1);
    g.fillRect(left, horizonY, vw, bot - horizonY);

    // Subtle rotatable perspective grid lines in Canvas 2D fallback
    g.lineStyle(1.5, 0x8cc8ff, 0.14);
    const step = 180;
    const minX = Math.floor((rearCamera.camX - 1800) / step) * step;
    const maxX = rearCamera.camX + 1800;
    const minY = Math.floor((rearCamera.camY - 1800) / step) * step;
    const maxY = rearCamera.camY + 1800;
    const p1 = { sx: 0, sy: 0, visible: false };
    const p2 = { sx: 0, sy: 0, visible: false };

    for (let wy = minY; wy <= maxY; wy += step) {
      rearCamera.worldToScreen(minX, wy, 0, p1);
      rearCamera.worldToScreen(maxX, wy, 0, p2);
      if (p1.visible && p2.visible) g.lineBetween(p1.sx, p1.sy, p2.sx, p2.sy);
    }
    for (let wx = minX; wx <= maxX; wx += step) {
      rearCamera.worldToScreen(wx, minY, 0, p1);
      rearCamera.worldToScreen(wx, maxY, 0, p2);
      if (p1.visible && p2.visible) g.lineBetween(p1.sx, p1.sy, p2.sx, p2.sy);
    }
  }

  drawGroundRing(rearCamera, wx, wy, radius, lineWidth, color, alpha, fillAlpha = 0, segments = 28) {
    const g = this.overlay;
    let first = true;
    const p = this._p0;

    if (fillAlpha > 0) {
      g.fillStyle(color, fillAlpha);
      g.beginPath();
      for (let i = 0; i <= segments; i += 1) {
        const a = (Math.PI * 2 * i) / segments;
        rearCamera.worldToScreen(wx + Math.cos(a) * radius, wy + Math.sin(a) * radius, 0, p);
        if (!p.visible) continue;
        if (first) {
          g.moveTo(p.sx, p.sy);
          first = false;
        } else {
          g.lineTo(p.sx, p.sy);
        }
      }
      if (!first) {
        g.closePath();
        g.fillPath();
      }
    }

    if (alpha > 0 && lineWidth > 0) {
      first = true;
      const center = rearCamera.worldToScreen(wx, wy, 0, this._pc);
      const wScaled = Math.max(1, lineWidth * (center.visible ? center.scale : 0.7));
      g.lineStyle(wScaled, color, alpha);
      g.beginPath();
      for (let i = 0; i <= segments; i += 1) {
        const a = (Math.PI * 2 * i) / segments;
        rearCamera.worldToScreen(wx + Math.cos(a) * radius, wy + Math.sin(a) * radius, 0, p);
        if (!p.visible) continue;
        if (first) {
          g.moveTo(p.sx, p.sy);
          first = false;
        } else {
          g.lineTo(p.sx, p.sy);
        }
      }
      if (!first) {
        g.closePath();
        g.strokePath();
      }
    }
  }

  drawGroundBeam(rearCamera, x1, y1, x2, y2, width, color, fillAlpha = 0.24, strokeAlpha = 0.85) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const nx = -Math.sin(angle) * (width * 0.5);
    const ny = Math.cos(angle) * (width * 0.5);

    const p0 = rearCamera.worldToScreen(x1 + nx, y1 + ny, 0, this._p0);
    const p1 = rearCamera.worldToScreen(x2 + nx, y2 + ny, 0, this._p1);
    const p2 = rearCamera.worldToScreen(x2 - nx, y2 - ny, 0, this._p2);
    const p3 = rearCamera.worldToScreen(x1 - nx, y1 - ny, 0, this._p3);

    const g = this.overlay;
    let count = 0;
    if (p0.visible) count += 1;
    if (p1.visible) count += 1;
    if (p2.visible) count += 1;
    if (p3.visible) count += 1;
    if (count < 3) return;

    const trace = () => {
      let started = false;
      g.beginPath();
      if (p0.visible) { g.moveTo(p0.sx, p0.sy); started = true; }
      if (p1.visible) { if (!started) { g.moveTo(p1.sx, p1.sy); started = true; } else g.lineTo(p1.sx, p1.sy); }
      if (p2.visible) { if (!started) { g.moveTo(p2.sx, p2.sy); started = true; } else g.lineTo(p2.sx, p2.sy); }
      if (p3.visible) { if (!started) { g.moveTo(p3.sx, p3.sy); started = true; } else g.lineTo(p3.sx, p3.sy); }
      g.closePath();
    };

    if (fillAlpha > 0) {
      g.fillStyle(color, fillAlpha);
      trace();
      g.fillPath();
    }
    if (strokeAlpha > 0) {
      g.lineStyle(2, color, strokeAlpha);
      trace();
      g.strokePath();
    }
  }

  drawGroundCone(rearCamera, ox, oy, angle, length, halfSpreadRad, color, alpha = 0.22) {
    const p0 = rearCamera.worldToScreen(ox, oy, 0, this._p0);
    const p1 = rearCamera.worldToScreen(
      ox + Math.cos(angle - halfSpreadRad) * length,
      oy + Math.sin(angle - halfSpreadRad) * length,
      0,
      this._p1
    );
    const p2 = rearCamera.worldToScreen(
      ox + Math.cos(angle + halfSpreadRad) * length,
      oy + Math.sin(angle + halfSpreadRad) * length,
      0,
      this._p2
    );
    if (!p0.visible || !p1.visible || !p2.visible) return;
    this.overlay.fillStyle(color, alpha);
    this.overlay.beginPath();
    this.overlay.moveTo(p0.sx, p0.sy);
    this.overlay.lineTo(p1.sx, p1.sy);
    this.overlay.lineTo(p2.sx, p2.sy);
    this.overlay.closePath();
    this.overlay.fillPath();
  }

  destroy() {
    this.scene.scale.off('resize', this.onResize);
    if (this.shader) {
      this.shader.destroy();
      this.shader = null;
    }
    if (this.fallbackGfx) {
      this.fallbackGfx.destroy();
      this.fallbackGfx = null;
    }
    if (this.overlay) {
      this.overlay.destroy();
      this.overlay = null;
    }
  }
}
