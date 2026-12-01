// Trilha e efeitos do próprio jogo, tocados ao vivo.
import '../../../src/vendor/scrimshaw/score.js';
import '../../../src/vendor/scrimshaw/synth.js';
import { Music } from '../../../src/core/Music.js';
import { SFX, createNoiseBuffer, scheduleSfx } from '../../../src/core/Audio.js';
import impact from '../../../assets/audio/impact.mp3';
import menu from '../../../assets/music/menu.scrim';
import mapa from '../../../assets/music/mapa.scrim';
import conto from '../../../assets/music/conto.scrim';
import batalha from '../../../assets/music/batalha.scrim';
import sombras from '../../../assets/music/sombras.scrim';
import chefe from '../../../assets/music/chefe.scrim';
import rainha from '../../../assets/music/rainha.scrim';
import lobby from '../../../assets/music/lobby.scrim';
import duelo from '../../../assets/music/duelo.scrim';
import atelie from '../../../assets/music/atelie.scrim';
import vitoria from '../../../assets/music/vitoria.scrim';

const SCORES = { menu, mapa, conto, batalha, sombras, chefe, rainha, lobby, duelo, atelie, vitoria };

const EXTRA = {
  thunder: [[90, 30, 1400, 'noise', 0, 0.9], [60, 28, 900, 'sawtooth', 20, 0.25], [140, 40, 700, 'noise', 240, 0.5]],
  whoosh: [[200, 1500, 260, 'noise', 0, 0.22], [1500, 120, 420, 'noise', 200, 0.22]],
  slam: [[120, 30, 420, 'sawtooth', 0, 0.4], [300, 40, 260, 'noise', 0, 0.5]],
  static: [[2600, 2200, 420, 'noise', 0, 0.18]],
  rewind: [[300, 1800, 900, 'sawtooth', 0, 0.06], [1200, 2600, 900, 'noise', 0, 0.12], [400, 2200, 700, 'square', 100, 0.03]],
  suck: [[200, 1400, 800, 'noise', 0, 0.35], [80, 420, 800, 'sawtooth', 0, 0.12]],
  glass: [[3000, 1200, 180, 'noise', 0, 0.4], [2400, 900, 90, 'square', 0, 0.08], [3200, 700, 160, 'triangle', 60, 0.16], [2700, 500, 240, 'triangle', 130, 0.12]],
  door: [[80, 130, 700, 'sawtooth', 0, 0.1], [60, 50, 500, 'noise', 500, 0.5]],
  page: [[900, 2400, 160, 'noise', 0, 0.2], [2400, 500, 240, 'noise', 140, 0.18]],
  boo: [[220, 640, 420, 'triangle', 0, 0.25], [640, 180, 620, 'triangle', 380, 0.25], [226, 650, 420, 'sine', 0, 0.2]],
  tick: [[1200, 1200, 18, 'square', 0, 0.07]],
  morph: [[180, 900, 500, 'triangle', 0, 0.18], [300, 2000, 600, 'noise', 0, 0.12]],
  card: [[700, 1600, 70, 'noise', 0, 0.25]],
  sword: [[2600, 500, 180, 'noise', 0, 0.4], [1800, 2600, 160, 'triangle', 0, 0.12]],
  stamp: [[160, 50, 200, 'square', 0, 0.4], [400, 60, 160, 'noise', 0, 0.5]],
};

class Sound {
  constructor() {
    this.on = true;
    this.music = new Music();
    for (const [name, text] of Object.entries(SCORES)) this.music.cache.set(name, Promise.resolve(window.ScrimScore.compile(text)));
    this.impact = new Audio(impact);
    this.music.setVolume(0.42);
  }

  unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.noise = createNoiseBuffer(this.ctx);
      this.bus = this.ctx.createGain();
      this.bus.connect(this.ctx.destination);
      this.music.attach(this.ctx);
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
  }

  play(name, volume = 0.55) {
    if (!this.ctx || !this.on) return;
    if (name === 'hit' || name === 'hurt') { this.impact.currentTime = 0; this.impact.volume = 0.5; this.impact.play().catch(() => {}); }
    const recipe = EXTRA[name] ?? SFX[name];
    if (recipe) scheduleSfx(this.ctx, this.bus, recipe, this.ctx.currentTime, { volume, noise: this.noise });
  }

  track(name) { if (name === null) this.music.stop(0.6), (this.music.wanted = null); else if (name) this.music.play(name); }

  toggle() {
    this.on = !this.on;
    this.music.setVolume(this.on ? 0.42 : 0);
    return this.on;
  }
}

export const sound = new Sound();
