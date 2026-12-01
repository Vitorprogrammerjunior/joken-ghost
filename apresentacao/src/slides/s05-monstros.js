import { Slide } from '../engine/slide.js';
import { C, rand } from '../engine/objects.js';
import { tiled, sky, hover, countTo } from './kit.js';
import { art } from '../engine/assets.js';

const BACK = ['zumbi', 'esqueleto', 'armadura', 'lobisomem', 'mumia', 'gargula', 'boneca'];
const FRONT = ['coveiro', 'relojoeiro', 'kastle', 'morgana'];
const AIR = ['fantasma', 'banshee', 'fogo_fatuo', 'corvo', 'morcego'];

/** De 1 para 16 monstros: cada relâmpago revela mais uma fileira. */
export class Monstros extends Slide {
  static title = 'De 1 para 16 monstros';
  static music = 'batalha';
  static transition = 'lightning';
  static bg = '#0a0a18';

  build() {
    sky(this, ['#060610', '#10142c', '#20284e', '#33305c', '#1c1729'], { stars: 80 });
    this.sprite('tile/moon', { x: -900, y: 560, z: -1200, scale: 8, color: '#ffd0c0' });
    this.glow(760, '#8a3a4a', { x: -900, y: 560, z: -1250, alpha: 0.4 });
    for (let i = -8; i <= 8; i++) this.sprite('tile/tree_far', { x: i * 250, y: -30, z: -900, scale: 4, color: '#5a5078' });
    const floor = this.plane(tiled(art.get('tile/cobble').img, 34, 16), 64 * 34 * 2, 64 * 16 * 2, { z: -350, y: -270, color: '#4a4668', order: -12 }); floor.own = true;
    floor.rx = -Math.PI / 2;
    this.spot = this.glow(420, '#dbe8ff', { y: -40, z: -20, alpha: 0.35 });
    this.m = {};
    const put = (k, x, y, z, s, fly) => {
      const o = this.sprite(`enemy/${k}/idle`, { x, y, z, scale: s, anchor: 'feet', alpha: 0 });
      o.home = { x, y, z, s }; o.fly = fly;
      this.m[k] = o;
      return o;
    };
    put('fantasma', 0, -110, 0, 4.4, true);
    AIR.slice(1).forEach((k, i) => put(k, [-500, -260, 260, 500][i], [20, 90, 80, 10][i], -300, 3.4, true));
    BACK.forEach((k, i) => put(k, (i - 3) * 305, -262, -720 + Math.abs(i - 3) * 22, 4.7));
    FRONT.forEach((k, i) => put(k, [-480, -235, 235, 480][i], -292, 10, 3.7));
    this.ps = this.particles(700, { order: 50 });
    this.num = this.text('1', { size: 128, y: 268, color: C.white, shadow: C.purple }); this.num.alpha = 0;
    this.lab = this.text('MONSTRO', { size: 32, y: 164, color: C.fog }); this.lab.alpha = 0;
    this.hovers = [];
    this.cam.z = 820; this.cam.y = 10;
  }

  enter() {
    const g = this.m.fantasma;
    g.alpha = 1; this.fromTo(g, { dissolve: 1 }, { dissolve: 0, duration: 1 });
    this.hovers.push(hover(this, g, { amp: 12 }));
    this.after(0.4, () => { this.fx('slam', this.num); this.sfx('beat'); });
    this.fx('rise', this.lab, { delay: 0.8 });
  }

