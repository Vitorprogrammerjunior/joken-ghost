import { Slide } from '../engine/slide.js';
import { C, rand } from '../engine/objects.js';

const ROWS = [
  ['Monstros', 1, 16, 'icon/caveira', C.red2],
  ['Fases', 1, 9, 'icon/livro', C.gold],
  ['Caçadores', 1, 6, 'icon/conta', C.purple2],
  ['Modos de jogo', 1, 9, 'icon/jogar', C.cyan],
  ['Cartas', 0, 16, 'icon/duelo', C.blue],
  ['Músicas', 0, 12, 'icon/nota', C.green2],
];

/** Tela de resultado do jogo: 2025 contra hoje, com estrelas e moedas. */
export class Placar extends Slide {
  static title = 'Antes e agora';
  static music = 'vitoria';
  static transition = 'claws';
  static bg = '#140d08';
  static enterAt = 0.5;

  build() {
    this.bg = this.backdrop('patio', { z: -420, scale: 1.55, order: -20, color: '#5a4a5a' });
    this.ray = this.rays(900, C.gold, { z: -200, y: 60, alpha: 0.28 });
    this.ps = this.particles(700, { order: 160 });
    this.coins = [];
    this.board = this.group({ y: -900 }, this.ui);
    this.panel('ui/parchment', 1060, 470, { order: 100, slice: 4, color: '#cfae86' }, this.board);
    this.title = this.text('RESULTADO DA CAÇADA', { size: 64, y: 285, color: C.gold, shadow: '#8a5a12', order: 140 }); this.title.alpha = 0;
    this.hd = this.text('2025', { size: 32, x: 180, y: 170, color: '#6b4029', outline: null, order: 120 }, this.board);
    this.hn = this.text('HOJE', { size: 40, x: 390, y: 170, color: '#8e1a2e', outline: null, order: 120 }, this.board);
    this.rows = ROWS.map(([name, a, , ic], i) => {
      const y = 108 - i * 57;
      const g = this.group({ y, x: -60 }, this.board);
      g.ic = this.sprite(ic, { x: -370, scale: 0.8, order: 120 }, g);
      g.t = this.text(name, { size: 32, x: -325, align: 'left', color: '#43271a', outline: null, order: 121 }, g);
      g.a = this.text(String(a), { size: 32, x: 240, color: '#6b4029', outline: null, order: 121 }, g);
      g.ar = this.text('→', { size: 32, x: 340, color: '#9a6438', outline: null, order: 121 }, g);
      g.b = this.text('', { size: 48, x: 450, color: C.white, outline: C.ink, order: 130 }, g);
      g.alpha = 0;
      return g;
    });
    this.stars = [0, 1, 2].map((i) => this.sprite('icon/estrela', { x: (i - 1) * 150, y: -268, scale: 0.01, order: 150 }, this.ui));
    this.hunter = this.sprite('char/cacador/side/win', { x: -900, y: -340, z: 60, scale: 4, anchor: 'feet', order: 155 });
    this.ghost = this.sprite('enemy/fantasma/hurt', { x: 900, y: -210, z: 60, scale: 3.2, order: 155, alpha: 0.95 });
  }

  enter() {
    this.fx('drop', this.title);
    this.to(this.board, { y: 10, duration: 0.8, delay: 0.3, ease: 'bounce.out', onStart: () => this.sfx('whoosh') });
    this.to(this.hunter, { x: -515, duration: 0.9, delay: 0.8, ease: 'power3.out' }); this.to(this.ghost, { x: 515, duration: 0.9, delay: 1, ease: 'power3.out' });
    this.rows.forEach((g, i) => {
      const [, a, b, , c] = ROWS[i];
      this.after(1.1 + i * 0.5, () => {
        g.alpha = 1; this.sfx('card', 0.4);
        this.fromTo(g, { x: -160 }, { x: -60, duration: 0.4, ease: 'back.out(2)' });
        g.b.opts.color = c;
        const o = { v: a }; let last = -1;
        this.to(o, { v: b, duration: 0.65, delay: 0.15, ease: 'power2.out', onUpdate: () => { const n = Math.round(o.v); if (n !== last) { last = n; g.b.set(n); this.sfx('tick'); } }, onComplete: () => {
          this.fromTo(g.b, { s: 1.9 }, { s: 1, duration: 0.4, ease: 'back.out(2)' }); this.sfx('coin', 0.45); this.shake(5, 0.2);
          this.ps.burst(390, g.y + 10, { n: 18, speed: 360, colors: [c, C.gold, C.white], z: 140 });
        } });
      });
    });
    this.after(4.8, () => {
      this.stars.forEach((s, i) => this.to(s, { s: 2.2, rot: Math.PI * 2, duration: 0.6, delay: i * 0.28, ease: 'back.out(1.8)', onStart: () => this.sfx('select'), onComplete: () => { this.shake(9, 0.25); this.ps.burst(s.x, s.y, { n: 30, speed: 480, z: 140 }); } }));
      this.after(1, () => { this.rain = true; this.sfx('win'); this.flash(0.5, C.gold); });
    });
  }

  update(dt, t) {
    if (this.rain && this.coins.length < 70 && Math.random() < 0.4) {
      const c = this.sprite('fx/coin', { x: rand(-680, 680), y: 420, z: rand(-60, 120), scale: rand(0.7, 1.4), order: 90, fps: rand(8, 14) });
      this.coins.push(c); this.to(c, { y: -460, duration: rand(1.4, 2.6), ease: 'power1.in', onComplete: () => { c.visible = false; this.scene.remove(c); this.tickers = this.tickers.filter((q) => q !== c); this.coins = this.coins.filter((q) => q !== c); } });
    }
    this.stars.forEach((s, i) => { if (this.rain) s.y = -268 + Math.sin(t * 2.4 + i) * 6; });
    this.ghost.y = -210 + Math.sin(t * 2) * 10;
  }

  exit() {
    this.rain = false;
    this.fx('scatter', this.title);
    this.to(this.board, { y: 900, rot: 0.12, duration: 0.55, ease: 'back.in(1.2)' });
    this.stars.forEach((s, i) => this.to(s, { y: 500, duration: 0.45, delay: i * 0.05, ease: 'power2.in' }));
    this.to(this.hunter, { x: -1000, duration: 0.4, ease: 'power2.in' }); this.to(this.ghost, { x: 1000, duration: 0.4, ease: 'power2.in' });
    return 0.5;
  }
}
