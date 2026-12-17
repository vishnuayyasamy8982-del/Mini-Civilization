import { GAME_CONFIG } from './config.js';
import { GameStateManager, GAME_MODES } from './state.js';
import { AssetManager } from './assets.js';
import { LevelManager } from './levels.js';
import { ResourceManager } from './resources.js';
import { Camera } from './camera.js';
import { CivilizationMap } from './map.js';

class MiniCivilizationApp {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');

    this.state = new GameStateManager();
    this.assets = new AssetManager();
    this.levels = new LevelManager();
    this.resources = new ResourceManager();

    const level = this.levels.getCurrentLevel();
    const tileSize = GAME_CONFIG.CANVAS.TILE_SIZE;
    this.worldWidth = level.gridCols * tileSize;
    this.worldHeight = level.gridRows * tileSize;
    this.camera = new Camera(this.worldWidth, this.worldHeight);
    this.map = CivilizationMap.forLevel(level);

    this.keys = new Set();
    this.isDragging = false;
    this.lastPointer = { x: 0, y: 0 };
    this.lastTimestamp = 0;

    this.bindUI();
    this.bindInput();
    this.resizeCanvas();
    this.updateHUD();

    this.resources.subscribe(() => this.updateHUD());
    this.resources.onNotification(({ message, kind }) => {
      this.showNotification(message, kind);
    });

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

  bindInput() {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.key.toLowerCase());
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.lastPointer = { x: e.clientX, y: e.clientY };
      this.canvas.setPointerCapture(e.pointerId);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const hovered = this.map.screenToTile(e.clientX, e.clientY, this.camera);
      this.map.setHoveredTile(hovered);

      if (!this.isDragging) return;
      const dx = this.lastPointer.x - e.clientX;
      const dy = this.lastPointer.y - e.clientY;
      this.lastPointer = { x: e.clientX, y: e.clientY };
      this.camera.pan(dx, dy);
    });

    const endDrag = (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (this.canvas.hasPointerCapture(e.pointerId)) {
        this.canvas.releasePointerCapture(e.pointerId);
      }
    };

    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.1 : 0.9;
        this.camera.zoomBy(factor);
      },
      { passive: false }
    );
  }

  resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;

    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.canvas.width = Math.floor(width * dpr);
    this.canvas.height = Math.floor(height * dpr);

    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.camera.setViewport(width, height);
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

  showNotification(message, kind = 'info') {
    const container = document.getElementById('notification-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${kind}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 2600);
  }

  update(dt) {
    const panSpeed = 420 * dt;
    let dx = 0;
    let dy = 0;

    if (this.keys.has('w') || this.keys.has('arrowup')) dy -= panSpeed;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy += panSpeed;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= panSpeed;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += panSpeed;

    if (dx !== 0 || dy !== 0) {
      this.camera.pan(dx, dy);
    }

    this.camera.update(dt);

    if (this.state.mode === GAME_MODES.PLAYING) {
      this.state.elapsedTime += dt;
    }
  }

  renderBackground() {
    const { viewportWidth, viewportHeight } = this.camera;
    const bgGrad = this.ctx.createLinearGradient(0, 0, 0, viewportHeight);
    bgGrad.addColorStop(0, '#0b1324');
    bgGrad.addColorStop(1, '#162238');
    this.ctx.fillStyle = bgGrad;
    this.ctx.fillRect(0, 0, viewportWidth, viewportHeight);
  }

  renderWorld() {
    const tileSize = GAME_CONFIG.CANVAS.TILE_SIZE;

    // Render 2D civilization map
    this.map.render(this.ctx, this.lastTimestamp / 1000);

    // Subtle strategy grid overlay
    this.ctx.strokeStyle = GAME_CONFIG.CANVAS.GRID_COLOR;
    this.ctx.lineWidth = 1;

    for (let x = 0; x <= this.worldWidth; x += tileSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.worldHeight);
      this.ctx.stroke();
    }

    for (let y = 0; y <= this.worldHeight; y += tileSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.worldWidth, y);
      this.ctx.stroke();
    }

    // World boundary
    this.ctx.strokeStyle = '#eab308';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(0, 0, this.worldWidth, this.worldHeight);
  }

  render() {
    this.renderBackground();

    this.ctx.save();
    this.camera.applyTransform(this.ctx);
    this.renderWorld();
    this.ctx.restore();
  }

  loop(timestamp) {
    const rawDelta = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(rawDelta, 0.1);

    this.update(dt);
    this.render();
    requestAnimationFrame((ts) => this.loop(ts));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new MiniCivilizationApp();
});
