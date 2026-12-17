import { GAME_CONFIG } from './config.js';

export const GAME_MODES = {
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  VICTORY: 'victory',
  DEFEAT: 'defeat'
};

/**
 * Manages global game state transitions and runtime metrics.
 */
export class GameStateManager {
  constructor() {
    this.reset();
  }

  reset() {
    this.mode = GAME_MODES.MENU;
    this.currentLevel = 1;
    this.techStage = GAME_CONFIG.TECH_STAGES.STONE_AGE;
    this.score = 0;
    this.elapsedTime = 0;
    this.listeners = new Set();
  }

  setMode(newMode) {
    this.mode = newMode;
    this.notify();
  }

  setLevel(levelNumber) {
    this.currentLevel = Math.max(1, Math.min(levelNumber, GAME_CONFIG.TOTAL_LEVELS));
    this.notify();
  }

  setTechStage(stage) {
    this.techStage = stage;
    this.notify();
  }

  addScore(points) {
    this.score += points;
    this.notify();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    for (const listener of this.listeners) {
      listener(this);
    }
  }
}
