import { GAME_CONFIG } from './config.js';
import { GameStateManager, GAME_MODES } from './state.js';
import { AssetManager } from './assets.js';
import { LevelManager } from './levels.js';
import { ResourceManager } from './resources.js';
import { Camera } from './camera.js';
import { CivilizationMap } from './map.js';
import { InputController } from './controls.js';
import { Worker } from './worker.js';
import { Settlement } from './settlement.js';
import { BuildingManager } from './buildings.js';
import { GatheringManager } from './gathering.js';
import { PopulationManager } from './population.js';
import { TechManager } from './tech.js';
import { HazardManager } from './hazards.js';
import { ScoreManager } from './scoring.js';
import { SoundManager } from './audio.js';
import { ParticleSystem } from './particles.js';

class MiniCivilizationApp {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');

    this.state = new GameStateManager();
    this.assets = new AssetManager();
    this.levels = new LevelManager();
    this.resources = new ResourceManager();

    const level = this.levels.getCurrentLevel();
    this.initLevel(level);
    this.lastTimestamp = 0;

    this.controls = new InputController(this.canvas, this.camera, this.map, {
      onTileSelect: (tile) => {
        if (this.buildings.selectedType) {
          if (this.hazards.isTileBlockedByObstacle(tile.col, tile.row)) {
            this.showNotification('Tile blocked by a moving obstacle!', 'error');
            return;
          }
          if (this.buildings.placeSelected(tile.col, tile.row)) {
            this.sound.playBuild();
            this.particles.emit(tile.x + 24, tile.y + 24, '#facc15', 12);
          }
          return;
        }
        const status = tile.blocked ? 'Blocked' : tile.occupied ? 'Occupied' : tile.buildable ? 'Buildable' : 'Terrain';
        this.showNotification(`Selected (${tile.col}, ${tile.row}) — ${status}`, 'info');
      },
      onMoveTarget: (worldPos) => {
        this.worker.setMoveTarget(worldPos.x, worldPos.y);
      },
      onGather: () => {
        this.gathering.startGatherNearWorker(this.worker);
      },
      onTogglePause: () => {
        const nextMode =
          this.state.mode === GAME_MODES.PLAYING ? GAME_MODES.PAUSED : GAME_MODES.PLAYING;
        this.state.setMode(nextMode);
        this.showNotification(nextMode === GAME_MODES.PAUSED ? 'Game Paused' : 'Game Resumed');
      }
    });

    this.showGrid = true;
    this.showToasts = true;
    this.sound = new SoundManager();
    this.particles = new ParticleSystem();
    this.bindUI();
    this.resizeCanvas();
    this.updateHUD();

    this.resources.subscribe(() => this.updateHUD());
    this.resources.onNotification(({ message, kind }) => {
      this.showNotification(message, kind);
    });

