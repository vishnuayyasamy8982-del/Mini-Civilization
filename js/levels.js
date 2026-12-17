/**
 * Level definitions and management structure prepared for 5 playable levels.
 */
export const LEVEL_DEFINITIONS = [
  {
    id: 1,
    name: 'Level 1: First Settlement',
    gridCols: 16,
    gridRows: 10,
    timeLimitSeconds: 300,
    targetScore: 500
  },
  {
    id: 2,
    name: 'Level 2: River Valley',
    gridCols: 18,
    gridRows: 11,
    timeLimitSeconds: 360,
    targetScore: 900
  },
  {
    id: 3,
    name: 'Level 3: Rocky Highlands',
    gridCols: 20,
    gridRows: 12,
    timeLimitSeconds: 420,
    targetScore: 1400
  },
  {
    id: 4,
    name: 'Level 4: Bronze Frontier',
    gridCols: 22,
    gridRows: 13,
    timeLimitSeconds: 480,
    targetScore: 2000
  },
  {
    id: 5,
    name: 'Level 5: Imperial Stronghold',
    gridCols: 24,
    gridRows: 14,
    timeLimitSeconds: 540,
    targetScore: 2800
  }
];

export class LevelManager {
  constructor() {
    this.levels = LEVEL_DEFINITIONS;
    this.activeLevelIndex = 0;
  }

  getCurrentLevel() {
    return this.levels[this.activeLevelIndex];
  }

  loadLevel(levelNumber) {
    const index = levelNumber - 1;
    if (index < 0 || index >= this.levels.length) {
      throw new Error(`Invalid level number: ${levelNumber}`);
    }
    this.activeLevelIndex = index;
    return this.getCurrentLevel();
  }

  getTotalLevels() {
    return this.levels.length;
  }
}
