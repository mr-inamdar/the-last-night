/**
 * Procedural vector artwork for Phase 2's opening cinematic.
 * Renders the abandoned North Pole laboratory, glowing chemical vats,
 * the three ordinary creatures, and their evolved frozen monster forms.
 * All shapes are original Phaser Graphics primitives so zero external assets are needed.
 */

export function drawAbandonedLabExterior(graphics, w, h) {
  // Deep stormy arctic sky
  graphics.fillGradientStyle(0x020712, 0x020712, 0x091d36, 0x07192f, 1);
  graphics.fillRect(0, 0, w, h);

  // Subtle green chemical haze rising behind the lab ruins
  for (let i = 0; i < 6; i += 1) {
    graphics.fillStyle(0x28ff78, 0.022 + i * 0.004);
    graphics.fillEllipse(w / 2, 420, 780 - i * 95, 290 - i * 32);
  }

  // Jagged polar mountains framing the complex
  graphics.fillStyle(0x061326, 1);
  graphics.beginPath();
  graphics.moveTo(0, h);
  graphics.lineTo(0, 410);
  graphics.lineTo(140, 260);
  graphics.lineTo(290, 395);
  graphics.lineTo(420, 285);
  graphics.lineTo(540, 420);
  graphics.lineTo(740, 420);
  graphics.lineTo(860, 275);
  graphics.lineTo(1010, 390);
  graphics.lineTo(1165, 235);
  graphics.lineTo(w, 370);
  graphics.lineTo(w, h);
  graphics.closePath();
  graphics.fillPath();

  // Snow ridge accents
  graphics.lineStyle(2, 0x6ba7d8, 0.25);
  graphics.lineBetween(140, 260, 82, 338);
  graphics.lineBetween(420, 285, 368, 344);
  graphics.lineBetween(860, 275, 812, 334);
  graphics.lineBetween(1165, 235, 1110, 305);

  // Snowy ground plain
  graphics.fillGradientStyle(0x0d223c, 0x0d223c, 0x050e1c, 0x050e1c, 1);
  graphics.fillRect(0, 495, w, h - 495);

  // Main abandoned laboratory structure
  const lx = w / 2 - 270;
  const ly = 295;
  const lw = 540;
  const lh = 225;

  // Smokestacks and antenna tower
  graphics.fillStyle(0x0a1626, 1);
  graphics.fillRect(lx + 42, ly - 108, 36, 118);
  graphics.fillRect(lx + 96, ly - 76, 26, 86);
  graphics.fillRect(lx + lw - 78, ly - 125, 10, 130);
  graphics.fillRect(lx + lw - 98, ly - 92, 50, 6);

  // Side reinforced wings
  graphics.fillStyle(0x0d1f33, 1);
  graphics.fillRect(lx - 78, ly + 72, 92, lh - 72);
  graphics.fillRect(lx + lw - 14, ly + 82, 96, lh - 82);

  // Concrete main hall
  graphics.fillStyle(0x11263c, 1);
  graphics.fillRect(lx, ly, lw, lh);

  // Crooked metal roof with snow drifts
  graphics.fillStyle(0x081524, 1);
  graphics.beginPath();
  graphics.moveTo(lx - 22, ly + 8);
  graphics.lineTo(lx + 70, ly - 32);
  graphics.lineTo(lx + lw - 80, ly - 24);
  graphics.lineTo(lx + lw + 22, ly + 10);
  graphics.closePath();
  graphics.fillPath();

  // Heavy snow cap on roof
  graphics.lineStyle(5, 0xc3e1f7, 0.55);
  graphics.beginPath();
  graphics.moveTo(lx - 18, ly + 5);
  graphics.lineTo(lx + 72, ly - 30);
  graphics.lineTo(lx + lw - 82, ly - 22);
  graphics.lineTo(lx + lw + 18, ly + 7);
  graphics.strokePath();

  // Exterior panel seams
  graphics.lineStyle(1.5, 0x050e1a, 0.8);
  for (let i = 1; i < 6; i += 1) {
    graphics.lineBetween(lx + (lw / 6) * i, ly + 12, lx + (lw / 6) * i, ly + lh);
  }

  // Tall laboratory dome skylight glowing sickly green
  graphics.fillStyle(0x28ff78, 0.34);
  graphics.fillEllipse(w / 2, ly - 10, 180, 62);
  graphics.lineStyle(3, 0x162d44, 1);
  graphics.strokeEllipse(w / 2, ly - 10, 180, 62);

  // Shattered upper observation windows glowing green
  const windows = [
    [lx + 64, ly + 46, 86, 44],
    [lx + 190, ly + 40, 160, 56],
    [lx + 392, ly + 46, 86, 44],
  ];
  windows.forEach(([wx, wy, ww, wh]) => {
    graphics.fillStyle(0x2aff7c, 0.72);
    graphics.fillRect(wx, wy, ww, wh);
    // Cracked dark panes
    graphics.lineStyle(2.5, 0x091625, 0.92);
    graphics.strokeRect(wx, wy, ww, wh);
    graphics.lineBetween(wx + ww / 2, wy, wx + ww / 2, wy + wh);
    graphics.lineBetween(wx, wy + wh / 2, wx + ww, wy + wh / 2);
    graphics.lineBetween(wx + 12, wy + 4, wx + ww * 0.44, wy + wh - 6);
  });

  // Heavy blast entrance door
  const dx = w / 2 - 48;
  const dy = ly + 132;
  graphics.fillStyle(0x071321, 1);
  graphics.fillRect(dx, dy, 96, 93);
  graphics.lineStyle(3, 0x264866, 0.85);
  graphics.strokeRect(dx, dy, 96, 93);
  // Subtle green leak under the blast door
  graphics.fillStyle(0x36ff88, 0.55);
  graphics.fillRect(dx - 8, dy + 89, 112, 5);

  // Rusted fence posts in foreground
  graphics.lineStyle(3, 0x081320, 0.9);
  for (let x = 90; x < w; x += 150) {
    graphics.lineBetween(x, 515, x + 6, 585);
  }
  graphics.lineStyle(1.5, 0x16293d, 0.65);
  graphics.lineBetween(0, 536, w, 536);
  graphics.lineBetween(0, 558, w, 558);
}

