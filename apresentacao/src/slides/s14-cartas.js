import { Slide } from '../engine/slide.js';
import { C, rand } from '../engine/objects.js';

const CARDS = [
  ['escudo', 'Escudo', 'comum'], ['cura', 'Bálsamo', 'comum'], ['golpe_duplo', 'Golpe Duplo', 'comum'], ['sorte', 'Trevo da Sorte', 'raro'],
  ['estaca_prata', 'Possessão Profunda', 'raro'], ['empate_forte', 'Empate Forte', 'raro'], ['aspirador_turbo', 'Assombração Voraz', 'raro'], ['espinhos', 'Espinhos', 'raro'],
  ['cruz_flamejante', 'Maldição Antiga', 'raro'], ['provocacao', 'Provocação', 'raro'], ['vampirismo', 'Vampirismo', 'epico'], ['disfarce', 'Disfarce', 'epico'],
  ['furia', 'Fúria', 'epico'], ['visao', 'Visão', 'epico'], ['escudo_sagrado', 'Escudo Sagrado', 'lendario'], ['juizo', 'Juízo Final', 'lendario'],
];
const RC = { comum: C.fog, raro: C.blue, epico: C.purple2, lendario: C.gold };
const HAND = [5, 10, 15, 13, 14]; // as que vão para a mão

/** Dezesseis cartas em leque, uma lendária em destaque e o carimbo de banimento. */
export class Cartas extends Slide {
  static title = 'Cartas, builds e banimentos';
  static music = 'duelo';
  static transition = 'cards';
  static bg = '#100a1e';
  static enterAt = 0.55;

  build() {
    this.bg = this.backdrop('camara', { z: -480, scale: 1.6, order: -20, color: '#55466a' });
    this.ray = this.rays(760, C.gold, { z: -300, y: -20, alpha: 0 });
    this.ps = this.particles(700, { order: 160 });
    this.ambient([C.purple2, C.red2], { n: 24 });
    this.title = this.text('16 CARTAS', { size: 96, y: 260, color: C.gold, shadow: '#8a5a12' }); this.title.alpha = 0;
    this.sub = this.text('Monte a sua build', { size: 32, y: 175 }); this.sub.alpha = 0;
    this.cards = CARDS.map(([id, name, rar], i) => {
      const g = this.group({ y: -800 });
      g.halo = this.glow(170, RC[rar], { alpha: 0, order: i * 4 }, g);
      g.fr = this.sprite(`card/card_${rar}`, { scale: 3, order: i * 4 + 1 }, g);
      g.ic = this.sprite(`icon/perk_${id}`, { scale: 1.35, y: 18, order: i * 4 + 2 }, g);
      g.name = name; g.rar = rar; g.i = i;
      return g;
    });
  }

