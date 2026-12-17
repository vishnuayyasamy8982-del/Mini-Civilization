import { GAME_CONFIG } from './config.js';
import { GameStateManager, GAME_MODES } from './state.js';
import { AssetManager } from './assets.js';
import { LevelManager } from './levels.js';
import { ResourceManager } from './resources.js';

class MiniCivilizationApp {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');

    this.state = new GameStateManager();
    this.assets = new AssetManager();
    this.levels = new LevelManager();
    this.resources = new ResourceManager();

    this.lastTimestamp = 0;
    this.bindUI();
    this.resizeCanvas();
    this.updateHUD();
    window.addEventListener('resize', () => this.resizeCanvas());
    requestAnimationFrame((ts) => this.loop(ts));
  }

  bindUI() {
    const startBtn = document.getElementById('btn-start');
    const overlay = document.getElementById('screen-overlay');
    if (startBtn && overlay) {
      startBtn.addEventListener('click', () => {
        overlay.classList.add('hidden');
        this.state.setMode(GAME_MODES.PLAYING);
      });
    }
  }

  resizeCanvas() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  updateHUD() {
    const res = this.resources.getAll();
    document.querySelector('#res-wood strong').textContent = res.wood;
    document.querySelector('#res-stone strong').textContent = res.stone;
    document.querySelector('#res-food strong').textContent = res.food;
    document.querySelector('#res-gold strong').textContent = res.gold;
    document.querySelector('#res-pop strong').textContent = `${res.population}/${res.maxPopulation}`;

    document.querySelector('#hud-level strong').textContent = this.state.currentLevel;
    document.querySelector('#hud-tech strong').textContent = this.state.techStage.name;
    document.querySelector('#hud-score strong').textContent = this.state.score;
  }

  render() {
    const { width, height } = this.canvas;
    this.ctx.fillStyle = GAME_CONFIG.CANVAS.BACKGROUND_COLOR;
    this.ctx.fillRect(0, 0, width, height);

    const tileSize = GAME_CONFIG.CANVAS.TILE_SIZE;
    this.ctx.strokeStyle = GAME_CONFIG.CANVAS.GRID_COLOR;
    this.ctx.lineWidth = 1;

    for (let x = 0; x < width; x += tileSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, height);
      this.ctx.stroke();
    }

    for (let y = 0; y < height; y += tileSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(width, y);
      this.ctx.stroke();
    }
  }

  loop(timestamp) {
    const delta = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;

    if (this.state.mode === GAME_MODES.PLAYING && delta < 0.25) {
      this.state.elapsedTime += delta;
    }

    this.render();
    requestAnimationFrame((ts) => this.loop(ts));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new MiniCivilizationApp();
});
