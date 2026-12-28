import Phaser from 'phaser';
import { House } from './House.js';
import { Arena } from './Arena.js';
import { ensureWorldGroundMap } from '../render/TextureAtlas.js';

export const TILE_SIZE = 64;
export const MAP_COLS = 44;
export const MAP_ROWS = 32;
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE; // 2816
export const WORLD_HEIGHT = MAP_ROWS * TILE_SIZE; // 2048

/**
 * 2.5D North Pole Christmas village & boss arena world.
 * Ground is baked into a compact 1024×744 texture sampled by GroundPlane25D WebGL shader.
 * Buildings, pines, Central Tree, lampposts, and arenas register as depth-sorted 2.5D props
 * in BillboardRenderer while preserving identical static Arcade Physics collider footprints.
 */
export class World {
  constructor(scene, particleManager, billboardRenderer = null) {
    this.scene = scene;
    this.particleManager = particleManager;
    this.billboardRenderer = billboardRenderer;
    this.obstacles = scene.physics.add.staticGroup();
    this.houses = [];
    this.arenas = [];
    this.roadLights = [];
    this.decorLights = [];
    this.centralTreeStar = null;
    this.centralTreeStarHalo = null;
    this.centralTreeGlow = null;
    this.centralTreePos = { x: WORLD_WIDTH / 2, y: 1020 };
    this.spawnPos = { x: WORLD_WIDTH / 2, y: 1205 };
    this.lakeRect = new Phaser.Geom.Ellipse(1930, 1620, 560, 290);
    this.pondRect = new Phaser.Geom.Ellipse(580, 560, 330, 184);
    this.restorationLevel = 0;
    this.beaconActive = false;
  }

  build() {
    this.scene.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.createArenas();
    // Generate compact ground map containing roads, plaza, lakes & exact arena rings
    ensureWorldGroundMap(this.scene, {
      width: WORLD_WIDTH,
      height: WORLD_HEIGHT,
      lakeRect: this.lakeRect,
      arenas: this.arenas,
    });
    this.createFrozenLakeLabel();
    this.createLandmarksAndHouses();
    this.createCentralChristmasTree();
    this.createPineForest();
    this.createVillageDecorations();
    this.createRoadStringLights();
  }

  createFrozenLakeLabel() {
    const label = this.scene.add
      .text(0, 0, 'FROZEN LAKE', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#daf6ff',
        stroke: '#0b2f4d',
        strokeThickness: 3,
        letterSpacing: 3,
      })
      .setOrigin(0.5);

