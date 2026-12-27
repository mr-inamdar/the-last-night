import Phaser from 'phaser';

/**
 * Reusable interactive top-down Christmas building class.
 * Supports cozy cottages, Santa's Workshop, and the grand North Pole Castle.
 * Starts dark/frosted and can warm up when interacted with or restored in Phase 8.
 */
export class House {
  constructor(scene, staticGroup, config) {
    this.scene = scene;
    this.id = config.id;
    this.name = config.name;
    this.type = config.type ?? 'cottage'; // 'cottage' | 'workshop' | 'castle'
    this.x = config.x;
    this.y = config.y;
    this.width = config.width ?? (this.type === 'workshop' ? 236 : this.type === 'castle' ? 360 : 164);
    this.height = config.height ?? (this.type === 'workshop' ? 148 : this.type === 'castle' ? 210 : 114);
    this.roofColor = config.roofColor ?? (this.type === 'castle' ? 0x1d3f66 : 0x7d2030);
    this.dialogue =
      config.dialogue ??
      'Quiet footsteps echo inside... "Bring back the Christmas Star, Santa!"';
    this.heals = Boolean(config.heals);
    this.isWarm = false;
    this.interactRadius = config.interactRadius ?? Math.max(this.width * 0.56, 108);

    this.windowRects = [];
    this.windowGlows = [];
    this.lights = [];

    this.render();
    this.createCollider(staticGroup);
  }

