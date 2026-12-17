import { GAME_CONFIG } from './config.js';

/**
 * Controllable civilization worker with smooth movement,
 * tile-based collision detection, map-bound clamping, and walking animation.
 */
export class Worker {
  constructor(map, startCol = 5, startRow = 5) {
    this.map = map;
    this.tileSize = GAME_CONFIG.CANVAS.TILE_SIZE;
    this.size = 24;
    this.speed = 160;

    // Find a safe starting position
    const safeTile = this.findSafeStart(startCol, startRow);
    this.x = safeTile.x + (this.tileSize - this.size) / 2;
    this.y = safeTile.y + (this.tileSize - this.size) / 2;

    this.target = null;
    this.isMoving = false;
    this.facing = 1; // 1 = right, -1 = left
    this.walkTime = 0;
  }

  findSafeStart(col, row) {
    if (!this.map.isBlocked(col, row)) {
      return this.map.tileToWorld(col, row);
    }
    const buildable = this.map.getBuildableTiles();
    if (buildable.length > 0) {
      return { x: buildable[0].x, y: buildable[0].y };
    }
    return { x: this.tileSize * 2, y: this.tileSize * 2 };
  }

  setMoveTarget(worldX, worldY) {
    this.target = {
      x: worldX - this.size / 2,
      y: worldY - this.size / 2
    };
  }

  update(dt, inputDir = { x: 0, y: 0 }) {
    let moveX = 0;
    let moveY = 0;

    if (inputDir.x !== 0 || inputDir.y !== 0) {
      // Keyboard movement overrides click-to-move target
      this.target = null;
      const len = Math.hypot(inputDir.x, inputDir.y);
      moveX = (inputDir.x / len) * this.speed * dt;
      moveY = (inputDir.y / len) * this.speed * dt;
    } else if (this.target) {
      const dx = this.target.x - this.x;
      const dy = this.target.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 4) {
        this.target = null;
      } else {
        const step = Math.min(dist, this.speed * dt);
        moveX = (dx / dist) * step;
        moveY = (dy / dist) * step;
      }
    }

    this.isMoving = Math.abs(moveX) > 0.01 || Math.abs(moveY) > 0.01;
    if (moveX > 0.01) this.facing = 1;
    if (moveX < -0.01) this.facing = -1;

    if (this.isMoving) {
      this.walkTime += dt * 10;
      this.tryMove(moveX, moveY);
    } else {
      this.walkTime = 0;
    }
  }

  tryMove(dx, dy) {
    const maxW = this.map.cols * this.tileSize - this.size;
    const maxH = this.map.rows * this.tileSize - this.size;

    // Axis-separated collision for smooth sliding along obstacles
    const nextX = Math.max(0, Math.min(maxW, this.x + dx));
    if (!this.map.checkRectCollision(nextX, this.y, this.size, this.size)) {
      this.x = nextX;
    }

    const nextY = Math.max(0, Math.min(maxH, this.y + dy));
    if (!this.map.checkRectCollision(this.x, nextY, this.size, this.size)) {
      this.y = nextY;
    }
  }

  render(ctx) {
    const cx = this.x + this.size / 2;
    const cy = this.y + this.size / 2;
    const bob = this.isMoving ? Math.sin(this.walkTime) * 2.5 : 0;
    const legSwing = this.isMoving ? Math.sin(this.walkTime) * 4 : 0;

    ctx.save();

    // Target indicator
    if (this.target) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(this.target.x + this.size / 2, this.target.y + this.size / 2, 7, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(cx, this.y + this.size - 2, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs (walking animation)
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 3, cy + 4);
    ctx.lineTo(cx - 3 - legSwing, this.y + this.size - 2);
    ctx.moveTo(cx + 3, cy + 4);
    ctx.lineTo(cx + 3 + legSwing, this.y + this.size - 2);
    ctx.stroke();

    // Tunic / Body
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(cx - 7, cy - 5 + bob, 14, 12, 3);
    ctx.fill();

    // Head
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(cx, cy - 9 + bob, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (facing direction)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx + this.facing * 2.2, cy - 9.5 + bob, 1.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