    window.addEventListener('resize', () => this.resizeCanvas());
    requestAnimationFrame((ts) => this.loop(ts));
  }

  initLevel(level) {
    const tileSize = GAME_CONFIG.CANVAS.TILE_SIZE;
    this.worldWidth = level.gridCols * tileSize;
    this.worldHeight = level.gridRows * tileSize;
    this.camera = new Camera(this.worldWidth, this.worldHeight);
    this.map = CivilizationMap.forLevel(level);
    this.worker = new Worker(this.map, 5, 5);
    this.tech = new TechManager(this.state, this.resources);
    this.settlement = new Settlement(this.map, this.resources, this.state, this.tech);
    this.buildings = new BuildingManager(this.map, this.resources, this.state, this.tech);
    this.gathering = new GatheringManager(this.map, this.resources, this.state);
    this.population = new PopulationManager(this.resources, this.settlement, this.state);
    this.hazards = new HazardManager(this.map, this.settlement, this.resources);
    this.hazards.spawnForLevel(level.id);
    this.scoring = new ScoreManager(this.state);
    this.remainingTime = level.timeLimitSeconds;
  }

  loadLevel(levelNumber) {
    const level = this.levels.loadLevel(levelNumber);
    this.state.setLevel(level.id);
    this.state.setTechStage(GAME_CONFIG.TECH_STAGES.STONE_AGE);
    this.resources.reset();
    this.initLevel(level);
    this.resizeCanvas();
    this.updateHUD();
    this.showNotification(`Loaded ${level.name}`, 'info');
  }

  bindUI() {
    const startBtn = document.getElementById('btn-start');
    const overlay = document.getElementById('screen-overlay');
    const actionsPanel = document.getElementById('overlay-actions');
    const levelPanel = document.getElementById('level-select-panel');
    const settingsPanel = document.getElementById('settings-panel');

    if (startBtn && overlay) {
      startBtn.addEventListener('click', () => {
        this.sound.playClick();
        this.sound.startMusic();
        overlay.classList.add('hidden');
        this.state.setMode(GAME_MODES.PLAYING);
      });
    }

    document.querySelectorAll('button').forEach((btn) => {
      if (btn.id !== 'btn-start') {
        btn.addEventListener('click', () => this.sound.playClick());
      }
    });

    document.getElementById('opt-music')?.addEventListener('change', (e) => {
      this.sound.musicEnabled = e.target.checked;
      if (e.target.checked) this.sound.startMusic();
      else this.sound.stopMusic();
    });

    document.getElementById('opt-sfx')?.addEventListener('change', (e) => {
      this.sound.sfxEnabled = e.target.checked;
    });

    document.getElementById('btn-level-select')?.addEventListener('click', () => {
      actionsPanel?.classList.add('hidden');
      levelPanel?.classList.remove('hidden');
    });

    document.getElementById('btn-level-back')?.addEventListener('click', () => {
      levelPanel?.classList.add('hidden');
      actionsPanel?.classList.remove('hidden');
    });

    document.querySelectorAll('.btn-level').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lvl = Number(btn.dataset.level);
        this.loadLevel(lvl);
        levelPanel?.classList.add('hidden');
        actionsPanel?.classList.remove('hidden');
        overlay?.classList.add('hidden');
        this.state.setMode(GAME_MODES.PLAYING);
      });
    });

    document.getElementById('btn-settings')?.addEventListener('click', () => {
      actionsPanel?.classList.add('hidden');
      settingsPanel?.classList.remove('hidden');
    });

    document.getElementById('btn-settings-back')?.addEventListener('click', () => {
      settingsPanel?.classList.add('hidden');
      actionsPanel?.classList.remove('hidden');
    });

    document.getElementById('opt-grid')?.addEventListener('change', (e) => {
      this.showGrid = e.target.checked;
    });

    document.getElementById('opt-toasts')?.addEventListener('change', (e) => {
      this.showToasts = e.target.checked;
    });

    document.getElementById('btn-pause')?.addEventListener('click', () => {
      if (this.state.mode === GAME_MODES.PLAYING) {
        this.state.setMode(GAME_MODES.PAUSED);
        document.getElementById('overlay-title').textContent = 'Game Paused';
        document.getElementById('overlay-subtitle').textContent = 'Take a break or resume your civilization.';
        startBtn.textContent = 'Resume';
        overlay?.classList.remove('hidden');
      } else if (this.state.mode === GAME_MODES.PAUSED) {
        overlay?.classList.add('hidden');
        this.state.setMode(GAME_MODES.PLAYING);
      }
    });

    document.getElementById('btn-gather')?.addEventListener('click', () => {
      this.gathering.startGatherNearWorker(this.worker);
    });

    document.getElementById('btn-establish')?.addEventListener('click', () => {
      const tile = this.map.selectedTile;
      if (!tile) {
        this.showNotification('Select a buildable tile first', 'error');
        return;
      }
      if (this.settlement.establish(tile.col, tile.row)) {
        this.updateHUD();
      }
    });

    document.getElementById('btn-expand')?.addEventListener('click', () => {
      if (this.settlement.expand()) {
        this.updateHUD();
      }
    });

    document.getElementById('btn-repair')?.addEventListener('click', () => {
      if (!this.settlement.established) {
        this.showNotification('Establish a Town Hall first', 'error');
        return;
      }
      if (this.settlement.health >= this.settlement.maxHealth) {
        this.showNotification('Town Hall is already at full HP', 'info');
        return;
      }
      if (this.resources.consume({ wood: 15, stone: 10 }, 'Repair Town Hall')) {
        this.settlement.repair(30);
        this.updateHUD();
        this.showNotification('Town Hall repaired (+30 HP)', 'gain');
      }
    });

    document.getElementById('btn-advance-tech')?.addEventListener('click', () => {
      if (this.settlement.advanceTechStage()) {
        this.buildings.syncProductionRates();
        this.updateHUD();
      }
    });

    const buildButtons = document.querySelectorAll('.btn-build');
    buildButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const typeId = btn.dataset.building;
        const active = this.buildings.selectBuildingType(typeId);
        buildButtons.forEach((b) => b.classList.toggle('active', b.dataset.building === active));
      });
    });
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
    const avail = this.population ? this.population.getAvailableWorkers() : res.population;
    document.querySelector('#res-pop strong').textContent = `${res.population}/${res.maxPopulation} (W:${avail})`;

    document.querySelector('#hud-level strong').textContent = this.state.currentLevel;
    const techProg = this.tech ? this.tech.getProgress() : { done: 0, total: 3 };
    document.querySelector('#hud-tech strong').textContent = `${this.state.techStage.name} (${techProg.done}/${techProg.total})`;
    document.querySelector('#hud-score strong').textContent = this.state.score;

    const info = this.settlement.getInfo();
    const hpEl = document.querySelector('#hud-settlement-hp strong');
    const progEl = document.querySelector('#hud-settlement-prog strong');
    if (hpEl) hpEl.textContent = info.established ? `${info.health}/${info.maxHealth}` : '--';
    if (progEl) progEl.textContent = `${info.progress}%`;

    const timerEl = document.querySelector('#hud-timer strong');
    if (timerEl) {
      const mins = Math.floor(Math.max(0, this.remainingTime) / 60);
      const secs = Math.floor(Math.max(0, this.remainingTime) % 60);
      timerEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    const level = this.levels.getCurrentLevel();
    const obj = level.objectives || { houses: 1, farms: 1 };
    const houses = this.buildings.buildings.filter((b) => b.type === 'house' && b.completed).length;
    const farms = this.buildings.buildings.filter((b) => b.type === 'farm' && b.completed).length;
    const t1El = document.querySelector('#hud-target-1 strong');
    const t2El = document.querySelector('#hud-target-2 strong');
    if (t1El) t1El.textContent = `Houses ${houses}/${obj.houses}`;
    if (t2El) t2El.textContent = `Farms ${farms}/${obj.farms}`;
  }

  showNotification(message, kind = 'info') {
    if (!this.showToasts) return;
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
    const moveDir = this.controls.getMovementDirection();
    this.worker.update(dt, moveDir);
    this.camera.update(dt);

    if (this.state.mode === GAME_MODES.PLAYING) {
      this.state.elapsedTime += dt;
      this.remainingTime = Math.max(0, this.remainingTime - dt);
      this.settlement.update(dt);
      this.buildings.update(dt);
      this.gathering.update(dt);
      this.population.update(dt);
      this.hazards.update(dt, this.worker);
      this.particles.update(dt);
      this.resources.tickProduction(dt);
      this.checkWinLose();
      this.updateHUD();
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

    // Render settlement & Town Hall
    this.settlement.render(this.ctx);

    // Render buildings & construction animations
    this.buildings.render(this.ctx, this.lastTimestamp / 1000);

    // Render resource gathering nodes, progress & floating feedback
    this.gathering.render(this.ctx, this.lastTimestamp / 1000);

    // Render moving environmental hazards
    this.hazards.render(this.ctx, this.lastTimestamp / 1000);

    // Render controllable civilization worker
    this.worker.render(this.ctx);

    // Render particle effects
    this.particles.render(this.ctx);

    // Subtle strategy grid overlay
    if (this.showGrid) {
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

  checkWinLose() {
    const level = this.levels.getCurrentLevel();

    if (
      this.remainingTime <= 0 ||
      (this.settlement.established && this.settlement.health <= 0) ||
      (this.resources.get('food') <= 0 && this.resources.get('population') <= 0)
    ) {
      const penalty = this.scoring.applyFailurePenalty(level.id);
      this.sound.playDefeat();
      this.state.setMode(GAME_MODES.DEFEAT);
      this.showEndOverlay(
        'Defeat',
        `Your settlement could not survive in time (-${penalty} pts). Final Score: ${this.state.score}`,
        false
      );
      return;
    }

    const obj = level.objectives;
    const count = (type) => this.buildings.buildings.filter((b) => b.type === type && b.completed).length;

    const stageOk = !level.requireStage2 || this.state.techStage.order >= 2;
    const popOk = this.resources.get('population') >= 5;

    if (
      this.settlement.established &&
      stageOk &&
      popOk &&
      count('house') >= obj.houses &&
      count('farm') >= obj.farms &&
      count('storage') >= obj.storage &&
      count('research') >= obj.research
    ) {
      const bonus = this.scoring.awardLevelCompletion(level.id, this.remainingTime);
      this.sound.playVictory();
      if (this.state.currentLevel < this.levels.getTotalLevels()) {
        this.state.setMode(GAME_MODES.VICTORY);
        this.showEndOverlay(
          `${level.name} Complete!`,
          `Level Bonus: +${bonus.totalBonus} pts | Score: ${this.state.score}`,
          true
        );
      } else {
        this.state.setMode(GAME_MODES.VICTORY);
        this.showEndOverlay(
          'Ultimate Civilization Victory!',
          `You mastered all 5 levels! Final Score: ${this.state.score}`,
          false
        );
      }
    }
  }

  showEndOverlay(title, subtitle, hasNextLevel = false) {
    const overlay = document.getElementById('screen-overlay');
    const titleEl = document.getElementById('overlay-title');
    const subEl = document.getElementById('overlay-subtitle');
    const btnRestart = document.getElementById('btn-start');
    const btnNext = document.getElementById('btn-next-level');

    if (overlay && titleEl && subEl && btnRestart) {
      titleEl.textContent = title;
      subEl.textContent = subtitle;
      btnRestart.textContent = 'Restart';
      btnRestart.onclick = () => {
        this.state.reset();
        this.loadLevel(1);
        overlay.classList.add('hidden');
        this.state.setMode(GAME_MODES.PLAYING);
      };

      if (btnNext) {
        btnNext.classList.toggle('hidden', !hasNextLevel);
        btnNext.onclick = () => {
          this.loadLevel(this.state.currentLevel + 1);
          overlay.classList.add('hidden');
          this.state.setMode(GAME_MODES.PLAYING);
        };
      }

      overlay.classList.remove('hidden');
    }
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
