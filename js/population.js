/**
 * Manages civilization population, housing capacity, food consumption,
 * population growth, and worker availability.
 */
export class PopulationManager {
  constructor(resources, settlement, state) {
    this.resources = resources;
    this.settlement = settlement;
    this.state = state;

    this.assignedWorkers = 0;
    this.foodTimer = 0;
    this.growthTimer = 0;
  }

  getPopulation() {
    return this.resources.get('population');
  }

  getMaxPopulation() {
    return this.resources.get('maxPopulation');
  }

  getAvailableWorkers() {
    return Math.max(0, this.getPopulation() - this.assignedWorkers);
  }

  assignWorker() {
    if (this.getAvailableWorkers() <= 0) {
      this.resources.emitNotification('No available workers! Build Small Houses.', 'error');
      return false;
    }
    this.assignedWorkers += 1;
    this.resources.notify();
    return true;
  }

  releaseWorker() {
    this.assignedWorkers = Math.max(0, this.assignedWorkers - 1);
    this.resources.notify();
  }

  update(dt) {
    const pop = this.getPopulation();
    const maxPop = this.getMaxPopulation();

    // Periodic food consumption (every 5 seconds)
    this.foodTimer += dt;
    if (this.foodTimer >= 5) {
      this.foodTimer -= 5;
      const foodNeeded = Math.max(1, Math.floor(pop * 0.5));
      if (this.resources.get('food') >= foodNeeded) {
        this.resources.consume({ food: foodNeeded });
      } else if (this.resources.get('food') > 0) {
        this.resources.consume({ food: this.resources.get('food') });
      }
    }

    // Population growth when food is available and below housing cap
    if (pop < maxPop && this.resources.get('food') > 10) {
      this.growthTimer += dt;
      if (this.growthTimer >= 6) {
        this.growthTimer -= 6;
        this.resources.collect({ population: 1 }, 'Population');
        this.state.addScore(15);
      }
    } else {
      this.growthTimer = 0;
    }
  }

  getStats() {
    return {
      population: this.getPopulation(),
      maxPopulation: this.getMaxPopulation(),
      availableWorkers: this.getAvailableWorkers(),
      assignedWorkers: this.assignedWorkers
    };
  }
}
