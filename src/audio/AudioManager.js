import { DIFFICULTY_PRESETS, STORAGE_KEY } from '../config.js';

const DEFAULT_SETTINGS = {
  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 0.45,
  sfxVolume: 0.65,
  difficulty: 'normal',
};

export const AUDIO_CATEGORY = {
  NONE: 'none',
  MENU: 'menu',
  ENTRY: 'entry',
  COMBAT_LOOP: 'combat_loop',
  HERO_VICTORY: 'hero_victory',
  MONSTER_VICTORY: 'monster_victory',
};

const TRACK_PATHS = {
  heroEntryCombat: 'assets/audio/hero_entry_combat.mp3',
  heroVictory: 'assets/audio/hero_victory.mp3',
  monsterVictory: 'assets/audio/monster_victory.mp3',
};

/**
 * Centralized AudioManager for The Last Light:
 * - Decodes & caches the uploaded MP3 tracks from public/assets/audio/
 * - Enforces strict priority & single-active-track rules (no overlapping music)
 * - Supports smooth fade-in / fade-out, pause/resume, scene-change cleanup
 * - Provides Jack's vehicle riding audio (only while moving) & synthesized SFX
 */
class AudioManager {
  constructor() {
    this.settings = this.loadSettings();
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;

    this.buffers = {};
    this.loadingPromises = {};
    this.activeSource = null;
    this.activeTrackToken = 0;

    this.loopTimer = null;
    this.stepIndex = 0;
    this.currentCategory = AUDIO_CATEGORY.NONE;
    this.isPlayingMusic = false;
    this.isPaused = false;
    this.unlocked = false;

    // Jack's vehicle riding audio nodes
    this.vehicleOsc = null;
    this.vehicleGain = null;
    this.vehicleActive = false;
  }

