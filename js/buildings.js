import { GAME_CONFIG } from './config.js';

export const BUILDING_TYPES = {
  house: {
    id: 'house',
    name: 'Small House',
    cost: { wood: 25, stone: 10 },
    buildTime: 1.5,
    popBonus: 4,
    production: {},
    score: 50,
    color: '#d97706'
  },
  farm: {
    id: 'farm',
    name: 'Farm',
    cost: { wood: 20, stone: 5 },
    buildTime: 1.5,
    popBonus: 0,
    production: { food: 2 },
    score: 60,
    color: '#65a30d'
  },
  storage: {
    id: 'storage',
    name: 'Storage',
    cost: { wood: 30, stone: 20 },
    buildTime: 1.8,
    popBonus: 0,
    production: { wood: 1, stone: 1 },
    score: 70,
    color: '#78716c'
  },
  workshop: {
    id: 'workshop',
    name: 'Workshop',
    cost: { wood: 40, stone: 25 },
    buildTime: 2.0,
    popBonus: 0,
    production: { wood: 1, gold: 1 },
    score: 90,
    color: '#0284c7'
  },
  research: {
    id: 'research',
    name: 'Research Centre',
    cost: { wood: 45, stone: 35, gold: 15 },
    buildTime: 2.2,
    popBonus: 0,
    production: { gold: 2 },
    score: 120,
    color: '#7c3aed'
  }
};

/**
 * Manages building selection, placement validation, construction animations,
 * resource production, and rendering.
 */
export class BuildingManager {
  constructor(map, resources, state, tech = null) {
    this.map = map;
    this.resources = resources;
    this.state = state;
    this.tech = tech;
    this.tileSize = GAME_CONFIG.CANVAS.TILE_SIZE;

    this.selectedType = null;
    this.buildings = [];
  }

  selectBuildingType(typeId) {
    if (this.tech && !this.tech.isBuildingUnlocked(typeId)) {
      this.resources.emitNotification('Unlock Stage 2 to build this!', 'error');
      return this.selectedType;
    }
    this.selectedType = this.selectedType === typeId ? null : typeId;
    return this.selectedType;
  }

  placeSelected(col, row) {
    if (!this.selectedType) return false;
    const def = BUILDING_TYPES[this.selectedType];
    if (!def) return false;

    if (!this.map.canBuildAt(col, row)) {
      this.resources.emitNotification('Cannot build on this tile', 'error');
      return false;
    }

    if (!this.resources.consume(def.cost, def.name)) {
      return false;
    }

    const tile = this.map.getTile(col, row);
    tile.occupied = true;

    this.buildings.push({
      type: def.id,
      def,
      col,
      row,
      x: tile.x,
      y: tile.y,
      level: 1,
      progress: 0,
      completed: false
    });

    this.resources.emitNotification(`Constructing ${def.name}...`, 'info');
    return true;
  }

  update(dt) {
    let completedAny = false;

    for (const b of this.buildings) {
      if (b.completed) continue;
      b.progress += dt / b.def.buildTime;
      if (b.progress >= 1) {
        b.progress = 1;
        b.completed = true;
        completedAny = true;

        if (b.def.popBonus > 0) {
          this.resources.resources.maxPopulation += b.def.popBonus;
          this.resources.notify();
        }
        this.state.addScore(b.def.score);
        this.tech?.recordBuildingCompleted(b.type);
        this.resources.emitNotification(`${b.def.name} completed!`, 'gain');
      }
    }

    if (completedAny) {
      this.syncProductionRates();
    }
  }

  upgradeAt(col, row) {
    const b = this.buildings.find((item) => item.col === col && item.row === row && item.completed);
    if (!b) return false;
    if (b.level >= 2) {
      this.resources.emitNotification(`${b.def.name} is already max level`, 'info');
      return false;
    }
    const cost = { wood: 30, stone: 20, gold: 10 };
    if (!this.resources.consume(cost, `Upgrade ${b.def.name}`)) return false;
    b.level += 1;
    this.state.addScore(80);
    this.syncProductionRates();
    this.resources.emitNotification(`${b.def.name} upgraded to Level ${b.level}!`, 'gain');
    return true;
  }

  syncProductionRates() {
    const multiplier = this.state.techStage.order >= 2 ? 1.5 : 1;
    const totals = { wood: 0, stone: 0, food: 0, gold: 0 };
    for (const b of this.buildings) {
      if (!b.completed) continue;
      for (const [res, amt] of Object.entries(b.def.production)) {
        totals[res] += Math.round(amt * b.level * multiplier);
      }
    }
    this.resources.setProductionRates(totals);
  }

  render(ctx, time = 0) {
    const ts = this.tileSize;

    for (const b of this.buildings) {
      const { x, y, def, completed, progress } = b;
      ctx.save();

      if (!completed) {
        // Construction animation: pulsing scaffolding + progress bar
        const pulse = 0.5 + 0.5 * Math.sin(time * 8);
        ctx.fillStyle = `rgba(250, 204, 21, ${0.2 + pulse * 0.2})`;
        ctx.fillRect(x + 4, y + 4, ts - 8, ts - 8);

        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(x + 5, y + 5, ts - 10, ts - 10);
        ctx.setLineDash([]);

        // Progress bar
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + 6, y + ts - 10, ts - 12, 5);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(x + 6, y + ts - 10, (ts - 12) * progress, 5);
      } else {
        // Completed building
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.fillRect(x + 7, y + 9, ts - 12, ts - 12);

        ctx.fillStyle = def.color;
        ctx.fillRect(x + 5, y + 7, ts - 10, ts - 12);

        // Roof / accent
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.fillRect(x + 5, y + 7, ts - 10, 6);

        // Label
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(def.name.split(' ')[0], x + ts / 2, y + ts / 2 + 4);
      }

      ctx.restore();
    }
  }
}
