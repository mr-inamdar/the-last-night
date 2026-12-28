import Phaser from 'phaser';
import { createGameConfig, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from './config.js';
import { LoadingScene } from './scenes/LoadingScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { IntroScene } from './scenes/IntroScene.js';
import { StoryScene } from './scenes/StoryScene.js';
import { GameScene } from './scenes/GameScene.js';
import { FinalScene } from './scenes/FinalScene.js';
import { EndingScene } from './scenes/EndingScene.js';
import { MonsterVictoryScene } from './scenes/MonsterVictoryScene.js';

const config = createGameConfig([
  LoadingScene,
  MenuScene,
  IntroScene,
  StoryScene,
  GameScene,
  FinalScene,
  EndingScene,
  MonsterVictoryScene,
]);
const game = new Phaser.Game(config);

const centerStageScenes = () => {
  if (!game || !game.scene) return;
  game.scene.getScenes(true).forEach((scene) => {
    if (scene.cameras?.main) {
      scene.cameras.main.centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    }
  });
};

game.scale.on('resize', () => {
  centerStageScenes();
});

// Center active scenes once per scene create/start instead of every frame.
const origStart = game.scene.start.bind(game.scene);
game.scene.start = (...args) => {
  const res = origStart(...args);
  requestAnimationFrame(centerStageScenes);
  return res;
};

// Suppress unused import warning when SCENE_KEYS is referenced by other modules.
void SCENE_KEYS;

let resizeTimer = null;
window.addEventListener('resize', () => {
  if (resizeTimer) window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    if (game && game.scale) {
      game.scale.getParentBounds();
      game.scale.updateBounds();
      game.scale.refresh();
      centerStageScenes();
    }
  }, 60);
});

export default game;