  loadSettings() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw);
      return {
        musicEnabled:
          typeof parsed.musicEnabled === 'boolean'
            ? parsed.musicEnabled
            : DEFAULT_SETTINGS.musicEnabled,
        sfxEnabled:
          typeof parsed.sfxEnabled === 'boolean'
            ? parsed.sfxEnabled
            : DEFAULT_SETTINGS.sfxEnabled,
        musicVolume:
          typeof parsed.musicVolume === 'number'
            ? Math.min(1, Math.max(0, parsed.musicVolume))
            : DEFAULT_SETTINGS.musicVolume,
        sfxVolume:
          typeof parsed.sfxVolume === 'number'
            ? Math.min(1, Math.max(0, parsed.sfxVolume))
            : DEFAULT_SETTINGS.sfxVolume,
        difficulty:
          typeof parsed.difficulty === 'string' && DIFFICULTY_PRESETS[parsed.difficulty]
            ? parsed.difficulty
            : DEFAULT_SETTINGS.difficulty,
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  saveSettings() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore storage quota/privacy restrictions.
    }
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && !this.isPaused) {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 1;
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.settings.musicEnabled
      ? this.settings.musicVolume * 0.65
      : 0;
    this.musicGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.settings.sfxEnabled
      ? this.settings.sfxVolume * 0.55
      : 0;
    this.sfxGain.connect(this.masterGain);

    return this.ctx;
  }

  async preloadTracks() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    await Promise.all(Object.keys(TRACK_PATHS).map((key) => this.loadTrackBuffer(key)));
  }

  async loadTrackBuffer(key) {
    if (this.buffers[key]) return this.buffers[key];
    if (this.loadingPromises[key]) return this.loadingPromises[key];

    const url = TRACK_PATHS[key];
    if (!url) return null;

    this.loadingPromises[key] = (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const ctx = this.ensureContext();
        if (!ctx) return null;
        const decoded = await ctx.decodeAudioData(arr);
        this.buffers[key] = decoded;
        return decoded;
      } catch {
        return null;
      } finally {
        delete this.loadingPromises[key];
      }
    })();

    return this.loadingPromises[key];
  }

  unlock(scene) {
    this.unlocked = true;
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended' && !this.isPaused) {
      ctx.resume().catch(() => {});
    }
    if (scene?.sound?.locked) {
      scene.sound.unlock();
    }
    this.preloadTracks();
    if (
      this.settings.musicEnabled &&
      !this.isPlayingMusic &&
      this.currentCategory === AUDIO_CATEGORY.NONE
    ) {
      this.startMenuMusic(scene);
    }
  }

  stopActiveBuffer() {
    this.activeTrackToken += 1;
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // Ignore already-stopped nodes.
      }
      this.activeSource = null;
    }
  }

  stopSynthLoop() {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  stopMusic(fadeMs = 220) {
    this.stopSynthLoop();
    this.stopActiveBuffer();
    this.stopVehicleAudio();
    this.isPlayingMusic = false;
    this.currentCategory = AUDIO_CATEGORY.NONE;

    if (this.musicGain && this.ctx && fadeMs > 0) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(0, now, fadeMs / 3000);
    }
  }

  fadeInMusicGain(durationSec = 0.35) {
    if (!this.musicGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    const target = this.settings.musicEnabled ? this.settings.musicVolume * 0.65 : 0;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(0.001, now);
    this.musicGain.gain.linearRampToValueAtTime(target, now + durationSec);
  }

  async playBufferTrack(key, category, { loop = false, fadeInSec = 0.35, onEnded = null } = {}) {
    if (!this.settings.musicEnabled) return false;
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }

    const token = ++this.activeTrackToken;
    const buffer = await this.loadTrackBuffer(key);
    if (!buffer || token !== this.activeTrackToken) return false;

    // Stop any previous track so two major tracks never overlap
    this.stopSynthLoop();
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // Ignore.
      }
      this.activeSource = null;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = loop;
    src.playbackRate.value = 1.0; // Never speed up or shorten original recording
    src.connect(this.musicGain);

    this.fadeInMusicGain(fadeInSec);
    src.onended = () => {
      if (token !== this.activeTrackToken) return;
      this.activeSource = null;
      if (!loop) {
        this.isPlayingMusic = false;
      }
      if (onEnded) onEnded();
    };

    src.start(0);
    this.activeSource = src;
    this.currentCategory = category;
    this.isPlayingMusic = true;
    return true;
  }

  /**
   * 1. Main Menu / Calm Village Music
   */
  startMenuMusic() {
    if (!this.settings.musicEnabled) return;
    // Priority guard: do not interrupt Victory or active Combat tracks
    if (
      this.currentCategory === AUDIO_CATEGORY.HERO_VICTORY ||
      this.currentCategory === AUDIO_CATEGORY.MONSTER_VICTORY ||
      this.currentCategory === AUDIO_CATEGORY.ENTRY ||
      this.currentCategory === AUDIO_CATEGORY.COMBAT_LOOP
    ) {
      return;
    }
    if (this.currentCategory === AUDIO_CATEGORY.MENU && this.isPlayingMusic) return;

    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    this.stopActiveBuffer();
    this.stopSynthLoop();
    this.updateMusicGain();

    const melody = [
      523.25, 0, 659.25, 783.99, 698.46, 0, 659.25, 0,
      587.33, 0, 659.25, 783.99, 880.0, 0, 783.99, 0,
      1046.5, 0, 987.77, 880.0, 783.99, 0, 659.25, 0,
      587.33, 659.25, 523.25, 0, 493.88, 0, 523.25, 0,
    ];
    const bass = [
      130.81, 0, 0, 0, 174.61, 0, 0, 0,
      146.83, 0, 0, 0, 196.0, 0, 0, 0,
      220.0, 0, 0, 0, 130.81, 0, 0, 0,
      146.83, 0, 196.0, 0, 130.81, 0, 0, 0,
    ];

    const playStep = () => {
      if (!this.settings.musicEnabled || !this.ctx || this.ctx.state !== 'running' || this.isPaused) {
        return;
      }
      const now = this.ctx.currentTime;
      const i = this.stepIndex % melody.length;
      if (melody[i] > 0) this.playBellNote(melody[i], now, 1.35, 0.2);
      if (bass[i] > 0) {
        this.playPadNote(bass[i], now, 1.8, 0.13);
        this.playPadNote(bass[i] * 1.5, now, 1.6, 0.07);
      }
      this.stepIndex += 1;
    };

    this.currentCategory = AUDIO_CATEGORY.MENU;
    this.isPlayingMusic = true;
    playStep();
    this.loopTimer = window.setInterval(playStep, 460);
  }

  /**
   * 2 & 3. Santa Dramatic Entry / Boss Arena / Combat Start (15s uploaded track -> seamless combat loop)
   */
  async playHeroEntryAndCombat(isBossFight = false) {
    this.entryIsBossFight = Boolean(isBossFight);
    if (!this.settings.musicEnabled) return;
    // Never restart repeatedly if already in entry/combat or victory
    if (
      this.currentCategory === AUDIO_CATEGORY.ENTRY ||
      this.currentCategory === AUDIO_CATEGORY.COMBAT_LOOP ||
      this.currentCategory === AUDIO_CATEGORY.HERO_VICTORY ||
      this.currentCategory === AUDIO_CATEGORY.MONSTER_VICTORY
    ) {
      return;
    }

    const started = await this.playBufferTrack('heroEntryCombat', AUDIO_CATEGORY.ENTRY, {
      loop: false,
      fadeInSec: 0.25,
      onEnded: () => {
        if (this.currentCategory === AUDIO_CATEGORY.ENTRY) {
          this.currentCategory = AUDIO_CATEGORY.NONE;
          if (this.entryIsBossFight) {
            this.startCombatLoop();
          } else {
            this.startMenuMusic();
          }
        }
      },
    });

    if (!started && this.currentCategory === AUDIO_CATEGORY.NONE) {
      if (this.entryIsBossFight) {
        this.startCombatLoop();
      } else {
        this.startMenuMusic();
      }
    }
  }

  startCombatLoop() {
    if (!this.settings.musicEnabled) return;
    if (
      this.currentCategory === AUDIO_CATEGORY.HERO_VICTORY ||
      this.currentCategory === AUDIO_CATEGORY.MONSTER_VICTORY
    ) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    this.stopActiveBuffer();
    this.stopSynthLoop();
    this.updateMusicGain();

    // Energetic winter-battle loop seamlessly following the 15s entry track
    const battleNotes = [
      329.63, 392.0, 493.88, 659.25, 587.33, 493.88, 392.0, 493.88,
      349.23, 440.0, 523.25, 698.46, 659.25, 523.25, 440.0, 392.0,
    ];
    const battleBass = [
      164.81, 0, 164.81, 196.0, 146.83, 0, 146.83, 196.0,
      174.61, 0, 174.61, 220.0, 196.0, 0, 164.81, 146.83,
    ];
    let step = 0;
    const playStep = () => {
      if (!this.settings.musicEnabled || !this.ctx || this.ctx.state !== 'running' || this.isPaused) {
        return;
      }
      const now = this.ctx.currentTime;
      const idx = step % battleNotes.length;
      this.playBellNote(battleNotes[idx], now, 0.36, 0.16);
      if (battleBass[idx] > 0) {
        this.playPadNote(battleBass[idx], now, 0.45, 0.22);
      }
      step += 1;
    };

    this.currentCategory = AUDIO_CATEGORY.COMBAT_LOOP;
    this.isPlayingMusic = true;
    playStep();
    this.loopTimer = window.setInterval(playStep, 230);
  }

  stopBossCombatMusic() {
    if (
      this.currentCategory === AUDIO_CATEGORY.ENTRY ||
      this.currentCategory === AUDIO_CATEGORY.COMBAT_LOOP
    ) {
      this.stopMusic(300);
    }
  }

  /**
   * 7. Hero Victory Music (uploaded 32s/48s recording, highest hero priority)
   */
  async playHeroVictory() {
    if (this.currentCategory === AUDIO_CATEGORY.HERO_VICTORY && this.isPlayingMusic) return;
    if (!this.settings.musicEnabled) return;

    const started = await this.playBufferTrack('heroVictory', AUDIO_CATEGORY.HERO_VICTORY, {
      loop: false,
      fadeInSec: 0.4,
      onEnded: () => {
        if (this.currentCategory === AUDIO_CATEGORY.HERO_VICTORY) {
          this.startEndingMusic();
        }
      },
    });
    if (!started) {
      this.startEndingMusic();
    }
  }

  startEndingMusic() {
    if (!this.settings.musicEnabled) return;
    if (this.currentCategory === AUDIO_CATEGORY.MONSTER_VICTORY) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    this.stopActiveBuffer();
    this.stopSynthLoop();
    this.updateMusicGain();

    const melody = [
      523.25, 659.25, 783.99, 1046.5, 987.77, 880.0, 783.99, 659.25,
      698.46, 880.0, 1046.5, 1174.66, 1046.5, 987.77, 880.0, 783.99,
    ];
    let step = 0;
    const playStep = () => {
      if (!this.settings.musicEnabled || !this.ctx || this.ctx.state !== 'running' || this.isPaused) {
        return;
      }
      const now = this.ctx.currentTime;
      const i = step % melody.length;
      this.playBellNote(melody[i], now, 0.72, 0.2);
      step += 1;
    };

    this.currentCategory = AUDIO_CATEGORY.HERO_VICTORY;
    this.isPlayingMusic = true;
    playStep();
    this.loopTimer = window.setInterval(playStep, 340);
  }

  /**
   * 8. Monster Victory Music (uploaded 11s recording -> dark orchestral underscore)
   */
  async playMonsterVictory() {
    if (this.currentCategory === AUDIO_CATEGORY.MONSTER_VICTORY && this.isPlayingMusic) return;
    this.stopVehicleAudio();
    if (!this.settings.musicEnabled) return;

    const started = await this.playBufferTrack('monsterVictory', AUDIO_CATEGORY.MONSTER_VICTORY, {
      loop: false,
      fadeInSec: 0.25,
      onEnded: () => {
        if (this.currentCategory === AUDIO_CATEGORY.MONSTER_VICTORY) {
          this.startDarkMonsterLoop();
        }
      },
    });

    if (!started) {
      this.startDarkMonsterLoop();
    }
  }

  startDarkMonsterLoop() {
    if (!this.settings.musicEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    this.stopActiveBuffer();
    this.stopSynthLoop();
    this.updateMusicGain();

    const darkNotes = [110.0, 103.83, 98.0, 82.41, 110.0, 123.47, 98.0, 73.42];
    let step = 0;
    const playStep = () => {
      if (!this.settings.musicEnabled || !this.ctx || this.ctx.state !== 'running' || this.isPaused) {
        return;
      }
      const now = this.ctx.currentTime;
      const freq = darkNotes[step % darkNotes.length];
      this.playPadNote(freq, now, 1.4, 0.26);
      this.playPadNote(freq * 1.498, now, 1.2, 0.12);
      step += 1;
    };

    this.currentCategory = AUDIO_CATEGORY.MONSTER_VICTORY;
    this.isPlayingMusic = true;
    playStep();
    this.loopTimer = window.setInterval(playStep, 780);
  }

  /**
   * 4. Jack's Vehicle Riding Audio (plays ONLY when Jack's vehicle is moving)
   */
  updateVehicleAudio(isMoving) {
    if (!this.settings.sfxEnabled || this.isPaused || !isMoving) {
      this.stopVehicleAudio();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    if (!this.vehicleActive) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 68;
      filter.type = 'lowpass';
      filter.frequency.value = 180;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.12);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start();

      this.vehicleOsc = osc;
      this.vehicleGain = gain;
      this.vehicleActive = true;
    }
  }

  stopVehicleAudio() {
    if (!this.vehicleActive) return;
    this.vehicleActive = false;
    if (this.vehicleOsc) {
      try {
        this.vehicleOsc.stop();
        this.vehicleOsc.disconnect();
      } catch {
        // Ignore.
      }
      this.vehicleOsc = null;
    }
    if (this.vehicleGain) {
      try {
        this.vehicleGain.disconnect();
      } catch {
        // Ignore.
      }
      this.vehicleGain = null;
    }
  }

  pauseAll() {
    this.isPaused = true;
    this.stopVehicleAudio();
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resumeAll() {
    this.isPaused = false;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playBellNote(freq, startTime, duration, volume) {
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.exponentialRampToValueAtTime(volume, startTime + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(env);
    overtone.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(this.musicGain);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.05);
    overtone.stop(startTime + duration + 0.05);
  }

  playPadNote(freq, startTime, duration, volume) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.exponentialRampToValueAtTime(volume, startTime + 0.18);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.musicGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  updateMusicGain() {
    if (this.musicGain && this.ctx) {
      const target = this.settings.musicEnabled ? this.settings.musicVolume * 0.65 : 0;
      this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
    }
  }

  updateSfxGain() {
    if (this.sfxGain && this.ctx) {
      const target = this.settings.sfxEnabled ? this.settings.sfxVolume * 0.55 : 0;
      this.sfxGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
    }
  }

  setMusicEnabled(enabled, scene) {
    this.settings.musicEnabled = Boolean(enabled);
    this.saveSettings();
    this.updateMusicGain();

    if (this.settings.musicEnabled) {
      if (this.unlocked && this.currentCategory === AUDIO_CATEGORY.NONE) {
        this.startMenuMusic(scene);
      }
    } else {
      this.stopMusic(120);
    }
  }

  setSfxEnabled(enabled) {
    this.settings.sfxEnabled = Boolean(enabled);
    this.saveSettings();
    this.updateSfxGain();
    if (!this.settings.sfxEnabled) {
      this.stopVehicleAudio();
    }
  }

  setMusicVolume(volume) {
    this.settings.musicVolume = Math.min(1, Math.max(0, Number(volume) || 0));
    this.saveSettings();
    this.updateMusicGain();
  }

  setSfxVolume(volume) {
    this.settings.sfxVolume = Math.min(1, Math.max(0, Number(volume) || 0));
    this.saveSettings();
    this.updateSfxGain();
  }

  setDifficulty(level) {
    if (!DIFFICULTY_PRESETS[level]) return;
    this.settings.difficulty = level;
    this.saveSettings();
  }

  getDifficultyPreset() {
    return DIFFICULTY_PRESETS[this.settings.difficulty] ?? DIFFICULTY_PRESETS.normal;
  }

  playHover() {
    if (!this.settings.sfxEnabled || !this.unlocked) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.08);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.14, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playClick() {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    [659.25, 987.77].forEach((freq, idx) => {
      const start = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(0.22, start + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  playBack() {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.exponentialRampToValueAtTime(392.0, now + 0.14);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.18, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playEnemyAttackSfx(kind = 'standard') {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = kind === 'special' ? 'sawtooth' : 'triangle';
    const startFreq = kind === 'special' ? 240 : 320;
    const endFreq = kind === 'special' ? 95 : 140;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.22);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(kind === 'special' ? 0.24 : 0.16, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playBossDefeatSfx() {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    [392.0, 523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const start = now + idx * 0.08;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(0.24, start + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.6);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.65);
    });
  }

  playGiftCollectSfx() {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    [783.99, 1046.5, 1318.5].forEach((freq, idx) => {
      const start = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(0.2, start + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.32);
    });
  }

  playPowerUpSfx() {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, idx) => {
      const start = now + idx * 0.05;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(0.22, start + 0.018);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.38);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.42);
    });
  }
}

export const audioManager = new AudioManager();