export function drawLabInterior(graphics, w, h) {
  graphics.fillGradientStyle(0x050e1c, 0x050e1c, 0x09202e, 0x06131f, 1);
  graphics.fillRect(0, 0, w, h);

  // Overhead steel ribs and pipes
  graphics.fillStyle(0x0b1d2e, 1);
  graphics.fillRect(0, 82, w, 26);
  graphics.fillRect(0, 520, w, h - 520);

  graphics.lineStyle(4, 0x153147, 0.9);
  for (let x = 140; x < w; x += 250) {
    graphics.lineBetween(x, 82, x, 520);
  }
  // Curved overhead chemical feed pipes
  graphics.lineStyle(8, 0x143342, 1);
  graphics.lineBetween(0, 148, w, 148);
  graphics.lineStyle(3, 0x35ff88, 0.45);
  graphics.lineBetween(0, 148, w, 148);

  // Floor metallic grating
  graphics.lineStyle(1.5, 0x1c3d52, 0.5);
  for (let y = 536; y < h; y += 22) {
    graphics.lineBetween(0, y, w, y);
  }

  // Three massive glass containment vats
  const vatPositions = [310, 640, 970];
  vatPositions.forEach((vx, idx) => {
    const vw = 178;
    const vh = 320;
    const vy = 190;

    // Ambient green backlight halo
    for (let r = 175; r >= 55; r -= 30) {
      graphics.fillStyle(0x28ff78, 0.035);
      graphics.fillEllipse(vx, vy + vh / 2, r * 1.4, r * 2.1);
    }

    // Steel base & cap
    graphics.fillStyle(0x0e2233, 1);
    graphics.fillRoundedRect(vx - vw / 2 - 14, vy - 26, vw + 28, 36, 8);
    graphics.fillRoundedRect(vx - vw / 2 - 14, vy + vh - 8, vw + 28, 42, 8);

    // Liquid inside vat
    graphics.fillGradientStyle(0x1bff6e, 0x1bff6e, 0x057a3c, 0x035c32, 0.78);
    graphics.fillRoundedRect(vx - vw / 2 + 6, vy + 28, vw - 12, vh - 36, 12);

    // Surface glow ripple
    graphics.fillStyle(0x9effc0, 0.55);
    graphics.fillEllipse(vx, vy + 28, vw - 18, 18);

    // Submerged silhouette hints (creature silhouettes!)
    graphics.fillStyle(0x033820, 0.55);
    if (idx === 0) {
      graphics.fillEllipse(vx, vy + 205, 86, 108);
      graphics.fillCircle(vx, vy + 135, 34);
    } else if (idx === 1) {
      graphics.fillEllipse(vx, vy + 200, 102, 74);
      graphics.fillTriangle(vx - 38, vy + 170, vx - 6, vy + 110, vx + 30, vy + 170);
    } else {
      graphics.fillEllipse(vx, vy + 188, 66, 88);
      graphics.fillTriangle(vx - 62, vy + 165, vx, vy + 135, vx + 62, vy + 165);
    }

    // Glass reflection highlights
    graphics.fillStyle(0xd8ffe6, 0.14);
    graphics.fillRect(vx - vw / 2 + 20, vy + 10, 16, vh - 24);
    graphics.fillStyle(0xffffff, 0.08);
    graphics.fillRect(vx + vw / 2 - 36, vy + 10, 7, vh - 24);

    // Glass border
    graphics.lineStyle(3, 0x6fffa7, 0.7);
    graphics.strokeRoundedRect(vx - vw / 2, vy, vw, vh, 14);

    // Small warning light on each pedestal
    graphics.fillStyle(idx === 1 ? 0xffef5c : 0x36ff88, 0.9);
    graphics.fillCircle(vx, vy + vh + 13, 6);
  });
}

