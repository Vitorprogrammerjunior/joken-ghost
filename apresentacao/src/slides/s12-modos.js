import { Slide } from '../engine/slide.js';
import { C, rand } from '../engine/objects.js';

const MODES = [
  ['trofeu', 'RANQUEADA', 'Suba de liga', C.gold, 'lendario'],
  ['espadas', 'CASUAL', 'Só pela diversão', C.fog, 'comum'],
  ['duelo', '2x2', 'Dupla contra dupla', C.blue, 'raro'],
  ['caveira', 'CHEFE COOP', 'Juntos contra o chefe', C.red2, 'epico'],
  ['taca', 'TORNEIO', 'Até 8 no mata-mata', C.gold, 'lendario'],
  ['coroa', 'REI DA ARENA', 'Quem vence fica', C.purple2, 'epico'],
];

/** Seis modos como cartas jogadas na mesa. */
export class Modos extends Slide {
  static title = 'Seis jeitos de jogar junto';
  static music = 'lobby';
  static transition = 'shatter';
  static bg = '#1a0f12';
  static enterAt = 0.45;

  build() {
    this.bg = this.backdrop('mansao', { z: -420, scale: 1.55, order: -20, color: '#6a5a70' });
    this.ps = this.particles(600, { order: 160 });
    this.ambient([C.gold, C.orange], { n: 24 });
    this.title = this.text('6 JEITOS DE JOGAR JUNTO', { size: 64, y: 285, color: C.gold, shadow: '#8a5a12' }); this.title.alpha = 0;
    this.cards = MODES.map(([ic, name, sub, c, rar], i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const g = this.group({ x: 0, y: -620, z: 300 });
      g.home = { x: (col - 1) * 330, y: 98 - row * 264 };
      g.back = this.sprite('card/card_verso', { scale: 3.1, order: 20 }, g);
      g.front = this.group({ ry: Math.PI }, g);
      g.front.visible = false;
      g.halo = this.glow(180, c, { alpha: 0.22, order: 18 }, g.front);
      this.sprite(`card/card_${rar}`, { scale: 3.1, order: 22 }, g.front);
      g.ic = this.sprite(`icon/${ic}`, { scale: 1.35, y: 18, z: 2, order: 24 }, g.front);
      g.t = this.text(name, { size: 16, y: -58, z: 4, color: C.ink, outline: null, order: 26 }, g.front);
      g.t.s = Math.min(1, 108 / g.t.width);
      g.lab = this.text(name, { size: 32, x: g.home.x, y: g.home.y - 2, order: 130, color: c, shadow: C.ink2 }); g.lab.alpha = 0;
      g.sub = this.text(sub, { size: 24, order: 131, x: g.home.x, y: g.home.y - 124, color: C.white }); g.sub.alpha = 0;
      return g;
    });
    this.k = -1;
  }

  enter() {
    this.fx('drop', this.title);
    this.cards.forEach((g, i) => {
      const d = 0.3 + i * 0.13;
      this.to(g, { x: g.home.x, y: g.home.y, z: 0, duration: 0.65, delay: d, ease: 'power3.out', onStart: () => this.sfx('card') });
      this.fromTo(g, { rot: rand(-3, 3) }, { rot: 0, duration: 0.65, delay: d, ease: 'power3.out' });
      this.after(d + 0.6, () => { this.ps.burst(g.home.x, g.home.y - 90, { n: 8, speed: 160, colors: [C.mist, C.fog], g: -100, life: 0.4 }); this.shake(4, 0.15); });
    });
    this.after(1.9, () => this.#flip(0));
  }

  #flip(i) {
    if (i >= this.cards.length || this.leaving) { this.done = true; return; }
    const g = this.cards[i];
    this.k = i;
    this.sfx('card');
    this.to(g, { z: 160, duration: 0.28, ease: 'power2.out', yoyo: true, repeat: 1 });
    this.to(g, { ry: Math.PI, duration: 0.56, ease: 'power2.inOut' });
    this.after(0.28, () => { g.back.visible = false; g.front.visible = true; });
    this.after(0.6, () => {
      const c = MODES[i][3];
      this.ps.ring(g.home.x, g.home.y, { color: c, speed: 460, n: 36, z: 60 }); this.sfx('select', 0.4); this.shake(5, 0.2);
      this.fromTo(g.ic, { s: 2.2 }, { s: 1.35, duration: 0.5, ease: 'elastic.out(1,.5)' });
      this.fx('rise', g.sub);
    });
    this.after(0.55, () => this.#flip(i + 1));
  }

  update(dt, t) {
    const m = this.deck.mouse ?? { x: 0, y: 0 };
    this.cards.forEach((g, i) => { g.rx = Math.sin(t * 1.2 + i) * 0.05 - m.y * 0.08; if (g.front.visible) { g.ry = Math.PI + Math.sin(t * 0.9 + i * 0.7) * 0.12 + m.x * 0.12; g.halo.alpha = 0.18 + Math.sin(t * 2 + i) * 0.08; } });
    this.cam.x = Math.sin(t * 0.4) * 16;
  }

  exit() {
    this.leaving = true;
    this.fx('fall', this.title);
    this.cards.forEach((g, i) => { this.fx('up', g.sub); this.to(g, { x: 0, y: 0, z: 200, rot: rand(-1, 1), duration: 0.45, delay: i * 0.035, ease: 'power3.in' }); this.to(g, { s: 0.2, alpha: 0, duration: 0.2, delay: 0.42 + i * 0.03 }); });
    this.sfx('card');
    return 0.6;
  }
}
