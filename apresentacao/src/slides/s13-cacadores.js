import { Slide } from '../engine/slide.js';
import { C, rand } from '../engine/objects.js';
import { sky } from './kit.js';

const HUNTERS = [
  ['cacador', 'Caçador', 'O novato da mochila', C.purple2, 'plat_grama'],
  ['luna', 'Dra. Luna', 'Cientista do sobrenatural', C.cyan, 'plat_pedra'],
  ['bento', 'Padre Bento', 'Exorcista aposentado', C.gold, 'plat_latao'],
  ['helga', 'Van Helga', 'Caçadora de vampiros', C.red2, 'plat_tapete'],
  ['ze', 'Mestre Zé', 'Veterano de mil batalhas', C.green2, 'plat_terra'],
  ['sombra', 'Sombra', '???', '#a35fd9', 'plat_vazio'],
];

/** Tela de seleção: os seis caçadores num carrossel 3D. */
export class Cacadores extends Slide {
  static title = 'Seis caçadores';
  static music = undefined;
  static transition = 'doors';
  static bg = '#0d0a18';
  static enterAt = 0.5;

  build() {
    sky(this, ['#0a0716', '#1a1030', '#33205a', '#1a1030', '#0a0716'], { stars: 90 });
    this.ray = this.rays(820, C.purple2, { z: -520, y: -10, alpha: 0.3 });
    this.ambient([C.purple2, C.cyan, C.gold], { n: 26 });
    this.ring = HUNTERS.map(([id, , , c, plat], i) => {
      const g = this.group();
      g.plat = this.sprite(`tile/${plat}`, { scale: 4.6, y: -12 }, g);
      g.gl = this.glow(190, c, { y: 90, alpha: 0 }, g);
      g.ch = this.sprite(`char/${id}/side/idle`, { scale: 4.8, anchor: 'feet', y: 4 }, g);
      g.ch.f = i;
      return g;
    });
    this.ps = this.particles(500, { order: 60 });
    this.o = { a: -2.6, r: 0.2 };
    this.title = this.text('6 CAÇADORES', { size: 48, y: 305, color: C.gold }); this.title.alpha = 0;
    this.name = this.text('', { size: 96, y: 222, order: 130, shadow: C.ink2 });
    this.sub = this.text('', { size: 32, y: -288, order: 131 });
    this.k = -1;
  }

  enter() {
    this.fx('rise', this.title);
    this.to(this.o, { r: 1, duration: 1.5, ease: 'back.out(1.2)' });
    this.to(this.o, { a: 0, duration: 1.7, ease: 'power3.out' });
    this.after(1.5, () => this.#focus(0, true));
  }

  #focus(k, first) {
    if (this.leaving || this.group6) return;
    this.k = k % 6;
    const [id, name, sub, c] = HUNTERS[this.k];
    if (!first) { this.to(this.o, { a: this.o.a - Math.PI / 3, duration: 0.6, ease: 'back.out(1.3)' }); this.fx('squash', this.name); this.fx('up', this.sub); this.sfx('swing', 0.3); }
    this.after(first ? 0 : 0.32, () => {
      if (this.leaving || this.group6) return;
      this.name.opts.color = c; this.name.set(name); this.fx('spin', this.name);
      this.sub.set(sub); this.fx('type', this.sub);
      this.ray.color = c; this.sfx('select', 0.4);
      const g = this.ring[this.k]; g.ch.play(id === 'sombra' ? 'attack' : 'win', { loop: false });
      this.ps.ring(g.x, g.y + 100, { color: c, z: 260, speed: 560 });
    });
    this.after(1.9, () => this.#focus(k + 1));
  }

  steps = [function lineup() {
    this.group6 = true;
    this.fx('squash', this.name); this.fx('up', this.sub);
    this.sfx('whoosh');
    this.ring.forEach((g, i) => {
      this.to(g, { x: (i - 2.5) * 205, y: -190, z: 0, s: 0.86, duration: 0.8, delay: i * 0.06, ease: 'back.out(1.4)' });
      this.to(g.ch, { tint: 1, duration: 0.3 }); this.to(g.gl, { alpha: 0.4, duration: 0.5 });
      g.plat.renderOrder = 10; g.ch.renderOrder = 12;
      this.after(0.7 + i * 0.1, () => { g.ch.play('win', { loop: true }); this.sfx('beat', 0.35); this.ps.burst(g.x, -150, { n: 14, speed: 300, colors: [HUNTERS[i][3], C.white], z: 40 }); });
    });
    this.after(0.5, () => { this.name.opts.color = C.white; this.name.opts.size = 72; this.name.y = 200; this.name.set('Qual é o seu estilo?'); this.fx('drop', this.name); });
  }];

  update(dt, t) {
    if (!this.group6) this.ring.forEach((g, i) => {
      const a = this.o.a + i * Math.PI / 3 + Math.PI / 2;
      const f = Math.sin(a); // 1 = na frente
      g.x = Math.cos(a) * 520 * this.o.r; g.z = f * 260 * this.o.r; g.y = -115 - f * 52 * this.o.r;
      const o = Math.round((f + 1) * 10);
      g.plat.renderOrder = o * 3; g.gl.renderOrder = o * 3 + 1; g.ch.renderOrder = o * 3 + 2;
      const lit = i === this.k ? 1 : 0.28 + 0.2 * (f + 1) / 2;
      g.ch.tint += (lit - g.ch.tint) * Math.min(1, dt * 7); g.plat.tint = g.ch.tint;
      g.gl.alpha += ((i === this.k ? 0.5 : 0) - g.gl.alpha) * Math.min(1, dt * 6);
    });
    this.cam.x = Math.sin(t * 0.45) * 20;
  }

  exit() {
    this.leaving = true; this.group6 = true;
    this.fx('scatter', this.name); this.fx('up', this.title); this.fx('fall', this.sub);
    this.ring.forEach((g, i) => { g.ch.play('attack'); this.to(g, { y: '+=700', duration: 0.5, delay: i * 0.05, ease: 'back.in(1.6)' }); });
    this.sfx('swing');
    return 0.6;
  }
}
