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
    if (scene.scene.key !== SCENE_KEYS.GAME && scene.cameras?.main) {
      scene.cameras.main.centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    }
  });
};

game.scale.on('resize', () => {
  centerStageScenes();
});

game.events.on('step', () => {
  centerStageScenes();
});

window.addEventListener('resize', () => {
  if (game && game.scale) {
    game.scale.refresh();
  }
});

export default game;
