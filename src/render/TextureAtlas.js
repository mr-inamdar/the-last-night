import Phaser from 'phaser';
import { CAMERA_25D } from '../config.js';

/**
 * Generates high-craft procedural 2.5D textures once into Phaser's texture cache:
 * - Compact world_ground_map (1024x744 instead of 2816x2048 -> ~8x lower VRAM, mobile-safe)
 * - Multi-angle character sheets (rear/front/side/cast/hit) for Santa, Oggy & Jack
 * - 2.5D extruded cottages, Santa's Workshop, North Pole Castle, pines & Central Tree
 * - Reusable FX halos, contact shadows, aim reticle, snow puffs, gifts & crystal targets
 */
export function buildAll25DTextures(scene, worldMeta = null) {
  ensureFxTextures(scene);
  ensureSanta25DTextures(scene);
  ensureOggy25DTextures(scene);
  ensureJack25DTextures(scene);
  ensureProp25DTextures(scene);
  if (worldMeta) {
    ensureWorldGroundMap(scene, worldMeta);
  }
}

function makeCanvasTex(scene, key, w, h, painter) {
  if (scene.textures.exists(key)) return scene.textures.get(key);
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.context;
  ctx.clearRect(0, 0, w, h);
  painter(ctx, w, h);
  tex.refresh();
  return tex;
}

