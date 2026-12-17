/**
 * Reusable asset management structure for images and audio.
 */
export class AssetManager {
  constructor() {
    this.images = new Map();
    this.audio = new Map();
    this.loadedCount = 0;
    this.totalCount = 0;
  }

  queueImage(key, src) {
    this.totalCount += 1;
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.images.set(key, img);
        this.loadedCount += 1;
        resolve(img);
      };
      img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
      img.src = src;
    });
  }

  queueAudio(key, src) {
    this.totalCount += 1;
    return new Promise((resolve) => {
      const sound = new Audio();
      sound.oncanplaythrough = () => {
        this.audio.set(key, sound);
        this.loadedCount += 1;
        resolve(sound);
      };
      sound.onerror = () => {
        // Resolve gracefully if audio is unavailable
        this.loadedCount += 1;
        resolve(null);
      };
      sound.src = src;
    });
  }

  getImage(key) {
    return this.images.get(key) || null;
  }

  getAudio(key) {
    return this.audio.get(key) || null;
  }

  getProgress() {
    if (this.totalCount === 0) return 1;
    return this.loadedCount / this.totalCount;
  }
}
