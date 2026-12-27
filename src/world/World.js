import Phaser from 'phaser';
import { House } from './House.js';
import { Arena } from './Arena.js';

export const TILE_SIZE = 64;
export const MAP_COLS = 44;
export const MAP_ROWS = 32;
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE; // 2816
export const WORLD_HEIGHT = MAP_ROWS * TILE_SIZE; // 2048

const TILE_SNOW = 0;
const TILE_SNOW_ALT = 1;
const TILE_ROAD = 2;
const TILE_PLAZA = 3;
const TILE_ICE = 4;

/**
 * Tile-based North Pole Christmas village & boss arena world.
 * Initially dark and frozen; exposes setRestorationLevel() for Phase 8.
 */
export class World {
  constructor(scene, particleManager) {
    this.scene = scene;
    this.particleManager = particleManager;
    this.obstacles = scene.physics.add.staticGroup();
    this.houses = [];
    this.arenas = [];
    this.roadLights = [];
    this.centralTreeStar = null;
    this.centralTreeLights = [];
    this.centralTreePos = { x: WORLD_WIDTH / 2, y: 1020 };
    this.spawnPos = { x: WORLD_WIDTH / 2, y: 1205 };
    this.lakeRect = new Phaser.Geom.Ellipse(1930, 1620, 560, 290);
    this.restorationLevel = 0;
  }

  build() {
    this.scene.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.ensureTileTextures();
    this.buildTileGround();
    this.drawFrozenLakeDetails();
    this.createArenas();
    this.createLandmarksAndHouses();
    this.createCentralChristmasTree();
    this.createPineForest();
    this.createRoadStringLights();
    this.drawBoundaryFence();
  }

  ensureTileTextures() {
    const drawTile = (key, painter) => {
      if (this.scene.textures.exists(key)) return;
      const tex = this.scene.textures.createCanvas(key, TILE_SIZE, TILE_SIZE);
      painter(tex.context, TILE_SIZE);
      tex.refresh();
    };

    // Dark twilight frozen snow
    drawTile('tile_snow', (ctx, s) => {
      ctx.fillStyle = '#0f2540';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = 'rgba(180, 222, 255, 0.05)';
      ctx.beginPath();
      ctx.ellipse(22, 18, 16, 8, -0.2, 0, Math.PI * 2);
      ctx.ellipse(48, 48, 14, 7, 0.15, 0, Math.PI * 2);
      ctx.fill();
    });

    // Subtle alternate snow drift tile
    drawTile('tile_snow_alt', (ctx, s) => {
      ctx.fillStyle = '#122b4a';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = 'rgba(205, 234, 255, 0.065)';
      ctx.beginPath();
      ctx.arc(16, 44, 2, 0, Math.PI * 2);
      ctx.arc(46, 16, 1.8, 0, Math.PI * 2);
      ctx.fill();
    });

    // Snow-dusted cobblestone path
    drawTile('tile_road', (ctx, s) => {
      ctx.fillStyle = '#1e3a5c';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = 'rgba(198, 228, 252, 0.12)';
      for (let r = 0; r < 2; r += 1) {
        for (let c = 0; c < 2; c += 1) {
          ctx.beginPath();
          ctx.roundRect(c * 30 + 4 + (r ? 5 : 0), r * 30 + 5, 24, 20, 6);
          ctx.fill();
        }
      }
      ctx.strokeStyle = 'rgba(8, 20, 36, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(0, 0, s, s);
    });

    // Central plaza stone tile
    drawTile('tile_plaza', (ctx, s) => {
      ctx.fillStyle = '#24456c';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(145, 200, 245, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(3, 3, s - 6, s - 6);
    });

    // Shimmering frozen lake ice tile
    drawTile('tile_ice', (ctx, s) => {
      ctx.fillStyle = '#2a6f9e';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(200, 244, 255, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(8, 52);
      ctx.lineTo(38, 22);
      ctx.lineTo(54, 14);
      ctx.stroke();
    });
  }

  buildTileGround() {
    const rt = this.scene.add.renderTexture(0, 0, WORLD_WIDTH, WORLD_HEIGHT).setOrigin(0, 0).setDepth(0);

    const tileKeys = ['tile_snow', 'tile_snow_alt', 'tile_road', 'tile_plaza', 'tile_ice'];

    for (let row = 0; row < MAP_ROWS; row += 1) {
      for (let col = 0; col < MAP_COLS; col += 1) {
        const px = col * TILE_SIZE;
        const py = row * TILE_SIZE;
        const cx = px + TILE_SIZE / 2;
        const cy = py + TILE_SIZE / 2;

        let type = (row + col) % 3 === 0 ? TILE_SNOW_ALT : TILE_SNOW;

        // Frozen lake ellipse in the southeast
        if (Phaser.Geom.Ellipse.Contains(this.lakeRect, cx, cy)) {
          type = TILE_ICE;
        }

        // Wide North-South main road connecting Castle <-> Plaza <-> South District
        if (col >= 20 && col <= 23 && row >= 6 && row <= 29) {
          type = TILE_ROAD;
        }

        // Wide West-East road connecting Frozen Village <-> Plaza <-> Frozen Forest
        if (row >= 15 && row <= 18 && col >= 5 && col <= 38) {
          type = TILE_ROAD;
        }

        // South cross-path leading cleanly past Workshop & Baker House to Frozen Lake
        if (row >= 25 && row <= 26 && col >= 9 && col <= 29) {
          type = TILE_ROAD;
        }

        // Grand central plaza around the Central Christmas Tree
        const distCenter = Phaser.Math.Distance.Between(cx, cy, WORLD_WIDTH / 2, 1088);
        if (distCenter < 260) {
          type = TILE_PLAZA;
        }

        rt.drawFrame(tileKeys[type], undefined, px, py);
      }
    }
  }

  drawFrozenLakeDetails() {
    const g = this.scene.add.graphics().setDepth(2);
    const { x, y, width, height } = this.lakeRect;

    // Soft icy rim bank
    g.lineStyle(16, 0x99cef5, 0.28);
    g.strokeEllipse(x, y, width, height);
    g.lineStyle(4, 0xd8f3ff, 0.52);
    g.strokeEllipse(x, y, width - 8, height - 8);

    // Decorative frost cracks across the ice
    g.lineStyle(2, 0xd6f6ff, 0.42);
    g.lineBetween(x - 160, y - 30, x - 40, y + 18);
    g.lineBetween(x - 40, y + 18, x + 78, y - 24);
    g.lineBetween(x + 20, y + 60, x + 155, y + 10);

    this.scene.add
      .text(x, y + 8, 'FROZEN LAKE', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#d4f3ff',
        letterSpacing: 3,
      })
      .setOrigin(0.5)
      .setAlpha(0.75)
      .setDepth(3);
  }

  createArenas() {
    // 1. Frozen Village Arena (West)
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
        this.particleManager
      )
    );