export function ensureFxTextures(scene) {
  // Soft radial additive glow halo (replaces expensive per-sprite WebGL postFX.addGlow!)
  makeCanvasTex(scene, 'fx_glow_halo', 96, 96, (ctx, w) => {
    const c = w / 2;
    const g = ctx.createRadialGradient(c, c, 2, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.28, 'rgba(255,255,255,0.52)');
    g.addColorStop(0.62, 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
  });

  // Soft perspective ground contact shadow oval
  makeCanvasTex(scene, 'fx_shadow_oval', 96, 48, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(1, 0.46);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 44);
    g.addColorStop(0, 'rgba(2,8,18,0.85)');
    g.addColorStop(0.55, 'rgba(2,8,18,0.45)');
    g.addColorStop(1, 'rgba(2,8,18,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Crisp 2.5D snow puff for pooled trail/footstep particles
  makeCanvasTex(scene, 'fx_snow_puff', 32, 32, (ctx, w) => {
    const c = w / 2;
    const g = ctx.createRadialGradient(c, c, 1, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.55, 'rgba(210,238,255,0.6)');
    g.addColorStop(1, 'rgba(180,222,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
  });

  // Lightmap radial brush stamp (soft white gradient used on half-res lightmap RT)
  makeCanvasTex(scene, 'fx_light_stamp', 128, 128, (ctx, w) => {
    const c = w / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,1.0)');
    g.addColorStop(0.32, 'rgba(255,255,255,0.68)');
    g.addColorStop(0.68, 'rgba(255,255,255,0.2)');
    g.addColorStop(1, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
  });

  // Soft volumetric conical light-ray beam beneath village lampposts
  makeCanvasTex(scene, 'fx_light_ray', 96, 160, (ctx, w, h) => {
    const cx = w / 2;
    const grad = ctx.createLinearGradient(cx, 0, cx, h);
    grad.addColorStop(0, 'rgba(255, 240, 195, 0.72)');
    grad.addColorStop(0.45, 'rgba(255, 224, 155, 0.28)');
    grad.addColorStop(1, 'rgba(255, 210, 130, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - 8, 0);
    ctx.lineTo(cx + 8, 0);
    ctx.lineTo(w - 4, h);
    ctx.lineTo(4, h);
    ctx.closePath();
    ctx.fill();
  });
}

/**
 * Compact 1024×744 top-down ground map fed to GroundPlane25D WebGL shader.
 * Draws snow drifts, beveled cobblestone roads, grand octagonal Central Plaza,
 * shimmering Frozen Lake shoreline, 3 elemental Boss Arena stone rings, and perimeter fence.
 */
export function ensureWorldGroundMap(scene, worldMeta) {
  const mapW = CAMERA_25D.groundMapW;
  const mapH = CAMERA_25D.groundMapH;
  const sx = mapW / worldMeta.width;
  const sy = mapH / worldMeta.height;

  makeCanvasTex(scene, 'world_ground_map', mapW, mapH, (ctx, w, h) => {
    // 1. Base twilight snowfield gradient with subtle contoured drift patches
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#102948');
    bg.addColorStop(0.5, '#153458');
    bg.addColorStop(1, '#112c4d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Sculpted rolling snow drifts (pseudo-random deterministic pattern)
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 190; i += 1) {
      const dx = rand() * w;
      const dy = rand() * h;
      const rx = 20 + rand() * 58;
      const ry = 10 + rand() * 26;
      const bright = rand() > 0.42;
      ctx.fillStyle = bright
        ? `rgba(170, 214, 250, ${0.035 + rand() * 0.045})`
        : `rgba(5, 18, 36, ${0.06 + rand() * 0.06})`;
      ctx.beginPath();
      ctx.ellipse(dx, dy, rx, ry, (rand() - 0.5) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine snow grain highlights
    for (let i = 0; i < 1400; i += 1) {
      ctx.fillStyle = `rgba(220, 244, 255, ${0.03 + rand() * 0.09})`;
      ctx.fillRect(rand() * w, rand() * h, 1.5, 1.5);
    }

    // Helper: draw beveled cobblestone road segment in world coords
    const drawRoad = (wx1, wy1, wx2, wy2) => {
      const x = wx1 * sx;
      const y = wy1 * sy;
      const rw = (wx2 - wx1) * sx;
      const rh = (wy2 - wy1) * sy;

      // Packed snowy shoulder bank
      ctx.fillStyle = 'rgba(135, 186, 232, 0.22)';
      ctx.beginPath();
      ctx.roundRect(x - 7, y - 7, rw + 14, rh + 14, 10);
      ctx.fill();

      // Road bed
      ctx.fillStyle = '#1f3b5c';
      ctx.beginPath();
      ctx.roundRect(x, y, rw, rh, 6);
      ctx.fill();

      // Individual cobbles
      const cw = 16;
      const ch = 12;
      for (let py = y + 3; py < y + rh - 5; py += ch) {
        const stagger = Math.floor(py / ch) % 2 ? cw * 0.45 : 0;
        for (let px = x + 3 + stagger; px < x + rw - 8; px += cw) {
          const v = 0.08 + ((Math.floor(px * 13 + py * 7) % 10) / 10) * 0.1;
          ctx.fillStyle = `rgba(182, 218, 248, ${v})`;
          ctx.beginPath();
          ctx.roundRect(px, py, cw - 3, ch - 3, 2.5);
          ctx.fill();
        }
      }

      // Soft dark curb line
      ctx.strokeStyle = 'rgba(8, 22, 40, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, rw, rh, 6);
      ctx.stroke();
    };

    // Match exact road layout from World.js (TILE_SIZE = 64)
    drawRoad(20 * 64, 6 * 64, 24 * 64, 30 * 64); // North-South main avenue
    drawRoad(5 * 64, 15 * 64, 39 * 64, 19 * 64); // West-East main road
    drawRoad(9 * 64, 25 * 64, 30 * 64, 27 * 64); // South Workshop-Lake cross-path

    // 2. Frozen Lake (SE ellipse)
    const lake = worldMeta.lakeRect;
    const lx = lake.x * sx;
    const ly = lake.y * sy;
    const lrx = lake.width * 0.5 * sx;
    const lry = lake.height * 0.5 * sy;

    // Snowbank rim
    ctx.fillStyle = 'rgba(180, 224, 255, 0.34)';
    ctx.beginPath();
    ctx.ellipse(lx, ly, lrx + 8, lry + 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glacial ice depth gradient
    const iceGrad = ctx.createRadialGradient(lx - lrx * 0.2, ly - lry * 0.2, 8, lx, ly, lrx);
    iceGrad.addColorStop(0, '#58b4e6');
    iceGrad.addColorStop(0.55, '#2b78ab');
    iceGrad.addColorStop(1, '#194a73');
    ctx.fillStyle = iceGrad;
    ctx.beginPath();
    ctx.ellipse(lx, ly, lrx, lry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Etched crystalline cracks & shoreline rim highlight
    ctx.strokeStyle = 'rgba(220, 248, 255, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(lx, ly, lrx - 2, lry - 2, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(224, 250, 255, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(lx - 160 * sx, ly - 30 * sy);
    ctx.lineTo(lx - 40 * sx, ly + 18 * sy);
    ctx.lineTo(lx + 78 * sx, ly - 24 * sy);
    ctx.moveTo(lx + 20 * sx, ly + 60 * sy);
    ctx.lineTo(lx + 155 * sx, ly + 10 * sy);
    ctx.stroke();

    // 2b. Secondary Frozen Pond (Northwest Village Grove)
    const p2x = 580 * sx;
    const p2y = 560 * sy;
    const p2rx = 165 * sx;
    const p2ry = 92 * sy;
    ctx.fillStyle = 'rgba(180, 224, 255, 0.32)';
    ctx.beginPath();
    ctx.ellipse(p2x, p2y, p2rx + 6, p2ry + 5, 0, 0, Math.PI * 2);
    ctx.fill();
    const iceGrad2 = ctx.createRadialGradient(p2x - p2rx * 0.2, p2y - p2ry * 0.2, 4, p2x, p2y, p2rx);
    iceGrad2.addColorStop(0, '#58b4e6');
    iceGrad2.addColorStop(0.6, '#2b78ab');
    iceGrad2.addColorStop(1, '#194a73');
    ctx.fillStyle = iceGrad2;
    ctx.beginPath();
    ctx.ellipse(p2x, p2y, p2rx, p2ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(224, 250, 255, 0.48)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 3. Grand Central Plaza compass mosaic
    const pzx = (worldMeta.width / 2) * sx;
    const pzy = 1088 * sy;
    const pzr = 264 * sx;

    ctx.fillStyle = 'rgba(195, 228, 255, 0.16)';
    ctx.beginPath();
    ctx.arc(pzx, pzy, pzr + 6, 0, Math.PI * 2);
    ctx.fill();

    const plazaGrad = ctx.createRadialGradient(pzx, pzy, 6, pzx, pzy, pzr);
    plazaGrad.addColorStop(0, '#365f8c');
    plazaGrad.addColorStop(0.7, '#27496f');
    plazaGrad.addColorStop(1, '#1d3959');
    ctx.fillStyle = plazaGrad;
    ctx.beginPath();
    ctx.arc(pzx, pzy, pzr, 0, Math.PI * 2);
    ctx.fill();

    // Concentric rings & 8-point compass star etched on plaza
    ctx.strokeStyle = 'rgba(245, 208, 120, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pzx, pzy, pzr * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(165, 214, 255, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(pzx, pzy, pzr * 0.5, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 8; i += 1) {
      const a = (Math.PI / 4) * i;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(245, 208, 120, 0.3)' : 'rgba(165, 214, 255, 0.22)';
      ctx.lineWidth = i % 2 === 0 ? 2 : 1.2;
      ctx.beginPath();
      ctx.moveTo(pzx + Math.cos(a) * pzr * 0.2, pzy + Math.sin(a) * pzr * 0.2);
      ctx.lineTo(pzx + Math.cos(a) * pzr * 0.94, pzy + Math.sin(a) * pzr * 0.94);
      ctx.stroke();
    }

    // 4. Three Boss Arena runic stone circles
    (worldMeta.arenas || []).forEach((arena) => {
      const ax = arena.x * sx;
      const ay = arena.y * sy;
      const ar = arena.radius * sx;
      const hex = `#${arena.accent.toString(16).padStart(6, '0')}`;

      const floor = ctx.createRadialGradient(ax, ay, 8, ax, ay, ar);
      floor.addColorStop(0, '#102b4a');
      floor.addColorStop(0.78, '#0b203a');
      floor.addColorStop(1, '#193b5c');
      ctx.fillStyle = floor;
      ctx.beginPath();
      ctx.arc(ax, ay, ar, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = hex;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(ax, ay, ar, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ax, ay, ar * 0.88, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ax, ay, ar * 0.3, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 8; i += 1) {
        const a = (Math.PI / 4) * i;
        ctx.beginPath();
        ctx.moveTo(ax + Math.cos(a) * ar * 0.85, ay + Math.sin(a) * ar * 0.85);
        ctx.lineTo(ax + Math.cos(a) * (ar + 6), ay + Math.sin(a) * (ar + 6));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    });

    // 5. Crisp perimeter icy fence outline
    ctx.strokeStyle = 'rgba(130, 198, 248, 0.36)';
    ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, w - 10, h - 10);
  });
}

/**
 * Multi-angle Santa Claus 2.5D spritesheet (72x86 x 14 frames):
 *  0..3:  REAR walk (third-person view behind Santa!)
 *  4..7:  FRONT walk (walking south toward camera)
 *  8..11: SIDE walk (3/4 right; flipX for left)
 *  12:    REAR cast pose (arms raised firing snow magic northward)
 *  13:    HIT recoil flash
 */
export function ensureSanta25DTextures(scene) {
  const KEY = 'santa_25d_sheet';
  const FW = 72;
  const FH = 86;
  const FRAMES = 14;
  if (scene.textures.exists(KEY)) return;

  const tex = makeCanvasTex(scene, KEY, FW * FRAMES, FH, (ctx) => {
    const drawBoot = (bx, by, isHit) => {
      const g = ctx.createLinearGradient(bx - 6, by, bx + 6, by + 11);
      g.addColorStop(0, isHit ? '#ffffff' : '#3a4254');
      g.addColorStop(1, isHit ? '#ffd8d8' : '#10141c');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(bx - 7, by, 14, 11, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(200, 228, 255, 0.25)';
      ctx.fillRect(bx - 5, by + 1.5, 9, 2);
    };

    const drawFrame = (idx) => {
      const ox = idx * FW;
      const cx = ox + FW / 2;
      const isRear = idx <= 3 || idx === 12;
      const isFront = (idx >= 4 && idx <= 7) || idx === 13;
      const isSide = idx >= 8 && idx <= 11;
      const isCast = idx === 12;
      const isHit = idx === 13;
      const walkStep = idx <= 11 ? idx % 4 : 0;
      const phase = walkStep * (Math.PI / 2);
      const bobY = isCast ? -3 : isHit ? -2 : -Math.abs(Math.sin(phase)) * 3.5;
      const leg = idx <= 11 ? Math.sin(phase) * 7 : 0;
      const arm = isCast ? -11 : idx <= 11 ? -Math.sin(phase) * 5 : 0;
      const pomSway = Math.cos(phase) * 4;

      ctx.save();
      ctx.translate(cx, 2);

      // Boots
      if (isSide) {
        drawBoot(-3 + leg * 0.8, 67, isHit);
        drawBoot(4 - leg * 0.8, 67, isHit);
      } else {
        drawBoot(-9, 66 + leg * 0.5, isHit);
        drawBoot(9, 66 - leg * 0.5, isHit);
      }

      ctx.translate(0, bobY);

      if (isRear) {
        // Billowing rear crimson coat cape with rich fold shading
        const capeG = ctx.createLinearGradient(-22, 32, 22, 68);
        capeG.addColorStop(0, '#ec3e52');
        capeG.addColorStop(0.55, '#b81d30');
        capeG.addColorStop(1, '#680d18');
        ctx.fillStyle = capeG;
        ctx.beginPath();
        ctx.moveTo(-16, 30);
        ctx.quadraticCurveTo(-24 + pomSway * 0.4, 52, -20 + pomSway * 0.6, 65);
        ctx.lineTo(20 + pomSway * 0.6, 65);
        ctx.quadraticCurveTo(24 + pomSway * 0.4, 52, 16, 30);
        ctx.closePath();
        ctx.fill();

        // Warm rim highlight from north starlight along shoulders
        ctx.strokeStyle = 'rgba(255, 220, 195, 0.35)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // White plush fur hem
        const hemG = ctx.createLinearGradient(0, 58, 0, 68);
        hemG.addColorStop(0, '#ffffff');
        hemG.addColorStop(1, '#bfd8f2');
        ctx.fillStyle = hemG;
        ctx.beginPath();
        ctx.roundRect(-21, 58, 42, 9, 4.5);
        ctx.fill();

        // Rear leather belt + gold loop
        ctx.fillStyle = '#1c1414';
        ctx.fillRect(-19, 46, 38, 6.5);
        ctx.fillStyle = '#f5c451';
        ctx.fillRect(-4, 45.5, 8, 7.5);

        // Shoulders & arms reaching forward/up when casting
        const drawArmR = (ax, ay) => {
          const ag = ctx.createLinearGradient(ax - 6, ay, ax + 6, ay + 18);
          ag.addColorStop(0, '#eb3b4e');
          ag.addColorStop(1, '#851322');
          ctx.fillStyle = ag;
          ctx.beginPath();
          ctx.roundRect(ax - 5.5, ay, 11, 17, 5);
          ctx.fill();
          ctx.fillStyle = '#f2f8ff';
          ctx.beginPath();
          ctx.roundRect(ax - 6, ay + 14, 12, 4.5, 2);
          ctx.fill();
          const mg = ctx.createRadialGradient(ax, ay + 19, 1, ax, ay + 20, 5);
          mg.addColorStop(0, '#fff2ad');
          mg.addColorStop(1, '#c98a1c');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(ax, ay + 20, 5, 0, Math.PI * 2);
          ctx.fill();
        };
        drawArmR(-21, 32 + (isCast ? arm : arm * 0.5));
        drawArmR(21, 32 + (isCast ? arm : -arm * 0.5));

        if (isCast) {
          const castGlow = ctx.createRadialGradient(0, 12, 2, 0, 12, 22);
          castGlow.addColorStop(0, 'rgba(255,248,196,0.95)');
          castGlow.addColorStop(1, 'rgba(130,224,255,0)');
          ctx.fillStyle = castGlow;
          ctx.beginPath();
          ctx.arc(0, 12, 22, 0, Math.PI * 2);
          ctx.fill();
        }

        // Back of plush snowy hair/collar
        ctx.fillStyle = '#e7f2fc';
        ctx.beginPath();
        ctx.ellipse(0, 29, 14, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Back of crimson Santa hat with flowing tail & big pom-pom!
        const hatG = ctx.createLinearGradient(-15, 4, 15, 28);
        hatG.addColorStop(0, '#f24458');
        hatG.addColorStop(0.55, '#c62135');
        hatG.addColorStop(1, '#7c101d');
        ctx.fillStyle = hatG;
        ctx.beginPath();
        ctx.arc(0, 19, 14.5, Math.PI, 0, false);
        ctx.quadraticCurveTo(15, 25, 11 + pomSway, 36);
        ctx.quadraticCurveTo(0, 32, -14.5, 20);
        ctx.closePath();
        ctx.fill();

        // Hat white fur brim (wraps around back of head)
        const brimG = ctx.createLinearGradient(0, 16, 0, 25);
        brimG.addColorStop(0, '#ffffff');
        brimG.addColorStop(1, '#c3daf2');
        ctx.fillStyle = brimG;
        ctx.beginPath();
        ctx.roundRect(-16, 17, 32, 7.5, 3.8);
        ctx.fill();

        // Swaying fluffy pom-pom hanging down Santa's back
        const pg = ctx.createRadialGradient(8 + pomSway, 33, 1, 10 + pomSway, 35, 6);
        pg.addColorStop(0, '#ffffff');
        pg.addColorStop(1, '#b8d2ec');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(10 + pomSway, 35, 6, 0, Math.PI * 2);
        ctx.fill();

        // Small gift satchel slung across Santa's back (iconic third-person silhouette!)
        const bagG = ctx.createLinearGradient(-16, 35, 6, 56);
        bagG.addColorStop(0, '#a86b3e');
        bagG.addColorStop(1, '#5e341a');
        ctx.fillStyle = bagG;
        ctx.beginPath();
        ctx.roundRect(-15, 34, 24, 20, 8);
        ctx.fill();
        ctx.strokeStyle = '#f5c451';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-12, 34);
        ctx.lineTo(14, 54);
        ctx.stroke();
        // Tiny peek of wrapped gift ribbon inside sack!
        ctx.fillStyle = '#36e6ff';
        ctx.fillRect(-10, 31, 8, 6);
        ctx.fillStyle = '#f5c451';
        ctx.fillRect(-7, 31, 2, 6);
      } else if (isFront) {
        // Front view (walking south toward camera or hit recoil)
        const coatG = ctx.createLinearGradient(-18, 30, 18, 66);
        coatG.addColorStop(0, isHit ? '#ffd6da' : '#ee3c50');
        coatG.addColorStop(0.5, isHit ? '#ff9aa4' : '#c62336');
        coatG.addColorStop(1, isHit ? '#ff707c' : '#7a101d');
        ctx.fillStyle = coatG;
        ctx.beginPath();
        ctx.roundRect(-18, 30, 36, 36, 11);
        ctx.fill();

        // Fur hem & vertical trim
        ctx.fillStyle = '#f5fbff';
        ctx.beginPath();
        ctx.roundRect(-20, 58, 40, 9, 4.5);
        ctx.fill();
        ctx.fillRect(-4, 32, 8, 28);

        // Belt & gold buckle
        ctx.fillStyle = isHit ? '#ffffff' : '#1b1414';
        ctx.fillRect(-18, 46, 36, 6.5);
        ctx.fillStyle = '#f5c451';
        ctx.fillRect(-6, 44.5, 12, 9.5);
        ctx.fillStyle = '#241b1a';
        ctx.fillRect(-2.5, 47.5, 5, 3.5);

        // Arms
        const drawArmF = (ax, ay) => {
          ctx.fillStyle = isHit ? '#ffc2c8' : '#d62b3e';
          ctx.beginPath();
          ctx.roundRect(ax - 5.5, ay, 11, 17, 5);
          ctx.fill();
          ctx.fillStyle = '#eef7ff';
          ctx.beginPath();
          ctx.roundRect(ax - 6, ay + 13, 12, 4.5, 2);
          ctx.fill();
          ctx.fillStyle = isHit ? '#ffe0e0' : '#e0a532';
          ctx.beginPath();
          ctx.arc(ax, ay + 19.5, 5, 0, Math.PI * 2);
          ctx.fill();
        };
        drawArmF(-21, 33 + arm * 0.5);
        drawArmF(21, 33 - arm * 0.5);

        // Head
        const fg = ctx.createRadialGradient(-3, 20, 2, 0, 24, 14);
        fg.addColorStop(0, isHit ? '#ffffff' : '#ffe6d4');
        fg.addColorStop(1, isHit ? '#ffb8c0' : '#d69977');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(0, 23, 13.5, 0, Math.PI * 2);
        ctx.fill();

        if (!isHit) {
          ctx.fillStyle = 'rgba(235, 110, 120, 0.45)';
          ctx.beginPath();
          ctx.arc(-7, 24.5, 3.2, 0, Math.PI * 2);
          ctx.arc(7, 24.5, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Lush beard
        const bg = ctx.createLinearGradient(0, 24, 0, 44);
        bg.addColorStop(0, '#ffffff');
        bg.addColorStop(1, '#c4dcf5');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(-13, 24);
        ctx.quadraticCurveTo(-15, 39, 0, 43);
        ctx.quadraticCurveTo(15, 39, 13, 24);
        ctx.closePath();
        ctx.fill();

        // Mustache & eyes
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(-5, 27, 5.5, 2.8, -0.18, 0, Math.PI * 2);
        ctx.ellipse(5, 27, 5.5, 2.8, 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isHit ? '#5c1218' : '#182436';
        ctx.beginPath();
        ctx.arc(-5, 20.5, 2.2, 0, Math.PI * 2);
        ctx.arc(5, 20.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (!isHit) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(-5.6, 19.7, 0.85, 0, Math.PI * 2);
          ctx.arc(4.4, 19.7, 0.85, 0, Math.PI * 2);
          ctx.fill();
        }

        // Hat
        const hg = ctx.createLinearGradient(-13, 2, 16, 16);
        hg.addColorStop(0, isHit ? '#ffd0d6' : '#f24054');
        hg.addColorStop(1, isHit ? '#ff8490' : '#8e1322');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.moveTo(-15, 16);
        ctx.quadraticCurveTo(-4, -2, 18 + pomSway, 8);
        ctx.quadraticCurveTo(15, 15, 12, 17);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f5fbff';
        ctx.beginPath();
        ctx.roundRect(-16, 12, 32, 7, 3.5);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(19 + pomSway, 9, 5.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 3/4 Side view (facing right; flipX mirrors left)
        // Gift satchel resting on back!
        const bagG = ctx.createLinearGradient(-22, 34, -4, 54);
        bagG.addColorStop(0, '#a86b3e');
        bagG.addColorStop(1, '#5e341a');
        ctx.fillStyle = bagG;
        ctx.beginPath();
        ctx.roundRect(-22, 34, 17, 21, 7);
        ctx.fill();

        const coatG = ctx.createLinearGradient(-14, 30, 14, 65);
        coatG.addColorStop(0, '#ee3c50');
        coatG.addColorStop(1, '#7a101d');
        ctx.fillStyle = coatG;
        ctx.beginPath();
        ctx.roundRect(-14, 30, 29, 35, 11);
        ctx.fill();
        ctx.fillStyle = '#f5fbff';
        ctx.beginPath();
        ctx.roundRect(-16, 58, 33, 9, 4.5);
        ctx.fill();
        ctx.fillStyle = '#1b1414';
        ctx.fillRect(-14, 46, 29, 6);
        ctx.fillStyle = '#f5c451';
        ctx.fillRect(6, 44.5, 9, 9);

        // Front arm
        ctx.fillStyle = '#d62b3e';
        ctx.beginPath();
        ctx.roundRect(-3 + arm * 0.6, 33, 10, 16, 5);
        ctx.fill();
        ctx.fillStyle = '#f5fbff';
        ctx.beginPath();
        ctx.roundRect(-3.5 + arm * 0.6, 46, 11, 4.5, 2);
        ctx.fill();
        ctx.fillStyle = '#e0a532';
        ctx.beginPath();
        ctx.arc(2 + arm * 0.6, 52, 4.8, 0, Math.PI * 2);
        ctx.fill();

        // Profile head & beard
        ctx.fillStyle = '#f9d2b8';
        ctx.beginPath();
        ctx.arc(2, 23, 12.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f5fbff';
        ctx.beginPath();
        ctx.moveTo(-2, 23);
        ctx.quadraticCurveTo(15, 26, 15, 36);
        ctx.quadraticCurveTo(4, 42, -5, 36);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#182436';
        ctx.beginPath();
        ctx.arc(8.5, 20.5, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Hat trailing left behind Santa
        ctx.fillStyle = '#df2f43';
        ctx.beginPath();
        ctx.moveTo(-12, 16);
        ctx.quadraticCurveTo(-2, -1, -22 + pomSway * 0.5, 16);
        ctx.lineTo(13, 16);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f5fbff';
        ctx.beginPath();
        ctx.roundRect(-12, 12, 27, 7, 3.5);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-22 + pomSway * 0.5, 17, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    for (let i = 0; i < FRAMES; i += 1) drawFrame(i);
  });

  for (let i = 0; i < FRAMES; i += 1) {
    tex.add(i, 0, i * FW, 0, FW, FH);
  }

  const addAnim = (key, start, end, rate = 8, repeat = -1) => {
    if (scene.anims.exists(key)) return;
    scene.anims.create({
      key,
      frames: scene.anims.generateFrameNumbers(KEY, { start, end }),
      frameRate: rate,
      repeat,
    });
  };

  addAnim('santa_25d_idle_rear', 0, 0, 2, -1);
  addAnim('santa_25d_walk_rear', 0, 3, 9.5, -1);
  addAnim('santa_25d_idle_front', 4, 4, 2, -1);
  addAnim('santa_25d_walk_front', 4, 7, 9.5, -1);
  addAnim('santa_25d_idle_side', 8, 8, 2, -1);
  addAnim('santa_25d_walk_side', 8, 11, 9.5, -1);
  addAnim('santa_25d_cast_rear', 12, 12, 1, 0);
  addAnim('santa_25d_hit', 13, 13, 1, 0);
}

/**
 * Multi-angle Oggy companion spritesheet (60x68 x 8 frames):
 *  0..1: REAR walk, 2..3: FRONT walk, 4..5: SIDE walk, 6: ATTACK glow, 7: HIT
 */
export function ensureOggy25DTextures(scene) {
  const KEY = 'oggy_25d_sheet';
  const FW = 60;
  const FH = 68;
  const FRAMES = 8;
  if (scene.textures.exists(KEY)) return;

  const tex = makeCanvasTex(scene, KEY, FW * FRAMES, FH, (ctx) => {
    const drawFrame = (idx) => {
      const cx = idx * FW + FW / 2;
      const isRear = idx <= 1 || idx === 6;
      const isFront = idx === 2 || idx === 3 || idx === 7;
      const isSide = idx === 4 || idx === 5;
      const isWalk = idx <= 5;
      const isAttack = idx === 6;
      const isHit = idx === 7;
      const bob = isWalk && idx % 2 === 1 ? -3.5 : isAttack ? -2.5 : 0;
      const leg = isWalk ? (idx % 2 === 1 ? 5 : -5) : 0;

      ctx.save();
      ctx.translate(cx, 6);

      // Feet
      ctx.fillStyle = isHit ? '#ffffff' : '#dceeff';
      ctx.beginPath();
      ctx.roundRect(-10, 48 + leg * 0.5, 8, 9, 3.5);
      ctx.roundRect(2, 48 - leg * 0.5, 8, 9, 3.5);
      ctx.fill();

      ctx.translate(0, bob);

      // Fluffy curled tail
      ctx.strokeStyle = isHit ? '#ffb0b5' : '#4fa3e8';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (isRear) {
        ctx.moveTo(0, 42);
        ctx.quadraticCurveTo(10, 32, 4, 20);
      } else {
        ctx.moveTo(-10, 40);
        ctx.quadraticCurveTo(-22, 30, -17, 19);
      }
      ctx.stroke();

      // Body
      const bg = ctx.createRadialGradient(-3, 32, 2, 0, 38, 16);
      if (isHit) {
        bg.addColorStop(0, '#ffd6dc');
        bg.addColorStop(1, '#ff7d88');
      } else {
        bg.addColorStop(0, '#8ad0ff');
        bg.addColorStop(0.6, '#489ce2');
        bg.addColorStop(1, '#245e98');
      }
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(0, 38, 13.5, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      if (!isRear) {
        ctx.fillStyle = '#eff8ff';
        ctx.beginPath();
        ctx.ellipse(isSide ? 3 : 0, 39, 7.5, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cozy crimson scarf + flowing tail behind when rear-facing!
      ctx.fillStyle = '#d92a3d';
      ctx.beginPath();
      ctx.roundRect(-12, 26, 24, 6.5, 3);
      ctx.fill();
      ctx.fillStyle = '#b81d2e';
      ctx.fillRect(isRear ? -8 : 6, 30, 5.5, 13);

      // Head
      const hg = ctx.createRadialGradient(-3, 14, 2, 0, 19, 14);
      if (isHit) {
        hg.addColorStop(0, '#ffd8dc');
        hg.addColorStop(1, '#ff858e');
      } else {
        hg.addColorStop(0, '#9cd8ff');
        hg.addColorStop(0.65, '#54a9ed');
        hg.addColorStop(1, '#2a69a4');
      }
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.ellipse(0, 19, 13.5, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pointed ears
      ctx.fillStyle = isHit ? '#ff9ea6' : '#3d8ccf';
      ctx.beginPath();
      ctx.moveTo(-11, 13);
      ctx.lineTo(-15, 2);
      ctx.lineTo(-4, 9);
      ctx.closePath();
      ctx.moveTo(11, 13);
      ctx.lineTo(15, 2);
      ctx.lineTo(4, 9);
      ctx.closePath();
      ctx.fill();

      if (!isRear) {
        const ex = isSide ? 4 : 0;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(ex - 4.5, 18, 3.8, 4.4, 0, 0, Math.PI * 2);
        if (!isSide) ctx.ellipse(ex + 4.5, 18, 3.8, 4.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#102138';
        ctx.beginPath();
        ctx.arc(ex - 4.2, 18.4, 1.9, 0, Math.PI * 2);
        if (!isSide) ctx.arc(ex + 4.8, 18.4, 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e63946';
        ctx.beginPath();
        ctx.arc(ex + (isSide ? 7 : 0), 22.5, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (isAttack) {
        const ag = ctx.createRadialGradient(0, 12, 2, 0, 12, 20);
        ag.addColorStop(0, 'rgba(130,248,255,0.95)');
        ag.addColorStop(1, 'rgba(60,180,255,0)');
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.arc(0, 12, 20, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };
    for (let i = 0; i < FRAMES; i += 1) drawFrame(i);
  });

  for (let i = 0; i < FRAMES; i += 1) tex.add(i, 0, i * FW, 0, FW, FH);

  const addAnim = (key, start, end, rate = 7.5, repeat = -1) => {
    if (scene.anims.exists(key)) return;
    scene.anims.create({
      key,
      frames: scene.anims.generateFrameNumbers(KEY, { start, end }),
      frameRate: rate,
      repeat,
    });
  };
  addAnim('oggy_25d_rear', 0, 1, 7.5, -1);
  addAnim('oggy_25d_front', 2, 3, 7.5, -1);
  addAnim('oggy_25d_side', 4, 5, 7.5, -1);
  addAnim('oggy_25d_attack', 6, 6, 1, 0);
  addAnim('oggy_25d_hit', 7, 7, 1, 0);
}

/**
 * Multi-angle Jack Snow-Cruiser spritesheet (88x72 x 8 frames):
 *  0..1: REAR drive (twin treads, glowing tail-lights, Jack's back & forward turret!)
 *  2..3: FRONT drive (golden headlights!)
 *  4..5: SIDE drive (flipX mirrors left)
 *  6:    BOOST (twin cyan-gold afterburners)
 *  7:    FIRE flash
 */
export function ensureJack25DTextures(scene) {
  const KEY = 'jack_25d_sheet';
  const FW = 88;
  const FH = 72;
  const FRAMES = 8;
  if (scene.textures.exists(KEY)) return;

  const tex = makeCanvasTex(scene, KEY, FW * FRAMES, FH, (ctx) => {
    const drawFrame = (idx) => {
      const cx = idx * FW + FW / 2;
      const isRear = idx <= 1 || idx === 6;
      const isFront = idx === 2 || idx === 3;
      const isSide = idx === 4 || idx === 5 || idx === 7;
      const bob = idx % 2 === 1 ? -1.8 : 0;
      const isBoost = idx === 6;
      const isFire = idx === 7;

      ctx.save();
      ctx.translate(cx, 6 + bob);

      if (isRear) {
        // Armored twin snow treads viewed from behind
        ctx.fillStyle = '#151c28';
        ctx.beginPath();
        ctx.roundRect(-27, 42, 16, 16, 5);
        ctx.roundRect(11, 42, 16, 16, 5);
        ctx.fill();
        ctx.strokeStyle = '#3b4b63';
        ctx.lineWidth = 2;
        for (let y = 45; y < 56; y += 4) {
          ctx.beginPath();
          ctx.moveTo(-26, y);
          ctx.lineTo(-12, y);
          ctx.moveTo(12, y);
          ctx.lineTo(26, y);
          ctx.stroke();
        }

        // Main armored forest-green & gold hull rear face
        const hg = ctx.createLinearGradient(0, 22, 0, 50);
        hg.addColorStop(0, '#32b085');
        hg.addColorStop(0.45, '#1d6b52');
        hg.addColorStop(1, '#0c3629');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.roundRect(-24, 24, 48, 25, 8);
        ctx.fill();
        ctx.strokeStyle = '#f5c451';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Crimson bumper + glowing twin tail-lights
        ctx.fillStyle = '#a81c2e';
        ctx.beginPath();
        ctx.roundRect(-22, 41, 44, 7, 3);
        ctx.fill();
        ctx.fillStyle = '#ff6b78';
        ctx.beginPath();
        ctx.arc(-16, 35, 3.8, 0, Math.PI * 2);
        ctx.arc(16, 35, 3.8, 0, Math.PI * 2);
        ctx.fill();

        // Twin turbo exhaust vents
        ctx.fillStyle = '#2c3d52';
        ctx.fillRect(-10, 40, 6, 8);
        ctx.fillRect(4, 40, 6, 8);
        if (isBoost) {
          [-7, 7].forEach((ex) => {
            const bg = ctx.createRadialGradient(ex, 50, 1, ex, 50, 11);
            bg.addColorStop(0, 'rgba(255,248,180,0.95)');
            bg.addColorStop(0.5, 'rgba(72,226,255,0.8)');
            bg.addColorStop(1, 'rgba(72,226,255,0)');
            ctx.fillStyle = bg;
            ctx.beginPath();
            ctx.arc(ex, 50, 11, 0, Math.PI * 2);
            ctx.fill();
          });
        }

        // Jack seated in open cockpit facing forward (away from camera)
        ctx.fillStyle = '#248252';
        ctx.beginPath();
        ctx.arc(0, 19, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d6283b';
        ctx.beginPath();
        ctx.roundRect(-10, 10, 20, 8, 4);
        ctx.fill();

        // Mounted cannon barrel projecting northward over hull
        ctx.fillStyle = '#4f6d8a';
        ctx.beginPath();
        ctx.roundRect(-4, 6, 8, 16, 3);
        ctx.fill();
        ctx.fillStyle = '#f5c451';
        ctx.fillRect(-5, 4, 10, 4);
      } else if (isFront) {
        ctx.fillStyle = '#151c28';
        ctx.beginPath();
        ctx.roundRect(-27, 42, 16, 16, 5);
        ctx.roundRect(11, 42, 16, 16, 5);
        ctx.fill();

        const hg = ctx.createLinearGradient(0, 22, 0, 50);
        hg.addColorStop(0, '#32b085');
        hg.addColorStop(1, '#0e3b2c');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.roundRect(-24, 24, 48, 25, 8);
        ctx.fill();
        ctx.strokeStyle = '#f5c451';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Crimson grille + bright golden twin headlights!
        ctx.fillStyle = '#c82436';
        ctx.beginPath();
        ctx.roundRect(-18, 38, 36, 9, 4);
        ctx.fill();
        ctx.fillStyle = '#fff5bd';
        ctx.beginPath();
        ctx.arc(-16, 33, 4.5, 0, Math.PI * 2);
        ctx.arc(16, 33, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Jack facing camera with glossy elf goggles
        ctx.fillStyle = '#2fa366';
        ctx.beginPath();
        ctx.arc(0, 18, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d6283b';
        ctx.beginPath();
        ctx.roundRect(-10, 8, 20, 7, 3.5);
        ctx.fill();
        ctx.fillStyle = '#7cefff';
        ctx.beginPath();
        ctx.roundRect(-8, 14, 16, 5, 2.5);
        ctx.fill();
      } else {
        // 3/4 Side profile facing right (flipX mirrors left)
        ctx.fillStyle = '#182030';
        ctx.beginPath();
        ctx.roundRect(-28, 42, 56, 14, 7);
        ctx.fill();
        [-18, 0, 18].forEach((wx) => {
          ctx.fillStyle = '#99bddf';
          ctx.beginPath();
          ctx.arc(wx, 49, 4, 0, Math.PI * 2);
          ctx.fill();
        });

        const hg = ctx.createLinearGradient(0, 22, 0, 44);
        hg.addColorStop(0, '#32b085');
        hg.addColorStop(1, '#0e3c2d');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.roundRect(-28, 22, 56, 24, 9);
        ctx.fill();
        ctx.strokeStyle = '#f5c451';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Front bumper & headlight
        ctx.fillStyle = '#d42a3d';
        ctx.beginPath();
        ctx.roundRect(16, 24, 14, 20, 5);
        ctx.fill();
        ctx.fillStyle = '#fff5bd';
        ctx.beginPath();
        ctx.arc(29, 32, 4, 0, Math.PI * 2);
        ctx.fill();

        // Jack cockpit + turret
        ctx.fillStyle = '#2da366';
        ctx.beginPath();
        ctx.arc(-5, 16, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d6283b';
        ctx.beginPath();
        ctx.roundRect(-14, 7, 19, 6.5, 3);
        ctx.fill();
        ctx.fillStyle = '#7cefff';
        ctx.beginPath();
        ctx.roundRect(-5, 12.5, 10, 4.5, 2);
        ctx.fill();

        const recoil = isFire ? -5 : 0;
        ctx.fillStyle = '#506f8c';
        ctx.beginPath();
        ctx.roundRect(2 + recoil, 13, 24, 9, 4);
        ctx.fill();
        ctx.fillStyle = '#f5c451';
        ctx.fillRect(22 + recoil, 12, 5, 11);

        if (isFire) {
          ctx.fillStyle = 'rgba(255, 244, 175, 0.95)';
          ctx.beginPath();
          ctx.arc(31, 17.5, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    };
    for (let i = 0; i < FRAMES; i += 1) drawFrame(i);
  });

  for (let i = 0; i < FRAMES; i += 1) tex.add(i, 0, i * FW, 0, FW, FH);

  const addAnim = (key, start, end, rate = 8, repeat = -1) => {
    if (scene.anims.exists(key)) return;
    scene.anims.create({
      key,
      frames: scene.anims.generateFrameNumbers(KEY, { start, end }),
      frameRate: rate,
      repeat,
    });
  };
  addAnim('jack_25d_rear', 0, 1, 8, -1);
  addAnim('jack_25d_front', 2, 3, 8, -1);
  addAnim('jack_25d_side', 4, 5, 8, -1);
  addAnim('jack_25d_boost', 6, 6, 1, 0);
  addAnim('jack_25d_fire', 7, 7, 1, 0);
}

/**
 * Generates lush 2.5D architectural facades, trees, shrines, lampposts, gifts & crystal targets.
 */
export function ensureProp25DTextures(scene) {
  // 3 variations of lush snow-laden 2.5D pine trees
  [0, 1, 2].forEach((v) => {
    makeCanvasTex(scene, `prop_pine_${v}`, 128, 168, (ctx, w, h) => {
      const cx = w / 2;
      const tiers = v === 2 ? 4 : 3;
      const leafHue = v === 0 ? '#0f4742' : v === 1 ? '#124d3f' : '#0d3f4d';

      // Textured bark trunk
      const tg = ctx.createLinearGradient(cx - 10, 0, cx + 10, 0);
      tg.addColorStop(0, '#4f3326');
      tg.addColorStop(1, '#261710');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.roundRect(cx - 9, h - 38, 18, 36, 4);
      ctx.fill();

      for (let i = 0; i < tiers; i += 1) {
        const t = i / (tiers - 1);
        const topY = 14 + t * 56;
        const botY = 74 + t * 62;
        const halfW = 24 + t * 34;

        // Shaded foliage skirt
        const fg = ctx.createLinearGradient(cx - halfW, topY, cx + halfW, botY);
        fg.addColorStop(0, '#1e6e64');
        fg.addColorStop(0.55, leafHue);
        fg.addColorStop(1, '#072429');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(cx, topY);
        ctx.lineTo(cx - halfW, botY);
        ctx.quadraticCurveTo(cx, botY + 14, cx + halfW, botY);
        ctx.closePath();
        ctx.fill();

        // Heavy pillowed snow caps clinging to top & left moonlit edge
        const sg = ctx.createLinearGradient(cx - halfW, topY, cx + halfW, topY + 32);
        sg.addColorStop(0, '#f2f8ff');
        sg.addColorStop(0.65, '#c8e4fb');
        sg.addColorStop(1, '#84b7e0');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.moveTo(cx, topY);
        ctx.lineTo(cx - halfW * 0.85, botY - (botY - topY) * 0.34);
        ctx.quadraticCurveTo(cx - 12, topY + (botY - topY) * 0.42, cx, topY + (botY - topY) * 0.28);
        ctx.quadraticCurveTo(cx + 14, topY + (botY - topY) * 0.44, cx + halfW * 0.72, botY - (botY - topY) * 0.42);
        ctx.closePath();
        ctx.fill();
      }
    });
  });

  // Grand Central Christmas Tree (cold & warm ornament variants blended by opacity!)
  makeCanvasTex(scene, 'prop_central_tree_25d', 260, 340, (ctx, w, h) => {
    const cx = w / 2;
    const tg = ctx.createLinearGradient(cx - 18, 0, cx + 18, 0);
    tg.addColorStop(0, '#5a3a26');
    tg.addColorStop(1, '#26170e');
    ctx.fillStyle = tg;
    ctx.fillRect(cx - 18, h - 60, 36, 56);

    const tiers = [
      [18, 52, 118],
      [62, 74, 178],
      [112, 96, 238],
      [164, 114, 294],
    ];
    tiers.forEach(([topY, halfW, botY]) => {
      const g = ctx.createLinearGradient(cx - halfW, topY, cx + halfW, botY);
      g.addColorStop(0, '#1f785e');
      g.addColorStop(0.5, '#0f4c3d');
      g.addColorStop(1, '#07241e');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx - halfW, botY);
      ctx.quadraticCurveTo(cx, botY + 20, cx + halfW, botY);
      ctx.closePath();
      ctx.fill();

      // Golden garland swag across each tier
      ctx.strokeStyle = 'rgba(245, 200, 90, 0.75)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - halfW * 0.68, botY - 22);
      ctx.quadraticCurveTo(cx, botY + 2, cx + halfW * 0.68, botY - 22);
      ctx.stroke();

      // Crisp snow frosting along branch tips
      ctx.strokeStyle = 'rgba(232, 246, 255, 0.85)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, topY + 2);
      ctx.lineTo(cx - halfW * 0.82, botY - 10);
      ctx.moveTo(cx, topY + 2);
      ctx.lineTo(cx + halfW * 0.72, botY - 14);
      ctx.stroke();
    });

    // Painted holiday baubles
    const colors = ['#ff5e6c', '#f5c451', '#5be3ff', '#7dffb0', '#ff9e5e'];
    const pts = [
      [-64, 272], [-22, 282], [24, 278], [66, 266],
      [-52, 218], [-8, 226], [34, 220], [58, 208],
      [-36, 160], [8, 166], [40, 154],
      [-18, 102], [18, 106],
    ];
    pts.forEach(([dx, dy], i) => {
      const bg = ctx.createRadialGradient(cx + dx - 2, dy - 2, 1, cx + dx, dy, 7);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.4, colors[i % colors.length]);
      bg.addColorStop(1, '#1a1a28');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(cx + dx, dy, 6.8, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  // Ornate North Pole wrought-iron lamppost
  makeCanvasTex(scene, 'prop_lamp_25d', 44, 112, (ctx, w, h) => {
    const cx = w / 2;
    ctx.fillStyle = '#1b2c40';
    ctx.beginPath();
    ctx.roundRect(cx - 8, h - 12, 16, 10, 3);
    ctx.fill();
    ctx.fillRect(cx - 3.5, 28, 7, h - 38);
    // Decorative crossbar & lamp cage
    ctx.fillRect(cx - 11, 32, 22, 4);
    ctx.fillStyle = '#28405a';
    ctx.beginPath();
    ctx.moveTo(cx - 12, 18);
    ctx.lineTo(cx, 6);
    ctx.lineTo(cx + 12, 18);
    ctx.closePath();
    ctx.fill();
    // Snow cap on lantern roof
    ctx.fillStyle = '#eaf6ff';
    ctx.beginPath();
    ctx.ellipse(cx, 12, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lantern glass
    ctx.fillStyle = '#cbe9ff';
    ctx.fillRect(cx - 7, 18, 14, 14);
    ctx.strokeStyle = '#142233';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 7, 18, 14, 14);
  });

  // Runic frost brazier flanking arenas
  makeCanvasTex(scene, 'prop_brazier_25d', 48, 60, (ctx, w, h) => {
    const cx = w / 2;
    const g = ctx.createLinearGradient(cx - 14, 0, cx + 14, 0);
    g.addColorStop(0, '#3e5e80');
    g.addColorStop(1, '#122236');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(cx - 14, h - 16, 28, 14, 4);
    ctx.fill();
    ctx.fillRect(cx - 7, 24, 14, 24);
    // Flared iron bowl
    ctx.beginPath();
    ctx.moveTo(cx - 18, 16);
    ctx.lineTo(cx + 18, 16);
    ctx.lineTo(cx + 11, 28);
    ctx.lineTo(cx - 11, 28);
    ctx.closePath();
    ctx.fill();
  });

  // Glacial pedestal for Corrupted / Restored Christmas Star Shrines
  makeCanvasTex(scene, 'prop_shrine_25d', 96, 86, (ctx, w, h) => {
    const cx = w / 2;
    const bg = ctx.createLinearGradient(cx - 38, h - 22, cx + 38, h - 6);
    bg.addColorStop(0, '#3e6d99');
    bg.addColorStop(1, '#132842');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(cx, h - 16, 40, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    const pg = ctx.createLinearGradient(cx - 16, 20, cx + 16, h - 18);
    pg.addColorStop(0, '#6aa6d8');
    pg.addColorStop(1, '#1c3a5e');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(cx - 18, h - 16);
    ctx.lineTo(cx - 12, 24);
    ctx.lineTo(cx + 12, 24);
    ctx.lineTo(cx + 18, h - 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c8eeff';
    ctx.beginPath();
    ctx.ellipse(cx, 24, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Wrapped 3D-shaded Christmas gifts (5 colors)
  const giftColors = [
    ['#ff5e6c', '#a81e2c'],
    ['#36e6ff', '#16759c'],
    ['#f5c451', '#a66e14'],
    ['#7dffb0', '#1e8c56'],
    ['#d88cff', '#732ca8'],
  ];
  giftColors.forEach(([light, dark], i) => {
    makeCanvasTex(scene, `prop_gift_${i}`, 48, 48, (ctx, w, h) => {
      const cx = w / 2;
      const g = ctx.createLinearGradient(cx - 16, 12, cx + 16, h - 6);
      g.addColorStop(0, light);
      g.addColorStop(1, dark);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(cx - 15, 16, 30, 26, 4);
      ctx.fill();
      // 3D lid top
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.roundRect(cx - 17, 11, 34, 8, 3);
      ctx.fill();
      // Golden ribbons & bow
      ctx.fillStyle = '#fff3c4';
      ctx.fillRect(cx - 3, 11, 6, 31);
      ctx.fillRect(cx - 15, 26, 30, 5);
      ctx.beginPath();
      ctx.ellipse(cx - 6, 9, 6, 3.5, -0.4, 0, Math.PI * 2);
      ctx.ellipse(cx + 6, 9, 6, 3.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  // Practice Frost Crystal
  makeCanvasTex(scene, 'prop_target_crystal', 56, 72, (ctx, w, h) => {
    const cx = w / 2;
    const g = ctx.createLinearGradient(cx - 18, 6, cx + 18, h - 8);
    g.addColorStop(0, '#c8fff2');
    g.addColorStop(0.5, '#36ffaa');
    g.addColorStop(1, '#106652');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx, 6);
    ctx.lineTo(cx + 18, 32);
    ctx.lineTo(cx + 10, h - 10);
    ctx.lineTo(cx - 10, h - 10);
    ctx.lineTo(cx - 18, 32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.moveTo(cx, 6);
    ctx.lineTo(cx - 4, 34);
    ctx.lineTo(cx - 18, 32);
    ctx.closePath();
    ctx.fill();
  });

  // North Pole Castle 2.5D grand keep
  makeCanvasTex(scene, 'prop_castle_25d', 460, 340, (ctx, w, h) => {
    const cx = w / 2;
    const baseY = h - 18;

    // Outer icy curtain walls with side bevel depth
    const wg = ctx.createLinearGradient(0, 140, 0, baseY);
    wg.addColorStop(0, '#2a5a8c');
    wg.addColorStop(0.55, '#153456');
    wg.addColorStop(1, '#0b1c30');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.roundRect(cx - 188, 130, 376, baseY - 130, 8);
    ctx.fill();
    ctx.strokeStyle = '#79bef7';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Battlement crenels along main wall
    for (let x = cx - 182; x < cx + 178; x += 28) {
      ctx.fillStyle = '#255280';
      ctx.fillRect(x, 114, 18, 18);
      ctx.fillStyle = '#e0f2ff';
      ctx.fillRect(x, 113, 18, 4);
    }

    const drawSpire = (tx, tw, wallTop, spireH) => {
      const tg = ctx.createLinearGradient(tx - tw / 2, wallTop, tx + tw / 2, baseY);
      tg.addColorStop(0, '#326ea3');
      tg.addColorStop(0.6, '#17375b');
      tg.addColorStop(1, '#0a1b2e');
      ctx.fillStyle = tg;
      ctx.fillRect(tx - tw / 2, wallTop, tw, baseY - wallTop);
      ctx.strokeStyle = 'rgba(140, 206, 255, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(tx - tw / 2, wallTop, tw, baseY - wallTop);

      // Sharp crystalline conical spire with lit left facet
      ctx.fillStyle = '#2d6ea3';
      ctx.beginPath();
      ctx.moveTo(tx - tw / 2 - 14, wallTop + 4);
      ctx.lineTo(tx, wallTop - spireH);
      ctx.lineTo(tx + tw / 2 + 14, wallTop + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(205, 240, 255, 0.35)';
      ctx.beginPath();
      ctx.moveTo(tx - tw / 2 - 14, wallTop + 4);
      ctx.lineTo(tx, wallTop - spireH);
      ctx.lineTo(tx, wallTop + 4);
      ctx.closePath();
      ctx.fill();
    };

    drawSpire(cx - 154, 72, 108, 92);
    drawSpire(cx + 154, 72, 108, 92);
    drawSpire(cx, 116, 82, 74);

    // Tall arched ice gate
    ctx.fillStyle = '#040f1e';
    ctx.beginPath();
    ctx.roundRect(cx - 46, baseY - 96, 92, 96, [44, 44, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = '#52d6ff';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Glowing icy windows
    [cx - 154, cx - 84, cx - 22, cx + 22, cx + 84, cx + 154].forEach((wx) => {
      const wy = Math.abs(wx - cx) === 154 ? 142 : 162;
      ctx.fillStyle = '#75dbff';
      ctx.beginPath();
      ctx.roundRect(wx - 7, wy, 14, 30, [7, 7, 2, 2]);
      ctx.fill();
    });

    // Floating crystalline emblem above gate
    ctx.fillStyle = '#a8f0ff';
    ctx.beginPath();
    ctx.moveTo(cx, 180);
    ctx.lineTo(cx + 12, 198);
    ctx.lineTo(cx, 214);
    ctx.lineTo(cx - 12, 198);
    ctx.closePath();
    ctx.fill();
  });

  // Reusable snow-covered wooden village fence segment
  makeCanvasTex(scene, 'prop_fence_25d', 96, 56, (ctx, w, h) => {
    const baseY = h - 6;
    // Wooden horizontal rails
    ctx.fillStyle = '#4e3528';
    ctx.fillRect(6, baseY - 30, w - 12, 7);
    ctx.fillRect(6, baseY - 16, w - 12, 7);
    // Snow dusting on top rail
    ctx.fillStyle = '#ebf5ff';
    ctx.beginPath();
    ctx.roundRect(6, baseY - 34, w - 12, 5, 2.5);
    ctx.fill();
    // Vertical posts with snow caps
    [14, w / 2, w - 14].forEach((px) => {
      const pg = ctx.createLinearGradient(px - 6, 0, px + 6, 0);
      pg.addColorStop(0, '#6e4c3a');
      pg.addColorStop(1, '#332018');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.roundRect(px - 6, baseY - 40, 12, 40, 3);
      ctx.fill();
      ctx.fillStyle = '#f2f9ff';
      ctx.beginPath();
      ctx.ellipse(px, baseY - 40, 8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    // Small festive red garland bow on center post
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.ellipse(w / 2 - 5, baseY - 24, 5, 3, -0.35, 0, Math.PI * 2);
    ctx.ellipse(w / 2 + 5, baseY - 24, 5, 3, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5c451';
    ctx.beginPath();
    ctx.arc(w / 2, baseY - 24, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Reusable decorated mini Christmas tree for village squares & house yards
  makeCanvasTex(scene, 'prop_mini_tree_25d', 96, 132, (ctx, w, h) => {
    const cx = w / 2;
    ctx.fillStyle = '#3b2418';
    ctx.fillRect(cx - 7, h - 26, 14, 24);
    const tiers = [
      [18, 22, 56],
      [40, 30, 84],
      [64, 38, 110],
    ];
    tiers.forEach(([topY, hw, botY]) => {
      const g = ctx.createLinearGradient(cx - hw, topY, cx + hw, botY);
      g.addColorStop(0, '#228064');
      g.addColorStop(1, '#0b352c');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx - hw, botY);
      ctx.quadraticCurveTo(cx, botY + 10, cx + hw, botY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(232, 246, 255, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, topY + 2);
      ctx.lineTo(cx - hw * 0.78, botY - 8);
      ctx.stroke();
    });
    const cols = ['#ff5e6c', '#f5c451', '#5be3ff', '#7dffb0'];
    [[-16, 98], [0, 104], [18, 96], [-12, 74], [10, 72], [-4, 48], [6, 52]].forEach(([dx, dy], i) => {
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.arc(cx + dx, dy, 4, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(cx, 15, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Reusable snowman decoration with scarf & top hat
  makeCanvasTex(scene, 'prop_snowman_25d', 64, 88, (ctx, w, h) => {
    const cx = w / 2;
    const drawBall = (y, r) => {
      const g = ctx.createRadialGradient(cx - r * 0.3, y - r * 0.3, 2, cx, y, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.7, '#dceeff');
      g.addColorStop(1, '#9ac0e2');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    drawBall(h - 18, 17);
    drawBall(h - 42, 13);
    drawBall(h - 62, 10);
    // Crimson scarf
    ctx.fillStyle = '#d92a3d';
    ctx.beginPath();
    ctx.roundRect(cx - 12, h - 54, 24, 6, 3);
    ctx.fill();
    ctx.fillRect(cx + 4, h - 50, 5, 13);
    // Coal buttons & eyes + carrot nose
    ctx.fillStyle = '#182436';
    ctx.beginPath();
    ctx.arc(cx, h - 42, 2, 0, Math.PI * 2);
    ctx.arc(cx, h - 34, 2, 0, Math.PI * 2);
    ctx.arc(cx - 3.5, h - 64, 1.6, 0, Math.PI * 2);
    ctx.arc(cx + 3.5, h - 64, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff8c38';
    ctx.beginPath();
    ctx.moveTo(cx, h - 62);
    ctx.lineTo(cx + 9, h - 60);
    ctx.lineTo(cx, h - 58);
    ctx.closePath();
    ctx.fill();
    // Top hat
    ctx.fillStyle = '#1d2738';
    ctx.fillRect(cx - 12, h - 71, 24, 4);
    ctx.fillRect(cx - 8, h - 84, 16, 13);
    ctx.fillStyle = '#d92a3d';
    ctx.fillRect(cx - 8, h - 74, 16, 3);
  });

  // Reusable giant candy-cane road post
  makeCanvasTex(scene, 'prop_candy_cane_25d', 44, 96, (ctx, w, h) => {
    const cx = w / 2;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx + 4, h - 6);
    ctx.lineTo(cx + 4, 30);
    ctx.arc(cx - 6, 30, 10, 0, Math.PI, true);
    ctx.stroke();

    ctx.lineWidth = 11;
    ctx.setLineDash([8, 10]);
    ctx.strokeStyle = '#e02b3d';
    ctx.beginPath();
    ctx.moveTo(cx + 4, h - 6);
    ctx.lineTo(cx + 4, 30);
    ctx.arc(cx - 6, 30, 10, 0, Math.PI, true);
    ctx.stroke();
    ctx.setLineDash([]);
  });
}

/**
 * Generates an extruded 2.5D cottage or workshop texture keyed by config,
 * supporting both cold/frosted and warm glowing window overlays.
 */
export function ensureHouse25DTexture(scene, key, width, height, roofColorHex, isWorkshop = false) {
  const padX = 36;
  const padTop = 84;
  const padBot = 16;
  const tw = width + padX * 2;
  const th = height + padTop + padBot;

  return makeCanvasTex(scene, key, tw, th, (ctx, w, h) => {
    const cx = w / 2;
    const left = padX;
    const roofEaveY = padTop + 18;
    const wallH = height - 18;
    const baseY = roofEaveY + wallH;

    // 1. Stone chimney + thick snow cap
    const chimX = left + width - 48;
    const chimY = 14;
    ctx.fillStyle = '#2d323e';
    ctx.fillRect(chimX, chimY, 26, 62);
    ctx.strokeStyle = '#141923';
    ctx.lineWidth = 2;
    ctx.strokeRect(chimX, chimY, 26, 62);
    ctx.fillStyle = '#eef7ff';
    ctx.beginPath();
    ctx.roundRect(chimX - 4, chimY - 4, 34, 12, 5);
    ctx.fill();

    // 2. Timber / brick 3D walls with subtle depth gradient & plank lines
    const wallG = ctx.createLinearGradient(left, roofEaveY, left, baseY);
    if (isWorkshop) {
      wallG.addColorStop(0, '#5a362b');
      wallG.addColorStop(1, '#2b1814');
    } else {
      wallG.addColorStop(0, '#493536');
      wallG.addColorStop(1, '#24191b');
    }
    ctx.fillStyle = wallG;
    ctx.beginPath();
    ctx.roundRect(left, roofEaveY, width, wallH, [4, 4, 6, 6]);
    ctx.fill();

    // Subtle horizontal timber seam lines
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 1.5;
    for (let y = roofEaveY + 18; y < baseY; y += 16) {
      ctx.beginPath();
      ctx.moveTo(left + 4, y);
      ctx.lineTo(left + width - 4, y);
      ctx.stroke();
    }

    // Side snowdrift banking against foundation
    ctx.fillStyle = 'rgba(220, 240, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(left + 26, baseY, 34, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(left + width - 26, baseY, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Door with brass knob, awning & festive wreath
    const doorW = isWorkshop ? 48 : 34;
    const doorH = 54;
    const doorY = baseY - doorH;
    const dg = ctx.createLinearGradient(cx - doorW / 2, doorY, cx + doorW / 2, baseY);
    dg.addColorStop(0, isWorkshop ? '#8a3c2b' : '#63382b');
    dg.addColorStop(1, '#2e1610');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.roundRect(cx - doorW / 2, doorY, doorW, doorH, [10, 10, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = '#180c09';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#f5c451';
    ctx.beginPath();
    ctx.arc(cx + doorW / 2 - 9, doorY + 28, 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Holly wreath on door
    ctx.strokeStyle = '#1f704e';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(cx, doorY + 18, 7.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ff4b5c';
    ctx.beginPath();
    ctx.arc(cx, doorY + 11, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // 4. Recessed paned windows (default dim icy; warmed via additive window overlay sprites!)
    const winXs = isWorkshop
      ? [left + 26, left + 68, left + width - 96, left + width - 54]
      : [left + 24, left + width - 52];
    winXs.forEach((wx) => {
      const wy = roofEaveY + 34;
      ctx.fillStyle = '#365878';
      ctx.fillRect(wx, wy, 28, 28);
      ctx.strokeStyle = '#1a1110';
      ctx.lineWidth = 2.6;
      ctx.strokeRect(wx, wy, 28, 28);
      ctx.beginPath();
      ctx.moveTo(wx + 14, wy);
      ctx.lineTo(wx + 14, wy + 28);
      ctx.moveTo(wx, wy + 14);
      ctx.lineTo(wx + 28, wy + 14);
      ctx.stroke();
      // Snowy windowsill
      ctx.fillStyle = '#e5f3ff';
      ctx.beginPath();
      ctx.roundRect(wx - 3, wy + 26, 34, 6, 3);
      ctx.fill();
    });

    // 5. Steep overhanging snow-draped pitched roof
    const r = (roofColorHex >> 16) & 255;
    const gr = (roofColorHex >> 8) & 255;
    const b = roofColorHex & 255;
    const roofG = ctx.createLinearGradient(cx, 12, cx, roofEaveY + 16);
    roofG.addColorStop(0, `rgb(${Math.min(255, r + 42)}, ${Math.min(255, gr + 36)}, ${Math.min(255, b + 36)})`);
    roofG.addColorStop(1, `rgb(${Math.max(0, r - 35)}, ${Math.max(0, gr - 28)}, ${Math.max(0, b - 28)})`);
    ctx.fillStyle = roofG;
    ctx.beginPath();
    ctx.moveTo(left - 24, roofEaveY + 12);
    ctx.lineTo(cx, 14);
    ctx.lineTo(left + width + 24, roofEaveY + 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Thick pillowed snow eaves along roof slope
    const snowG = ctx.createLinearGradient(cx - width / 2, 12, cx + width / 2, roofEaveY + 12);
    snowG.addColorStop(0, '#f4f9ff');
    snowG.addColorStop(0.55, '#d5ecff');
    snowG.addColorStop(1, '#98c4ea');
    ctx.strokeStyle = snowG;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(left - 22, roofEaveY + 10);
    ctx.lineTo(cx, 14);
    ctx.lineTo(left + width + 22, roofEaveY + 10);
    ctx.stroke();

    // Candy-cane trim pillars on Santa's Workshop
    if (isWorkshop) {
      [left + 6, left + width - 14].forEach((px) => {
        ctx.fillStyle = '#fff5f5';
        ctx.fillRect(px, roofEaveY + 14, 8, wallH - 14);
        ctx.fillStyle = '#d9283b';
        for (let sy = roofEaveY + 16; sy < baseY - 4; sy += 12) {
          ctx.fillRect(px, sy, 8, 5);
        }
      });
    }
  });
}

// Re-export Phaser helper to avoid lint issues if needed
export { Phaser };