  #fan(i, spread = 1) {
    const k = i - 7.5;
    const a = -k * 0.092 * spread;
    return { x: Math.sin(-a) * 820, y: Math.cos(a) * 820 - 900, rot: a };
  }

  enter() {
    this.fx('drop', this.title); this.fx('rise', this.sub, { delay: 0.6 });
    this.cards.forEach((g, i) => {
      g.y = -700; g.x = 0; g.rot = 0;
      const p = this.#fan(i);
      this.to(g, { ...p, duration: 0.8, delay: 0.25 + i * 0.045, ease: 'back.out(1.2)', onStart: () => this.sfx('card', 0.4) });
    });
    this.after(1.7, () => { this.waving = true; });
  }

  #front(g, o) { g.halo.renderOrder = o; g.fr.renderOrder = o + 1; g.ic.renderOrder = o + 2; }

  steps = [
    function hand() {
      this.waving = false;
      this.fx('squash', this.sub); this.fx('up', this.title);
      this.cards.forEach((g, i) => { if (!HAND.includes(i)) this.to(g, { y: -900, duration: 0.5, delay: Math.abs(i - 7.5) * 0.02, ease: 'power2.in' }); });
      HAND.forEach((i, k) => {
        const g = this.cards[i];
        this.#front(g, 80 + k * 4);
        this.to(g, { x: (k - 2) * 232, y: -20 + (k === 2 ? 24 : 0), rot: (2 - k) * 0.05, s: 1, z: 40, duration: 0.7, delay: 0.2 + k * 0.08, ease: 'back.out(1.3)', onStart: () => this.sfx('card') });
        this.to(g, { s: 1.16, duration: 0.5, delay: 0.5 + k * 0.08 });
        this.to(g.halo, { alpha: 0.4, duration: 0.5, delay: 0.7 });
        g.lab = this.text(g.name, { size: 24, x: (k - 2) * 232, y: -185, color: RC[g.rar], order: 140 }); g.lab.alpha = 0;
        this.fx('rise', g.lab, { delay: 0.9 + k * 0.1 });
      });
      this.after(0.4, () => { this.sub.set('Cada jogador leva a sua'); this.sub.opts.size = 48; this.sub.y = 255; this.sub.set('Cada um monta a sua estratégia'); this.fx('rise', this.sub); });
    },
    function ban() {
      this.locked = true;
      const k = 2, g = this.cards[HAND[k]];
      this.fx('squash', this.sub);
      this.sfx('phase', 0.5);
      HAND.forEach((i, q) => { if (q !== k) { for (const o of [this.cards[i].fr, this.cards[i].ic]) this.to(o, { tint: 0.3, duration: 0.4 }); this.to(this.cards[i].halo, { alpha: 0.05, duration: 0.3 }); } });
      this.#front(g, 120);
      this.to(g, { y: 30, s: 1.75, rot: 0, z: 100, duration: 0.6, ease: 'back.out(1.4)' }); this.fx('up', g.lab);
      this.to(this.ray, { alpha: 0.4, duration: 0.5 });
      this.after(1.0, () => {
        this.stamp = this.group({ x: 0, y: 20, rot: 0.28 }, this.ui);
        this.rect(430, 130, C.red, { order: 150 }, this.stamp); this.rect(406, 106, '#1c0a10', { order: 151 }, this.stamp);
        this.text('BANIDA', { size: 80, color: C.red2, order: 152, y: 4 }, this.stamp);
        this.fromTo(this.stamp, { s: 5 }, { s: 1, duration: 0.22, ease: 'power3.in' });
        this.fromTo(this.stamp, { alpha: 0 }, { alpha: 1, duration: 0.15 });
      });
      this.after(1.24, () => { this.sfx('stamp', 0.9); this.flash(0.6, C.red); this.shake(28, 0.5); this.shock(1.8); this.ps.burst(0, 20, { n: 70, speed: 800, colors: [C.red, C.red2, C.ink3], z: 130 }); g.fr.tint = 0.5; g.ic.tint = 0.5; this.to(this.ray, { alpha: 0, duration: 0.3 }); });
      this.after(2.0, () => {
        this.sfx('glass', 0.5);
        for (const o of [g.fr, g.ic]) { o.material.uniforms.uEdge.value.set(C.red2); this.to(o, { dissolve: 1, duration: 0.8 }); }
        this.to(g.halo, { alpha: 0, duration: 0.4 });
        this.to(this.stamp, { rot: -0.6, y: -700, duration: 0.8, delay: 0.25, ease: 'power2.in' });
        this.ps.burst(0, 30, { n: 120, speed: 600, colors: [C.gold, C.red2, C.orange], z: 130, g: -700 });
        this.sub.opts.size = 40; this.sub.opts.color = C.red2; this.sub.set('Antes da luta, bana a carta que você teme.'); this.sub.y = 250; this.fx('wave', this.sub);
        this.locked = false;
      });
    },
  ];

  update(dt, t) {
    if (this.waving) this.cards.forEach((g, i) => { const p = this.#fan(i, 1 + Math.sin(t * 0.8) * 0.03); const up = Math.max(0, 1 - Math.abs(((t * 4.5) % 24) - 2 - i) / 2.2); g.x = p.x - Math.sin(p.rot) * up * 70; g.y = p.y + Math.cos(p.rot) * up * 70; g.rot = p.rot; g.halo.alpha = up * 0.7; });
    this.cam.x = Math.sin(t * 0.4) * 16;
  }

  exit() {
    this.waving = false;
    this.fx('scatter', this.title); this.fx('fall', this.sub);
    this.cards.forEach((g, i) => { if (g.y > -800) this.to(g, { x: rand(-900, 900), y: rand(500, 800), rot: rand(-4, 4), duration: 0.6, delay: i * 0.012, ease: 'power2.in' }); g.lab && this.fx('up', g.lab); });
    this.sfx('card');
    return 0.55;
  }
}
