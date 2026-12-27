import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '../config.js';
import { audioManager } from '../audio/AudioManager.js';

/**
 * Modular Main Menu UI controller.
 * Renders animated navigation buttons, the quick audio toggle, and all modal overlays
 * (Play prologue preview, How to Play, Settings, and Exit confirmation).
 */
export class Menu {
  constructor(scene, callbacks = {}) {
    this.scene = scene;
    this.callbacks = callbacks;
    this.buttons = [];
    this.selectedIndex = 0;
    this.modalContainer = null;
    this.activeModal = null;
    this.isLocked = false;
  }

  create() {
    this.createNavigationButtons();
    this.createAudioBadge();
    this.setupKeyboardNavigation();
    this.setSelectedIndex(0, false);
  }

  createNavigationButtons() {
    const definitions = [
      { id: 'play', label: 'Play', accent: 0xf5c451, primary: true },
      { id: 'how', label: 'How to Play', accent: 0x76b8f5, primary: false },
      { id: 'settings', label: 'Settings', accent: 0x76b8f5, primary: false },
      { id: 'exit', label: 'Exit', accent: 0xe06b76, primary: false },
    ];

    const centerX = GAME_WIDTH / 2;
    const startY = 398;
    const spacing = 74;

    definitions.forEach((def, index) => {
      const btn = this.buildButton(centerX, startY + index * spacing, def, index);
      this.buttons.push(btn);

      // Gentle staggered entrance animation.
      btn.container.setAlpha(0);
      btn.container.y += 18;
      this.scene.tweens.add({
        targets: btn.container,
        alpha: 1,
        y: startY + index * spacing,
        duration: 500,
        delay: 260 + index * 90,
        ease: 'Back.easeOut',
      });
    });
  }

  buildButton(x, y, def, index) {
    const width = def.primary ? 320 : 292;
    const height = def.primary ? 58 : 52;
    const radius = 14;

    const container = this.scene.add.container(x, y);
    container.setDepth(20);
    const visualGroup = this.scene.add.container(0, 0);
    container.add(visualGroup);

    // Outer ambient glow shown on hover/selection.
    const glow = this.scene.add.graphics();
    glow.fillStyle(def.accent, 0.22);
    glow.fillRoundedRect(-width / 2 - 8, -height / 2 - 8, width + 16, height + 16, radius + 6);
    glow.setAlpha(0);

    // Main frosted button surface.
    const bg = this.scene.add.graphics();
    const drawBg = (hovered) => {
      bg.clear();
      const topColor = def.primary
        ? hovered
          ? 0x264d7d
          : 0x16345c
        : hovered
          ? 0x1a3b66
          : 0x0b2140;
      const bottomColor = def.primary
        ? hovered
          ? 0x143258
          : 0x0b1f3d
        : hovered
          ? 0x0f2747
          : 0x07152b;

      bg.fillGradientStyle(topColor, topColor, bottomColor, bottomColor, hovered ? 0.96 : 0.88);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, radius);

      // Soft top sheen highlight.
      bg.fillStyle(0xffffff, hovered ? 0.14 : 0.06);
      bg.fillRoundedRect(-width / 2 + 6, -height / 2 + 4, width - 12, height * 0.38, radius - 4);

      // Crisp border.
      bg.lineStyle(hovered ? 2.5 : 1.75, hovered ? def.accent : 0x6cb5f5, hovered ? 1 : 0.58);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
    };
    drawBg(false);

    // Label.
    const text = this.scene.add
      .text(0, 0, def.label.toUpperCase(), {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: def.primary ? '22px' : '19px',
        fontStyle: 'bold',
        color: def.primary ? COLORS.goldLight : '#eef6ff',
        letterSpacing: 3,
      })
      .setOrigin(0.5);

    // Subtle side diamond accents visible on hover.
    const leftStar = this.scene.add
      .image(-width / 2 + 28, 0, 'sparkle_gold')
      .setScale(0.65)
      .setAlpha(0)
      .setTint(def.accent);
    const rightStar = this.scene.add
      .image(width / 2 - 28, 0, 'sparkle_gold')
      .setScale(0.65)
      .setAlpha(0)
      .setTint(def.accent);

