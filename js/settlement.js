import { GAME_CONFIG } from './config.js';

/**
 * Manages the player's civilization settlement, central Town Hall,
 * expansion, health, development progress, and technology stage progression.
 */
export class Settlement {
  constructor(map, resources, state, tech = null) {
    this.map = map;
    this.resources = resources;
    this.state = state;
    this.tech = tech;
    this.tileSize = GAME_CONFIG.CANVAS.TILE_SIZE;

    this.established = false;
    this.townHall = null;
    this.level = 1;
    this.radiusTiles = 2;
    this.health = 100;
    this.maxHealth = 100;
    this.progress = 0; // 0 to 100
    this.upgradeAnimTimer = 0;
  }

  establish(col, row) {
    if (this.established) return false;
    if (!this.map.canBuildAt(col, row)) {
      this.resources.emitNotification('Cannot establish Town Hall here', 'error');
      return false;
    }

    const tile = this.map.getTile(col, row);
    tile.occupied = true;

    this.townHall = {
      col,
      row,
      x: tile.x,
      y: tile.y
    };
    this.established = true;
    this.level = 1;
    this.radiusTiles = 2;
    this.health = 100;
    this.maxHealth = 100;
    this.progress = 20;

    this.state.addScore(100);
    this.resources.emitNotification('Settlement established! Town Hall built.', 'gain');
    return true;
  }

  expand() {
    if (!this.established) {
      this.resources.emitNotification('Establish a Town Hall first', 'error');
      return false;
    }

    const cost = { wood: 40 * this.level, stone: 25 * this.level };
    if (!this.resources.consume(cost, 'Expand Settlement')) {
      return false;
    }

    this.level += 1;
    this.radiusTiles += 1;
    this.maxHealth += 50;
    this.health = this.maxHealth;
    this.progress = Math.min(100, this.progress + 30);
    this.resources.resources.maxPopulation += 5;
    this.resources.notify();

    this.state.addScore(150);
    this.resources.emitNotification(`Settlement expanded to Level ${this.level}!`, 'gain');
    return true;
  }

  advanceTechStage() {
    if (!this.established) {
      this.resources.emitNotification('Establish a Town Hall first', 'error');
      return false;
    }
    if (this.tech && !this.tech.canAdvanceToStage2()) {
      this.resources.emitNotification('Complete Basic Civilization (House, Farm, Storage) first', 'error');
      return false;
    }
    if (this.state.techStage.id === GAME_CONFIG.TECH_STAGES.BRONZE_AGE.id) {
      this.resources.emitNotification('Already in Bronze Age', 'info');
      return false;
    }

    const cost = { wood: 60, stone: 50, gold: 20 };
    if (!this.resources.consume(cost, 'Advance to Bronze Age')) {
      return false;
    }

    this.state.setTechStage(GAME_CONFIG.TECH_STAGES.BRONZE_AGE);
    this.progress = 100;
    this.maxHealth += 100;
    this.health = this.maxHealth;
    this.upgradeAnimTimer = 2.0;
    this.state.addScore(300);
    this.resources.emitNotification('Advanced to Advanced Civilization!', 'gain');
    return true;
  }

  update(dt) {
    if (this.upgradeAnimTimer > 0) {
      this.upgradeAnimTimer = Math.max(0, this.upgradeAnimTimer - dt);
    }
  }

  damage(amount) {
    if (!this.established) return;
    this.health = Math.max(0, this.health - amount);
  }

  repair(amount) {
    if (!this.established) return;
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  getInfo() {
    return {
      established: this.established,
      level: this.level,
      health: this.health,
      maxHealth: this.maxHealth,
      progress: this.progress,
      techStage: this.state.techStage.name
    };
  }

  render(ctx) {
    if (!this.established || !this.townHall) return;

    const { x, y } = this.townHall;
    const ts = this.tileSize;
    const cx = x + ts / 2;
    const cy = y + ts / 2;
    const isBronze = this.state.techStage.id === GAME_CONFIG.TECH_STAGES.BRONZE_AGE.id;

    ctx.save();

    // Territory / expansion ring
    ctx.strokeStyle = isBronze ? 'rgba(250, 204, 21, 0.35)' : 'rgba(56, 189, 248, 0.3)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, this.radiusTiles * ts, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Technology upgrade animation burst
    if (this.upgradeAnimTimer > 0) {
      const t = 1 - this.upgradeAnimTimer / 2.0;
      ctx.strokeStyle = `rgba(250, 204, 21, ${1 - t})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, ts * (0.8 + t * 2.2), 0, Math.PI * 2);
      ctx.stroke();
    }

    // Town Hall base
    ctx.fillStyle = isBronze ? '#92400e' : '#78350f';
    ctx.fillRect(x + 4, y + 10, ts - 8, ts - 14);

    // Roof
    ctx.fillStyle = isBronze ? '#eab308' : '#b45309';
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 12);
    ctx.lineTo(cx, y + 2);
    ctx.lineTo(x + ts - 2, y + 12);
    ctx.closePath();
    ctx.fill();

    // Door
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx - 4, y + ts - 14, 8, 10);

    // Health bar above Town Hall
    const barW = ts - 8;
    const barH = 5;
    const hpRatio = this.health / this.maxHealth;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 4, y - 8, barW, barH);
    ctx.fillStyle = hpRatio > 0.5 ? '#4ade80' : hpRatio > 0.25 ? '#facc15' : '#f87171';
    ctx.fillRect(x + 4, y - 8, barW * hpRatio, barH);

    // Settlement level badge
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(x + ts - 6, y + ts - 6, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`L${this.level}`, x + ts - 6, y + ts - 6);

    ctx.restore();
  }
}
