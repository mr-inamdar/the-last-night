import Phaser from 'phaser';
import { createGameConfig } from './config.js';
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

window.addEventListener('resize', () => {
  if (game && game.scale) {
    game.scale.refresh();
  }
});

export default game;
