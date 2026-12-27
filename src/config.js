import Phaser from 'phaser';

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const STORAGE_KEY = 'the_last_light_settings_v1';

export const DIFFICULTY_PRESETS = {
  easy: {
    key: 'easy',
    label: 'EASY',
    bossHpMult: 0.75,
    bossSpeedMult: 0.88,
    bossCooldownMult: 1.25,
    telegraphMult: 1.2,
    damageMult: 0.8,
  },
  normal: {
    key: 'normal',
    label: 'NORMAL',
    bossHpMult: 1.0,
    bossSpeedMult: 1.0,
    bossCooldownMult: 1.0,
    telegraphMult: 1.0,
    damageMult: 1.0,
  },
  hard: {
    key: 'hard',
    label: 'HARD',
    bossHpMult: 1.3,
    bossSpeedMult: 1.12,
    bossCooldownMult: 0.82,
    telegraphMult: 0.85,
    damageMult: 1.2,
  },
};

export const SCENE_KEYS = {
  LOADING: 'LoadingScene',
  MENU: 'MenuScene',
  INTRO: 'IntroScene',
  STORY: 'StoryScene',
  GAME: 'GameScene',
  FINAL: 'FinalScene',
  ENDING: 'EndingScene',
  MONSTER_VICTORY: 'MonsterVictoryScene',
};

export const COLORS = {
  bgDeep: '#040d1d',
  bgMid: '#0a1f3d',
  bgHorizon: '#143862',
  iceLight: '#cbe9ff',
  iceMid: '#76b8f5',
  iceDark: '#1c4270',
  goldLight: '#fff3c4',
  gold: '#f5c451',
  goldDeep: '#c28a21',
  crimson: '#b93844',
  pineDark: '#061529',
  pineMid: '#0c233f',
  snow: '#eaf4ff',
  warmWindow: '#ffd27d',
  panelBg: 0x07172e,
  panelBorder: 0x6cb5f5,
  goldHex: 0xf5c451,
  iceHex: 0x9ed3ff,
  whiteHex: 0xf4f9ff,
};

/**
 * Optional external asset paths inside public/assets/.
 * Leave entries commented out or empty until real files are added so the browser
 * never logs 404 requests. Procedural placeholders are generated in LoadingScene.
 */
export const ASSET_MANIFEST = {
  backgrounds: {
    // menuBg: 'assets/backgrounds/menu-bg.png',
  },
  characters: {
    // santaIdle: 'assets/characters/santa-idle.png',
  },
  audio: {
    // menuMusic: 'assets/audio/menu-theme.mp3',
  },
};

export function createGameConfig(scenes) {
  return {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: COLORS.bgDeep,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
      min: {
        width: 320,
        height: 180,
      },
      max: {
        width: 2560,
        height: 1440,
      },
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    render: {
      antialias: true,
      pixelArt: false,
      roundPixels: false,
    },
    audio: {
      disableWebAudio: false,
    },
    scene: scenes,
  };
}
