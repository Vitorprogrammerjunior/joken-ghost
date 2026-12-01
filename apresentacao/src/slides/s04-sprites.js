import * as THREE from 'three';
import { Slide } from '../engine/slide.js';
import { C, rand } from '../engine/objects.js';
import { pixelsOf } from '../engine/assets.js';
import { sky, lights } from './kit.js';

const CAST = [
  { name: 'FANTASMA', color: C.cyan, shadow: '#16697a', bg: '#16697a', forms: [['2025', 'old/fantasma', 1], ['OUT 2026', 'mid/fantasma', 1], ['HOJE', 'enemy/fantasma/idle', 1]] },
  { name: 'CAÇADOR', color: C.purple2, shadow: C.violet, bg: C.purple, forms: [['2025', 'old/cacador', 1], ['HOJE', 'char/cacador/side/idle', 1]] },
  { name: 'KASTLE', color: C.gold, shadow: '#8a5a12', bg: '#c45a1e', forms: [['2025', 'old/kastle', 64 / 48], ['OUT 2026', 'mid/kastle', 1], ['HOJE', 'enemy/kastle/idle', 1]] },
];

/** Laboratório: cada personagem se desmonta em cubos e renasce na versão seguinte. */
export class Evolucao extends Slide {
  static title = 'A evolução dos personagens';
  static music = 'atelie';
  static transition = 'ecto';
  static bg = '#0a0a18';

