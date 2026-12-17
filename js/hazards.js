import { GAME_CONFIG } from './config.js';

export const OBSTACLE_TYPES = {
  STORM: { id: 'storm', color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.28)', speed: 60, radius: 15 },
  ROCKSLIDE: { id: 'rockslide', color: '#94a3b8', glow: 'rgba(148, 163, 184, 0.28)', speed: 45, radius: 16 },
  RAIDER: { id: 'raider', color: '#ef4444', glow: 'rgba(239, 68, 68, 0.28)', speed: 80, radius: 14 }
};

const LEVEL_OBSTACLE_CONFIG = {
  1: [],
  2: ['STORM', 'ROCKSLIDE'],
  3: ['STORM', 'ROCKSLIDE', 'RAIDER'],
  4: ['STORM', 'ROCKSLIDE', 'RAIDER', 'STORM'],
  5: ['STORM', 'ROCKSLIDE', 'RAIDER', 'RAIDER', 'ROCKSLIDE']
};

/**
 * Manages dynamic moving obstacles, environmental hazards,
 * level-specific obstacle configurations, and collision detection.
 */
export class HazardManager {
  constructor(map, settlement, resources) {
    this.map = map;
    this.settlement = settlement;
    this.resources = resources;
    this.tileSize = GAME_CONFIG.CANVAS.TILE_SIZE;
    this.hazards = [];
    this.dangerZones = [];
    this.damageCooldown = 0;
    this.eventTimer = 25;
  }

  spawnForLevel(levelId) {
    this.hazards = [];
    this.dangerZones = [];
    this.eventTimer = Math.max(15, 35 - levelId * 4);

    // Spawn environmental danger zones for Level 2+
    const zoneCount = Math.max(0, levelId - 1);
    for (let z = 0; z < zoneCount; z++) {
      this.dangerZones.push({
        x: ((2 + z * 4) % Math.max(4, this.map.cols - 2)) * this.tileSize,
        y: ((3 + z * 3) % Math.max(4, this.map.rows - 2)) * this.tileSize,
        radius: this.tileSize * 0.85
      });
    }

    const types = LEVEL_OBSTACLE_CONFIG[levelId] || [];
    types.forEach((typeKey, i) => {
      const def = OBSTACLE_TYPES[typeKey] || OBSTACLE_TYPES.STORM;
      const dirX = i % 2 === 0 ? 1 : -1;
      const dirY = i % 3 === 0 ? 1 : -1;
      this.hazards.push({
        type: def.id,
        def,
        x: ((3 + i * 3) % Math.max(4, this.map.cols - 2)) * this.tileSize,
        y: ((2 + i * 2) % Math.max(4, this.map.rows - 2)) * this.tileSize,
        vx: def.speed * dirX,
        vy: def.speed * 0.7 * dirY,
        radius: def.radius
      });
    });
  }

  isTileBlockedByObstacle(col, row) {
    const tx = col * this.tileSize + this.tileSize / 2;
    const ty = row * this.tileSize + this.tileSize / 2;
    return this.hazards.some((h) => Math.hypot(h.x - tx, h.y - ty) < this.tileSize * 0.75);
  }

  update(dt, worker) {
    if (this.damageCooldown > 0) {
      this.damageCooldown = Math.max(0, this.damageCooldown - dt);
    }

    // Periodic resource-threatening event (fair, capped)
    this.eventTimer -= dt;
    if (this.eventTimer <= 0) {
      this.eventTimer = 30;
      if (this.hazards.length > 0 && this.resources.get('food') > 15) {
        this.resources.consume({ food: 5 }, 'Storm Spoilage');
      }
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

      // Collision with Town Hall
      if (this.settlement.established && this.settlement.townHall && this.damageCooldown === 0) {
        const thX = this.settlement.townHall.x + this.tileSize / 2;
        const thY = this.settlement.townHall.y + this.tileSize / 2;
        if (Math.hypot(h.x - thX, h.y - thY) < h.radius + 16) {
          this.settlement.damage(10);
          this.damageCooldown = 2.0;
          this.resources.emitNotification(`${h.type.toUpperCase()} hit Town Hall! (-10 HP)`, 'error');
        }
      }

      // Collision with Worker
      if (worker && this.damageCooldown === 0) {
        const wx = worker.x + worker.size / 2;
        const wy = worker.y + worker.size / 2;
        if (Math.hypot(h.x - wx, h.y - wy) < h.radius + worker.size / 2) {
          this.damageCooldown = 1.5;
          this.resources.emitNotification(`Avoid ${h.type} obstacle!`, 'error');
        }
      }
    }
  }

  render(ctx, time = 0) {
    ctx.save();

    // Render environmental danger zones with warning indicators
    for (const dz of this.dangerZones) {
      const pulse = 0.75 + 0.25 * Math.sin(time * 4);
      ctx.fillStyle = `rgba(245, 158, 11, ${0.14 * pulse})`;
      ctx.beginPath();
      ctx.arc(dz.x, dz.y, dz.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(245, 158, 11, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', dz.x, dz.y);
    }

    for (const h of this.hazards) {
      const pulse = 1 + 0.12 * Math.sin(time * 6);
      ctx.fillStyle = h.def.glow;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius * 1.4 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = h.def.color;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius * 0.75, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }
}