    if (this.billboardRenderer) {
      this.billboardRenderer.register({
        sprite: label,
        x: this.lakeRect.x,
        y: this.lakeRect.y,
        z: 4,
        sortY: this.lakeRect.y,
        baseScale: 1.0,
        baseAlpha: 0.72,
        applyFogTint: false,
      });
    }
  }

  createArenas() {
    this.arenas.push(
      new Arena(
        this.scene,
        {
          id: 'frozen_village',
          name: 'Frozen Village Arena',
          bossName: 'Frost Beast',
          x: 420,
          y: 1088,
          radius: 255,
          accent: 0x36ffaa,
        },
        this.particleManager,
        this.billboardRenderer
      )
    );

    this.arenas.push(
      new Arena(
        this.scene,
        {
          id: 'frozen_forest',
          name: 'Frozen Forest Arena',
          bossName: 'Ice Spinosaurus',
          x: 2396,
          y: 1088,
          radius: 255,
          accent: 0x36e6ff,
        },
        this.particleManager,
        this.billboardRenderer
      )
    );

    this.arenas.push(
      new Arena(
        this.scene,
        {
          id: 'north_pole_castle',
          name: 'North Pole Castle Arena',
          bossName: 'Frozen Sky Dragon',
          x: WORLD_WIDTH / 2,
          y: 590,
          radius: 250,
          accent: 0x52b8ff,
        },
        this.particleManager,
        this.billboardRenderer
      )
    );
  }

  createLandmarksAndHouses() {
    this.houses.push(
      new House(
        this.scene,
        this.obstacles,
        {
          id: 'castle_keep',
          name: 'North Pole Castle',
          type: 'castle',
          x: WORLD_WIDTH / 2,
          y: 196,
          width: 390,
          height: 210,
          dialogue: 'The castle gates tremble with a freezing wind from the Frozen Sky Dragon.',
        },
        this.billboardRenderer
      )
    );

    this.houses.push(
      new House(
        this.scene,
        this.obstacles,
        {
          id: 'workshop',
          name: "Santa's Workshop",
          type: 'workshop',
          x: 920,
          y: 1475,
          width: 244,
          height: 150,
          roofColor: 0x8f1f2f,
          heals: true,
          dialogue: 'The toy benches sit quiet in the frost. Rest here anytime, Santa!',
        },
        this.billboardRenderer
      )
    );

    const houseConfigs = [
      {
        id: 'cottage_nw',
        name: 'Candy Cane Cottage',
        x: 960,
        y: 780,
        roofColor: 0x7b2234,
        dialogue: 'A child left a note: "We still believe in the Last Light!"',
      },
      {
        id: 'cottage_ne',
        name: 'Snowbell House',
        x: 1850,
        y: 780,
        roofColor: 0x224c6b,
        dialogue: 'Frosted bells chime faintly behind the locked shutters.',
      },
      {
        id: 'cottage_sw',
        name: 'Baker House',
        x: 560,
        y: 1510,
        roofColor: 0x6b3a22,
        heals: true,
        dialogue: 'Fresh gingerbread sits cooling by the window. Feel warmer!',
      },
      {
        id: 'cottage_s',
        name: 'Elf Lodge',
        x: 1210,
        y: 1800,
        roofColor: 0x1f5244,
        dialogue: 'The elves are hiding safely until the three monsters fall.',
      },
      {
        id: 'cottage_e',
        name: 'Starlight Cabin',
        x: 1790,
        y: 1320,
        roofColor: 0x6e2540,
        dialogue: '"Look east—the Ice Spinosaurus prowls the Frozen Forest!"',
      },
      {
        id: 'cottage_wnw',
        name: 'Frostpine Inn',
        x: 680,
        y: 780,
        roofColor: 0x264b6e,
        dialogue: 'Lanterns sway gently in the northern breeze outside the inn.',
      },
      {
        id: 'cottage_ene',
        name: 'Tinsel Bakery',
        x: 2120,
        y: 780,
        roofColor: 0x823426,
        heals: true,
        dialogue: 'The aroma of warm cinnamon rolls greets you!',
      },
      {
        id: 'cottage_se',
        name: 'Hollyhock Lodge',
        x: 1580,
        y: 1800,
        roofColor: 0x265445,
        dialogue: 'A bright wreath hangs above the frosted porch.',
      },
    ];

    houseConfigs.forEach((cfg) => {
      this.houses.push(new House(this.scene, this.obstacles, cfg, this.billboardRenderer));
    });
  }

  createCentralChristmasTree() {
    const { x, y } = this.centralTreePos;
    const baseY = y + 60;

    const treeSprite = this.scene.add.image(0, 0, 'prop_central_tree_25d').setOrigin(0.5, 0.94);
    const shadow = this.scene.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);
    this.centralTreeGlow = this.scene.add
      .image(0, 0, 'fx_glow_halo')
      .setTint(0x7ca7cc)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.centralTreeStarHalo = this.scene.add
      .image(0, 0, 'fx_glow_halo')
      .setTint(0x7ca7cc)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.centralTreeStar = this.scene.add
      .image(0, 0, 'sparkle_gold')
      .setTint(0x88b4d8)
      .setOrigin(0.5);

    if (this.billboardRenderer) {
      this.centralTreeGlowEntry = this.billboardRenderer.register({
        sprite: treeSprite,
        shadow,
        halo: this.centralTreeGlow,
        x,
        y: baseY,
        z: 0,
        sortY: baseY,
        baseScale: 1.05,
        shadowScaleX: 2.5,
        shadowScaleY: 1.25,
        shadowAlpha: 0.56,
        haloScale: 3.1,
        haloAlpha: 0.16,
        haloOffsetY: -155,
        fogFactor: 0.45,
        screenMargin: 380,
      });

      this.centralTreeStarEntry = this.billboardRenderer.register({
        sprite: this.centralTreeStar,
        halo: this.centralTreeStarHalo,
        x,
        y: baseY,
        z: 325,
        sortY: baseY + 1,
        baseScale: 2.1,
        haloScale: 2.0,
        haloAlpha: 0.35,
        applyFogTint: false,
        depthBias: 0.25,
        onProject: () => {
          this.centralTreeStar.angle = (this.scene.time.now * 0.03) % 360;
        },
      });
    }

    // Solid trunk collider matching original world layout
    const trunk = this.scene.add.rectangle(x, y + 48, 56, 34, 0xffffff, 0);
    this.scene.physics.add.existing(trunk, true);
    this.obstacles.add(trunk);
  }

  createPineForest() {
    const trees = [
      // Outer northern border
      [220, 170], [420, 180], [640, 160], [840, 220], [1040, 160],
      [1760, 160], [1980, 220], [2180, 160], [2410, 180], [2610, 170],
      // Outer western edge
      [110, 420], [120, 660], [95, 1460], [140, 1740], [320, 1840],
      // Outer eastern edge (Frozen Forest framing)
      [2680, 420], [2690, 660], [2680, 1480], [2640, 1760], [2440, 1840],
      // Scenic Frozen Forest grove east of plaza
      [2060, 620], [2240, 560], [2480, 610], [2620, 740],
      [2140, 1460], [2340, 1520], [2540, 1480],
      // Western scattered pines
      [240, 620], [580, 640], [720, 460],
      [260, 1480], [740, 1790],
      // Southern park pines
      [1520, 1850], [1820, 1890], [2160, 1860],
    ];

    trees.forEach(([tx, ty], idx) => {
      const scale = idx % 3 === 0 ? 1.12 : idx % 2 === 0 ? 0.96 : 0.88;
      this.addPineTree(tx, ty, scale, idx % 3);
    });
  }

  addPineTree(x, y, scale = 1, variant = 0) {
    const sprite = this.scene.add.image(0, 0, `prop_pine_${variant}`).setOrigin(0.5, 0.93);
    const shadow = this.scene.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);

    if (this.billboardRenderer) {
      this.billboardRenderer.register({
        sprite,
        shadow,
        x,
        y: y + 20 * scale,
        z: 0,
        sortY: y + 20 * scale,
        baseScale: scale,
        shadowScaleX: 1.0 * scale,
        shadowScaleY: 0.72 * scale,
        shadowAlpha: 0.45,
        fogFactor: 0.62,
      });
    }

    const trunk = this.scene.add.rectangle(x, y + 14 * scale, 26 * scale, 20 * scale, 0xffffff, 0);
    this.scene.physics.add.existing(trunk, true);
    this.obstacles.add(trunk);
  }

  createVillageDecorations() {
    if (!this.billboardRenderer) return;

    // Snow-covered wooden fences lining main village roads & plaza approaches
    const fencePositions = [
      [1140, 960], [1236, 960], [1580, 960], [1676, 960],
      [1140, 1216], [1236, 1216], [1580, 1216], [1676, 1216],
      [810, 1605], [910, 1605], [1010, 1605],
      [1720, 1425], [1820, 1425],
      [480, 1625], [580, 1625],
    ];
    fencePositions.forEach(([fx, fy]) => {
      const sprite = this.scene.add.image(0, 0, 'prop_fence_25d').setOrigin(0.5, 0.9);
      const shadow = this.scene.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);
      this.billboardRenderer.register({
        sprite,
        shadow,
        x: fx,
        y: fy,
        z: 0,
        sortY: fy,
        baseScale: 0.98,
        shadowScaleX: 0.95,
        shadowScaleY: 0.42,
        shadowAlpha: 0.36,
        fogFactor: 0.56,
      });
    });

    // Decorated mini Christmas trees framing intersections & cottage yards
    const miniTrees = [
      [1235, 1020], [1580, 1020], [1235, 1170], [1580, 1170],
      [1055, 1525], [645, 1535], [1875, 1345], [1055, 815],
      [1755, 815], [1310, 1815], [1665, 1815],
    ];
    miniTrees.forEach(([tx, ty]) => {
      const sprite = this.scene.add.image(0, 0, 'prop_mini_tree_25d').setOrigin(0.5, 0.92);
      const shadow = this.scene.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);
      const halo = this.scene.add
        .image(0, 0, 'fx_glow_halo')
        .setTint(0xffd27d)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.billboardRenderer.register({
        sprite,
        shadow,
        halo,
        x: tx,
        y: ty,
        z: 0,
        sortY: ty,
        baseScale: 0.92,
        shadowScaleX: 0.72,
        shadowScaleY: 0.52,
        shadowAlpha: 0.42,
        haloScale: 1.05,
        haloAlpha: 0.24,
        haloOffsetY: -54,
        fogFactor: 0.56,
      });
      this.decorLights.push({ x: tx, y: ty, z: 48, radius: 110, color: 0xffd27d });
    });

    // Cheerful snowmen near houses, ponds & plaza
    const snowmen = [
      [1315, 1155], [1500, 1155], [840, 1535], [1740, 1560], [640, 620], [2060, 820],
    ];
    snowmen.forEach(([sx, sy]) => {
      const sprite = this.scene.add.image(0, 0, 'prop_snowman_25d').setOrigin(0.5, 0.92);
      const shadow = this.scene.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);
      this.billboardRenderer.register({
        sprite,
        shadow,
        x: sx,
        y: sy,
        z: 0,
        sortY: sy,
        baseScale: 0.95,
        shadowScaleX: 0.54,
        shadowScaleY: 0.42,
        shadowAlpha: 0.4,
        fogFactor: 0.54,
      });
    });

    // Giant candy-cane posts greeting players at main village road entrances
    const candyCanes = [
      [1295, 1270], [1520, 1270], [1295, 895], [1520, 895],
      [960, 1015], [960, 1165], [1855, 1015], [1855, 1165],
    ];
    candyCanes.forEach(([cx, cy]) => {
      const sprite = this.scene.add.image(0, 0, 'prop_candy_cane_25d').setOrigin(0.5, 0.93);
      const shadow = this.scene.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);
      this.billboardRenderer.register({
        sprite,
        shadow,
        x: cx,
        y: cy,
        z: 0,
        sortY: cy,
        baseScale: 0.96,
        shadowScaleX: 0.36,
        shadowScaleY: 0.32,
        shadowAlpha: 0.38,
        fogFactor: 0.52,
      });
    });

    // Decorative gift box clusters tucked beside the Central Tree
    const plazaGifts = [
      [1352, 1098, 0], [1378, 1112, 1], [1442, 1110, 2], [1468, 1094, 3], [1408, 1122, 4],
    ];
    plazaGifts.forEach(([gx, gy, idx]) => {
      const sprite = this.scene.add.image(0, 0, `prop_gift_${idx}`).setOrigin(0.5, 0.92);
      const shadow = this.scene.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);
      this.billboardRenderer.register({
        sprite,
        shadow,
        x: gx,
        y: gy,
        z: 0,
        sortY: gy,
        baseScale: 0.72,
        shadowScaleX: 0.38,
        shadowScaleY: 0.32,
        shadowAlpha: 0.38,
        fogFactor: 0.45,
      });
    });
  }

  createRoadStringLights() {
    const postPositions = [
      [1260, 880], [1556, 880], [1260, 1280], [1556, 1280],
      [980, 960], [980, 1216], [1836, 960], [1836, 1216],
      [1260, 1610], [1556, 1610],
    ];

    postPositions.forEach(([px, py], i) => {
      const post = this.scene.add.image(0, 0, 'prop_lamp_25d').setOrigin(0.5, 0.95);
      const shadow = this.scene.add.image(0, 0, 'fx_shadow_oval').setOrigin(0.5);
      const glow = this.scene.add
        .image(0, 0, 'fx_glow_halo')
        .setTint(0x8cc9ff)
        .setBlendMode(Phaser.BlendModes.ADD);

      const lightObj = { x: px, y: py, glow, phase: i * 0.9, haloEntry: null };
      if (this.billboardRenderer) {
        lightObj.haloEntry = this.billboardRenderer.register({
          sprite: post,
          shadow,
          halo: glow,
          x: px,
          y: py,
          z: 0,
          sortY: py,
          baseScale: 1.0,
          shadowScaleX: 0.45,
          shadowScaleY: 0.4,
          haloScale: 1.05,
          haloAlpha: 0.34,
          haloOffsetY: -84,
          fogFactor: 0.52,
        });

        // Subtle volumetric light-ray cone underneath each village lamppost
        if (this.scene.textures.exists('fx_light_ray')) {
          const ray = this.scene.add
            .image(0, 0, 'fx_light_ray')
            .setOrigin(0.5, 0)
            .setTint(0xffe4a6)
            .setBlendMode(Phaser.BlendModes.ADD);
          this.billboardRenderer.register({
            sprite: ray,
            x: px,
            y: py + 2,
            z: 82,
            sortY: py + 1,
            baseScaleX: 0.85,
            baseScaleY: 0.62,
            baseAlpha: 0.22,
            applyFogTint: false,
            depthBias: 0.05,
          });
        }
      }
      this.roadLights.push(lightObj);
    });
  }

  update(timeMs, deltaMs, groundPlane, rearCamera) {
    const t = timeMs * 0.0028;
    for (let i = 0; i < this.arenas.length; i += 1) {
      this.arenas[i].update(timeMs, deltaMs);
      if (groundPlane && rearCamera) {
        this.arenas[i].drawGroundEffects(groundPlane, rearCamera, timeMs);
      }
    }

    // Gentle festive lamppost twinkle
    for (let i = 0; i < this.roadLights.length; i += 1) {
      const rl = this.roadLights[i];
      if (rl.haloEntry) {
        const base = Phaser.Math.Linear(0.28, 0.58, this.restorationLevel);
        rl.haloEntry.haloAlpha = base + Math.sin(t + rl.phase) * 0.08;
      }
    }

    // Central Tree beacon pulse once all 3 arena stars are restored
    if (this.beaconActive && groundPlane && rearCamera) {
      const r = 100 + ((timeMs * 0.08) % 90);
      const a = Math.max(0, 1 - (r - 100) / 90) * 0.78;
      groundPlane.drawGroundRing(rearCamera, this.centralTreePos.x, this.centralTreePos.y + 52, r, 4, 0xfff3c4, a, 0);
    }
  }

  collectLights(out) {
    // Central Christmas Tree radiance
    out.push({
      x: this.centralTreePos.x,
      y: this.centralTreePos.y + 42,
      z: 140,
      radius: Phaser.Math.Linear(240, 480, this.restorationLevel),
      color: this.restorationLevel > 0.35 ? 0xffd778 : 0x7cb8e8,
      intensity: Phaser.Math.Linear(0.42, 1.0, this.restorationLevel),
    });

    // Houses & Workshop & Castle
    for (let i = 0; i < this.houses.length; i += 1) {
      this.houses[i].collectLights(out);
    }

    // Arenas & Braziers
    for (let i = 0; i < this.arenas.length; i += 1) {
      this.arenas[i].collectLights(out);
    }

    // Lamppost pools
    const lampColor = this.restorationLevel > 0.38 ? 0xffd27d : 0x8cc9ff;
    const lampInt = Phaser.Math.Linear(0.42, 0.72, this.restorationLevel);
    for (let i = 0; i < this.roadLights.length; i += 1) {
      const rl = this.roadLights[i];
      out.push({ x: rl.x, y: rl.y, z: 68, radius: 135, color: lampColor, intensity: lampInt });
    }

    // Decorated mini Christmas tree warm glows
    const decorInt = Phaser.Math.Linear(0.28, 0.58, this.restorationLevel);
    for (let i = 0; i < this.decorLights.length; i += 1) {
      const dl = this.decorLights[i];
      out.push({ x: dl.x, y: dl.y, z: dl.z, radius: dl.radius, color: dl.color, intensity: decorInt });
    }
  }

  isOnFrozenLake(x, y) {
    return (
      Phaser.Geom.Ellipse.Contains(this.lakeRect, x, y) ||
      Phaser.Geom.Ellipse.Contains(this.pondRect, x, y)
    );
  }

  getRegionAt(x, y) {
    for (const arena of this.arenas) {
      if (arena.contains(x, y)) return arena.name;
    }
    if (this.isOnFrozenLake(x, y)) return 'Frozen Lake';
    if (Phaser.Math.Distance.Between(x, y, WORLD_WIDTH / 2, 1088) < 280) {
      return 'Central Plaza';
    }
    if (y > 1360 && x < 1260) return 'Workshop District';
    if (y < 420) return 'North Pole Castle';
    if (x < 980) return 'Frozen Village';
    if (x > 1830) return 'Frozen Forest';
    return 'Christmas Village';
  }

  findNearestInteractable(x, y) {
    let best = null;
    let bestDist = Infinity;

    for (const house of this.houses) {
      const d = Phaser.Math.Distance.Between(x, y, house.doorPos.x, house.doorPos.y);
      if (d < 96 && d < bestDist) {
        bestDist = d;
        best = {
          kind: 'house',
          house, // Fixed: GameScene checks this.currentInteractable.house for final gift delivery!
          x: house.doorPos.x,
          y: house.doorPos.y - 26,
          z: 92,
          prompt: house.getPromptText(),
          interact: (santa) => house.interact(santa, this.particleManager),
        };
      }
    }

    const treeDist = Phaser.Math.Distance.Between(
      x,
      y,
      this.centralTreePos.x,
      this.centralTreePos.y + 42
    );
    if (treeDist < 125 && treeDist < bestDist) {
      bestDist = treeDist;
      best = {
        kind: 'tree',
        x: this.centralTreePos.x,
        y: this.centralTreePos.y + 42,
        z: 220,
        prompt: '[E] Inspect Central Christmas Tree',
        interact: () =>
          this.restorationLevel >= 1
            ? 'The Central Christmas Tree blazes with golden light!'
            : 'The great tree awaits the 3 restored Star Shards from the arenas.',
      };
    }

    for (const arena of this.arenas) {
      const d = Phaser.Math.Distance.Between(x, y, arena.shrinePos.x, arena.shrinePos.y + 20);
      if (d < 96 && d < bestDist) {
        bestDist = d;
        best = {
          kind: 'arena',
          x: arena.shrinePos.x,
          y: arena.shrinePos.y + 18,
          z: 118,
          prompt: arena.getPromptText(),
          interact: () => arena.interact(),
        };
      }
    }

    return best;
  }

  setRestorationLevel(level) {
    this.restorationLevel = Phaser.Math.Clamp(level, 0, 1);

    this.houses.forEach((h) => h.setWarmth(this.restorationLevel));

    if (this.centralTreeGlow) {
      this.centralTreeGlow.setTint(this.restorationLevel > 0.38 ? 0xffd27d : 0x7ca7cc);
    }
    if (this.centralTreeGlowEntry) {
      this.centralTreeGlowEntry.haloAlpha = Phaser.Math.Linear(0.16, 0.56, this.restorationLevel);
    }
    if (this.centralTreeStar) {
      this.centralTreeStar.setTint(this.restorationLevel > 0.45 ? 0xfff3c4 : 0x88b4d8);
    }
    if (this.centralTreeStarHalo) {
      this.centralTreeStarHalo.setTint(this.restorationLevel > 0.45 ? 0xf5c451 : 0x7ca7cc);
    }
    if (this.centralTreeStarEntry) {
      this.centralTreeStarEntry.baseScale = Phaser.Math.Linear(2.0, 2.75, this.restorationLevel);
      this.centralTreeStarEntry.haloAlpha = Phaser.Math.Linear(0.35, 0.88, this.restorationLevel);
      this.centralTreeStarEntry.baseTint = this.restorationLevel > 0.45 ? 0xfff3c4 : 0x88b4d8;
    }

    const lampTint = this.restorationLevel > 0.38 ? 0xffd27d : 0x8cc9ff;
    this.roadLights.forEach((rl) => {
      rl.glow.setTint(lampTint);
    });
  }

  highlightCentralStar(active) {
    this.beaconActive = Boolean(active);
  }
}
