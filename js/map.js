import { GAME_CONFIG } from './config.js';
import { Environment, TILE_TYPES } from './environment.js';

/**
 * Structured 2D civilization map system supporting all 5 levels,
 * tile coordinates, buildable/blocked classification, and collision detection.
 */
export class CivilizationMap {
  constructor(levelConfig) {
    this.levelId = levelConfig.id;
    this.cols = levelConfig.gridCols;
    this.rows = levelConfig.gridRows;
    this.tileSize = GAME_CONFIG.CANVAS.TILE_SIZE;

    this.environment = new Environment(this.cols, this.rows);
    this.tiles = [];
    this.hoveredTile = null;
    this.selectedTile = null;
    this.buildTileGrid();
  }

  static forLevel(levelConfig) {
    return new CivilizationMap(levelConfig);
  }

  buildTileGrid() {
    this.tiles = [];
    for (let r = 0; r < this.rows; r++) {
      const rowTiles = [];
      for (let c = 0; c < this.cols; c++) {
        const type = this.environment.getTile(c, r);
        const blocked = this.environment.isBlocked(c, r);
        const buildable = this.environment.isBuildable(c, r);
        rowTiles.push({
          col: c,
          row: r,
          x: c * this.tileSize,
          y: r * this.tileSize,
          type,
          blocked,
          buildable,
          occupied: false
        });
      }
      this.tiles.push(rowTiles);
    }
  }

  inBounds(col, row) {
    return col >= 0 && col < this.cols && row >= 0 && row < this.rows;
  }

  getTile(col, row) {
    if (!this.inBounds(col, row)) return null;
    return this.tiles[row][col];
  }

  worldToTile(worldX, worldY) {
    const col = Math.floor(worldX / this.tileSize);
    const row = Math.floor(worldY / this.tileSize);
    return { col, row };
  }

  tileToWorld(col, row) {
    return {
      x: col * this.tileSize,
      y: row * this.tileSize
    };
  }

  screenToTile(screenX, screenY, camera) {
    const world = camera.screenToWorld(screenX, screenY);
    const { col, row } = this.worldToTile(world.x, world.y);
    return this.getTile(col, row);
  }

  canBuildAt(col, row) {
    const tile = this.getTile(col, row);
    return Boolean(tile && tile.buildable && !tile.blocked && !tile.occupied);
  }

  isBlocked(col, row) {
    const tile = this.getTile(col, row);
    return !tile || tile.blocked || tile.occupied;
  }

  checkTileCollision(col, row) {
    return this.isBlocked(col, row);
  }

  checkRectCollision(x, y, width, height) {
    const startCol = Math.floor(x / this.tileSize);
    const endCol = Math.floor((x + width - 0.01) / this.tileSize);
    const startRow = Math.floor(y / this.tileSize);
    const endRow = Math.floor((y + height - 0.01) / this.tileSize);

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        if (this.isBlocked(c, r)) return true;
      }
    }
    return false;
  }

  getBuildableTiles() {
    const result = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const tile = this.tiles[r][c];
        if (tile.buildable && !tile.blocked && !tile.occupied) {
          result.push(tile);
        }
      }
    }
    return result;
  }

  getBlockedTiles() {
    const result = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const tile = this.tiles[r][c];
        if (tile.blocked) {
          result.push(tile);
        }
      }
    }
    return result;
  }

  setHoveredTile(tile) {
    this.hoveredTile = tile;
  }

  setSelectedTile(tile) {
    this.selectedTile = tile;
  }

  render(ctx, time = 0) {
    this.environment.render(ctx, time);

    // Highlight selected tile
    if (this.selectedTile) {
      const { x, y } = this.selectedTile;
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
      ctx.lineWidth = 2.5;
      ctx.fillRect(x, y, this.tileSize, this.tileSize);
      ctx.strokeRect(x + 1, y + 1, this.tileSize - 2, this.tileSize - 2);
      ctx.restore();
    }

    // Highlight hovered tile with coordinate feedback
    if (this.hoveredTile) {
      const { x, y, col, row, buildable, blocked, occupied } = this.hoveredTile;
      const canBuild = buildable && !blocked && !occupied;
      ctx.save();
      ctx.strokeStyle = canBuild ? '#4ade80' : '#f87171';
      ctx.fillStyle = canBuild ? 'rgba(74, 222, 128, 0.22)' : 'rgba(248, 113, 113, 0.22)';
      ctx.lineWidth = 2;
      ctx.fillRect(x, y, this.tileSize, this.tileSize);
      ctx.strokeRect(x + 1, y + 1, this.tileSize - 2, this.tileSize - 2);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '10px monospace';
      ctx.fillText(`${col},${row}`, x + 4, y + 12);
      ctx.restore();
    }
  }
}
