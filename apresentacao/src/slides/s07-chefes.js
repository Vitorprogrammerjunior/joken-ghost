import { Slide } from '../engine/slide.js';
import { C, rand } from '../engine/objects.js';
import { burstTexture } from './kit.js';

const BOSSES = [
  { id: 'kastle', name: 'KASTLE', sub: 'O Bobo da Corte', line: 'Troca de fraqueza no meio da luta', c: ['#3c1d63', '#6a34a3'], color: C.gold, side: 1 },
  { id: 'coveiro', name: 'COVEIRO', sub: 'O Dono das Covas', line: 'Chama mortos para lutar por ele', c: ['#22140f', '#43271a'], color: C.green2, side: -1 },
  { id: 'relojoeiro', name: 'RELOJOEIRO', sub: 'O Senhor do Tempo', line: 'Ataca duas vezes por turno', c: ['#4a0e1e', '#7a2e14'], color: C.orange, side: 1 },
  { id: 'morgana', name: 'MORGANA', sub: 'A Rainha Banshee', line: 'Cada grito dela é uma mentira', c: ['#1e0f33', '#8e1a2e'], color: C.purple2, side: -1 },
];

/** Cartela de chefe: golpe de luz, nome gigante e o truque de cada um acontecendo. */
export class Chefes extends Slide {
  static title = 'Chefes com personalidade';
  static music = 'chefe';
  static transition = 'curtain';
  static bg = '#120a24';
  static enterAt = 0.55;

  build() {
    this.bgs = BOSSES.map((b, i) => { const p = this.plane(burstTexture(...b.c), 1900, 1069, { z: -420, order: -10 + i, alpha: 0 }); p.own = true; return p; });
    this.ps = this.particles(600, { order: 60 });
    this.slash = this.rect(1900, 150, C.ink, { y: -190, z: -10, order: 6, alpha: 0.85, }); this.slash.rot = -0.05; this.slash.sx = 0.001;
    this.edge = this.rect(1900, 6, C.gold, { y: -112, z: -8, order: 7 }); this.edge.rot = -0.05; this.edge.sx = 0.001;
    this.name = this.text('', { size: 112, order: 120 }); this.sub = this.text('', { size: 32, order: 121 }); this.line = this.text('', { size: 40, y: -190, order: 122 });
    this.actors = [];
    this.cur = -1;
  }