    visualGroup.add([glow, bg, leftStar, rightStar, text]);

    // Hit zone for reliable pointer interactions.
    const hitArea = this.scene.add
      .rectangle(0, 0, width, height, 0xffffff, 0)
      .setInteractive({ useHandCursor: true });
    visualGroup.add(hitArea);

    const btnObj = {
      id: def.id,
      index,
      container,
      visualGroup,
      glow,
      bg,
      text,
      leftStar,
      rightStar,
      drawBg,
      hovered: false,
      accent: def.accent,
    };

    hitArea.on('pointerover', () => {
      if (this.activeModal || this.isLocked) return;
      this.setSelectedIndex(index, true);
    });

    hitArea.on('pointerout', () => {
      if (this.activeModal || this.isLocked) return;
      this.setButtonHover(btnObj, false);
    });

    hitArea.on('pointerdown', () => {
      if (this.activeModal || this.isLocked) return;
      audioManager.unlock(this.scene);
      audioManager.playClick();
      this.scene.tweens.add({
        targets: btnObj.visualGroup,
        scaleX: 0.96,
        scaleY: 0.96,
        duration: 80,
        yoyo: true,
        ease: 'Quad.easeOut',
        onComplete: () => this.activateButton(def.id),
      });
    });

    return btnObj;
  }

  setButtonHover(btn, hovered) {
    if (btn.hovered === hovered) return;
    btn.hovered = hovered;
    btn.drawBg(hovered);

    this.scene.tweens.killTweensOf([btn.visualGroup, btn.glow, btn.leftStar, btn.rightStar]);

    this.scene.tweens.add({
      targets: btn.visualGroup,
      scaleX: hovered ? 1.06 : 1,
      scaleY: hovered ? 1.06 : 1,
      duration: 180,
      ease: 'Back.easeOut',
    });

    this.scene.tweens.add({
      targets: btn.glow,
      alpha: hovered ? 1 : 0,
      duration: 180,
      ease: 'Sine.easeOut',
    });

    this.scene.tweens.add({
      targets: [btn.leftStar, btn.rightStar],
      alpha: hovered ? 0.95 : 0,
      angle: hovered ? 90 : 0,
      duration: 240,
      ease: 'Cubic.easeOut',
    });

    btn.text.setColor(hovered ? '#ffffff' : btn.id === 'play' ? COLORS.goldLight : '#eef6ff');
  }

  setSelectedIndex(index, playSound = false) {
    this.selectedIndex = (index + this.buttons.length) % this.buttons.length;
    this.buttons.forEach((btn, i) => {
      this.setButtonHover(btn, i === this.selectedIndex);
    });
    if (playSound) {
      audioManager.playHover();
    }
  }

  createAudioBadge() {
    const x = GAME_WIDTH - 96;
    const y = 44;

    const container = this.scene.add.container(x, y);
    container.setDepth(30);

    const bg = this.scene.add.graphics();
    const drawBadge = (enabled, hovered = false) => {
      bg.clear();
      bg.fillStyle(hovered ? 0x16345c : 0x091c36, 0.88);
      bg.fillRoundedRect(-72, -20, 144, 40, 20);
      bg.lineStyle(1.5, enabled ? 0xf5c451 : 0x6cb5f5, hovered ? 1 : 0.65);
      bg.strokeRoundedRect(-72, -20, 144, 40, 20);
    };

    const label = this.scene.add
      .text(0, 0, this.getMusicBadgeLabel(), {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: COLORS.iceLight,
      })
      .setOrigin(0.5);

    drawBadge(audioManager.settings.musicEnabled, false);

    const hit = this.scene.add
      .rectangle(0, 0, 144, 40, 0xffffff, 0)
      .setInteractive({ useHandCursor: true });

    hit.on('pointerover', () => {
      drawBadge(audioManager.settings.musicEnabled, true);
      this.scene.tweens.add({ targets: container, scale: 1.05, duration: 140 });
    });

    hit.on('pointerout', () => {
      drawBadge(audioManager.settings.musicEnabled, false);
      this.scene.tweens.add({ targets: container, scale: 1, duration: 140 });
    });

    hit.on('pointerdown', () => {
      audioManager.unlock(this.scene);
      audioManager.setMusicEnabled(!audioManager.settings.musicEnabled, this.scene);
      label.setText(this.getMusicBadgeLabel());
      drawBadge(audioManager.settings.musicEnabled, true);
      audioManager.playClick();
    });

    container.add([bg, label, hit]);
    this.audioBadge = { container, label, drawBadge };
  }

  getMusicBadgeLabel() {
    return audioManager.settings.musicEnabled ? '♪ Music: ON' : '♪ Music: OFF';
  }

  refreshAudioBadge() {
    if (!this.audioBadge) return;
    this.audioBadge.label.setText(this.getMusicBadgeLabel());
    this.audioBadge.drawBadge(audioManager.settings.musicEnabled, false);
  }

  setupKeyboardNavigation() {
    this.onKeyDown = (event) => {
      if (event.code === 'Escape') {
        if (this.activeModal) {
          audioManager.playBack();
          this.closeModal();
        }
        return;
      }

      if (this.activeModal || this.isLocked) return;

      if (event.code === 'ArrowUp' || event.code === 'KeyW') {
        audioManager.unlock(this.scene);
        this.setSelectedIndex(this.selectedIndex - 1, true);
      } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
        audioManager.unlock(this.scene);
        this.setSelectedIndex(this.selectedIndex + 1, true);
      } else if (event.code === 'Enter' || event.code === 'Space') {
        audioManager.unlock(this.scene);
        audioManager.playClick();
        const activeBtn = this.buttons[this.selectedIndex];
        if (activeBtn) {
          this.activateButton(activeBtn.id);
        }
      }
    };

    this.scene.input.keyboard.on('keydown', this.onKeyDown);
  }

  activateButton(id) {
    if (id === 'play') {
      if (this.callbacks.onPlay) {
        this.callbacks.onPlay();
      } else {
        this.openPlayPreviewModal();
      }
    } else if (id === 'how') {
      this.openHowToPlayModal();
    } else if (id === 'settings') {
      this.openSettingsModal();
    } else if (id === 'exit') {
      this.openExitModal();
    }
  }

  createModalShell(modalName, title, width = 680, height = 430) {
    this.closeModal(true);
    this.activeModal = modalName;

    const root = this.scene.add.container(0, 0);
    root.setDepth(100);

    // Dimmed backdrop blocks clicks to menu buttons underneath.
    const backdrop = this.scene.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x020812, 0.72)
      .setInteractive();

    const panel = this.scene.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2);

    const panelBg = this.scene.add.graphics();
    panelBg.fillGradientStyle(0x0d2647, 0x0d2647, 0x061327, 0x061327, 0.96);
    panelBg.fillRoundedRect(-width / 2, -height / 2, width, height, 20);
    panelBg.lineStyle(2.5, COLORS.panelBorder, 0.85);
    panelBg.strokeRoundedRect(-width / 2, -height / 2, width, height, 20);

    // Decorative inner gold trim.
    panelBg.lineStyle(1, COLORS.goldHex, 0.32);
    panelBg.strokeRoundedRect(-width / 2 + 10, -height / 2 + 10, width - 20, height - 20, 14);

    const titleText = this.scene.add
      .text(0, -height / 2 + 44, title.toUpperCase(), {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
        letterSpacing: 3,
      })
      .setOrigin(0.5);

    const divider = this.scene.add.graphics();
    divider.lineStyle(1.5, COLORS.goldHex, 0.45);
    divider.lineBetween(-width / 2 + 64, -height / 2 + 74, width / 2 - 64, -height / 2 + 74);

    panel.add([panelBg, titleText, divider]);
    root.add([backdrop, panel]);

    panel.setScale(0.92);
    panel.setAlpha(0);
    this.scene.tweens.add({
      targets: panel,
      scale: 1,
      alpha: 1,
      duration: 220,
      ease: 'Back.easeOut',
    });

    this.modalContainer = root;
    return { root, panel, width, height };
  }

  createModalButton(parent, x, y, label, onClick, width = 180, height = 44, color = 0x1a4270, border = 0x76b8f5) {
    const btn = this.scene.add.container(x, y);
    const bg = this.scene.add.graphics();
    const draw = (hovered) => {
      bg.clear();
      bg.fillStyle(hovered ? 0x265890 : color, 0.95);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, 11);
      bg.lineStyle(2, hovered ? 0xfff3c4 : border, 0.9);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, 11);
    };
    draw(false);

    const text = this.scene.add
      .text(0, 0, label, {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#f5fbff',
        letterSpacing: 1.5,
      })
      .setOrigin(0.5);

    const hit = this.scene.add
      .rectangle(0, 0, width, height, 0xffffff, 0)
      .setInteractive({ useHandCursor: true });

    hit.on('pointerover', () => {
      draw(true);
      audioManager.playHover();
      this.scene.tweens.add({ targets: btn, scale: 1.05, duration: 120 });
    });
    hit.on('pointerout', () => {
      draw(false);
      this.scene.tweens.add({ targets: btn, scale: 1, duration: 120 });
    });
    hit.on('pointerdown', () => {
      audioManager.unlock(this.scene);
      audioManager.playClick();
      onClick();
    });

    btn.add([bg, text, hit]);
    parent.add(btn);
    return { btn, text, draw };
  }

  openPlayPreviewModal() {
    const { panel, height } = this.createModalShell(
      'play',
      'Prologue Ready — Phase 1 Complete',
      690,
      360
    );

    const star = this.scene.add.image(0, -56, 'sparkle_gold').setScale(2.1);
    this.scene.tweens.add({
      targets: star,
      angle: 360,
      duration: 9000,
      repeat: -1,
    });

    const copy = this.scene.add
      .text(
        0,
        16,
        'The Christmas Star has dimmed across the frozen sky.\n\nPhase 1 foundation is live and ready. In Phase 2, clicking Play will\nlaunch the Opening Cinematic: Chemical Evolution.',
        {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '18px',
          color: COLORS.iceLight,
          align: 'center',
          lineSpacing: 8,
        }
      )
      .setOrigin(0.5);

    panel.add([star, copy]);

    this.createModalButton(
      panel,
      0,
      height / 2 - 52,
      'BACK TO MENU',
      () => this.closeModal(),
      220,
      46,
      0x1d4a78,
      COLORS.goldHex
    );
  }

  openHowToPlayModal() {
    const { panel, height } = this.createModalShell('how', 'How to Play', 760, 490);

    const lines = [
      ['MISSION', 'Defeat all 3 Frozen Monsters, restore their Christmas Stars, then light the Central Tree.'],
      ['MOVEMENT', 'WASD / Arrow Keys (or on-screen virtual joystick on touch devices).'],
      ['COMBAT', 'Mouse Aim + Click: Snowball · Q: Charged Ball · SPACE: Starlight Nova.'],
      ['RESTORE', 'Hold E near a defeated boss Star Shrine or the Central Tree to restore its light.'],
      ['COMPANIONS', 'Oggy & Jack fight beside you automatically and share a 100 HP pool.'],
      ['PAUSE / MENU', 'Press ESC during gameplay to pause, adjust settings, or restart.'],
    ];

    let y = -132;
    lines.forEach(([heading, body]) => {
      const h = this.scene.add
        .text(-320, y, heading, {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: COLORS.gold,
          letterSpacing: 1.5,
        })
        .setOrigin(0, 0.5);

      const b = this.scene.add
        .text(-166, y, body, {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '15px',
          color: COLORS.iceLight,
          wordWrap: { width: 490 },
        })
        .setOrigin(0, 0.5);

      panel.add([h, b]);
      y += 50;
    });

    this.createModalButton(
      panel,
      0,
      height / 2 - 44,
      'CLOSE',
      () => this.closeModal(),
      190,
      44
    );
  }

  openSettingsModal() {
    const { panel, height } = this.createModalShell('settings', 'Settings', 620, 530);

    const rowXLabel = -220;
    const rowXCtrl = 110;

    // Background Music toggle
    panel.add(
      this.scene.add
        .text(rowXLabel, -154, 'Background Music', {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '19px',
          color: '#f0f7ff',
        })
        .setOrigin(0, 0.5)
    );
    const musicBtn = this.createModalButton(
      panel,
      rowXCtrl,
      -154,
      audioManager.settings.musicEnabled ? 'ON' : 'OFF',
      () => {
        audioManager.setMusicEnabled(!audioManager.settings.musicEnabled, this.scene);
        musicBtn.text.setText(audioManager.settings.musicEnabled ? 'ON' : 'OFF');
        this.refreshAudioBadge();
      },
      140,
      40
    );

    // Sound Effects toggle
    panel.add(
      this.scene.add
        .text(rowXLabel, -98, 'Sound Effects', {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '19px',
          color: '#f0f7ff',
        })
        .setOrigin(0, 0.5)
    );
    const sfxBtn = this.createModalButton(
      panel,
      rowXCtrl,
      -98,
      audioManager.settings.sfxEnabled ? 'ON' : 'OFF',
      () => {
        audioManager.setSfxEnabled(!audioManager.settings.sfxEnabled);
        sfxBtn.text.setText(audioManager.settings.sfxEnabled ? 'ON' : 'OFF');
      },
      140,
      40
    );

    // Music Volume stepper
    panel.add(
      this.scene.add
        .text(rowXLabel, -42, 'Music Volume', {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '19px',
          color: '#f0f7ff',
        })
        .setOrigin(0, 0.5)
    );

    const volValue = this.scene.add
      .text(rowXCtrl, -42, `${Math.round(audioManager.settings.musicVolume * 100)}%`, {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
      })
      .setOrigin(0.5);
    panel.add(volValue);

    const updateVolume = (delta) => {
      audioManager.setMusicVolume(audioManager.settings.musicVolume + delta);
      volValue.setText(`${Math.round(audioManager.settings.musicVolume * 100)}%`);
    };

    this.createModalButton(panel, rowXCtrl - 68, -42, '-', () => updateVolume(-0.1), 44, 38);
    this.createModalButton(panel, rowXCtrl + 68, -42, '+', () => updateVolume(0.1), 44, 38);

    // SFX Volume stepper
    panel.add(
      this.scene.add
        .text(rowXLabel, 14, 'SFX Volume', {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '19px',
          color: '#f0f7ff',
        })
        .setOrigin(0, 0.5)
    );

    const sfxVolValue = this.scene.add
      .text(rowXCtrl, 14, `${Math.round(audioManager.settings.sfxVolume * 100)}%`, {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: COLORS.goldLight,
      })
      .setOrigin(0.5);
    panel.add(sfxVolValue);

    const updateSfxVolume = (delta) => {
      audioManager.setSfxVolume(audioManager.settings.sfxVolume + delta);
      sfxVolValue.setText(`${Math.round(audioManager.settings.sfxVolume * 100)}%`);
    };

    this.createModalButton(panel, rowXCtrl - 68, 14, '-', () => updateSfxVolume(-0.1), 44, 38);
    this.createModalButton(panel, rowXCtrl + 68, 14, '+', () => updateSfxVolume(0.1), 44, 38);

    // Difficulty selector
    panel.add(
      this.scene.add
        .text(rowXLabel, 72, 'Boss Difficulty', {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '19px',
          color: '#f0f7ff',
        })
        .setOrigin(0, 0.5)
    );
    const diffOrder = ['easy', 'normal', 'hard'];
    const diffBtn = this.createModalButton(
      panel,
      rowXCtrl,
      72,
      audioManager.getDifficultyPreset().label,
      () => {
        const curIdx = diffOrder.indexOf(audioManager.settings.difficulty);
        const nextKey = diffOrder[(curIdx + 1) % diffOrder.length];
        audioManager.setDifficulty(nextKey);
        diffBtn.text.setText(audioManager.getDifficultyPreset().label);
      },
      168,
      40
    );

    // Fullscreen toggle
    panel.add(
      this.scene.add
        .text(rowXLabel, 130, 'Display Mode', {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '19px',
          color: '#f0f7ff',
        })
        .setOrigin(0, 0.5)
    );

    const fsBtn = this.createModalButton(
      panel,
      rowXCtrl,
      130,
      this.scene.scale.isFullscreen ? 'WINDOWED' : 'FULLSCREEN',
      () => {
        if (this.scene.scale.isFullscreen) {
          this.scene.scale.stopFullscreen();
        } else {
          this.scene.scale.startFullscreen();
        }
        fsBtn.text.setText(this.scene.scale.isFullscreen ? 'FULLSCREEN' : 'WINDOWED');
      },
      168,
      40
    );

    this.createModalButton(
      panel,
      0,
      height / 2 - 44,
      'SAVE & CLOSE',
      () => this.closeModal(),
      200,
      44,
      0x1d4a78,
      COLORS.goldHex
    );
  }

  openExitModal() {
    const { panel, height } = this.createModalShell('exit', 'Exit Game', 540, 310);

    const message = this.scene.add
      .text(0, -18, 'Leave the North Pole for now?\nYour audio settings are saved automatically.', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '18px',
        color: COLORS.iceLight,
        align: 'center',
        lineSpacing: 7,
      })
      .setOrigin(0.5);
    panel.add(message);

    this.createModalButton(panel, -108, height / 2 - 58, 'CANCEL', () => this.closeModal(), 168, 44);
    this.createModalButton(
      panel,
      108,
      height / 2 - 58,
      'EXIT',
      () => this.showGoodbyeScreen(),
      168,
      44,
      0x7c2632,
      0xe06b76
    );
  }

  showGoodbyeScreen() {
    audioManager.stopMusic();
    // Browsers only allow window.close() on script-opened tabs; attempt safely, then show a clean farewell screen.
    try {
      window.close();
    } catch {
      // Ignore browser restriction.
    }

    const { panel, height } = this.createModalShell('goodbye', 'Until Next Winter', 580, 310);
    const copy = this.scene.add
      .text(
        0,
        -18,
        'Thank you for visiting\nTHE LAST LIGHT: RISE OF THE FROZEN MONSTERS.\n\nYou may close this browser tab or return below.',
        {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '17px',
          color: COLORS.iceLight,
          align: 'center',
          lineSpacing: 8,
        }
      )
      .setOrigin(0.5);
    panel.add(copy);

    this.createModalButton(
      panel,
      0,
      height / 2 - 56,
      'RETURN TO MENU',
      () => {
        this.closeModal();
        if (audioManager.settings.musicEnabled) {
          audioManager.startMenuMusic(this.scene);
        }
      },
      210,
      44,
      0x1d4a78,
      COLORS.goldHex
    );
  }

  closeModal(immediate = false) {
    if (!this.modalContainer) {
      this.activeModal = null;
      return;
    }

    const target = this.modalContainer;
    this.modalContainer = null;
    this.activeModal = null;

    if (immediate) {
      target.destroy(true);
      return;
    }

    this.scene.tweens.add({
      targets: target,
      alpha: 0,
      duration: 150,
      onComplete: () => target.destroy(true),
    });
  }

  destroy() {
    if (this.onKeyDown && this.scene?.input?.keyboard) {
      this.scene.input.keyboard.off('keydown', this.onKeyDown);
    }
    this.closeModal(true);
  }
}
