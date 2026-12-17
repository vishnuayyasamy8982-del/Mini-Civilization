/**
 * Global game configuration for Mini Civilization.
 */
export const GAME_CONFIG = {
  TITLE: 'Mini Civilization',
  PROJECT_ID: 'G0083',
  VERSION: '0.1.0',

  CANVAS: {
    BACKGROUND_COLOR: '#1e293b',
    GRID_COLOR: 'rgba(148, 163, 184, 0.12)',
    TILE_SIZE: 48
  },

  TECH_STAGES: {
    STONE_AGE: { id: 'basic_civilization', name: 'Basic Civilization', order: 1 },
    BRONZE_AGE: { id: 'advanced_civilization', name: 'Advanced Civilization', order: 2 }
  },

  INITIAL_RESOURCES: {
    wood: 100,
    stone: 60,
    food: 80,
    gold: 25,
    population: 5,
    maxPopulation: 10
  },

  TOTAL_LEVELS: 5
};
