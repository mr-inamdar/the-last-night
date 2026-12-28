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

/**
 * Reusable third-person rear-follow 2.5D perspective camera configuration.
 * Positioned behind the active target (default: Oggy), smoothly rotating yaw
 * to look forward in the direction the target is moving — zero full-3D engine,
 * zero harsh camera shake or sudden jumps.
 */
export const CAMERA_25D = {
  followTarget: 'oggy', // 'oggy' | 'santa'
  focalLength: 600,
  followDist: 390, // sits cleanly behind Oggy so Oggy stays in lower-middle screen
  camHeight: 215, // slightly lower eye height for stronger horizon/distance feel
  pitch: 0.285, // radians downward; horizon sits near y=184px on 1280x720
  targetScreenLead: 40, // gentle look-ahead along heading so environment extends forward
  followLerp: 5.8, // silky-smooth position interpolation
  maxPanSpeed: 980, // hard cap preventing sudden camera teleport/jumps
  yawFollowEnabled: true,
  yawLerp: 3.4, // gentle rotational interpolation behind movement direction
  maxYawRate: 2.0, // rad/s hard cap preventing whipping turns
  yawDeadzoneSpeed: 38, // ignores tiny velocity jitter so camera never wobbles while idle
  velSmoothLerp: 5.5, // smooths heading input before driving camera yaw
  moveZoomOut: 0.08, // subtle movement-based pull-back when speeding forward
  turnBankSway: 16, // subtle lateral banking sway when turning left/right
  moveBobAmp: 2.5, // tiny silky vertical stride breathing while moving (no shake!)
  enableShake: false, // requirement: prevent camera shaking and sudden jumps
  nearClip: 44,
  farClip: 2550,
  fogStart: 560,
  fogEnd: 1850,
  fogColorFrozen: 0x0b2240,
  fogColorRestored: 0x1b3458,
  lightmapScale: 0.5,
  groundMapW: 1024,
  groundMapH: 744,
};

/**
 * Configurable 2.5D cinematic visual rendering pipeline settings.
 * Toggle or tune any effect without touching camera, movement, or combat systems.
 */
export const VISUAL_FX = {
  pbrMaterials: true,
  planarReflections: true,
  wetRoadSheen: 0.34,
  iceReflectivity: 0.42,
  volumetricFog: true,
  fogDensity: 0.92,
  lampLightRays: true,
  lampRayIntensity: 0.22,
  colorGrading: true,
  exposure: 1.06,
  contrast: 1.08,
  saturation: 1.06,
  coolShadowStrength: 0.16,
  warmHighlightStrength: 0.14,
  moonlightDir: { x: -0.55, y: -0.83 },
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
      autoCenter: Phaser.Scale.NO_CENTER,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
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
