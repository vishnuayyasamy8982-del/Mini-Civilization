import { GAME_CONFIG } from './config.js';

export const TILE_TYPES = {
  GRASS: 'grass',
  WATER: 'water',
  ROAD: 'road',
  FOREST: 'forest',
  MOUNTAIN: 'mountain',
  BUILD_PLOT: 'build_plot'
};

/**
 * Generates and renders a polished 2D strategy-game environment
 * with terrain, rivers, forests, mountains, roads, buildable plots,
 * decorative elements, and collision boundaries.
 */
export class Environment {
  constructor(cols, rows) {
    this.cols = cols;
    this.rows = rows;
    this.tileSize = GAME_CONFIG.CANVAS.TILE_SIZE;
    this.grid = [];
    this.decorations = [];
    this.collisionBoxes = [];
    this.generate();
  }

  generate() {
    this.grid = Array.from({ length: this.rows }, () =>
      Array.from({ length: this.cols }, () => TILE_TYPES.GRASS)
    );
    this.decorations = [];
    this.collisionBoxes = [];

    // 1. River winding vertically across the right-center
    const riverColBase = Math.floor(this.cols * 0.68);
    for (let r = 0; r < this.rows; r++) {
      const offset = Math.round(Math.sin(r * 0.6) * 1);
      const c = Math.max(1, Math.min(this.cols - 2, riverColBase + offset));
      this.grid[r][c] = TILE_TYPES.WATER;
      if (c + 1 < this.cols) {
        this.grid[r][c + 1] = TILE_TYPES.WATER;
      }
    }

    // 2. Roads and pathways (horizontal main road + vertical branch + bridge over river)
    const roadRow = Math.floor(this.rows * 0.5);
    for (let c = 1; c < this.cols - 1; c++) {
      this.grid[roadRow][c] = TILE_TYPES.ROAD;
    }
    const branchCol = Math.floor(this.cols * 0.32);
    for (let r = 2; r < this.rows - 2; r++) {
      this.grid[r][branchCol] = TILE_TYPES.ROAD;
    }

    // 3. Mountains and rocks (top-left & bottom-right corners)
    const mountainCoords = [
      [1, 1], [2, 1], [1, 2],
      [this.cols - 2, 1], [this.cols - 3, 1], [this.cols - 2, 2],
      [1, this.rows - 2], [2, this.rows - 2]
    ];
    for (const [c, r] of mountainCoords) {
      if (this.inBounds(c, r) && this.grid[r][c] === TILE_TYPES.GRASS) {
        this.grid[r][c] = TILE_TYPES.MOUNTAIN;
      }
    }

    // 4. Trees and forests (organized clusters)
    const forestCoords = [
      [3, 1], [4, 1], [3, 2], [4, 2],
      [2, 5], [2, 6], [3, 6],
      [this.cols - 4, this.rows - 3], [this.cols - 3, this.rows - 3],
      [this.cols - 3, this.rows - 2],
      [Math.floor(this.cols * 0.5), 1], [Math.floor(this.cols * 0.5) + 1, 1]
    ];
    for (const [c, r] of forestCoords) {
      if (this.inBounds(c, r) && this.grid[r][c] === TILE_TYPES.GRASS) {
        this.grid[r][c] = TILE_TYPES.FOREST;
      }
    }

    // 5. Empty building areas (flat, clearly marked plots near roads)
    const plotCoords = [
      [branchCol - 2, roadRow - 2],
      [branchCol - 1, roadRow - 2],
      [branchCol + 1, roadRow - 2],
      [branchCol + 2, roadRow - 2],
      [branchCol - 2, roadRow + 2],
      [branchCol + 1, roadRow + 2],
      [branchCol + 2, roadRow + 2]
    ];
    for (const [c, r] of plotCoords) {
      if (this.inBounds(c, r) && this.grid[r][c] === TILE_TYPES.GRASS) {
        this.grid[r][c] = TILE_TYPES.BUILD_PLOT;
      }
    }

    // 6. Build collision boundaries & decorative elements
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const type = this.grid[r][c];
        if (
          type === TILE_TYPES.WATER ||
          type === TILE_TYPES.MOUNTAIN ||
          type === TILE_TYPES.FOREST
        ) {
          this.collisionBoxes.push({
            col: c,
            row: r,
            x: c * this.tileSize,
            y: r * this.tileSize,
            width: this.tileSize,
            height: this.tileSize,
            type
          });
        } else if (type === TILE_TYPES.GRASS) {
          const hash = (c * 37 + r * 17) % 11;
          if (hash === 0 || hash === 4) {
            this.decorations.push({ col: c, row: r, kind: 'flower', variant: hash });
          } else if (hash === 7) {
            this.decorations.push({ col: c, row: r, kind: 'bush', variant: hash });
          }
        }
      }
    }
  }

  inBounds(col, row) {
    return col >= 0 && col < this.cols && row >= 0 && row < this.rows;
  }

  getTile(col, row) {
    if (!this.inBounds(col, row)) return null;
    return this.grid[row][col];
  }

  isBlocked(col, row) {
    const tile = this.getTile(col, row);
    return (
      tile === null ||
      tile === TILE_TYPES.WATER ||
      tile === TILE_TYPES.MOUNTAIN ||
      tile === TILE_TYPES.FOREST
    );
  }

  isBuildable(col, row) {
    const tile = this.getTile(col, row);
    return tile === TILE_TYPES.BUILD_PLOT || tile === TILE_TYPES.GRASS;
  }

  getCollisionBounds() {
    return this.collisionBoxes;
  }

  render(ctx, time = 0) {
    const ts = this.tileSize;

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const x = c * ts;
        const y = r * ts;
        const type = this.grid[r][c];

        // Base grass
        const isAlt = (c + r) % 2 === 0;
        ctx.fillStyle = isAlt ? '#4d8b31' : '#559638';
        ctx.fillRect(x, y, ts, ts);

        if (type === TILE_TYPES.WATER) {
          this.drawWater(ctx, x, y, ts, time, r);
        } else if (type === TILE_TYPES.ROAD) {
          this.drawRoad(ctx, x, y, ts);
        } else if (type === TILE_TYPES.BUILD_PLOT) {
          this.drawBuildPlot(ctx, x, y, ts);
        } else if (type === TILE_TYPES.FOREST) {
          this.drawTree(ctx, x, y, ts);
        } else if (type === TILE_TYPES.MOUNTAIN) {
          this.drawMountain(ctx, x, y, ts);
        }
      }
    }

    // Decorative elements
    for (const dec of this.decorations) {
      const x = dec.col * ts;
      const y = dec.row * ts;
      if (dec.kind === 'flower') {
        this.drawFlower(ctx, x, y, ts, dec.variant);
      } else if (dec.kind === 'bush') {
        this.drawBush(ctx, x, y, ts);
      }
    }
  }

  drawWater(ctx, x, y, ts, time, row) {
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(x, y, ts, ts);

    // Subtle animated water shimmer
    const waveOffset = Math.sin(time * 2 + row * 0.8) * 4;
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 8 + waveOffset, y + ts * 0.35);
    ctx.lineTo(x + ts - 10 + waveOffset, y + ts * 0.35);
    ctx.moveTo(x + 12 - waveOffset, y + ts * 0.7);
    ctx.lineTo(x + ts - 8 - waveOffset, y + ts * 0.7);
    ctx.stroke();
  }

  drawRoad(ctx, x, y, ts) {
    ctx.fillStyle = '#b08968';
    ctx.fillRect(x + 2, y + 2, ts - 4, ts - 4);
    ctx.fillStyle = '#9c7352';
    ctx.fillRect(x + 8, y + 10, 6, 4);
    ctx.fillRect(x + ts - 16, y + ts - 14, 7, 4);
  }

  drawBuildPlot(ctx, x, y, ts) {
    ctx.fillStyle = '#74a852';
    ctx.fillRect(x + 3, y + 3, ts - 6, ts - 6);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(x + 5, y + 5, ts - 10, ts - 10);
    ctx.setLineDash([]);
  }

  drawTree(ctx, x, y, ts) {
    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x + ts * 0.52, y + ts * 0.76, ts * 0.28, ts * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Trunk
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(x + ts * 0.44, y + ts * 0.52, ts * 0.12, ts * 0.24);

    // Canopy
    ctx.fillStyle = '#1f6f3d';
    ctx.beginPath();
    ctx.arc(x + ts * 0.5, y + ts * 0.42, ts * 0.28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2e8b57';
    ctx.beginPath();
    ctx.arc(x + ts * 0.45, y + ts * 0.36, ts * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  drawMountain(ctx, x, y, ts) {
    // Shadow base
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(x + 4, y + ts - 4);
    ctx.lineTo(x + ts * 0.5, y + 6);
    ctx.lineTo(x + ts - 4, y + ts - 4);
    ctx.closePath();
    ctx.fill();

    // Sunlit face
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(x + 4, y + ts - 4);
    ctx.lineTo(x + ts * 0.5, y + 6);
    ctx.lineTo(x + ts * 0.55, y + ts - 4);
    ctx.closePath();
    ctx.fill();

    // Snow cap
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.moveTo(x + ts * 0.5, y + 6);
    ctx.lineTo(x + ts * 0.37, y + 18);
    ctx.lineTo(x + ts * 0.63, y + 18);
    ctx.closePath();
    ctx.fill();
  }

  drawFlower(ctx, x, y, ts, variant) {
    ctx.fillStyle = variant === 0 ? '#facc15' : '#f472b6';
    ctx.beginPath();
    ctx.arc(x + ts * 0.3, y + ts * 0.35, 3, 0, Math.PI * 2);
    ctx.arc(x + ts * 0.7, y + ts * 0.65, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBush(ctx, x, y, ts) {
    ctx.fillStyle = '#2d6a4f';
    ctx.beginPath();
    ctx.arc(x + ts * 0.5, y + ts * 0.6, 6, 0, Math.PI * 2);
    ctx.arc(x + ts * 0.4, y + ts * 0.62, 4.5, 0, Math.PI * 2);
    ctx.arc(x + ts * 0.6, y + ts * 0.62, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