  #land(o, delay) {
    this.after(delay, () => {
      const { x, y, z } = o.home;
      o.alpha = 1; o.flash = 1; o.flashColor = '#0e0b16';
      this.fromTo(o, { y: y + 520, x, z }, { y, duration: o.fly ? 0.7 : 0.42, ease: o.fly ? 'back.out(1.4)' : 'power3.in', onComplete: () => {
        if (!o.fly) { this.ps.burst(x, y + 10, { n: 14, speed: 220, colors: [C.fog, C.mist, '#6e6a80'], z: z + 10, g: -300, up: 0.1, life: 0.6 }); this.shake(6, 0.2); this.sfx('beat', 0.35); this.fromTo(o, { sy: o.home.s * 0.7, sx: o.home.s * 1.15 }, { sy: o.home.s, sx: o.home.s, duration: 0.5, ease: 'elastic.out(1,.4)' }); }
        else this.hovers.push(hover(this, o, { amp: 10, speed: rand(1.1, 1.9) }));
        this.to(o, { flash: 0, duration: 0.5 });
      } });
    });
  }

  steps = [
    function horde() {
      this.locked = true;
      this.fx('up', this.num);
      this.to(this.spot, { alpha: 0, duration: 0.5 });
      this.to(this.cam, { z: 1020, y: 14, duration: 1.8, ease: 'power3.inOut' });
      const g = this.m.fantasma; this.hovers[0].base = -30;
      this.to(g, { z: -300, s: 3.8, duration: 1.2, ease: 'power2.inOut' });
      const thunder = (d) => this.after(d, () => { this.flash(0.8, '#dbe8ff', 0.5); this.sfx('thunder', 0.45); this.shake(10, 0.4); });
      thunder(0); thunder(1.1); thunder(2.2);
      this.after(0.35, () => { this.num.set('1'); this.num.alpha = 1; countTo(this, this.num, 1, 16, 3.2, { ease: 'power1.inOut' }); this.lab.set('MONSTROS'); this.fx('rise', this.lab); });
      BACK.forEach((k, i) => this.#land(this.m[k], 0.2 + i * 0.11));
      AIR.slice(1).forEach((k, i) => this.#land(this.m[k], 1.3 + i * 0.14));
      FRONT.forEach((k, i) => this.#land(this.m[k], 2.4 + i * 0.24));
      this.after(3.8, () => { this.shock(1.4); this.flash(0.4, C.red); this.shake(20, 0.6); this.sfx('slam'); this.fromTo(this.num, { s: 1.6 }, { s: 1, duration: 0.6, ease: 'back.out(2)' }); this.num.opts.color = C.gold; this.num.set('16'); this.locked = false; Object.values(this.m).forEach((o) => o.play('attack')); });
    },
    function minds() {
      this.fx('scatter', this.num); this.fx('up', this.lab);
      this.after(0.4, () => { this.lab.opts.size = 48; this.lab.opts.color = C.cyan; this.lab.y = 285; this.lab.set('Cada um pensa de um jeito'); this.fx('rise', this.lab); });
      const show = { boneca: ['IMITA VOCÊ', -420], armadura: ['APRENDE COM VOCÊ', 0], banshee: ['MENTE PRA VOCÊ', 420] };
      for (const [k, o] of Object.entries(this.m)) {
        if (show[k]) continue;
        this.to(o, { tint: 0.22, duration: 0.5 });
      }
      this.hovers.forEach((h) => { h.on = false; });
      Object.entries(show).forEach(([k, [s, x]], i) => {
        const o = this.m[k]; o.renderOrder = 30;
        this.to(o, { x, y: -190, z: 120, s: 4.6, duration: 0.8, delay: 0.15 + i * 0.12, ease: 'back.out(1.3)' });
        this.after(0.8 + i * 0.35, () => {
          const t = this.text(s, { size: 32, x: x * 0.98, y: 190, color: [C.red2, C.fog, C.purple2][i], order: 120 });
          this.fx('slam', t); this.sfx('select', 0.4); o.play('attack');
          this.ps.ring(x, -60, { color: [C.red2, C.fog, C.purple2][i], z: 130 });
          (this.labels ??= []).push(t);
        });
      });
    },
  ];

  update(dt, t) {
    this.cam.x = Math.sin(t * 0.45) * 46; this.cam.ry = this.cam.x * 0.0007;
    if (Math.random() < 0.3) this.ps.spawn({ x: rand(-700, 700), y: -290, z: rand(-300, 100), vy: rand(20, 70), wob: 30, size: rand(3, 6), life: 3, color: C.orange });
  }

  exit() {
    this.hovers.forEach((h) => { h.on = false; });
    this.fx('fall', this.num); this.fx('fall', this.lab); this.labels?.forEach((l) => this.fx('scatter', l));
    Object.values(this.m).forEach((o, i) => this.to(o, { dissolve: 1, y: '+=60', duration: 0.6, delay: i * 0.015 }));
    this.sfx('poof', 0.5);
    return 0.6;
  }
}