/**
 * Creature 1 — Ordinary Snow Creature (gentle, compact, pale winter fur)
 */
export function drawOrdinarySnowCreature(g) {
  g.clear();
  // Soft shadow on floor
  g.fillStyle(0x020912, 0.5);
  g.fillEllipse(0, 118, 128, 28);

  // Feet
  g.fillStyle(0xb9d6ec, 1);
  g.fillEllipse(-34, 102, 42, 26);
  g.fillEllipse(34, 102, 42, 26);

  // Round fuzzy body
  g.fillGradientStyle(0xe8f5ff, 0xe8f5ff, 0xa8cde8, 0x8fb9da, 1);
  g.fillEllipse(0, 22, 134, 152);

  // Gentle dangling arms
  g.fillStyle(0xd4eafb, 1);
  g.fillEllipse(-68, 22, 34, 82);
  g.fillEllipse(68, 22, 34, 82);

  // Round head
  g.fillStyle(0xf2f9ff, 1);
  g.fillCircle(0, -56, 52);

  // Tiny harmless snow tufts on head
  g.fillStyle(0xdbeeff, 1);
  g.fillTriangle(-24, -98, -8, -118, 6, -98);
  g.fillTriangle(4, -96, 18, -114, 30, -94);

  // Friendly curious face
  g.fillStyle(0x162b44, 1);
  g.fillCircle(-18, -62, 6.5);
  g.fillCircle(18, -62, 6.5);
  g.fillStyle(0xffffff, 0.9);
  g.fillCircle(-16, -64, 2.2);
  g.fillCircle(20, -64, 2.2);

  // Small blue nose & timid mouth
  g.fillStyle(0x7caad0, 1);
  g.fillCircle(0, -49, 6);
  g.lineStyle(2.5, 0x2c4b6e, 0.8);
  g.lineBetween(-10, -37, 10, -37);
}

/**
 * Evolved Boss 1 — FROST BEAST (massive crystalline yeti titan)
 */
