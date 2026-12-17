import { GAME_CONFIG } from './config.js';

/**
 * Manages Technology Stage 1 (Basic Civilization) unlocks,
 * research requirements, progress tracking, and Stage 2 readiness.
 */
export class TechManager {
  constructor(state, resources) {
    this.state = state;
    this.resources = resources;

    this.stage1Unlocks = new Set(['house', 'farm', 'storage', 'workshop']);
    this.stage2Unlocks = new Set(['research']);

    this.requirements = {
      house: false,
      farm: false,
      storage: false
    };
    this.stage1Completed = false;
  }

  isBuildingUnlocked(typeId) {
    if (this.stage1Unlocks.has(typeId)) return true;
    if (this.stage2Unlocks.has(typeId)) {
      return this.state.techStage.order >= 2;
    }
    return false;
  }

  recordBuildingCompleted(typeId) {
    if (typeId in this.requirements && !this.requirements[typeId]) {
      this.requirements[typeId] = true;
      this.checkStage1Completion();
    }
  }

  checkStage1Completion() {
    if (this.stage1Completed) return true;
    const allMet = Object.values(this.requirements).every(Boolean);
    if (allMet) {
      this.stage1Completed = true;
      this.state.addScore(150);
      this.resources.emitNotification(
        'Basic Civilization complete! Ready for Stage 2.',
        'gain'
      );
    }
    return this.stage1Completed;
  }

  canAdvanceToStage2() {
    return this.stage1Completed;
  }

  getProgress() {
    const total = Object.keys(this.requirements).length;
    const done = Object.values(this.requirements).filter(Boolean).length;
    return { done, total, completed: this.stage1Completed };
  }
}
