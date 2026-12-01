import { Slide } from '../engine/slide.js';
import { C, rand } from '../engine/objects.js';
import { sky } from './kit.js';

const ITEMS = [
  ['sacola', 'LOJA', 'Compre no meio da luta', C.orange],
  ['martelo', 'OFICINA', 'Melhorias para sempre', C.blue],
  ['amuleto', 'RELÍQUIAS', 'Poder novo a cada onda', C.purple2],
  ['livro', 'MONSTRUÁRIO', 'Estude a sua presa', C.green2],
  ['estrela', 'VISUAIS', 'Estrelas liberam estilo', C.gold],
  ['caveira', 'PESADELO', 'Para quem tem coragem', C.red2],
];

/** A mochila abre e tudo que o jogo ganhou salta para fora e gira em volta do caçador. */
export class Mochila extends Slide {
  static title = 'Tudo que cabe na mochila';
  static music = 'lobby';
  static transition = 'vacuum';
  static bg = '#0f1a1c';
  static enterAt = 0.6;

  build() {
    sky(this, ['#071312', '#0f2c22', '#1b4a30', '#0f2c22', '#071312'], { stars: 40 });
    this.ray = this.rays(800, C.green, { z: -420, y: -20, alpha: 0.3 });
    this.ambient([C.green2, '#e2ffb0', C.cyan], { n: 30 });
    this.plat = this.sprite('tile/plat_grama', { y: -215, z: -20, scale: 7, order: -2 });
    this.core = this.glow(230, C.green2, { y: -10, z: 5, alpha: 0.5, order: 11 });
    this.hunter = this.sprite('char/cacador/back/idle', { y: -196, scale: 6.2, anchor: 'feet', order: 10 });
    this.ps = this.particles(500, { order: 50 });
    this.items = ITEMS.map(([k, , , c], i) => {
      const g = this.group({ z: 0 });
      g.halo = this.glow(150, c, { alpha: 0.25, order: 18 }, g);
      g.ic = this.sprite(`icon/${k}`, { scale: 2.2, order: 20 }, g);
      g.s = 0.01;
      return g;
    });
    this.o = { a: Math.PI / 2, r: 0, lift: 0 };
    this.title = this.text('', { size: 72, y: 270, order: 120, shadow: C.ink2 });
    this.sub = this.text('', { size: 32, y: 195, order: 121 });
    this.k = -1;
    this.cam.z = 760; this.cam.y = -20;
  }

  enter() {
    this.to(this.cam, { z: 989, y: 0, duration: 1.6, ease: 'power3.out' });
    this.fromTo(this.hunter, { s: 6.2 }, { s: 6.6, duration: 0.09, yoyo: true, repeat: 11, delay: 0.2 });
    this.after(0.3, () => this.sfx('phase', 0.35));
    this.after(1.3, () => {
      this.flash(0.7, C.green2); this.shock(1.4); this.shake(18, 0.5); this.sfx('slam', 0.6);
      this.hunter.play('win', { loop: true });
      this.ps.burst(0, 20, { n: 90, speed: 900, colors: [C.green2, '#e2ffb0', C.gold], z: 60 });
      this.to(this.o, { r: 1, duration: 1.4, ease: 'elastic.out(1,.6)' });
      this.items.forEach((g, i) => this.to(g, { s: 1, duration: 0.6, delay: i * 0.07, ease: 'back.out(2)' }));
      this.to(this.o, { a: Math.PI / 2 - Math.PI * 4, duration: 1.8, ease: 'power3.out' });
    });
    this.after(2.8, () => this.#focus(0, true));
  }

  #focus(k, first) {
    if (this.leaving) return;
    this.k = k % 6;
    const [, name, sub, c] = ITEMS[this.k];
    this.to(this.o, { a: Math.PI / 2 - Math.PI * 4 - k * Math.PI / 3, duration: 0.7, ease: 'back.out(1.2)' });
    if (!first) { this.fx('squash', this.title); this.fx('up', this.sub); this.sfx('swing', 0.35); }
    this.after(first ? 0 : 0.35, () => {
      if (this.leaving) return;
      this.title.opts.color = c; this.title.set(name); this.fx('spin', this.title);
      this.sub.set(sub); this.fx('rise', this.sub, { delay: 0.15 });
      this.ray.color = c; this.sfx('select', 0.35);
      const g = this.items[this.k];
      this.ps.ring(g.x, g.y, { color: c, z: 220, speed: 520 });
    });
    this.auto = this.after(2.3, () => this.#focus(k + 1)) ?? this.auto;
  }

  update(dt, t) {
    this.items.forEach((g, i) => {
      const a = this.o.a + i * Math.PI / 3;
      const front = Math.sin(a);          // 1 = na frente da câmera
      g.x = Math.cos(a) * 480 * this.o.r;
      g.y = -25 - front * 105 * this.o.r + Math.sin(t * 1.8 + i) * 10;
      g.z = front * 190 * this.o.r;
      const sel = i === this.k ? 1.28 : 1;
      g.ic.s += (2.2 * sel * (front > 0 ? 1 : 0.9) - g.ic.s) * Math.min(1, dt * 8);
      g.ic.renderOrder = front > 0 ? 30 : 5; g.halo.renderOrder = front > 0 ? 29 : 4;
      g.ic.tint = 0.55 + 0.45 * (front * 0.5 + 0.5);
      g.halo.alpha = (i === this.k ? 0.6 : 0.18) * this.o.r;
    });
    this.core.alpha = 0.4 + Math.sin(t * 5) * 0.12;
    if (Math.random() < 0.35) this.ps.spawn({ x: rand(-70, 70), y: -40, z: 30, vy: rand(120, 300), vx: rand(-60, 60), size: rand(3, 8), life: 1.3, color: C.green2 });
    this.cam.x = Math.sin(t * 0.5) * 22;
  }

  exit() {
    this.leaving = true;
    this.fx('scatter', this.title); this.fx('up', this.sub);
    this.to(this.o, { r: 0, a: '-=5', duration: 0.6, ease: 'power3.in' });
    this.items.forEach((g) => this.to(g, { s: 0.01, duration: 0.5, ease: 'power2.in', delay: 0.1 }));
    this.sfx('suck', 0.5);
    this.to(this.hunter, { y: -700, duration: 0.5, delay: 0.35, ease: 'power2.in' });
    return 0.75;
  }
}