export function drawFrostBeast(g) {
  g.clear();
  // Menacing aura behind shoulders
  for (let r = 215; r >= 85; r -= 32) {
    g.fillStyle(0x36ffaa, 0.04);
    g.fillCircle(0, -10, r);
  }
  g.fillStyle(0x020811, 0.65);
  g.fillEllipse(0, 152, 238, 42);

  // Heavy jagged legs
  g.fillStyle(0x16395c, 1);
  g.fillRoundedRect(-94, 48, 66, 98, 16);
  g.fillRoundedRect(28, 48, 66, 98, 16);
  // Icy claws on feet
  g.fillStyle(0x88f2ff, 1);
  [-92, -68, -44, 38, 62, 86].forEach((cx) => {
    g.fillTriangle(cx - 8, 144, cx, 162, cx + 8, 144);
  });

  // Hulking torso
  g.fillGradientStyle(0x2d6996, 0x2d6996, 0x0f2740, 0x0b1f34, 1);
  g.beginPath();
  g.moveTo(-132, -58);
  g.lineTo(132, -58);
  g.lineTo(104, 82);
  g.lineTo(-104, 82);
  g.closePath();
  g.fillPath();

  // Giant chemical-ice shoulder spikes with 3D facet highlights
  g.fillStyle(0x7af3ff, 0.95);
  g.fillTriangle(-144, -64, -192, -138, -94, -84);
  g.fillTriangle(-104, -76, -134, -158, -68, -86);
  g.fillTriangle(144, -64, 192, -138, 94, -84);
  g.fillTriangle(104, -76, 134, -158, 68, -86);
  g.fillStyle(0xd9fcff, 0.65);
  g.fillTriangle(-144, -64, -192, -138, -126, -78);
  g.fillTriangle(144, -64, 192, -138, 126, -78);
  g.lineStyle(2.5, 0xaef9ff, 0.45);
  g.lineBetween(-130, -58, 130, -58);

  // Muscular arms and huge clawed fists
  g.fillGradientStyle(0x286494, 0x286494, 0x102a45, 0x0c2136, 1);
  g.fillRoundedRect(-176, -42, 62, 136, 18);
  g.fillRoundedRect(114, -42, 62, 136, 18);
  g.fillStyle(0x9ff7ff, 1);
  [-168, -148, -128, 128, 148, 168].forEach((cx) => {
    g.fillTriangle(cx - 7, 92, cx, 122, cx + 7, 92);
  });

  // Glowing mutated chest core
  g.fillStyle(0x36ff88, 0.35);
  g.fillCircle(0, 6, 44);
  g.fillStyle(0x7dffcf, 0.95);
  g.fillTriangle(0, -28, 22, 6, 0, 38);
  g.fillTriangle(0, -28, -22, 6, 0, 38);

  // Armored horned head with 3D rim light
  g.fillGradientStyle(0x265d8c, 0x265d8c, 0x102b47, 0x0c2136, 1);
  g.fillEllipse(0, -96, 118, 98);
  g.lineStyle(2.5, 0x8beeff, 0.38);
  g.strokeEllipse(0, -96, 116, 96);

  // Crown horns with specular facet
  g.fillStyle(0xaef9ff, 1);
  g.fillTriangle(-44, -124, -92, -198, -18, -136);
  g.fillTriangle(44, -124, 92, -198, 18, -136);
  g.fillStyle(0xffffff, 0.65);
  g.fillTriangle(-44, -124, -92, -198, -34, -132);
  g.fillTriangle(44, -124, 92, -198, 34, -132);

  // Jagged glowing frost eyes
  g.fillStyle(0x4dff9e, 1);
  g.fillTriangle(-36, -104, -10, -92, -28, -84);
  g.fillTriangle(36, -104, 10, -92, 28, -84);

  // Roaring jagged jaw
  g.fillStyle(0x040f1c, 1);
  g.fillEllipse(0, -64, 58, 28);
  g.fillStyle(0xd8fbff, 1);
  for (let tx = -22; tx <= 22; tx += 11) {
    g.fillTriangle(tx - 4, -74, tx, -60, tx + 4, -74);
  }
}

/**
 * Creature 2 — Ordinary Spinosaurus Dinosaur
 */
export function drawOrdinarySpinosaurus(g) {
  g.clear();
  g.fillStyle(0x020912, 0.5);
  g.fillEllipse(0, 122, 260, 28);

  // Tail
  g.fillStyle(0x4f6d63, 1);
  g.fillTriangle(-78, 12, -210, 4, -84, 56);

  // Rounded dorsal sail
  g.fillStyle(0x6b8f7e, 1);
  g.beginPath();
  g.moveTo(-88, -16);
  g.lineTo(-68, -76);
  g.lineTo(-10, -98);
  g.lineTo(44, -76);
  g.lineTo(66, -12);
  g.closePath();
  g.fillPath();

  // Body
  g.fillStyle(0x557569, 1);
  g.fillEllipse(-8, 22, 188, 92);

  // Back legs
  g.fillStyle(0x425c53, 1);
  g.fillRoundedRect(-58, 42, 42, 74, 14);
  g.fillRoundedRect(24, 42, 40, 74, 14);

  // Neck & elongated snout
  g.fillStyle(0x5d8072, 1);
  g.fillTriangle(52, -16, 124, -68, 118, 8);
  g.fillEllipse(142, -52, 92, 40);
  g.fillStyle(0x6f9484, 1);
  g.fillRoundedRect(142, -60, 58, 22, 8);

  // Small gentle eye
  g.fillStyle(0x162620, 1);
  g.fillCircle(142, -60, 5.5);
  g.fillStyle(0xffe9a6, 0.9);
  g.fillCircle(143, -61, 2);

  // Tiny forelegs
  g.fillStyle(0x48665b, 1);
  g.fillRoundedRect(64, 34, 20, 40, 8);
}

