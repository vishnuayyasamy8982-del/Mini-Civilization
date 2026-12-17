import { GAME_CONFIG } from './config.js';

export const RESOURCE_TYPES = ['wood', 'stone', 'food', 'gold'];

/**
 * Manages settlement resources (wood, stone, food, gold) and population,
 * supporting collection, consumption, non-negative clamping, and notifications.
 */
export class ResourceManager {
  constructor(initial = GAME_CONFIG.INITIAL_RESOURCES) {
    this.listeners = new Set();
    this.notificationListeners = new Set();
    this.productionAccumulator = 0;
    this.productionRates = { wood: 0, stone: 0, food: 0, gold: 0 };
    this.reset(initial);
  }

  reset(initial = GAME_CONFIG.INITIAL_RESOURCES) {
    this.resources = {
      wood: Math.max(0, initial.wood ?? 0),
      stone: Math.max(0, initial.stone ?? 0),
      food: Math.max(0, initial.food ?? 0),
      gold: Math.max(0, initial.gold ?? 0),
      population: Math.max(0, initial.population ?? 0),
      maxPopulation: Math.max(0, initial.maxPopulation ?? 0)
    };
    this.productionAccumulator = 0;
    this.notify();
  }

  get(type) {
    return this.resources[type] ?? 0;
  }

  getAll() {
    return { ...this.resources };
  }

  canAfford(cost = {}) {
    return Object.entries(cost).every(
      ([type, amount]) => amount >= 0 && this.get(type) >= amount
    );
  }

  collect(gains = {}, label = '') {
    const parts = [];
    for (const [type, rawAmount] of Object.entries(gains)) {
      const amount = Math.max(0, Math.floor(rawAmount));
      if (amount === 0) continue;

      if (type === 'population') {
        this.resources.population = Math.min(
          this.resources.maxPopulation,
          this.resources.population + amount
        );
        parts.push(`+${amount} Pop`);
      } else if (type in this.resources) {
        this.resources[type] = Math.max(0, this.resources[type] + amount);
        parts.push(`+${amount} ${this.formatName(type)}`);
      }
    }

    if (parts.length > 0) {
      this.notify();
      const msg = label ? `${label}: ${parts.join(', ')}` : parts.join(', ');
      this.emitNotification(msg, 'gain');
    }
  }

  consume(cost = {}, label = '') {
    if (!this.canAfford(cost)) {
      this.emitNotification(
        label ? `Insufficient resources for ${label}` : 'Insufficient resources',
        'error'
      );
      return false;
    }

    const parts = [];
    for (const [type, rawAmount] of Object.entries(cost)) {
      const amount = Math.max(0, Math.floor(rawAmount));
      if (amount === 0) continue;
      if (type in this.resources) {
        this.resources[type] = Math.max(0, this.resources[type] - amount);
        parts.push(`-${amount} ${this.formatName(type)}`);
      }
    }

    if (parts.length > 0) {
      this.notify();
      const msg = label ? `${label}: ${parts.join(', ')}` : parts.join(', ');
      this.emitNotification(msg, 'spend');
    }
    return true;
  }

  // Backward-compatible aliases
  add(gains, label = '') {
    return this.collect(gains, label);
  }

  spend(cost, label = '') {
    return this.consume(cost, label);
  }

  setProductionRates(rates = {}) {
    for (const type of RESOURCE_TYPES) {
      this.productionRates[type] = Math.max(0, rates[type] ?? 0);
    }
  }

  tickProduction(dt) {
    this.productionAccumulator += dt;
    if (this.productionAccumulator < 1) return;

    const wholeSeconds = Math.floor(this.productionAccumulator);
    this.productionAccumulator -= wholeSeconds;

    const gains = {};
    for (const type of RESOURCE_TYPES) {
      const amount = this.productionRates[type] * wholeSeconds;
      if (amount > 0) gains[type] = amount;
    }

    if (Object.keys(gains).length > 0) {
      this.collect(gains);
    }
  }

  formatName(type) {
    return type.charAt(0).toUpperCase() + type.slice(1);
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  onNotification(listener) {
    this.notificationListeners.add(listener);
    return () => this.notificationListeners.delete(listener);
  }

  notify() {
    for (const listener of this.listeners) {
      listener(this.getAll());
    }
  }

  emitNotification(message, kind = 'info') {
    for (const listener of this.notificationListeners) {
      listener({ message, kind });
    }
  }
}
