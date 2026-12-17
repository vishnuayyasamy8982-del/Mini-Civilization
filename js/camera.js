/**
 * Camera and viewport system for consistent world-to-screen coordinates,
 * smooth panning/zooming, and HiDPI support.
 */
export class Camera {
  constructor(worldWidth, worldHeight) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;

    this.x = worldWidth / 2;
    this.y = worldHeight / 2;
    this.targetX = this.x;
    this.targetY = this.y;

    this.zoom = 1;
    this.targetZoom = 1;
    this.minZoom = 0.5;
    this.maxZoom = 2.0;

    this.viewportWidth = 800;
    this.viewportHeight = 600;
    this.smoothing = 10;
  }

  setViewport(width, height) {
    this.viewportWidth = Math.max(1, width);
    this.viewportHeight = Math.max(1, height);
    this.clampTarget();
  }

  setWorldSize(width, height) {
    this.worldWidth = width;
    this.worldHeight = height;
    this.x = width / 2;
    this.y = height / 2;
    this.targetX = this.x;
    this.targetY = this.y;
    this.clampTarget();
  }

  pan(dx, dy) {
    this.targetX += dx / this.zoom;
    this.targetY += dy / this.zoom;
    this.clampTarget();
  }

  zoomBy(factor) {
    this.targetZoom = Math.max(
      this.minZoom,
      Math.min(this.maxZoom, this.targetZoom * factor)
    );
    this.clampTarget();
  }

  clampTarget() {
    const halfW = this.viewportWidth / (2 * this.targetZoom);
    const halfH = this.viewportHeight / (2 * this.targetZoom);

    if (this.worldWidth <= halfW * 2) {
      this.targetX = this.worldWidth / 2;
    } else {
      this.targetX = Math.max(halfW, Math.min(this.worldWidth - halfW, this.targetX));
    }

    if (this.worldHeight <= halfH * 2) {
      this.targetY = this.worldHeight / 2;
    } else {
      this.targetY = Math.max(halfH, Math.min(this.worldHeight - halfH, this.targetY));
    }
  }

  update(dt) {
    const t = Math.min(1, this.smoothing * dt);
    this.x += (this.targetX - this.x) * t;
    this.y += (this.targetY - this.y) * t;
    this.zoom += (this.targetZoom - this.zoom) * t;
  }

  applyTransform(ctx) {
    ctx.translate(this.viewportWidth / 2, this.viewportHeight / 2);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.x, -this.y);
  }

  screenToWorld(screenX, screenY) {
    return {
      x: (screenX - this.viewportWidth / 2) / this.zoom + this.x,
      y: (screenY - this.viewportHeight / 2) / this.zoom + this.y
    };
  }

  worldToScreen(worldX, worldY) {
    return {
      x: (worldX - this.x) * this.zoom + this.viewportWidth / 2,
      y: (worldY - this.y) * this.zoom + this.viewportHeight / 2
    };
  }
}