/**
 * Evolved Boss 2 — ICE SPINOSAURUS (crystalline serrated sail & frost armor)
 */
export function drawIceSpinosaurus(g) {
  g.clear();
  for (let r = 230; r >= 90; r -= 35) {
    g.fillStyle(0x36e6ff, 0.036);
    g.fillEllipse(0, -10, r * 1.45, r * 0.95);
  }
  g.fillStyle(0x020811, 0.68);
  g.fillEllipse(0, 138, 360, 40);

  // Giant spiky frozen tail
  g.fillStyle(0x133859, 1);
  g.fillTriangle(-90, -2, -278, -28, -96, 62);
  g.fillStyle(0x88f7ff, 0.92);
  g.fillTriangle(-150, -6, -164, -46, -134, -4);
  g.fillTriangle(-204, -14, -220, -56, -188, -12);

  // Massive jagged glowing ice dorsal sail
  const spikes = [
    [-112, -14, -104, -118, -72, -22],
    [-82, -22, -56, -158, -28, -28],
    [-38, -28, -4, -178, 28, -28],
    [18, -28, 54, -152, 76, -20],
    [62, -20, 92, -108, 102, -10],
  ];
  spikes.forEach(([x1, y1, x2, y2, x3, y3], idx) => {
    g.fillStyle(idx % 2 === 0 ? 0x56f0ff : 0x4dff9e, 0.92);
    g.fillTriangle(x1, y1, x2, y2, x3, y3);
    g.fillStyle(0xffffff, 0.45);
    g.fillTriangle(x1, y1, x2, y2, (x1 + x3) * 0.5, (y1 + y3) * 0.5);
  });

  // Armored body with 3D rim light
  g.fillGradientStyle(0x286da1, 0x286da1, 0x0a2138, 0x081a2c, 1);
  g.fillEllipse(-4, 24, 242, 118);
  g.lineStyle(2.5, 0x7ef2ff, 0.35);
  g.strokeEllipse(-4, 24, 240, 116);

  // Glowing chemical spine veins
  g.lineStyle(4, 0x4dff9e, 0.8);
  g.lineBetween(-96, 18, 92, 18);
  g.lineStyle(2.5, 0x99faff, 0.75);
  g.lineBetween(-68, 38, 70, 38);

  // Powerful legs with frost talons
  g.fillStyle(0x133554, 1);
  g.fillRoundedRect(-74, 48, 54, 86, 14);
  g.fillRoundedRect(32, 48, 52, 86, 14);
  g.fillStyle(0xaefaff, 1);
  [-70, -48, -26, 36, 58, 80].forEach((cx) => {
    g.fillTriangle(cx - 6, 132, cx, 148, cx + 6, 132);
  });

  // Neck and fierce horned skull
  g.fillStyle(0x1b4e78, 1);
  g.fillTriangle(62, -18, 152, -88, 144, 18);
  g.fillEllipse(166, -66, 112, 54);
  // Elongated upper & lower jaws
  g.fillStyle(0x1f5985, 1);
  g.fillTriangle(176, -86, 268, -68, 174, -54);
  g.fillTriangle(174, -46, 248, -32, 166, -24);

  // Razor teeth
  g.fillStyle(0xd9fcff, 1);
  for (let tx = 186; tx <= 246; tx += 15) {
    g.fillTriangle(tx - 4, -58, tx, -44, tx + 4, -58);
  }

  // Head crest & glowing eye
  g.fillStyle(0x88f7ff, 1);
  g.fillTriangle(136, -86, 118, -124, 164, -90);
  g.fillStyle(0x4dff9e, 1);
  g.fillTriangle(156, -78, 180, -70, 160, -64);

  // Foreclaws
  g.fillStyle(0x1a4a70, 1);
  g.fillRoundedRect(86, 38, 28, 52, 10);
  g.fillStyle(0xa8faff, 1);
  g.fillTriangle(110, 74, 130, 88, 108, 86);
}

/**
 * Creature 3 — Ordinary Flying Dragon
 */