  build() {
    sky(this, ['#070712', '#10132a', '#1b2448', '#10132a', '#070712'], { stars: 60 });
    this.ray = this.rays(760, C.cyan2, { z: -400, y: 20, alpha: 0.3 });
    this.halo = this.glow(420, C.cyan2, { z: -160, y: 20, alpha: 0.45 });
    lights(this, THREE, { amb: 1.4, key: 2 });
    this.ambient([C.cyan, C.purple2, C.white], { n: 26 });
    // pedestal de runas
    this.plat = this.sprite('tile/plat_runa', { y: -205, z: -10, scale: 6, order: 2 });
    this.rings = [0, 1].map((i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(270 + i * 40, 2.5, 4, 72), new THREE.MeshBasicMaterial({ depthWrite: false, color: i ? C.purple2 : C.cyan, transparent: true, opacity: 0.5 })); m.position.y = 10; this.scene.add(m); return m; });
    this.vox = this.voxels(2400, { size: 6, depth: 6 }); this.vox.y = 10;
    this.ps = this.particles(600, { order: 50 });
    this.name = this.text('', { size: 64, y: 272, order: 120 });
    // régua do tempo
    this.bar = this.group({ y: -252 }, this.ui);
    this.rect(560, 6, C.stone, { order: 100 }, this.bar);
    this.fill = this.rect(560, 6, C.gold, { order: 101 }, this.bar);
    this.fill.sx = 0.001;
    this.marks = [];
    this.cursor = this.sprite('enemy/fogo_fatuo/idle', { y: 22, scale: 1, order: 110, x: -280 }, this.bar);
    this.bar.alpha = 0;
    this.old = this.group({ x: -440, y: 10 }, this.ui);
    this.now = this.group({ x: 440, y: 10 }, this.ui);
    this.cam.z = 1200; this.idx = -1;
  }

  enter() {
    this.tag('EVOLUÇÃO DOS SPRITES'); this._tag.y = 338;
    this.to(this.cam, { z: 989, duration: 1.6, ease: 'power3.out' });
    this.to(this.bar, { alpha: 1, duration: 0.5, delay: 0.4 });
    this.after(0.4, () => this.#show(0));
  }

  steps = [function two() { this.#show(1); }, function three() { this.#show(2); }];

  #show(i) {
    this.idx = i; this.locked = true;
    this.chain?.kill();
    const c = CAST[i];
    const tl = this.chain = this.tl();
    this.ray.color = c.bg; this.halo.color = c.bg;
    const label = () => { this.name.opts.color = c.color; this.name.opts.shadow = c.shadow; this.name.set(c.name); this.fx('spin', this.name); };
    if (this.name.str) { this.fx('squash', this.name); this.after(0.35, label); } else label();
    // marcas do tempo
    for (const m of this.marks) { const g = m; this.to(g, { alpha: 0, y: '-=30', duration: 0.25, onComplete: () => this.bar.remove(g) }); }
    const n = c.forms.length;
    const at = (k) => -280 + 560 * k / (n - 1);
    this.marks = c.forms.map(([yr], k) => { const t = this.text(yr, { size: 24, x: at(k), y: -34, color: k === n - 1 ? C.gold : C.mist, order: 110 }, this.bar); this.fx('rise', t, { delay: 0.3 + k * 0.1 }); return t; });
    this.to(this.fill, { sx: 0.001, duration: 0.4 });
    this.to(this.fill, { x: -280, duration: 0.4 });
    this.to(this.cursor, { x: -280, duration: 0.4 });
    for (const g of [this.old, this.now]) for (const o of [...g.children]) this.to(o, { alpha: 0, s: 0.2, duration: 0.3, onComplete: () => g.remove(o) });

    c.forms.forEach(([, key, unit], k) => {
      const time = k === 0 ? 0.5 : 0.5 + k * 2.15;
      tl.call(() => {
        this.vox.aim(pixelsOf(key), { spread: k ? 760 : 520, unit });
        this.sfx('morph', 0.6);
        this.to(this.vox, { k: 1, duration: 1.5, ease: 'none' });
        this.to(this.vox.rotation, { y: `+=${Math.PI * 2}`, duration: 1.6, ease: 'power2.inOut' });
        if (k) {
          this.ps.burst(0, 10, { n: 60, speed: 620, colors: [c.color, C.white, c.shadow], z: 120 });
          this.to(this.cursor, { x: at(k), duration: 1.3, ease: 'power2.inOut' });
          this.to(this.fill, { sx: k / (n - 1), x: -280 + 280 * k / (n - 1), duration: 1.3, ease: 'power2.inOut' });
          this.fromTo(this.cam, { z: 940 }, { z: 989, duration: 1.4, ease: 'power2.out' });
        }
      }, null, time);
      tl.call(() => {
        this.ps.ring(0, 10, { color: c.color, speed: 820, n: 64 }); this.sfx(k ? 'super' : 'select', 0.45); this.shake(k ? 10 : 4, 0.35);
        if (k === 0) this.#ghostOf(this.old, key, 'ANTES', C.mist, unit);
        if (k === n - 1) { this.flash(0.35, c.color); this.shock(0.8); this.#ghostOf(this.now, key, 'AGORA', C.gold, 1); this.locked = false; }
      }, null, time + 1.4);
    });
  }

  /** Retrato flutuante ao lado, com a animação de verdade. */
  #ghostOf(g, key, label, color, unit) {
    const side = g === this.old ? -1 : 1;
    const p = this.panel('ui/panel', 232, 264, { order: 104, alpha: 1 }, g);
    const s = this.sprite(key, { scale: 2.8 * unit, y: 16, order: 106 }, g);
    const t = this.text(label, { size: 32, y: -96, color, order: 108 }, g);
    this.fromTo([p], { x: side * 400, rot: side * 0.5 }, { x: 0, rot: 0, duration: 0.6, ease: 'back.out(1.5)' });
    this.fromTo([s], { x: side * 400 }, { x: 0, duration: 0.7, ease: 'back.out(1.5)' });
    this.fx('rise', t, { delay: 0.25 });
    this.sfx('card', 0.5);
  }

  update(dt, t) {
    if (!this.leaving) this.vox.rotation.y += Math.sin(t * 1.1) * 0.0055;
    this.rings.forEach((r, i) => { r.rotation.x = 1.2 + Math.sin(t * 0.6 + i) * 0.35; r.rotation.y = t * (i ? -0.5 : 0.7); });
    this.old.y = 10 + Math.sin(t * 1.3) * 6; this.now.y = 10 + Math.cos(t * 1.3) * 6;
    this.cam.x = Math.sin(t * 0.4) * 18;
    if (Math.random() < 0.25) this.ps.spawn({ x: rand(-180, 180), y: -190, z: 60, vy: rand(80, 220), size: rand(3, 7), life: 1.4, color: CAST[Math.max(0, this.idx)].color });
  }

  exit() {
    this.leaving = true; this.chain?.kill();
    this.fx('scatter', this.name); this.fx('up', this._tag);
    this.to(this.bar, { y: -420, duration: 0.4, ease: 'power2.in' });
    this.to(this.old, { x: -900, duration: 0.45, ease: 'power2.in' }); this.to(this.now, { x: 900, duration: 0.45, ease: 'power2.in' });
    this.vox.aim(null, { spread: 1800 }); this.to(this.vox, { k: 1, duration: 0.9, ease: 'none' }); this.sfx('poof');
    return 0.5;
  }
}
