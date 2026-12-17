import { GAME_CONFIG } from './config.js';

/**
 * Manages settlement resources and population capacity.
 */
export class ResourceManager {
  constructor(initial = GAME_CONFIG.INITIAL_RESOURCES) {
    this.reset(initial);
  }

  reset(initial = GAME_CONFIG.INITIAL_RESOURCES) {
    this.resources = {
      wood: initial.wood,
      stone: initial.stone,
      food: initial.food,
      gold: initial.gold,
      population: initial.population,
      maxPopulation: initial.maxPopulation
    };
  }

  get(type) {
    return this.resources[type] ?? 0;
  }

  getAll() {
    return { ...this.resources };
  }

  canAfford(cost = {}) {
    return Object.entries(cost).every(([type, amount]) => this.get(type) >= amount);
  }

  spend(cost = {}) {
    if (!this.canAfford(cost)) return false;
    for (const [type, amount] of Object.entries(cost)) {
      this.resources[type] -= amount;
    }
    return true;
  }

  add(gains = {}) {
    for (const [type, amount] of Object.entries(gains)) {
      if (type === 'population') {
        this.resources.population = Math.min(
          this.resources.maxPopulation,
          this.resources.population + amount
        );
      } else if (type in this.resources) {
        this.resources[type] += amount;
      }
    }
  }
}
