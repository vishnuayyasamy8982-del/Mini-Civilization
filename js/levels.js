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
    targetScore: 500,
    objectives: { houses: 1, farms: 1, storage: 0, research: 0 }
  },
  {
    id: 2,
    name: 'Level 2: Expanding Civilization',
    gridCols: 18,
    gridRows: 11,
    timeLimitSeconds: 360,
    targetScore: 900,
    objectives: { houses: 2, farms: 2, storage: 0, research: 0 }
  },
  {
    id: 3,
    name: 'Level 3: The Growing Kingdom',
    gridCols: 20,
    gridRows: 12,
    timeLimitSeconds: 420,
    targetScore: 1400,
    objectives: { houses: 2, farms: 2, storage: 1, research: 1 }
  },
  {
    id: 4,
    name: 'Level 4: Age of Technology',
    gridCols: 22,
    gridRows: 13,
    timeLimitSeconds: 480,
    targetScore: 2000,
    objectives: { houses: 3, farms: 3, storage: 2, research: 1 }
  },
  {
    id: 5,
    name: 'Level 5: The Ultimate Civilization',
    gridCols: 24,
    gridRows: 14,
    timeLimitSeconds: 540,
    targetScore: 2800,
    requireStage2: true,
    objectives: { houses: 4, farms: 3, storage: 2, research: 2 }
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
