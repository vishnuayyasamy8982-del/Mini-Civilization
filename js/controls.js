/**
 * Unified keyboard, mouse, and touch input controller for Mini Civilization.
 */
export class InputController {
  constructor(canvas, camera, map, callbacks = {}) {
    this.canvas = canvas;
    this.camera = camera;
    this.map = map;
    this.callbacks = callbacks;

    this.keys = new Set();
    this.isDragging = false;
    this.dragDistance = 0;
    this.lastPointer = { x: 0, y: 0 };

    this.bindEvents();
  }

  bindEvents() {
    window.addEventListener('keydown', (e) => this.handleKeyDown(e));
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));

    this.canvas.addEventListener('pointerdown', (e) => this.handlePointerDown(e));
    this.canvas.addEventListener('pointermove', (e) => this.handlePointerMove(e));
    this.canvas.addEventListener('pointerup', (e) => this.handlePointerUp(e));
    this.canvas.addEventListener('pointercancel', (e) => this.handlePointerUp(e));

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.1 : 0.9;
        this.camera.zoomBy(factor);
      },
      { passive: false }
    );
  }

  handleKeyDown(e) {
    const key = e.key.toLowerCase();
    this.keys.add(key);

    if (key === '=' || key === '+') {
      this.camera.zoomBy(1.12);
    } else if (key === '-' || key === '_') {
      this.camera.zoomBy(0.88);
    } else if (key === ' ') {
      e.preventDefault();
      this.callbacks.onTogglePause?.();
    } else if (key === 'escape') {
      this.map.setSelectedTile(null);
      this.callbacks.onCancel?.();
    } else if (key === 'e') {
      this.callbacks.onGather?.();
    } else if (key >= '1' && key <= '5') {
      this.callbacks.onQuickSlot?.(Number(key));
    }
  }

  handlePointerDown(e) {
    this.isDragging = true;
    this.dragDistance = 0;
    this.lastPointer = { x: e.clientX, y: e.clientY };
    this.canvas.setPointerCapture(e.pointerId);
  }

  handlePointerMove(e) {
    const hovered = this.map.screenToTile(e.clientX, e.clientY, this.camera);
    this.map.setHoveredTile(hovered);

    if (!this.isDragging) return;
    const dx = this.lastPointer.x - e.clientX;
    const dy = this.lastPointer.y - e.clientY;
    this.dragDistance += Math.hypot(dx, dy);
    this.lastPointer = { x: e.clientX, y: e.clientY };
    this.camera.pan(dx, dy);
  }

  handlePointerUp(e) {
    if (!this.isDragging) return;
    this.isDragging = false;
    if (this.canvas.hasPointerCapture(e.pointerId)) {
      this.canvas.releasePointerCapture(e.pointerId);
    }

    // Treat as a click/tap if pointer barely moved
    if (this.dragDistance < 6) {
      const world = this.camera.screenToWorld(e.clientX, e.clientY);
      const tile = this.map.screenToTile(e.clientX, e.clientY, this.camera);
      this.map.setSelectedTile(tile);
      if (tile) {
        this.callbacks.onTileSelect?.(tile);
      }
      this.callbacks.onMoveTarget?.(world);
    }
  }

  getMovementDirection() {
    let x = 0;
    let y = 0;

    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;

    return { x, y };
  }

  update() {
    // Camera panning is handled via pointer drag; worker movement uses getMovementDirection()
  }
}