  enter() { this.#boss(0); }
  steps = [function a() { this.#boss(1); }, function b() { this.#boss(2); }, function c() { this.#boss(3); }];

  #boss(i) {
    const b = BOSSES[i], side = b.side, first = this.cur < 0, prev = this.cur;
    this.cur = i; this.locked = true;
    if (!first) {
      this.fx('scatter', this.name); this.fx('up', this.sub); this.fx('fall', this.line);
      for (const a of this.actors) this.to(a, { x: a.x + (BOSSES[prev].side > 0 ? 1 : -1) * 900, rot: 0, duration: 0.5, ease: 'power2.in', onComplete: () => { a.visible = false; } });
      this.to([this.slash, this.edge], { sx: 0.001, duration: 0.3, ease: 'power2.in' });
      this.trick?.kill?.();
    }
    this.actors = [];
    const d = first ? 0.1 : 0.55;
    this.after(d, () => {
      if (i === 3) { import('../engine/audio.js').then(({ sound }) => sound.track('rainha')); }
      this.sfx('thunder', 0.4); this.flash(0.9, '#ffffff', 0.4);
      this.bgs.forEach((p, k) => { this.to(p, { alpha: k === i ? 1 : 0, duration: 0.25 }); });
      this.fromTo(this.bgs[i], { s: 1.25 }, { s: 1, duration: 1.2, ease: 'power3.out' });
      // silhueta primeiro, depois cor
      const boss = this.sprite(`enemy/${b.id}/idle`, { x: side * 1100, y: -30, z: 40, scale: 8.4, flip: side < 0, order: 20 });
      const ghost = this.sprite(`enemy/${b.id}/idle`, { x: side * 1300, y: -40, z: -120, scale: 10, flip: side < 0, order: 4, color: '#000000', alpha: 0.4 });
      boss.flash = 1; boss.flashColor = '#0e0b16';
      this.actors.push(boss, ghost); this.boss = boss;
      this.to(boss, { x: side * 310, duration: 0.55, ease: 'power4.out' });
      this.to(ghost, { x: side * 420, duration: 0.8, ease: 'power3.out' });
      this.after(0.5, () => { this.flash(0.7, b.color, 0.5); this.shake(20, 0.5); this.shock(1.5); this.sfx('slam', 0.6); this.to(boss, { flash: 0, duration: 0.25 }); boss.play('attack'); this.ps.burst(side * 310, -20, { n: 70, speed: 900, colors: [b.color, C.white, b.c[1]], z: 80 }); });
      this.edge.color = b.color;
      this.to(this.slash, { sx: 1, duration: 0.4, ease: 'power3.out', delay: 0.6 }); this.to(this.edge, { sx: 1, duration: 0.5, ease: 'power3.out', delay: 0.65 });
      this.name.opts.color = b.color; this.name.opts.shadow = C.ink2;
      this.name.x = this.sub.x = -side * 300; this.name.y = 130; this.sub.y = 30; this.line.x = -side * 285;
      this.after(0.7, () => { this.name.set(b.name); this.name.s = Math.min(1, 620 / this.name.width); this.fx('drop', this.name); });
      this.after(1.1, () => { this.sub.set(b.sub); this.fx('rise', this.sub); });
      this.after(1.3, () => { this.line.set(b.line); this.line.s = Math.min(1, 660 / this.line.width); this.fx('type', this.line); this.#trick(b, side); this.locked = false; });
    });
  }

  #trick(b, side) {
    const bx = side * 310;
    if (b.id === 'kastle') {
      const icons = ['cruz', 'estaca', 'aspirador'].map((k, i) => this.sprite(`icon/${k}`, { x: bx, y: 60, z: 60, scale: 0.1, order: 26, alpha: 0 }));
      this.actors.push(...icons);
      const o = { a: 0 };
      this.to(o, { a: 1, duration: 0.6, ease: 'back.out(1.6)' });
      const tk = { tick: () => icons.forEach((ic, i) => { if (this.cur !== 0) { ic.visible = false; return; } const an = this.t * 1.6 + i * 2.094; ic.alpha = o.a; ic.x = bx + Math.cos(an) * 260 * o.a; ic.y = 10 + Math.sin(an) * 70 * o.a; ic.s = (2.3 + Math.sin(an) * -0.5) * o.a + 0.01; ic.renderOrder = Math.sin(an) < 0 ? 26 : 12; }) };
      this.tickers.push(tk);
      const sw = this.tl({ repeat: -1, repeatDelay: 1.1 });
      [C.gold, '#c99358', C.green2].forEach((c, i) => sw.call(() => { if (this.cur !== 0) return; this.boss.flashColor = c; this.fromTo(this.boss, { flash: 0.85 }, { flash: 0, duration: 0.5 }); this.ps.ring(bx, -20, { color: c, speed: 560, z: 60 }); }, null, i * 1.1));
      this.trick = sw;
    } else if (b.id === 'coveiro') {
      [-1, 1].forEach((k, i) => {
        const z = this.sprite('enemy/zumbi/idle', { x: bx + k * 210, y: -560, z: 70, scale: 4.2, order: 24, flip: side < 0 });
        this.actors.push(z);
        this.to(z, { y: -110, duration: 0.8, delay: 0.1 + i * 0.4, ease: 'back.out(1.3)', onStart: () => { this.sfx('poof'); this.shake(8, 0.4); this.ps.burst(z.x, -230, { n: 34, speed: 420, colors: ['#6b4029', '#43271a', '#9a6438'], z: 90, g: -900 }); } });
      });
    } else if (b.id === 'relojoeiro') {
      const after = [0, 1].map(() => { const g = this.sprite('enemy/relojoeiro/attack', { x: bx, y: -30, z: 30, scale: 8.4, order: 18, alpha: 0, color: C.orange, flip: side < 0 }); this.actors.push(g); return g; });
      const tl = this.trick = this.tl({ repeat: -1, repeatDelay: 1.2 });
      const hit = (t, g) => { tl.call(() => { if (this.cur !== 2) return; this.boss.play('attack'); this.sfx('sword', 0.35); this.shake(9, 0.25); this.fx; this.ps.burst(bx - side * 220, -40, { n: 26, speed: 560, colors: [C.gold, C.white], z: 90 }); }, null, t); tl.fromTo(g, { x: bx, alpha: 0.7 }, { x: bx - side * 190, alpha: 0, duration: 0.5, ease: 'power2.out' }, t); tl.fromTo(this.boss, { x: bx }, { x: bx - side * 70, duration: 0.1, yoyo: true, repeat: 1 }, t); };
      hit(0.1, after[0]); hit(0.5, after[1]);
    } else {
      const tl = this.trick = this.tl({ repeat: -1, repeatDelay: 0.4 });
      const icons = ['possessao', 'assombracao', 'maldicao'].map((k) => { const ic = this.sprite(`icon/${k}`, { x: bx - side * 60, y: 60, z: 80, scale: 0.1, order: 26, alpha: 0 }); const x = this.sprite('icon/fechar', { x: 0, y: 0, z: 81, scale: 0.1, order: 27, alpha: 0 }); this.actors.push(ic, x); return [ic, x]; });
      icons.forEach(([ic, x], i) => {
        const tx = bx - side * (240 + (i % 2) * 70), ty = 190 - i * 105, t = i * 0.95;
        tl.call(() => { if (this.cur === 3) { this.boss.play('attack'); this.sfx('boo', 0.2); this.ps.ring(bx - side * 60, 60, { color: C.purple2, speed: 420, z: 80 }); } }, null, t);
        tl.fromTo(ic, { x: bx - side * 60, y: 70, s: 0.3, alpha: 1 }, { x: tx, y: ty, s: 1.7, duration: 0.45, ease: 'back.out(1.6)' }, t);
        tl.fromTo(x, { x: tx, y: ty, s: 4, alpha: 0 }, { s: 2.2, alpha: 1, duration: 0.2, ease: 'power3.in' }, t + 0.5);
        tl.to([ic, x], { alpha: 0, y: ty + 60, duration: 0.3 }, t + 1.15);
      });
    }
  }

  update(dt, t) {
    if (this.cur < 0) return;
    this.bgs[this.cur].rot = Math.sin(t * 0.25) * 0.05;
    if (this.actors[1]) this.actors[1].y = -40 + Math.sin(t * 1.2) * 10;
    if (Math.random() < 0.5) this.ps.spawn({ x: rand(-700, 700), y: -380, z: 60, vy: rand(80, 260), wob: 40, size: rand(3, 8), life: 2.6, color: BOSSES[this.cur].color });
    this.cam.x = Math.sin(t * 0.7) * 16;
  }

  exit() {
    this.trick?.kill?.();
    this.fx('scatter', this.name); this.fx('up', this.sub); this.fx('fall', this.line);
    this.to([this.slash, this.edge], { sx: 0.001, duration: 0.35, ease: 'power2.in' });
    for (const a of this.actors) this.to(a, { dissolve: 1, duration: 0.5 });
    this.boss?.play('hurt', { hold: true });
    return 0.5;
  }
}