export function drawOrdinaryDragon(g) {
  g.clear();
  // Warm amber wings
  g.fillStyle(0x9a643b, 0.92);
  g.beginPath();
  g.moveTo(-18, -6);
  g.lineTo(-162, -92);
  g.lineTo(-132, 16);
  g.lineTo(-68, 6);
  g.lineTo(-22, 34);
  g.closePath();
  g.fillPath();

  g.beginPath();
  g.moveTo(18, -6);
  g.lineTo(162, -92);
  g.lineTo(132, 16);
  g.lineTo(68, 6);
  g.lineTo(22, 34);
  g.closePath();
  g.fillPath();

  // Tail
  g.fillStyle(0x7c4e2f, 1);
  g.fillTriangle(-14, 48, 0, 128, 14, 48);

  // Body
  g.fillStyle(0xb57745, 1);
  g.fillEllipse(0, 14, 72, 106);

  // Head & small horns
  g.fillStyle(0xc98a55, 1);
  g.fillCircle(0, -48, 28);
  g.fillStyle(0xe8d0a9, 1);
  g.fillTriangle(-18, -66, -28, -94, -8, -72);
  g.fillTriangle(18, -66, 28, -94, 8, -72);

  // Calm golden eyes
  g.fillStyle(0x1e140c, 1);
  g.fillCircle(-11, -50, 4.5);
  g.fillCircle(11, -50, 4.5);
  g.fillStyle(0xfff1a8, 1);
  g.fillCircle(-10, -51, 1.8);
  g.fillCircle(12, -51, 1.8);
}

/**
 * Evolved Boss 3 — FROZEN SKY DRAGON (colossal glacial wings & frost core)
 */
export function drawFrozenSkyDragon(g) {
  g.clear();
  for (let r = 260; r >= 100; r -= 40) {
    g.fillStyle(0x52b8ff, 0.036);
    g.fillEllipse(0, -24, r * 1.65, r);
  }

  // Huge jagged crystal wings
  const drawWing = (dir) => {
    g.fillGradientStyle(0x286fa3, 0x286fa3, 0x0b2544, 0x081b33, 0.96);
    g.beginPath();
    g.moveTo(dir * 20, -16);
    g.lineTo(dir * 165, -138);
    g.lineTo(dir * 265, -168);
    g.lineTo(dir * 218, -42);
    g.lineTo(dir * 238, 16);
    g.lineTo(dir * 148, 14);
    g.lineTo(dir * 118, 66);
    g.lineTo(dir * 42, 42);
    g.closePath();
    g.fillPath();

    // Glowing ice wing ribs
    g.lineStyle(3.5, 0x99f5ff, 0.85);
    g.lineBetween(dir * 20, -16, dir * 260, -164);
    g.lineBetween(dir * 118, -86, dir * 214, -40);
    g.lineBetween(dir * 86, -54, dir * 148, 12);
    g.lineBetween(dir * 52, -20, dir * 116, 62);
  };
  drawWing(-1);
  drawWing(1);

  // Whip-like glacial tail with spear tip
  g.fillStyle(0x164268, 1);
  g.fillTriangle(-24, 52, 0, 168, 24, 52);
  g.fillStyle(0x9cf9ff, 1);
  g.fillTriangle(-18, 148, 0, 198, 18, 148);

  // Armored chest & glowing green-cyan core with 3D rim
  g.fillGradientStyle(0x2e74a8, 0x2e74a8, 0x0d2642, 0x0a1e35, 1);
  g.fillEllipse(0, 16, 98, 134);
  g.lineStyle(2.5, 0x99f5ff, 0.38);
  g.strokeEllipse(0, 16, 96, 132);
  g.fillStyle(0x4dff9e, 0.42);
  g.fillCircle(0, 6, 36);
  g.fillStyle(0xaefeff, 0.95);
  g.fillTriangle(0, -24, 20, 8, 0, 38);
  g.fillTriangle(0, -24, -20, 8, 0, 38);
  g.fillStyle(0xffffff, 0.6);
  g.fillTriangle(0, -24, 0, 38, -12, 8);

  // Regal horned dragon head
  g.fillStyle(0x1c4e78, 1);
  g.fillEllipse(0, -68, 76, 64);

  // Swept crystalline crown horns
  g.fillStyle(0xa6f7ff, 1);
  g.fillTriangle(-26, -88, -82, -158, -10, -96);
  g.fillTriangle(26, -88, 82, -158, 10, -96);
  g.fillTriangle(-10, -96, 0, -142, 10, -96);

  // Glowing piercing eyes
  g.fillStyle(0x4dff9e, 1);
  g.fillTriangle(-26, -72, -8, -66, -22, -60);
  g.fillTriangle(26, -72, 8, -66, 22, -60);

  // Razor snout
  g.fillStyle(0x296999, 1);
  g.fillTriangle(-16, -62, 0, -34, 16, -62);
}
