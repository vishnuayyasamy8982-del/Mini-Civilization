import { GAME_CONFIG } from './config.js';
import { TILE_TYPES } from './environment.js';

/**
 * Manages resource nodes (wood, stone, food), collection limits,
 * gathering progress, animations, and floating feedback.
 */
export class GatheringManager {
  constructor(map, resources, state) {
    this.map = map;
    this.resources = resources;
    this.state = state;
    this.tileSize = GAME_CONFIG.CANVAS.TILE_SIZE;

    this.nodes = [];
    this.activeGather = null; // { node, progress, duration }
    this.floatingTexts = [];
    this.initNodes();
  }

  initNodes() {
    this.nodes = [];
    for (let r = 0; r < this.map.rows; r++) {
      for (let c = 0; c < this.map.cols; c++) {
        const tile = this.map.getTile(c, r);
        if (!tile) continue;

        if (tile.type === TILE_TYPES.FOREST) {
          this.nodes.push({
            col: c,
            row: r,
            x: tile.x,
            y: tile.y,
            resource: 'wood',
            remaining: 60,
            max: 60,
            yieldPerGather: 12
          });
        } else if (tile.type === TILE_TYPES.MOUNTAIN) {
          this.nodes.push({
            col: c,
            row: r,
            x: tile.x,
            y: tile.y,
            resource: 'stone',
            remaining: 50,
            max: 50,
            yieldPerGather: 10
          });
        } else if (tile.type === TILE_TYPES.GRASS && (c * 13 + r * 7) % 19 === 0) {
          // Berry/forage patches on grass
          this.nodes.push({
            col: c,
            row: r,
            x: tile.x,
            y: tile.y,
            resource: 'food',
            remaining: 45,
            max: 45,
            yieldPerGather: 10
          });
        }
      }
    }
  }

  findNearestNode(workerX, workerY, maxDistTiles = 1.6) {
    const maxDist = maxDistTiles * this.tileSize;
    let best = null;
    let bestDist = Infinity;

    for (const node of this.nodes) {
      if (node.remaining <= 0) continue;
      const nx = node.x + this.tileSize / 2;
      const ny = node.y + this.tileSize / 2;
      const d = Math.hypot(nx - workerX, ny - workerY);
      if (d <= maxDist && d < bestDist) {
        best = node;
        bestDist = d;
      }
    }
    return best;
  }

  startGatherNearWorker(worker) {
    if (this.activeGather) return false;
    const cx = worker.x + worker.size / 2;
    const cy = worker.y + worker.size / 2;
    const node = this.findNearestNode(cx, cy);

    if (!node) {
      this.resources.emitNotification('Move closer to a Forest, Mountain, or Berry patch', 'error');
      return false;
    }

    this.activeGather = {
      node,
      progress: 0,
      duration: 1.2
    };
    return true;
  }

  update(dt) {
    if (this.activeGather) {
      this.activeGather.progress += dt / this.activeGather.duration;
      if (this.activeGather.progress >= 1) {
        const { node } = this.activeGather;
        const amount = Math.min(node.yieldPerGather, node.remaining);
        node.remaining -= amount;

        this.resources.collect({ [node.resource]: amount }, 'Gathered');
        this.state.addScore(amount * 2);

        this.floatingTexts.push({
          x: node.x + this.tileSize / 2,
          y: node.y + 8,
          text: `+${amount} ${node.resource.toUpperCase()}`,
          life: 1.2
        });

        this.activeGather = null;
      }
    }

    for (const ft of this.floatingTexts) {
      ft.y -= 24 * dt;
      ft.life -= dt;
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);
  }

  render(ctx, time = 0) {
    const ts = this.tileSize;
    ctx.save();

    // Render food berry patches & node capacity indicators
    for (const node of this.nodes) {
      if (node.resource === 'food' && node.remaining > 0) {
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(node.x + ts * 0.38, node.y + ts * 0.45, 3.5, 0, Math.PI * 2);
        ctx.arc(node.x + ts * 0.58, node.y + ts * 0.52, 3.5, 0, Math.PI * 2);
        ctx.arc(node.x + ts * 0.48, node.y + ts * 0.62, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Active gathering progress bar & pulse
    if (this.activeGather) {
      const { node, progress } = this.activeGather;
      const pulse = 0.5 + 0.5 * Math.sin(time * 12);
      ctx.strokeStyle = `rgba(74, 222, 128, ${0.5 + pulse * 0.5})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(node.x + 2, node.y + 2, ts - 4, ts - 4);

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(node.x + 6, node.y - 8, ts - 12, 5);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(node.x + 6, node.y - 8, (ts - 12) * progress, 5);
    }

    // Floating resource feedback text
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life));
      ctx.fillStyle = '#0f172a';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = '#4ade80';
      ctx.fillText(ft.text, ft.x, ft.y);
    }

    ctx.restore();
  }
}
