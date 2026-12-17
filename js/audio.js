/**
 * Lightweight Web Audio API sound & background music manager.
 */
export class SoundManager {
  constructor() {
    this.ctx = null;
    this.musicEnabled = true;
    this.sfxEnabled = true;
    this.musicInterval = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playTone(freq, duration = 0.12, type = 'sine', volume = 0.08) {
    if (!this.sfxEnabled) return;
    this.ensureContext();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playClick() {
    this.playTone(520, 0.06, 'triangle', 0.06);
  }

  playGather() {
    this.playTone(440, 0.08, 'sine', 0.07);
    setTimeout(() => this.playTone(660, 0.1, 'sine', 0.07), 60);
  }

  playBuild() {
    this.playTone(220, 0.1, 'square', 0.05);
    setTimeout(() => this.playTone(330, 0.12, 'triangle', 0.06), 70);
  }

  playTechUnlock() {
    [440, 554, 659, 880].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 0.18, 'triangle', 0.08), i * 80);
    });
  }

  playVictory() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 0.22, 'triangle', 0.09), i * 110);
    });
  }

  playDefeat() {
    [330, 293, 261, 196].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 0.22, 'sawtooth', 0.06), i * 130);
    });
  }

  startMusic() {
    if (this.musicInterval || !this.musicEnabled) return;
    const notes = [261.6, 329.6, 392.0, 329.6];
    let step = 0;
    this.musicInterval = setInterval(() => {
      if (!this.musicEnabled) return;
      this.ensureContext();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = notes[step % notes.length];
      gain.gain.setValueAtTime(0.025, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.45);
      step += 1;
    }, 650);
  }

  stopMusic() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}
