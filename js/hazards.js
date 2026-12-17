import { GAME_CONFIG } from './config.js';

/**
 * Manages moving environmental hazards (e.g., storms/rockslides)
 * that patrol the map and damage the settlement or worker on contact.
 */
export class HazardManager {
  constructor(map, settlement, resources) {
    this.map = map;
    this.settlement = settlement;
    this.resources = resources;
    this.tileSize = GAME_CONFIG.CANVAS.TILE_SIZE;
    this.hazards = [];
    this.damageCooldown = 0;
  }

  spawnForLevel(levelId) {
    this.hazards = [];
    const count = Math.max(0, levelId - 1); // 0 in Level 1, 1+ in Level 2+
    for (let i = 0; i < count; i++) {
      this.hazards.push({
        x: (4 + i * 4) * this.tileSize,
        y: (3 + i * 2) * this.tileSize,
        vx: 55 + i * 15,
        vy: 35 + i * 10,
        radius: 14
      });
    }
  }

  update(dt, worker) {
    if (this.damageCooldown > 0) {
      this.damageCooldown = Math.max(0, this.damageCooldown - dt);
    }

    const maxW = this.map.cols * this.tileSize;
    const maxH = this.map.rows * this.tileSize;

    for (const h of this.hazards) {
      h.x += h.vx * dt;
      h.y += h.vy * dt;

      if (h.x < h.radius || h.x > maxW - h.radius) {
        h.vx *= -1;
        h.x = Math.max(h.radius, Math.min(maxW - h.radius, h.x));
      }
      if (h.y < h.radius || h.y > maxH - h.radius) {
        h.vy *= -1;
        h.y = Math.max(h.radius, Math.min(maxH - h.radius, h.y));
      }

      // Check collision with Town Hall
      if (this.settlement.established && this.settlement.townHall && this.damageCooldown === 0) {
        const thX = this.settlement.townHall.x + this.tileSize / 2;
        const thY = this.settlement.townHall.y + this.tileSize / 2;
        if (Math.hypot(h.x - thX, h.y - thY) < h.radius + 16) {
          this.settlement.damage(10);
          this.damageCooldown = 2.0;
          this.resources.emitNotification('Hazard hit Town Hall! (-10 HP)', 'error');
        }
      }

      // Check collision with Worker
      if (worker && this.damageCooldown === 0) {
        const wx = worker.x + worker.size / 2;
        const wy = worker.y + worker.size / 2;
        if (Math.hypot(h.x - wx, h.y - wy) < h.radius + worker.size / 2) {
          this.damageCooldown = 1.5;
          this.resources.emitNotification('Watch out for moving hazards!', 'error');
        }
      }
    }
  }

  render(ctx, time = 0) {
    ctx.save();
    for (const h of this.hazards) {
      const pulse = 1 + 0.12 * Math.sin(time * 6);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius * 1.4 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius * 0.75, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }
}
