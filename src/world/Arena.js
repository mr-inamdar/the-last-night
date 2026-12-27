import Phaser from 'phaser';

/**
 * Defines one of the three major boss arenas:
 * - Frozen Village (West)
 * - Frozen Forest (East)
 * - North Pole Castle (North)
 * Each arena hosts a Corrupted Christmas Star shrine ready for Phases 7 & 8.
 */
export class Arena {
  constructor(scene, config, particleManager) {
    this.scene = scene;
    this.id = config.id;
    this.name = config.name;
    this.bossName = config.bossName;
    this.x = config.x;
    this.y = config.y;
    this.radius = config.radius ?? 260;
    this.accent = config.accent ?? 0x36ffaa;
    this.corrupted = true;
    this.particleManager = particleManager;

    this.shrineCrystal = null;
    this.shrineHalo = null;
    this.motes = null;

    this.render();
  }

  render() {
    const g = this.scene.add.graphics().setDepth(3);

    // Subtle frosted battle ring floor
    g.fillStyle(0x0b223d, 0.52);
    g.fillCircle(this.x, this.y, this.radius);

    // Outer icy runic border
    g.lineStyle(5, this.accent, 0.42);
    g.strokeCircle(this.x, this.y, this.radius);
    g.lineStyle(2, 0xbfe8ff, 0.34);
    g.strokeCircle(this.x, this.y, this.radius - 18);

    // Cardinal directional notches etched in frost
    for (let i = 0; i < 8; i += 1) {
      const angle = (Math.PI / 4) * i;
      const x1 = this.x + Math.cos(angle) * (this.radius - 26);
      const y1 = this.y + Math.sin(angle) * (this.radius - 26);
      const x2 = this.x + Math.cos(angle) * (this.radius + 6);
      const y2 = this.y + Math.sin(angle) * (this.radius + 6);
      g.lineStyle(3, this.accent, 0.45);
      g.lineBetween(x1, y1, x2, y2);
    }

    // Center summoning emblem circle
    g.lineStyle(2, this.accent, 0.38);
    g.strokeCircle(this.x, this.y, 72);

    // Corner decorative frost braziers positioned outside the walkable inner edge
    for (let i = 0; i < 4; i += 1) {
      const angle = Math.PI / 4 + (Math.PI / 2) * i;
      const bx = this.x + Math.cos(angle) * (this.radius + 22);
      const by = this.y + Math.sin(angle) * (this.radius + 22);
      g.fillStyle(0x132b45, 1);
      g.fillCircle(bx, by, 14);
      g.lineStyle(2, this.accent, 0.72);
      g.strokeCircle(bx, by, 14);
      const flame = this.scene.add.circle(bx, by - 4, 7, this.accent, 0.78).setDepth(14);
      this.scene.tweens.add({
        targets: flame,
        alpha: { from: 0.42, to: 0.95 },
        scale: { from: 0.85, to: 1.25 },
        duration: 900 + i * 160,
        yoyo: true,
        repeat: -1,
      });
    }

    // Arena title plaque etched along the southern entry
    this.scene.add
      .text(this.x, this.y + this.radius - 32, this.name.toUpperCase(), {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#b8e8ff',
        backgroundColor: 'rgba(5, 16, 32, 0.78)',
        padding: { x: 10, y: 4 },
        letterSpacing: 2,
      })
      .setOrigin(0.5)
      .setDepth(6);

    // Corrupted Christmas Star pedestal slightly above arena center
    this.shrinePos = { x: this.x, y: this.y - 44 };
    const pedestal = this.scene.add.graphics().setDepth(9);
    pedestal.fillStyle(0x112842, 1);
    pedestal.fillEllipse(this.shrinePos.x, this.shrinePos.y + 34, 62, 24);
    pedestal.fillStyle(0x284363, 1);
    pedestal.fillRect(this.shrinePos.x - 10, this.shrinePos.y + 2, 20, 32);

    this.shrineHalo = this.scene.add
      .circle(this.shrinePos.x, this.shrinePos.y - 6, 46, this.accent, 0.2)
      .setDepth(10);

    this.shrineCrystal = this.scene.add
      .image(this.shrinePos.x, this.shrinePos.y - 6, 'sparkle_gold')
      .setTint(this.accent)
      .setScale(1.45)
      .setDepth(15);

    this.scene.tweens.add({
      targets: this.shrineCrystal,
      y: this.shrinePos.y - 16,
      angle: 360,
      duration: 5200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.scene.tweens.add({
      targets: this.shrineHalo,
      scale: { from: 0.86, to: 1.24 },
      alpha: { from: 0.12, to: 0.3 },
      duration: 1400,
      yoyo: true,
      repeat: -1,
    });

    if (this.particleManager) {
      this.motes = this.particleManager.spawnCorruptionMotes(
        this.shrinePos.x,
        this.shrinePos.y - 4,
        this.accent
      );
    }
  }

  contains(px, py) {
    return Phaser.Math.Distance.Between(px, py, this.x, this.y) <= this.radius;
  }

  getPromptText() {
    return this.corrupted
      ? `[E] Inspect Corrupted Star (${this.bossName})`
      : `[E] Restored Star Shard`;
  }

  interact() {
    if (this.corrupted) {
      return `Corrupted Star Shard! Defeat ${this.bossName} here to purify it (Phase 7).`;
    }
    return `The star shard in ${this.name} shines brightly once more!`;
  }

  purify() {
    this.corrupted = false;
    this.shrineCrystal.setTint(0xfff3c4);
    this.shrineHalo.setFillStyle(0xf5c451, 0.32);
    if (this.motes) {
      this.motes.stop();
    }
  }
}