    // 2. Frozen Forest Arena (East)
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
        this.particleManager
      )
    );

    // 3. North Pole Castle Arena (North)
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
        this.particleManager
      )
    );
  }

  createLandmarksAndHouses() {
    // North Pole Castle keep positioned behind the northern arena
    this.houses.push(
      new House(this.scene, this.obstacles, {
        id: 'castle_keep',
        name: 'North Pole Castle',
        type: 'castle',
        x: WORLD_WIDTH / 2,
        y: 196,
        width: 390,
        height: 210,
        dialogue: 'The castle gates tremble with a freezing wind from the Frozen Sky Dragon.',
      })
    );

    // Santa's grand Workshop (Southwest district, facing the south road)
    this.houses.push(
      new House(this.scene, this.obstacles, {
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
      })
    );

    // Cozy Christmas Houses framing the village paths (all interactive!)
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
    ];

    houseConfigs.forEach((cfg) => {
      this.houses.push(new House(this.scene, this.obstacles, cfg));
    });
  }

  createCentralChristmasTree() {
    const { x, y } = this.centralTreePos;
    const g = this.scene.add.graphics().setDepth(14);

    // Directional angled 2.5D cast shadow + base contact shadow
    g.fillStyle(0x020916, 0.34);
    g.fillEllipse(x + 42, y + 74, 190, 56);
    g.fillStyle(0x020916, 0.52);
    g.fillEllipse(x, y + 66, 174, 52);
    g.fillStyle(0x1b3a5c, 1);
    g.fillRect(x - 16, y + 32, 32, 38);

    // Grand multi-tier evergreen tree
    const tiers = [
      [y - 12, 86, 56],
      [y - 52, 72, 26],
      [y - 94, 56, -8],
      [y - 134, 38, -42],
    ];
    tiers.forEach(([topY, halfW, botYOffset]) => {
      const botY = y + botYOffset;
      g.fillStyle(0x0d3834, 1);
      g.beginPath();
      g.moveTo(x, topY);
      g.lineTo(x - halfW, botY);
      g.lineTo(x + halfW, botY);
      g.closePath();
      g.fillPath();

      // Frost snow dusting on outer branches
      g.lineStyle(4, 0xd8f0ff, 0.72);
      g.lineBetween(x, topY + 3, x - halfW * 0.78, botY - 8);
      g.lineBetween(x, topY + 3, x + halfW * 0.65, botY - 12);
    });

    // Unlit ornaments / garland bulbs (dimmed initially, glow brightly once restored)
    const colors = [0xff6b72, 0xf5c451, 0x70e4ff, 0x9effc8];
    const bulbCoords = [
      [-46, 36], [-18, 42], [18, 38], [46, 32],
      [-34, 2], [-8, 8], [22, 4], [38, -4],
      [-22, -32], [6, -26], [24, -36],
      [-10, -68], [12, -72],
    ];
    bulbCoords.forEach(([dx, dy], i) => {
      const bulb = this.scene.add
        .circle(x + dx, y + dy, 5, colors[i % colors.length], 0.36)
        .setDepth(16);
      this.centralTreeLights.push(bulb);
    });

    // Dimmed Christmas Star topper waiting to be restored
    this.centralTreeStar = this.scene.add
      .image(x, y - 144, 'sparkle_gold')
      .setTint(0x7ca7cc)
      .setScale(1.7)
      .setAlpha(0.65)
      .setDepth(17);

    this.scene.tweens.add({
      targets: this.centralTreeStar,
      angle: 360,
      duration: 14000,
      repeat: -1,
    });

    // Solid trunk collider so Santa can walk smoothly around the entire plaza tree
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
      // Scenic Frozen Forest grove east of plaza (clear of east road & arena)
      [2060, 620], [2240, 560], [2480, 610], [2620, 740],
      [2140, 1460], [2340, 1520], [2540, 1480],
      // Western scattered pines (clear of west road & arena)
      [240, 620], [580, 640], [720, 460],
      [260, 1480], [740, 1790],
      // Southern park pines
      [1520, 1850], [1820, 1890], [2160, 1860],
    ];

    trees.forEach(([tx, ty], idx) => {
      const scale = idx % 3 === 0 ? 1.08 : idx % 2 === 0 ? 0.94 : 0.86;
      this.addPineTree(tx, ty, scale);
    });
  }

  addPineTree(x, y, scale = 1) {
    const g = this.scene.add.graphics().setDepth(13);
    g.setPosition(x, y);
    g.setScale(scale);

    // Directional angled cast shadow + contact shadow
    g.fillStyle(0x020916, 0.3);
    g.fillEllipse(18, 32, 68, 22);
    g.fillStyle(0x020916, 0.44);
    g.fillEllipse(0, 26, 62, 22);

    g.fillStyle(0x36231a, 1);
    g.fillRect(-8, 6, 16, 22);

    [
      [0, -48, 32, 6],
      [0, -68, 26, -18],
      [0, -86, 18, -40],
    ].forEach(([tx, topY, halfW, botY]) => {
      g.fillStyle(0x0e3338, 1);
      g.beginPath();
      g.moveTo(tx, topY);
      g.lineTo(-halfW, botY);
      g.lineTo(halfW, botY);
      g.closePath();
      g.fillPath();

      g.lineStyle(3, 0xcce8ff, 0.7);
      g.lineBetween(tx, topY + 2, -halfW * 0.72, botY - 8);
      g.lineBetween(tx, topY + 2, halfW * 0.52, botY - 12);
    });

    const trunk = this.scene.add.rectangle(x, y + 14 * scale, 26 * scale, 20 * scale, 0xffffff, 0);
    this.scene.physics.add.existing(trunk, true);
    this.obstacles.add(trunk);
  }

  createRoadStringLights() {
    // Festive lamppost globes along main village approaches
    const postPositions = [
      [1260, 880], [1556, 880], [1260, 1280], [1556, 1280],
      [980, 960], [980, 1216], [1836, 960], [1836, 1216],
      [1260, 1610], [1556, 1610],
    ];

    postPositions.forEach(([px, py]) => {
      const post = this.scene.add.graphics().setDepth(12);
      post.fillStyle(0x162436, 1);
      post.fillRect(px - 3, py - 38, 6, 40);
      const glow = this.scene.add.circle(px, py - 40, 26, 0x8cc9ff, 0.14).setDepth(11);
      const bulb = this.scene.add.circle(px, py - 40, 5.5, 0xcde9ff, 0.85).setDepth(14);
      this.roadLights.push({ glow, bulb });

      this.scene.tweens.add({
        targets: glow,
        alpha: { from: 0.08, to: 0.22 },
        scale: { from: 0.9, to: 1.15 },
        duration: Phaser.Math.Between(1400, 2200),
        yoyo: true,
        repeat: -1,
      });
    });
  }

  drawBoundaryFence() {
    const g = this.scene.add.graphics().setDepth(6);
    g.lineStyle(10, 0x5ca6e6, 0.28);
    g.strokeRect(12, 12, WORLD_WIDTH - 24, WORLD_HEIGHT - 24);
  }

  isOnFrozenLake(x, y) {
    return Phaser.Geom.Ellipse.Contains(this.lakeRect, x, y);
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

    // Houses & Workshop & Castle
    for (const house of this.houses) {
      const d = Phaser.Math.Distance.Between(x, y, house.doorPos.x, house.doorPos.y);
      if (d < 92 && d < bestDist) {
        bestDist = d;
        best = {
          kind: 'house',
          x: house.doorPos.x,
          y: house.doorPos.y - 46,
          prompt: house.getPromptText(),
          interact: (santa) => house.interact(santa, this.particleManager),
        };
      }
    }

    // Central Christmas Tree
    const treeDist = Phaser.Math.Distance.Between(x, y, this.centralTreePos.x, this.centralTreePos.y + 42);
    if (treeDist < 125 && treeDist < bestDist) {
      bestDist = treeDist;
      best = {
        kind: 'tree',
        x: this.centralTreePos.x,
        y: this.centralTreePos.y - 110,
        prompt: '[E] Inspect Central Christmas Tree',
        interact: () =>
          this.restorationLevel >= 1
            ? 'The Central Christmas Tree blazes with golden light!'
            : 'The great tree awaits the 3 restored Star Shards from the arenas.',
      };
    }

    // Three Corrupted Star Shrines inside the Arenas
    for (const arena of this.arenas) {
      const d = Phaser.Math.Distance.Between(x, y, arena.shrinePos.x, arena.shrinePos.y + 20);
      if (d < 96 && d < bestDist) {
        bestDist = d;
        best = {
          kind: 'arena',
          x: arena.shrinePos.x,
          y: arena.shrinePos.y - 52,
          prompt: arena.getPromptText(),
          interact: () => arena.interact(),
        };
      }
    }

    return best;
  }

  /**
   * Smoothly transitions the village from dark & frozen (0) to warm & festive (1).
   * Ready for Phase 8 (Christmas Star restoration system).
   */
  setRestorationLevel(level) {
    this.restorationLevel = Phaser.Math.Clamp(level, 0, 1);

    this.houses.forEach((h) => h.setWarmth(this.restorationLevel));

    this.centralTreeLights.forEach((bulb) => {
      bulb.setAlpha(Phaser.Math.Linear(0.36, 1, this.restorationLevel));
    });

    if (this.centralTreeStar) {
      this.centralTreeStar.setTint(this.restorationLevel > 0.5 ? 0xfff3c4 : 0x7ca7cc);
      this.centralTreeStar.setAlpha(Phaser.Math.Linear(0.65, 1, this.restorationLevel));
    }

    this.roadLights.forEach(({ glow, bulb }) => {
      const warm = this.restorationLevel > 0.4;
      glow.setFillStyle(warm ? 0xffd27d : 0x8cc9ff, Phaser.Math.Linear(0.14, 0.3, this.restorationLevel));
      bulb.setFillStyle(warm ? 0xfff3c4 : 0xcde9ff, 1);
    });
  }

  highlightCentralStar(active) {
    if (active && !this.centralBeacon) {
      this.centralBeacon = this.scene.add
        .circle(this.centralTreePos.x, this.centralTreePos.y - 120, 46, 0xf5c451, 0.24)
        .setDepth(16);
      this.centralBeacon.setStrokeStyle(3, 0xfff3c4, 0.9);
      this.scene.tweens.add({
        targets: this.centralBeacon,
        scale: { from: 0.9, to: 1.5 },
        alpha: { from: 0.55, to: 0.12 },
        duration: 950,
        yoyo: true,
        repeat: -1,
      });
    } else if (!active && this.centralBeacon) {
      this.centralBeacon.destroy();
      this.centralBeacon = null;
    }
  }
}
