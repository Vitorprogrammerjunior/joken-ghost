import { Slide } from '../engine/slide.js';
import { C, rand, Rect } from '../engine/objects.js';
import { art } from '../engine/assets.js';
import { sky } from './kit.js';

const LEAGUES = [['bronze', 'Bronze', '#c45a1e'], ['prata', 'Prata', C.fog], ['ouro', 'Ouro', C.gold], ['platina', 'Platina', C.cyan], ['lenda', 'Lenda', C.purple2]];

/** Ateliê: o retrato nasce pixel por pixel; depois a escada de ligas até a Lenda. */
export class Marca extends Slide {
  static title = 'Deixe a sua marca';
  static music = 'atelie';
  static transition = 'mosaic';
  static bg = '#12101f';

  build() {
    sky(this, ['#100d22', '#1c1838', '#2c2657', '#1c1838', '#100d22'], { stars: 50 });
    this.ray = this.rays(760, C.purple, { z: -420, alpha: 0.25 });
    this.ambient([C.gold, C.cyan, C.purple2], { n: 22 });
    this.ps = this.particles(600, { order: 160 });
    this.title = this.text('DEIXE A SUA MARCA', { size: 64, y: 290, color: C.gold, shadow: '#8a5a12' }); this.title.alpha = 0;
    // tela 16x16 do Ateliê
    this.cv = this.group({ y: -20 }, this.ui);
    const CELL = 26;
    this.frame = this.rect(CELL * 16 + 28, CELL * 16 + 28, C.gold2, { order: 100 }, this.cv);
    this.rect(CELL * 16 + 8, CELL * 16 + 8, C.ink, { order: 101 }, this.cv);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) this.rect(CELL - 2, CELL - 2, (i + j) % 2 ? '#241d38' : '#2a2342', { x: (i - 7.5) * CELL, y: (7.5 - j) * CELL, order: 102 }, this.cv);
    // rosto do fantasma em 16x16, tirado da sprite do jogo
    const s = art.get('enemy/fantasma/idle');
    const d = s.img.getContext('2d').getImageData(0, 0, 64, 64).data;
    this.cells = [];
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      // a sprite tem 32 pixels grossos: cada célula pega o mais comum do bloco (o rosto fica reconhecível)
      const sx = Math.min(63, 6 + i * 3.4), sy = Math.min(63, 4 + j * 3.4);
      const k = (Math.floor(sy) * 64 + Math.floor(sx)) * 4;
      if (d[k + 3] < 100) continue;
      const c = `rgb(${d[k]},${d[k + 1]},${d[k + 2]})`;
      const r = this.rect(CELL - 1, CELL - 1, c, { x: (i - 7.5) * CELL, y: (7.5 - j) * CELL, order: 104, alpha: 0 }, this.cv);
      r.c = c; this.cells.push(r);
    }
    this.brush = this.sprite('icon/pincel', { x: 300, y: -300, scale: 1.5, order: 140 }, this.cv);
    this.tools = ['pincel', 'borracha', 'balde', 'conta_gotas', 'espelho'].map((k, i) => { const g = this.group({ x: -900, y: 130 - i * 78 }, this.ui); this.sprite('ui/slot', { scale: 1.15, order: 104 }, g); this.sprite(`icon/${k}`, { scale: 0.8, order: 106 }, g); return g; });
    this.cv.x = 0; this.cv.s = 0.01;
  }

  enter() {
    this.fx('drop', this.title);
    this.to(this.cv, { s: 1, duration: 0.7, delay: 0.3, ease: 'back.out(1.5)' });
    this.tools.forEach((g, i) => this.to(g, { x: -330, duration: 0.5, delay: 0.5 + i * 0.07, ease: 'back.out(1.6)', onStart: () => this.sfx('card', 0.3) }));
    this.cap = this.text('Desenhe o seu rosto.', { size: 32, y: -282, by: 'word' }); this.cap.alpha = 0; this.fx('rise', this.cap, { delay: 0.8 });
    // pinta em zigue-zague
    const order = [...this.cells].sort((a, b) => b.y - a.y || (Math.round(a.y) % 52 ? a.x - b.x : b.x - a.x));
    const o = { v: 0 }; let last = 0;
    this.to(o, { v: order.length, duration: 3.2, delay: 1.1, ease: 'sine.inOut', onUpdate: () => {
      const n = Math.floor(o.v);
      for (; last < n; last++) { const c = order[last]; c.alpha = 1; c.flash = 1; this.to(c, { flash: 0, duration: 0.35 }); this.brush.x = c.x + 34; this.brush.y = c.y + 34; if (last % 4 === 0) this.sfx('tick', 0.7); }
      this.brush.rot = Math.sin(o.v) * 0.15;
    }, onComplete: () => {
      this.sfx('super'); this.flash(0.35, C.gold);
      this.to(this.brush, { x: 500, y: -420, rot: 2, duration: 0.5, ease: 'power2.in' });
      this.ps.burst(0, 0, { n: 70, speed: 700, colors: this.cells.slice(0, 40).map((c) => c.c), z: 130 });
      this.frameTl = this.tl({ repeat: -1 });
      [C.gold, C.fog, C.cyan, C.purple2, C.gold2].forEach((c, i) => this.frameTl.call(() => { this.frame.color = c; }, null, i * 0.45));
      this.frameTl.to({}, { duration: 0.45 });
    } });
  }

  steps = [function leagues() {
    this.locked = true;
    this.fx('up', this.cap); this.fx('squash', this.title);
    this.tools.forEach((g, i) => this.to(g, { x: -900, duration: 0.4, delay: i * 0.04, ease: 'power2.in' }));
    this.to(this.cv, { s: 0.26, x: -500, y: -215, duration: 0.8, ease: 'power3.inOut' });
    this.after(0.4, () => { this.title.set('E SUBA ATÉ A LENDA'); this.fx('spin', this.title); });
    this.steps3 = LEAGUES.map(([id, name, c], i) => {
      const h = 130 + i * 56, x = -380 + i * 190;
      const g = this.group({ x, y: -800 }, this.ui);
      this.rect(176, h, C.ink3, { y: h / 2, order: 108 }, g); this.rect(176, 8, c, { y: h - 4, order: 109 }, g);
      g.ic = this.sprite(`icon/liga_${id}`, { y: h - 2, scale: 0.01, order: 112 }, g);
      const t = this.text(name, { size: 24, y: 24, color: c, order: 113 }, g);
      g.h = h; void t;
      this.to(g, { y: -318, duration: 0.6, delay: 0.5 + i * 0.12, ease: 'back.out(1.3)' });
      return g;
    });
    this.after(1.5, () => {
      const tl = this.tl();
      this.steps3.forEach((g, i) => {
        const t = i * 0.62;
        tl.to(this.cv, { x: g.x, duration: 0.42, ease: 'none' }, t);
        tl.to(this.cv, { y: -318 + g.h + 190, duration: 0.24, ease: 'power2.out' }, t);
        tl.to(this.cv, { y: -318 + g.h + 66, duration: 0.2, ease: 'power2.in' }, t + 0.24);
        tl.call(() => {
          this.sfx(i === 4 ? 'win' : 'coin'); this.shake(i === 4 ? 20 : 6, 0.3);
          this.ps.burst(g.x, -318 + g.h + 20, { n: i === 4 ? 160 : 26, speed: i === 4 ? 1000 : 420, colors: [LEAGUES[i][2], C.white, C.gold], z: 130 });
          this.ray.color = LEAGUES[i][2];
          if (i < 4) { this.to(g.ic, { s: 1.3, y: g.h / 2 + 16, duration: 0.4, ease: 'back.out(2)' }); }
          else { this.flash(0.7, C.gold); this.shock(2); this.to(g.ic, { s: 2, y: g.h / 2, duration: 0.6, ease: 'elastic.out(1,.5)' }); this.to(this.ray, { alpha: 0.6, duration: 0.4 }); this.locked = false; }
        }, null, t + 0.44);
      });
    });
  }];

  update(dt, t) { this.cam.x = Math.sin(t * 0.4) * 14; if (!this.step) this.cv.rot = Math.sin(t * 0.9) * 0.015; }

  exit() {
    this.frameTl?.kill();
    this.fx('scatter', this.title); this.cap && this.fx('up', this.cap);
    this.steps3?.forEach((g, i) => this.to(g, { y: -900, duration: 0.4, delay: i * 0.05, ease: 'power2.in' }));
    this.tools.forEach((g) => this.to(g, { x: -900, duration: 0.35 }));
    this.cells.forEach((c) => this.to(c, { x: `+=${rand(-700, 700)}`, y: `+=${rand(-500, 500)}`, rot: rand(-4, 4), alpha: 0, duration: 0.55, ease: 'power2.in' }));
    this.to(this.cv, { s: 0.01, duration: 0.5, delay: 0.15, ease: 'power2.in' });
    return 0.5;
  }
}