  render() {
    const g = this.scene.add.graphics().setDepth(this.type === 'castle' ? 13 : 12);
    const left = this.x - this.width / 2;
    const top = this.y - this.height / 2;

    if (this.type === 'castle') {
      this.drawCastle(g, left, top);
      return;
    }

    // Directional angled 2.5D cast shadow (light from upper-left)
    g.fillStyle(0x020b18, 0.34);
    g.beginPath();
    g.moveTo(left + this.width * 0.15, top + this.height - 6);
    g.lineTo(left + this.width + 8, top + this.height - 16);
    g.lineTo(left + this.width + 38, top + this.height + 24);
    g.lineTo(left + 26, top + this.height + 24);
    g.closePath();
    g.fillPath();

    // Soft ground contact shadow
    g.fillStyle(0x020b18, 0.5);
    g.fillRoundedRect(left - 10, top + this.height - 26, this.width + 20, 42, 14);

    // Timber / stone walls
    const wallColor = this.type === 'workshop' ? 0x3b2620 : 0x2f2528;
    g.fillStyle(wallColor, 1);
    g.fillRoundedRect(left, top + 28, this.width, this.height - 28, 6);
    g.lineStyle(2, 0x130d0f, 0.92);
    g.strokeRoundedRect(left, top + 28, this.width, this.height - 28, 6);

    // Chimney with dusting of snow
    const chimX = left + this.width - 42;
    const chimY = top - 28;
    g.fillStyle(0x282d38, 1);
    g.fillRect(chimX, chimY, 22, 46);
    g.fillStyle(0xdcf0ff, 0.85);
    g.fillRoundedRect(chimX - 4, chimY - 4, 30, 9, 4);

    // Snow-laden pitched roof
    g.fillStyle(this.roofColor, 1);
    g.beginPath();
    g.moveTo(left - 18, top + 40);
    g.lineTo(this.x, top - 34);
    g.lineTo(left + this.width + 18, top + 40);
    g.closePath();
    g.fillPath();

    // Thick frosted snow drift along eaves
    g.lineStyle(9, 0xd8ecff, 0.88);
    g.beginPath();
    g.moveTo(left - 16, top + 38);
    g.lineTo(this.x, top - 31);
    g.lineTo(left + this.width + 16, top + 38);
    g.strokePath();

    // Subtle hanging Christmas string lights (dim frosted initially)
    const bulbCount = this.type === 'workshop' ? 9 : 6;
    const bulbColors = [0xff6b72, 0xf5c451, 0x5be3ff, 0x7dffb0];
    for (let i = 0; i < bulbCount; i += 1) {
      const t = i / (bulbCount - 1);
      const bx = Phaser.Math.Linear(left - 4, left + this.width + 4, t);
      const by = top + 45 + Math.sin(t * Math.PI) * 7;
      const bulb = this.scene.add
        .circle(bx, by, 3.8, bulbColors[i % bulbColors.length], 0.32)
        .setDepth(14);
      this.lights.push(bulb);
    }

    // Windows (start cool/dimmed, brighten to golden warmth when visited/restored)
    const winPositions =
      this.type === 'workshop'
        ? [left + 32, left + 76, left + this.width - 104, left + this.width - 60]
        : [left + 26, left + this.width - 54];

    winPositions.forEach((wx) => {
      const wy = top + 66;
      const glow = this.scene.add
        .circle(wx + 13, wy + 13, 28, 0x6ba7d8, 0.08)
        .setDepth(11);
      const rect = this.scene.add
        .rectangle(wx + 13, wy + 13, 26, 26, 0x4b7499, 0.72)
        .setStrokeStyle(2, 0x1d1312, 0.9)
        .setDepth(13);
      this.windowGlows.push(glow);
      this.windowRects.push(rect);
    });

    // Door & holiday wreath
    const doorW = this.type === 'workshop' ? 46 : 34;
    const doorH = 48;
    const doorY = top + this.height - doorH;
    g.fillStyle(this.type === 'workshop' ? 0x6e3124 : 0x4e2d24, 1);
    g.fillRoundedRect(this.x - doorW / 2, doorY, doorW, doorH, 6);
    g.fillStyle(0xf5c451, 0.85);
    g.fillCircle(this.x + doorW / 2 - 9, doorY + 24, 3);
    // Tiny wreath
    g.lineStyle(4, 0x1e5c45, 1);
    g.strokeCircle(this.x, doorY + 14, 7);

    // Subtle wooden name plaque
    this.scene.add
      .text(this.x, top + 20, this.name, {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: this.type === 'workshop' ? '12px' : '10px',
        fontStyle: 'bold',
        color: '#dbeeff',
        backgroundColor: 'rgba(6, 18, 34, 0.82)',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(15);

    this.doorPos = { x: this.x, y: top + this.height + 24 };
  }

  drawCastle(g, left, top) {
    // Directional angled 2.5D cast shadow
    g.fillStyle(0x020814, 0.38);
    g.beginPath();
    g.moveTo(left + 28, top + this.height - 8);
    g.lineTo(left + this.width + 12, top + this.height - 20);
    g.lineTo(left + this.width + 52, top + this.height + 34);
    g.lineTo(left + 44, top + this.height + 34);
    g.closePath();
    g.fillPath();

    // Imposing icy contact shadow
    g.fillStyle(0x020814, 0.56);
    g.fillRoundedRect(left - 18, top + this.height - 32, this.width + 36, 56, 18);

    // Outer frost battlements
    g.fillGradientStyle(0x1f456e, 0x1f456e, 0x0d2138, 0x0a1a2e, 1);
    g.fillRoundedRect(left, top + 34, this.width, this.height - 34, 8);
    g.lineStyle(2.5, 0x72b6f0, 0.55);
    g.strokeRoundedRect(left, top + 34, this.width, this.height - 34, 8);

    // Side glacial spires & central keep tower
    const drawTower = (tx, tw, th, roofH) => {
      g.fillStyle(0x163456, 1);
      g.fillRect(tx - tw / 2, top + 60 - th, tw, th + this.height - 60);
      g.lineStyle(2, 0x79bef7, 0.5);
      g.strokeRect(tx - tw / 2, top + 60 - th, tw, th + this.height - 60);

      // Sharp crystalline spire
      g.fillStyle(0x285a8a, 1);
      g.beginPath();
      g.moveTo(tx - tw / 2 - 10, top + 62 - th);
      g.lineTo(tx, top + 62 - th - roofH);
      g.lineTo(tx + tw / 2 + 10, top + 62 - th);
      g.closePath();
      g.fillPath();

      g.lineStyle(3, 0xbce6ff, 0.65);
      g.lineBetween(tx - tw / 2 - 8, top + 60 - th, tx, top + 62 - th - roofH);
    };

    drawTower(left + 44, 68, 72, 68);
    drawTower(left + this.width - 44, 68, 72, 68);
    drawTower(this.x, 108, 96, 86);

    // Glowing ice arched gate
    const gateY = top + this.height - 76;
    g.fillStyle(0x051020, 1);
    g.fillRoundedRect(this.x - 42, gateY, 84, 76, 36);
    g.lineStyle(3, 0x4dff9e, 0.65);
    g.strokeRoundedRect(this.x - 42, gateY, 84, 76, 36);

    // Tall frozen castle windows
    [this.x - 108, this.x - 24, this.x + 24, this.x + 108].forEach((wx) => {
      const glow = this.scene.add.circle(wx, top + 106, 22, 0x4dd2ff, 0.12).setDepth(12);
      const rect = this.scene.add
        .rectangle(wx, top + 106, 14, 28, 0x5cc8ff, 0.72)
        .setDepth(14);
      this.windowGlows.push(glow);
      this.windowRects.push(rect);
    });

    this.scene.add
      .text(this.x, top + 28, 'NORTH POLE CASTLE', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ccebff',
        backgroundColor: 'rgba(5, 16, 34, 0.88)',
        padding: { x: 10, y: 4 },
        letterSpacing: 2,
      })
      .setOrigin(0.5)
      .setDepth(15);

    this.doorPos = { x: this.x, y: top + this.height + 28 };
  }

  createCollider(staticGroup) {
    // Bottom-aligned footprint lets Santa walk naturally near rooflines without getting stuck.
    const bodyW = this.width - 14;
    const bodyH = Math.max(54, this.height - 46);
    const bodyY = this.y + (this.height - bodyH) / 2 - 4;
    const rect = this.scene.add.rectangle(this.x, bodyY, bodyW, bodyH, 0xffffff, 0);
    this.scene.physics.add.existing(rect, true);
    staticGroup.add(rect);
    this.collider = rect;
  }

  setWarmth(warmLevel) {
    const clamped = Phaser.Math.Clamp(warmLevel, 0, 1);
    const coldWin = Phaser.Display.Color.ValueToColor(0x4b7499);
    const warmWin = Phaser.Display.Color.ValueToColor(0xffd782);
    const rgb = Phaser.Display.Color.Interpolate.ColorWithColor(
      coldWin,
      warmWin,
      100,
      clamped * 100
    );
    const color = Phaser.Display.Color.GetColor(rgb.r, rgb.g, rgb.b);

    this.windowRects.forEach((rect) => {
      rect.setFillStyle(color, Phaser.Math.Linear(0.7, 0.98, clamped));
    });
    this.windowGlows.forEach((glow) => {
      glow.setFillStyle(clamped > 0.25 ? 0xffc766 : 0x6ba7d8);
      glow.setAlpha(Phaser.Math.Linear(0.08, 0.3, clamped));
    });
    this.lights.forEach((bulb) => {
      bulb.setAlpha(Phaser.Math.Linear(0.32, 0.98, clamped));
    });
    this.isWarm = clamped > 0.5;
  }

  getPromptText() {
    if (this.type === 'workshop') return `[E] Enter ${this.name} (+1♥)`;
    if (this.type === 'castle') return `[E] Inspect Castle Gate`;
    return `[E] Knock on ${this.name}`;
  }

  interact(santa, particleManager) {
    this.setWarmth(1);
    if (particleManager) {
      particleManager.spawnLightBurst(this.doorPos.x, this.doorPos.y - 44, 0xffe49e, 10);
    }
    if (this.heals && santa) {
      const healed = santa.heal(1);
      return healed
        ? `${this.name}: Warm cocoa restores +1 heart!`
        : `${this.name}: ${this.dialogue}`;
    }
    return `${this.name}: ${this.dialogue}`;
  }
}
